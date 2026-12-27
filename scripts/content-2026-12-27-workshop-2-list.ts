/**
 * The 2nd Toolkit Workshop's article counts nine traditions, and its list now names nine: the last entry,
 * which joined Uttarakhand's cane and bamboo craft with Jammu's, becomes two entries, worded as their
 * neighbours are, as the owner asked on 27 December 2026. No artisan, place or fact changes; the rest of
 * the article is left as it stands.
 *
 *   npx tsx scripts/content-2026-12-27-workshop-2-list.ts           # preview
 *   npx tsx scripts/content-2026-12-27-workshop-2-list.ts --apply   # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-workshop-2-list.ts (operator script)";

const SLUG = "the-2nd-toolkit-workshop-documented-cane-bamboo-and-hand-block-printing";
const FROM =
  "cane and bamboo craft: Manoj Ram and Vikram Lal of Almora and Kavindra S. H. Bisht of Dehradun, in Uttarakhand, and Rashpal Singh Billoria of Jammu, Jammu and Kashmir.";
const TO = [
  "Uttarakhand cane and bamboo craft: Manoj Ram and Vikram Lal of Almora and Kavindra S. H. Bisht of Dehradun;",
  "Jammu cane and bamboo craft: Rashpal Singh Billoria of Jammu, Jammu and Kashmir."
] as const;

type Outcome = "changed" | "done" | "conflict" | "missing";
type Node = { type?: unknown; text?: unknown; content?: unknown; [key: string]: unknown };

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function occurrences(body: string, sentence: string): number {
  return body.split(JSON.stringify(sentence)).length - 1;
}

/** A list entry holding one paragraph of one text node, as the article's entries are: its text, or null. */
function entryText(node: unknown): string | null {
  const item = node as Node | null;
  if (!item || item.type !== "listItem" || !Array.isArray(item.content) || item.content.length !== 1) return null;
  const paragraph = item.content[0] as Node | null;
  if (!paragraph || paragraph.type !== "paragraph" || !Array.isArray(paragraph.content) || paragraph.content.length !== 1) return null;
  const text = paragraph.content[0] as Node | null;
  return text && text.type === "text" && typeof text.text === "string" ? text.text : null;
}

function withText(entry: Node, text: string): Node {
  const paragraph = (entry.content as Node[])[0];
  const inline = (paragraph.content as Node[])[0];
  return { ...entry, content: [{ ...paragraph, content: [{ ...inline, text }] }] };
}

/** The body with the joined entry split in two, and how many entries were split. */
function split(node: unknown): { node: unknown; count: number } {
  if (Array.isArray(node)) {
    let count = 0;
    const out: unknown[] = [];
    for (const child of node) {
      if (entryText(child) === FROM) {
        out.push(...TO.map((text) => withText(child as Node, text)));
        count += 1;
        continue;
      }
      const next = split(child);
      out.push(next.node);
      count += next.count;
    }
    return { node: out, count };
  }
  if (!node || typeof node !== "object") return { node, count: 0 };
  const record = node as Node;
  if (!Array.isArray(record.content)) return { node, count: 0 };
  const next = split(record.content);
  return { node: { ...record, content: next.node }, count: next.count };
}

async function splitTheEntry(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const post = await tx.orm.public.Post.where({ slug: SLUG }).first();
    if (!post || post.deletedAt !== null || post.status !== "PUBLISHED") {
      console.log(`  MISSING   ${SLUG}: no live article has this address`);
      return "missing";
    }
    const body = JSON.stringify(post.body);
    const old = occurrences(body, FROM);
    if (old === 0 && TO.every((entry) => occurrences(body, entry) === 1)) return "done";
    const next = split(post.body);
    if (old !== 1 || next.count !== 1 || TO.some((entry) => occurrences(body, entry) !== 0)) {
      console.log(`  SKIPPED   ${SLUG}: the list was edited since; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} ${post.title}\n    - ${FROM}\n${TO.map((entry) => `    + ${entry}`).join("\n")}`);
    if (!APPLY) return "changed";
    const after = await tx.orm.public.Post.where({ id: post.id }).updateFirst({ body: next.node as JsonValue });
    if (after === null) throw new Error(`${SLUG} is gone; nothing is written.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Post",
      entityId: post.id,
      entityLabel: post.title,
      before: snapshot(post),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const outcome = await splitTheEntry();
  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
  if (outcome === "missing" || outcome === "conflict") process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
