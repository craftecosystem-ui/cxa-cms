import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  or,
  type Condition,
  type ModelAccessor,
  type ModelCallbackTools
} from "@prisma/orm-postgres/orm-client";
import { ArrowUpRight, BookOpen, Compass, Search, SearchX, X } from "lucide-react";

import { CraftExplorerPanes, type CraftRowData } from "@/components/site/CraftMap";
import { CraftPinMap, type MapCraft } from "@/components/site/ds/CraftPinMap";
import { CraftRow } from "@/components/site/ds/CraftRow";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar, type ToolbarGroup } from "@/components/site/ds/ListToolbar";
import { StageHero } from "@/components/site/ds/NightStage";
import { Pager } from "@/components/site/ds/Pager";
import { liveStatusWhere } from "@/lib/content";
import { CRAFT_FAMILY_SLUGS, craftFamilyName, isCraftFamily, kalaVigyanCategoryHref } from "@/lib/craft-family";
import { db } from "@/lib/db";
import { listSources, loadTranslations, recordSources, translateList, translateRecord } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, intlLocales, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { kalaVigyanScienceHref } from "@/lib/crafts/kala-vigyan";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { prerenderSafe } from "@/lib/prerender";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { contains, textList } from "@/lib/sql";
import { slugify } from "@/lib/utils";
import type { Contract } from "@/prisma/contract.d";

const EXPLORER_PATH = "/craft-explorer";
const PAGE_SIZE = 24;
const MAP_LIMIT = 120;
const ATLAS_LIMIT = 5000;
const EAGER_ROWS = 4;

type SearchParams = Record<string, string | string[] | undefined>;

type CraftClause = (
  craft: ModelAccessor<Contract, "Craft", "public">,
  tools: ModelCallbackTools<Contract, "Craft", "public">
) => Condition<Contract>;

interface Query {
  q: string;
  family: string;
  region: string;
  school: string;
  material: string[];
  technique: string[];
  from: string;
  to: string;
  view: string;
}

interface RegionNode {
  id: string;
  slug: string;
  name: string;
  level: string;
  parentId: string | null;
  latitude: number | null;
  longitude: number | null;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages().craftExplorer;
  return pageMetadata({ title: t.meta.title, description: t.meta.description, path: EXPLORER_PATH });
}

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

function allValues(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return raw.map((entry) => entry.trim()).filter((entry) => entry.length > 0);
}

function yearValue(value: string): number | null {
  if (!/^-?\d{1,4}$/.test(value)) return null;
  return Number.parseInt(value, 10);
}

function pageFrom(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstValue(value), 10);
  return Number.isFinite(parsed) && parsed > 1 ? Math.floor(parsed) : 1;
}

function queryHref(base: string, query: Query, changes: Partial<Query> = {}, page = 1): string {
  const next = { ...query, ...changes };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.family) params.set("family", next.family);
  if (next.region) params.set("region", next.region);
  if (next.school) params.set("school", next.school);
  for (const value of next.material) params.append("material", value);
  for (const value of next.technique) params.append("technique", value);
  if (next.from) params.set("from", next.from);
  if (next.to) params.set("to", next.to);
  if (next.view) params.set("view", next.view);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${base}?${search}` : base;
}

function chainOf(id: string | null, byId: ReadonlyMap<string, RegionNode>): RegionNode[] {
  const chain: RegionNode[] = [];
  const seen = new Set<string>();
  let current = id ? byId.get(id) : undefined;
  while (current && !seen.has(current.id)) {
    chain.push(current);
    seen.add(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return chain;
}

function isState(region: RegionNode): boolean {
  return region.level.toLowerCase() === "state";
}

function isCountry(region: RegionNode): boolean {
  const level = region.level.toLowerCase();
  return level === "nation" || level === "country";
}

function descendantsOf(rootId: string, regions: readonly RegionNode[]): string[] {
  const children = new Map<string, string[]>();
  for (const region of regions) {
    if (!region.parentId) continue;
    const list = children.get(region.parentId);
    if (list) list.push(region.id);
    else children.set(region.parentId, [region.id]);
  }
  const out: string[] = [];
  const queue = [rootId];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    queue.push(...(children.get(id) ?? []));
  }
  return out;
}

function textValues(values: readonly (string | null)[] | null): string[] {
  return (values ?? []).filter((value): value is string => value !== null && value.trim().length > 0);
}

function initialOf(name: string, locale: string): string {
  return (Array.from(name.trim())[0] ?? "").toLocaleUpperCase(locale);
}

export const revalidate = 300;

export default async function CraftExplorerPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.craftExplorer;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const english = locale === DEFAULT_LOCALE ? undefined : ("en" as const);
  const explorerHref = localizeHref(EXPLORER_PATH, locale);

  const [features, contact] = await Promise.all([getSettingCached("features"), getSettingCached("contact")]);
  if (!features.craftExplorer) notFound();

  const familyParam = firstValue(params.family);
  const query: Query = {
    q: firstValue(params.q).slice(0, 120),
    family: isCraftFamily(familyParam) ? familyParam : "",
    region: firstValue(params.region),
    school: firstValue(params.school),
    material: allValues(params.material),
    technique: allValues(params.technique),
    from: firstValue(params.from),
    to: firstValue(params.to),
    view: firstValue(params.view) === "map" ? "map" : ""
  };
  const page = pageFrom(params.page);

  const live = liveStatusWhere();
  const published = db.orm.public.Craft.where(live);

  const [total, atlas, regions, school] = await prerenderSafe(
    "craft-explorer atlas",
    () =>
      Promise.all([
        published.aggregate((crafts) => ({ n: crafts.count() })).then(({ n }) => n),
        published
          .select("id", "slug", "name", "family", "regionId", "latitude", "longitude", "materials", "techniques")
          .orderBy([(craft) => craft.name.asc(), (craft) => craft.slug.asc()])
          .limit(ATLAS_LIMIT)
          .all(),
        db.orm.public.CraftRegion.select("id", "slug", "name", "level", "parentId", "latitude", "longitude").all(),
        query.school
          ? db.orm.public.CraftSchool.where({ slug: query.school }).select("slug", "name").first()
          : Promise.resolve(null)
      ]),
    [0, [], [], null]
  );

  const byId = new Map(regions.map((region) => [region.id, region]));
  const chains = new Map(atlas.map((craft) => [craft.id, chainOf(craft.regionId, byId)]));
  const stateOfCraft = (id: string) => chains.get(id)?.find(isState) ?? null;

  const chosenRegion = query.region ? (regions.find((region) => region.slug === query.region) ?? null) : null;
  const regionIds = chosenRegion ? descendantsOf(chosenRegion.id, regions) : null;

  const spellings = (column: "materials" | "techniques", slugs: readonly string[]) => {
    const wanted = new Set(slugs);
    const out = new Set<string>();
    for (const craft of atlas) {
      for (const value of textValues(craft[column])) {
        if (wanted.has(slugify(value))) out.add(value);
      }
    }
    return [...out];
  };
  const labelOf = (column: "materials" | "techniques", slug: string) => {
    for (const craft of atlas) {
      for (const value of textValues(craft[column])) {
        if (slugify(value) === slug) return value;
      }
    }
    return null;
  };

  const fromYear = yearValue(query.from);
  const toYear = yearValue(query.to);

  const clauses: CraftClause[] = [];
  if (query.family) {
    const family = query.family;
    clauses.push((craft) => craft.family.eq(family));
  }
  if (regionIds) clauses.push((craft) => craft.regionId.in(regionIds));
  if (school) clauses.push((craft) => craft.school.some((row) => row.slug.eq(school.slug)));
  const materialSpellings = spellings("materials", query.material.map(slugify));
  if (materialSpellings.length > 0) {
    clauses.push((craft, { fns }) => fns.raw`${craft.materials} && ${textList(materialSpellings)}`.returns("pg/bool@1"));
  }
  const techniqueSpellings = spellings("techniques", query.technique.map(slugify));
  if (techniqueSpellings.length > 0) {
    clauses.push((craft, { fns }) => fns.raw`${craft.techniques} && ${textList(techniqueSpellings)}`.returns("pg/bool@1"));
  }
  if (fromYear !== null) clauses.push((craft) => craft.originYear.gte(fromYear));
  if (toYear !== null) clauses.push((craft) => craft.originYear.lte(toYear));
  if (query.q) {
    const needle = query.q.toLocaleLowerCase("en");
    const pattern = contains(query.q);
    const alsoIds = atlas
      .filter(
        (craft) =>
          [...textValues(craft.materials), ...textValues(craft.techniques)].some((value) =>
            value.toLocaleLowerCase("en").includes(needle)
          ) || (chains.get(craft.id) ?? []).some((region) => region.name.toLocaleLowerCase("en").includes(needle))
      )
      .map((craft) => craft.id);
    clauses.push((craft) =>
      or(
        craft.name.ilike(pattern),
        craft.localName.ilike(pattern),
        craft.summary.ilike(pattern),
        craft.originNote.ilike(pattern),
        craft.school.some((row) => row.name.ilike(pattern)),
        ...(alsoIds.length > 0 ? [craft.id.in(alsoIds)] : [])
      )
    );
  }

  const where = clauses.reduce((crafts, clause) => crafts.where(clause), published);
  const filtering = clauses.length > 0;
  const mapView = query.view === "map";

  const [matched, rows, mapRows] = await prerenderSafe(
    "craft-explorer results",
    () =>
      Promise.all([
        filtering ? where.aggregate((crafts) => ({ n: crafts.count() })).then(({ n }) => n) : Promise.resolve(total),
        mapView
          ? Promise.resolve([])
          : where
              .orderBy([(craft) => craft.name.asc(), (craft) => craft.slug.asc()])
              .limit(PAGE_SIZE)
              .offset((page - 1) * PAGE_SIZE)
              .select("id", "slug", "name", "family", "regionId", "coverId", "coverScreens")
              .include("cover", (cover) => cover.with(MEDIA_IMAGE))
              .all(),
        mapView
          ? where
              .orderBy([(craft) => craft.name.asc(), (craft) => craft.slug.asc()])
              .limit(MAP_LIMIT)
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
                "coverId",
                "coverScreens"
              )
              .include("region", (region) => region.select("name"))
              .include("school", (row) => row.select("name"))
              .include("cover", (cover) => cover.with(MEDIA_IMAGE))
              .all()
          : Promise.resolve([])
      ]),
    [0, [], []]
  );

  const rowFramings = rows.map((row) => (row.coverScreens ?? null) as unknown as ScreenFraming | null);
  const mapFramings = mapRows.map((row) => (row.coverScreens ?? null) as unknown as ScreenFraming | null);
  const filterLabels = [
    ...query.material.map((value) => labelOf("materials", slugify(value))),
    ...query.technique.map((value) => labelOf("techniques", slugify(value)))
  ].filter((label): label is string => label !== null);
  const [alternates, book] = await Promise.all([
    framingAssets(...rowFramings, ...mapFramings).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...pictureSources([...rows, ...mapRows].map((row) => row.cover)),
      ...mapRows.flatMap((row) => (row.originNote?.trim() ? [{ kind: "TEXT" as const, value: row.originNote }] : [])),
      ...listSources([...mapRows.map((row) => textValues(row.materials)), filterLabels]),
      ...recordSources(atlas, ["name"] as const),
      ...recordSources(regions, RECORD_FIELDS.craftRegion),
      ...recordSources(rows, ["name"] as const),
      ...recordSources(mapRows, RECORD_FIELDS.craft),
      ...recordSources(
        mapRows.flatMap((row) => (row.region ? [row.region] : [])),
        RECORD_FIELDS.craftRegion
      )
    ])
  ]);

  const regionName = (region: RegionNode) => {
    const named = translateRecord(book, region, RECORD_FIELDS.craftRegion);
    return { name: named.value.name, lang: english && !named.translated ? english : undefined };
  };
  const placeOf = (craftId: string, regionId: string | null) => {
    const chain = chains.get(craftId) ?? chainOf(regionId, byId);
    const region = chain.find(isState) ?? chain.find((entry) => !isCountry(entry)) ?? null;
    return region ? regionName(region) : null;
  };

  const stateIds = new Set<string>();
  for (const craft of atlas) {
    const state = stateOfCraft(craft.id);
    if (state) stateIds.add(state.id);
  }
  const collator = new Intl.Collator(intlLocales(locale));
  const stateOptions = [...stateIds]
    .map((id) => byId.get(id))
    .filter((region): region is RegionNode => region !== undefined)
    .map((region) => {
      const named = regionName(region);
      return { value: region.slug, label: named.name, ...(named.lang ? { lang: named.lang } : {}) };
    })
    .sort((a, b) => collator.compare(a.label, b.label));
  const familyCounts = new Map<string, number>();
  for (const craft of atlas) {
    if (craft.family && isCraftFamily(craft.family)) familyCounts.set(craft.family, (familyCounts.get(craft.family) ?? 0) + 1);
  }
  const familyLang = lang("craftExplorer.family.textile.short");
  const familyLabel = (slug: string | null) => {
    const named = craftFamilyName(t.family, slug);
    return named ? { name: named.short, lang: familyLang } : null;
  };
  const familyOptions = CRAFT_FAMILY_SLUGS.flatMap((slug) => {
    const n = familyCounts.get(slug) ?? 0;
    const named = familyLabel(slug);
    return n > 0 && named ? [{ value: slug, label: named.name, count: n, ...(familyLang ? { lang: familyLang } : {}) }] : [];
  }).sort((a, b) => b.count - a.count || collator.compare(a.label, b.label));
  const regionIsState = chosenRegion ? isState(chosenRegion) && stateIds.has(chosenRegion.id) : false;

  const pins: MapCraft[] = atlas.flatMap((craft) => {
    const chain = chains.get(craft.id) ?? [];
    const located =
      craft.latitude !== null && craft.longitude !== null
        ? { latitude: craft.latitude, longitude: craft.longitude }
        : (() => {
            const region = chain.find(
              (entry) => !isCountry(entry) && entry.latitude !== null && entry.longitude !== null
            );
            return region && region.latitude !== null && region.longitude !== null
              ? { latitude: region.latitude, longitude: region.longitude }
              : null;
          })();
    if (!located) return [];
    const named = translateRecord(book, craft, ["name"] as const);
    const place = placeOf(craft.id, craft.regionId);
    return [
      {
        key: craft.id,
        name: named.value.name,
        place: place?.name ?? null,
        href: localizeHref(`${EXPLORER_PATH}/${craft.slug}`, locale),
        ...located,
        ...(english && !named.translated ? { lang: english } : {}),
        ...(place?.lang ? { placeLang: place.lang } : {})
      }
    ];
  });

  const centre =
    typeof contact.mapLatitude === "number" && typeof contact.mapLongitude === "number"
      ? { latitude: contact.mapLatitude, longitude: contact.mapLongitude }
      : null;

  const mapCrafts: CraftRowData[] = mapRows.map((row, index) => {
    const craft = translateRecord(book, row, RECORD_FIELDS.craft);
    const region = row.region ? translateRecord(book, row.region, RECORD_FIELDS.craftRegion) : null;
    const note = row.originNote?.trim() ? book.text(row.originNote) : null;
    const materials = translateList(book, textValues(row.materials));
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
      originNote: note ?? row.originNote,
      materials: materials.value,
      latitude: row.latitude,
      longitude: row.longitude,
      cover: pictureIn(book, row.cover),
      picture: pictureFromMap(row.coverId, mapFramings[index], withBaseAsset(alternates, row.coverId, pictureIn(book, row.cover))),
      scienceHref: kalaVigyanScienceHref(row.slug),
      ...(english && !craft.translated ? { lang: english } : {}),
      ...(english && region && !region.translated ? { regionLang: english } : {}),
      ...(english && row.originNote?.trim() && note === null ? { originNoteLang: english } : {}),
      ...(english && !materials.translated ? { materialsLang: english } : {})
    };
  });

  const pages = Math.max(1, Math.ceil(matched / PAGE_SIZE));
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(matched, page * PAGE_SIZE);
  const showing =
    matched <= PAGE_SIZE || mapView
      ? plural(locale, t.showingAll, matched)
      : fill(t.showingRange, { first: count(first), last: count(last), count: count(matched) });

  const carried: [string, string][] = [];
  if (query.family) carried.push(["family", query.family]);
  if (query.region) carried.push(["region", query.region]);
  if (query.school) carried.push(["school", query.school]);
  for (const value of query.material) carried.push(["material", value]);
  for (const value of query.technique) carried.push(["technique", value]);
  if (query.from) carried.push(["from", query.from]);
  if (query.to) carried.push(["to", query.to]);
  if (query.view) carried.push(["view", query.view]);

  const toolbarParams: Record<string, string> = {};
  for (const [key, value] of carried) if (!(key in toolbarParams)) toolbarParams[key] = value;
  if (query.q) toolbarParams.q = query.q;

  const groups: ToolbarGroup[] = [];
  if (familyOptions.length > 1 || (familyOptions.length === 1 && familyOptions[0]?.count !== total)) {
    groups.push({
      kind: "chips",
      name: "family",
      label: t.toolbar.family,
      labelLang: lang("craftExplorer.toolbar.family"),
      allLabel: t.toolbar.familyAll,
      allLang: lang("craftExplorer.toolbar.familyAll"),
      allCount: total,
      value: query.family || null,
      options: familyOptions
    });
  }
  if (stateOptions.length > 1) {
    groups.push({
      kind: "select",
      name: "region",
      label: t.toolbar.state,
      labelLang: lang("craftExplorer.toolbar.state"),
      allLabel: t.toolbar.stateAll,
      allLang: lang("craftExplorer.toolbar.stateAll"),
      width: 240,
      value: regionIsState ? query.region : null,
      options: stateOptions
    });
  }

  const record = (translated: boolean) => voiceOf(locale, !translated);
  const actives: { key: string; label: string; href: string; lang?: "en" }[] = [];
  if (chosenRegion && !regionIsState) {
    const named = regionName(chosenRegion);
    actives.push({ key: "region", label: named.name, href: queryHref(explorerHref, query, { region: "" }), lang: named.lang });
  }
  if (school) {
    actives.push({ key: "school", label: school.name, href: queryHref(explorerHref, query, { school: "" }), lang: english });
  }
  for (const value of query.material) {
    const label = labelOf("materials", slugify(value));
    if (label) {
      const shown = book.text(label);
      actives.push({
        key: `material-${value}`,
        label: shown ?? label,
        href: queryHref(explorerHref, query, { material: query.material.filter((entry) => entry !== value) }),
        lang: shown === null ? english : undefined
      });
    }
  }
  for (const value of query.technique) {
    const label = labelOf("techniques", slugify(value));
    if (label) {
      const shown = book.text(label);
      actives.push({
        key: `technique-${value}`,
        label: shown ?? label,
        href: queryHref(explorerHref, query, { technique: query.technique.filter((entry) => entry !== value) }),
        lang: shown === null ? english : undefined
      });
    }
  }
  if (fromYear !== null || toYear !== null) {
    const year = (value: number) => (value < 0 ? fill(t.timeline.bce, { year: String(Math.abs(value)) }) : String(value));
    actives.push({
      key: "period",
      label: fill(t.toolbar.period, {
        from: fromYear !== null ? year(fromYear) : "…",
        to: toYear !== null ? year(toYear) : "…"
      }),
      href: queryHref(explorerHref, query, { from: "", to: "" }),
      lang: lang("craftExplorer.toolbar.period")
    });
  }

  const pinStrings = {
    alt: pins.length > 0 ? plural(locale, t.atlas.alt, pins.length) : t.atlas.altPlain,
    craft: t.atlas.craft,
    centre: t.atlas.centre,
    centreName: t.atlas.centreName,
    group: t.atlas.group,
    pinGroup: t.atlas.pinGroup,
    lang: lang("craftExplorer.atlas.craft")
  };

  // A family with no craft on this site yet is read on KalaVigyan, so its filter leads there rather
  // than to "no crafts match". Only when the family itself is empty here: a family with crafts that
  // another filter narrows to nothing keeps the ordinary message below.
  const elsewhere = query.family && !familyCounts.has(query.family) ? kalaVigyanCategoryHref(query.family) : null;
  const elsewhereName = elsewhere ? craftFamilyName(t.family, query.family) : null;
  const clearHref = queryHref(explorerHref, { ...query, q: "", family: "", region: "", school: "", material: [], technique: [], from: "", to: "" });
  const empty =
    matched === 0 ? (
      elsewhere && elsewhereName ? (
        <EmptyNote
          icon={BookOpen}
          title={fill(messages.craft.science.title, { name: elsewhereName.title })}
          titleLang={lang("craft.science.title")}
          text={<span lang={lang("craft.science.text")}>{messages.craft.science.text}</span>}
          action={
            <div className="ds-btn-row is-center">
              <a className="ds-btn is-pri" href={elsewhere} rel="noopener">
                {messages.craft.science.name}
                <ArrowUpRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
              </a>
              <Link className="ds-btn is-gho" href={clearHref} lang={lang("craftExplorer.noMatch.action")}>
                {t.noMatch.action}
              </Link>
            </div>
          }
        />
      ) : filtering ? (
        <EmptyNote
          icon={SearchX}
          title={t.noMatch.title}
          titleLang={lang("craftExplorer.noMatch.title")}
          text={<span lang={lang("craftExplorer.noMatch.description")}>{t.noMatch.description}</span>}
          action={
            <Link className="ds-btn is-gho" href={clearHref} lang={lang("craftExplorer.noMatch.action")}>
              {t.noMatch.action}
            </Link>
          }
        />
      ) : (
        <EmptyNote
          icon={Compass}
          title={t.archiveEmpty.title}
          titleLang={lang("craftExplorer.archiveEmpty.title")}
          text={<span lang={lang("craftExplorer.archiveEmpty.text")}>{t.archiveEmpty.text}</span>}
        />
      )
    ) : null;

  return (
    <>
      <StageHero
        className="ds-ce-hero"
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: t.hero.breadcrumb, href: EXPLORER_PATH }
        ]}
        eyebrow={<span lang={lang("craftExplorer.hero.eyebrow")}>{t.hero.eyebrow}</span>}
        title={<span lang={lang("craftExplorer.hero.title")}>{t.hero.title}</span>}
        titleId="explorer-title"
        deck={<span lang={lang("craftExplorer.hero.deck")}>{t.hero.deck}</span>}
        mandala="page"
        facts={
          total > 0
            ? [
                { label: t.facts.crafts, value: count(total) },
                ...(stateIds.size > 0 ? [{ label: t.facts.states, value: count(stateIds.size) }] : []),
                ...(familyCounts.size > 0 ? [{ label: t.facts.families, value: count(familyCounts.size) }] : [])
              ]
            : []
        }
        media={<CraftPinMap crafts={pins} centre={centre} strings={pinStrings} idPrefix="craft-pin" />}
      />

      <section className="ds-band ds-ce-band" aria-labelledby="explorer-list-title">
        <div className="ds-wrap">
          <h2 id="explorer-list-title" className="ds-sr" lang={lang("craftExplorer.panes.listHeading")}>
            {t.panes.listHeading}
          </h2>
          <div className="ds-stack ds-g20">
            <form className="ds-search-box" role="search" action={explorerHref} method="get">
              <Search aria-hidden="true" className="ds-ic" />
              <label className="ds-sr" htmlFor="explorer-q" lang={lang("craftExplorer.search.label")}>
                {t.search.label}
              </label>
              <input
                id="explorer-q"
                type="search"
                name="q"
                defaultValue={query.q}
                placeholder={t.search.placeholder}
                lang={lang("craftExplorer.search.placeholder")}
                autoComplete="off"
                enterKeyHint="search"
              />
              {carried.map(([key, value]) => (
                <input key={`${key}-${value}`} type="hidden" name={key} value={value} />
              ))}
              <button className="ds-btn is-pri is-sm" type="submit" lang={lang("craftExplorer.search.submit")}>
                {t.search.submit}
              </button>
            </form>
            {groups.length > 0 ? (
              <ListToolbar
                action={explorerHref}
                params={toolbarParams}
                label={t.toolbar.label}
                formatCount={count}
                spread
                groups={groups}
              />
            ) : null}
            {actives.length > 0 ? (
              <div className="ds-active">
                {actives.map((active) => (
                  <Link key={active.key} className="ds-chip is-on" href={active.href} scroll={false} lang={active.lang}>
                    {active.label}
                    <X aria-hidden="true" className="ds-ic is-sm" />
                    <span className="ds-sr" lang={lang("craftExplorer.filterBar.remove")}>
                      {t.filterBar.remove}
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {empty ?? (
            <>
              <div className="ds-row ds-between ds-ce-head">
                <p className="ds-meta" lang={lang("craftExplorer.showingAll")}>
                  {showing}
                </p>
                <div className="ds-seg" role="group" aria-label={t.view.label} lang={lang("craftExplorer.view.label")}>
                  <Link
                    href={queryHref(explorerHref, query, { view: "" })}
                    aria-current={mapView ? undefined : "true"}
                    scroll={false}
                  >
                    {t.view.list}
                  </Link>
                  <Link
                    href={queryHref(explorerHref, query, { view: "map" })}
                    aria-current={mapView ? "true" : undefined}
                    scroll={false}
                  >
                    {t.view.map}
                  </Link>
                </div>
              </div>

              {mapView ? (
                <CraftExplorerPanes
                  crafts={mapCrafts}
                  basePath={explorerHref}
                  strings={t.panes}
                  mapControls={messages.contact.map.controls}
                  locale={locale}
                  sourceLang={english}
                  {...(english ? { moreTags: messages.shared.tagList.more } : {})}
                  note={
                    <p className="ds-meta" lang={lang(matched > mapCrafts.length ? "craftExplorer.listEnd.truncated" : "craftExplorer.listEnd.complete")}>
                      {matched > mapCrafts.length
                        ? fill(t.listEnd.truncated, { shown: String(mapCrafts.length), total: String(matched) })
                        : t.listEnd.complete}
                    </p>
                  }
                />
              ) : (
                <>
                  <ul className="ds-ce-list">
                    {rows.map((row, index) => {
                      const named = translateRecord(book, row, ["name"] as const);
                      const place = placeOf(row.id, row.regionId);
                      const cover = pictureIn(book, row.cover);
                      const picture = pictureFromMap(row.coverId, rowFramings[index], withBaseAsset(alternates, row.coverId, cover));
                      return (
                        <li key={row.id}>
                          <CraftRow
                            href={localizeHref(`${EXPLORER_PATH}/${row.slug}`, locale)}
                            name={named.value.name}
                            voice={record(named.translated)}
                            initial={initialOf(named.value.name, locale)}
                            cover={cover}
                            picture={picture}
                            place={place}
                            family={familyLabel(row.family)}
                            priority={index < EAGER_ROWS && page === 1}
                          />
                        </li>
                      );
                    })}
                  </ul>
                  <Pager
                    page={page}
                    totalPages={pages}
                    href={(target) => queryHref(explorerHref, query, {}, target)}
                    strings={{
                      pages: listing.pages,
                      previous: listing.previous,
                      next: listing.next,
                      page: (target) => fill(listing.page, { page: count(target) }),
                      number: count,
                      lang: lang("shared.listing.pages")
                    }}
                  />
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
