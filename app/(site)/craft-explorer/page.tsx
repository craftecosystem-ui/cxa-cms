/**
 * /craft-explorer — the archive interface.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A SERVER COMPONENT. It reads Prisma directly and hands plain data to three client components: the
 * filter row, the period scrubber and the two panes. Nothing on this page fetches its own API over
 * HTTP, and the whole listing is in the HTML — which is what makes a filtered view crawlable, and what
 * lets a reader with no JavaScript still read the archive (they simply cannot change the filters).
 *
 * ORDINALS ARE DERIVED FROM ARRAY ORDER, HERE. The order below is total and stable (region, then name,
 * then slug — and `slug` is unique, so no two requests can disagree), which is what makes "3 · Bagru"
 * mean the same thing in the list and on the map. An unstable sort would renumber the archive between
 * two renders and look like data changing.
 *
 * EVERY CAP AND EVERY OMISSION IS COUNTED AND PRINTED (contract §1.6):
 *
 *   • the list stops at LIST_LIMIT, and the total that matched is named beside it;
 *   • the filter option lists stop at MAX_FACET_OPTIONS, and are built from a scan that itself stops
 *     at FACET_SCAN — both stated when they bite;
 *   • crafts with no coordinates are not on the map, and the count is printed by the panes;
 *   • crafts with no origin year drop out whenever the timeline is narrowed, and the scrubber says how
 *     many and why.
 *
 * In an archive these are not pedantry: "we have nothing from Rajasthan" and "we have not recorded
 * where these are" are very different claims to make on the Centre's behalf.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * THE FACETS ARE BUILT FROM THE PUBLISHED CORPUS, NOT FROM THE FILTERED ROWS. A facet list built from
 * what is on screen can only ever offer what is already selected.
 *
 * MATERIALS AND TECHNIQUES ARE SLUGGED FOR THE URL AND MAPPED BACK TO THEIR STORED SPELLINGS HERE.
 * They are free text on `Craft`, so "Indigo" and "indigo" are two values meaning one material; slugging
 * merges them for the reader and the map back to every raw spelling is what makes the merged chip
 * actually match both rows.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE ENTRANCE IS ON THE FRAME, AND NOWHERE NEAR THE RESULTS.
 *
 * The control column — the filter row, the period scrubber and the summary under them — rises into
 * place on the house `Reveal`, so the archive arrives the way /research, /credits and every other index
 * arrives. A page that is entirely still on a site where everything else moves does not read as
 * restraint; it reads as a page that stopped halfway through loading.
 *
 * THE TWO PANES BELOW ARE LEFT COMPLETELY STILL, AND THAT IS A DECISION, NOT AN OVERSIGHT. Four
 * separate reasons, any one of which would be enough:
 *
 *   • They are the RESULTS, and the results answer a scrubber the reader DRAGS. Anything that fades
 *     when they change is a workspace flickering under the hand that is using it.
 *   • Both panes are `lg:sticky` (components/site/CraftMap.tsx). `Reveal` writes an inline `transform`
 *     on its own element, and putting a transform over two sticky descendants is not a thing to
 *     introduce for half a second of ornament.
 *   • Stacked on a phone the pair runs to many viewports, so nothing short of `amount="some"` could
 *     ever meet its threshold — and the failure mode of getting that wrong is the entire archive left
 *     at `opacity: 0`, which is exactly the "this page failed to load" the motion exists to avoid.
 *   • The map is built ONCE AND KEPT so a filter change does not throw away the reader's zoom and pan.
 *     It has no business being inside anything that animates.
 *
 * The control column has none of those properties: it is short, it has no sticky descendant, and it
 * sits at a fixed position in this tree with no key — so a filter change re-renders its contents
 * without remounting the wrapper, and `once` means the entrance plays on arrival and never again.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * IN EVERY OTHER LANGUAGE, craft names and summaries and region names are read from their translations
 * in one query; a record with none is printed in English and marked `lang="en"`. Schools, materials,
 * techniques and origin notes have no translations, and are marked the same way. Search matches the
 * English text. An English render makes no translation query.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  and,
  or,
  type Condition,
  type ModelAccessor,
  type ModelCallbackTools
} from "@prisma/orm-postgres/orm-client";
import { Compass, SearchX } from "lucide-react";

import { Reveal } from "@/components/motion";
import { CRAFT_PARAMS, CraftFilters, type CraftFilterFacets } from "@/components/site/CraftFilters";
import {
  CraftExplorerPanes,
  type CraftRowData
} from "@/components/site/CraftMap";
import { CraftTimeline, type CraftTimelineBucket } from "@/components/site/CraftTimeline";
import type { FilterOption } from "@/components/site/FilterBar";
import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { PageHero } from "@/components/site/PageHero";
import { ResultSummary } from "@/components/site/ResultSummary";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { loadTranslations, recordSources, translateRecord } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { kalaVigyanScienceHref } from "@/lib/kalavigyan";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { contains, textList } from "@/lib/sql";
import { clamp, slugify } from "@/lib/utils";
import { prerenderSafe } from "@/lib/prerender";
import type { Contract } from "@/prisma/contract.d";

const EXPLORER_PATH = "/craft-explorer";

/**
 * How many crafts the list renders.
 *
 * Both panes are one viewport tall from `lg` up, so this is a scroll of about two minutes rather than
 * a page that never ends — and it is the number ResultSummary prints, so nothing about it is silent.
 */
const LIST_LIMIT = 120;

/** How many crafts are read to build the material and technique lists. */
const FACET_SCAN = 1000;

/** How many chips a free-text facet offers before it says how many it is not offering. */
const MAX_FACET_OPTIONS = 24;

/** Bars in the timeline's distribution strip. 24 puts a century in a bar over a 2,400-year corpus. */
const BUCKET_COUNT = 24;

type SearchParams = Record<string, string | string[] | undefined>;

interface CraftExplorerPageProps {
  /** A Promise in Next 15: `searchParams` is awaited, never read synchronously. */
  searchParams: Promise<SearchParams>;
}

type CraftClause = (
  craft: ModelAccessor<Contract, "Craft", "public">,
  tools: ModelCallbackTools<Contract, "Craft", "public">
) => Condition<Contract>;

export async function generateMetadata(): Promise<Metadata> {
  /**
   * The canonical is the unfiltered path, deliberately.
   *
   * `pageMetadata` builds it from `path`, and passing the bare route means `?region=rajasthan` is
   * indexed as this page rather than as a second page competing with it — the exact failure lib/seo.ts
   * exists to prevent.
   */
  const t = getMessages().craftExplorer;
  return pageMetadata({
    title: t.meta.title,
    description: t.meta.description,
    path: EXPLORER_PATH
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Reading the query string
// ─────────────────────────────────────────────────────────────────────────────

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return (value ?? "").trim();
}

function allValues(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return raw.map((entry) => entry.trim()).filter((entry) => entry.length > 0);
}

function intValue(value: string | string[] | undefined): number | null {
  const raw = firstValue(value);
  if (raw.length === 0) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Facets over a free-text array column
// ─────────────────────────────────────────────────────────────────────────────

interface ValueFacet {
  options: FilterOption[];
  /** Slug → every stored spelling that slugs to it. This is what the overlap (`&&`) filter is built from. */
  spellings: Map<string, string[]>;
  /** How many distinct values exist in total, so a capped option list can say what it left out. */
  distinct: number;
}

/** A `String[]` column as Prisma 8 types it (the list and each member nullable), as the list it holds. */
function textValues(values: readonly (string | null)[] | null): string[] {
  return (values ?? []).filter((value): value is string => value !== null);
}

function tallyValues(rows: ReadonlyArray<readonly string[]>): ValueFacet {
  const tallies = new Map<string, { label: string; count: number; spellings: Set<string> }>();

  for (const values of rows) {
    // A single craft listing "Cotton" twice must not count twice — the tally answers "how many crafts
    // use this", which is what a facet count means to a reader.
    const seen = new Set<string>();
    for (const raw of values) {
      const value = raw.trim();
      if (value.length === 0) continue;
      const slug = slugify(value);
      if (slug.length === 0 || seen.has(slug)) continue;
      seen.add(slug);

      const existing = tallies.get(slug);
      if (existing) {
        existing.count += 1;
        existing.spellings.add(value);
        continue;
      }
      tallies.set(slug, { label: value, count: 1, spellings: new Set([value]) });
    }
  }

  const spellings = new Map<string, string[]>();
  for (const [slug, entry] of tallies) spellings.set(slug, [...entry.spellings]);

  // Ordered by how many crafts carry the value, then alphabetically, so the cap keeps the values a
  // reader is most likely to be looking for and the order is total.
  const ranked = [...tallies.entries()].sort((a, b) => {
    if (a[1].count !== b[1].count) return b[1].count - a[1].count;
    return a[1].label.localeCompare(b[1].label, "en-GB");
  });

  const options: FilterOption[] = ranked
    .slice(0, MAX_FACET_OPTIONS)
    .map(([slug, entry]) => ({ value: slug, label: entry.label }))
    // Presented alphabetically: a reader scans a chip row for a word, not for a ranking.
    .sort((a, b) => a.label.localeCompare(b.label, "en-GB"));

  return { options, spellings, distinct: tallies.size };
}

/** Every stored spelling for the slugs the reader chose. Unrecognised slugs contribute nothing. */
/** The same options, each marked as written in `lang` — or untouched when the page is English. */
function marked(options: readonly FilterOption[], lang: string | undefined): FilterOption[] {
  return lang ? options.map((option) => ({ ...option, lang })) : [...options];
}

function spellingsFor(facet: ValueFacet, slugs: readonly string[]): string[] {
  const out: string[] = [];
  for (const slug of slugs) {
    for (const spelling of facet.spellings.get(slug) ?? []) out.push(spelling);
  }
  return out;
}

function buildBuckets(
  years: readonly number[],
  min: number,
  max: number
): CraftTimelineBucket[] {
  if (years.length === 0 || max <= min) return [];

  const span = max - min + 1;
  const width = Math.max(1, Math.ceil(span / BUCKET_COUNT));
  const buckets: CraftTimelineBucket[] = [];

  for (let start = min; start <= max; start += width) {
    buckets.push({ start, end: Math.min(max, start + width - 1), count: 0 });
  }

  for (const year of years) {
    const index = clamp(Math.floor((year - min) / width), 0, buckets.length - 1);
    const bucket = buckets[index];
    // The index is bounded by the clamp above, but `noUncheckedIndexedAccess` cannot see that and a
    // silent `undefined` here would drop a craft out of the distribution.
    if (bucket) bucket.count += 1;
  }

  return buckets;
}

// ─────────────────────────────────────────────────────────────────────────────
// The page
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Refreshed every five minutes rather than frozen at build time. Required by the `prerenderSafe` guards
 * below — see lib/prerender.ts — and right on its own terms: the archive grows without a deploy.
 */
export const revalidate = 300;

export default async function CraftExplorerPage({ searchParams }: CraftExplorerPageProps) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const { common, contact, craftExplorer: t, shared } = getMessages();
  /** `lang` for text that has no translation, on a page that is not English. */
  const english = locale === DEFAULT_LOCALE ? undefined : "en";
  const explorerHref = localizeHref(EXPLORER_PATH, locale);

  const features = await getSettingCached("features");
  /**
   * The feature flag gates the ROUTE, not merely the navigation entry.
   *
   * `FEATURE_FLAGS` in lib/settings/schema.ts says a flag that gates a surface gates its pages too. A
   * page left reachable after the section was switched off is a page whose links have all been removed
   * — which is a worse experience than an honest 404.
   */
  if (!features.craftExplorer) notFound();

  const live = liveStatusWhere();
  const published = db.orm.public.Craft.where(live);

  const [totalPublished, datedCount, extremes, scan, regionRows, schoolRows] = await prerenderSafe(
    "craft-explorer facets",
    () =>
      Promise.all([
          published.aggregate((crafts) => ({ n: crafts.count() })).then(({ n }) => n),
          published
            .where((craft) => craft.originYear.isNotNull())
            .aggregate((crafts) => ({ n: crafts.count() }))
            .then(({ n }) => n),
          // Exact bounds, rather than the bounds of the capped scan below: the scrubber's ends must be the
          // real ends of the archive or a craft becomes unreachable by year.
          published.aggregate((crafts) => ({
            min: crafts.min("originYear"),
            max: crafts.max("originYear")
          })),
          published
            // Narrow on purpose: this is a scan of the whole corpus and it must not pull bodies or media.
            .select("materials", "techniques", "originYear")
            .orderBy((craft) => craft.slug.asc())
            .limit(FACET_SCAN)
            .all(),
          // Taxonomy tables, filtered to the entries that actually hold something published — a region with
          // nothing in it is an option that can only ever produce an empty list.
          db.orm.public.CraftRegion.where((region) => region.crafts.some(live))
            .select("slug", "name")
            .orderBy((region) => region.name.asc())
            .all(),
          db.orm.public.CraftSchool.where((school) => school.crafts.some(live))
            .select("slug", "name")
            .orderBy((school) => school.name.asc())
            .all()
      ]),
    // `extremes` is an aggregate, and its EMPTY shape is `{ min: null, max: null }` rather than `null` —
    // the same answer an aggregate gives for a table with no rows, which is exactly the state a fallback
    // should imitate.
    [0, 0, { min: null, max: null }, [], [], []]
  );

  const materialFacet = tallyValues(scan.map((row) => textValues(row.materials)));
  const techniqueFacet = tallyValues(scan.map((row) => textValues(row.techniques)));

  const query = firstValue(params[CRAFT_PARAMS.search]);
  const regionSlug = firstValue(params[CRAFT_PARAMS.region]);
  const schoolSlug = firstValue(params[CRAFT_PARAMS.school]);
  const materialSlugs = allValues(params[CRAFT_PARAMS.material]);
  const techniqueSlugs = allValues(params[CRAFT_PARAMS.technique]);

  const corpusMin = extremes.min ?? 0;
  const corpusMax = extremes.max ?? 0;
  const requestedFrom = intValue(params[CRAFT_PARAMS.from]);
  const requestedTo = intValue(params[CRAFT_PARAMS.to]);
  const boundedFrom = requestedFrom === null ? corpusMin : clamp(requestedFrom, corpusMin, corpusMax);
  const boundedTo = requestedTo === null ? corpusMax : clamp(requestedTo, corpusMin, corpusMax);
  // A hand-edited or stale link can invert the pair; the smaller end is the start, always.
  const windowFrom = Math.min(boundedFrom, boundedTo);
  const windowTo = Math.max(boundedFrom, boundedTo);
  const narrowedByYear = datedCount > 0 && (windowFrom > corpusMin || windowTo < corpusMax);

  // Everything except the year window, so the counts below can say what the window itself excluded.
  const clauses: CraftClause[] = [];
  if (regionSlug) clauses.push((craft) => craft.region.some((region) => region.slug.eq(regionSlug)));
  if (schoolSlug) clauses.push((craft) => craft.school.some((school) => school.slug.eq(schoolSlug)));

  const materialSpellings = spellingsFor(materialFacet, materialSlugs);
  if (materialSpellings.length > 0) {
    clauses.push((craft, { fns }) => fns.raw`${craft.materials} && ${textList(materialSpellings)}`.returns("pg/bool@1"));
  }
  const techniqueSpellings = spellingsFor(techniqueFacet, techniqueSlugs);
  if (techniqueSpellings.length > 0) {
    clauses.push((craft, { fns }) => fns.raw`${craft.techniques} && ${textList(techniqueSpellings)}`.returns("pg/bool@1"));
  }

  if (query.length > 0) {
    // `ilike` on every leg: a reader typing "bagru" must find "Bagru". The local-language name is
    // included, so somebody who knows the craft by its own name finds it.
    const pattern = contains(query);
    clauses.push((craft) =>
      or(
        craft.name.ilike(pattern),
        craft.localName.ilike(pattern),
        craft.summary.ilike(pattern),
        craft.originNote.ilike(pattern),
        craft.region.some((region) => region.name.ilike(pattern)),
        craft.school.some((school) => school.name.ilike(pattern))
      )
    );
  }

  const baseWhere = clauses.reduce((crafts, clause) => crafts.where(clause), published);

  const where = narrowedByYear
    ? baseWhere.where((craft) => and(craft.originYear.gte(windowFrom), craft.originYear.lte(windowTo)))
    : baseWhere;

  const [matched, rows, datedBeforeWindow, undatedDropped] = await prerenderSafe(
    "craft-explorer results",
    () =>
      Promise.all([
          where.aggregate((crafts) => ({ n: crafts.count() })).then(({ n }) => n),
          where
            // Total and stable: region, then name, then the unique slug. The ordinals depend on it.
            .orderBy([
              (craft) => craft.region.name.asc(),
              (craft) => craft.name.asc(),
              (craft) => craft.slug.asc()
            ])
            .limit(LIST_LIMIT)
            .select(
              "id",
              "slug",
              "name",
              "localName",
              "localNameLang",
              "summary",
              "originYear",
              "originNote",
              "materials",
              "latitude",
              "longitude",
              // `coverId` beside the row itself, because the framing resolver looks the base photograph
              // up by id in the same map it looks an alternate up in — see `pictureFromMap`.
              "coverId",
              "coverScreens"
            )
            .include("region", (region) => region.select("name"))
            .include("school", (school) => school.select("name"))
            .include("cover", (cover) => cover.with(MEDIA_IMAGE))
            .all(),
          // How many DATED crafts the other filters matched, so the difference from `matched` is exactly what
          // the year window excluded. Only worth asking when a window is in force.
          narrowedByYear
            ? baseWhere
                .where((craft) => craft.originYear.isNotNull())
                .aggregate((crafts) => ({ n: crafts.count() }))
                .then(({ n }) => n)
            : Promise.resolve(0),
          // Asked ALWAYS, and against `baseWhere` rather than the corpus: the scrubber's sentence is about the
          // crafts these filters matched, not about the archive as a whole, and a number that silently
          // switched between those two meanings would be worse than no number.
          baseWhere
            .where({ originYear: null })
            .aggregate((crafts) => ({ n: crafts.count() }))
            .then(({ n }) => n)
      ]),
    [0, [], 0, 0]
  );

  /**
   * The framings, and the alternate photographs they name.
   *
   * The column is `Json?`, so the shape is a claim rather than a proof: the studio route validates it
   * with `screenFramingField()` on the way in, and `resolvePicture` reads every bucket defensively —
   * an out-of-range rectangle degrades to "no crop" instead of drawing a broken frame.
   *
   * ONE query for the whole list, and NO query at all when nobody has framed anything, which is the
   * common case and the reason this is not guarded by a condition (see lib/media/framing.ts).
   */
  const framings = rows.map((row) => (row.coverScreens ?? null) as unknown as ScreenFraming | null);
  const [alternates, book] = await Promise.all([
    framingAssets(...framings),
    loadTranslations(locale, [
      ...recordSources(rows, RECORD_FIELDS.craft),
      ...recordSources(
        [...regionRows, ...rows.flatMap((row) => (row.region ? [row.region] : []))],
        RECORD_FIELDS.craftRegion
      )
    ])
  ]);

  const regionOptions = regionRows.map((row) => {
    const region = translateRecord(book, row, RECORD_FIELDS.craftRegion);
    const option: FilterOption = { value: row.slug, label: region.value.name };
    return region.translated || !english ? option : { ...option, lang: english };
  });

  const facets: CraftFilterFacets = {
    regions: regionOptions,
    schools: marked(
      schoolRows.map((row) => ({ value: row.slug, label: row.name })),
      english
    ),
    materials: marked(materialFacet.options, english),
    techniques: marked(techniqueFacet.options, english)
  };

  const crafts: CraftRowData[] = rows.map((row, index) => {
    const craft = translateRecord(book, row, RECORD_FIELDS.craft);
    const region = row.region ? translateRecord(book, row.region, RECORD_FIELDS.craftRegion) : null;
    return {
      id: row.id,
      slug: row.slug,
      name: craft.value.name,
      localName: row.localName,
      localNameLang: row.localNameLang,
      summary: craft.value.summary,
      regionName: region?.value.name ?? null,
      schoolName: row.school?.name ?? null,
      originYear: row.originYear,
      originNote: row.originNote,
      materials: textValues(row.materials),
      latitude: row.latitude,
      longitude: row.longitude,
      cover: row.cover,
      picture: pictureFromMap(
        row.coverId,
        framings[index],
        withBaseAsset(alternates, row.coverId, row.cover)
      ),
      scienceHref: kalaVigyanScienceHref(row),
      ...(english && !craft.translated ? { lang: english } : {}),
      ...(english && region && !region.translated ? { regionLang: english } : {})
    };
  });

  const truncated = matched > crafts.length;
  const filtering =
    query.length > 0 ||
    regionSlug.length > 0 ||
    schoolSlug.length > 0 ||
    materialSlugs.length > 0 ||
    techniqueSlugs.length > 0 ||
    narrowedByYear;

  const facetNotes: string[] = [];
  if (scan.length >= FACET_SCAN && totalPublished > scan.length) {
    facetNotes.push(
      fill(t.facetNotes.scanned, { scanned: String(scan.length), total: String(totalPublished) })
    );
  }
  if (materialFacet.distinct > materialFacet.options.length) {
    facetNotes.push(
      fill(t.facetNotes.materials, {
        shown: String(materialFacet.options.length),
        distinct: String(materialFacet.distinct)
      })
    );
  }
  if (techniqueFacet.distinct > techniqueFacet.options.length) {
    facetNotes.push(
      fill(t.facetNotes.techniques, {
        shown: String(techniqueFacet.options.length),
        distinct: String(techniqueFacet.distinct)
      })
    );
  }

  return (
    <>
      <PageHero
        eyebrow={t.hero.eyebrow}
        title={t.hero.title}
        description={t.hero.description}
        breadcrumbs={[
          { name: common.home, href: "/" },
          { name: t.hero.breadcrumb, href: EXPLORER_PATH }
        ]}
      />

      <div className="shell pb-24">
        {/* The frame. See the header for why the entrance stops here and the panes below get none. */}
        <Reveal as="div" className="flex flex-col gap-6">
          <CraftFilters
            facets={facets}
            strings={t.filters}
            barStrings={t.filterBar}
            selectStrings={english ? shared.select : undefined}
            locale={locale}
            note={
              facetNotes.length > 0 ? (
                <div className="flex flex-col gap-1.5 text-sm leading-relaxed text-ink-500">
                  {facetNotes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </div>
              ) : undefined
            }
          />

          <CraftTimeline
            min={corpusMin}
            max={corpusMax}
            from={windowFrom}
            to={windowTo}
            datedCount={datedCount}
            undatedCount={undatedDropped}
            excludedByWindow={narrowedByYear ? Math.max(0, datedBeforeWindow - matched) : 0}
            buckets={buildBuckets(
              scan
                .map((row) => row.originYear)
                .filter((year): year is number => typeof year === "number"),
              corpusMin,
              corpusMax
            )}
            fromParam={CRAFT_PARAMS.from}
            toParam={CRAFT_PARAMS.to}
            strings={t.timeline}
            locale={locale}
          />

          {/*
            The summary sits with the filters, because that is where the question "how many did that
            leave?" is asked. It also owns the cap sentence — `truncated` is a fact here, not a guess:
            it is the count against what was rendered.
          */}
          <ResultSummary
            shown={crafts.length}
            total={matched}
            noun={t.summary.noun}
            truncated={truncated}
            cap={LIST_LIMIT}
            omitted={Math.max(0, matched - crafts.length)}
            remedy={t.summary.remedy}
          />
        </Reveal>

        <div className="mt-8">
          <CraftExplorerPanes
            crafts={crafts}
            basePath={explorerHref}
            strings={t.panes}
            mapControls={contact.map.controls}
            locale={locale}
            sourceLang={english}
            {...(english ? { moreTags: shared.tagList.more } : {})}
            empty={
              filtering ? (
                <EmptyState
                  icon={SearchX}
                  headingLevel={2}
                  title={t.noMatch.title}
                  description={t.noMatch.description}
                  action={
                    <LinkButton href={explorerHref} variant="secondary">
                      {t.noMatch.action}
                    </LinkButton>
                  }
                />
              ) : (
                <EmptyState
                  icon={Compass}
                  headingLevel={2}
                  title={t.noCrafts.title}
                  description={t.noCrafts.description}
                />
              )
            }
            note={
              truncated ? (
                // A SECOND sentence, in a second place, and not a duplicate: this one is at the point
                // where the list actually stops, which is where a reader scrolling the pane finds out.
                // The summary above is read before they start.
                <p className="text-sm leading-relaxed text-ink-500">
                  {fill(t.listEnd.truncated, { shown: String(crafts.length), total: String(matched) })}
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-ink-500">{t.listEnd.complete}</p>
              )
            }
          />

          <NewsletterSignup
            variant="inline"
            source="explorer"
            blurb="What the Centre records next, in its newsletter a few times a year."
            className="mt-12 max-w-2xl"
          />
        </div>
      </div>
    </>
  );
}
