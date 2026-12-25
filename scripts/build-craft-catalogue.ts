/**
 * Generates `scripts/craft-catalogue.ts`: the 459 crafts of the Design Repository's and Field
 * Repository's craft catalogue, each with the category the portals file it under and the family that
 * category is on this site.
 *
 *   npx tsx scripts/build-craft-catalogue.ts --master <craft_master_list.json> --applied <report.md>
 *
 * THE TWO INPUTS, and why both. Since 20 October 2026 both portals take every craft from one list, the
 * Ministry's "Final list of Craft Category" (Annexure I): 455 rows in nine categories, stored as
 * `backend/app/data/craft_master_list.json`, byte-identical in the two portals. The portals' craft
 * mapping, applied on 21 October 2026, then adopted four crafts recorded before the list into its
 * sub-categories, which made 459 ACTIVE crafts in each portal. Those four are read from the mapping's
 * applied report ("IIT_Database_2026-10-21_Craft-Mapping-Applied_Report.md"), from its table of the
 * crafts the designer portal added, which gives each one's name, slug, category and sub-category.
 *
 * A craft's family is its category's plate in lib/media/craft-sheets.ts. The portals number their nine
 * categories in the order the "Craft thumbnail" document numbers its plates, and CATEGORIES below pairs
 * them by that number; the run stops if a plate or a category does not pair.
 *
 * Neither input is in this repository; the output is, and is committed. Run it again only when the
 * portals' catalogue changes, and review the difference.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { CRAFT_SHEETS } from "../lib/media/craft-sheets";

const OUTPUT = path.join(process.cwd(), "scripts", "craft-catalogue.ts");

const CATEGORIES = [
  { number: 1, slug: "Textiles-Based-Craft-Category", name: "Textiles based Craft Category", family: "textile" },
  { number: 2, slug: "Metal-Craft-Category", name: "Metal Craft Category", family: "metal" },
  { number: 3, slug: "Stone-Craft-Category", name: "Stone Craft Category", family: "stone" },
  { number: 4, slug: "Wood-Craft-Category", name: "Wood Craft Category", family: "wood" },
  { number: 5, slug: "Leather-Craft-Category", name: "Leather Craft Category", family: "leather" },
  { number: 6, slug: "Natural-Fibre-Grass-Work", name: "Natural Fibre & Grass work", family: "natural-fibre" },
  { number: 7, slug: "Mud-Based-Craft-Category", name: "Mud based Craft Category", family: "mud" },
  { number: 8, slug: "Paper-Craft-Category", name: "Paper Craft Category", family: "paper" },
  { number: 9, slug: "Miscellaneous", name: "Miscellaneous", family: "miscellaneous" }
] as const;

interface MasterRow {
  category: string;
  categorySlug: string;
  subCategory: string;
  subCategorySlug: string;
  sourceSerial: number;
  craftName: string;
  craftSlug: string;
}

interface Entry {
  slug: string;
  name: string;
  family: string;
  subCategory: string;
  serial: number | null;
}

function argument(flag: string): string {
  const index = process.argv.indexOf(flag);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (!value) throw new Error(`Give ${flag} <file>.`);
  return value;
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

function categoryOf(slug: string, name: string): (typeof CATEGORIES)[number] {
  const category = CATEGORIES.find((entry) => entry.slug === slug && entry.name === name);
  if (!category) throw new Error(`The category ${name} (${slug}) is not one of the nine.`);
  return category;
}

function readMaster(file: string): { entries: Entry[]; subCategories: Map<string, { name: string; category: string }> } {
  const rows = JSON.parse(readFileSync(file, "utf8")) as MasterRow[];
  if (!Array.isArray(rows) || rows.length !== 455) throw new Error(`${file} holds ${Array.isArray(rows) ? rows.length : "no"} rows, not 455.`);
  const subCategories = new Map<string, { name: string; category: string }>();
  const entries = rows.map((row, index) => {
    if (row.sourceSerial !== index + 1) throw new Error(`Row ${index + 1} of ${file} has the serial ${row.sourceSerial}.`);
    const category = categoryOf(row.categorySlug, row.category);
    subCategories.set(row.subCategorySlug, { name: row.subCategory, category: category.slug });
    return { slug: row.craftSlug, name: row.craftName, family: category.family, subCategory: row.subCategory, serial: row.sourceSerial };
  });
  return { entries, subCategories };
}

function readAdopted(file: string, subCategories: Map<string, { name: string; category: string }>): Entry[] {
  const text = readFileSync(file, "utf8");
  const start = text.indexOf("\n## Designer portal");
  const end = text.indexOf("\n## ", start + 1);
  if (start < 0 || end < 0) throw new Error(`${file} has no "Designer portal" section.`);
  const entries: Entry[] = [];
  for (const line of text.slice(start, end).split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells.length !== 9 || !/^`[a-z0-9]+`$/.test(cells[1] ?? "")) continue;
    const [name, slug, filed] = [cells[2] ?? "", cells[3] ?? "", cells[4] ?? ""];
    const [categoryName, subCategorySlug] = filed.split(" › ");
    const subCategory = subCategories.get(subCategorySlug ?? "");
    if (!subCategory) throw new Error(`${name}: the sub-category ${subCategorySlug ?? "(none)"} is not on the list.`);
    const category = CATEGORIES.find((entry) => entry.slug === subCategory.category);
    if (!category || category.name !== categoryName) throw new Error(`${name}: filed under ${filed}, which the list does not hold.`);
    entries.push({ slug, name, family: category.family, subCategory: subCategory.name, serial: null });
  }
  if (entries.length !== 4) throw new Error(`${file} names ${entries.length} adopted crafts, not 4.`);
  return entries;
}

function checkUnique(entries: readonly Entry[]): void {
  const slugs = new Set<string>();
  for (const entry of entries) {
    const key = entry.slug.toLowerCase();
    if (slugs.has(key)) throw new Error(`The slug ${entry.slug} is there twice.`);
    slugs.add(key);
  }
}

function render(entries: readonly Entry[]): string {
  const counts = CATEGORIES.map((category) => `${category.family} ${entries.filter((entry) => entry.family === category.family).length}`);
  const lines = entries.map(
    (entry) =>
      `  { slug: ${JSON.stringify(entry.slug)}, name: ${JSON.stringify(entry.name)}, family: ${JSON.stringify(entry.family)}, subCategory: ${JSON.stringify(entry.subCategory)}, serial: ${entry.serial ?? "null"} }`
  );
  return `/**
 * THE CRAFT CATALOGUE OF THE DESIGN REPOSITORY AND FIELD REPOSITORY, WITH EACH CRAFT'S FAMILY — GENERATED.
 * DO NOT EDIT BY HAND.
 *
 * Written by scripts/build-craft-catalogue.ts from the portals' catalogue as their craft mapping left it on
 * 21 October 2026: the 455 rows of the Ministry's "Final list of Craft Category" (Annexure I), \`serial\`
 * being the row, and the four crafts the mapping adopted into its sub-categories, whose \`serial\` is null.
 * ${entries.length} crafts, ACTIVE in both portals: ${counts.join(", ")}.
 *
 * \`family\` is the craft's category as its plate in lib/media/craft-sheets.ts names it; CATEGORIES gives each
 * category's name in the portals. \`slug\` is the portals' slug, which is the craft's identity in both.
 */

export const CATALOGUE_AS_OF = "2026-10-21";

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
}

export const CATALOGUE: readonly CatalogueCraft[] = [
${lines.join(",\n")}
];
`;
}

function main(): void {
  checkPlates();
  const { entries, subCategories } = readMaster(argument("--master"));
  const all = [...entries, ...readAdopted(argument("--applied"), subCategories)];
  checkUnique(all);
  writeFileSync(OUTPUT, render(all));
  console.log(`wrote ${path.relative(process.cwd(), OUTPUT)}: ${all.length} crafts`);
}

main();
