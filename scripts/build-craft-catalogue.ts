/**
 * Generates `lib/crafts/craft-catalogue.ts`: every craft of the Field Repository's live catalogue, each with
 * the category the Field Repository files it under, the family that category is on this site, and the
 * KalaVigyan page that carries its science, if one does.
 *
 *   npx tsx scripts/build-craft-catalogue.ts
 *
 * THE INPUT is `scripts/craft-catalogue-fr-2026-12-25.json`, committed beside this script: every ACTIVE
 * craft in the Field Repository's production database with its sub-category and category, read in a
 * read-only transaction at the time it records. That is the Ministry's "Final list of Craft Category"
 * (Annexure I, 455 rows, `serial` being the row), the four crafts the portals' craft mapping of 21 October
 * 2026 adopted into it, and the crafts the Field Repository has added since (serial null). The snapshot
 * holds names, slugs and categories only. To refresh it, read the same columns again into a new dated
 * file, point SNAPSHOT at it and review the difference in the output.
 *
 * ONE RECORDED FOLD. The Field Repository holds "Udayagiri Wooden Cutlery" twice: the list's row 165 and
 * a second record, `Udayagiri-Wooden-Cutlery-2`, created at the 1st Toolkit Workshop. FOLDS keeps the
 * list's craft and records the second slug as another name for it; the run stops if the two are not the
 * same name in the same category, or if any other name appears twice outside the list's catch-all
 * "Others" rows.
 *
 * A craft's family is its category's plate in lib/media/craft-sheets.ts. The portals number their nine
 * categories in the order the "Craft thumbnail" document numbers its plates, and CATEGORIES pairs them by
 * that number; the run stops if a plate or a category does not pair.
 *
 * `kalaVigyan` is the craft's page on KalaVigyan when lib/kalavigyan-pages.ts (scripts/fetch-kalavigyan.ts)
 * lists that page as having its science written and the page's slug is the craft's own. Catch-all pages
 * are left out, as lib/kalavigyan.ts leaves them out of its matching.
 *
 * The output is in lib/ because the site reads it (a Craft page's KalaVigyan link); the scripts that use
 * it import it from there, and nothing in the site imports from scripts/.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { CRAFT_SHEETS } from "../lib/media/craft-sheets";
import { KALAVIGYAN_SCIENCE_PAGES } from "../lib/kalavigyan-pages";

const SNAPSHOT = "craft-catalogue-fr-2026-12-25.json";
const OUTPUT = path.join(process.cwd(), "lib", "crafts", "craft-catalogue.ts");

const CATEGORIES = [
  { number: 1, name: "Textiles based Craft Category", family: "textile" },
  { number: 2, name: "Metal Craft Category", family: "metal" },
  { number: 3, name: "Stone Craft Category", family: "stone" },
  { number: 4, name: "Wood Craft Category", family: "wood" },
  { number: 5, name: "Leather Craft Category", family: "leather" },
  { number: 6, name: "Natural Fibre & Grass work", family: "natural-fibre" },
  { number: 7, name: "Mud based Craft Category", family: "mud" },
  { number: 8, name: "Paper Craft Category", family: "paper" },
  { number: 9, name: "Miscellaneous", family: "miscellaneous" }
] as const;

const FOLDS: readonly { slug: string; into: string; why: string }[] = [
  {
    slug: "Udayagiri-Wooden-Cutlery-2",
    into: "Udayagiri-Wooden-Cutlery",
    why: "the same craft recorded a second time at the 1st Toolkit Workshop; the list's row 165 is the craft"
  }
];

interface SnapshotCraft {
  slug: string;
  name: string;
  category: string | null;
  subCategory: string | null;
  serial: number | null;
}

interface Snapshot {
  source: string;
  readAt: string;
  crafts: SnapshotCraft[];
}

interface Entry {
  slug: string;
  name: string;
  family: string;
  subCategory: string;
  serial: number | null;
  kalaVigyan: string | null;
}

function checkPlates(): void {
  const plates = CRAFT_SHEETS.filter((sheet) => sheet.subcategoryId === null);
  if (plates.length !== CATEGORIES.length) {
    throw new Error(`lib/media/craft-sheets.ts has ${plates.length} category plates, not ${CATEGORIES.length}.`);
  }
  for (const category of CATEGORIES) {
    const plate = plates.find((sheet) => sheet.categoryId === category.number);
    if (!plate || plate.slug !== category.family) {
      throw new Error(`Category ${category.number} (${category.name}) does not pair with the plate ${plate?.slug ?? "(none)"}.`);
    }
  }
}

function readSnapshot(): Snapshot {
  const snapshot = JSON.parse(readFileSync(path.join(process.cwd(), "scripts", SNAPSHOT), "utf8")) as Snapshot;
  if (!Array.isArray(snapshot.crafts) || snapshot.crafts.length === 0) throw new Error(`${SNAPSHOT} holds no crafts.`);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(snapshot.readAt)) throw new Error(`${SNAPSHOT} records no read time.`);
  return snapshot;
}

function scienceSlug(craft: SnapshotCraft): string | null {
  const page = KALAVIGYAN_SCIENCE_PAGES.find((candidate) => !candidate.catchAll && candidate.slug === craft.slug);
  return page ? page.slug : null;
}

function entries(snapshot: Snapshot): Entry[] {
  const folded = new Set(FOLDS.map((fold) => fold.slug));
  for (const fold of FOLDS) {
    const from = snapshot.crafts.find((craft) => craft.slug === fold.slug);
    const into = snapshot.crafts.find((craft) => craft.slug === fold.into);
    if (!from || !into) throw new Error(`The fold ${fold.slug} → ${fold.into} names a craft the snapshot does not hold.`);
    if (from.name !== into.name || from.category !== into.category) {
      throw new Error(`The fold ${fold.slug} → ${fold.into} joins "${from.name}" (${from.category}) to "${into.name}" (${into.category}).`);
    }
  }
  const all = snapshot.crafts
    .filter((craft) => !folded.has(craft.slug))
    .map((craft) => {
      const category = CATEGORIES.find((entry) => entry.name === craft.category);
      if (!category || !craft.subCategory) throw new Error(`${craft.slug}: filed under ${craft.category ?? "(no category)"}, which is not one of the nine.`);
      return {
        slug: craft.slug,
        name: craft.name,
        family: category.family,
        subCategory: craft.subCategory,
        serial: craft.serial,
        kalaVigyan: scienceSlug(craft)
      };
    });
  const slugs = new Set<string>();
  const names = new Map<string, Entry>();
  for (const entry of all) {
    const key = entry.slug.toLowerCase();
    if (slugs.has(key)) throw new Error(`The slug ${entry.slug} is there twice.`);
    slugs.add(key);
    const name = entry.name.toLowerCase();
    const before = names.get(name);
    if (before && !(entry.name === "Others" && entry.serial !== null && before.serial !== null)) {
      throw new Error(`"${entry.name}" is there twice (${before.slug}, ${entry.slug}) and no fold records why.`);
    }
    names.set(name, entry);
  }
  return all.sort((a, b) => (a.serial ?? 10_000) - (b.serial ?? 10_000) || a.slug.localeCompare(b.slug));
}

function render(snapshot: Snapshot, all: readonly Entry[]): string {
  const counts = CATEGORIES.map((category) => `${category.family} ${all.filter((entry) => entry.family === category.family).length}`);
  const listed = all.filter((entry) => entry.serial !== null).length;
  const science = all.filter((entry) => entry.kalaVigyan !== null).length;
  const lines = all.map(
    (entry) =>
      `  { slug: ${JSON.stringify(entry.slug)}, name: ${JSON.stringify(entry.name)}, family: ${JSON.stringify(entry.family)}, subCategory: ${JSON.stringify(entry.subCategory)}, serial: ${entry.serial ?? "null"}, kalaVigyan: ${entry.kalaVigyan === null ? "null" : JSON.stringify(entry.kalaVigyan)} }`
  );
  return `/**
 * THE FIELD REPOSITORY'S CRAFT CATALOGUE, WITH EACH CRAFT'S FAMILY — GENERATED. DO NOT EDIT BY HAND.
 *
 * Written by scripts/build-craft-catalogue.ts from scripts/${SNAPSHOT}, the Field Repository's ACTIVE
 * crafts read at ${snapshot.readAt}. ${all.length} crafts: ${listed} rows of the Ministry's "Final list of Craft
 * Category" (Annexure I), \`serial\` being the row, and ${all.length - listed} the portals added, whose \`serial\` is null.
 * By family: ${counts.join(", ")}.
 *
 * \`family\` is the craft's category in the Field Repository as its plate in lib/media/craft-sheets.ts names
 * it; CATEGORIES gives each category's name there. \`slug\` is the portals' slug, the craft's identity in
 * both. FOLDED gives the slugs of records that are another copy of a catalogue craft, and which craft.
 * \`kalaVigyan\` is the slug of the craft's KalaVigyan page where that page has its science written (${science}).
 */

export const CATALOGUE_AS_OF = ${JSON.stringify(snapshot.readAt.slice(0, 10))};

export const CATEGORIES = [
${CATEGORIES.map((category) => `  { number: ${category.number}, family: ${JSON.stringify(category.family)}, name: ${JSON.stringify(category.name)} }`).join(",\n")}
] as const;

export type CatalogueFamily = (typeof CATEGORIES)[number]["family"];

export interface CatalogueCraft {
  slug: string;
  name: string;
  family: CatalogueFamily;
  subCategory: string;
  serial: number | null;
  kalaVigyan: string | null;
}

export const FOLDED: Readonly<Record<string, string>> = {
${FOLDS.map((fold) => `  ${JSON.stringify(fold.slug)}: ${JSON.stringify(fold.into)}`).join(",\n")}
};

export const CATALOGUE: readonly CatalogueCraft[] = [
${lines.join(",\n")}
];
`;
}

function main(): void {
  checkPlates();
  const snapshot = readSnapshot();
  const all = entries(snapshot);
  writeFileSync(OUTPUT, render(snapshot, all));
  console.log(`wrote ${path.relative(process.cwd(), OUTPUT)}: ${all.length} crafts, ${all.filter((entry) => entry.kalaVigyan).length} with a KalaVigyan page`);
}

main();
