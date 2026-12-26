import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { parseSectionData } from "../lib/sections/schema";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-home-projects.ts (operator script)";
const HOME_SLUG = "";
const HEADING = "Work in progress";
const SLUGS = ["kala-vigyan", "field-repository", "design-repository"] as const;

type Outcome = "changed" | "done" | "conflict" | "missing";
type Data = Record<string, unknown>;

interface Section {
  id: string;
  type: string;
  position: number;
  label: string | null;
  data: JsonValue;
  isVisible: boolean;
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function asObject(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
}

function sameList(a: unknown, b: readonly string[]): boolean {
  return Array.isArray(a) && a.length === b.length && a.every((entry, index) => entry === b[index]);
}

async function homeProjects(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const page = await tx.orm.public.Page.where({ slug: HOME_SLUG, deletedAt: null })
      .select("id", "title")
      .include("sections", (sections) =>
        sections.where({ type: "PROJECT_SHOWCASE" }).orderBy((section) => section.position.asc())
      )
      .first();
    const matches = page ? (page.sections as Section[]).filter((section) => asObject(section.data).heading === HEADING) : [];
    const section = matches.length === 1 ? matches[0] : undefined;
    if (!page || !section) {
      console.log(`  MISSING   ${HEADING}: expected one PROJECT_SHOWCASE block headed "${HEADING}" on the home page, found ${matches.length}`);
      return "missing";
    }

    const rows = await tx.orm.public.Project.where((project) => project.slug.in([...SLUGS]))
      .select("id", "slug", "title", "status", "deletedAt", "coverId", "coverScreens")
      .include("cover", (cover) => cover.select("fileName"))
      .all();
    const bySlug = new Map(rows.map((row) => [row.slug, row]));
    console.log(`\n  The projects, in the order the block will show them:`);
    const unusable: string[] = [];
    SLUGS.forEach((slug, index) => {
      const row = bySlug.get(slug);
      const state = !row
        ? "NO SUCH PROJECT"
        : row.deletedAt
          ? "IN THE RECYCLE BIN"
          : row.status !== "PUBLISHED"
            ? row.status
            : "published";
      if (!row || row.deletedAt || row.status !== "PUBLISHED") unusable.push(`${slug} (${state})`);
      const cover = row?.cover?.fileName ?? (row ? "no cover; the card falls back to its first gallery picture, then its research area's cover" : "");
      console.log(`    ${index + 1}. ${slug} — ${row?.title ?? "?"} [${state}]${cover ? `; card picture: ${cover}` : ""}`);
    });
    if (unusable.length > 0) {
      console.log(`  MISSING   ${HEADING} (${section.id}): a hand-picked block leaves out any project that is not live, so nothing is written while ${unusable.join(", ")}`);
      return "missing";
    }

    const ids = SLUGS.map((slug) => bySlug.get(slug)!.id);
    const raw = asObject(section.data);
    const limit = typeof raw.limit === "number" ? raw.limit : 0;
    if (raw.mode === "manual" && sameList(raw.ids, ids) && limit >= ids.length) return "done";
    if (raw.mode !== "latest" || !sameList(raw.ids, [])) {
      console.log(`  SKIPPED   ${HEADING} (${section.id}): mode ${JSON.stringify(raw.mode)} with ${Array.isArray(raw.ids) ? raw.ids.length : 0} chosen, edited since; left alone`);
      return "conflict";
    }

    const next: Data = { ...raw, mode: "manual", ids, limit: Math.max(limit, ids.length) };
    const check = parseSectionData("PROJECT_SHOWCASE", next);
    if (!check.ok) throw new Error(`${HEADING}: the new payload does not parse: ${check.message}`);
    console.log(
      `\n  ${APPLY ? "CHANGED" : "WOULD SET"} ${HEADING} (${section.id}): mode "latest" -> "manual", ids -> [${SLUGS.join(", ")}]` +
        (limit < ids.length ? `, limit ${limit} -> ${ids.length}` : `, limit ${limit} kept`)
    );
    if (!APPLY) return "changed";
    const after = await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue });
    if (after === null) throw new Error(`${HEADING} ${section.id} is no longer there to update.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${section.label ?? HEADING}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const outcome = await homeProjects();
  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
  if (outcome === "missing" || outcome === "conflict") process.exitCode = 2;
  if (APPLY && outcome === "changed") {
    console.log("The home page shows the three projects within five minutes (its revalidate window).");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
