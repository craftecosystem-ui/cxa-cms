import "server-only";

import type { Prisma } from "@prisma/client";

import type { TxClient } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { syncSearchDocument } from "@/lib/studio/crud";

/**
 * Search records a rename or merge could not re-index inside its own transaction.
 *
 * A category or tag rename re-indexes at most `REINDEX_LIMIT` records while the write is open, so a
 * category holding thousands of articles cannot hold a transaction for a full re-index. The rest are
 * queued here, in the same transaction, and the publish cron (every five minutes) indexes up to
 * `DRAIN_BATCH` of them per run, oldest first. `reindexAll` empties the queue, because it rewrites
 * everything.
 */
export const REINDEX_LIMIT = 500;
const DRAIN_BATCH = 500;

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

/** Index the oldest queued records and take them off the queue. Returns how many were taken off. */
export async function drainReindexQueue(): Promise<{ indexed: number; remaining: number }> {
  const batch = await prisma.searchReindexQueue.findMany({
    orderBy: { queuedAt: "asc" },
    take: DRAIN_BATCH,
    select: { entityType: true, entityId: true }
  });
  if (batch.length === 0) return { indexed: 0, remaining: 0 };

  const postIds = batch.filter((row) => row.entityType === "post").map((row) => row.entityId);
  const eventIds = batch.filter((row) => row.entityType === "event").map((row) => row.entityId);
  const unknown = batch.filter((row) => row.entityType !== "post" && row.entityType !== "event");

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
      where: {
        OR: [
          ...(postIds.length > 0 ? [{ entityType: "post", entityId: { in: postIds } }] : []),
          ...(eventIds.length > 0 ? [{ entityType: "event", entityId: { in: eventIds } }] : []),
          ...unknown.map((row) => ({ entityType: row.entityType, entityId: row.entityId }))
        ]
      }
    });
  });

  const remaining = await prisma.searchReindexQueue.count();
  return { indexed: postIds.length + eventIds.length, remaining };
}
