/**
 * Image vectorisation as a project of its own, by Ankit Kumar and N C Deepika, as the owner asked on
 * 27 December 2026. Imports its cover, a carved block beside the drawing the tool made of it, and
 * publishes the project.
 *
 *   npx tsx scripts/content-2026-12-27-vectorisation.ts --pictures <folder>            # preview
 *   npx tsx scripts/content-2026-12-27-vectorisation.ts --pictures <folder> --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { storageConfigured } from "../lib/env";
import { reindexAll } from "../lib/search/index";
import { importPicture, pictureListProblems, picturesDir, readPicture, type CheckedPicture } from "./picture-import";
import {
  OWN,
  assetByTagOrChecksum,
  briefDocument,
  count,
  described,
  link,
  paragraphProblems,
  pictureTag,
  plainParagraphs,
  sameDocument,
  sentenceProblems,
  snapshot,
  textProblems,
  wordCount,
  type Outcome,
  type Paragraphs,
  type Picture,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-vectorisation.ts (operator script)";
const PICTURES_DIR = picturesDir(process.argv);
const AREA = "science-and-technology-behind-craft";
const CAPTURED = "27 December 2026";

const PICTURES: readonly Picture[] = [
  {
    file: "image-vectorisation-block.jpg",
    tag: "site-picture-2026-12",
    sha256: "e4f5046a0395b620caa042c51a1e204fbe86823b44ebc31410cd17987529284d",
    bytes: 208759,
    alt: "On the left, a dark wooden printing block carved with an open flower of curling petals; on the right, the same flower and stems as thin black lines on white",
    caption: "A carved block of Machilipatnam Kalamkari, and the line drawing traced from its photograph",
    credit: `Field Repository, ${OWN}`,
    source: `Field Repository photograph 4e54ae74-c902-5abc-826a-fc6e8ac9611d (Karocharla Vamsi, 2nd Toolkit Workshop, 19 June 2026), cropped, beside its trace by the repositories' own tool with the Textile & weaving setting and light lines on dark, ${CAPTURED}`
  }
];

interface Plan {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  body: Paragraphs;
  cover: string;
  members: readonly { person: string; role: string }[];
  sources: string;
}

const PROJECTS: readonly Plan[] = [
  {
    slug: "image-vectorisation",
    title: "Image vectorisation",
    tagline: "From a photograph of a craft to a line drawing that can be edited, scaled and cut.",
    summary:
      "Image vectorisation turns a photograph of a craft object, a motif or a sketch into a clean line drawing made of curves. It is built into the Centre's Design Repository and Field Repository, on the web and on Android, and works on the person's own phone or computer.",
    body: [
      [
        "A photograph holds a motif as a grid of coloured dots, which blurs when it is enlarged and cannot be redrawn. Vectorisation finds the lines in the picture and writes them as curves, so a carved flower or a woven border can be enlarged to any size, corrected line by line, and used again in a new design."
      ],
      [
        "The tool has settings for twelve kinds of subject, among them textiles, pottery, wood carving and metalwork, and twenty drawing styles, from a pencil sketch to an embroidery pattern. A finished drawing can be saved as SVG, PDF, EPS, DXF or PNG, for design software, printing or a cutting machine. It is part of the ",
        link("Design Repository", "/projects/design-repository"),
        " and the ",
        link("Field Repository", "/projects/field-repository"),
        "."
      ]
    ],
    cover: "image-vectorisation-block.jpg",
    members: [
      { person: "ankit-kumar", role: "Image vectorisation" },
      { person: "n-c-deepika", role: "Image vectorisation" }
    ],
    sources: "The two repositories' tracing tool (twelve subjects, twenty styles, the download formats, the web worker and the Android engine that run on the device); the team as the owner named it on 27 December 2026"
  }
];

function pictureOf(file: string): Picture {
  return PICTURES.find((picture) => picture.file === file)!;
}

function checkData(): void {
  const problems = pictureListProblems(PICTURES);
  for (const plan of PROJECTS) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plan.slug)) problems.push(`${plan.slug}: not a plain address`);
    problems.push(...textProblems(`${plan.slug} title`, plan.title));
    problems.push(...sentenceProblems(`${plan.slug} tagline`, plan.tagline));
    if (/[.!?]\s/.test(plan.tagline)) problems.push(`${plan.slug} tagline: more than one sentence`);
    problems.push(...sentenceProblems(`${plan.slug} summary`, plan.summary));
    problems.push(...paragraphProblems(`${plan.slug} body`, plan.body, 90, 160));
    pictureOf(plan.cover);
  }
  if (problems.length > 0) throw new Error(`The project data has problems:\n${problems.join("\n")}`);
}

async function importPictures(tally: Tally): Promise<boolean> {
  const ready: CheckedPicture[] = [];
  let missing = false;
  for (const picture of PICTURES) {
    const id = await assetByTagOrChecksum(db, pictureTag(picture), picture.sha256);
    if (id) {
      console.log(`  DONE      ${picture.file} → ${id}`);
      count(tally, "done");
      continue;
    }
    const read = await readPicture(PICTURES_DIR, picture);
    if (typeof read === "string") {
      console.log(`  MISSING   ${picture.file}: ${read}`);
      count(tally, "missing");
      missing = true;
    } else ready.push(read);
  }
  if (missing) return false;
  if (APPLY && ready.length > 0 && !storageConfigured()) {
    console.log("  MISSING   the media library's storage is not configured (S3_* in the environment)");
    count(tally, "missing");
    return false;
  }
  for (const checked of ready) {
    const { picture, bytes, width, height } = checked;
    console.log(`  ${APPLY ? "IMPORTING" : "WOULD IMPORT"} ${picture.file} (${width}×${height}, ${(bytes.byteLength / 1e3).toFixed(0)} kB): ${picture.caption}\n      alt: ${picture.alt}\n      credit: ${picture.credit}`);
    if (APPLY) console.log(`      → ${await importPicture(checked, USER_AGENT)}`);
    count(tally, "changed");
  }
  return true;
}

async function peopleIds(): Promise<Map<string, string> | null> {
  const wanted = [...new Set(PROJECTS.flatMap((plan) => plan.members.map((member) => member.person)))];
  const rows = await db.orm.public.Person.where({ deletedAt: null, status: "PUBLISHED", isVisible: true })
    .where((person) => person.slug.in(wanted))
    .select("id", "slug")
    .all();
  const people = new Map(rows.map((row) => [row.slug, row.id]));
  const missing = wanted.filter((slug) => !people.has(slug));
  for (const slug of missing) console.log(`  MISSING   person ${slug}: not live on the site`);
  return missing.length === 0 ? people : null;
}

async function createProject(plan: Plan, areaId: string, people: ReadonlyMap<string, string>, sortOrder: number): Promise<Outcome> {
  const body = briefDocument(plan.body);
  const members = plan.members.map((member, position) => ({ personId: people.get(member.person)!, role: member.role, position }));
  const picture = pictureOf(plan.cover);
  return db.transaction(async (tx) => {
    const cover = await assetByTagOrChecksum(tx, pictureTag(picture), picture.sha256);
    const existing = await tx.orm.public.Project.where({ slug: plan.slug })
      .include("members", (rows) => rows.orderBy((row) => row.position.asc()).select("personId", "role", "position"))
      .first();
    if (existing) {
      const stored = existing.members.map((row) => ({ personId: row.personId, role: row.role, position: row.position }));
      const same =
        existing.deletedAt === null &&
        existing.status === "PUBLISHED" &&
        existing.title === plan.title &&
        existing.tagline === plan.tagline &&
        existing.summary === plan.summary &&
        sameDocument(existing.body, body) &&
        existing.researchAreaId === areaId &&
        existing.coverId === cover &&
        isDeepStrictEqual(stored, members);
      if (same) return "done";
      console.log(`  SKIPPED   project ${plan.slug}: the address is taken by a record that differs; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} project /projects/${plan.slug}: ${plan.title}`);
    console.log(`      tagline: ${plan.tagline}\n      summary: ${plan.summary}`);
    console.log(`      body (${wordCount(plainParagraphs(plan.body).join(" "))} words):`);
    for (const paragraph of described(plan.body)) console.log(`        ¶ ${paragraph}`);
    console.log(`      cover:   ${picture.file}${cover === null ? " (imported above when applied)" : ""}`);
    console.log(`      team:    ${plan.members.map((member) => member.person).join(", ") || "(credited to the Centre's team without names)"}`);
    console.log(`      sources: ${plan.sources}`);
    if (!APPLY) return "changed";
    if (cover === null) return "waits";

    const created = await tx.orm.public.Project.create({
      slug: plan.slug,
      title: plan.title,
      tagline: plan.tagline,
      summary: plan.summary,
      body: body as unknown as JsonValue,
      state: "ACTIVE",
      researchAreaId: areaId,
      coverId: cover,
      status: "PUBLISHED",
      publishedAt: new Date(),
      sortOrder
    });
    if (members.length > 0) await tx.orm.public.ProjectMember.createAndCount(members.map((member) => ({ projectId: created.id, ...member })));
    await tx.orm.public.AuditLog.create({
      action: "PUBLISH",
      entityType: "Project",
      entityId: created.id,
      entityLabel: created.title,
      after: snapshot({ ...created, members }),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  checkData();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Tally = {};

  console.log("\n1. Pictures");
  const pictures = await importPictures(tally);
  const people = await peopleIds();
  const area = await db.orm.public.ResearchArea.where({ slug: AREA, deletedAt: null }).select("id").first();
  if (!area) console.log(`  MISSING   research area ${AREA}`);

  if (!pictures || !people || !area) {
    console.log("\nNo project was written: a picture, a person or the research area is missing.");
    count(tally, "missing");
  } else {
    console.log("\n2. Project");
    const last = await db.orm.public.Project.where({ slug: "kallakurichi-wood-carving-walkthrough" }).select("sortOrder").first();
    for (const plan of PROJECTS) count(tally, await createProject(plan, area.id, people, last?.sortOrder ?? 0));
  }

  const audited = await db.orm.public.AuditLog.where({ userAgent: USER_AGENT }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`audit entries written by this script so far: ${audited.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);
  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
  if ((tally.missing ?? 0) > 0 || (tally.conflict ?? 0) > 0 || (APPLY && (tally.waits ?? 0) > 0)) process.exitCode = 2;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
