import { patchOf, z } from "@/lib/zod";
import { richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";
import { mdxLinkProblems, unsafeMdxMessage } from "@/lib/mdx-links";
import type { JsonValue } from "@prisma/orm-framework/contract";
import type { CollectionRowOf } from "@prisma/orm-postgres/orm-client";

import { assertSameOrigin, forbidden, noContent, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability, requireUser } from "@/lib/auth/current-user";
import { isLive } from "@/lib/content";
import { db } from "@/lib/db";
import { MEDIA_IMAGE_WITH_ID } from "@/lib/media/select";
import { canAccessStudio, canEditOthersContent, canPublish, canWorkOnNews, holdsLiveEditForReview } from "@/lib/permissions";
import { holdLiveEdit } from "@/lib/pending-edits";
import { isEmptyRichText, parseRichText, richTextToPlainText } from "@/lib/richtext";
import { plainTextFromMdx } from "@/lib/search/index";
import { POST_INDEX } from "@/lib/search/reindex-queue";
import {
  assertCanEdit,
  assertMediaAvailable,
  assertSlugAvailable,
  buildAuditContext,
  dropSearchDocument,
  fieldProblem,
  found,
  isUniqueViolation,
  optionalDateTime,
  optionalId,
  optionalText,
  parseStudioJson,
  publishTransition,
  requiredText,
  resolveTagIds,
  screenFramingField,
  slugSchema,
  statusSchema,
  syncSearchDocument
} from "@/lib/studio/crud";
import { readingMinutes } from "@/lib/utils";
import { assertPostWrite, assertResearchAreaExists } from "@/lib/verticals";

/**
 * One news article: read it, save it, put it in the recycle bin.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * OWN WORK ALWAYS; SOMEBODY ELSE'S NEEDS AN EDITOR. `assertCanEdit()` is the boundary, and it treats an
 * article with NO author recorded as somebody else's — the safe direction for imported content.
 *
 * ⚠ THE PERMISSION CHECK IS NOT THE PUBLISH CHECK. An author may keep editing their own article after an
 * editor has published it; what they may not do is change its publication state. That split lives in
 * `publishTransition()`, which is why this handler can allow the save and refuse the status in one request.
 * DELETE carries the same rule by hand: putting a LIVE article in the recycle bin takes it off the public
 * site, so it needs publishing rights even from the author who wrote it. Without that, the delete verb would
 * be the way around the status check.
 *
 * THE TAG AND "READ NEXT" LISTS ARE REPLACED WHOLE, and only when the request mentions them. The editor
 * sends the complete list every time it saves, so a diff would be inventing an intention: the list on
 * screen IS the intention. An absent key means "leave them alone", which is what a status-only PATCH from
 * a table row sends.
 *
 * ⚠ The body schema is a twin of the one in `../route.ts` — a `route.ts` may not export anything but its
 * handlers, so the two are kept in step by hand.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const TAG_LIMIT = 12;
const RELATED_LIMIT = 6;

const articleBodySchema = z.object({
  title: requiredText(
    200,
    "An article needs a title. It is what appears in every list and in the search results."
  ),
  slug: z.union([z.literal(""), slugSchema()]),
  subtitle: optionalText(240),
  excerpt: optionalText(600),
  body: z.unknown().refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE }).optional(),
  mdx: optionalText(200_000),
  coverId: optionalId(),
  /**
   * The cover's per-screen framing. Accepted here because a form that sends a field the route strips is a
   * control that silently does nothing — which is the whole of the bug the single crop shipped with.
   */
  coverScreens: screenFramingField(),
  authorId: optionalId(),
  categoryId: optionalId(),
  researchAreaId: optionalId(),
  tags: z
    .array(z.string().trim().max(40))
    .max(TAG_LIMIT, `Use at most ${TAG_LIMIT} tags. A longer list is a filing system nobody maintains.`),
  relatedIds: z
    .array(z.string().trim().max(40))
    .max(
      RELATED_LIMIT,
      `Choose at most ${RELATED_LIMIT} articles to read next. More than that and it stops being a recommendation.`
    ),
  isFeatured: z.boolean(),
  status: statusSchema,
  publishAt: optionalDateTime("The date it goes public"),
  unpublishAt: optionalDateTime("The date it comes off the site"),
  seoTitle: optionalText(90),
  seoDescription: optionalText(220),
  seoNoIndex: z.boolean()
});

const ARTICLE = db.orm.public.Post.fragment((post) =>
  post.select(
    "id",
    "slug",
    "title",
    "subtitle",
    "excerpt",
    "body",
    "mdx",
    "coverId",
    // Selected beside the cover it frames, so the editor reads back what it saved and a revision holds the
    // framing as well as the photograph.
    "coverScreens",
    "authorId",
    "categoryId",
    "researchAreaId",
    "isFeatured",
    "status",
    "publishedAt",
    "publishAt",
    "unpublishAt",
    "seoTitle",
    "seoDescription",
    "seoNoIndex",
    "readingMinutes",
    "viewCount",
    "createdAt",
    "updatedAt",
    "deletedAt"
  )
);

type PostRow = CollectionRowOf<ReturnType<typeof ARTICLE>>;

/**
 * The row a write inside the transaction touched. None is the race Prisma 7 threw on (the article was
 * purged from the recycle bin between the read above and the write), and it still throws, so the revision
 * and the audit entry roll back with it and the answer is the same 500.
 */
function written<T>(row: T | null): T {
  if (row === null) throw new Error("The article disappeared while it was being saved.");
  return row;
}

/** The words in whichever body the article has, as one plain string. */
function articleText(body: unknown, mdx: string | null): string {
  return mdx && mdx.trim().length > 0
    ? plainTextFromMdx(mdx)
    : richTextToPlainText(parseRichText(body ?? null));
}

function readingMinutesFor(body: unknown, mdx: string | null): number | null {
  const trimmed = articleText(body, mdx).trim();
  return trimmed.length === 0 ? null : readingMinutes(trimmed);
}

/**
 * The "read next" picks that still exist, minus this article itself.
 *
 * A missing id is DROPPED rather than refused: the commonest cause is another editor putting that article in
 * the recycle bin while this one was open, and failing the whole save over a stale recommendation would be
 * out of all proportion to it.
 */
async function liveRelatedIds(ids: readonly string[], selfId: string): Promise<string[]> {
  const wanted = ids.filter((candidate) => candidate.length > 0 && candidate !== selfId);
  if (wanted.length === 0) return [];

  const rows = await db.orm.public.Post.where((post) => post.id.in(wanted))
    .where({ deletedAt: null })
    .select("id")
    .all();
  const live = new Set(rows.map((row) => row.id));
  return wanted.filter((candidate) => live.has(candidate));
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = route(async (request: Request, context: RouteContext) => {
  await requireCapability(canAccessStudio);
  const { id } = await context.params;

  const post = found(
    await db.orm.public.Post.where({ id })
      .with(ARTICLE)
      .include("author", (author) => author.select("id", "name", "email"))
      .include("category", (category) => category.select("id", "name", "slug"))
      .include("cover", (cover) => cover.with(MEDIA_IMAGE_WITH_ID))
      .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("id", "name", "slug")))
      .include("relatedTo", (related) => related.select("id", "title", "slug"))
      .first(),
    "That article"
  );

  const { tags, ...row } = post;
  return ok({ post: { ...row, tags: tags.map((link) => link.tag) } });
});

export const PATCH = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireUser();
  if (!canWorkOnNews(user)) {
    throw forbidden("Editing an article needs author access, or a research area you contribute to. An administrator can raise yours.");
  }
  const { id } = await context.params;

  const rawRequest = request.clone();
  const body = await parseStudioJson(request, patchOf(articleBodySchema));

  const existing = found(await db.orm.public.Post.where({ id, deletedAt: null }).with(ARTICLE).first(), "That article");

  assertPostWrite(user, existing, body.researchAreaId, () => assertCanEdit(user, existing, "this article"));
  await assertResearchAreaExists(body.researchAreaId);

  // An empty address arrives when somebody clears the field. Read as "leave it alone": an article cannot
  // have an empty address, and refusing the whole save mid-edit would block the autosave.
  const slug = body.slug && body.slug.length > 0 ? body.slug : existing.slug;
  if (slug !== existing.slug) await assertSlugAvailable("post", slug, id);

  if (body.coverId !== undefined) {
    await assertMediaAvailable(db, body.coverId, { field: "coverId", what: "cover picture" });
  }

  // The by-line may only be handed to somebody else by an editor. Note that handing it away can take the
  // article out of your own reach — which is correct, and is why it is not something an author may do.
  if (body.authorId !== undefined && body.authorId !== existing.authorId && !canEditOthersContent(user)) {
    throw forbidden(
      "Changing who an article is filed under needs editor access. Ask an editor to move the by-line."
    );
  }

  if (body.categoryId) {
    found(await db.orm.public.Category.where({ id: body.categoryId }).select("id").first(), "That category");
  }

  // Merged with what is stored, because a PATCH may mention one body and not the other.
  const nextBody = body.body !== undefined ? body.body : existing.body;
  const nextMdx = body.mdx !== undefined ? body.mdx : existing.mdx;
  const doc = parseRichText(nextBody ?? null);
  if (doc !== null && !isEmptyRichText(doc) && nextMdx && nextMdx.trim().length > 0) {
    throw fieldProblem(
      "mdx",
      "This article would have text in the formatted editor and MDX source as well, and it can only have one. Choose a writing mode in the editor — it will tell you which text is about to be cleared."
    );
  }

  // lib/mdx-links.ts on SAVE: the MDX is compiled with the renderer's own plugin in report mode, and
  // anything it would rewrite — a link to `//evil.example` in markdown OR as a JSX `<a>`, a `<base>`,
  // a `<script>` — refuses the save. Only the MDX this request sends is checked; a stored body is
  // still sanitised when it is rendered.
  const mdxProblems = await mdxLinkProblems(body.mdx);
  if (mdxProblems.length > 0) throw fieldProblem("mdx", unsafeMdxMessage(mdxProblems));

  const publishAt = body.publishAt !== undefined ? body.publishAt : existing.publishAt;
  const unpublishAt = body.unpublishAt !== undefined ? body.unpublishAt : existing.unpublishAt;
  if (publishAt && unpublishAt && unpublishAt <= publishAt) {
    throw fieldProblem(
      "unpublishAt",
      "The date it comes off the site must be after the date it goes on."
    );
  }

  const transition = publishTransition(existing, { status: body.status, publishAt: body.publishAt }, user, {
    schedulable: true
  });

  if (holdsLiveEditForReview(user, "post", existing)) {
    return holdLiveEdit({ request, rawRequest, user, kind: "post", recordId: id, parsed: body });
  }

  // A "read next" list is only touched when the request carries one. Missing ids are dropped rather than
  // refused — see `liveRelatedIds`.
  const requestedRelated = body.relatedIds;
  const relatedIds = requestedRelated === undefined ? null : await liveRelatedIds(requestedRelated, id);

  try {
    const updated = await mutateWithHistory<PostRow>(
      buildAuditContext(request, user),
      {
        action: transition.action,
        entityType: "Post",
        entityLabel: body.title ?? existing.title,
        before: existing,
        summary: slug !== existing.slug ? `Address changed from /${existing.slug}` : null
      },
      async (tx) => {
        const row = written(
          await tx.orm.public.Post.with(ARTICLE)
            .where({ id })
            .updateFirst({
              ...(body.title !== undefined ? { title: body.title } : {}),
              ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
              ...(body.excerpt !== undefined ? { excerpt: body.excerpt } : {}),
              ...(body.coverId !== undefined ? { coverId: body.coverId } : {}),
              /*
               * The framing, written like the picture id beside it — a field the route accepted and did not
               * write is the same silent no-op as one it stripped. A cleared framing is `null`, SQL NULL:
               * Prisma 8 has one null, where Prisma 7 needed `Prisma.JsonNull` to clear it at all.
               */
              ...(body.coverScreens !== undefined
                ? { coverScreens: body.coverScreens === null ? null : (body.coverScreens as unknown as JsonValue) }
                : {}),
              ...(body.authorId !== undefined ? { authorId: body.authorId } : {}),
              ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
              ...(body.researchAreaId !== undefined ? { researchAreaId: body.researchAreaId } : {}),
              ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
              ...(body.seoTitle !== undefined ? { seoTitle: body.seoTitle } : {}),
              ...(body.seoDescription !== undefined ? { seoDescription: body.seoDescription } : {}),
              ...(body.seoNoIndex !== undefined ? { seoNoIndex: body.seoNoIndex } : {}),
              ...(body.publishAt !== undefined ? { publishAt: body.publishAt } : {}),
              ...(body.unpublishAt !== undefined ? { unpublishAt: body.unpublishAt } : {}),
              // Both bodies are written whenever either was mentioned, so switching writing mode genuinely
              // clears the one being left behind rather than leaving both in the row.
              ...(body.body !== undefined || body.mdx !== undefined
                ? {
                    body: doc === null ? null : (doc as unknown as JsonValue),
                    mdx: nextMdx,
                    readingMinutes: readingMinutesFor(doc, nextMdx)
                  }
                : {}),
              slug,
              status: transition.status,
              ...(transition.publishedAt ? { publishedAt: transition.publishedAt } : {}),
              ...(transition.publishAt === null ? { publishAt: null } : {})
            })
        );

        /*
         * The "read next" list, replaced whole when the request carries one, as Prisma 7's nested `set`
         * replaced it: every pick this article made is unlinked, then the list is linked again, in two
         * statements on the join table `Post.relatedTo` reads. Its direction comes from the contract (prisma/contract.d.ts,
         * `relatedTo.through`): the article making the pick is `B`, the article picked is `A`, so the picks
         * OTHER articles made of this one (`relatedFrom`) are left alone. `onConflict: "skip"` links an id
         * sent twice once rather than failing the save.
         */
        if (relatedIds !== null) {
          await tx.orm.public.RelatedPosts.where({ B: id }).deleteAndCount();
          if (relatedIds.length > 0) {
            await tx.orm.public.RelatedPosts.createAndCount(
              relatedIds.map((picked) => ({ A: picked, B: id })),
              { onConflict: "skip" }
            );
          }
        }

        if (body.tags !== undefined) {
          const tagIds = await resolveTagIds(tx, body.tags);
          // Replaced whole, in two statements rather than one nested write, so the order is guaranteed:
          // clearing after creating would leave the article with no tags at all.
          await tx.orm.public.PostTag.where({ postId: id }).deleteAndCount();
          if (tagIds.length > 0) {
            await tx.orm.public.PostTag.createAndCount(
              tagIds.map((tagId) => ({ postId: id, tagId })),
              { onConflict: "skip" }
            );
          }
        }

        // Re-read through `POST_INDEX` (lib/search/reindex-queue.ts), the one select every re-index of a
        // post reads, so the index carries the tag and category names this save left behind.
        const indexable = await tx.orm.public.Post.where({ id }).with(POST_INDEX).first();
        if (indexable) await syncSearchDocument(tx, "post", indexable);

        return row;
      }
    );

    return ok({ post: updated });
  } catch (error) {
    if (isUniqueViolation(error)) await assertSlugAvailable("post", slug, id);
    throw error;
  }
});

export const DELETE = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);
  const user = await requireUser();
  if (!canWorkOnNews(user)) {
    throw forbidden("Deleting an article needs author access, or a research area you contribute to. An administrator can raise yours.");
  }
  const { id } = await context.params;

  const existing = found(
    await db.orm.public.Post.where({ id })
      // The four publication columns, not `status` alone: `isLive` below has to see what the public read path
      // sees, and a SCHEDULED article whose `publishAt` has passed is on the site however the column reads.
      .select(
        "id",
        "title",
        "slug",
        "authorId",
        "researchAreaId",
        "status",
        "publishedAt",
        "publishAt",
        "unpublishAt",
        "deletedAt"
      )
      .first(),
    "That article"
  );

  assertPostWrite(user, existing, undefined, () => assertCanEdit(user, existing, "this article"));

  // Already in the recycle bin: the reader asked for it to be gone and it is gone. A second click on a slow
  // connection must not produce an error.
  if (existing.deletedAt) return noContent();

  // ⚠ DELETING A LIVE ARTICLE IS A PUBLISHING ACT, so it needs the publishing right that PATCHing it back to
  // DRAFT needs — `publishTransition()` refuses that, and refusing the smaller effect while allowing the
  // larger one would make the delete button the way around the rule. Owning the article is not enough: the
  // author wrote it, but an editor decided it should be on the site. The newsroom table applies exactly this
  // condition to its Delete item, and a client-side condition with no server counterpart is not a guard.
  if (isLive(existing) && !canPublish(user)) {
    throw forbidden(
      "Taking a published article off the site needs publishing rights, and deleting it does exactly that — " +
        "it disappears from the news pages and from search. Ask an editor to unpublish it first, or to delete it for you."
    );
  }

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      action: "DELETE",
      entityType: "Post",
      entityLabel: existing.title,
      before: existing,
      revise: false
    },
    async (tx) => {
      const row = written(
        await tx.orm.public.Post.select("id", "title", "deletedAt").where({ id }).updateFirst({ deletedAt: new Date() })
      );

      await dropSearchDocument(tx, "post", id);
      await tx.orm.public.ContentLock.where({ entityType: "Post", entityId: id }).deleteAndCount();

      return row;
    }
  );

  return noContent();
});
