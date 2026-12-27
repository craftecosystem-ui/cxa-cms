/**
 * The question “Can I walk through a craft gallery online?” points at the walkthroughs' own project pages,
 * now that the shared Virtual galleries project is archived (scripts/content-2026-12-27-walkthroughs.ts).
 * One sentence of one answer changes, wherever a questions-and-answers block holds it.
 *
 *   npx tsx scripts/content-2026-12-27-faq-walkthroughs.ts           # preview
 *   npx tsx scripts/content-2026-12-27-faq-walkthroughs.ts --apply   # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { count, snapshot, written, type Outcome, type Tally } from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-faq-walkthroughs.ts (operator script)";

const FROM = "The Virtual galleries project page links to the walkthroughs.";
const TO = "Each walkthrough has its own page under Projects, with a link to enter it.";

async function pointAtProjects(sectionId: string): Promise<Outcome | null> {
  return db.transaction(async (tx) => {
    const section = await tx.orm.public.PageSection.where({ id: sectionId }).first();
    if (!section) return "missing";
    const data = JSON.stringify(section.data);
    if (data.includes(TO)) return "done";
    const found = data.split(FROM).length - 1;
    if (found === 0) return null;
    if (found !== 1) {
      console.log(`  SKIPPED   block ${sectionId}: it holds the sentence ${found} times; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} block ${sectionId}\n    - ${FROM}\n    + ${TO}`);
    if (!APPLY) return "changed";
    const after = written(
      `Block ${sectionId}`,
      await tx.orm.public.PageSection.where({ id: sectionId }).updateFirst({ data: JSON.parse(data.replace(FROM, TO)) as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: sectionId,
      entityLabel: section.label ?? "Questions and answers",
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Tally = {};
  const sections = await db.orm.public.PageSection.where({ type: "FAQ" }).select("id").all();
  for (const section of sections) {
    const outcome = await pointAtProjects(section.id);
    if (outcome) count(tally, outcome);
  }
  if (Object.keys(tally).length === 0) {
    console.log("  SKIPPED   no questions-and-answers block holds the sentence; it was edited since");
    count(tally, "conflict");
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
