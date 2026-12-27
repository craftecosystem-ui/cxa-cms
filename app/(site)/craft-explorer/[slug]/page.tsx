import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { cache, Fragment, type ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  or,
  type Condition,
  type ModelAccessor,
  type ModelCallbackTools
} from "@prisma/orm-postgres/orm-client";
import { ArrowUpRight, FlaskConical } from "lucide-react";

import { RichText } from "@/components/RichText";
import { Artifact3D } from "@/components/site/Artifact3D";
import { BeforeAfterSlider } from "@/components/site/BeforeAfterSlider";
import { CraftRow } from "@/components/site/ds/CraftRow";
import { CraftTextCover } from "@/components/site/ds/CraftTextCover";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { LightboxTrigger, MediaLightboxProvider, type LightboxItem } from "@/components/site/MediaLightbox";
import { MediaImage } from "@/components/ui/MediaImage";
import { VideoPlayer } from "@/components/sections/lazy-islands";
import { leaveForMovedPage } from "@/lib/moved-page";
import { liveStatusWhere } from "@/lib/content";
import { craftFamilyName, isCraftFamily } from "@/lib/craft-family";
import { db } from "@/lib/db";
import {
  listSources,
  loadTranslations,
  needsTranslation,
  recordSources,
  translateList,
  translateRecord,
  translateRecords
} from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { commaList, fill, formatCount } from "@/lib/i18n/format";
import { lineSources, maybeLine, pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { DEFAULT_LOCALE, localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { richTextStrings, voiceOf } from "@/lib/i18n/voice";
import { kalaVigyanScienceHref } from "@/lib/crafts/kala-vigyan";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE_WITH_ID, MEDIA_IMAGE } from "@/lib/media/select";
import { mediaAlt, publicObjectUrl } from "@/lib/media/url";
import { attachedFilmSettings, isVideoObjectKey } from "@/lib/media/video";
import { isEmptyRichText } from "@/lib/richtext";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { textList } from "@/lib/sql";
import type { Contract } from "@/prisma/contract.d";

const EXPLORER_PATH = "/craft-explorer";
const RELATED_LIMIT = 6;

export const revalidate = 300;

interface CraftPageProps {
  params: Promise<{ slug: string }>;
}

interface RegionNode {
  id: string;
  slug: string;
  name: string;
  level: string;
  parentId: string | null;
}

interface Placement {
  id: string;
  caption: string | null;
  phase: "before" | "after" | null;
  item: LightboxItem;
  picture: Picture | null;
}

type CraftClause = (
  row: ModelAccessor<Contract, "Craft", "public">,
  tools: ModelCallbackTools<Contract, "Craft", "public">
) => Condition<Contract>;

function textValues(values: readonly (string | null)[] | null): string[] {
  return (values ?? []).filter((value): value is string => value !== null && value.trim().length > 0);
}

const loadCraft = cache(async (slug: string) => {
  const craft = await db.orm.public.Craft.where({ ...liveStatusWhere(), slug })
    .include("school", (school) => school.select("slug", "name", "description"))
    .include("cover", (cover) => cover.with(MEDIA_FIGURE_WITH_ID))
    .include("media", (media) =>
      media
        .orderBy((placement) => placement.position.asc())
        .select("position", "caption", "restorationPhase", "assetScreens")
        .include("asset", (asset) => asset.with(MEDIA_FIGURE_WITH_ID))
    )
    .first();
  if (!craft) return null;
  return {
    ...craft,
    materials: textValues(craft.materials),
    techniques: textValues(craft.techniques),
    media: craft.media.flatMap((placement) => (placement.asset ? [{ ...placement, asset: placement.asset }] : []))
  };
});

const loadRegions = cache(async () =>
  db.orm.public.CraftRegion.select("id", "slug", "name", "level", "parentId").all()
);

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

function phaseOf(value: string | null): "before" | "after" | null {
  const phase = value?.trim().toLowerCase();
  if (phase === "before") return "before";
  if (phase === "after") return "after";
  return null;
}

function splitPhases(placements: readonly Placement[]) {
  const pairs: { before: Placement; after: Placement }[] = [];
  const singles: Placement[] = [];
  let pendingBefore: Placement | null = null;
  for (const placement of placements) {
    if (placement.phase === "before") {
      if (pendingBefore) singles.push(pendingBefore);
      pendingBefore = placement;
      continue;
    }
    if (placement.phase === "after" && pendingBefore) {
      pairs.push({ before: pendingBefore, after: placement });
      pendingBefore = null;
      continue;
    }
    singles.push(placement);
  }
  if (pendingBefore) singles.push(pendingBefore);
  return { pairs, singles };
}

function initialOf(name: string, locale: string): string {
  return (Array.from(name.trim())[0] ?? "").toLocaleUpperCase(locale);
}

export async function generateMetadata({ params }: CraftPageProps): Promise<Metadata> {
  const { slug } = await params;
  const craft = await loadCraft(slug);
  const t = getMessages().craft;
  if (!craft) {
    return pageMetadata({ title: t.notFound, path: `${EXPLORER_PATH}/${slug}`, noIndex: true });
  }
  const [shown] = await translateRecords(getRequestLocale(), [craft], RECORD_FIELDS.craft);
  return pageMetadata({
    title: shown?.value.name ?? craft.name,
    description: shown?.value.summary ?? craft.summary,
    path: `${EXPLORER_PATH}/${craft.slug}`,
    recordInLanguage: shown?.translated ?? false,
    image: craft.cover,
    type: "article",
    publishedTime: craft.publishedAt,
    modifiedTime: craft.updatedAt,
    keywords: [...craft.materials, ...craft.techniques]
  });
}

export default async function CraftPage({ params }: CraftPageProps) {
  const { slug } = await params;
  const locale = getRequestLocale();
  const messages = getMessages();
  const t = messages.craft;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const english = locale === DEFAULT_LOCALE ? undefined : ("en" as const);

  const features = await getSettingCached("features");
  if (!features.craftExplorer) notFound();

  const [craft, regions] = await Promise.all([loadCraft(slug), loadRegions()]);
  if (!craft) return leaveForMovedPage(`craft-explorer/${slug}`);

  const byId = new Map(regions.map((region) => [region.id, region]));
  const chain = chainOf(craft.regionId, byId);
  const state = chain.find(isState) ?? null;
  const place = chain[0] && !isCountry(chain[0]) && chain[0].id !== state?.id ? chain[0] : null;

  const relatedClauses: CraftClause[] = [];
  if (state) {
    const stateIds = regions.filter((region) => chainOf(region.id, byId).some((entry) => entry.id === state.id)).map((region) => region.id);
    relatedClauses.push((row) => row.regionId.in(stateIds));
  } else if (craft.regionId) {
    const regionId = craft.regionId;
    relatedClauses.push((row) => row.regionId.eq(regionId));
  }
  if (craft.family && isCraftFamily(craft.family)) {
    const family = craft.family;
    relatedClauses.push((row) => row.family.eq(family));
  }
  if (craft.school) {
    const schoolSlug = craft.school.slug;
    relatedClauses.push((row) => row.school.some((related) => related.slug.eq(schoolSlug)));
  }
  if (craft.materials.length > 0) {
    relatedClauses.push((row, { fns }) => fns.raw`${row.materials} && ${textList(craft.materials)}`.returns("pg/bool@1"));
  }
  if (craft.techniques.length > 0) {
    relatedClauses.push((row, { fns }) => fns.raw`${row.techniques} && ${textList(craft.techniques)}`.returns("pg/bool@1"));
  }

  const related =
    relatedClauses.length > 0
      ? await db.orm.public.Craft.where(liveStatusWhere())
          .where((row) => row.id.neq(craft.id))
          .where((row, tools) => or(...relatedClauses.map((clause) => clause(row, tools))))
          .orderBy([
            (row, { fns }) => fns.raw`${row.isFeatured}::int`.returns("pg/int4@1").desc(),
            (row) => row.name.asc(),
            (row) => row.slug.asc()
          ])
          .limit(RELATED_LIMIT)
          .select("id", "slug", "name", "family", "regionId", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .all()
      : [];

  const mediaFramings = craft.media.map((placement) => (placement.assetScreens ?? null) as unknown as ScreenFraming | null);
  const coverFraming = (craft.coverScreens ?? null) as unknown as ScreenFraming | null;
  const relatedFramings = related.map((row) => (row.coverScreens ?? null) as unknown as ScreenFraming | null);

  const description = readDescription(craft.body);
  const englishNote = craft.originNote?.trim() || null;
  const [framingMedia, book] = await Promise.all([
    framingAssets(coverFraming, ...mediaFramings, ...relatedFramings).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...pictureSources([craft.cover, ...related.map((row) => row.cover)]),
      ...recordSources([craft], RECORD_FIELDS.craft),
      ...descriptionSources(description),
      ...(englishNote ? [{ kind: "TEXT" as const, value: englishNote }] : []),
      ...listSources([craft.materials, craft.techniques]),
      ...lineSources(craft.media.flatMap((placement) => [placement.caption, placement.asset.caption, placement.asset.altText])),
      ...recordSources(related, ["name"] as const),
      ...recordSources(regions, RECORD_FIELDS.craftRegion)
    ])
  ]);

  const named = translateRecord(book, craft, RECORD_FIELDS.craft);
  const record = voiceOf(locale, !named.translated);
  const name = named.value.name;
  const regionName = (region: RegionNode) => {
    const entry = translateRecord(book, region, RECORD_FIELDS.craftRegion);
    return { name: entry.value.name, lang: english && !entry.translated ? english : undefined };
  };
  const stateName = state ? regionName(state) : null;
  const placeName = place ? regionName(place) : null;
  const familyLang = lang("craftExplorer.family.textile.title");
  const familyNames = messages.craftExplorer.family;
  const family = craftFamilyName(familyNames, craft.family);

  const placements: Placement[] = craft.media.map((placement, index) => {
    const caption = maybeLine(book, placement.caption ?? placement.asset.caption);
    return {
      id: placement.asset.id,
      caption: caption?.text ?? null,
      phase: phaseOf(placement.restorationPhase),
      picture: pictureFromMap(placement.asset.id, mediaFramings[index] ?? null, withBaseAsset(framingMedia, placement.asset.id, pictureIn(book, placement.asset))),
      item: {
        id: placement.asset.id,
        objectKey: placement.asset.objectKey,
        width: placement.asset.width,
        height: placement.asset.height,
        altText: maybeLine(book, placement.asset.altText)?.text ?? placement.asset.altText,
        blurDataUrl: placement.asset.blurDataUrl,
        cropX: placement.asset.cropX,
        cropY: placement.asset.cropY,
        cropWidth: placement.asset.cropWidth,
        cropHeight: placement.asset.cropHeight,
        variants: placement.asset.variants,
        caption: caption?.text ?? null,
        captionLang: caption?.english ? "en" : undefined,
        credit: placement.asset.credit
      }
    };
  });
  const films = placements.filter((placement) => isVideoObjectKey(placement.item.objectKey));
  const { pairs, singles } = splitPhases(placements.filter((placement) => !isVideoObjectKey(placement.item.objectKey)));

  const body = translateDescription(book, description);
  const doc = body.value.body;
  const hasBody = !isEmptyRichText(doc);
  const scienceHref = kalaVigyanScienceHref(craft.slug);
  const cover = pictureIn(book, craft.cover);
  const coverPicture = pictureFromMap(craft.coverId, coverFraming, withBaseAsset(framingMedia, craft.coverId, cover));
  const firstRecorded =
    craft.originYear !== null
      ? craft.originYear < 0
        ? fill(t.record.bce, { year: String(Math.abs(craft.originYear)) })
        : String(craft.originYear)
      : null;
  const noteText = englishNote ? book.text(englishNote) : null;
  const originNote = noteText ?? englishNote;
  const noteLang = englishNote && noteText === null && needsTranslation(englishNote) ? english : undefined;
  const listed = (list: { value: string[]; translated: boolean }) =>
    list.translated
      ? { text: commaList(locale, list.value), lang: undefined }
      : { text: list.value.join(", "), lang: english };
  const techniques = listed(translateList(book, craft.techniques));
  const materials = listed(translateList(book, craft.materials));

  const rows: { key: string; term: string; termKey: MessageKey; value: ReactNode }[] = [];
  if (family) {
    rows.push({ key: "family", term: t.record.family, termKey: "craft.record.family", value: <span lang={familyLang}>{family.title}</span> });
  }
  if (stateName) {
    rows.push({ key: "state", term: t.record.state, termKey: "craft.record.state", value: <span lang={stateName.lang}>{stateName.name}</span> });
  }
  if (placeName) {
    rows.push({ key: "place", term: t.record.place, termKey: "craft.record.place", value: <span lang={placeName.lang}>{placeName.name}</span> });
  }
  if (craft.techniques.length > 0) {
    rows.push({ key: "technique", term: t.record.technique, termKey: "craft.record.technique", value: <span lang={techniques.lang}>{techniques.text}</span> });
  }
  if (craft.school) {
    rows.push({ key: "lineage", term: t.record.lineage, termKey: "craft.record.lineage", value: <span lang={english}>{craft.school.name}</span> });
  }
  if (craft.materials.length > 0) {
    rows.push({ key: "materials", term: t.record.materials, termKey: "craft.record.materials", value: <span lang={materials.lang}>{materials.text}</span> });
  }
  if (firstRecorded) {
    rows.push({ key: "first", term: t.record.firstRecorded, termKey: "craft.record.firstRecorded", value: firstRecorded });
  }

  const eyebrowParts = [
    ...(family ? [{ key: "family", name: family.title, lang: familyLang }] : []),
    ...(stateName ? [{ key: "state", ...stateName }] : [])
  ];
  const eyebrow =
    eyebrowParts.length > 0 ? (
      <>
        {eyebrowParts.map((part, index) => (
          <Fragment key={part.key}>
            {index > 0 ? " · " : null}
            <span lang={part.lang}>{part.name}</span>
          </Fragment>
        ))}
      </>
    ) : (
      <span lang={lang("craft.eyebrow")}>{t.eyebrow}</span>
    );
  const explorerHref = localizeHref(EXPLORER_PATH, locale);

  return (
    <>
      <StageHero
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: messages.craftExplorer.hero.breadcrumb, href: EXPLORER_PATH },
          { name, href: `${EXPLORER_PATH}/${craft.slug}`, lang: record.lang }
        ]}
        eyebrow={eyebrow}
        title={
          <>
            <span {...record}>{name}</span>
            {craft.localName ? (
              <span className="ds-h1-local" lang={craft.localNameLang ?? undefined}>
                {craft.localName}
              </span>
            ) : null}
          </>
        }
        titleId="craft-title"
        deck={named.value.summary ? <span {...record}>{named.value.summary}</span> : undefined}
        mandala="page"
        media={
          cover ? (
            <MediaFrame
              media={cover}
              picture={coverPicture}
              ratio="a43"
              credit={cover.credit ? <span lang={english}>{cover.credit}</span> : undefined}
              sizes="(min-width: 1024px) 560px, 100vw"
              priority
            />
          ) : (
            <CraftTextCover
              name={name}
              voice={record}
              localName={craft.localName}
              localNameLang={craft.localNameLang}
              eyebrow={eyebrow}
              family={family ? craft.family : null}
            />
          )
        }
      />

      <section className="ds-band" aria-labelledby="craft-title">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7 ds-stack ds-g40">
            {hasBody ? (
              <div {...voiceOf(locale, !body.translated)}>
                <RichText value={doc} variant="ds" strings={richTextStrings(locale, messages)} locale={locale} />
              </div>
            ) : null}

            {singles.length > 0 ? (
              <section className="ds-stack ds-g20" aria-labelledby="craft-photographs">
                <div className="ds-stack ds-g8">
                  <p className="ds-eyebrow" lang={lang("craft.photographs.eyebrow")}>
                    {t.photographs.eyebrow}
                  </p>
                  <h2 id="craft-photographs" className="ds-h3" lang={lang("craft.photographs.title")}>
                    {t.photographs.title}
                  </h2>
                </div>
                <MediaLightboxProvider
                  items={singles.map((placement) => placement.item)}
                  label={name}
                  strings={{ ...messages.shared.lightbox, lang: lang("shared.lightbox.viewer") }}
                >
                  <ul className={singles.length > 2 ? "ds-strip is-wrap ds-craft-strip" : "ds-strip ds-craft-strip"}>
                    {singles.map((placement, index) => {
                      const described = mediaAlt(placement.item)?.trim() || placement.caption?.trim() || "";
                      const label = described
                        ? fill(t.photographs.openImageDescribed, { n: count(index + 1), count: count(singles.length), text: described })
                        : fill(t.photographs.openImage, { n: count(index + 1), count: count(singles.length) });
                      return (
                        <li key={placement.id} className="ds-media ds-a43">
                          <div className="absolute inset-0">
                            <MediaImage
                              media={placement.item}
                              picture={placement.picture}
                              alt={described || fill(t.photographs.alt, { name, n: count(index + 1) })}
                              aspect="none"
                              rounded="none"
                              sizes="(min-width: 701px) 240px, 50vw"
                              className="h-full w-full"
                            />
                          </div>
                          <LightboxTrigger index={index} label={label} className="absolute inset-0 h-full w-full" />
                        </li>
                      );
                    })}
                  </ul>
                </MediaLightboxProvider>
              </section>
            ) : null}

            {pairs.length > 0 ? (
              <section className="ds-stack ds-g20" aria-labelledby="craft-restoration">
                <div className="ds-stack ds-g8">
                  <p className="ds-eyebrow" lang={lang("craft.restoration.eyebrow")}>
                    {t.restoration.eyebrow}
                  </p>
                  <h2 id="craft-restoration" className="ds-h3" lang={lang("craft.restoration.title")}>
                    {t.restoration.title}
                  </h2>
                </div>
                {pairs.map((pair) => (
                  <BeforeAfterSlider
                    key={`${pair.before.id}-${pair.after.id}`}
                    before={pair.before.item}
                    after={pair.after.item}
                    beforeLabel={t.restoration.before}
                    afterLabel={t.restoration.after}
                    caption={pair.after.caption ?? pair.before.caption ?? undefined}
                  />
                ))}
              </section>
            ) : null}

            {films.length > 0 ? (
              <section className="ds-stack ds-g20" aria-labelledby="craft-films">
                <h2 id="craft-films" className="ds-h3" lang={lang("craft.films.title")}>
                  {t.films.title}
                </h2>
                {films.map((placement) => {
                  const caption = placement.caption?.trim() ?? "";
                  return (
                    <figure key={placement.id} className="ds-stack ds-g8">
                      <VideoPlayer
                        src={publicObjectUrl(placement.item.objectKey)}
                        title={caption || mediaAlt(placement.item) || fill(t.films.filmOf, { name })}
                        settings={attachedFilmSettings()}
                      />
                      {caption ? (
                        <figcaption className="ds-meta" lang={placement.item.captionLang}>
                          {caption}
                        </figcaption>
                      ) : null}
                    </figure>
                  );
                })}
              </section>
            ) : null}

            {craft.modelObjectKey ? (
              <section className="ds-stack ds-g20" aria-labelledby="craft-model">
                <div className="ds-stack ds-g8">
                  <p className="ds-eyebrow" lang={lang("craft.model.eyebrow")}>
                    {t.model.eyebrow}
                  </p>
                  <h2 id="craft-model" className="ds-h3" lang={lang("craft.model.title")}>
                    {t.model.title}
                  </h2>
                </div>
                <Artifact3D objectKey={craft.modelObjectKey} title={name} />
              </section>
            ) : null}
          </div>

          <aside className="ds-c5 ds-side">
            {scienceHref ? (
              <a className="ds-sci" href={scienceHref} target="_blank" rel="noopener">
                <span className="ds-ring">
                  <FlaskConical aria-hidden="true" className="ds-ic" />
                </span>
                <span className="ds-stack ds-g4 ds-grow">
                  <span className="ds-eyebrow is-plain">{t.science.name}</span>
                  <span className="ds-h4" lang={lang("craft.science.title")}>
                    {fill(t.science.title, { name })}
                  </span>
                  <span className="ds-small" lang={lang("craft.science.text")}>
                    {t.science.text}
                  </span>
                </span>
                <ArrowUpRight aria-hidden="true" className="ds-ic ds-flip" />
                <span className="ds-sr" lang={lang("shared.blocks.opensInNewTab")}>
                  {messages.shared.blocks.opensInNewTab}
                </span>
              </a>
            ) : null}
            {rows.length > 0 || originNote ? (
              <div className="ds-card ds-pad ds-stack ds-g20">
                <h2 className="ds-eyebrow" lang={lang("craft.record.heading")}>
                  {t.record.heading}
                </h2>
                {rows.length > 0 ? (
                  <dl className="ds-kv">
                    {rows.map((row) => (
                      <Fragment key={row.key}>
                        <dt lang={lang(row.termKey)}>{row.term}</dt>
                        <dd>{row.value}</dd>
                      </Fragment>
                    ))}
                  </dl>
                ) : null}
                {originNote ? (
                  <p className="ds-p ds-muted" lang={noteLang}>
                    {originNote}
                  </p>
                ) : null}
              </div>
            ) : null}
            {craft.school?.description ? (
              <div className="ds-card ds-pad ds-stack ds-g8">
                <h2 className="ds-eyebrow" lang={lang("craft.lineageAbout")}>
                  {t.lineageAbout}
                </h2>
                <p className="ds-h4" lang={english}>
                  {craft.school.name}
                </p>
                <p className="ds-p ds-muted" lang={english}>
                  {craft.school.description}
                </p>
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="ds-band is-tint" aria-labelledby="craft-related">
          <div className="ds-wrap">
            <div className="ds-sec-head">
              <div className="ds-stack ds-g16">
                <p className="ds-eyebrow" lang={lang("craft.related.eyebrow")}>
                  {t.related.eyebrow}
                </p>
                <h2 id="craft-related" className="ds-h2" lang={lang("craft.related.title")}>
                  {t.related.title}
                </h2>
              </div>
              <Link className="ds-btn is-gho" href={explorerHref} lang={lang("craft.related.explorer")}>
                {t.related.explorer}
              </Link>
            </div>
            <ul className="ds-ce-list">
{related.map((row, index) => {
                const entry = translateRecord(book, row, ["name"] as const);
                const rowChain = chainOf(row.regionId, byId);
                const rowRegion = rowChain.find(isState) ?? rowChain.find((region) => !isCountry(region)) ?? null;
                const rowFamily = craftFamilyName(familyNames, row.family);
                return (
                  <li key={row.id}>
                    <CraftRow
                      href={localizeHref(`${EXPLORER_PATH}/${row.slug}`, locale)}
                      name={entry.value.name}
                      voice={voiceOf(locale, !entry.translated)}
                      initial={initialOf(entry.value.name, locale)}
                      cover={pictureIn(book, row.cover)}
                      picture={pictureFromMap(row.coverId, relatedFramings[index] ?? null, withBaseAsset(framingMedia, row.coverId, pictureIn(book, row.cover)))}
                      place={rowRegion ? regionName(rowRegion) : null}
                      family={rowFamily ? { name: rowFamily.short, lang: familyLang } : null}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
