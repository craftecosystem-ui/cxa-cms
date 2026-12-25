import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { CENTRE_TIME_ZONE } from "@/components/site/EventDateBlock";
import { dateFormat, fill, formatCount, plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { liveStatusWhere } from "@/lib/content";
import { coverOr, firstCover, galleryCover } from "@/lib/media/fallback";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import type { MediaLike } from "@/lib/media/url";
import type { SearchResult } from "@/lib/search/query";

export interface ResultThumb {
  media: MediaLike;
  picture: Picture | null;
}

export interface ResultRowData {
  key: string;
  entityType: string;
  url: string;
  title: string;
  text: string | null;
  meta: string | null;
  translated: boolean;
  highlight: boolean;
  thumb: ResultThumb | null;
}

interface Covered {
  id: string;
  coverId: string | null;
  framing: ScreenFraming | null;
  cover: MediaLike | null;
}

const framingOf = (value: unknown) => (value ?? null) as ScreenFraming | null;

const PUBLICATION_PROJECTS = 4;

function toCovered(row: { id: string; coverId: string | null; coverScreens: unknown; cover: MediaLike | null }): Covered {
  return { id: row.id, coverId: row.coverId, framing: framingOf(row.coverScreens), cover: row.cover };
}

function idsOf(results: readonly SearchResult[], type: string): string[] {
  return results.filter((result) => result.entityType === type).map((result) => result.entityId);
}

async function covers(results: readonly SearchResult[]) {
  const ids = (type: string) => idsOf(results, type);
  const none = Promise.resolve([] as Covered[]);
  const eventIds = ids("event");
  const albumIds = ids("album");
  const [events, posts, albums, areas, projects, crafts, people, publications] = await Promise.all([
    eventIds.length > 0
      ? db.orm.public.CoeEvent.where((row) => row.id.in(eventIds))
          .select("id", "coverId", "coverScreens", "startsAt", "endsAt", "venue")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .all()
          .toArray()
      : Promise.resolve([]),
    ids("post").length > 0
      ? db.orm.public.Post.where((row) => row.id.in(ids("post")))
          .select("id", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .all()
          .toArray()
          .then((rows) => rows.map((row) => ({ id: row.id, coverId: row.coverId, framing: framingOf(row.coverScreens), cover: row.cover })))
      : none,
    albumIds.length > 0
      ? db.orm.public.GalleryAlbum.where((row) => row.id.in(albumIds))
          .select("id", "coverId", "coverScreens", "happenedOn")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .include("items", (items) =>
            items.combine({
              first: items
                .where((row) => row.asset.some({ kind: "IMAGE", deletedAt: null }))
                .orderBy([(row) => row.position.asc(), (row) => row.assetId.asc()])
                .limit(1)
                .select("assetId", "assetScreens")
                .include("asset", (asset) => asset.with(MEDIA_IMAGE)),
              total: items.count()
            })
          )
          .all()
          .toArray()
          .then((rows) =>
            rows.map((row) => ({ ...coverOr(row, galleryCover(row.items.first)), items: row.items.total }))
          )
      : Promise.resolve([]),
    ids("research-area").length > 0
      ? db.orm.public.ResearchArea.where((row) => row.id.in(ids("research-area")))
          .select("id", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .all()
          .toArray()
          .then((rows) => rows.map((row) => ({ id: row.id, coverId: row.coverId, framing: framingOf(row.coverScreens), cover: row.cover })))
      : none,
    ids("project").length > 0
      ? db.orm.public.Project.where((row) => row.id.in(ids("project")))
          .select("id", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .include("media", (media) =>
            media
              .where((row) => row.asset.some({ kind: "IMAGE", deletedAt: null }))
              .orderBy([(row) => row.position.asc(), (row) => row.assetId.asc()])
              .limit(1)
              .select("assetId", "assetScreens")
              .include("asset", (asset) => asset.with(MEDIA_IMAGE))
          )
          .include("researchArea", (area) => area.select("coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_IMAGE)))
          .all()
          .toArray()
          .then((rows) => rows.map((row) => coverOr(row, galleryCover(row.media), row.researchArea)).map(toCovered))
      : none,
    ids("craft").length > 0
      ? db.orm.public.Craft.where((row) => row.id.in(ids("craft")))
          .select("id", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .include("media", (media) =>
            media
              .where((row) => row.asset.some({ kind: "IMAGE", deletedAt: null }))
              .orderBy([(row) => row.position.asc(), (row) => row.assetId.asc()])
              .limit(1)
              .select("assetId", "assetScreens")
              .include("asset", (asset) => asset.with(MEDIA_IMAGE))
          )
          .all()
          .toArray()
          .then((rows) => rows.map((row) => coverOr(row, galleryCover(row.media))).map(toCovered))
      : none,
    ids("person").length > 0
      ? db.orm.public.Person.where((row) => row.id.in(ids("person")))
          .select("id", "photoId", "photoScreens")
          .include("photo", (photo) => photo.with(MEDIA_IMAGE))
          .all()
          .toArray()
          .then((rows) => rows.map((row) => ({ id: row.id, coverId: row.photoId, framing: framingOf(row.photoScreens), cover: row.photo })))
      : none,
    ids("publication").length > 0
      ? db.orm.public.Publication.where((row) => row.id.in(ids("publication")))
          .select("id")
          .include("projects", (projects) =>
            projects
              .where(liveStatusWhere())
              .orderBy([(row) => row.sortOrder.asc(), (row) => row.id.asc()])
              .limit(PUBLICATION_PROJECTS)
              .select("coverId", "coverScreens")
              .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          )
          .include("researchArea", (area) => area.select("coverId", "coverScreens").include("cover", (cover) => cover.with(MEDIA_IMAGE)))
          .all()
          .toArray()
          .then((rows) => rows.map((row) => toCovered({ id: row.id, ...firstCover(...row.projects, row.researchArea) })))
      : none
  ]);

  const covered: [string, Covered][] = [
    ...events.map((row) => ["event", { id: row.id, coverId: row.coverId, framing: framingOf(row.coverScreens), cover: row.cover }] as [string, Covered]),
    ...posts.map((row) => ["post", row] as [string, Covered]),
    ...albums.map((row) => ["album", { id: row.id, coverId: row.coverId, framing: framingOf(row.coverScreens), cover: row.cover }] as [string, Covered]),
    ...areas.map((row) => ["research-area", row] as [string, Covered]),
    ...projects.map((row) => ["project", row] as [string, Covered]),
    ...crafts.map((row) => ["craft", row] as [string, Covered]),
    ...people.map((row) => ["person", row] as [string, Covered]),
    ...publications.map((row) => ["publication", row] as [string, Covered])
  ];
  const framingMedia = await framingAssets(...covered.map(([, row]) => row.framing));
  const thumbs = new Map<string, ResultThumb>();
  for (const [type, row] of covered) {
    if (!row.cover || !row.coverId) continue;
    thumbs.set(`${type}:${row.id}`, {
      media: row.cover,
      picture: pictureFromMap(row.coverId, row.framing, withBaseAsset(framingMedia, row.coverId, row.cover))
    });
  }
  return { thumbs, events, albums };
}

function eventMeta(locale: Locale, event: { startsAt: Date; endsAt: Date | null; venue: string | null }): string {
  const format = dateFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: CENTRE_TIME_ZONE
  });
  const when = event.endsAt && event.endsAt > event.startsAt ? format.formatRange(event.startsAt, event.endsAt) : format.format(event.startsAt);
  return event.venue ? `${when} · ${event.venue}` : when;
}

function albumMeta(locale: Locale, album: { happenedOn: Date | null; items: number }): string | null {
  const parts: string[] = [];
  if (album.happenedOn) {
    parts.push(
      dateFormat(locale, { month: "long", year: "numeric", timeZone: CENTRE_TIME_ZONE }).format(
        album.happenedOn
      )
    );
  }
  if (album.items > 0) parts.push(plural(locale, getMessages().search.photographs, album.items));
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function queryTerms(query: string): string[] {
  return [
    ...new Set(
      query
        .replace(/["“”]/g, " ")
        .split(/\s+/)
        .map((word) => word.replace(/^-/, "").replace(/[^\p{L}\p{N}]+$/u, "").replace(/^[^\p{L}\p{N}]+/u, ""))
        .filter((word) => word.length >= 2 && word.toLowerCase() !== "or")
    )
  ];
}

function mentions(text: string, terms: readonly string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((term) => lower.includes(term.toLowerCase()));
}

function trimTo(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).trimEnd()} …`;
}

function fragmentText(snippet: string): string {
  const body = snippet.trim();
  return /[.!?…]$/.test(body) ? `… ${body}` : `… ${body} …`;
}

export async function resultRows(locale: Locale, query: string, results: readonly SearchResult[]): Promise<ResultRowData[]> {
  const terms = queryTerms(query);
  const [{ thumbs, events, albums }, translations] = await Promise.all([
    covers(results),
    translateRecords(
      locale,
      results.map((result) => ({ title: result.title, summary: result.summary ?? "" })),
      ["title", "summary"]
    )
  ]);
  const eventsById = new Map(events.map((row) => [row.id, row]));
  const albumsById = new Map(albums.map((row) => [row.id, row]));
  return results.map((result, index) => {
    const translation = translations[index];
    const translated = locale !== "en" && (translation?.translated ?? false);
    const summary = result.summary?.trim() ?? "";
    const text = translated
      ? translation?.value.summary || null
      : summary && mentions(summary, terms)
        ? trimTo(summary, 220)
        : result.snippet && result.snippet.trim()
          ? summary && result.snippet.trim().startsWith(summary.slice(0, 24))
            ? trimTo(result.snippet.trim(), 220)
            : fragmentText(result.snippet)
          : summary
            ? trimTo(summary, 220)
            : null;
    const event = result.entityType === "event" ? eventsById.get(result.entityId) : undefined;
    const album = result.entityType === "album" ? albumsById.get(result.entityId) : undefined;
    return {
      key: result.id,
      entityType: result.entityType,
      url: result.url,
      title: translated ? (translation?.value.title ?? result.title) : result.title,
      text,
      meta: event ? eventMeta(locale, event) : album ? albumMeta(locale, album) : null,
      translated,
      highlight: !translated,
      thumb: thumbs.get(`${result.entityType}:${result.entityId}`) ?? null
    };
  });
}

export function resultsLine(locale: Locale, count: number, query: string): string {
  return plural(locale, getMessages().search.results, count, { query });
}

export function showingLine(locale: Locale, shown: number, total: number): string {
  const text = getMessages().search;
  return shown >= total
    ? plural(locale, text.showingAll, total)
    : fill(text.showingFirst, { shown: formatCount(locale, shown), count: formatCount(locale, total) });
}
