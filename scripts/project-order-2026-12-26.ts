/**
 * The order of projects on the public site: the projects named in --first at the top, in that order, and
 * every other project after them in the order it has now. All of them are renumbered 0…n-1 in one
 * statement, with one audit entry, as a drag on /studio/projects/order does.
 *
 *   npx tsx scripts/project-order-2026-12-26.ts --first slug1,slug2,slug3            # preview
 *   npx tsx scripts/project-order-2026-12-26.ts --first slug1,slug2,slug3 --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { projectListOrder } from "../lib/projects/order";
import { unique } from "../lib/utils";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/project-order-2026-12-26.ts (operator script)";
const ENTITY_ID = "projects";

type Outcome = "changed" | "done";

interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  sortOrder: number;
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

function firstSlugs(): string[] {
  const at = process.argv.indexOf("--first");
  const value = at === -1 ? undefined : process.argv[at + 1];
  const slugs = (value === undefined || value.startsWith("--") ? "" : value)
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => slug.length > 0);
  if (slugs.length === 0) {
    throw new Error("Pass --first slug1,slug2,…: the projects to put at the top, in that order. Nothing was written.");
  }
  const repeated = unique(slugs.filter((slug, index) => slugs.indexOf(slug) !== index));
  if (repeated.length > 0) {
    throw new Error(`--first names ${repeated.join(", ")} more than once. Nothing was written.`);
  }
  return slugs;
}

function line(row: ProjectRow, index: number, note: string): string {
  const status = row.status === "PUBLISHED" ? "" : ` [${row.status}]`;
  return `  ${String(index + 1).padStart(3)}. ${row.slug} — ${row.title}${status}${note}`;
}

async function main(): Promise<void> {
  const first = firstSlugs();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");

  const outcome = await db.transaction(async (tx): Promise<Outcome> => {
    const current: ProjectRow[] = await tx.orm.public.Project.where({ deletedAt: null })
      .with(projectListOrder)
      .select("id", "slug", "title", "status", "sortOrder")
      .all();

    const bySlug = new Map(current.map((row) => [row.slug, row]));
    const unknown = first.filter((slug) => !bySlug.has(slug));
    if (unknown.length > 0) {
      const binned = new Set(
        (
          await tx.orm.public.Project.where((project) => project.slug.in(unknown))
            .where((project) => project.deletedAt.isNotNull())
            .select("slug")
            .all()
        ).map((row) => row.slug)
      );
      const named = unknown.map((slug) => (binned.has(slug) ? `${slug} (in the recycle bin)` : slug));
      throw new Error(`No project with the slug ${named.join(", ")}. Nothing was written.`);
    }

    const chosen = new Set(first);
    const next = [...first.map((slug) => bySlug.get(slug)!), ...current.filter((row) => !chosen.has(row.slug))];
    const was = new Map(current.map((row, index) => [row.id, index]));

    console.log(`\n1. The order now (${current.length} projects, by their number and then the site's other keys)`);
    current.forEach((row, index) => console.log(line(row, index, `  (number ${row.sortOrder})`)));

    console.log(`\n2. The order ${APPLY ? "written" : "it would write"}`);
    next.forEach((row, index) => {
      const from = was.get(row.id) ?? index;
      console.log(line(row, index, from === index ? "" : `  (was ${from + 1})`));
    });

    if (next.every((row, index) => row.id === current[index]?.id && row.sortOrder === index)) {
      console.log("\n  DONE      the projects already stand in this order, numbered 0 onwards; nothing to write");
      return "done";
    }
    const moved = next.filter((row, index) => was.get(row.id) !== index).length;
    console.log(
      `\n  ${APPLY ? "RENUMBERED" : "WOULD RENUMBER"} ${next.length} projects from 0 to ${next.length - 1}; ${moved} change place`
    );
    if (!APPLY) return "changed";

    const ids = next.map((row) => row.id);
    const { affectedRows } = await tx.execute(
      tx.raw.sql`
        UPDATE "projects" AS p
           SET "sortOrder" = (v."ordinal" - 1)::int
          FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) WITH ORDINALITY AS v("id", "ordinal")
         WHERE p."id" = v."id"
           AND p."deletedAt" IS NULL
      `
        .affectedCount()
        .build()
    );
    if (affectedRows !== ids.length) {
      throw new Error(`${affectedRows} of ${ids.length} projects were renumbered, so the change was rolled back. Run it again.`);
    }

    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Projects",
      entityId: ENTITY_ID,
      entityLabel: "The order of projects",
      before: snapshot({ order: current.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sortOrder })) }),
      after: snapshot({ id: ENTITY_ID, order: ids }),
      userAgent: USER_AGENT
    });
    return "changed";
  });

  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
  if (APPLY && outcome === "changed") {
    console.log("The Projects page shows the new order within five minutes (its revalidate window), or at once after any save in the studio.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
