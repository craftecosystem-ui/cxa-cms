/**
 * Every virtual walkthrough is a project of its own, as the owner asked on 27 December 2026.
 *
 * 1. Imports the pictures the new projects open with.
 * 2. Publishes one project for each walkthrough that opens at a public address: six new ones, and The
 *    Carved Mountain, which stood as a draft. The Great Bell stays a draft, because it has no public site
 *    for a visitor to open.
 * 3. Archives the shared Virtual galleries project, whose text the six now carry, and leaves a redirect
 *    from its address to the Projects page, so texts and pages that link to it still lead somewhere.
 *
 *   npx tsx scripts/content-2026-12-27-walkthroughs.ts --pictures <folder>            # preview
 *   npx tsx scripts/content-2026-12-27-walkthroughs.ts --pictures <folder> --apply    # writes
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { storageConfigured } from "../lib/env";
import { reindexAll } from "../lib/search/index";
import { anyPicture } from "./content-2026-12-27";
import { importPicture, pictureListProblems, picturesDir, readPicture, type CheckedPicture } from "./picture-import";
import {
  NOVEMBER,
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
  show,
  snapshot,
  textProblems,
  wordCount,
  written,
  type Outcome,
  type Paragraphs,
  type Picture,
  type Tally
} from "./report-content-2026-12";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-27-walkthroughs.ts (operator script)";
const PICTURES_DIR = picturesDir(process.argv);
const AREA = "craft-process-and-traditional-knowledge-documentation";
const CAPTURED = "27 December 2026";

const PICTURES: readonly Picture[] = [
  {
    file: "capture-clay-traditions.jpg",
    tag: "site-picture-2026-12",
    sha256: "abc92869bef72dfa6c1fb594f5acd53b6e867b82e0c47b1f84cd245470602c7f",
    bytes: 187706,
    alt: "The opening of Clay Traditions, a virtual pavilion: a round hall under a coffered terracotta dome, with pots on a shelf that runs along its wall and a lotus fountain in a pool, behind the title and the buttons Enter the virtual pavilion and Take the guided tour",
    caption: "Clay Traditions, a virtual pavilion under a terracotta dome 32 metres across",
    credit: `Clay Traditions, ${OWN}`,
    source: `Screen capture of https://clay-traditions.vercel.app/ at 1600×1000, ${CAPTURED}`
  },
  {
    file: "capture-heritage-gallery-stone.jpg",
    tag: "site-picture-2026-12",
    sha256: "4526db2607267858176cccd46393cf3fa574a146a0990f79085d20c08d375216",
    bytes: 203718,
    alt: "An open-air court of pale sandstone in 3D: carved stone deities on plinths stand in two rows that lead to a shrine wall under a blue sky",
    caption: "The court of the 3D Heritage Gallery, with its temple sculptures on their plinths",
    credit: `3D Heritage Gallery, ${OWN}`,
    source: `Screen capture of https://virtual-studio-gules.vercel.app/ after entering the gallery, ${CAPTURED}, cropped to the scene`
  },
  {
    file: "capture-kallakurichi-walkthrough.jpg",
    tag: "site-picture-2026-12",
    sha256: "ae5107d31f9405fc69783662e1aaa38df97f652839a06827842cc8b1c456c9db",
    bytes: 165748,
    alt: "A 3D village courtyard in Tamil Nadu with palms behind it: along a red-tiled veranda, wood carvers sit at work on figures, each beside a numbered panel and a photograph of the stage",
    caption: "The courtyard of the Kallakurichi walkthrough, where each stage of the carving has its own place on the veranda",
    credit: "Kallakurichi walkthrough, © 2026 Priyadarshi Patnaik and team, IIT Kharagpur",
    source: `Screen capture of https://kallakurichi-walkthrough.vercel.app/ after entering, ${CAPTURED}, cropped to the scene`
  },
  {
    file: "capture-indian-heritage-gallery.jpg",
    tag: "site-picture-2026-12",
    sha256: "f9fdb2a4ce0cb3baeefb4a59b5c4fa781cb43cb833f3c85264bb7131df26c7e5",
    bytes: 143001,
    alt: "A white 3D gallery with a flight of steps leading up to a large panel that reads Hand Block Printing Digital Gallery, beside photographs of printing traditions and their cloth",
    caption: "The entrance of the Indian Heritage Virtual Gallery, which opens on hand block printing",
    credit: `Indian Heritage Virtual Gallery, ${OWN}`,
    source: `Screen capture of https://indian-heritage-virtual-gallery.vercel.app/museum, ${CAPTURED}, cropped to the scene`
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
    slug: "hand-block-printing-gallery",
    title: "Hand Block Printing gallery",
    tagline: "A virtual exhibition of carved wood, natural dye and printed cloth.",
    summary:
      "The Hand Block Printing gallery is a virtual exhibition to walk through in the browser. Its eight spaces run from a nine-metre atrium to a workshop where visitors print a design of their own, in English and 22 Indian languages, free and with nothing to install.",
    body: [
      [
        "The visit begins in the Grand Atrium, a hall nine metres high under six roof lights, and goes on through the Craft Court and the Passage to the galleries. They hang printed textiles with their makers and captions beside open-access textiles from museum collections. Gallery D holds a map of India eight metres across, and an Immersive Theatre stands beside the galleries."
      ],
      [
        "In the Craft Workshop a visitor picks up the blocks and prints a cloth of their own. A guided tour leads through every space for those who prefer to follow. The gallery opens in an ordinary browser, without a download or a sign-up, at ",
        link("hand-block-museum.vercel.app", "https://hand-block-museum.vercel.app/"),
        "."
      ]
    ],
    cover: "capture-hand-block-museum.jpg",
    members: [
      { person: "ankit-kumar", role: "Hand Block Printing gallery" },
      { person: "saurav-kumar", role: "Hand Block Printing gallery" },
      { person: "ankur-kumar-das", role: "Hand Block Printing gallery" }
    ],
    sources: "The gallery's own pages (eight spaces, the Grand Atrium, Gallery D, the Craft Workshop, English and 22 languages, free, no download); the Virtual galleries project; the team as the Centre's report names it for Virtual Galleries 1 and 2"
  },
  {
    slug: "clay-traditions-pavilion",
    title: "Clay Traditions pavilion",
    tagline: "Earth, water, hand and fire, under a terracotta dome.",
    summary:
      "The Clay Traditions pavilion is a virtual walk through India's clay crafts, in fifteen spaces round a terracotta dome 32 metres across and open to the sky. Bankura terracotta, the votive plaques of Molela and Longpi black pottery each have a gallery of their own.",
    body: [
      [
        "Everything in the pavilion turns on its dome, a round hall with a pool at its centre and pots set along the wall. From it, visitors step into the galleries of three traditions: Bankura terracotta from West Bengal, the votive plaques of Molela in Rajasthan, and the black pottery of Longpi in Manipur."
      ],
      [
        "The north wing holds four more spaces: the Clay Atlas, the Agni Theatre, the Red Room and the Haat. Visitors can wander or take the guided tour, in English or any of 22 Indian languages. The pavilion is free and opens in the browser at ",
        link("clay-traditions.vercel.app", "https://clay-traditions.vercel.app/"),
        "."
      ]
    ],
    cover: "capture-clay-traditions.jpg",
    members: [
      { person: "ankit-kumar", role: "Clay Traditions pavilion" },
      { person: "saurav-kumar", role: "Clay Traditions pavilion" },
      { person: "ankur-kumar-das", role: "Clay Traditions pavilion" }
    ],
    sources: "The pavilion's own pages (fifteen spaces, the 32 m dome open to the sky, the three galleries, the north wing, English and 22 languages, free); the Virtual galleries project; the team as the Centre's report names it for Virtual Galleries 1 and 2"
  },
  {
    slug: "3d-heritage-gallery",
    title: "3D Heritage Gallery",
    tagline: "Fifteen temple sculptures in an open sandstone court.",
    summary:
      "The 3D Heritage Gallery sets fifteen sculpted temple deities and reliefs in an open-air court of sandstone. Visitors walk among them in the browser, turn each one to see it from every side, and listen to an audio guide.",
    body: [
      [
        "Temple sculpture is usually seen from the front, in a niche or behind a rope. In this gallery the deities and reliefs stand on plinths in the open air, in a sandstone court laid out like a sanctuary, and a visitor can walk right round them."
      ],
      [
        "Each of the fifteen works can be opened, turned and inspected closely, so the depth of the carving and the marks of the chisel can be studied from any side. An audio guide speaks about the work in view, and a guided tour leads from one to the next. The gallery is one of the three walkthroughs reached from ",
        link("Craft Setu", "/projects/craft-setu"),
        ", and it opens in an ordinary browser at ",
        link("virtual-studio-gules.vercel.app", "https://virtual-studio-gules.vercel.app/"),
        "."
      ]
    ],
    cover: "capture-heritage-gallery-stone.jpg",
    members: [
      { person: "ankur-kumar-das", role: "3D Heritage Gallery" },
      { person: "g-manojit-rao", role: "3D Heritage Gallery" }
    ],
    sources: "The gallery's own pages (the open-air sandstone sanctuary, fifteen deities and reliefs, the audio guide, the guided tour); the Virtual galleries project; the team as the Centre's report names it for Virtual Gallery 3"
  },
  {
    slug: "kallakurichi-wood-carving-walkthrough",
    title: "Kallakurichi wood carving walkthrough",
    tagline: "From a block of wood to a murti, one stage at a time.",
    summary:
      "The Kallakurichi walkthrough follows a carver's work in Tamil Nadu from a block of wood to a finished murti. It is set in a village courtyard in 3D, and adds the tools, the woods, a map and a quiz, in six languages.",
    body: [
      [
        "Kallakurichi, a district of Tamil Nadu, is known for its carved wooden figures. The walkthrough is set in a courtyard there. Along its veranda the carvers sit at work, each at one stage of the carving, beside a numbered panel and a photograph, so a visitor who walks its length sees a block of wood become a murti."
      ],
      [
        "Beyond the courtyard, the walkthrough shows the tools the carvers use, the woods they choose and a map, and it adds a quiz. It speaks English, Hindi, Bengali, Tamil, Odia and Telugu, and opens in the browser at ",
        link("kallakurichi-walkthrough.vercel.app", "https://kallakurichi-walkthrough.vercel.app/"),
        "."
      ]
    ],
    cover: "capture-kallakurichi-walkthrough.jpg",
    members: [{ person: "priyadarshi-patnaik", role: "Kallakurichi walkthrough" }],
    sources: `The walkthrough's own pages (the stages, tools, woods, map and quiz, six languages, © 2026 Priyadarshi Patnaik and team); ${NOVEMBER}, annex: “From a block of wood to a murti: the Kallakurichi carving process, with tools, woods, a map and a quiz”, marked Public`
  },
  {
    slug: "indian-heritage-virtual-gallery",
    title: "Indian Heritage Virtual Gallery",
    tagline: "A quiet white museum of India's heritage crafts, opening on hand block printing.",
    summary:
      "The Indian Heritage Virtual Gallery is a museum of heritage crafts to walk through in the browser. It opens on hand block printing, with the printing traditions shown side by side, each with its name, its place and its cloth.",
    body: [
      [
        "Where the Centre's other walkthroughs build a world round a craft, this one keeps to the plain white rooms of a modern museum and leaves the attention on the cloth. A flight of steps leads up from the entrance to the opening panel, which introduces the hand block printing traditions one beside another, each with its name, the state it comes from and a piece of its cloth."
      ],
      [
        "Visitors move through the rooms at their own pace, with a pointer on the screen that shows the way to the next stop. The 3D rooms load in full before the visit begins, so the first opening takes a little while. The gallery is open to everyone at ",
        link("indian-heritage-virtual-gallery.vercel.app", "https://indian-heritage-virtual-gallery.vercel.app/museum"),
        "."
      ]
    ],
    cover: "capture-indian-heritage-gallery.jpg",
    members: [],
    sources: `The gallery's own entrance; ${NOVEMBER}, annex: “A virtual gallery of Indian heritage crafts”, marked Public; credited to the Centre's team without names`
  },
  {
    slug: "indian-handicrafts-gallery",
    title: "Indian Handicrafts Gallery",
    tagline: "A 3D haat where every piece has its story and its price.",
    summary:
      "The Indian Handicrafts Gallery is a haat to walk through in the browser: a courtyard, and a hall of 50 hand block-printed textiles and 30 crafted objects. Each piece carries its story and its price, and visitors can fill a cart and send a purchase request.",
    body: [
      [
        "A terracotta path with a painted floor design leads across the courtyard to the door of the hall. Inside hang textiles from five printing traditions, Bagru, Kalamkari, Sanganeri, Akola Dabu and Balotra, and beside them stand vessels of five families. Any piece can be opened to read its story and its price."
      ],
      [
        "The gallery is a marketplace as well as a display. What a visitor puts in the cart goes into a purchase request, and the trend dashboard that belongs to it is described under ",
        link("Market and trend signals", "/projects/market-and-trend-signals"),
        ". The haat is open at ",
        link("handicrafts-gallery-live.vercel.app", "https://handicrafts-gallery-live.vercel.app/"),
        "."
      ]
    ],
    cover: "capture-indian-handicrafts-gallery.jpg",
    members: [{ person: "priyadarshi-patnaik", role: "Indian Handicrafts Gallery" }],
    sources: "The gallery's own pages (the courtyard, 50 textiles and 30 objects, story and price, cart and purchase request, the five printing traditions and vessel families, © 2026 Priyadarshi Patnaik); the Market and trend signals project (the 3D gallery-cum-marketplace with its trend dashboard)"
  }
];

const PUBLISH = "the-carved-mountain";
const RETIRE = { slug: "virtual-galleries", source: "/projects/virtual-galleries", destination: "/projects" } as const;

function pictureOf(file: string): Picture {
  return PICTURES.find((picture) => picture.file === file) ?? anyPicture(file);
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
  if (problems.length > 0) throw new Error(`The walkthrough data has problems:\n${problems.join("\n")}`);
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

async function setStatus(slug: string, from: "DRAFT" | "PUBLISHED", to: "PUBLISHED" | "ARCHIVED"): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.Project.where({ slug }).first();
    if (!row || row.deletedAt !== null) {
      console.log(`  MISSING   project ${slug}: ${row ? "in the recycle bin" : "no project has this address"}`);
      return "missing";
    }
    if (row.status === to) return "done";
    if (row.status !== from) {
      console.log(`  SKIPPED   project ${slug}: its status is ${show(row.status)}, not ${from}; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "SET      " : "WOULD SET"} project /projects/${slug} "${row.title}": ${from} → ${to}`);
    if (!APPLY) return "changed";
    const after = written(
      `Project ${row.id}`,
      await tx.orm.public.Project.where({ id: row.id }).updateFirst(
        to === "PUBLISHED" ? { status: to, publishedAt: row.publishedAt ?? new Date() } : { status: to }
      )
    );
    await tx.orm.public.AuditLog.create({
      action: to === "PUBLISHED" ? "PUBLISH" : "UPDATE",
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

async function leaveRedirect(): Promise<Outcome> {
  const { source, destination } = RETIRE;
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.Redirect.where({ source }).first();
    if (existing) {
      if (existing.destination === destination) return "done";
      console.log(`  SKIPPED   redirect ${source}: it already leads to ${existing.destination}; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "ADDED    " : "WOULD ADD"} redirect ${source} → ${destination}`);
    if (!APPLY) return "changed";
    const created = await tx.orm.public.Redirect.create({ source, destination, permanent: true });
    await tx.orm.public.AuditLog.create({
      action: "CREATE",
      entityType: "Redirect",
      entityId: created.id,
      entityLabel: source,
      after: snapshot(created),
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
    console.log("\n2. Walkthroughs");
    const shared = await db.orm.public.Project.where({ slug: RETIRE.slug }).select("sortOrder").first();
    let live = true;
    for (const plan of PROJECTS) {
      const outcome = await createProject(plan, area.id, people, shared?.sortOrder ?? 0);
      if (outcome !== "changed" && outcome !== "done") live = false;
      count(tally, outcome);
    }
    count(tally, await setStatus(PUBLISH, "DRAFT", "PUBLISHED"));

    console.log("\n3. The shared project");
    if (live) {
      count(tally, await setStatus(RETIRE.slug, "PUBLISHED", "ARCHIVED"));
      count(tally, await leaveRedirect());
    } else {
      console.log(`  WAITS     project ${RETIRE.slug}: it stays until every walkthrough has its own page`);
      count(tally, "waits");
    }
  }

  const sections = await db.orm.public.PageSection.select("id", "type", "data").all();
  const mentions = sections.filter((section) => JSON.stringify(section.data ?? null).includes(RETIRE.slug));
  console.log(`\npage blocks that name ${RETIRE.slug}: ${mentions.length}${mentions.length > 0 ? ` (${mentions.map((section) => `${section.type} ${section.id}`).join(", ")})` : ""}`);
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
