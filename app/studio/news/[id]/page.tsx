import type { Metadata } from "next";
import { forbidden, notFound } from "next/navigation";
import { cache } from "react";
import { ExternalLink } from "lucide-react";
import { and, or } from "@prisma/orm-postgres/orm-client";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { isLive } from "@/lib/content";
import { db } from "@/lib/db";
import type { Role } from "@/lib/enums";
import { storageConfigured } from "@/lib/env";
import { requestSiteUrl } from "@/lib/request-origin";
import type { ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import {
  ROLES_DESCENDING,
  canPublish,
  canWorkOnNews,
  canWriteVerticalRecord,
  hasRank,
  holdsLiveEditForReview
} from "@/lib/permissions";
import { PendingEditPanel } from "@/components/studio/PendingEditPanel";
import { ownHeldChanges, pendingEditFor, withHeldValues } from "@/lib/pending-edits";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { ArticleEditor, type ArticleValue } from "./ArticleEditor";

/**
 * The article editor.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TWO GUARDS, IN ORDER, BECAUSE THE SECOND ONE NEEDS THE ROW.
 *
 * `requireStudioCapability(canAuthor)` refuses anybody who cannot write at all — the floor, and the same
 * predicate the sidebar and the `/api/studio/news/*` handlers use. Then the row is read, and
 * `canEditRecord(user, post.authorId)` decides whether THIS reader may edit THIS article: own content for
 * an author, anyone's for an editor. It throws rather than rendering a read-only shell, because a screen
 * full of controls that will be refused is exactly what contract §1.8 forbids.
 *
 * An UNOWNED article — the author's account has since been removed — is treated as somebody else's and
 * needs an editor. That is the safe direction: it requires a promotion rather than falling open to
 * whoever happens to be signed in (see `canEditRecord`).
 *
 * WHO MAY BE NAMED AS THE AUTHOR IS DERIVED FROM `lib/permissions.ts`, NOT LISTED BY HAND. A second
 * hand-rolled rank test that disagrees with the first is how a rule silently stops matching, so the roles
 * are filtered through `hasRank` — the one comparison in the codebase. The article's CURRENT author is
 * unioned in regardless of their present role, or reassigning would silently drop the name of somebody
 * who has since been demoted.
 *
 * `notFound()` IS CALLED HERE, so no `loading.tsx` may be added to this segment or above it (contract
 * §13a).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

/** How many tag names the editor offers as suggestions. The cap is stated on screen. */
const TAG_SUGGESTION_LIMIT = 60;

/** `cache()` so `generateMetadata` and the page body cost one query rather than two. */
const loadPost = cache(async (id: string) => {
  return db.orm.public.Post.where({ id, deletedAt: null })
    .select(
      "id",
      "title",
      "slug",
      "subtitle",
      "excerpt",
      "body",
      "mdx",
      "coverId",
      // The framing is fetched with the cover it frames: the panel opens on what is stored, and a form
      // handed nothing would silently offer to overwrite a framing already in force.
      "coverScreens",
      "authorId",
      "categoryId",
      "researchAreaId",
      "status",
      "publishedAt",
      "publishAt",
      "unpublishAt",
      "deletedAt",
      "isFeatured",
      "seoTitle",
      "seoDescription",
      "seoNoIndex",
      "readingMinutes"
    )
    .include("author", (author) => author.select("id", "name"))
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("name")))
    // The editorial picks this article makes, not the ones made about it. `relatedFrom` is the other
    // direction and belongs to those articles' own editors.
    .include("relatedTo", (related) => related.select("id"))
    .first();
});

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(id);
  return { title: post ? post.title : "Article not found" };
}

export default async function StudioArticlePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudioCapability(
    canWorkOnNews,
    "Editing a news article needs author access or higher. An administrator can raise yours."
  );

  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();

  if (!canWriteVerticalRecord(user, "post", post)) {
    // NEXT'S `forbidden()`, not the `ApiError` helper of the same name from `@/lib/api` (contract §1.9).
    // This is a Server Component: there is no `route()` wrapper to catch a throw, so an `ApiError` here
    // becomes an unhandled server error and the author is shown `app/error.tsx`'s "something went wrong
    // on our side" with a 500 — which is false, and reads as a broken CMS rather than as a refusal.
    // `forbidden()` renders `app/studio/forbidden.tsx` with a real 403.
    forbidden();
  }

  const holdForReview = holdsLiveEditForReview(user, "post", post);
  const pending = await pendingEditFor("post", post.id, user.id);
  const held = holdForReview ? await ownHeldChanges("post", post.id, user.id) : null;

  /** Roles that may be named as an author, derived through the one rank comparison. */
  const authoringRoles: Role[] = ROLES_DESCENDING.filter((role) =>
    hasRank({ id: "role-probe", role }, "AUTHOR")
  );

  const [categories, tagRows, authorRows] = await Promise.all([
    db.orm.public.Category.orderBy([(category) => category.sortOrder.asc(), (category) => category.name.asc()])
      .select("id", "name")
      .all(),
    // Most used first, so the suggestions are the tags the newsroom actually files under.
    db.orm.public.Tag.orderBy([(tag) => tag.posts.count().desc(), (tag) => tag.name.asc()])
      .limit(TAG_SUGGESTION_LIMIT + 1)
      .select("name")
      .all(),
    db.orm.public.User.where({ deletedAt: null })
      .where((candidate) =>
        or(
          and(candidate.isActive.eq(true), candidate.role.in(authoringRoles)),
          // The current author, whatever their role is now — see the header.
          ...(post.authorId ? [candidate.id.eq(post.authorId)] : [])
        )
      )
      .orderBy((candidate) => candidate.name.asc())
      .select("id", "name")
      .all()
  ]);

  const initial: ArticleValue = withHeldValues<ArticleValue>({
    title: post.title,
    slug: post.slug,
    // Nullable columns arrive as `""`: a controlled input handed null switches to uncontrolled and React
    // warns, and the warning is the least of it — the field then stops tracking what is typed into it.
    subtitle: post.subtitle ?? "",
    excerpt: post.excerpt ?? "",
    body: post.body as unknown,
    mdx: post.mdx ?? "",
    coverId: post.coverId,
    // Prisma answers a JSONB column as `JsonValue`; the shape belongs to lib/media/screens.ts, and the
    // route validates it with the same Zod schema on the way back in.
    coverScreens: (post.coverScreens ?? null) as unknown as ScreenFraming | null,
    authorId: post.authorId,
    categoryId: post.categoryId,
    researchAreaId: post.researchAreaId,
    // A refined to-one include is typed nullable; the join row's tag always exists (its foreign key).
    tags: post.tags.flatMap((entry) => (entry.tag ? [entry.tag.name] : [])),
    relatedIds: post.relatedTo.map((related) => related.id),
    isFeatured: post.isFeatured,
    status: post.status,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    publishAt: post.publishAt?.toISOString() ?? null,
    unpublishAt: post.unpublishAt?.toISOString() ?? null,
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
    seoNoIndex: post.seoNoIndex,
    // Recomputed by the editor from what is actually written; this is only the starting value.
    readingMinutes: post.readingMinutes ?? 0
  }, held);

  const origin = (await requestSiteUrl()).replace(/\/+$/, "");
  const live = isLive(post);
  const publicPath = `/news/${post.slug}`;

  return (
    <div className="mx-auto w-full max-w-384 space-y-6">
      <StudioPageHeader
        title={post.title.trim().length > 0 ? post.title : "Untitled article"}
        back={{ href: "/studio/news", label: "News" }}
        breadcrumb={[{ label: "News", href: "/studio/news" }, { label: post.title }]}
        meta={<StatusBadge status={post.status} size="sm" />}
        actions={
          live ? (
            <a
              href={`${origin}${publicPath}`}
              target="_blank"
              rel="noreferrer"
              // Opted out of the unsaved-changes guard: a new tab takes neither the reader nor their
              // typing off this screen.
              data-allow-unsaved=""
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line-200 bg-card px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:border-purple-300 hover:text-purple-700"
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              Read it on the site
            </a>
          ) : null
        }
      />

      {pending ? (
        <PendingEditPanel
          view={held ? { ...pending, fields: [] } : pending}
          canDecide={canPublish(user)}
          formShowsHeld={held !== null}
        />
      ) : null}

      <ArticleEditor
        holdForReview={holdForReview}
        mode="edit"
        postId={post.id}
        initial={initial}
        initialCover={post.cover}
        categories={categories}
        tagSuggestions={tagRows.slice(0, TAG_SUGGESTION_LIMIT).map((tag) => tag.name)}
        tagSuggestionsTruncated={tagRows.length > TAG_SUGGESTION_LIMIT}
        authors={authorRows}
        authorName={post.author?.name ?? null}
        user={user}
        storageReady={storageConfigured()}
        siteOrigin={origin}
      />
    </div>
  );
}
