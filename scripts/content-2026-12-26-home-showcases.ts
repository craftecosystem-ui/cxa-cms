import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { parseSectionData } from "../lib/sections/schema";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-home-showcases.ts (operator script)";
const HOME_SLUG = "";

type Outcome = "changed" | "done" | "conflict" | "missing";
type Data = Record<string, unknown>;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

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

function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

async function homeSection(tx: Transaction, type: "EVENT_SHOWCASE" | "PARTNER_LOGOS", heading: string) {
  const page = await tx.orm.public.Page.where({ slug: HOME_SLUG, deletedAt: null })
    .select("id", "title")
    .include("sections", (sections) => sections.where({ type }).orderBy((section) => section.position.asc()))
    .first();
  if (!page) return { page: null, section: null, found: 0 };
  const matches = (page.sections as Section[]).filter((section) => asObject(section.data).heading === heading);
  return { page, section: matches.length === 1 ? (matches[0] ?? null) : null, found: matches.length };
}

async function eventsAllWhen(): Promise<Outcome> {
  const name = "What is on";
  return db.transaction(async (tx) => {
    const { page, section, found } = await homeSection(tx, "EVENT_SHOWCASE", name);
    if (!page || !section) {
      console.log(`  MISSING   ${name}: expected one EVENT_SHOWCASE block headed "${name}" on the home page, found ${found}`);
      return "missing";
    }
    const raw = asObject(section.data);
    if (raw.when === "all") return "done";
    if (raw.when !== "upcoming") {
      console.log(`  SKIPPED   ${name} (${section.id}): when is ${JSON.stringify(raw.when)}, edited since; left alone`);
      return "conflict";
    }
    const next: Data = { ...raw, when: "all" };
    const check = parseSectionData("EVENT_SHOWCASE", next);
    if (!check.ok) throw new Error(`${name}: the new payload does not parse: ${check.message}`);
    console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} ${name} (${section.id}): when "upcoming" -> "all", so the latest events show while none is still to come`);
    if (!APPLY) return "changed";
    const after = written(
      `${name} ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${section.label ?? name}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function partnersHiddenWhileNone(): Promise<Outcome> {
  const name = "Working with";
  return db.transaction(async (tx) => {
    const { page, section, found } = await homeSection(tx, "PARTNER_LOGOS", name);
    if (!page || !section) {
      console.log(`  MISSING   ${name}: expected one PARTNER_LOGOS block headed "${name}" on the home page, found ${found}`);
      return "missing";
    }
    if (!section.isVisible) return "done";
    const shown = await tx.orm.public.Partner.where({ deletedAt: null, isVisible: true }).aggregate((rows) => ({ n: rows.count() }));
    if (shown.n > 0) {
      console.log(`  SKIPPED   ${name} (${section.id}): ${shown.n} partners are shown now, so the block has logos to show; left visible`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD HIDE"} ${name} (${section.id}): no partner is shown, so the block would only say "No partners to show yet"`);
    if (!APPLY) return "changed";
    const after = written(
      `${name} ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ isVisible: false })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${section.label ?? name}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  for (const step of [eventsAllWhen, partnersHiddenWhileNone]) {
    const outcome = await step();
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }
  console.log(`\nrecords: ${JSON.stringify(tally)}`);
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
