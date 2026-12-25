/**
 * Fills the Craft Explorer with the crafts the Centre has documented: 26 crafts for which the Field
 * Repository holds approved artisans, products or recordings and which a Toolkit Workshop covered, each
 * published with what an authoritative source says of it, and the regions they sit in.
 *
 *   npx tsx scripts/content-2026-12-26-crafts.ts            # preview: every region and craft, and where each value is from
 *   npx tsx scripts/content-2026-12-26-crafts.ts --apply    # write, then rebuild the search index
 *
 * WHAT IT WRITES comes from scripts/craft-pages.ts, which scripts/build-craft-pages.ts generates and which
 * records the source of every value: the summary from KalaVigyan's curated lede (with what the Centre's
 * December 2026 report adds) or the site's own copy; the region from the approved artisans' home
 * districts, never an address; the origin from a dated KalaVigyan lede; the materials and techniques
 * from KalaVigyan's process or the Field Repository's approved records; the cover and pictures from the
 * Toolkit Workshop photographs the workshops script imports, found as that script finds them: by the
 * tag it gives each photograph, or by its checksum. A craft has no school, and a field with no
 * source stays empty; the Craft page shows only the fields a craft has.
 *
 *   1. Regions, NATION › STATE › DISTRICT, each pinned at its headquarters from GeoNames. A region
 *      already there as written is done; one that differs is reported and left alone.
 *   2. Crafts. A craft not yet here is created and published with its pictures, if the photographs it
 *      needs are in the media library; otherwise it waits, and is counted so.
 *      A craft already here as written is done; one that differs, edited since or made in the studio
 *      under the same address, is reported and left alone, and so is one in the recycle bin.
 *      Dabu Hand Block Printing is the one craft here already: the workshops script publishes it, and
 *      this gives it its region only. Until the workshops script has published it, it waits.
 *
 * One audit entry per region or craft written, in the same transaction as the write. A second run
 * reports everything done. The family of each craft is scripts/content-2026-12-26-craft-families.ts's,
 * which runs next.
 *
 * Run it after scripts/content-2026-12-25-research-network.ts, so after the workshops script has
 * imported the photographs, and before the craft families and the translations (docs/OPERATIONS.md §12).
 */

import { createScriptDatabase } from "./db";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";
import { isDeepStrictEqual } from "node:util";
import type { DbClient } from "../lib/database";
import { closeDatabase as closeAppDatabase } from "../lib/db";
import { reindexAll } from "../lib/search/index";
import { slugify } from "../lib/utils";
import { CRAFT_PAGES, CRAFT_REGIONS, KALAVIGYAN_READ_AT, type CraftPage, type CraftRegionRow } from "./craft-pages";

const { db, close } = createScriptDatabase();
const APPLY = process.argv.includes("--apply");
const USER_AGENT = "scripts/content-2026-12-26-crafts.ts (operator script)";
const MAX_LIST = 60;
const LEVELS = ["NATION", "STATE", "DISTRICT", "CLUSTER"];
const PICTURE_TAG = "toolkit-workshop-photograph:";

type Outcome = "changed" | "done" | "conflict" | "waits";

const CRAFT_COLUMNS = [
  "id",
  "slug",
  "name",
  "summary",
  "localName",
  "localNameLang",
  "regionId",
  "originYear",
  "originNote",
  "materials",
  "techniques",
  "coverId",
  "status",
  "publishedAt",
  "deletedAt"
] as const;

const PLANNED_REGIONS = new Set<string>();

function show(value: unknown): string {
  return value === null || value === undefined ? "(empty)" : JSON.stringify(value);
}

function snapshot(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value, (_key, entry: unknown) => (entry === null ? undefined : entry))) as JsonValue;
}

function list(values: readonly string[]): string {
  return values.length === 0 ? "(none)" : `${values.length}: ${values.join(", ")}`;
}

function checkData(): void {
  const regionSlugs = new Set<string>();
  for (const region of CRAFT_REGIONS) {
    if (slugify(region.name) !== region.slug) throw new Error(`The region ${region.name} would have the address ${slugify(region.name)}, not ${region.slug}.`);
    if (regionSlugs.has(region.slug)) throw new Error(`The region ${region.slug} is listed twice.`);
    if (region.parent !== null) {
      const parent = CRAFT_REGIONS.find((entry) => entry.slug === region.parent);
      if (!parent || !regionSlugs.has(parent.slug)) throw new Error(`The region ${region.slug} comes before its parent ${region.parent}.`);
      if (LEVELS.indexOf(parent.level) >= LEVELS.indexOf(region.level)) throw new Error(`The ${region.level} ${region.slug} sits under the ${parent.level} ${parent.slug}.`);
    }
    if ((region.latitude === null) !== (region.longitude === null)) throw new Error(`The region ${region.slug} has half a pin.`);
    if (region.latitude !== null && region.longitude !== null) {
      if (region.latitude < 6 || region.latitude > 38 || region.longitude < 68 || region.longitude > 98) {
        throw new Error(`The region ${region.slug} is pinned outside the map's India.`);
      }
    }
    regionSlugs.add(region.slug);
  }
  const slugs = new Set<string>();
  for (const page of CRAFT_PAGES) {
    if (slugs.has(page.slug)) throw new Error(`The craft ${page.slug} is listed twice.`);
    slugs.add(page.slug);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug) || page.slug.length > 96) throw new Error(`${page.slug} is not an address the studio accepts.`);
    if (page.region !== null && !regionSlugs.has(page.region)) throw new Error(`${page.slug} is filed under ${page.region}, which is not listed.`);
    if ((page.summary?.length ?? 0) > 3000) throw new Error(`${page.slug}: the summary is longer than 3000 characters.`);
    if ((page.originNote?.length ?? 0) > 600) throw new Error(`${page.slug}: the origin note is longer than 600 characters.`);
    if ((page.localName === null) !== (page.localNameLang === null)) throw new Error(`${page.slug}: a local name needs its language, and a language its name.`);
    for (const values of [page.materials, page.techniques]) {
      if (values.length > MAX_LIST || values.some((value) => value.length === 0 || value.length > 120)) throw new Error(`${page.slug}: a list the studio would refuse.`);
    }
    if (page.cover !== null && !page.pictures.some((picture) => picture.file === page.cover)) throw new Error(`${page.slug}: its cover is not among its pictures.`);
  }
}

async function regionId(tx: DbClient, slug: string | null): Promise<string | null> {
  if (slug === null) return null;
  const row = await tx.orm.public.CraftRegion.where({ slug }).select("id").first();
  return row?.id ?? null;
}

async function writeRegion(region: CraftRegionRow): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const found = await tx.orm.public.CraftRegion.where({ slug: region.slug }).first();
    const parentId = await regionId(tx, region.parent);
    if (region.parent !== null && parentId === null && !(!APPLY && PLANNED_REGIONS.has(region.parent))) {
      throw new Error(`The region ${region.parent}, the parent of ${region.slug}, is not here.`);
    }
    const label = `${region.level.toLowerCase()} ${region.slug}`;
    if (found) {
      const parent = found.parentId === null ? null : await tx.orm.public.CraftRegion.where({ id: found.parentId }).select("slug").first();
      const now = { name: found.name, level: found.level, parent: parent?.slug ?? null, latitude: found.latitude, longitude: found.longitude };
      const wanted = { name: region.name, level: region.level, parent: region.parent, latitude: region.latitude, longitude: region.longitude };
      if (isDeepStrictEqual(now, wanted)) {
        console.log(`  DONE      ${label} "${region.name}"`);
        return "done";
      }
      console.log(`  SKIPPED   ${label}: here as ${show(now)}, not ${show(wanted)}; left alone`);
      return "conflict";
    }
    const pin = region.latitude === null ? "no pin" : `pinned at ${region.latitude}, ${region.longitude}`;
    console.log(`  ${APPLY ? "CREATED  " : "WOULD CREATE"} ${label} "${region.name}" under ${region.parent ?? "nothing"}, ${pin} (${region.source})`);
    PLANNED_REGIONS.add(region.slug);
    if (!APPLY) return "changed";
    const created = await tx.orm.public.CraftRegion.create({
      slug: region.slug,
      name: region.name,
      level: region.level,
      parentId,
      latitude: region.latitude,
      longitude: region.longitude
    });
    await tx.orm.public.AuditLog.create({
      action: "CREATE",
      entityType: "CraftRegion",
      entityId: created.id,
      entityLabel: region.name,
      after: snapshot(created),
      userAgent: USER_AGENT
    });
    return "changed";
  });
}

function describe(page: CraftPage): void {
  console.log(`      summary    ${page.summary === null ? `(none): ${page.noSummary}` : `${page.summary.length} characters, from ${page.summarySources.join("; ")}`}`);
  for (const edit of page.summaryEdits) console.log(`      edited     ${show(edit.from)} → ${show(edit.to)}: ${edit.reason}`);
  console.log(`      region     ${page.region ?? "(none)"}: ${page.regionSource}`);
  console.log(`      origin     ${page.originNote === null ? "(none)" : `${page.originYear ?? "no year"}, ${show(page.originNote)}, from ${page.originSource}`}`);
  console.log(`      materials  ${page.materials.length > 0 ? `${list(page.materials)}, from ${page.materialsSource}` : page.materialsSource}`);
  console.log(`      techniques ${page.techniques.length > 0 ? `${list(page.techniques)}, from ${page.techniquesSource}` : page.techniquesSource}`);
  console.log(`      pictures   ${page.pictures.length === 0 ? "(none): the text cover" : `${page.pictures.length}, the cover ${page.cover}: ${page.pictures.map((picture) => picture.file).join(", ")}`}`);
  console.log(`      local name ${page.localName === null ? "(none)" : `${page.localName} (${page.localNameLang}), from ${page.localNameSource}`}`);
}

async function updateRegionOnly(page: CraftPage): Promise<Outcome> {
  return db.transaction(async (tx) => {
    const craft = await tx.orm.public.Craft.where({ slug: page.slug }).select(...CRAFT_COLUMNS).first();
    if (!craft || craft.status !== "PUBLISHED") {
      console.log(`  WAITS     craft ${page.slug}: ${craft ? `still ${craft.status}` : "not here"}; scripts/content-2026-12-24-workshops-and-copy.ts publishes it`);
      return "waits";
    }
    if (craft.deletedAt) {
      console.log(`  SKIPPED   craft ${page.slug}: in the recycle bin; left there`);
      return "conflict";
    }
    const wanted = await regionId(tx, page.region);
    if (wanted !== null && craft.regionId === wanted) {
      console.log(`  DONE      craft ${page.slug}: region ${page.region}`);
      return "done";
    }
    if (craft.regionId !== null) {
      const now = await tx.orm.public.CraftRegion.where({ id: craft.regionId }).select("slug").first();
      console.log(`  SKIPPED   craft ${page.slug}: its region is ${now?.slug ?? craft.regionId}, set since; this gives ${page.region}; left alone`);
      return "conflict";
    }
    console.log(`  ${APPLY ? "SET      " : "WOULD SET"} craft ${page.slug}: region ${page.region}, ${page.regionSource}; the rest is the workshops script's`);
    if (!APPLY) return "changed";
    if (wanted === null) throw new Error(`The region ${page.region} is not here.`);
    const updated = await tx.orm.public.Craft.where({ id: craft.id, regionId: null }).updateFirst({ regionId: wanted });
    if (!updated) throw new Error(`The craft ${page.slug} was given a region while this run wrote it.`);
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

async function publishCraft(page: CraftPage): Promise<Outcome> {
  return db.transaction(
    async (tx) => {
      const assets = new Map<string, string>();
      const missing: string[] = [];
      for (const picture of page.pictures) {
        const asset = await tx.orm.public.MediaAsset.where({ deletedAt: null })
          .where((row, { fns }) =>
            or(fns.raw`${`${PICTURE_TAG}${picture.file}`} = ANY(${row.tags})`.returns("pg/bool@1"), row.checksum.eq(picture.sha256))
          )
          .orderBy((row) => row.createdAt.asc())
          .select("id")
          .first();
        if (asset) assets.set(picture.file, asset.id);
        else missing.push(picture.file);
      }
      const wantedRegion = await regionId(tx, page.region);
      const wanted = {
        name: page.name,
        summary: page.summary,
        localName: page.localName,
        localNameLang: page.localNameLang,
        regionId: wantedRegion,
        originYear: page.originYear,
        originNote: page.originNote,
        materials: page.materials,
        techniques: page.techniques,
        coverId: page.cover === null ? null : (assets.get(page.cover) ?? null),
        status: "PUBLISHED"
      };
      const wantedMedia = page.pictures.map((picture, position) => ({ assetId: assets.get(picture.file) ?? null, position, caption: picture.caption }));

      const craft = await tx.orm.public.Craft.where({ slug: page.slug })
        .select(...CRAFT_COLUMNS)
        .include("media", (media) => media.select("assetId", "position", "caption"))
        .first();
      if (craft) {
        if (craft.deletedAt) {
          console.log(`  SKIPPED   craft ${page.slug}: in the recycle bin; left there`);
          return "conflict";
        }
        const now = {
          name: craft.name,
          summary: craft.summary,
          localName: craft.localName,
          localNameLang: craft.localNameLang,
          regionId: craft.regionId,
          originYear: craft.originYear,
          originNote: craft.originNote,
          materials: craft.materials,
          techniques: craft.techniques,
          coverId: craft.coverId,
          status: craft.status
        };
        const nowMedia = [...craft.media].sort((a, b) => a.position - b.position).map((row) => ({ assetId: row.assetId, position: row.position, caption: row.caption }));
        if (missing.length === 0 && isDeepStrictEqual(now, wanted) && isDeepStrictEqual(nowMedia, wantedMedia)) {
          console.log(`  DONE      craft ${page.slug}`);
          return "done";
        }
        const differs: string[] = (Object.keys(wanted) as (keyof typeof wanted)[]).filter((key) => !isDeepStrictEqual(now[key], wanted[key]));
        if (!isDeepStrictEqual(nowMedia, wantedMedia)) differs.push("pictures");
        if (missing.length > 0) differs.push(`photographs (${missing.join(", ")} not in the media library)`);
        console.log(`  SKIPPED   craft ${page.slug}: here already, and its ${differs.join(", ")} differ from what this writes; edited since or made in the studio; left alone`);
        return "conflict";
      }

      if (missing.length > 0) {
        console.log(`  WAITS     craft ${page.slug}: ${missing.length} of its photographs are not in the media library (${missing.join(", ")}); scripts/content-2026-12-24-workshops-and-copy.ts imports them`);
        return "waits";
      }
      if (page.region !== null && wantedRegion === null && !(!APPLY && PLANNED_REGIONS.has(page.region))) {
        throw new Error(`The region ${page.region} of ${page.slug} is not here.`);
      }

      console.log(`  ${APPLY ? "PUBLISHED" : "WOULD PUBLISH"} craft /craft-explorer/${page.slug} "${page.name}", new`);
      describe(page);
      if (!APPLY) return "changed";

      const created = await tx.orm.public.Craft.create({
        name: page.name,
        slug: page.slug,
        localName: page.localName,
        localNameLang: page.localNameLang,
        summary: page.summary,
        body: null,
        regionId: wantedRegion,
        schoolId: null,
        originYear: page.originYear,
        originNote: page.originNote,
        materials: page.materials,
        techniques: page.techniques,
        latitude: null,
        longitude: null,
        coverId: wanted.coverId,
        coverScreens: null,
        modelObjectKey: null,
        isFeatured: false,
        status: "PUBLISHED",
        publishedAt: new Date()
      });
      for (const row of wantedMedia) {
        if (row.assetId === null) throw new Error(`A picture of ${page.slug} lost its asset during the run.`);
        await tx.orm.public.CraftMedia.create({ craftId: created.id, assetId: row.assetId, position: row.position, caption: row.caption });
      }
      await tx.orm.public.AuditLog.create({
        action: "CREATE",
        entityType: "Craft",
        entityId: created.id,
        entityLabel: page.name,
        after: snapshot({ ...created, media: wantedMedia }),
        userAgent: USER_AGENT
      });
      return "changed";
    },
    { timeout: 60_000 }
  );
}

async function main(): Promise<void> {
  checkData();
  console.log(`${APPLY ? "APPLYING" : "PREVIEW (nothing is written; run with --apply to write)"}`);
  console.log(`scripts/craft-pages.ts: ${CRAFT_PAGES.length} crafts and ${CRAFT_REGIONS.length} regions, KalaVigyan read at ${KALAVIGYAN_READ_AT}`);

  const tally: Partial<Record<Outcome, number>> = {};
  const record = (outcome: Outcome) => {
    tally[outcome] = (tally[outcome] ?? 0) + 1;
  };

  console.log("\n1. Regions");
  for (const region of CRAFT_REGIONS) record(await writeRegion(region));

  console.log("\n2. Crafts");
  for (const page of CRAFT_PAGES) record(page.regionOnly ? await updateRegionOnly(page) : await publishCraft(page));

  const published = await db.orm.public.Craft.where({ status: "PUBLISHED", deletedAt: null }).aggregate((rows) => ({ n: rows.count() }));
  console.log(`\npublished crafts: ${published.n}`);
  console.log(`records: ${JSON.stringify(tally)}`);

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
