/**
 * Gives every craft its family: one of the nine category plates in lib/media/craft-sheets.ts, by which
 * the Craft Explorer groups its crafts.
 *
 *   npx tsx scripts/content-2026-12-26-craft-families.ts            # preview: every craft, its family and why
 *   npx tsx scripts/content-2026-12-26-craft-families.ts --apply    # write
 *
 * WHERE A FAMILY COMES FROM. Only from the Centre's own craft taxonomy, never from a craft's materials,
 * techniques or the words in its name. lib/crafts/craft-catalogue.ts holds the Field Repository's live
 * craft catalogue, every ACTIVE craft with the category the Field Repository files it under, generated
 * from a dated read of it (scripts/build-craft-catalogue.ts). A craft here takes the family of the
 * catalogue craft it is:
 *   1. the one with the same name or the same slug, compared as letters and digits with case, accents
 *      and punctuation set aside ("&" read as "and"), as the portals' own matcher compares them; a slug
 *      the catalogue records as another copy of one of its crafts (FOLDED) is that craft's slug;
 *   2. failing that, the one an entry in ALIASES names: a spelling of that craft somebody reviewed.
 * A craft that matches nothing, or matches catalogue crafts in more than one family, is left unset and
 * counted. Every line the preview prints names the catalogue craft and where the catalogue has it from.
 *
 * WHAT IT WRITES. `family`, on a craft whose family is empty, with one audit entry each, in the same
 * transaction. A craft already in the family the catalogue gives is done. A craft whose family was set
 * to anything else since, in the studio or by hand, is reported and left alone. A second run reports
 * every craft done or unset.
 *
 * Run it after scripts/content-2026-12-26-crafts.ts, which adds the crafts the Centre has documented, and
 * before the translations (docs/OPERATIONS.md §12); it needs the `family` column, so it also comes after
 * the release's migrations.
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { CRAFT_SHEETS } from "../lib/media/craft-sheets";
import { CATALOGUE, CATALOGUE_AS_OF, CATEGORIES, FOLDED, type CatalogueCraft } from "../lib/crafts/craft-catalogue";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-craft-families.ts (operator script)";

type Outcome = "changed" | "done" | "conflict" | "unset" | "kept";

/**
 * Spellings of a catalogue craft that are not its name or slug, each reviewed against the portals'
 * records. `craft` is the catalogue slug. Empty: every craft in production today matches by name or slug.
 */
const ALIASES: readonly { text: string; craft: string; why: string }[] = [];

function fold(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const FAMILIES = new Set<string>(CRAFT_SHEETS.filter((sheet) => sheet.subcategoryId === null).map((sheet) => sheet.slug));

function checkCatalogue(): void {
  const plates = CRAFT_SHEETS.filter((sheet) => sheet.subcategoryId === null);
  for (const category of CATEGORIES) {
    const plate = plates.find((sheet) => sheet.categoryId === category.number);
    if (!plate || plate.slug !== category.family) {
      throw new Error(`The catalogue's category ${category.number} (${category.name}) has no plate ${category.family} in lib/media/craft-sheets.ts.`);
    }
  }
  if (plates.length !== CATEGORIES.length) throw new Error(`lib/media/craft-sheets.ts has ${plates.length} category plates, not ${CATEGORIES.length}.`);
  for (const alias of ALIASES) {
    if (!CATALOGUE.some((entry) => entry.slug === alias.craft)) throw new Error(`The alias "${alias.text}" names ${alias.craft}, which the catalogue does not hold.`);
  }
  for (const [slug, into] of Object.entries(FOLDED)) {
    if (!CATALOGUE.some((entry) => entry.slug === into)) throw new Error(`The catalogue folds ${slug} into ${into}, which it does not hold.`);
  }
}

function indexBy(key: (entry: CatalogueCraft) => string): Map<string, CatalogueCraft[]> {
  const index = new Map<string, CatalogueCraft[]>();
  for (const entry of CATALOGUE) index.set(key(entry), [...(index.get(key(entry)) ?? []), entry]);
  return index;
}

const BY_NAME = indexBy((entry) => fold(entry.name));
const BY_SLUG = indexBy((entry) => fold(entry.slug));
for (const [slug, into] of Object.entries(FOLDED)) {
  BY_SLUG.set(fold(slug), CATALOGUE.filter((entry) => entry.slug === into));
}

interface Match {
  family: string;
  entry: CatalogueCraft;
  how: string;
}

/** The catalogue craft a craft is, or why there is none. Pure, so it reads the same in a preview and a write. */
function matchCraft(craft: { slug: string; name: string }): Match | { reason: string } {
  const byName = BY_NAME.get(fold(craft.name)) ?? [];
  const bySlug = BY_SLUG.get(fold(craft.slug)) ?? [];
  let found = [...new Set([...byName, ...bySlug])];
  let how = byName.length > 0 && bySlug.length > 0 ? "by name and slug" : byName.length > 0 ? "by name" : "by slug";
  if (found.length === 0) {
    const alias = ALIASES.find((entry) => fold(entry.text) === fold(craft.name));
    const entry = alias && CATALOGUE.find((item) => item.slug === alias.craft);
    if (!alias || !entry) return { reason: "no craft of that name or slug in the catalogue" };
    found = [entry];
    how = `by the reviewed alias "${alias.text}" (${alias.why})`;
  }
  const families = [...new Set(found.map((entry) => entry.family))];
  if (families.length > 1) {
    return { reason: `its name or slug is ${found.length} catalogue crafts in ${families.length} families (${families.join(", ")})` };
  }
  const entry = found[0];
  if (!entry || !families[0]) return { reason: "no craft of that name or slug in the catalogue" };
  return { family: families[0], entry, how: found.length > 1 ? `${how}, one of ${found.length} catalogue crafts of that name` : how };
}

function source(match: Match): string {
  const category = CATEGORIES.find((entry) => entry.family === match.family);
  const filed = `${category?.name ?? match.family} › ${match.entry.subCategory}`;
  const from =
    match.entry.serial === null
      ? "a craft the portals added, not a row of the Ministry's craft list"
      : `row ${match.entry.serial} of the Ministry's craft list`;
  return `${match.how}, "${match.entry.name}" (${match.entry.slug}), ${filed}, ${from}`;
}

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

/** A row as the studio's audit writer stores it: empty columns left out. */
function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

async function setFamily(id: string): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const craft = await tx.orm.public.Craft.where({ id }).first();
    if (!craft) throw new Error(`The craft ${id} disappeared during the run.`);
    const where = `${craft.slug}${craft.deletedAt ? " (in the recycle bin)" : ""}`;
    const match = matchCraft(craft);
    if ("reason" in match) {
      if (craft.family !== null) {
        console.log(`  KEPT      ${where}: family ${craft.family}, set in the studio; not in the catalogue (${match.reason})`);
        return "kept";
      }
      console.log(`  UNSET     ${where} "${craft.name}": ${match.reason}; left without a family`);
      return "unset";
    }
    if (craft.family === match.family) {
      console.log(`  DONE      ${where}: family ${match.family}, ${source(match)}`);
      return "done";
    }
    if (craft.family !== null) {
      const known = FAMILIES.has(craft.family) ? "" : ", which is not one of the nine families";
      console.log(`  SKIPPED   ${where}: family is ${show(craft.family)}${known}, set since; the catalogue gives ${match.family}, ${source(match)}; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "SET      " : "WOULD SET"} ${where}: family ${match.family}, ${source(match)}`);
    if (!APPLY) return "changed";
    const updated = await tx.orm.public.Craft.where({ id, family: null }).updateFirst({ family: match.family });
    if (!updated) throw new Error(`The craft ${craft.slug} was given a family while this run wrote it.`);
    await tx.orm.public.AuditLog.create({
      action: "UPDATE",
      entityType: "Craft",
      entityId: craft.id,
      entityLabel: craft.name,
      before: snapshot(craft),
      after: snapshot(updated),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

async function main(): Promise<void> {
  checkCatalogue();
  console.log(`${APPLY ? "APPLYING" : "PREVIEW (nothing is written; run with --apply to write)"}`);
  console.log(`catalogue: the Field Repository's ${CATALOGUE.length} crafts, read on ${CATALOGUE_AS_OF}\n`);

  const crafts = await db.orm.public.Craft.orderBy((row) => row.slug.asc()).select("id").all();
  const tally: Partial<Record<Outcome, number>> = {};
  for (const craft of crafts) {
    const outcome = await setFamily(craft.id);
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  }

  console.log(`\ncrafts: ${crafts.length}, left without a family: ${tally.unset ?? 0}`);
  console.log(`records: ${JSON.stringify(tally)}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => close());
