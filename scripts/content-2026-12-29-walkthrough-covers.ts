/**
 * The Great Bell and The Carved Mountain with the covers the owner asked for on 29 December 2026, and The
 * Carved Mountain's page with a link to The Great Bell, as The Great Bell's page links to it.
 *
 *   npx tsx scripts/content-2026-12-29-walkthrough-covers.ts --pictures <folder>            # preview
 *   npx tsx scripts/content-2026-12-29-walkthrough-covers.ts --pictures <folder> --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { storageConfigured } from "../lib/env";
import { parseRichText } from "../lib/richtext";
import { reindexAll } from "../lib/search/index";
import { importPicture, pictureListProblems, picturesDir, readPicture } from "./picture-import";
import {
  OWN,
  assetByTagOrChecksum,
  briefDocument,
  count,
  link,
  paragraphProblems,
  pictureTag,
  plainText,
  sameDocument,
  snapshot,
  written,
  type Outcome,
  type Paragraphs,
  type Picture,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-29-walkthrough-covers.ts (operator script)";

interface Change {
  slug: string;
  cover: Picture;
  /** The covers this script may replace: any other one is an editor's choice, left alone. */
  before: readonly { tag: string; sha256: string }[];
  body?: { from: Paragraphs; to: Paragraphs };
}

const STONE_FIRST =
  "Nothing in the museum was built; everything was cut. Visitors come in through a winding canyon to a gallery bent round the court, a star 84 metres from point to point with walls 36 metres high. The tower in its middle was never raised: it is what was left when the court was cut away. Every hall opens on that gallery, and there is no dead end.";
const STONE_SECOND =
  "Visitors can watch six ways of working stone, play five games, swim, and see the night under a large moon or a monsoon storm. In the Bazaar they can enquire about a piece or commission one. The museum speaks English and the twenty-two languages of the Eighth Schedule, and is open at ";
const STONE_LINK = link("carved-mountain.vercel.app", "https://carved-mountain.vercel.app/");

const CHANGES: readonly Change[] = [
  {
    slug: "the-great-bell",
    cover: {
      file: "capture-great-bell-evening-wide.jpg",
      tag: "site-picture-2026-12",
      sha256: "0c1efa76a38a8c5398ea78c5f8e411f7949fc60e6a27380f977ae4feedd3bb27",
      bytes: 612062,
      alt: "A great bell of ornamented metal at evening, its lamps lit, above a sea of clouds under a deep blue and rose sky, with wide hoops turning round it; an empty bridge between two rows of lamps leads to its gate between two round cymbals, one with a map of India",
      caption: "The Great Bell at evening, above a sea of clouds",
      credit: `The Great Bell, ${OWN}`,
      source: "virtual-walkthrough-metal, the evening view made for the museum's home page (hero-gold.webp, 1920×1080) at 41474d71, 29 December 2026, saved as JPEG"
    },
    before: [
      { tag: "site-picture-2026-12:capture-great-bell.jpg", sha256: "76e59d997dd17b94753529193066a2dea87361aa004183bc177ced2f4e5c5856" },
      // The same view at 1280×720, which stood for an hour before the larger one was made.
      { tag: "site-picture-2026-12:capture-great-bell-evening.jpg", sha256: "e1c4838aec9612b169779eabb0721f994c7e006a354c74917bde043b451e9d60" }
    ]
  },
  {
    slug: "the-carved-mountain",
    cover: {
      file: "capture-carved-mountain-stepwell.jpg",
      tag: "site-picture-2026-12",
      sha256: "2848e1a54a9e8a53a967e7fd67b13da3a8e2e217d13ec6403492db319db44b87",
      bytes: 401619,
      alt: "A round stepped well of pale stone: flights of steps go down on every side to a green pool, a waterfall falls from the mountain behind, and arcades of red sandstone stand all round",
      caption: "The stepwell of The Carved Mountain, under its waterfall",
      credit: `The Carved Mountain, ${OWN}`,
      source: "virtual-walkthrough-stone at a3e1bb16, public/brand/landing/stepwell.webp, the picture on the museum's home page, saved as JPEG"
    },
    before: [{ tag: "site-picture-2026-12:repo-carved-mountain-court.jpg", sha256: "694ededd3bad966dc85442b4d182ee8dfe72b3dcf4454c87b8e03b82e172b542" }],
    body: {
      from: [[STONE_FIRST], [STONE_SECOND, STONE_LINK, "."]],
      to: [[STONE_FIRST], [STONE_SECOND, STONE_LINK, ". Its companion in metal is ", link("The Great Bell", "/projects/the-great-bell"), "."]]
    }
  }
];

function checkData(): void {
  const problems = [
    ...pictureListProblems(CHANGES.map((change) => change.cover)),
    ...CHANGES.flatMap((change) => (change.body ? paragraphProblems(`${change.slug} body`, change.body.to, 90, 160) : []))
  ];
  if (problems.length > 0) throw new Error(`The data has problems:\n${problems.join("\n")}`);
}

async function importCover(picture: Picture): Promise<Outcome> {
  const known = await assetByTagOrChecksum(db, pictureTag(picture), picture.sha256);
  if (known) {
    console.log(`  DONE      ${picture.file} → ${known}`);
    return "done";
  }
  const read = await readPicture(picturesDir(process.argv), picture);
  if (typeof read === "string" || (APPLY && !storageConfigured())) {
    console.log(`  MISSING   ${picture.file}: ${typeof read === "string" ? read : "the media library's storage is not configured (S3_* in the environment)"}`);
    return "missing";
  }
  console.log(`  ${APPLY ? "IMPORTING" : "WOULD IMPORT"} ${picture.file} (${read.width}×${read.height}, ${(picture.bytes / 1e3).toFixed(0)} kB)\n      alt: ${picture.alt}`);
  if (APPLY) console.log(`      → ${await importPicture(read, USER_AGENT)}`);
  return "changed";
}

async function change({ slug, cover, before, body }: Change): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   project ${slug}`);
      return "missing";
    }
    const wanted = await assetByTagOrChecksum(tx, pictureTag(cover), cover.sha256);
    const old: (string | null)[] = [];
    for (const picture of before) old.push(await assetByTagOrChecksum(tx, picture.tag, picture.sha256));
    const to = body ? briefDocument(body.to) : null;
    const coverDone = wanted !== null && row.coverId === wanted;
    const bodyDone = to === null || sameDocument(row.body, to);
    if (coverDone && bodyDone) return "done";
    if ((!coverDone && !old.includes(row.coverId)) || (body && !bodyDone && !sameDocument(row.body, briefDocument(body.from)))) {
      console.log(`  SKIPPED   project ${slug}: its cover or text was edited since this script was written; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "WRITTEN  " : "WOULD WRITE"} project ${slug}: ${[coverDone ? "" : `cover ${cover.file}`, bodyDone ? "" : `text ending “${plainText(to).slice(-90)}”`].filter(Boolean).join("; ")}`);
    if (!APPLY) return "changed";
    if (wanted === null) return "waits";
    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst({
        coverId: wanted,
        ...(to && !bodyDone ? { body: parseRichText(to) as unknown as JsonValue } : {})
      })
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

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Tally = {};
  for (const entry of CHANGES) {
    if (count(tally, await importCover(entry.cover)) !== "missing") count(tally, await change(entry));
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
