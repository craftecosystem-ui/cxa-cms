/**
 * The research network behind the Research page's "How the research areas connect": the Centre's
 * projects as the Monthly Progress Report of December 2026 gives them, who works on each and in what
 * role, a cover where a photograph we hold truly shows the work, and the framing of seventeen
 * portraits so a face fills the small circles the network draws.
 *
 *   npx tsx scripts/content-2026-12-25-research-network.ts --pictures <folder>            # preview: writes nothing
 *   npx tsx scripts/content-2026-12-25-research-network.ts --pictures <folder> --apply    # writes, then rebuilds the search index
 *
 * Reads DATABASE_URL, and the media library's storage (S3_*), from the environment. ⚠ `.env` here is the
 * LOCAL database; pass production's URL on the command line to write there.
 *
 * RUN scripts/content-2026-12-24-workshops-and-copy.ts FIRST. Two covers are Workshop 4 photographs that
 * script imports (w4-01.jpg and w4-17.jpg). Until both are in the library an apply writes nothing.
 *
 * THE REPORT'S TWO PHOTOGRAPHS ARE NOT IN THIS REPOSITORY. `--pictures` names the folder they were cut
 * into (iit-report-photos-2026-12), each one photograph out of a composite figure in the report and
 * otherwise as the report holds it. Each file is checked against its hash before the first is stored;
 * an apply that cannot read both writes nothing at all. Once they are in the library, later runs do not
 * need the folder.
 *
 * What it writes, and why:
 *
 *  1. The two report photographs, imported into the media library as the studio's importers do: probed,
 *     the smaller versions made, alt text and a caption written, and an UPLOAD entry in the audit log.
 *  2. Seventeen projects, PUBLISHED, each in one of the three live research areas (no new area). Every
 *     title, tagline and summary is drawn from the report, or for the art generator from the profile of
 *     the person who built it; each project names its pages. A project's team is the report's "Credits
 *     and team" matched to the site's people: only matches that are certain, and only people who are
 *     published, shown and photographed. Each member's role is a short phrase in the report's words.
 *     The page reads a person's hover line from these roles, so nothing else is stored for it.
 *  3. A per-screen framing (`photoScreens`, the base bucket, which every wider screen inherits) for six
 *     portraits where the face is small in the frame and eleven scans with a black border. The crop is
 *     a 3:4 rectangle around the face, so a card shows head and shoulders and a circle shows the face.
 *     No photograph is altered or replaced: each crop names the photograph it was measured on, and a
 *     portrait whose photograph has changed since is reported and left alone.
 *
 * EVERY CHANGE NAMES WHAT IT EXPECTS TO FIND. A record already in its new state is skipped, so a second
 * run does nothing; a record holding anything else has been edited since this was written, and it is
 * left alone and reported rather than overwritten. A person slug the database does not hold stops the
 * run before anything is written. Each record's change and its audit entry share one transaction.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { mutateWithHistory } from "../lib/audit";
import type { DbClient } from "../lib/database";
import { storageConfigured } from "../lib/env";
import { screenFramingSchema } from "../lib/media/framing-schema";
import { emptyScreenFraming, isEmptyScreenFraming, setBucket, type ScreenFraming } from "../lib/media/screens";
import { deleteObjects, putObject } from "../lib/storage/client";
import { generateDerivatives, probeImage } from "../lib/storage/derivatives";
import { buildObjectKey } from "../lib/storage/keys";
import { reindexAll } from "../lib/search/index";
// The index is rebuilt through the app's own client (lib/db), a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-25-research-network.ts (operator script)";
const CENTRE = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";
const REPORT = "Monthly Progress Report, December 2026";

type Outcome = "changed" | "done" | "conflict" | "missing";

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

/** A row as the studio's audit writer stores it: empty columns left out. */
function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

/** The row an update wrote; Prisma 8's `updateFirst` answers null for a row that has gone. */
function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

// ─────────────────────────────────────────────────────────────────────────────
// The three research areas, by the slugs production holds
// ─────────────────────────────────────────────────────────────────────────────

const AREAS = {
  toolkits: "toolkit-research-assessment-and-augmentation",
  documentation: "craft-process-and-traditional-knowledge-documentation",
  science: "science-and-technology-behind-craft"
} as const;

type AreaKey = keyof typeof AREAS;

// ─────────────────────────────────────────────────────────────────────────────
// Covers: the report's photographs, and Workshop 4 photographs already in the library
// ─────────────────────────────────────────────────────────────────────────────

interface Picture {
  file: string;
  sha256: string;
  bytes: number;
  caption: string;
  alt: string;
  source: string;
}

const PICTURES: readonly Picture[] = [
  { file: "report-2026-12-p01-workshop-4-stone-pieces.jpg", sha256: "03ccd5d2694b00c65b3e81d1a6a889b84aa212f0bd6333f7059ba04ba7f86e7e", bytes: 411151, caption: "Finished soft-stone and black-stone pieces from Workshop 4 on stone crafts", alt: "Carved stone pieces crowded on a patterned rug: a pink stone Ganesha, small grey figures, black cups and a vase, a mortar and pestle and a grey lingam", source: `${REPORT}, page 1: the left half of the cover figure, "Workshop 4 on stone crafts: finished soft-stone and black-stone pieces"` },
  { file: "report-2026-12-p05-bending-belt-worn.jpg", sha256: "a002be6ca5724b7eba16fb0bbc33511b135fd6b242fb6c4c4649e97e45c60e77", bytes: 95366, caption: "The Passive Elastic Bending Belt, worn at Workshop 4", alt: "Seen from behind, an artisan sitting cross-legged on a rug wears black shoulder straps joined to a belt of white elastic bands across the lower back", source: `${REPORT}, page 5: the middle photograph of "The Passive Elastic Bending Belt at Workshop 4: worn, in use, and in a bent working posture"` }
];

const PICTURE_CREDIT = `${CENTRE}, IIT Kharagpur`;

const PICTURES_DIR = (() => {
  const at = process.argv.indexOf("--pictures");
  return at === -1 ? null : (process.argv[at + 1] ?? null);
})();

function pictureTag(file: string): string {
  return `report-photograph-2026-12:${file}`;
}

/** A photograph the workshops script imports, found by its identity tag or by its bytes. */
interface LibraryPicture {
  file: string;
  sha256: string;
  source: string;
}

const LIBRARY: Readonly<Record<"w4-01" | "w4-17", LibraryPicture>> = {
  "w4-01": {
    file: "w4-01.jpg",
    sha256: "2e78fac915fb60148b1dd24874a59d9936aa43fb57c27299d71319ec73113c57",
    source: "Field Repository photograph w4-01.jpg (Workshop 4: soft stone jali work under an outdoor shelter), in the library from scripts/content-2026-12-24-workshops-and-copy.ts"
  },
  "w4-17": {
    file: "w4-17.jpg",
    sha256: "34d618340b67d8b11603b29bc4d6fede96186aa4498f4c8c2bd2ba6e9e918d3b",
    source: "Field Repository photograph w4-17.jpg (Workshop 4: sharpening a chisel on a whetstone, the mallet close by), in the library from scripts/content-2026-12-24-workshops-and-copy.ts"
  }
};

type Cover = { library: keyof typeof LIBRARY } | { report: string } | null;

async function assetByTagOrChecksum(client: DbClient, tag: string, sha256: string): Promise<string | null> {
  const found = await client.orm.public.MediaAsset.where({ deletedAt: null })
    .where((asset, { fns }) => or(fns.raw`${tag} = ANY(${asset.tags})`.returns("pg/bool@1"), asset.checksum.eq(sha256)))
    .select("id")
    .orderBy((asset) => asset.createdAt.asc())
    .first();
  return found?.id ?? null;
}

function reportPicture(file: string): Picture {
  const picture = PICTURES.find((entry) => entry.file === file);
  if (!picture) throw new Error(`No photograph named ${file} in PICTURES`);
  return picture;
}

async function coverAsset(client: DbClient, cover: Cover): Promise<string | null> {
  if (cover === null) return null;
  if ("library" in cover) {
    const picture = LIBRARY[cover.library];
    return assetByTagOrChecksum(client, `toolkit-workshop-photograph:${picture.file}`, picture.sha256);
  }
  const picture = reportPicture(cover.report);
  return assetByTagOrChecksum(client, pictureTag(picture.file), picture.sha256);
}

function coverSource(cover: Cover): string {
  if (cover === null) return "(none: no photograph we hold shows this work)";
  if ("library" in cover) return LIBRARY[cover.library].source;
  const picture = reportPicture(cover.report);
  return `${picture.file}, cut from ${picture.source}`;
}

const PROBED_MIME_TYPES: Readonly<Record<string, string>> = { jpeg: "image/jpeg", jpg: "image/jpeg" };

/**
 * Imports the report photographs not yet in the library, the way the studio's importers do. Every
 * file is checked against its hash before the first one is stored. Returns false when an apply cannot
 * go ahead, in which case nothing at all is written.
 */
async function importPictures(record: (outcome: Outcome) => void): Promise<boolean> {
  const missing: Picture[] = [];
  for (const picture of PICTURES) {
    if (await assetByTagOrChecksum(db, pictureTag(picture.file), picture.sha256)) record("done");
    else missing.push(picture);
  }
  console.log(`  ${PICTURES.length - missing.length} of ${PICTURES.length} report photographs are already in the media library`);
  if (missing.length === 0) return true;

  if (!PICTURES_DIR) {
    console.log(`  ${missing.length} report photographs to import: pass --pictures <folder> to read them`);
    for (let left = missing.length; left > 0; left--) record("missing");
    return !APPLY;
  }

  const checked: { picture: Picture; bytes: Buffer; mimeType: string; width: number; height: number }[] = [];
  const problems: string[] = [];
  for (const picture of missing) {
    const file = path.join(PICTURES_DIR, picture.file);
    if (!existsSync(file)) {
      problems.push(`${picture.file}: not in ${PICTURES_DIR}`);
      continue;
    }
    const bytes = readFileSync(file);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== picture.sha256 || bytes.byteLength !== picture.bytes) {
      problems.push(`${picture.file}: not the file this script was written for (its hash differs)`);
      continue;
    }
    const probe = await probeImage(bytes);
    const mimeType = probe?.format ? PROBED_MIME_TYPES[probe.format] : undefined;
    if (!probe || !mimeType) {
      problems.push(`${picture.file}: not a JPEG photograph`);
      continue;
    }
    checked.push({ picture, bytes, mimeType, width: probe.width, height: probe.height });
  }
  if (problems.length > 0) {
    for (const problem of problems) console.log(`  PROBLEM   ${problem}`);
    for (let left = missing.length; left > 0; left--) record("missing");
    return false;
  }
  if (APPLY && !storageConfigured()) {
    console.log("  PROBLEM   the media library's storage is not configured (S3_* in the environment)");
    return false;
  }

  for (const { picture, bytes, mimeType, width, height } of checked) {
    const line = `${picture.file} (${width}×${height}, ${(bytes.byteLength / 1e3).toFixed(0)} kB): ${picture.caption}\n      source: ${picture.source}`;
    if (!APPLY) {
      console.log(`  WOULD IMPORT ${line}`);
      record("changed");
      continue;
    }
    const objectKey = buildObjectKey({ namespace: "media", fileName: picture.file });
    await putObject({ key: objectKey, body: bytes, contentType: mimeType });
    const derived = await generateDerivatives({ originalKey: objectKey, bytes });
    try {
      const created = await mutateWithHistory<{ id: string }>(
        { actor: null, userAgent: USER_AGENT },
        { action: "UPLOAD", entityType: "MediaAsset", entityLabel: picture.file, summary: `Imported from the ${REPORT}` },
        async (tx) => {
          const asset = await tx.orm.public.MediaAsset.create({
            kind: "IMAGE",
            objectKey,
            fileName: picture.file,
            mimeType,
            byteSize: bytes.byteLength,
            width: derived.width > 0 ? derived.width : width,
            height: derived.height > 0 ? derived.height : height,
            checksum: picture.sha256,
            blurDataUrl: derived.blurDataUrl,
            altText: picture.alt,
            caption: picture.caption,
            credit: PICTURE_CREDIT,
            tags: [pictureTag(picture.file)],
            folderId: null,
            uploaderId: null
          });
          if (derived.variants.length > 0) {
            await tx.orm.public.MediaVariant.createAndCount(derived.variants.map((variant) => ({ assetId: asset.id, ...variant })));
          }
          return asset;
        }
      );
      console.log(`  IMPORTED  ${line}\n      → ${created.id}${derived.variants.length === 0 ? " (no smaller versions could be made)" : ""}`);
      record("changed");
    } catch (error) {
      const cleanup = await deleteObjects([objectKey, ...derived.variants.map((variant) => variant.objectKey)]);
      if (cleanup.failed.length > 0) console.error(`  ${cleanup.failed.length} stored file(s) of ${picture.file} could not be removed`, cleanup.failed);
      throw error;
    }
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// The projects
// ─────────────────────────────────────────────────────────────────────────────

interface Member {
  slug: string;
  role: string;
}

interface ProjectPlan {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  state: "ACTIVE" | "COMPLETED";
  area: AreaKey;
  /** Why this area of the three, in one line. */
  why: string;
  /** Where every fact comes from. */
  sources: string;
  cover: Cover;
  members: readonly Member[];
}

const PROJECTS: readonly ProjectPlan[] = [
  {
    slug: "toolkit-workshops",
    title: "Toolkit Workshops",
    tagline: "Artisans and researchers at IIT Kharagpur working through the tools of their crafts together.",
    summary: "The Toolkit Workshops, Shristi O Anusandhan, bring artisans to IIT Kharagpur to work through their tools with the Centre's researchers; four have been held. The fourth, on stone crafts (12–20 November 2026), brought 10 artisans from 5 traditions to discuss tools and challenges, tool improvements, ecology and waste, and livelihoods and markets, followed by an exhibition. In December it was written up for every tradition and turned into a toolkit recommendation; the fifth workshop follows in February 2027.",
    state: "ACTIVE",
    area: "toolkits",
    why: "the workshops are where the Centre studies and assesses artisans' tools",
    sources: "report pp. 2, 9 and 13 (Toolkit work and reports, Workshops 1-4)",
    cover: { library: "w4-01" },
    members: [
      { slug: "sayoni-mondal", role: "Toolkit work and reports" },
      { slug: "madhur-singh-pradhan", role: "Toolkit work and reports" },
      { slug: "debajyoti-swain-acharya", role: "Toolkit work and reports" },
      { slug: "g-manojit-rao", role: "Toolkit work and reports" },
      { slug: "meenakshi-samanta", role: "Toolkit work and reports" },
      { slug: "ankur-kumar-das", role: "Toolkit work and reports" },
      { slug: "suvadeep-swain-acharya", role: "Toolkit work and reports" },
      { slug: "durba-ghosh", role: "Toolkit work and reports" },
      { slug: "subhrima-bandyopadhyay", role: "Toolkit work and reports" },
      { slug: "arindom-aich", role: "Toolkit work and reports" },
      { slug: "jishan-aich", role: "Toolkit work and reports" },
      { slug: "rishikant-mallick", role: "Toolkit work and reports" }
    ]
  },
  {
    slug: "low-cost-toolkit-prototypes",
    title: "Low-cost toolkit prototypes",
    tagline: "Nine low-cost tools from the Toolkit Workshops, two of them now sent to artisans.",
    summary: "The workshops have produced nine prototypes, from an elevated, angled wooden work table and a semi-automatic wooden spoon forming machine to the OctaSplit bamboo cutter, a guided-plunger clay base former and the FormaCut benchtop mini saw. The clay base former has been delivered to artisans in Ghurni, Nadia, and the OctaSplit cutter has been sent to Bageshwar, Uttarakhand, both by India Post. Artisan-led field testing and feedback come next, then refinement.",
    state: "ACTIVE",
    area: "toolkits",
    why: "augmented tools built from the workshops' assessment",
    sources: "report pp. 4-5, 9 and 13 (Prototypes and tool documentation; Prototype development)",
    cover: null,
    members: [
      { slug: "debajyoti-swain-acharya", role: "Prototypes and tool documentation" },
      { slug: "ankur-kumar-das", role: "Prototypes and tool documentation" },
      { slug: "g-manojit-rao", role: "Prototypes and tool documentation" },
      { slug: "sukumar-rana", role: "Prototype development" },
      { slug: "sandip-rana", role: "Prototype development" }
    ]
  },
  {
    slug: "passive-elastic-bending-belt",
    title: "Passive Elastic Bending Belt",
    tagline: "Elastic bands that ease an artisan's lower back while they keep the floor-sitting posture.",
    summary: "The ninth toolkit prototype, from Workshop 4 on stone crafts: elastic bands store and release energy to ease the lower back while the artisan keeps the floor-sitting posture. Prof. Manoj Kumar Mondal conceptualised and developed it from the artisans' feedback, through problem identification, design discussion and prototype development. Less effort in bending, less strain on the back and waist and more comfort in long tasks remain design aims until ergonomic assessment and user testing.",
    state: "ACTIVE",
    area: "toolkits",
    why: "a toolkit prototype, the ninth",
    sources: "report pp. 4-5 and 13 (Passive Elastic Bending Belt, Workshop 4 prototype)",
    cover: { report: "report-2026-12-p05-bending-belt-worn.jpg" },
    members: [{ slug: "dr-manoj-kumar-mondal", role: "Conceptualised and developed the belt" }]
  },
  {
    slug: "stone-toolkit-recommendations",
    title: "Stone toolkit recommendations",
    tagline: "Three tool sets and a safety kit for five stone traditions, set against what artisans pay today.",
    summary: "Workshop 4 recorded each stone tradition's tools and its main tool problem, from blades that chip in Agra pachchikari to a rotary tool that overheats within an hour in Varanasi's soft-stone jali. The recommendation is Set A for soft stone (₹4,820), Set B for hard stone (₹5,270), Set C for power tools (₹24,049), bought by module, and a safety kit for every tradition, each mapped to the traditions that need it and compared with what artisans pay for their present tools.",
    state: "COMPLETED",
    area: "toolkits",
    why: "an assessment of artisans' tools and the augmented sets recommended",
    sources: "report pp. 1-3 and 13 (Stone toolkit recommendations and process documentation, Workshop 4)",
    cover: { library: "w4-17" },
    members: []
  },
  {
    slug: "market-and-trend-signals",
    title: "Market and trend signals",
    tagline: "Reading the craft market jointly from the toolkits, AI-LLM and portal work.",
    summary: "The market is now explored from all three verticals together, through talks by Prof. Priyadarshi Patnaik at the Department of Computer Science and Engineering and at the Rajendra Mishra School of Engineering Entrepreneurship. The signals so far come from 25 DCH design-workshop reports and from the 3D gallery-cum-marketplace with its trend dashboard; designer and partner data from DCH come next.",
    state: "ACTIVE",
    area: "toolkits",
    why: "the report credits fashion and market trends to the Toolkits vertical",
    sources: "report pp. 1, 9 and 13 (Fashion and market trends; Exploring the market together; Trend prediction tool v1)",
    cover: null,
    members: [{ slug: "priyadarshi-patnaik", role: "Market talks across the verticals" }]
  },
  {
    slug: "stone-process-documentation",
    title: "Process documentation of five stone traditions",
    tagline: "Five stone traditions recorded step by step, from the block to the finished piece.",
    summary: "Workshop 4 on stone crafts was written up as one process document for each tradition: its artisans, the stone and its source, the tools, and the making process step by step with photographs. It covers Agra pachchikari (marble inlay), Mysuru stone carving, Odisha stone carving, Mahabalipuram stone sculpture and Varanasi soft-stone jali, whose undercut elephant is carved inside a lattice from a single block. The workshop's records are being added to the Field Repository.",
    state: "COMPLETED",
    area: "documentation",
    why: "craft processes documented step by step",
    sources: "report pp. 1-3, 8 and 13 (Stone toolkit recommendations and process documentation, Workshop 4)",
    cover: { report: "report-2026-12-p01-workshop-4-stone-pieces.jpg" },
    members: []
  },
  {
    slug: "field-repository",
    title: "Field Repository (Shilpa Sangraha)",
    tagline: "The Centre's field records of artisans, their products, tools and voices, on the web and Android.",
    summary: "The Field Repository holds what the Centre's teams record in the field: artisans, their products and tools, interview transcripts and craft images. In December its Android app 0.0.8 was published and its records were cleaned up, with every change undoable; its field voices reach Kala Vigyan only after contact and ID details are removed, with publication consent recorded. Workshop 4's records are being added to it.",
    state: "ACTIVE",
    area: "documentation",
    why: "the record of craft knowledge gathered in the field",
    sources: "report pp. 8 and 13 (Field Repository app, Shilpa Sangraha)",
    cover: null,
    members: [{ slug: "ankit-kumar", role: "Field Repository app" }]
  },
  {
    slug: "design-repository",
    title: "Design Repository (Shilpa Sutra)",
    tagline: "A design workflow and repository for DCH's empanelled designers, with the ministry dashboard.",
    summary: "Shilpa Sutra is built for DCH's 400+ empanelled designers: a ready workshop workflow, the design repository, trend signals and style validation, with structured design and market records for DCH and the Centre from every design workshop, and the ministry dashboard. In December, app updates were checked before install, another person's dataset could be downloaded only with a grant, and local data was cleared at sign-out.",
    state: "ACTIVE",
    area: "documentation",
    why: "the record of design workshops and their designs",
    sources: "report pp. 8, 10 and 13 (Design Repository app, Shilpa Sutra, incl. the ministry dashboard; request 1 to DCH for what it gives designers)",
    cover: null,
    members: [{ slug: "ankit-kumar", role: "Design Repository and ministry dashboard" }]
  },
  {
    slug: "qalaconnect",
    title: "QalaConnect",
    tagline: "Questions about Indian craft, answered from a shared library of reports and surveys.",
    summary: "QalaConnect answers questions about Indian craft from a shared library of workshop reports, design documents and market surveys, and shows images from the source pages. The library holds 16 documents, split into 598 passages with 962 images, with scanned pages read by OCR. On 20 December it moved from a laptop to the web as a live prototype.",
    state: "ACTIVE",
    area: "documentation",
    why: "a searchable library of the documents that record craft knowledge",
    sources: "report pp. 1, 7, 9 and 13 (QalaConnect; PDF extractor and QalaConnect RAG)",
    cover: null,
    members: [{ slug: "arindom-aich", role: "QalaConnect search and RAG" }]
  },
  {
    slug: "img2mesh",
    title: "img2mesh: image to 3D",
    tagline: "Turning an image into a 3D model.",
    summary: "img2mesh is the Centre's image-to-3D maker, and it has a working demo. Next come the phone as a client, a cloud GPU and a stronger model behind the same interface.",
    state: "ACTIVE",
    area: "documentation",
    why: "it records craft objects in three dimensions",
    sources: "report pp. 1, 7, 9 and 13 (Image-to-3D maker, img2mesh: working demo)",
    cover: null,
    members: [
      { slug: "kumarjit-ray", role: "Image-to-3D maker" },
      { slug: "rishikant-mallick", role: "Image-to-3D maker" }
    ]
  },
  {
    slug: "craft-setu",
    title: "Craft Setu",
    tagline: "The DCH umbrella portal for crafts, artisans and the markets they sell in.",
    summary: "Craft Setu (ai-craftkgp.in), the DCH umbrella portal, carries 18 workshop crafts with 17 toolkits, 22 processes, 174 process steps and 297 tools, 55 artisan webpages and 2,075 NGOs and agencies. The national artisan register, about 29.7 lakh records so far, sits behind an official login, with mobile numbers masked and no bulk download. Through Craft Connect, artisans reach India Handmade, Amazon Karigar, Flipkart and Meesho, with GST help and a courier finder; Craft Setu takes no commission.",
    state: "ACTIVE",
    area: "documentation",
    why: "it carries each workshop craft's documented processes, tools and artisans",
    sources: "report pp. 1, 5-6, 9 and 14 (Craft Setu, incl. Craft Connect, GST help, couriers and the artisan register)",
    cover: null,
    members: [{ slug: "manash-ranjan-nayak", role: "Craft Setu and Craft Connect" }]
  },
  {
    slug: "virtual-galleries",
    title: "Virtual galleries",
    tagline: "Three craft galleries to walk through in the browser.",
    summary: "Craft Setu carries three virtual walkthroughs: the Hand Block Printing gallery, the Clay Traditions pavilion and the 3D Heritage Gallery with its Sculpture Court. The Centre has also built a Kallakurichi walkthrough and the Indian Handicrafts Gallery, a market game with a sales dashboard.",
    state: "ACTIVE",
    area: "documentation",
    why: "galleries that present documented crafts and their objects",
    sources: "report pp. 5, 10 and 14 (Virtual Galleries 1 and 2; Virtual Gallery 3)",
    cover: null,
    members: [
      { slug: "ankit-kumar", role: "Virtual Galleries 1 and 2" },
      { slug: "saurav-kumar", role: "Virtual Galleries 1 and 2" },
      { slug: "ankur-kumar-das", role: "Virtual Galleries 1 to 3" },
      { slug: "g-manojit-rao", role: "Virtual Gallery 3" }
    ]
  },
  {
    slug: "kala-vigyan",
    title: "Kala Vigyan",
    tagline: "The science behind each craft, with every figure checked against a quoted source.",
    summary: "Kala Vigyan sets out the science behind craft for the workshop traditions. Every craft page is built to the Kutch Ajrakh standard: open-licence pictures found and credited, maps from the craft's own places, interactive figures from cited facts, and PDF and Word downloads. Every figure, unit and date in an answer must match a quoted source, or the sentence is held back; expert validation comes next.",
    state: "ACTIVE",
    area: "science",
    why: "the science behind craft",
    sources: "report pp. 7-8 and 13 (Kala Vigyan, science behind craft)",
    cover: null,
    members: [
      { slug: "ankit-kumar", role: "Kala Vigyan, science behind craft" },
      { slug: "saurav-kumar", role: "Kala Vigyan, science behind craft" }
    ]
  },
  {
    slug: "digital-learning-platform",
    title: "Digital learning platform",
    tagline: "Learning traditional crafts with AI, starting from a review of what already exists.",
    summary: "A state-of-the-art review found AI-supported learning for traditional crafts largely unexplored and ordered four directions by feasibility: a grounded craft Q&A tutor answering only from one craft's Science Behind Craft report, structured learning modules, multilingual and voice access, and video-based technique feedback. The tutor is ready to prototype; the first craft, the learners and the format are being chosen. Tutorials, Kala Vigyan, Immersive Episteme and short films already count towards its first version.",
    state: "ACTIVE",
    area: "science",
    why: "it teaches from the science behind craft, beginning with one craft's report",
    sources: "report pp. 1, 7-9 and 14 (State-of-the-art review; Pedagogy and tutorials; Immersive Episteme; Udayagiri spoon story)",
    cover: null,
    members: [
      { slug: "subhadeep-ghosh", role: "Digital learning state-of-the-art review" },
      { slug: "kumarjit-ray", role: "Pedagogy and tutorials" },
      { slug: "madhur-singh-pradhan", role: "Udayagiri spoon story" },
      { slug: "saurav-kumar", role: "Immersive Episteme" },
      { slug: "ankit-kumar", role: "Immersive Episteme" }
    ]
  },
  {
    slug: "bordergen",
    title: "BorderGen",
    tagline: "Outline borders drawn from chosen motifs, in Bishnupur terracotta and Odia Pattachitra styles.",
    summary: "A person chooses motifs with picture buttons and BorderGen draws an outline-only border around a frame, saved as SVG, in two traditions: Bishnupur terracotta temple tiles and Odia Pattachitra paintings. It was built from very little material with one lightweight statistical shape model, not a neural network, and on material it had not seen it rebuilt strokes to within 2–4%. It is online as a demo.",
    state: "ACTIVE",
    area: "science",
    why: "it models the design grammar of two traditions computationally",
    sources: "report pp. 1, 7, 9 and 14 (FrameMaker, BorderGen, border generator prototype 2 and the BorderGen demo)",
    cover: null,
    members: [{ slug: "jishan-aich", role: "BorderGen and border generator prototype" }]
  },
  {
    slug: "mughal-and-kangra-art-generator",
    title: "Mughal and Kangra miniature art generator",
    tagline: "Generating images in the style of Mughal and Kangra miniature painting.",
    summary: "An art generator app for Mughal and Kangra miniatures, now live. Its generative pipelines moved through successive model generations, from Stable Diffusion 1.5 to SDXL and FLUX.1 DEV, with LoRA fine-tuning on a curated set of over 1,000 images of Mughal, Pahari and Ragamala art.",
    state: "ACTIVE",
    area: "science",
    why: "technology learning the style of a painting tradition",
    sources: "report pp. 9 and 13 (Art generator app, Mughal and Kangra miniatures; live); the model generations, LoRA fine-tuning and the 1,000-image dataset from the profile of Pratik Sandip Shinde",
    cover: null,
    members: [
      { slug: "abhilash-a-b", role: "Mughal and Kangra art generator" },
      { slug: "pratik-sandip-shinde", role: "Mughal and Kangra art generator" },
      { slug: "ankit-kumar", role: "Mughal and Kangra art generator" }
    ]
  },
  {
    slug: "artform-classifier-and-image-validator",
    title: "Artform classifier and image validator",
    tagline: "Recognising art forms in images, with an image validator to follow.",
    summary: "The artform classifier recognises art forms in images and has a demo video; a second classifier has been added. The image validator is in progress.",
    state: "ACTIVE",
    area: "science",
    why: "technology that tells art forms apart",
    sources: "report pp. 7, 9 and 13 (Artform classifier; Image validator, in progress; Validation: second classifier)",
    cover: null,
    members: [{ slug: "arindom-aich", role: "Artform classifier and image validator" }]
  }
];

const RANKS = new Set(["member", "pi", "co-pi", "researcher", "lead", "head", "principal investigator", "investigator", "intern"]);

/** The diagram's rules for a role, checked before anything runs: a short phrase about the work, never a rank. */
function checkRoles(): void {
  const problems: string[] = [];
  for (const project of PROJECTS) {
    const seen = new Set<string>();
    for (const member of project.members) {
      if (seen.has(member.slug)) problems.push(`${project.slug}: ${member.slug} is listed twice`);
      seen.add(member.slug);
      const words = member.role.split(/\s+/).filter(Boolean).length;
      if (words < 2 || words > 6) problems.push(`${project.slug} ${member.slug}: "${member.role}" is ${words} words, not 2 to 6`);
      if (/[.!?]$/.test(member.role)) problems.push(`${project.slug} ${member.slug}: "${member.role}" ends in a full stop`);
      if (member.role[0] !== member.role[0]?.toUpperCase()) problems.push(`${project.slug} ${member.slug}: "${member.role}" is not in sentence case`);
      if (RANKS.has(member.role.toLowerCase())) problems.push(`${project.slug} ${member.slug}: "${member.role}" is a rank`);
    }
  }
  const slugs = PROJECTS.map((project) => project.slug);
  if (new Set(slugs).size !== slugs.length) problems.push("two projects share a slug");
  if (problems.length > 0) throw new Error(`The project table breaks the network's rules:\n  ${problems.join("\n  ")}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Portrait framings
// ─────────────────────────────────────────────────────────────────────────────

interface Framing {
  slug: string;
  /** The photograph the crop was measured on. */
  photoId: string;
  /** x, y, width, height as fractions of the whole photograph: 3:4, the face in the upper middle. */
  crop: readonly [number, number, number, number];
  why: string;
}

const SMALL_FACE = "the face is small in the photograph";
const BORDER = "a scan with a black border";

const FRAMINGS: readonly Framing[] = [
  { slug: "durba-ghosh", photoId: "cmwru68pn000008jsv3e6wjnx", crop: [0.4533, 0.15, 0.3333, 0.3333], why: `${SMALL_FACE}: standing in a garden` },
  { slug: "madhur-singh-pradhan", photoId: "cmsx4uwnc0001l204i7leoc1f", crop: [0.3681, 0.0725, 0.2738, 0.3452], why: `${SMALL_FACE}: full length` },
  { slug: "subhrima-bandyopadhyay", photoId: "cmws1zm40000008l885bq7896", crop: [0.2513, 0.2075, 0.5274, 0.5357], why: `${SMALL_FACE}: in front of a building` },
  { slug: "sayoni-mondal", photoId: "cmswuapyg0001jx04fm3u3pz0", crop: [0.1672, 0.015, 0.5255, 0.5357], why: `${SMALL_FACE}, and ${BORDER}` },
  { slug: "suvadeep-swain-acharya", photoId: "cmwsq7kzg000008l8zmgvcect", crop: [0.2175, 0.0075, 0.6351, 0.869], why: `${SMALL_FACE}: in front of a temple` },
  { slug: "kumarjit-ray", photoId: "cmsx6icbp0001jo04xyxoxmg3", crop: [0.3502, 0, 0.5196, 1], why: `${SMALL_FACE}: a wide landscape frame` },
  { slug: "g-manojit-rao", photoId: "cmswtxala0001kt04zc0c0d0a", crop: [0.0541, 0.016, 0.9017, 0.9405], why: BORDER },
  { slug: "debajyoti-swain-acharya", photoId: "cmswuel2r000jjx04e0rm3yoe", crop: [0.0781, 0.035, 0.8538, 0.93], why: BORDER },
  { slug: "meenakshi-samanta", photoId: "cmswuq28r001jjx04vzy2hr0a", crop: [0.0759, 0.016, 0.7682, 0.7857], why: BORDER },
  { slug: "ankur-kumar-das", photoId: "cmsww0hxe000jl404awzwgmvs", crop: [0.0845, 0.02, 0.791, 0.96], why: BORDER },
  { slug: "rishikant-mallick", photoId: "cmswuttt80021jx04xbsfwy24", crop: [0.0426, 0.018, 0.9249, 0.964], why: BORDER },
  { slug: "arindom-aich", photoId: "cmswuxugy002jjx04va9t2xxj", crop: [0.2474, 0.02, 0.5451, 0.6905], why: BORDER },
  { slug: "subham-mondal", photoId: "cmswvki7l0001jx048t8xjc0i", crop: [0.0513, 0.016, 0.8574, 0.968], why: BORDER },
  { slug: "nandini-talukder", photoId: "cmswvtmx50001l404btpy36f3", crop: [0.1184, 0.06, 0.7732, 0.9048], why: BORDER },
  { slug: "bikramjit-das", photoId: "cmu19qjtd0001jq04cce7b0av", crop: [0.11, 0.045, 0.78, 0.8157], why: BORDER },
  { slug: "sukumar-rana", photoId: "cmswx55vg0001l7047dyrhn2f", crop: [0.022, 0.018, 0.9199, 0.9286], why: BORDER },
  { slug: "sandip-rana", photoId: "cmswwueu40011l204k0ux74aq", crop: [0.0864, 0.018, 0.8472, 0.964], why: BORDER }
];

function framingOf(plan: Framing): ScreenFraming {
  const [cropX, cropY, cropWidth, cropHeight] = plan.crop;
  return screenFramingSchema.parse(
    setBucket(emptyScreenFraming(), "base", { mediaId: null, cropX, cropY, cropWidth, cropHeight, cropAspect: "3-4" })
  );
}

/** Nothing framed: no value, or six buckets that all inherit. Anything else was framed by somebody. */
function unframed(stored: unknown): boolean {
  if (stored === null || stored === undefined) return true;
  const parsed = screenFramingSchema.safeParse(stored);
  return parsed.success && isEmptyScreenFraming(parsed.data);
}

// ─────────────────────────────────────────────────────────────────────────────
// The people the plan names: every slug must exist before anything is written
// ─────────────────────────────────────────────────────────────────────────────

interface PersonRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  isVisible: boolean;
  photoId: string | null;
  deletedAt: Date | null;
}

async function loadPeople(): Promise<Map<string, PersonRow>> {
  const wanted = [...new Set([...PROJECTS.flatMap((project) => project.members.map((member) => member.slug)), ...FRAMINGS.map((plan) => plan.slug)])];
  const rows = await db.orm.public.Person.where((person) => person.slug.in(wanted))
    .select("id", "slug", "name", "status", "isVisible", "photoId", "deletedAt")
    .all();
  const people = new Map(rows.map((row) => [row.slug, row as PersonRow]));
  const unknown = wanted.filter((slug) => !people.has(slug));
  if (unknown.length > 0) {
    throw new Error(`No person with the slug ${unknown.join(", ")}: the plan names someone the database does not hold. Nothing was written.`);
  }
  return people;
}

/** Why a person cannot be linked on the network, or null when they can. */
function unlinkable(person: PersonRow): string | null {
  if (person.deletedAt !== null) return "deleted";
  if (person.status !== "PUBLISHED") return `not published (${person.status})`;
  if (!person.isVisible) return "hidden from the site";
  if (person.photoId === null) return "no photograph";
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Writing a project
// ─────────────────────────────────────────────────────────────────────────────

interface WantedMember {
  personId: string;
  role: string;
  position: number;
}

async function publishProject(
  plan: ProjectPlan,
  sortOrder: number,
  areaId: string,
  members: readonly WantedMember[],
  names: ReadonlyMap<string, string>,
  publishedAt: Date
): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const cover = await coverAsset(tx, plan.cover);
    const existing = await tx.orm.public.Project.where({ slug: plan.slug })
      .include("members", (rows) => rows.orderBy((row) => row.position.asc()).select("personId", "role", "position"))
      .first();
    if (existing) {
      const differs: string[] = [];
      if (existing.deletedAt !== null) differs.push("it is deleted");
      if (existing.status !== "PUBLISHED") differs.push(`status ${existing.status}`);
      if (existing.title !== plan.title) differs.push(`title ${show(existing.title)}`);
      if (existing.tagline !== plan.tagline) differs.push(`tagline ${show(existing.tagline)}`);
      if (existing.summary !== plan.summary) differs.push(`summary ${show(existing.summary)}`);
      if (existing.state !== plan.state) differs.push(`state ${existing.state}`);
      if (existing.researchAreaId !== areaId) differs.push(`research area ${show(existing.researchAreaId)}`);
      if (existing.coverId !== cover) differs.push(`cover ${show(existing.coverId)}`);
      const stored = existing.members.map((row) => ({ personId: row.personId, role: row.role, position: row.position }));
      if (!isDeepStrictEqual(stored, members.map((row) => ({ ...row })))) differs.push("its team");
      if (differs.length === 0) return "done";
      console.log(`  SKIPPED   project ${plan.slug}: edited since (${differs.join("; ")}); record left alone`);
      return "conflict";
    }

    console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} project /projects/${plan.slug} (${plan.state})`);
    console.log(`      title:   ${plan.title}`);
    console.log(`      tagline: ${plan.tagline}`);
    console.log(`      summary: ${plan.summary}`);
    console.log(`      area:    ${AREAS[plan.area]} (${plan.why})`);
    console.log(`      sources: ${plan.sources}`);
    const pending = plan.cover === null || cover !== null ? "" : "library" in plan.cover ? " (not in the library yet)" : " (imported first)";
    console.log(`      cover:   ${coverSource(plan.cover)}${pending}`);
    if (members.length === 0) console.log("      team:    (none named: the report credits a team without names)");
    for (const member of members) console.log(`      team:    ${names.get(member.personId) ?? member.personId} — ${member.role}`);
    if (!APPLY) return "changed";

    const created = await tx.orm.public.Project.create({
      slug: plan.slug,
      title: plan.title,
      tagline: plan.tagline,
      summary: plan.summary,
      state: plan.state,
      researchAreaId: areaId,
      coverId: cover,
      status: "PUBLISHED",
      publishedAt,
      sortOrder
    });
    if (members.length > 0) {
      await tx.orm.public.ProjectMember.createAndCount(members.map((member) => ({ projectId: created.id, ...member })));
    }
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

// ─────────────────────────────────────────────────────────────────────────────
// Writing a framing
// ─────────────────────────────────────────────────────────────────────────────

async function framePortrait(plan: Framing): Promise<Outcome> {
  const wanted = framingOf(plan);
  return db.transaction(async (tx) => {
    const person = await tx.orm.public.Person.where({ slug: plan.slug }).first();
    if (!person) {
      console.log(`  MISSING   person ${plan.slug}`);
      return "missing";
    }
    if (isDeepStrictEqual(person.photoScreens, wanted)) return "done";
    if (person.photoId !== plan.photoId) {
      console.log(`  SKIPPED   portrait ${plan.slug}: the photograph is ${show(person.photoId)}, not the ${plan.photoId} the crop was measured on; left alone`);
      return "conflict";
    }
    if (!unframed(person.photoScreens)) {
      console.log(`  SKIPPED   portrait ${plan.slug}: framed since (${show(person.photoScreens)}); left alone`);
      return "conflict";
    }
    const [x, y, width, height] = plan.crop;
    console.log(`  ${APPLY ? "FRAMED" : "WOULD FRAME"} portrait ${plan.slug} (${plan.why}): x ${x}, y ${y}, width ${width}, height ${height}, 3:4`);
    if (!APPLY) return "changed";
    const updated = written(
      `person ${plan.slug}`,
      await tx.orm.public.Person.where({ id: person.id }).updateFirst({ photoScreens: wanted as unknown as JsonValue })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Person",
      entityId: person.id,
      entityLabel: person.name,
      before: snapshot(person),
      after: snapshot(updated),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  checkRoles();
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const record = (outcome: Outcome) => {
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  };

  const people = await loadPeople();
  const areas = new Map<AreaKey, string>();
  for (const [key, slug] of Object.entries(AREAS) as [AreaKey, string][]) {
    const area = await db.orm.public.ResearchArea.where({ slug, deletedAt: null, status: "PUBLISHED" }).select("id").first();
    if (!area) throw new Error(`The research area ${slug} is not live. Nothing was written.`);
    areas.set(key, area.id);
  }

  console.log("\n0. Covers from the Workshop 4 photographs in the library");
  const waiting: string[] = [];
  for (const picture of Object.values(LIBRARY)) {
    const id = await assetByTagOrChecksum(db, `toolkit-workshop-photograph:${picture.file}`, picture.sha256);
    console.log(`  ${id ? "IN LIBRARY" : "WAITING  "} ${picture.file}${id ? ` → ${id}` : ": not in the library yet; scripts/content-2026-12-24-workshops-and-copy.ts imports it"}`);
    if (!id) waiting.push(picture.file);
  }
  if (APPLY && waiting.length > 0) {
    console.log("\nNothing was written: run scripts/content-2026-12-24-workshops-and-copy.ts --apply first.");
    process.exitCode = 1;
    return;
  }

  console.log("\n1. The report's photographs");
  if (!(await importPictures(record))) {
    console.log("\nNothing else was written: the photographs have to be in place first.");
    process.exitCode = 1;
    return;
  }

  console.log("\n2. Projects");
  const names = new Map([...people.values()].map((person) => [person.id, person.name]));
  const publishedAt = new Date();
  for (const [index, plan] of PROJECTS.entries()) {
    const members: WantedMember[] = [];
    for (const member of plan.members) {
      const person = people.get(member.slug);
      if (!person) throw new Error(`No person ${member.slug}`);
      const reason = unlinkable(person);
      if (reason) {
        console.log(`  NOT LINKED ${member.slug} on ${plan.slug}: ${reason}`);
        record("missing");
        continue;
      }
      members.push({ personId: person.id, role: member.role, position: members.length });
    }
    const areaId = areas.get(plan.area);
    if (!areaId) throw new Error(`No area ${plan.area}`);
    record(await publishProject(plan, index, areaId, members, names, publishedAt));
  }

  console.log("\n3. Portrait framings");
  for (const plan of FRAMINGS) record(await framePortrait(plan));

  console.log(`\nrecords: ${JSON.stringify(tally)}`);

  if (APPLY && (tally.changed ?? 0) > 0) {
    const result = await reindexAll();
    console.log(`search index rebuilt: ${result.indexed} documents ${JSON.stringify(result.byType)}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([close(), closeAppDatabase()]));
