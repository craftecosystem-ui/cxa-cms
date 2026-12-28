/**
 * The 2nd Toolkit Workshop was held at two places, as the owner said on 28 December 2026: its
 * inauguration and exhibition at the Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE),
 * the workshop itself in the ABIF Building. Its album named only the first, its event and article only
 * the second. The album's place now names both, and the event and the article each gain one paragraph
 * after their first. The event's venue and map point stay at the ABIF Building.
 *
 * The 1st Toolkit Workshop's event opened with the same paragraph twice, because its summary was its
 * description's first paragraph. The summary becomes one sentence, worded as its article's is.
 *
 * Each record is written only while it holds the text it held on 28 December 2026.
 *
 *   npx tsx scripts/content-2026-12-28-workshop-venues.ts           # preview
 *   npx tsx scripts/content-2026-12-28-workshop-venues.ts --apply   # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { reindexAll } from "../lib/search/index";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-28-workshop-venues.ts (operator script)";

const ALBUM = "second-workshop-on-cane-bamboo-craft-and-hand-block-printing";
const PLACE_FROM = "RMSoEE, IIT Kharagpur";
const PLACE_TO = "RMSoEE and ABIF Building, IIT Kharagpur";

const SECOND_EVENT = "bamboo-cane-craft-and-hand-block-printing-sristi-o-anusandhan";
const SECOND_ARTICLE = "the-2nd-toolkit-workshop-documented-cane-bamboo-and-hand-block-printing";
const OPENINGS = {
  event: "The 2nd Toolkit Workshop under Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026",
  article: "The second Toolkit Workshop of Shristi O Anusandhan, on cane and bamboo craft and hand block printing, was held from 17 to 27 June 2026"
} as const;
const VENUES =
  "The inauguration and the public exhibition were held at the Rajendra Mishra School of Engineering Entrepreneurship (RMSoEE), and the workshop itself in the ABIF Building.";

const FIRST_EVENT = "the-first-craft-toolkit-workshop-on-wood-carving-traditions-of-india";
const SUMMARY_FROM =
  "The First Craft Toolkit Workshop on Wood Carving Traditions of India was organised from 25 March to 2 April 2026 at IIT Kharagpur. The workshop was conducted by the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform and sponsored by the Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India.";
const SUMMARY_TO =
  "From 25 March to 2 April 2026, fourteen artisans of six wood carving traditions worked at IIT Kharagpur while the Centre recorded their tools, materials and processes.";

type Outcome = "changed" | "done" | "conflict" | "missing";
type Node = { type?: unknown; text?: unknown; content?: unknown; [key: string]: unknown };

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function textOf(node: unknown): string {
  const record = node as Node | null;
  if (!record || typeof record !== "object") return "";
  if (typeof record.text === "string") return record.text;
  return Array.isArray(record.content) ? record.content.map(textOf).join("") : "";
}

function live<Row extends { deletedAt: unknown; status: unknown }>(row: Row | null): row is Row {
  return row !== null && row.deletedAt === null && row.status === "PUBLISHED";
}

function say(outcome: Outcome, what: string, lines: readonly string[] = []): Outcome {
  const label = { changed: APPLY ? "CHANGED" : "WOULD CHANGE", done: "DONE", conflict: "SKIPPED", missing: "MISSING" }[outcome];
  const reason = outcome === "conflict" ? ": edited since 28 December 2026; left alone" : "";
  console.log([`  ${label} ${what}${reason}`, ...lines.map((line) => `    ${line}`)].join("\n"));
  return outcome;
}

/** The document with the venues' paragraph after its first; null when it was edited; "done" when it has it. */
function withVenues(body: unknown, opening: string): Node | "done" | null {
  const doc = body as Node | null;
  if (!doc || !Array.isArray(doc.content)) return null;
  const blocks = doc.content as Node[];
  if (blocks.some((block) => textOf(block) === VENUES)) return "done";
  const [first, ...rest] = blocks;
  if (!first || first.type !== "paragraph" || !textOf(first).startsWith(opening)) return null;
  const { content: _content, ...frame } = first;
  return { ...doc, content: [first, { ...frame, content: [{ type: "text", text: VENUES }] }, ...rest] };
}

async function album(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.GalleryAlbum.where({ slug: ALBUM }).first();
    if (!live(row)) return say("missing", `album ${ALBUM}`);
    if (row.location === PLACE_TO) return say("done", `album ${ALBUM}`);
    if (row.location !== PLACE_FROM) return say("conflict", `album ${ALBUM}`);
    say("changed", `album ${ALBUM}, place`, [`- ${PLACE_FROM}`, `+ ${PLACE_TO}`]);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.GalleryAlbum.where({ id: row.id }).updateFirst({ location: PLACE_TO });
    if (after === null) throw new Error(`Album ${ALBUM} is gone; nothing is written.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "GalleryAlbum",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function secondEvent(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: SECOND_EVENT }).first();
    if (!live(row)) return say("missing", `event ${SECOND_EVENT}`);
    const next = withVenues(row.body, OPENINGS.event);
    if (next === "done") return say("done", `event ${SECOND_EVENT}`);
    if (next === null) return say("conflict", `event ${SECOND_EVENT}`);
    say("changed", `event ${SECOND_EVENT}, a second paragraph`, [`+ ${VENUES}`]);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({ body: next as JsonValue });
    if (after === null) throw new Error(`Event ${SECOND_EVENT} is gone; nothing is written.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function secondArticle(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Post.where({ slug: SECOND_ARTICLE }).first();
    if (!live(row)) return say("missing", `article ${SECOND_ARTICLE}`);
    const next = withVenues(row.body, OPENINGS.article);
    if (next === "done") return say("done", `article ${SECOND_ARTICLE}`);
    if (next === null) return say("conflict", `article ${SECOND_ARTICLE}`);
    say("changed", `article ${SECOND_ARTICLE}, a second paragraph`, [`+ ${VENUES}`]);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.Post.where({ id: row.id }).updateFirst({ body: next as JsonValue });
    if (after === null) throw new Error(`Article ${SECOND_ARTICLE} is gone; nothing is written.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Post",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function firstEvent(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: FIRST_EVENT }).first();
    if (!live(row)) return say("missing", `event ${FIRST_EVENT}`);
    if (row.summary === SUMMARY_TO) return say("done", `event ${FIRST_EVENT}`);
    if (row.summary !== SUMMARY_FROM) return say("conflict", `event ${FIRST_EVENT}`);
    say("changed", `event ${FIRST_EVENT}, summary`, [`- ${SUMMARY_FROM}`, `+ ${SUMMARY_TO}`]);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({ summary: SUMMARY_TO });
    if (after === null) throw new Error(`Event ${FIRST_EVENT} is gone; nothing is written.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Partial<Record<Outcome, number>> = {};
  for (const step of [album, secondEvent, secondArticle, firstEvent]) {
    const outcome = await step();
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }
  console.log(`\nrecords: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
