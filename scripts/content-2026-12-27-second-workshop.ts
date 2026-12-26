import { createScriptDatabase } from "./db";
import { createHash } from "node:crypto";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import {
  count,
  described,
  editorDocument,
  internalLinkProblems,
  linksOf,
  paragraphProblems,
  plainText,
  sameDocument,
  sentenceProblems,
  show,
  snapshot,
  textProblems,
  written,
  type Outcome,
  type Tally
} from "./report-content-2026-12";
import { SECOND, SECOND_BODY, SECOND_FROM, SECOND_SOURCES, SECOND_TO } from "./content-2026-12-27";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-second-workshop.ts (operator script)";

const FIELDS = ["title", "summary", "venue", "address"] as const;

async function checkData(): Promise<void> {
  const problems: string[] = [];
  problems.push(...textProblems("title", SECOND_TO.title));
  problems.push(...sentenceProblems("summary", SECOND_TO.summary));
  problems.push(...textProblems("venue", SECOND_TO.venue));
  problems.push(...textProblems("address", SECOND_TO.address));
  problems.push(...paragraphProblems("description", SECOND_BODY, 150, 300));
  const hrefs = linksOf(SECOND_BODY);
  const pages = hrefs.filter((href) => !href.startsWith("/publications/"));
  problems.push(...(await internalLinkProblems(db, pages, new Set())).map((href) => `description: ${href} is not a published page`));
  for (const href of hrefs.filter((entry) => entry.startsWith("/publications/"))) {
    const slug = href.split("/")[2] ?? "";
    const found = await db.orm.public.Publication.where({ slug, status: "PUBLISHED", deletedAt: null }).select("id").first();
    if (!found) problems.push(`description: ${href} is not a published page`);
  }
  if (problems.length > 0) throw new Error(`The event this script writes has problems:\n${problems.join("\n")}`);
}

async function rebuildSecond(): Promise<Outcome> {
  const body = editorDocument(SECOND_BODY);
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: SECOND }).first();
    if (!row || row.deletedAt !== null || row.status !== "PUBLISHED") {
      console.log(`  MISSING   event ${SECOND}: ${row ? `not live (${row.status}${row.deletedAt ? ", deleted" : ""})` : "no event has this address"}`);
      return "missing";
    }
    const pointSet = row.latitude === SECOND_TO.latitude && row.longitude === SECOND_TO.longitude;
    if (FIELDS.every((field) => row[field] === SECOND_TO[field]) && pointSet && sameDocument(row.body, body)) return "done";
    const edited: string[] = FIELDS.filter((field) => row[field] !== SECOND_FROM[field]);
    if (createHash("sha256").update(plainText(row.body)).digest("hex") !== SECOND_FROM.bodyTextSha256) edited.push("description");
    if (row.latitude !== null || row.longitude !== null) edited.push("map point");
    if (edited.length > 0) {
      console.log(`  SKIPPED   event ${SECOND}: edited since 25 December 2026 (${edited.join(", ")}); left alone`);
      return "conflict";
    }

    console.log(`  ${APPLY ? "UPDATED     " : "WOULD UPDATE"} event /events/${SECOND}, rebuilt to the pattern of the 3rd and 4th Toolkit Workshops' events; its address, dates, cover and slug stay`);
    for (const field of FIELDS) console.log(`      ${field}: ${show(row[field])}\n   -> ${show(SECOND_TO[field])}`);
    console.log(`      map point: (empty)\n   -> ${SECOND_TO.latitude}, ${SECOND_TO.longitude}, the ABIF Building as the Contact page's map places it`);
    console.log(`      description: ${plainText(row.body).split(/\s+/).filter(Boolean).length} words in ${(row.body as { content?: unknown[] } | null)?.content?.length ?? 0} paragraphs, replaced by:`);
    for (const paragraph of described(SECOND_BODY)) console.log(`      ¶ ${paragraph}`);
    for (const source of SECOND_SOURCES) console.log(`      source: ${source}`);
    if (!APPLY) return "changed";

    const after = written(
      `CoeEvent ${row.id}`,
      await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({
        title: SECOND_TO.title,
        summary: SECOND_TO.summary,
        venue: SECOND_TO.venue,
        address: SECOND_TO.address,
        latitude: SECOND_TO.latitude,
        longitude: SECOND_TO.longitude,
        body: body as unknown as JsonValue
      })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: SECOND_TO.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  await checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  console.log("The 2nd Toolkit Workshop's event, rebuilt in place at its published address\n");

  const tally: Tally = {};
  count(tally, await rebuildSecond());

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
