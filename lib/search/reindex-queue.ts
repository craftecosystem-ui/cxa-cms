import "server-only";

import { and, or } from "@prisma/orm-postgres/orm-client";

import type { TxClient } from "@/lib/audit";
import { db } from "@/lib/db";
import { syncSearchDocument } from "@/lib/studio/crud";

/**
 * Search records a rename or merge could not re-index inside its own transaction.
 *
 * A category or tag rename re-indexes at most `REINDEX_LIMIT` records while the write is open, so a
 * category holding thousands of articles cannot hold a transaction for a full re-index. The rest are
 * queued here, in the same transaction, and each run of the publish cron indexes up to `DRAIN_BATCH`
 * of them, oldest first. `reindexAll` empties the queue, because it rewrites everything.
 */
export const REINDEX_LIMIT = 500;
const DRAIN_BATCH = 500;
const CHUNK = 100;
const DRAIN_BUDGET_MS = 20_000;

export type QueuedEntityType = "post" | "event";

/** A twin of the select in `news/[id]/route.ts`. A column missing here loses a field from the index. */
export const POST_INDEX = db.orm.public.Post.fragment((posts) =>
  posts
    .select(
      "id",
      "slug",
      "title",
      "subtitle",
      "excerpt",
      "body",
      "mdx",
      "status",
      "publishedAt",
      "publishAt",
      "unpublishAt",
      "deletedAt"
    )
    .include("category", (category) => category.select("name"))
    .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("name")))
);

/** A twin of the select in `news/tags/[id]/route.ts`: the columns `searchDocFromEvent` reads. */
export const EVENT_INDEX = db.orm.public.CoeEvent.fragment((events) =>
  events
    .select(
      "id",
      "slug",
      "title",
      "subtitle",
      "summary",
      "body",
      "mode",
      "venue",
      "address",
      "status",
      "publishedAt",
      "deletedAt"
    )
    .include("tags", (tags) => tags.select("tagId").include("tag", (tag) => tag.select("name")))
);

/** Queue records for the cron to re-index. A record already queued stays queued once. */
export async function queueReindex(tx: TxClient, entityType: QueuedEntityType, ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  return tx.orm.public.SearchReindexQueue.createAndCount(
    ids.map((entityId) => ({ entityType, entityId })),
    { onConflict: "skip" }
  );
}

/**
 * Index the oldest queued records and take them off the queue, in chunks of `CHUNK` with a transaction
 * each, until `DRAIN_BATCH` are done or `DRAIN_BUDGET_MS` has passed. Each chunk is idempotent, so one
 * cut short by a timeout is simply indexed again on the next run.
 */
export async function drainReindexQueue(): Promise<{ indexed: number; remaining: number }> {
  const startedAt = Date.now();
  let indexed = 0;

  while (indexed < DRAIN_BATCH && Date.now() - startedAt < DRAIN_BUDGET_MS) {
    const chunk = await db.orm.public.SearchReindexQueue.orderBy((entry) => entry.queuedAt.asc())
      .limit(CHUNK)
      .select("entityType", "entityId")
      .all()
      .toArray();
    if (chunk.length === 0) break;

    const postIds = chunk.filter((row) => row.entityType === "post").map((row) => row.entityId);
    const eventIds = chunk.filter((row) => row.entityType === "event").map((row) => row.entityId);

    await db.transaction(async (tx) => {
      const now = new Date();
      if (postIds.length > 0) {
        const rows = await tx.orm.public.Post.where((post) => post.id.in(postIds)).with(POST_INDEX).all();
        for (const row of rows) await syncSearchDocument(tx, "post", row, now);
      }
      if (eventIds.length > 0) {
        const rows = await tx.orm.public.CoeEvent.where((event) => event.id.in(eventIds)).with(EVENT_INDEX).all();
        for (const row of rows) await syncSearchDocument(tx, "event", row, now);
      }
      await tx.orm.public.SearchReindexQueue.where((entry) =>
        or(...chunk.map((row) => and(entry.entityType.eq(row.entityType), entry.entityId.eq(row.entityId))))
      ).deleteAndCount();
    });
    indexed += chunk.length;
  }

  const remaining =
    indexed === 0 ? 0 : (await db.orm.public.SearchReindexQueue.aggregate((count) => ({ n: count.count() }))).n;
  return { indexed, remaining };
}
