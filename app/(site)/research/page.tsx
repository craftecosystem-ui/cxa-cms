import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";
import type { JsonValue } from "@prisma/orm-framework/contract";

import { AreaCountPills } from "@/components/site/ds/AreaCountPills";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ResearchNetwork } from "@/components/site/ResearchNetwork";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { loadTranslations, needsTranslation, recordSources, translateRecord } from "@/lib/i18n/content";
import { readDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { DEFAULT_LOCALE, isRtl, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { KALAVIGYAN_ORIGIN } from "@/lib/kalavigyan-pages";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE } from "@/lib/media/select";
import { prerenderSafe } from "@/lib/prerender";
import { SCIENCE_AREA_SLUG } from "@/lib/research/science-area";
import { pageMetadata } from "@/lib/seo";

const AREA_LIMIT = 48;

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const text = getMessages().research;
  return pageMetadata({
    title: text.metaTitle,
    description: text.metaDescription,
    path: "/research"
  });
}

export default async function ResearchIndexPage() {
  const live = liveStatusWhere();
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.research;

  const [englishAreas] = await prerenderSafe(
    "research",
    () =>
      Promise.all([
        db.orm.public.ResearchArea.where(live)
        .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc(), (area) => area.id.asc()])
        .limit(AREA_LIMIT)
        .select("id", "slug", "title", "summary", "body", "coverId", "coverScreens")
        .include("cover", (cover) => cover.with(MEDIA_FIGURE))
        .include("projects", (projects) => projects.where(live).count())
        .include("publications", (publications) => publications.where(live).count())
        .all()
      ]),
    [[]]
  );

  const areas = await localizeAreas(locale, englishAreas);
  const framings = areas.map((area) => (area.coverScreens ?? null) as unknown as ScreenFraming | null);
  const framingMedia = await framingAssets(...framings).then((framed) => picturesIn(locale, framed));
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const title = areas.length === 3 ? text.index.titleThree : text.title;
  const titleLang = areas.length === 3 ? lang("research.index.titleThree") : undefined;

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="research-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/research" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow">{text.eyebrow}</p>
            <h1 id="research-title" lang={titleLang} className="ds-h1 ds-measure-wide">
              {title}
            </h1>
            <p lang={lang("research.index.deck")} className="ds-deck">
              {text.index.deck}
            </p>
          </div>
          <hr className="ds-stitch-rule ds-ph-rule" />
        </div>
      </section>

      <section className="ds-band is-tight">
        <div className="ds-wrap">
          {areas.length === 0 ? (
            <EmptyNote
              icon={FlaskConical}
              title={text.emptyTitle}
              titleLang={lang("research.emptyTitle")}
              text={<span lang={lang("research.emptyText")}>{text.emptyText}</span>}
            />
          ) : (
            areas.map((area, index) => (
              <AreaRow
                key={area.id}
                area={area}
                index={index}
                locale={locale}
                text={text}
                lang={lang}
                picture={pictureFromMap(area.coverId, framings[index], withBaseAsset(framingMedia, area.coverId, area.cover))}
              />
            ))
          )}
        </div>
      </section>

      <ResearchNetworkSlot />
    </div>
  );
}

function ResearchNetworkSlot() {
  return <ResearchNetwork />;
}

/**
 * Each area's card in the language, and the note its At a glance card opens with, each whole or English.
 * Its cover's description follows on its own.
 */
async function localizeAreas<
  A extends { title: string; summary: string | null; body: JsonValue | null; cover: { altText?: string | null } | null }
>(
  locale: Locale,
  areas: A[]
): Promise<(A & { inEnglish?: boolean; note: string | null; noteInEnglish: boolean })[]> {
  const notes = areas.map((area) => readDescription(area.body, true).glance?.note ?? null);
  const book = await loadTranslations(locale, [
    ...recordSources(areas, RECORD_FIELDS.researchArea),
    ...notes.flatMap((note) => (note ? [{ kind: "TEXT" as const, value: note }] : [])),
    ...pictureSources(areas.map((area) => area.cover))
  ]);
  return areas.map((area, index) => {
    const { value, translated } = translateRecord(book, area, RECORD_FIELDS.researchArea);
    const english = notes[index] ?? null;
    const note = english === null || locale === DEFAULT_LOCALE || !needsTranslation(english) ? english : book.text(english);
    return {
      ...(translated ? value : { ...value, inEnglish: true }),
      cover: pictureIn(book, area.cover),
      note: note ?? english,
      noteInEnglish: english !== null && note === null
    };
  });
}

type AreaRowData = Awaited<ReturnType<typeof localizeAreas<{
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: JsonValue | null;
  coverId: string | null;
  cover: (Parameters<typeof withBaseAsset>[2] & { credit?: string | null }) | null;
  projects: number;
  publications: number;
}>>>[number];

function AreaRow({
  area,
  index,
  locale,
  text,
  lang,
  picture
}: {
  area: AreaRowData;
  index: number;
  locale: Locale;
  text: Messages["research"];
  lang: (key: MessageKey) => "en" | undefined;
  picture: ReturnType<typeof pictureFromMap>;
}) {
  const recordLang = area.inEnglish ? "en" : undefined;
  const recordDir = recordLang && isRtl(locale) ? "ltr" : undefined;
  const recordFrame = recordLang ? "" : undefined;
  const note = area.note;
  const noteLang = area.noteInEnglish ? "en" : undefined;
  const noteDir = noteLang && isRtl(locale) ? "ltr" : undefined;
  const titleId = `area-${area.slug}`;
  const href = localizeHref(`/research/${area.slug}`, locale);
  const hasCover = Boolean(area.cover);

  return (
    <article className={hasCover ? (index % 2 === 1 ? "ds-area-row is-flip" : "ds-area-row") : "ds-area-row is-solo"} aria-labelledby={titleId}>
      {hasCover ? (
        <MediaFrame
          media={area.cover}
          picture={picture}
          ratio="a43"
          credit={area.cover?.credit || undefined}
          sizes="(min-width: 1024px) 560px, 100vw"
          priority={index === 0}
        />
      ) : null}
      <div className="ds-stack ds-g20">
        <span lang={lang("research.index.area")} className="ds-area-n">
          {fill(text.index.area, { number: String(index + 1).padStart(2, "0") })}
        </span>
        <h2 id={titleId} lang={recordLang} dir={recordDir} data-lang-frame={recordFrame} className="ds-h2">
          {area.title}
        </h2>
        {area.summary ? (
          <p lang={recordLang} dir={recordDir} data-lang-frame={recordFrame} className="ds-lead">
            {area.summary}
          </p>
        ) : null}
        {note ? (
          <p lang={noteLang} dir={noteDir} data-lang-frame={noteLang ? "" : undefined} className="ds-meta">
            {note}
          </p>
        ) : null}
        <AreaCountPills
          slug={area.slug}
          projects={area.projects}
          publications={area.publications}
          locale={locale}
          text={text}
        />
        <Link className="ds-lnk" href={href} aria-describedby={titleId}>
          {text.card.explore}
          <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
        </Link>
        {area.slug === SCIENCE_AREA_SLUG ? (
          <a className="ds-sci" href={KALAVIGYAN_ORIGIN} lang={lang("research.index.scienceTitle")}>
            <span className="ds-ring">
              <FlaskConical aria-hidden="true" className="ds-ic" />
            </span>
            <span className="ds-stack ds-g4 ds-grow">
              <span className="ds-eyebrow is-plain">{text.index.scienceName}</span>
              <span className="ds-h4">{text.index.scienceTitle}</span>
              <span className="ds-small">{text.index.scienceText}</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="ds-ic ds-flip" />
          </a>
        ) : null}
      </div>
    </article>
  );
}
