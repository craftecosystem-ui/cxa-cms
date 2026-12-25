import { wrongTypeError, z } from "@/lib/zod";

import { assertSameOrigin, ok, route } from "@/lib/api";
import { mutateWithHistory, type TxClient } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { canManageContent } from "@/lib/permissions";
import { POST_INDEX, REINDEX_LIMIT, queueReindex } from "@/lib/search/reindex-queue";
import {
  buildAuditContext,
  fieldProblem,
  found,
  parseStudioJson,
  syncSearchDocument
} from "@/lib/studio/crud";

/**
 * Merge one news category into another: move every article, then remove the category — in ONE transaction.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE TRANSACTION IS THE WHOLE POINT. The move and the removal are two statements describing one decision;
 * committed separately, a failure between them leaves either a category nobody can reach holding articles,
 * or articles unfiled with the category still there. Both are worse than the merge not happening.
 *
 * ⚠ MERGING A CATEGORY INTO ITSELF IS REFUSED. It reads as a harmless no-op and is the opposite: every
 * article would be "moved" to the category that is about to be deleted, and the delete would then unfile all
 * of them (`Post.categoryId` is `onDelete: SetNull`). It is refused against the field the reader chose in,
 * so the dialog can say which box is wrong.
 *
 * ARTICLES IN THE RECYCLE BIN MOVE TOO, and they are counted separately.
 *
 * They must move: the source category is about to cease to exist, and a recycled article still pointing at
 * it would be silently unfiled the moment it goes. They are counted separately because the screen's promise
 * — "14 articles move to Craft" — is about the articles a reader can see, and the two numbers answer
 * different questions.
 *
 * THE MOVED ARTICLES ARE RE-INDEXED, because a category's name is part of what its articles match.
 * `searchDocFromPost()` folds `category.name` into each post's keywords (lib/search/index.ts), so after a
 * merge every moved article should match the surviving name and stop matching the removed one. The re-index
 * runs inside the same transaction as the move (contract §9).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const mergeBody = z.object({
  /** The category the articles end up in. The screen calls this "Move the articles to". */
  intoId: z
    .string({ error: wrongTypeError("Choose which category the articles should move to.") })
    .trim()
    .min(1, "Choose which category the articles should move to.")
    .max(40, "That does not look like a reference to a category.")
});

/**
 * The row a write inside the transaction touched. None is the race Prisma 7 threw on (somebody else removed
 * the category between the read above and the delete), and it still throws, so the move, the re-index and
 * the audit entry roll back with it and the answer is the same 500 — never "merged" for a merge that did
 * nothing.
 */
function written<T>(row: T | null): T {
  if (row === null) throw new Error("The category disappeared while it was being merged.");
  return row;
}

/**
 * Re-index articles with `POST_INDEX` (lib/search/reindex-queue.ts), the one select every re-index of a post
 * reads, so a column cannot go missing from one copy and quietly lose a field from the search document.
 */
async function reindexPosts(tx: TxClient, ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const rows = await tx.orm.public.Post.where((post) => post.id.in([...ids]))
    .with(POST_INDEX)
    .all();
  // One `now` for the batch, so publication state is resolved against a single instant.
  const now = new Date();
  for (const row of rows) await syncSearchDocument(tx, "post", row, now);
  return rows.length;
}

function articles(count: number): string {
  return count === 1 ? "1 article" : `${count} articles`;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const POST = route(async (request: Request, context: RouteContext) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canManageContent,
    "Merging categories needs editor access or higher, because it moves other people's articles. An administrator can raise yours."
  );

  const { id } = await context.params;
  const body = await parseStudioJson(request, mergeBody);

  if (body.intoId === id) {
    throw fieldProblem(
      "intoId",
      "A category cannot be merged into itself. Choose a different category for the articles to move to — merging it into itself would remove it and leave every article unfiled."
    );
  }

  const source = found(
    await db.orm.public.Category.where({ id })
      .select("id", "name", "slug", "description")
      .include("posts", (posts) => posts.where({ deletedAt: null }).count())
      .first(),
    "The category you are merging"
  );

  const target = found(
    await db.orm.public.Category.where({ id: body.intoId }).select("id", "name", "slug").first(),
    "The category you are merging into"
  );

  let moved = 0;
  let movedFromRecycleBin = 0;
  let reindexed = 0;
  let reindexTruncated = false;

  await mutateWithHistory<{ id: string }>(
    buildAuditContext(request, user),
    {
      /**
       * DELETE is the honest verb: at the end of this the category does not exist. `after` records where its
       * articles went, so the audit log answers "what happened to Textiles" in one entry rather than leaving
       * somebody to correlate a delete with a bulk update.
       */
      action: "DELETE",
      entityType: "Category",
      entityLabel: source.name,
      before: {
        name: source.name,
        slug: source.slug,
        description: source.description,
        articles: source.posts
      },
      revise: false
    },
    async (tx) => {
      /**
       * The ids first, because the move below answers with a count, not with them, and the search index
       * needs to know which articles changed. Read inside the transaction, so the set cannot shift between
       * the read and the write.
       */
      const affected = await tx.orm.public.Post.where({ categoryId: source.id }).select("id", "deletedAt").all();

      const live = affected.filter((post) => post.deletedAt === null);
      moved = live.length;
      movedFromRecycleBin = affected.length - live.length;

      // One statement for every article, including the recycled ones — see the header.
      await tx.orm.public.Post.where({ categoryId: source.id }).updateAndCount({ categoryId: target.id });

      written(await tx.orm.public.Category.where({ id: source.id }).select("id").deleteFirst());

      // Only the live ones: a soft-deleted article is not in the index at all, so re-indexing it would put a
      // recycled article into public search results.
      reindexTruncated = live.length > REINDEX_LIMIT;
      reindexed = await reindexPosts(
        tx,
        live.slice(0, REINDEX_LIMIT).map((post) => post.id)
      );
      await queueReindex(tx, "post", live.slice(REINDEX_LIMIT).map((post) => post.id));

      return {
        id: source.id,
        mergedIntoId: target.id,
        mergedIntoName: target.name,
        articlesMoved: moved,
        articlesMovedFromRecycleBin: movedFromRecycleBin
      };
    }
  );

  /**
   * Separate sentences rather than one with a count in it. "Nothing was filed under Textiles" would be a lie
   * if the only articles filed under it were in the recycle bin — and those did move.
   */
  const parts: string[] = [];
  if (moved > 0) {
    parts.push(`${articles(moved)} ${moved === 1 ? "is" : "are"} now filed under “${target.name}”.`);
  } else if (movedFromRecycleBin === 0) {
    parts.push(`Nothing was filed under “${source.name}”, so no article changed.`);
  }
  parts.push(`“${source.name}” has been removed, and /news/category/${source.slug} no longer exists.`);
  if (movedFromRecycleBin > 0) {
    parts.push(
      `${articles(movedFromRecycleBin)} in the recycle bin ${movedFromRecycleBin === 1 ? "was" : "were"} re-filed under “${target.name}”, so restoring ${movedFromRecycleBin === 1 ? "it" : "them"} keeps a category.`
    );
  }
  if (reindexTruncated) {
    parts.push(
      `The site's own search has been brought up to date for the first ${articles(reindexed)}; the rest are queued, and the publish job indexes them 500 at a time. They can still be found by their own words meanwhile.`
    );
  }

  return ok({
    merged: true,
    into: target,
    removed: { id: source.id, name: source.name, slug: source.slug },
    moved,
    movedFromRecycleBin,
    reindexed,
    reindexTruncated,
    message: parts.join(" ")
  });
});
