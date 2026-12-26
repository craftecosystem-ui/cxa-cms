import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";

import { CENTRE_TIME_ZONE } from "@/components/site/EventDateBlock";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar } from "@/components/site/ds/ListToolbar";
import { listToolbarStrings } from "@/components/site/ds/toolbar-strings";
import { SearchResultRow, searchTypeKey } from "@/components/site/ds/SearchResultRow";
import { liveStatusWhere } from "@/lib/content";
import { livePublishable } from "@/lib/content-live";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import type { MediaLike } from "@/lib/media/url";
import { isSearchEntityType, searchUrlFor } from "@/lib/search/index";
import { search } from "@/lib/search/query";
import { pageMetadata } from "@/lib/seo";

import { queryTerms, resultRows, resultsLine, showingLine, type ResultRowData } from "./results";

const SEARCH_PATH = "/search";
const RESULT_LIMIT = 50;
const SUGGESTION_LIMIT = 3;
const FACET_ORDER = ["event", "publication", "album", "research-area", "project", "post", "person", "craft", "page", "file"] as const;

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return (value ?? "").trim();
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const query = firstValue((await searchParams).q);
  const text = getMessages().search;
  return pageMetadata({
    title: query ? fill(text.metaTitleQuery, { query }) : text.metaTitle,
    description: query ? fill(text.metaDescriptionQuery, { query }) : text.metaDescription,
    path: SEARCH_PATH,
    noIndex: query.length > 0
  });
}

const framingOf = (value: unknown) => (value ?? null) as ScreenFraming | null;

async function suggestionGroups(locale: Locale): Promise<{ id: string; heading: string; headingKey: MessageKey; rows: ResultRowData[] }[]> {
  const text = getMessages().search;
  const [posts, projects] = await Promise.all([
    db.orm.public.Post.where(livePublishable())
      .orderBy([(post) => post.publishedAt.desc({ nulls: "last" }), (post) => post.createdAt.desc()])
      .limit(SUGGESTION_LIMIT)
      .select("id", "slug", "title", "subtitle", "excerpt", "publishedAt", "coverId", "coverScreens")
      .include("cover", (cover) => cover.with(MEDIA_IMAGE))
      .all()
      .toArray(),
    db.orm.public.Project.where(liveStatusWhere())
      .orderBy([
        (project, { fns }) => fns.raw`${project.isFeatured}::int`.returns("pg/int4@1").desc(),
        (project) => project.sortOrder.asc(),
        (project) => project.title.asc(),
        (project) => project.slug.asc()
      ])
      .limit(SUGGESTION_LIMIT)
      .select("id", "slug", "title", "tagline", "summary", "coverId", "coverScreens")
      .include("cover", (cover) => cover.with(MEDIA_IMAGE))
      .all()
      .toArray()
  ]);
  const [framingMedia, projectText] = await Promise.all([
    framingAssets(...posts.map((post) => framingOf(post.coverScreens)), ...projects.map((project) => framingOf(project.coverScreens))),
    translateRecords(
      locale,
      projects.map((project) => ({ title: project.title, tagline: project.tagline, summary: project.summary })),
      RECORD_FIELDS.project
    )
  ]);
  const thumb = (coverId: string | null, screens: unknown, cover: MediaLike | null) =>
    cover && coverId ? { media: cover, picture: pictureFromMap(coverId, framingOf(screens), withBaseAsset(framingMedia, coverId, cover)) } : null;
  const dated = dateFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: CENTRE_TIME_ZONE
  });
  const news: ResultRowData[] = posts.map((post) => ({
    key: `post-${post.id}`,
    entityType: "post",
    url: searchUrlFor("post", post.slug),
    title: post.title,
    text: post.excerpt ?? post.subtitle ?? null,
    meta: post.publishedAt ? dated.format(post.publishedAt) : null,
    translated: false,
    highlight: false,
    thumb: thumb(post.coverId, post.coverScreens, post.cover)
  }));
  const work: ResultRowData[] = projects.map((project, index) => {
    const translation = projectText[index];
    const translated = locale !== "en" && (translation?.translated ?? false);
    const value = translated && translation ? translation.value : project;
    return {
      key: `project-${project.id}`,
      entityType: "project",
      url: searchUrlFor("project", project.slug),
      title: value.title,
      text: value.tagline ?? value.summary ?? null,
      meta: null,
      translated,
      highlight: false,
      thumb: thumb(project.coverId, project.coverScreens, project.cover)
    };
  });
  return [
    { id: "news", heading: text.latestNews, headingKey: "search.latestNews" as const, rows: news },
    { id: "projects", heading: text.featuredProjects, headingKey: "search.featuredProjects" as const, rows: work }
  ].filter((group) => group.rows.length > 0);
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.search;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);

  const query = firstValue(params.q);
  const requested = firstValue(params.type);
  const type = isSearchEntityType(requested) ? requested : null;

  const outcome = query ? await search({ q: query, types: type ? [type] : undefined, limit: RESULT_LIMIT }) : null;
  const asked = outcome?.query ?? query;
  const [rows, suggestions] = await Promise.all([
    outcome && outcome.results.length > 0 ? resultRows(locale, asked, outcome.results) : Promise.resolve([] as ResultRowData[]),
    outcome === null || outcome.total === 0 ? suggestionGroups(locale) : Promise.resolve([])
  ]);
  const terms = queryTerms(asked);
  const everyType = outcome ? Object.values(outcome.byType).reduce((sum, value) => sum + value, 0) : 0;
  const facets = outcome
    ? FACET_ORDER.filter((entry) => (outcome.byType[entry] ?? 0) > 0 || entry === type).map((entry) => ({
        value: entry,
        label: text.facets[searchTypeKey(entry)],
        count: outcome.byType[entry] ?? 0,
        lang: lang(`search.facets.${searchTypeKey(entry)}`)
      }))
    : [];
  const action = localizeHref(SEARCH_PATH, locale);
  const azHref = localizeHref("/a-z", locale);

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="search-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: SEARCH_PATH }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("search.eyebrow")}>
              {text.eyebrow}
            </p>
            <h1 id="search-title" className="ds-h1 ds-measure-wide" lang={lang("search.title")}>
              {text.title}
            </h1>
            <p className="ds-deck" lang={lang("search.deck")}>
              {text.deck}
            </p>
          </div>
          <form className="ds-search-box is-big ds-search-page" role="search" action={action} method="get">
            <Search aria-hidden="true" className="ds-ic" />
            <label className="ds-sr" htmlFor="search-q" lang={lang("search.label")}>
              {text.label}
            </label>
            <input
              id="search-q"
              type="search"
              name="q"
              defaultValue={asked}
              placeholder={text.placeholder}
              lang={lang("search.placeholder")}
              autoComplete="off"
              enterKeyHint="search"
            />
            <button className="ds-btn is-pri" type="submit" lang={lang("search.submit")}>
              {text.submit}
            </button>
          </form>
          {outcome && everyType > 0 ? (
            <ListToolbar
              id="search"
              action={action}
              params={type ? { q: asked, type } : { q: asked }}
              label={text.filterLabel}
              formatCount={count}
              className="ds-hero-tools"
              strings={listToolbarStrings(locale)}
              locale={locale}
              clearHref={`${action}?${new URLSearchParams({ q: asked }).toString()}`}
              groups={[
                {
                  name: "type",
                  label: text.filterLabel,
                  labelLang: lang("search.filterLabel"),
                  allLabel: text.all,
                  allLang: lang("search.all"),
                  allCount: everyType,
                  value: type,
                  options: facets
                }
              ]}
              extra={
                outcome.total > 0 ? (
                  <p className="ds-meta" role="status" lang={lang("search.results")}>
                    {resultsLine(locale, outcome.total, asked)}
                  </p>
                ) : null
              }
            />
          ) : null}
        </div>
      </section>

      <section className="ds-band is-after-hero is-flush" aria-labelledby={rows.length > 0 ? "search-results" : undefined}>
        <div className="ds-wrap">
          {outcome && rows.length > 0 ? (
            <>
              <h2 id="search-results" className="ds-sr" lang={lang("search.resultsHeading")}>
                {text.resultsHeading}
              </h2>
              <ol className="ds-reslist" role="list">
                {rows.map((row) => (
                  <li key={row.key}>
                    <SearchResultRow row={row} locale={locale} terms={terms} />
                  </li>
                ))}
              </ol>
              <p className="ds-meta ds-res-foot">
                <span lang={lang(outcome.truncated ? "search.showingFirst" : "search.showingAll")}>
                  {showingLine(locale, rows.length, outcome.total)}
                </span>{" "}
                <span lang={lang("search.notWhat")}>{text.notWhat}</span>{" "}
                <Link className="ds-lnk" href={azHref} lang={lang("search.browseAz")}>
                  {text.browseAz}
                </Link>
              </p>
            </>
          ) : outcome ? (
            <EmptyNote
              icon={SearchX}
              title={type && everyType > 0 ? fill(text.noneTyped, { query: asked }) : fill(text.noneTitle, { query: asked })}
              titleLang={lang(type && everyType > 0 ? "search.noneTyped" : "search.noneTitle")}
              text={<span lang={lang("search.noneText")}>{text.noneText}</span>}
              action={
                type && everyType > 0 ? (
                  <Link className="ds-btn is-gho" href={`${action}?${new URLSearchParams({ q: asked }).toString()}`} lang={lang("search.allTypes")}>
                    {text.allTypes}
                  </Link>
                ) : (
                  <Link className="ds-btn is-gho" href={azHref} lang={lang("search.browseAz")}>
                    {text.browseAz}
                  </Link>
                )
              }
            />
          ) : null}
          {suggestions.map((group) => (
            <section key={group.id} className="ds-res-group" aria-labelledby={`search-${group.id}`}>
              <h2 id={`search-${group.id}`} className="ds-group-h" lang={lang(group.headingKey)}>
                {group.heading}
              </h2>
              <ol className="ds-reslist" role="list">
                {group.rows.map((row) => (
                  <li key={row.key}>
                    <SearchResultRow row={row} locale={locale} terms={[]} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
