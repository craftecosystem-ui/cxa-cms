/**
 * The order of the News page: every article numbered 0…n-1 in the order the page shows now, with the
 * articles named in --first moved to the top and those named in --last moved to the bottom, each in the
 * order given. One statement and one audit entry, as a drag on /studio/news/order does. It needs the
 * `posts.sortOrder` column, so it runs after the release that adds it is live.
 *
 *   npx tsx scripts/news-order-2026-12-26.ts [--first slug,…] [--last slug,…]            # preview
 *   npx tsx scripts/news-order-2026-12-26.ts [--first slug,…] [--last slug,…] --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { newsListOrder } from "../lib/news/order";
import { unique } from "../lib/utils";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/news-order-2026-12-26.ts (operator script)";
const ENTITY_ID = "news";

type Outcome = "changed" | "done" | "waits";

interface PostRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  sortOrder: number;
  publishedAt: Date | null;
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

function slugsAfter(flag: string): string[] {
  const at = process.argv.indexOf(flag);
  if (at === -1) return [];
  const value = process.argv[at + 1];
  const slugs = (value === undefined || value.startsWith("--") ? "" : value)
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => slug.length > 0);
  if (slugs.length === 0) throw new Error(`${flag} needs slug1,slug2,…. Nothing was written.`);
  return slugs;
}

function line(row: PostRow, index: number, note: string): string {
  const status = row.status === "PUBLISHED" ? "" : ` [${row.status}]`;
  const on = row.publishedAt ? ` (${row.publishedAt.toISOString().slice(0, 10)})` : "";
  return `  ${String(index + 1).padStart(3)}. ${row.slug}${on}${status}${note}`;
}

async function hasColumn(): Promise<boolean> {
  const rows = await db.query(
    db.raw.sql`
      SELECT count(*)::int AS n
        FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'sortOrder'
    `
      .returnsRow({ n: "pg/int4@1" })
      .build()
  );
  return (rows[0]?.n ?? 0) === 1;
}

async function main(): Promise<void> {
  const first = slugsAfter("--first");
  const last = slugsAfter("--last");
  const named = [...first, ...last];
  const repeated = unique(named.filter((slug, index) => named.indexOf(slug) !== index));
  if (repeated.length > 0) throw new Error(`${repeated.join(", ")} named more than once. Nothing was written.`);
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");

  if (!(await hasColumn())) {
    console.log("\n  WAITS     posts.sortOrder is not in this database yet: deploy the release that adds it, then run this again");
    console.log(`\nrecords: ${JSON.stringify({ waits: 1 })}`);
    process.exitCode = 2;
    return;
  }

  const outcome = await db.transaction(async (tx): Promise<Outcome> => {
    const current: PostRow[] = await tx.orm.public.Post.where({ deletedAt: null })
      .with(newsListOrder)
      .select("id", "slug", "title", "status", "sortOrder", "publishedAt")
      .all();

    const bySlug = new Map(current.map((row) => [row.slug, row]));
    const unknown = named.filter((slug) => !bySlug.has(slug));
    if (unknown.length > 0) throw new Error(`No article with the slug ${unknown.join(", ")}. Nothing was written.`);

    const pinned = new Set(named);
    const next = [
      ...first.map((slug) => bySlug.get(slug)!),
      ...current.filter((row) => !pinned.has(row.slug)),
      ...last.map((slug) => bySlug.get(slug)!)
    ];
    const was = new Map(current.map((row, index) => [row.id, index]));

    console.log(`\n1. The order now (${current.length} articles, by their number and then their publication date)`);
    current.forEach((row, index) => console.log(line(row, index, `  (number ${row.sortOrder})`)));

    console.log(`\n2. The order ${APPLY ? "written" : "it would write"}`);
    next.forEach((row, index) => {
      const from = was.get(row.id) ?? index;
      console.log(line(row, index, from === index ? "" : `  (was ${from + 1})`));
    });

    if (next.every((row, index) => row.id === current[index]?.id && row.sortOrder === index)) {
      console.log("\n  DONE      the articles already stand in this order, numbered 0 onwards; nothing to write");
      return "done";
    }
    const moved = next.filter((row, index) => was.get(row.id) !== index).length;
    console.log(`\n  ${APPLY ? "RENUMBERED" : "WOULD RENUMBER"} ${next.length} articles from 0 to ${next.length - 1}; ${moved} change place`);
    if (!APPLY) return "changed";

    const ids = next.map((row) => row.id);
    const { affectedRows } = await tx.execute(
      tx.raw.sql`
        UPDATE "posts" AS p
           SET "sortOrder" = (v."ordinal" - 1)::int
          FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) WITH ORDINALITY AS v("id", "ordinal")
         WHERE p."id" = v."id"
           AND p."deletedAt" IS NULL
      `
        .affectedCount()
        .build()
    );
    if (affectedRows !== ids.length) {
      throw new Error(`${affectedRows} of ${ids.length} articles were renumbered, so the change was rolled back. Run it again.`);
    }

    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "News",
      entityId: ENTITY_ID,
      entityLabel: "The order of news",
      before: snapshot({ order: current.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sortOrder })) }),
      after: snapshot({ id: ENTITY_ID, order: ids }),
      userAgent: USER_AGENT
    });
    return "changed";
  });

  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
  if (APPLY && outcome === "changed") {
    console.log("The News page shows the new order within five minutes (its revalidate window), or at once after any save in the studio.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
