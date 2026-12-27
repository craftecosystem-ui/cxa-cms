/**
 * Every questions-and-answers block lets a reader keep several answers open at once.
 *
 * The owner, on the About page's questions (27 December 2026): the list is closed by default, and "when
 * people start exploring, they should keep on adding". A block's `allowMultipleOpen` switch decides that,
 * and the About block has it off, so opening one answer closes the last. This turns the switch on for
 * every FAQ block on a page that has not been deleted, and touches nothing else in the payload.
 *
 * A block whose payload does not parse is reported and left alone, as is one already switched on. One
 * audit entry per block changed, with the payload before and after, so the studio's history shows it.
 *
 *   npx tsx scripts/content-2026-12-27-faq-open-several.ts            # preview
 *   npx tsx scripts/content-2026-12-27-faq-open-several.ts --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { parseSectionData } from "../lib/sections/schema";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { count, snapshot, written, type Outcome, type Tally } from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-faq-open-several.ts (operator script)";

type Data = Record<string, unknown>;

function asObject(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
}

function stored(raw: Data): string {
  return "allowMultipleOpen" in raw ? JSON.stringify(raw.allowMultipleOpen) : "(not stored)";
}

async function openSeveral(sectionId: string): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const section = await tx.orm.public.PageSection.where({ id: sectionId, type: "FAQ" }).first();
    if (!section) {
      console.log(`  MISSING   FAQ block ${sectionId}`);
      return "missing";
    }
    const page = await tx.orm.public.Page.where({ id: section.pageId }).select("slug", "title").first();
    const where = `/${page?.slug ?? "?"} — ${section.label ?? "Questions and answers"} (${section.id})`;
    const raw = asObject(section.data);
    const parsed = parseSectionData("FAQ", raw);
    if (!parsed.ok) {
      console.log(`  SKIPPED   ${where}: its payload does not parse (${parsed.message}); left alone`);
      return "conflict";
    }
    const questions = parsed.data.items.length;
    const visible = section.isVisible ? "" : " [hidden block]";
    if (raw.allowMultipleOpen === true) {
      console.log(`  DONE      ${where}${visible}: ${questions} questions, several already open at once`);
      return "done";
    }

    const next: Data = { ...raw, allowMultipleOpen: true };
    const check = parseSectionData("FAQ", next);
    if (!check.ok) throw new Error(`${where}: the new payload does not parse: ${check.message}`);

    console.log(
      `  ${APPLY ? "CHANGED  " : "WOULD SET"} ${where}${visible}: ${questions} questions, allowMultipleOpen ${stored(raw)} → true`
    );
    if (!APPLY) return "changed";

    const after = written(
      `FAQ ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page?.title ?? section.pageId} — ${section.label ?? "Questions and answers"}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log("Every questions-and-answers block keeps several answers open at once\n");

  const pages = await db.orm.public.Page.where({ deletedAt: null }).select("id").all();
  const live = new Set(pages.map((page) => page.id));
  const sections = (await db.orm.public.PageSection.where({ type: "FAQ" }).select("id", "pageId", "position").all())
    .filter((section) => live.has(section.pageId))
    .sort((a, b) => a.pageId.localeCompare(b.pageId) || a.position - b.position);
  console.log(`FAQ blocks on pages that are not deleted: ${sections.length}`);

  const tally: Tally = {};
  for (const section of sections) count(tally, await openSeveral(section.id));

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\naudit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
