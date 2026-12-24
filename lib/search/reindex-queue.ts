import "server-only";

import type { Prisma } from "@prisma/client";

import type { TxClient } from "@/lib/audit";
import { db, prisma } from "@/lib/db";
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
const POST_INDEX_SELECT = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  excerpt: true,
  body: true,
  mdx: true,
  status: true,
  publishedAt: true,
  publishAt: true,
  unpublishAt: true,
  deletedAt: true,
  category: { select: { name: true } },
  tags: { select: { tag: { select: { name: true } } } }
} as const satisfies Prisma.PostSelect;

/** A twin of the select in `news/tags/[id]/route.ts`: the columns `searchDocFromEvent` reads. */
const EVENT_INDEX_SELECT = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  summary: true,
  body: true,
  mode: true,
  venue: true,
  address: true,
  status: true,
  publishedAt: true,
  deletedAt: true,
  tags: { select: { tag: { select: { name: true } } } }
} as const satisfies Prisma.CoeEventSelect;

/** Queue records for the cron to re-index. A record already queued stays queued once. */
export async function queueReindex(tx: TxClient, entityType: QueuedEntityType, ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const queued = await tx.searchReindexQueue.createMany({
    data: ids.map((entityId) => ({ entityType, entityId })),
    skipDuplicates: true
  });
  return queued.count;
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

    await prisma.$transaction(async (tx) => {
      const now = new Date();
      if (postIds.length > 0) {
        const rows = await tx.post.findMany({ where: { id: { in: postIds } }, select: POST_INDEX_SELECT });
        for (const row of rows) await syncSearchDocument(tx, "post", row, now);
      }
      if (eventIds.length > 0) {
        const rows = await tx.coeEvent.findMany({ where: { id: { in: eventIds } }, select: EVENT_INDEX_SELECT });
        for (const row of rows) await syncSearchDocument(tx, "event", row, now);
      }
      await tx.searchReindexQueue.deleteMany({
        where: { OR: chunk.map((row) => ({ entityType: row.entityType, entityId: row.entityId })) }
      });
    });
    indexed += chunk.length;
  }

  const remaining =
    indexed === 0 ? 0 : (await db.orm.public.SearchReindexQueue.aggregate((count) => ({ n: count.count() }))).n;
  return { indexed, remaining };
}
