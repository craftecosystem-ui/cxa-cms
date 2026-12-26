import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, or, type CollectionRowOf, type Condition, type ModelAccessor } from "@prisma/orm-postgres/orm-client";
import { ArrowRight, CalendarDays } from "lucide-react";

import { CENTRE_TIME_ZONE, centreYear, eventPhase } from "@/components/site/EventDateBlock";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { EventRow, type EventRowData } from "@/components/site/ds/EventRow";
import { ListToolbar, type ToolbarActive } from "@/components/site/ds/ListToolbar";
import { listToolbarStrings } from "@/components/site/ds/toolbar-strings";
import { Pager } from "@/components/site/ds/Pager";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { loadTranslations, recordSources, translateRecord } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import { pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import type { MediaLike } from "@/lib/media/url";
import { prerenderSafe } from "@/lib/prerender";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { hasTimeRange, monthIndexIn, parseTimeRange, rangeHolds, timeParams, yearTally, type TimeRange } from "@/lib/time-range";
import type { Contract } from "@/prisma/contract.d";

export const revalidate = 300;

const UPCOMING_CAP = 24;
const PAST_PAGE_SIZE = 12;

const eventRowSelect = db.orm.public.CoeEvent.fragment((events) =>
  events
    .select("id", "slug", "title", "subtitle", "summary", "mode", "venue", "startsAt", "endsAt", "coverId", "coverScreens")
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("tags", (tags) => tags.orderBy((link) => link.tag.name.asc()).include("tag", (tag) => tag.select("slug", "name")))
);

type EventRowRecord = CollectionRowOf<ReturnType<typeof eventRowSelect>>;
type EventColumns = ModelAccessor<Contract, "CoeEvent", "public">;
type SearchParams = Record<string, string | string[] | undefined>;

function framingOf(event: EventRowRecord): ScreenFraming | null {
  return (event.coverScreens ?? null) as unknown as ScreenFraming | null;
}

function one(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first.length > 0 ? first : null;
}

function pageFrom(value: string | string[] | undefined): number {
  const raw = one(value);
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 1 ? Math.floor(parsed) : 1;
}

function yearFrom(value: string | string[] | undefined): string | null {
  const raw = one(value)?.trim() ?? "";
  return /^\d{1,4}$/.test(raw) ? raw : null;
}

function listHref(year: string | null, range: TimeRange, tag: string | null, page = 1): string {
  const params = new URLSearchParams(timeParams(year, range));
  if (tag) params.set("tag", tag);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query.length > 0 ? `/events?${query}` : "/events";
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const text = getMessages().events;
  const range = parseTimeRange(params);
  const year = hasTimeRange(range) ? null : yearFrom(params.year);
  const tag = one(params.tag);
  const page = pageFrom(params.page);

  return pageMetadata({
    title: year ? fill(text.metaTitleYear, { year }) : page > 1 ? fill(text.metaTitlePage, { page }) : text.metaTitle,
    description: year ? fill(text.metaDescriptionYear, { year }) : text.metaDescription,
    path: page > 1 ? `/events?page=${page}` : "/events",
    noIndex: year !== null || tag !== null || hasTimeRange(range),
    keywords: ["events", "seminars", "conferences", "workshops"]
  });
}

export default async function EventsIndexPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const range = parseTimeRange(params);
  const ranged = hasTimeRange(range);
  const year = ranged ? null : yearFrom(params.year);
  const tag = one(params.tag);
  const page = pageFrom(params.page);
  const filtered = year !== null || tag !== null || ranged;

  const features = await getSettingCached("features");
  if (!features.events) notFound();

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.events;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const record = voiceOf(locale, true);
  const now = new Date();

  const calendar = await db.orm.public.CoeEvent.where(liveStatusWhere()).select("id", "startsAt").all();
  const yearCounts = yearTally(calendar.map((entry) => entry.startsAt), CENTRE_TIME_ZONE);
  const yearIds = year
    ? calendar.filter((entry) => centreYear(entry.startsAt) === year).map((entry) => entry.id)
    : ranged
      ? calendar.filter((entry) => rangeHolds(range, monthIndexIn(entry.startsAt, CENTRE_TIME_ZONE))).map((entry) => entry.id)
      : null;

  const filters = (event: EventColumns): Condition<Contract>[] => {
    const clauses: Condition<Contract>[] = [];
    if (tag) clauses.push(event.tags.some((link) => link.tag.some((row) => row.slug.eq(tag))));
    if (yearIds) clauses.push(event.id.in(yearIds));
    return clauses;
  };
  const notFinished = (event: EventColumns) => or(event.endsAt.gte(now), and(event.endsAt.isNull(), event.startsAt.gte(now)));
  const finished = (event: EventColumns) => or(event.endsAt.lt(now), and(event.endsAt.isNull(), event.startsAt.lt(now)));

  const live = db.orm.public.CoeEvent.where(liveStatusWhere());
  const upcomingRows = live.where((event) => and(...filters(event), notFinished(event)));
  const pastRows = live.where((event) => and(...filters(event), finished(event)));

  const [upcomingTotal, upcoming, pastTotal, past, activeTag] = await prerenderSafe(
    "events",
    () =>
      Promise.all([
        upcomingRows.aggregate((events) => ({ n: events.count() })).then(({ n }) => n),
        upcomingRows.orderBy((event) => event.startsAt.asc()).limit(UPCOMING_CAP).with(eventRowSelect).all(),
        pastRows.aggregate((events) => ({ n: events.count() })).then(({ n }) => n),
        pastRows
          .orderBy((event) => event.startsAt.desc())
          .offset((page - 1) * PAST_PAGE_SIZE)
          .limit(PAST_PAGE_SIZE)
          .with(eventRowSelect)
          .all(),
        tag ? db.orm.public.Tag.where({ slug: tag }).select("slug", "name").first() : Promise.resolve(null)
      ]),
    [0, [], 0, [], null]
  );

  const [alternates, book] = await Promise.all([
    framingAssets(...upcoming.map(framingOf), ...past.map(framingOf)).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...recordSources([...upcoming, ...past], RECORD_FIELDS.event),
      ...pictureSources([...upcoming, ...past].map((event) => event.cover))
    ])
  ]);
  const assets = [...upcoming, ...past].reduce<Record<string, MediaLike | undefined>>(
    (into, event) => withBaseAsset(into, event.coverId, pictureIn(book, event.cover)),
    alternates
  );
  const rowOf = (english: EventRowRecord): EventRowData => {
    const { value: event, translated } = translateRecord(book, english, RECORD_FIELDS.event);
    return {
      id: event.id,
      slug: event.slug,
      title: event.title,
      line: event.summary?.trim() || event.subtitle?.trim() || null,
      english: !translated,
      mode: event.mode,
      venue: event.venue?.trim() || null,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      cover: pictureIn(book, event.cover) ?? null,
      picture: pictureFromMap(event.coverId, framingOf(event), assets),
      tags: event.tags.flatMap((link) => (link.tag ? [link.tag] : [])),
      running: eventPhase(event.startsAt, event.endsAt, now) === "running"
    };
  };

  const pastPages = Math.max(1, Math.ceil(pastTotal / PAST_PAGE_SIZE));
  const pastEnd = pastTotal > 0 && past.length === 0;
  const first = (page - 1) * PAST_PAGE_SIZE + 1;
  const last = first + past.length - 1;
  const pastLine =
    past.length === pastTotal
      ? plural(locale, text.showingAll, pastTotal, { count: count(pastTotal) })
      : fill(text.showingRange, { first: count(first), last: count(last), count: count(pastTotal) });
  const nothing = upcomingTotal === 0 && pastTotal === 0;
  const active: ToolbarActive[] = activeTag
    ? [{ key: "tag", label: activeTag.name, lang: record.lang, href: localizeHref(listHref(year, range, null), locale) }]
    : [];

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="events-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/events" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("events.eyebrow")}>
              {text.eyebrow}
            </p>
            <h1 id="events-title" className="ds-h1 ds-measure-wide" lang={lang("events.title")}>
              {text.title}
            </h1>
            <p className="ds-deck" lang={lang("events.deck")}>
              {text.deck}
            </p>
          </div>
          {yearCounts.length > 0 || activeTag ? (
            <ListToolbar
              id="events"
              action={localizeHref("/events", locale)}
              params={{ ...timeParams(year, range), ...(tag ? { tag } : {}), ...(page > 1 ? { page: String(page) } : {}) }}
              label={text.filters.label}
              formatCount={count}
              className="ds-hero-tools"
              strings={listToolbarStrings(locale)}
              locale={locale}
              groups={[]}
              time={
                yearCounts.length > 0
                  ? { years: yearCounts, year: year === null ? null : Number(year), from: range.from, to: range.to }
                  : undefined
              }
              active={active}
              clearHref={localizeHref("/events", locale)}
            />
          ) : null}
        </div>
      </section>

      <section className="ds-band ds-events-band">
        <div className="ds-wrap">
          {nothing && filtered ? (
            <EmptyNote
              icon={CalendarDays}
              title={text.noMatchTitle}
              titleLang={lang("events.noMatchTitle")}
              text={<span lang={lang("events.noMatchText")}>{text.noMatchText}</span>}
              action={
                <Link className="ds-btn is-gho" href={localizeHref("/events", locale)} lang={lang("events.clear")}>
                  {text.clear}
                </Link>
              }
            />
          ) : (
            <>
              <section aria-labelledby="events-upcoming">
                <div className="ds-sec-head">
                  <div className="ds-stack ds-g16">
                    <h2 id="events-upcoming" className="ds-h3" lang={lang("events.upcoming")}>
                      {text.upcoming}
                    </h2>
                  </div>
                </div>
                {upcoming.length > 0 ? (
                  <div>
                    {upcoming.map((event) => (
                      <EventRow key={event.id} event={rowOf(event)} locale={locale} />
                    ))}
                  </div>
                ) : filtered ? (
                  <p className="ds-p ds-muted" lang={lang("events.upcomingNoMatch")}>
                    {text.upcomingNoMatch}
                  </p>
                ) : (
                  <div className="ds-soon">
                    <span className="ds-ring">
                      <CalendarDays aria-hidden="true" className="ds-ic" />
                    </span>
                    <div className="ds-stack ds-g8">
                      <h3 className="ds-h4" lang={lang("events.soonTitle")}>
                        {text.soonTitle}
                      </h3>
                      <p className="ds-p ds-muted" lang={lang("events.soonText")}>
                        {text.soonText}
                      </p>
                    </div>
                    <Link className="ds-btn is-pri" href={localizeHref("/newsletter", locale)} lang={lang("events.soonAction")}>
                      {text.soonAction}
                      <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                    </Link>
                  </div>
                )}
                {upcoming.length < upcomingTotal ? (
                  <p className="ds-meta ds-list-foot" lang={lang("events.upcomingCap")}>
                    {fill(text.upcomingCap, { shown: count(upcoming.length), count: count(upcomingTotal) })}
                  </p>
                ) : null}
              </section>

              {pastTotal > 0 ? (
                <section className="ds-events-past" aria-labelledby="events-past">
                  <div className="ds-sec-head">
                    <div className="ds-stack ds-g16">
                      <h2 id="events-past" className="ds-h3" lang={lang("events.past")}>
                        {text.past}
                      </h2>
                    </div>
                    {features.gallery ? (
                      <Link className="ds-btn is-gho" href={localizeHref("/gallery", locale)} lang={lang("events.albums")}>
                        {text.albums}
                      </Link>
                    ) : null}
                  </div>
                  {pastEnd ? (
                    <EmptyNote
                      icon={CalendarDays}
                      headingLevel={3}
                      title={fill(text.pastEndTitle, { page: count(page) })}
              titleLang={lang("events.pastEndTitle")}
                      action={
                        <Link className="ds-btn is-gho" href={localizeHref(listHref(year, range, tag), locale)} lang={lang("events.firstPage")}>
                          {text.firstPage}
                        </Link>
                      }
                    />
                  ) : (
                    <>
                      <div>
                        {past.map((event) => (
                          <EventRow key={event.id} event={rowOf(event)} locale={locale} />
                        ))}
                      </div>
                      <p
                        className="ds-meta ds-list-foot"
                        role="status"
                        lang={lang(past.length === pastTotal ? "events.showingAll" : "events.showingRange")}
                      >
                        {pastLine}
                      </p>
                      {pastPages > 1 ? (
                        <Pager
                          page={page}
                          totalPages={pastPages}
                          href={(target) => localizeHref(listHref(year, range, tag, target), locale)}
                          strings={{
                            pages: listing.pages,
                            previous: listing.previous,
                            next: listing.next,
                            page: (target) => fill(listing.page, { page: count(target) }),
                            number: count,
                            lang: lang("shared.listing.pages")
                          }}
                        />
                      ) : null}
                    </>
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
