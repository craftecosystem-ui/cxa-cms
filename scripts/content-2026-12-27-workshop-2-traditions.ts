/**
 * The 2nd Toolkit Workshop's article says how many traditions its sixteen artisans came from, as the 3rd
 * workshop's article already does: nine, the figure the owner chose on 27 December 2026. The November 2026
 * report counts 15 traditions over the first two workshops, six of them the 1st's wood carving, and the
 * article's own list names the nine. One sentence changes; the rest of the article is left as it stands.
 *
 *   npx tsx scripts/content-2026-12-27-workshop-2-traditions.ts           # preview
 *   npx tsx scripts/content-2026-12-27-workshop-2-traditions.ts --apply   # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-workshop-2-traditions.ts (operator script)";

const SLUG = "the-2nd-toolkit-workshop-documented-cane-bamboo-and-hand-block-printing";
const FROM = "Sixteen artisans came from six states:";
const TO = "Sixteen artisans of nine traditions came from six states:";

type Outcome = "changed" | "done" | "conflict" | "missing";

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function occurrences(body: string, sentence: string): number {
  return body.split(JSON.stringify(sentence)).length - 1;
}

async function nameTheCount(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const post = await tx.orm.public.Post.where({ slug: SLUG }).first();
    if (!post || post.deletedAt !== null || post.status !== "PUBLISHED") {
      console.log(`  MISSING   ${SLUG}: no live article has this address`);
      return "missing";
    }
    const body = JSON.stringify(post.body);
    const old = occurrences(body, FROM);
    if (old === 0 && occurrences(body, TO) === 1) return "done";
    if (old !== 1) {
      console.log(`  SKIPPED   ${SLUG}: the sentence was edited since; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD CHANGE"} ${post.title}\n    - ${FROM}\n    + ${TO}`);
    if (!APPLY) return "changed";
    const next = JSON.parse(body.replace(JSON.stringify(FROM), JSON.stringify(TO))) as JsonValue;
    const after = await tx.orm.public.Post.where({ id: post.id }).updateFirst({ body: next });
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
  const outcome = await nameTheCount();
  console.log(`\nrecords: ${JSON.stringify({ [outcome]: 1 })}`);
  if (outcome === "missing" || outcome === "conflict") process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
