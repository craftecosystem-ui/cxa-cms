/**
 * The editor items left open by scripts/fix-content-2026-11-23.ts (docs/OUTSTANDING.md, "Content an
 * editor should look at"), recorded here so they are reviewable and can be read back later.
 *
 *   npx tsx scripts/fix-content-2026-12-24.ts            # preview: prints every change, writes nothing
 *   npx tsx scripts/fix-content-2026-12-24.ts --apply    # writes, then rebuilds the search index
 *
 * Reads DATABASE_URL from the environment. ⚠ `.env` here is the LOCAL database; pass production's URL
 * on the command line to write there. Public pages pick the changes up on their five-minute refresh.
 *
 * What it changes, and why:
 *
 *  1. Four pictures leave an album. The third workshop's poster is not a photograph of the first
 *     workshop, and no album exists for the third workshop, so it only leaves the first workshop's album
 *     (it stays in the media library, where it is still the cover of the third workshop's article).
 *     `Picture11.jpg`, carved wooden utensils from the first workshop, leaves the second workshop's album;
 *     the first workshop's album already holds it. `Picture14.png` has a white box pasted across it and
 *     `Picture6.jpg` repeats the right half of `Picture5.png`; both leave the first workshop's album, which
 *     keeps ten pictures. The remaining pictures are renumbered in their existing order, as the studio
 *     does when a picture is removed. No picture is deleted from the media library.
 *  2. "The 4th Toolkit Workshop" loses the subtitle "Upcoming event", which its past dates contradict.
 *  3. The FAQ block on About, added hidden on 2026-11-23, is switched on after each answer was read
 *     against the live site on 2026-12-24. The third answer is dropped: it says all three workshops were
 *     held, but the site announces the third only in the future tense and now lists a fourth. The fifth
 *     loses its last clause, because the social links are on the Contact page and in the footer, not
 *     under Contact in the menu. Nothing new is written into any answer.
 *
 * EVERY CHANGE NAMES WHAT IT EXPECTS TO FIND. A record already in its new state is skipped, so a second
 * run does nothing; a record holding anything else has been edited since this was written, and it is
 * left alone and reported rather than overwritten. Each record's change and its audit entry (before and
 * after) share one transaction. An album's entry carries the album's own columns and its pictures; the
 * audit page's rollback rewrites the columns and names the pictures as the part it cannot restore.
 */

// First: loads .env before anything below reads the environment (see scripts/db.ts).
import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { isDeepStrictEqual } from "node:util";
import { faqSectionSchema } from "../lib/sections/schema";
import { reindexAll } from "../lib/search/index";
// The index is rebuilt through the app's own client (lib/db), a second pool to close at the end.
import { closeDatabase as closeAppDatabase } from "../lib/db";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/fix-content-2026-12-24.ts (operator script)";

type Outcome = "changed" | "done" | "conflict" | "missing";

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

/**
 * A row as the studio's audit writer stores it (`redact` in lib/audit.ts): empty columns left out, so the
 * entry reads, and rolls back from the audit page, as the studio's own entries do.
 */
function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

/**
 * The row an update wrote. Prisma 7's `update` threw (P2025) for a row that had gone, which rolled the
 * record's transaction back and stopped the run; Prisma 8's `updateFirst` answers null, so this throws in
 * its place.
 */
function written<Row>(what: string, row: Row | null): Row {
  if (row === null) throw new Error(`${what} is no longer there to update.`);
  return row;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Pictures that leave an album
// ─────────────────────────────────────────────────────────────────────────────

interface StoredItem {
  id: string;
  albumId: string;
  assetId: string;
  position: number;
  caption: string | null;
  presentation: string;
  tourEntry: string | null;
  assetScreens: JsonValue | null;
}

interface Removal {
  why: string;
  fileName: string;
  /** The row exactly as it was read from production on 2026-12-24. */
  item: StoredItem;
}

const FIRST_WORKSHOP = "the-first-craft-toolkit-workshop-srishti-o-anusandhan";
const SECOND_WORKSHOP = "second-workshop-on-cane-bamboo-craft-and-hand-block-printing";

const REMOVALS: ReadonlyArray<readonly [albumSlug: string, removals: readonly Removal[]]> = [
  [
    FIRST_WORKSHOP,
    [
      {
        why: "repeats the right half of Picture5.png",
        fileName: "Picture6.jpg",
        item: {
          id: "cmtk43y3f000fl104qd1mkatx",
          albumId: "cmtk41tk20001l104jt71a9oa",
          assetId: "cmtk3wowa0037i504si8y53zg",
          position: 3,
          caption: null,
          presentation: "image",
          tourEntry: null,
          assetScreens: null
        }
      },
      {
        why: "a white box is pasted across it",
        fileName: "Picture14.png",
        item: {
          id: "cmtk43zqi000pl104xulq51rr",
          albumId: "cmtk41tk20001l104jt71a9oa",
          assetId: "cmtk3vujp000li50425tevtky",
          position: 8,
          caption: null,
          presentation: "image",
          tourEntry: null,
          assetScreens: null
        }
      },
      {
        why: "the third workshop's poster; there is no album for the third workshop",
        fileName: "(An Initiative of the Office of Development Commissioner, Handicrafts, Ministry of Textiles) (1).png",
        item: {
          id: "cmtsltb97000rl104i7rg5inw",
          albumId: "cmtk41tk20001l104jt71a9oa",
          assetId: "cmtskvfxl0001jr04ioj3tpf5",
          position: 12,
          caption: null,
          presentation: "image",
          tourEntry: null,
          assetScreens: null
        }
      }
    ]
  ],
  [
    SECOND_WORKSHOP,
    [
      {
        why: "a first-workshop picture, already in the first workshop's album",
        fileName: "Picture11.jpg",
        item: {
          id: "cmtr6bnvh0001l4044p6h4pjz",
          albumId: "cmtr58coc0001la04z0a8o1yd",
          assetId: "cmtk3vua8000ji504j1k0j7cu",
          position: 6,
          caption: null,
          presentation: "image",
          tourEntry: null,
          assetScreens: null
        }
      }
    ]
  ]
];

/** The fields a removal compares: an editor who captioned or re-framed a picture has decided to keep it. */
function sameContent(stored: StoredItem, expected: StoredItem): boolean {
  return (
    stored.assetId === expected.assetId &&
    stored.caption === expected.caption &&
    stored.presentation === expected.presentation &&
    stored.tourEntry === expected.tourEntry &&
    isDeepStrictEqual(stored.assetScreens ?? null, expected.assetScreens)
  );
}

async function removeFromAlbum(slug: string, removals: readonly Removal[]): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const album = await tx.orm.public.GalleryAlbum.where({ slug, deletedAt: null })
      .include("items", (items) => items.orderBy((item) => item.position.asc()))
      .first();
    if (!album) {
      console.log(`  MISSING   album ${slug}`);
      return "missing";
    }

    const before = album.items as StoredItem[];
    const going: Removal[] = [];
    for (const removal of removals) {
      const stored = before.find((item) => item.id === removal.item.id);
      if (stored === undefined) {
        if (before.some((item) => item.assetId === removal.item.assetId)) {
          console.log(`  SKIPPED   album ${slug}: ${removal.fileName} was added back since; album left alone`);
          return "conflict";
        }
        continue;
      }
      if (stored.albumId !== album.id || !sameContent(stored, removal.item)) {
        console.log(
          `  SKIPPED   album ${slug}: ${removal.fileName} has been edited since (${show(stored)}); album left alone`
        );
        return "conflict";
      }
      going.push(removal);
    }
    if (going.length === 0) return "done";

    const goingIds = new Set(going.map((removal) => removal.item.id));
    const after = before.filter((item) => !goingIds.has(item.id)).map((item, index) => ({ ...item, position: index }));

    for (const removal of going) {
      const photo = before.findIndex((item) => item.id === removal.item.id) + 1;
      console.log(
        `  ${APPLY ? "REMOVED" : "WOULD REMOVE"} album ${slug}: photo ${photo}, ${removal.fileName} (${removal.why})`
      );
    }
    const moved = after.filter((item) => before.find((old) => old.id === item.id)?.position !== item.position);
    console.log(`      ${before.length} pictures -> ${after.length}; ${moved.length} renumbered to close the gaps`);

    if (!APPLY) return "changed";

    await tx.orm.public.GalleryItem.where({ albumId: album.id })
      .where((item) => item.id.in([...goingIds]))
      .deleteAndCount();
    for (const item of moved) {
      written(`picture ${item.id} of album ${slug}`, await tx.orm.public.GalleryItem.where({ id: item.id }).updateFirst({ position: item.position }));
    }
    const { items: _items, ...columns } = album;
    const touched = written(`album ${slug}`, await tx.orm.public.GalleryAlbum.where({ id: album.id }).updateFirst({ updatedAt: new Date() }));
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "GalleryAlbum",
      entityId: album.id,
      entityLabel: album.title,
      before: snapshot({ ...columns, items: before }),
      after: snapshot({ ...touched, items: after }),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. The fourth workshop's subtitle
// ─────────────────────────────────────────────────────────────────────────────

const FOURTH_WORKSHOP = "the-4th-toolkit-workshop";
const SUBTITLE_BEFORE = "Upcoming event";
const SUBTITLE_AFTER = null;

async function fixSubtitle(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const row = await tx.orm.public.CoeEvent.where({ slug: FOURTH_WORKSHOP, deletedAt: null }).first();
    if (!row) {
      console.log(`  MISSING   event ${FOURTH_WORKSHOP}`);
      return "missing";
    }
    if (row.subtitle === SUBTITLE_AFTER) return "done";
    if (row.subtitle !== SUBTITLE_BEFORE) {
      console.log(
        `  SKIPPED   event ${FOURTH_WORKSHOP}: subtitle is ${show(row.subtitle)}, expected ${show(SUBTITLE_BEFORE)} — edited since; left alone`
      );
      return "conflict";
    }
    console.log(
      `  ${APPLY ? "CHANGED" : "WOULD SET"} event ${FOURTH_WORKSHOP}: subtitle\n      ${show(row.subtitle)}\n   -> ${show(SUBTITLE_AFTER)}`
    );
    if (!APPLY) return "changed";
    const after = written(
      `event ${FOURTH_WORKSHOP}`,
      await tx.orm.public.CoeEvent.where({ id: row.id }).updateFirst({ subtitle: SUBTITLE_AFTER })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "CoeEvent",
      entityId: row.id,
      entityLabel: after.title,
      before: snapshot(row),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. The FAQ block on About
// ─────────────────────────────────────────────────────────────────────────────

const SHRISTI = "Shristi O Anusandhan";

const Q_CENTRE = {
  question: "What is the Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform?",
  answer:
    "A Centre of Excellence at the Indian Institute of Technology Kharagpur, set up as an initiative of the Office of the Development Commissioner (Handicrafts), Ministry of Textiles. It documents and studies India's craft traditions — how things are made, the tools artisans use and the science behind them — and brings artisans and researchers together in its workshops."
};
const Q_RESEARCH = {
  question: "What does the Centre research?",
  answer:
    "Its work falls into three research areas: Craft Process and Traditional Knowledge Documentation; Toolkit Research, Assessment and Augmentation; and Science and Technology Behind Craft. Each has its own page under Research, with the projects and publications that belong to it."
};
const Q_WORKSHOPS = {
  question: `What is ${SHRISTI}?`,
  answer: `${SHRISTI} is the Centre's series of craft toolkit workshops, where artisans demonstrate their tools, materials and techniques and the Centre documents them. The first, on the wood carving traditions of India, ran from 25 March to 2 April 2026; the second, on cane, bamboo and hand block printing, from 17 to 27 June 2026; and the third, on mud-based craft traditions, from 14 to 23 September 2026. All three were held at IIT Kharagpur.`
};
const Q_WHERE = {
  question: "Where is the Centre?",
  answer: "In the ABIF Building on the campus of IIT Kharagpur, Kharagpur, West Bengal 721302, India. The Contact page has a map."
};
const Q_CONTACT_BEFORE = {
  question: "How can I get in touch?",
  answer:
    "Write to craftkgp.ai.coe@gmail.com, or use the form on the Contact page. The Centre is also on Instagram, Facebook and YouTube; the links are under Contact in the site's menu."
};
const Q_CONTACT_AFTER = {
  question: "How can I get in touch?",
  answer:
    "Write to craftkgp.ai.coe@gmail.com, or use the form on the Contact page. The Centre is also on Instagram, Facebook and YouTube."
};
const Q_REPORTS = {
  question: "Where can I read the Centre's reports?",
  answer: "Under Research, on the Publications page, which lists the workshop reports, booklets and the Centre's other publications."
};

const FAQ_BEFORE = {
  label: "Questions and answers (added hidden 2026-11-23: read, then show)",
  isVisible: false,
  data: faqSectionSchema.parse({
    heading: "Questions and answers",
    items: [Q_CENTRE, Q_RESEARCH, Q_WORKSHOPS, Q_WHERE, Q_CONTACT_BEFORE, Q_REPORTS]
  })
};
const FAQ_AFTER = {
  label: "Questions and answers",
  isVisible: true,
  data: faqSectionSchema.parse({
    heading: "Questions and answers",
    items: [Q_CENTRE, Q_RESEARCH, Q_WHERE, Q_CONTACT_AFTER, Q_REPORTS]
  })
};

function faqState(section: { label: string | null; isVisible: boolean; data: JsonValue }) {
  return { label: section.label, isVisible: section.isVisible, data: section.data };
}

async function showFaq(): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const page = await tx.orm.public.Page.where({ slug: "about", deletedAt: null })
      .select("title")
      .include("sections", (sections) => sections.where({ type: "FAQ" }))
      .first();
    const sections = page?.sections ?? [];
    const [section] = sections;
    if (!page || sections.length !== 1 || section === undefined) {
      console.log(`  MISSING   page about: expected one FAQ block, found ${sections.length}`);
      return "missing";
    }
    const current = faqState(section);
    if (isDeepStrictEqual(current, FAQ_AFTER)) return "done";
    if (!isDeepStrictEqual(current, FAQ_BEFORE)) {
      console.log("  SKIPPED   page about: the FAQ block has been edited since; left alone");
      return "conflict";
    }
    console.log(`  ${APPLY ? "CHANGED" : "WOULD SET"} page about, FAQ block ${section.id}:`);
    console.log(`      shown: false -> true`);
    console.log(`      label: ${show(FAQ_BEFORE.label)} -> ${show(FAQ_AFTER.label)}`);
    console.log(`      drops: ${show(Q_WORKSHOPS.question)}`);
    console.log(`      ${show(Q_CONTACT_BEFORE.question)}\n      ${show(Q_CONTACT_BEFORE.answer)}\n   -> ${show(Q_CONTACT_AFTER.answer)}`);
    console.log(`      ${FAQ_BEFORE.data.items.length} questions -> ${FAQ_AFTER.data.items.length}`);
    if (!APPLY) return "changed";
    const after = written(
      `the FAQ block ${section.id}`,
      await tx.orm.public.PageSection.where({ id: section.id }).updateFirst({
        label: FAQ_AFTER.label,
        isVisible: FAQ_AFTER.isVisible,
        data: FAQ_AFTER.data as JsonValue
      })
    );
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "PageSection",
      entityId: section.id,
      entityLabel: `${page.title} — ${FAQ_AFTER.label}`,
      before: snapshot(section),
      after: snapshot(after),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  console.log(APPLY ? "Applying:" : "Preview (nothing is written; pass --apply to write):");
  const tally: Record<string, number> = {};
  const count = (outcome: Outcome) => {
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  };
  for (const [slug, removals] of REMOVALS) count(await removeFromAlbum(slug, removals));
  count(await fixSubtitle());
  count(await showFaq());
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
