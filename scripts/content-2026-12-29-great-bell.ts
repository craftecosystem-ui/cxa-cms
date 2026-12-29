/**
 * The Great Bell, the virtual museum of metal, as a public project. It stood as a draft until the museum
 * opened at https://great-bell.vercel.app on 29 December 2026.
 *
 * 1. Imports its cover, a view of the bell from the museum's own home page.
 * 2. Brings the draft's summary, text and cover up to the museum as it opened.
 * 3. Only with --publish: makes the project public.
 *
 *   npx tsx scripts/content-2026-12-29-great-bell.ts --pictures <folder>             # preview
 *   npx tsx scripts/content-2026-12-29-great-bell.ts --pictures <folder> --apply     # writes the draft
 *   npx tsx scripts/content-2026-12-29-great-bell.ts --publish                       # preview
 *   npx tsx scripts/content-2026-12-29-great-bell.ts --publish --apply               # makes it public
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { storageConfigured } from "../lib/env";
import { reindexAll } from "../lib/search/index";
import { importPicture, pictureListProblems, picturesDir, readPicture } from "./picture-import";
import {
  OWN,
  assetByTagOrChecksum,
  briefDocument,
  count,
  described,
  internalLinkProblems,
  link,
  linksOf,
  paragraphProblems,
  pictureNamed,
  pictureTag,
  plainParagraphs,
  sameDocument,
  sentenceProblems,
  show,
  snapshot,
  wordCount,
  written,
  type Outcome,
  type Paragraphs,
  type Picture,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const PUBLISH = process.argv.includes("--publish");
const USER_AGENT = "scripts/content-2026-12-29-great-bell.ts (operator script)";
const SLUG = "the-great-bell";

const COVER: Picture = {
  file: "capture-great-bell.jpg",
  tag: "site-picture-2026-12",
  sha256: "76e59d997dd17b94753529193066a2dea87361aa004183bc177ced2f4e5c5856",
  bytes: 704221,
  alt: "A great bell of ornamented metal hangs above the clouds under a blue sky, with wide hoops of gold, red and blue turning round it; a bridge with visitors on it leads to its gate between two round cymbals, one with a map of India",
  caption: "The Great Bell from the beginning of its bridge, above the clouds",
  credit: `The Great Bell, ${OWN}`,
  source: "The opening picture of https://great-bell.vercel.app/, taken inside the museum, 29 December 2026"
};

const SUMMARY =
  "The Great Bell is a museum of metal to walk through in the browser. Eight bells under its lip, from copper and bronze to Bidri, silver and gold, show how metal is worked, and seven rings inside its wall show what it is for. It holds 665 works from museums and collections in India and many other countries, nearly all scanned from the real object.";

const BODY: Paragraphs = [
  [
    "Visitors cross a bridge above the clouds and enter between two great cymbals, one with a map of India in relief. From the round hall behind them a way leads to each of the eight bells. A gong as wide as the shaft carries visitors up through the seven rings, which hold the metal of the house, the market, the field, music, the body, the sky and worship. A last stair leads to the Dancer, a bronze Nataraja in the crown hall 65 metres up."
  ],
  [
    "Eight small games show how things are made, among them pouring metal into a mould, laying wax threads for Dhokra and setting silver into Bidri. The captions and controls can be switched between English and the 22 scheduled languages of India. The museum is free, needs no download, and is open at ",
    link("great-bell.vercel.app", "https://great-bell.vercel.app/"),
    ". Its companion in stone is ",
    link("The Carved Mountain", "/projects/the-carved-mountain"),
    "."
  ]
];

/** The draft as scripts/content-2026-12-26-report-projects.ts wrote it: one edited since is left alone. */
const BEFORE = {
  cover: "repo-great-bell-section.jpg",
  summary:
    "The Great Bell is a virtual museum of metal: one bell as tall as a tower, hung above the clouds, with a hall for each metal under its lip and a ring for each use of metal inside its wall. Eight bells, for copper, bronze, brass, Dhokra, iron, Bidri, silver and gold, say what metal is; seven rings above them say what it is for.",
  body: [
    [
      "A post of lamps joins the bells and the rings. It begins in the fire where metal is melted and ends under the feet of the Dancer, a bronze Nataraja in the crown hall 65 metres up, and a gong as wide as the shaft rises along the post and stops at every ring."
    ],
    [
      "In the Gold Bell no work stands on a post: each group hangs from a collar of twisted gold wire, so the furniture is itself goldsmith's work, and in the Brass Bell armillary spheres carry the works. The collection holds 245 works from 66 named holders, among them the Cleveland Museum of Art, the Minneapolis Institute of Art and the Hunt Museum, Limerick, all openly licensed. Its rooms are lit and checked one by one, the Gold and Brass Bells first."
    ]
  ] as Paragraphs
};

async function checkData(): Promise<void> {
  const problems = [
    ...pictureListProblems([COVER]),
    ...sentenceProblems("summary", SUMMARY),
    ...paragraphProblems("body", BODY, 90, 160),
    ...(await internalLinkProblems(db, linksOf(BODY), new Set())).map((href) => `body: ${href} is not a live page`)
  ];
  if (problems.length > 0) throw new Error(`The project's data has problems:\n${problems.join("\n")}`);
}

async function importCover(): Promise<Outcome> {
  const known = await assetByTagOrChecksum(db, pictureTag(COVER), COVER.sha256);
  if (known) {
    console.log(`  DONE      ${COVER.file} → ${known}`);
    return "done";
  }
  const read = await readPicture(picturesDir(process.argv), COVER);
  if (typeof read === "string") {
    console.log(`  MISSING   ${COVER.file}: ${read}`);
    return "missing";
  }
  console.log(`  ${APPLY ? "IMPORTING" : "WOULD IMPORT"} ${COVER.file} (${read.width}×${read.height}, ${(COVER.bytes / 1e3).toFixed(0)} kB): ${COVER.caption}\n      alt: ${COVER.alt}\n      credit: ${COVER.credit}`);
  if (!APPLY) return "changed";
  if (!storageConfigured()) {
    console.log("  MISSING   the media library's storage is not configured (S3_* in the environment)");
    return "missing";
  }
  console.log(`      → ${await importPicture(read, USER_AGENT)}`);
  return "changed";
}

async function writeText(): Promise<Outcome> {
  const body = briefDocument(BODY);
  const old = pictureNamed(BEFORE.cover);
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug: SLUG, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   project ${SLUG}`);
      return "missing";
    }
    const cover = await assetByTagOrChecksum(tx, pictureTag(COVER), COVER.sha256);
    if (cover !== null && row.summary === SUMMARY && sameDocument(row.body, body) && row.coverId === cover) return "done";
    const asWritten =
      row.status === "DRAFT" &&
      row.summary === BEFORE.summary &&
      sameDocument(row.body, briefDocument(BEFORE.body)) &&
      row.coverId === (await assetByTagOrChecksum(tx, pictureTag(old), old.sha256));
    if (!asWritten) {
      console.log(`  SKIPPED   project ${SLUG}: it was edited since this script was written; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "WRITTEN  " : "WOULD WRITE"} project ${SLUG} [${row.status}]\n      summary: ${SUMMARY}`);
    console.log(`      body (${wordCount(plainParagraphs(BODY).join(" "))} words):`);
    for (const paragraph of described(BODY)) console.log(`        ¶ ${paragraph}`);
    console.log(`      cover:   ${COVER.file}${cover === null ? " (imported above when applied)" : ""}`);
    if (!APPLY) return "changed";
    if (cover === null) return "waits";
    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst({ summary: SUMMARY, body: body as unknown as JsonValue, coverId: cover })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Project",
      entityId: row.id,
      entityLabel: row.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function publish(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug: SLUG, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   project ${SLUG}`);
      return "missing";
    }
    if (row.status === "PUBLISHED") return "done";
    if (row.status !== "DRAFT" || row.summary !== SUMMARY || !sameDocument(row.body, briefDocument(BODY))) {
      console.log(`  SKIPPED   project ${SLUG}: status ${show(row.status)}, or a text other than this script's; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} project /projects/${SLUG}: ${row.title}`);
    if (!APPLY) return "changed";
    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst({ status: "PUBLISHED", publishedAt: row.publishedAt ?? new Date() })
    );
    await tx.orm.public.AuditLog.create({
      action: "PUBLISH",
      entityType: "Project",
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
  await checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Tally = {};
  if (PUBLISH) {
    count(tally, await publish());
  } else {
    const picture = count(tally, await importCover());
    if (picture !== "missing") count(tally, await writeText());
  }
  console.log(`records: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0 || (tally.waits ?? 0) > 0) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
