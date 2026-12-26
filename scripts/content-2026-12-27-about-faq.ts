import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { parseSectionData } from "../lib/sections/schema";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { count, sentenceProblems, snapshot, textProblems, written, type Outcome, type Tally } from "./report-content-2026-12";
import { FAQ_FROM, FAQ_TO } from "./content-2026-12-27";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-about-faq.ts (operator script)";
const PAGE_SLUG = "about";

type Data = Record<string, unknown>;

const KEPT: ReadonlySet<string> = new Set(FAQ_FROM.map((item) => item.question));
const WANTED = FAQ_TO.map(({ question, answer }) => ({ answer, question }));

function asObject(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
}

function checkData(): void {
  const problems: string[] = [];
  const questions = new Set<string>();
  for (const item of FAQ_TO) {
    if (questions.has(item.question)) problems.push(`${item.question}: asked twice`);
    questions.add(item.question);
    if (KEPT.has(item.question)) continue;
    problems.push(...textProblems(`question “${item.question}”`, item.question));
    if (!item.question.endsWith("?")) problems.push(`question “${item.question}”: not a question`);
    problems.push(...sentenceProblems(`answer to “${item.question}”`, item.answer));
    if (item.source.length === 0) problems.push(`answer to “${item.question}”: no source`);
  }
  for (const item of FAQ_FROM) if (!FAQ_TO.some((wanted) => wanted.question === item.question && wanted.answer === item.answer)) problems.push(`${item.question}: dropped or changed`);
  const parsed = parseSectionData("FAQ", { heading: "Questions and answers", items: WANTED });
  if (!parsed.ok) problems.push(`the questions do not fit the block: ${parsed.message}`);
  if (problems.length > 0) throw new Error(`The questions this script writes have problems:\n${problems.join("\n")}`);
}

async function rewrite(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const page = await tx.orm.public.Page.where({ slug: PAGE_SLUG, deletedAt: null })
      .select("id", "title")
      .include("sections", (sections) => sections.where({ type: "FAQ" }).orderBy((section) => section.position.asc()))
      .first();
    if (!page) {
      console.log(`  MISSING   page ${PAGE_SLUG}`);
      return "missing";
    }
    const [section, ...others] = page.sections;
    if (!section || others.length > 0) {
      console.log(`  MISSING   the About page's questions: expected one FAQ block, found ${page.sections.length}`);
      return "missing";
    }
    const raw = asObject(section.data);
    const parsed = parseSectionData("FAQ", raw);
    if (!parsed.ok) {
      console.log(`  SKIPPED   the About page's questions (${section.id}): its payload does not parse (${parsed.message}); left alone`);
      return "conflict";
    }
    const stored = parsed.data.items;
    if (isDeepStrictEqual(stored, WANTED)) return "done";
    if (!isDeepStrictEqual(stored, FAQ_FROM)) {
      console.log(`  SKIPPED   the About page's questions (${section.id}): ${stored.length} questions, edited since 25 December 2026; left alone`);
      return "conflict";
    }

    const next: Data = { ...raw, items: WANTED };
    const check = parseSectionData("FAQ", next);
    if (!check.ok) throw new Error(`The About page's questions: the new payload does not parse: ${check.message}`);

    console.log(`  ${APPLY ? "CHANGED  " : "WOULD SET"} the About page's questions (${section.id}): ${stored.length} → ${WANTED.length}, the ${stored.length} kept word for word`);
    for (const [index, item] of FAQ_TO.entries()) {
      if (KEPT.has(item.question)) {
        console.log(`   ${String(index + 1).padStart(2)}. = ${item.question}`);
        continue;
      }
      console.log(`   ${String(index + 1).padStart(2)}. + ${item.question}\n         ${item.answer}\n         source: ${item.source}`);
    }
    if (!APPLY) return "changed";

    const after = written(
      `FAQ ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({ data: next as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${section.label ?? "Questions and answers"}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log(`The About page's questions and answers, from ${FAQ_FROM.length} to ${FAQ_TO.length}, each answered from the site or the reports\n`);

  const tally: Tally = {};
  count(tally, await rewrite());

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\naudit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
