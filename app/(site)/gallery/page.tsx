import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { and, type CollectionRowOf } from "@prisma/orm-postgres/orm-client";
import { ArrowRight, Images, Play } from "lucide-react";

import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar, type ToolbarGroup } from "@/components/site/ds/ListToolbar";
import { listToolbarStrings } from "@/components/site/ds/toolbar-strings";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { Pager } from "@/components/site/ds/Pager";
import { MediaImage } from "@/components/ui/MediaImage";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { loadTranslations, recordSources, translateRecord } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount, plural } from "@/lib/i18n/format";
import { lineSources, maybeLine, pictureIn, pictureSources, picturesIn } from "@/lib/i18n/lines";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import type { MediaLike } from "@/lib/media/url";
import { isVideoObjectKey } from "@/lib/media/video";
import { prerenderSafe } from "@/lib/prerender";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { hasTimeRange, parseTimeRange, rangeBounds, timeParams, yearTally, type TimeRange } from "@/lib/time-range";

const PAGE_SIZE = 12;
const MOSAIC_ITEMS = 6;
const EAGER_CARDS = 3;

const albumCardSelect = db.orm.public.GalleryAlbum.fragment((albums) =>
  albums
    .select("id", "slug", "title", "description", "category", "location", "happenedOn", "coverId", "coverScreens", "spineId", "spineScreens")
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("spine", (spine) => spine.with(MEDIA_IMAGE))
    .include("items", (items) =>
      items
        .orderBy((item) => item.position.asc())
        .limit(MOSAIC_ITEMS)
        .select("id", "assetId", "assetScreens")
        .include("asset", (asset) => asset.with(MEDIA_IMAGE))
    )
);

type AlbumCard = CollectionRowOf<ReturnType<typeof albumCardSelect>>;
type SearchParams = Record<string, string | string[] | undefined>;

interface Tile {
  key: string;
  media: MediaLike;
  picture: Picture | null;
}

function framingOf(value: JsonValue | null | undefined): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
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

function listHref(type: string | null, year: string | null, range: TimeRange, page = 1): string {
  const params = new URLSearchParams();
  if (type) params.set("category", type);
  for (const [key, value] of Object.entries(timeParams(year, range))) params.set(key, value);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query.length > 0 ? `/gallery?${query}` : "/gallery";
}

function albumMonth(locale: Locale, value: Date | null): string | null {
  if (!value || Number.isNaN(value.getTime())) return null;
  return dateFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(value);
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const text = getMessages().gallery;
  const type = one(params.category);
  const range = parseTimeRange(params);
  const year = hasTimeRange(range) ? null : one(params.year);
  const page = pageFrom(params.page);
  const typeName = type ? maybeLine(await loadTranslations(getRequestLocale(), lineSources([type])), type)?.text : null;

  return pageMetadata({
    title: typeName ? fill(text.metaTitleType, { name: typeName }) : page > 1 ? fill(text.metaTitlePage, { page }) : text.metaTitle,
    description: text.metaDescription,
    path: page > 1 ? `/gallery?page=${page}` : "/gallery",
    noIndex: type !== null || year !== null || hasTimeRange(range),
    keywords: ["photographs", "albums", "film", "workshops"]
  });
}

export default async function GalleryIndexPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const type = one(params.category);
  const range = parseTimeRange(params);
  const ranged = hasTimeRange(range);
  const year = ranged ? null : one(params.year);
  const page = pageFrom(params.page);
  const filtered = type !== null || year !== null || ranged;

  const features = await getSettingCached("features");
  if (!features.gallery) notFound();

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.gallery;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const record = voiceOf(locale, true);
  const yearNumber = year ? Number.parseInt(year, 10) : Number.NaN;
  const bounds = rangeBounds(range, null);

  const listed = db.orm.public.GalleryAlbum.where(liveStatusWhere())
    .with((albums) => type !== null && albums.where({ category: type }))
    .with(
      (albums) =>
        Number.isFinite(yearNumber) &&
        albums.where((album) =>
          and(
            album.happenedOn.gte(new Date(Date.UTC(yearNumber, 0, 1))),
            album.happenedOn.lt(new Date(Date.UTC(yearNumber + 1, 0, 1)))
          )
        )
    )
    .with((albums) => bounds.gte !== null && albums.where((album) => album.happenedOn.gte(bounds.gte as Date)))
    .with((albums) => bounds.lt !== null && albums.where((album) => album.happenedOn.lt(bounds.lt as Date)));

  const [total, albums, calendar, lead] = await prerenderSafe(
    "gallery",
    () =>
      Promise.all([
        listed.aggregate((rows) => ({ n: rows.count() })).then(({ n }) => n),
        listed
          .orderBy([
            (album) => album.happenedOn.desc({ nulls: "last" }),
            (album) => album.sortOrder.asc(),
            (album) => album.title.asc()
          ])
          .offset((page - 1) * PAGE_SIZE)
          .limit(PAGE_SIZE)
          .with(albumCardSelect)
          .all(),
        db.orm.public.GalleryAlbum.where(liveStatusWhere()).select("id", "category", "happenedOn").all(),
        db.orm.public.GalleryAlbum.where(liveStatusWhere())
          .where((album) => album.coverId.isNotNull())
          .orderBy([(album) => album.happenedOn.desc({ nulls: "last" }), (album) => album.sortOrder.asc()])
          .select("title", "happenedOn", "coverId", "coverScreens")
          .include("cover", (cover) => cover.with(MEDIA_IMAGE))
          .first()
      ]),
    [0, [], [], null]
  );

  const itemCounts = albums.length
    ? await db.orm.public.GalleryItem.where((item) => item.albumId.in(albums.map((album) => album.id)))
        .select("albumId", "assetId", "assetScreens")
        .include("asset", (asset) => asset.select("objectKey"))
        .all()
    : [];
  const tally = new Map<string, { stills: number; films: number }>();
  for (const item of itemCounts) {
    const entry = tally.get(item.albumId) ?? { stills: 0, films: 0 };
    if (item.asset && isVideoObjectKey(item.asset.objectKey)) entry.films += 1;
    else entry.stills += 1;
    tally.set(item.albumId, entry);
  }

  const framings = albums.flatMap((album) => [
    framingOf(album.coverScreens),
    framingOf(album.spineScreens),
    ...album.items.map((item) => framingOf(item.assetScreens))
  ]);
  const [alternates, book] = await Promise.all([
    framingAssets(framingOf(lead?.coverScreens), ...framings).then((framed) => picturesIn(locale, framed)),
    loadTranslations(locale, [
      ...recordSources(albums, RECORD_FIELDS.galleryAlbum),
      ...pictureSources([lead?.cover, ...albums.flatMap((album) => [album.cover, album.spine, ...album.items.map((item) => item.asset)])]),
      ...lineSources(albums.map((album) => album.location)),
      ...lineSources(calendar.map((album) => album.category)),
      ...recordSources(lead ? [lead] : [], ["title"])
    ])
  ]);
  const leadTitle = lead ? translateRecord(book, lead, ["title"]) : null;

  const tilesOf = (album: AlbumCard): Tile[] => {
    const tiles: Tile[] = [];
    const seen = new Set<string>();
    const push = (id: string | null, media: MediaLike | null | undefined, framing: JsonValue | null | undefined) => {
      if (!id || !media || seen.has(id) || isVideoObjectKey(media.objectKey) || tiles.length >= 3) return;
      seen.add(id);
      const shown = pictureIn(book, media);
      tiles.push({ key: id, media: shown, picture: pictureFromMap(id, framingOf(framing), withBaseAsset(alternates, id, shown)) });
    };
    push(album.coverId, album.cover, album.coverScreens);
    push(album.spineId, album.spine, album.spineScreens);
    for (const item of album.items) push(item.assetId, item.asset, item.assetScreens);
    return tiles;
  };

  const typeCounts = new Map<string, number>();
  for (const album of calendar) {
    const name = album.category?.trim();
    if (name) typeCounts.set(name, (typeCounts.get(name) ?? 0) + 1);
  }
  const types = [...typeCounts.keys()].sort((a, b) => a.localeCompare(b));
  const yearCounts = yearTally(
    calendar.map((album) => album.happenedOn),
    null
  );

  const groups: ToolbarGroup[] = [];
  if (types.length > 1) {
    groups.push({
      name: "category",
      label: text.filters.type,
      labelLang: lang("gallery.filters.type"),
      allLabel: text.filters.all,
      allLang: lang("gallery.filters.all"),
      allCount: calendar.length,
      value: type,
      options: types.map((value) => {
        const name = maybeLine(book, value);
        return { value, label: name?.text ?? value, count: typeCounts.get(value) ?? 0, lang: name?.english ? record.lang : undefined };
      })
    });
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pastEnd = total > 0 && albums.length === 0;
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = first + albums.length - 1;
  const showing =
    albums.length === total
      ? plural(locale, text.showingAll, total, { count: count(total) })
      : fill(text.showingRange, { first: count(first), last: count(last), count: count(total) });
  const showingLine = (
    <p className="ds-meta" role="status" lang={lang(albums.length === total ? "gallery.showingAll" : "gallery.showingRange")}>
      {showing}
    </p>
  );

  const leadMonth = lead ? albumMonth(locale, lead.happenedOn) : null;

  return (
    <div className="ds-page">
      <StageHero
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: text.crumb, href: "/gallery" }
        ]}
        eyebrow={<span lang={lang("gallery.eyebrow")}>{text.eyebrow}</span>}
        title={<span lang={lang("gallery.title")}>{text.title}</span>}
        titleId="gallery-title"
        deck={<span lang={lang("gallery.deck")}>{text.deck}</span>}
        mandala="page"
        media={
          lead?.cover ? (
            <MediaFrame
              media={pictureIn(book, lead.cover)}
              picture={pictureFromMap(lead.coverId, framingOf(lead.coverScreens), withBaseAsset(alternates, lead.coverId, pictureIn(book, lead.cover)))}
              ratio="a43"
              credit={
                <span {...voiceOf(locale, !(leadTitle?.translated ?? true))}>
                  {leadMonth
                    ? fill(text.heroCaption, { title: leadTitle?.value.title ?? lead.title, month: leadMonth })
                    : (leadTitle?.value.title ?? lead.title)}
                </span>
              }
              sizes="(min-width: 1024px) 560px, 100vw"
              priority
            />
          ) : undefined
        }
      />

      <section className="ds-band" aria-labelledby="gallery-albums">
        <div className="ds-wrap">
          <h2 id="gallery-albums" className="ds-sr" lang={lang("gallery.listHeading")}>
            {text.listHeading}
          </h2>
          {groups.length > 0 || yearCounts.length > 0 ? (
            <ListToolbar
              id="gallery"
              action={localizeHref("/gallery", locale)}
              params={{ ...(type ? { category: type } : {}), ...timeParams(year, range), ...(page > 1 ? { page: String(page) } : {}) }}
              label={text.filters.label}
              formatCount={count}
              className="ds-gallery-tools"
              strings={listToolbarStrings(locale)}
              locale={locale}
              groups={groups}
              time={
                yearCounts.length > 0
                  ? {
                      years: yearCounts,
                      year: Number.isFinite(yearNumber) ? yearNumber : null,
                      from: range.from,
                      to: range.to
                    }
                  : undefined
              }
              extra={albums.length > 0 ? showingLine : undefined}
            />
          ) : null}

          {pastEnd ? (
            <EmptyNote
              icon={Images}
              title={fill(text.pastEndTitle, { page: count(page) })}
              titleLang={lang("gallery.pastEndTitle")}
              action={
                <Link className="ds-btn is-gho" href={localizeHref(listHref(type, year, range), locale)} lang={lang("gallery.firstPage")}>
                  {text.firstPage}
                </Link>
              }
            />
          ) : albums.length === 0 ? (
            <EmptyNote
              icon={Images}
              title={filtered ? text.noMatchTitle : text.emptyTitle}
              titleLang={lang(filtered ? "gallery.noMatchTitle" : "gallery.emptyTitle")}
              text={
                <span lang={lang(filtered ? "gallery.noMatchText" : "gallery.emptyText")}>
                  {filtered ? text.noMatchText : text.emptyText}
                </span>
              }
              action={
                filtered ? (
                  <Link className="ds-btn is-gho" href={localizeHref("/gallery", locale)} lang={lang("gallery.clear")}>
                    {text.clear}
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <ul className="ds-cols3 ds-g32 ds-album-grid">
                {albums.map((album, index) => {
                  const tiles = tilesOf(album);
                  const counts = tally.get(album.id) ?? { stills: 0, films: 0 };
                  const shown = translateRecord(book, album, RECORD_FIELDS.galleryAlbum);
                  const place = maybeLine(book, album.location);
                  const meta = [
                    albumMonth(locale, album.happenedOn),
                    place ? <span {...place.voice}>{place.text}</span> : null,
                    counts.stills > 0 ? plural(locale, text.photographs, counts.stills) : null,
                    counts.films > 0 ? plural(locale, text.films, counts.films) : null
                  ].filter((part) => part !== null);
                  return (
                    <li key={album.id}>
                      <Link className="ds-albumc" href={localizeHref(`/gallery/${album.slug}`, locale)}>
                        <div className="ds-rel">
                          {counts.films > 0 ? (
                            <span className="ds-badge is-gold ds-vbadge" lang={lang("gallery.video")}>
                              <Play aria-hidden="true" className="ds-ic is-sm" />
                              {text.video}
                            </span>
                          ) : null}
                          <div className={tiles.length >= 3 ? "ds-mosaic" : tiles.length === 2 ? "ds-mosaic is-two" : "ds-mosaic is-one"}>
                            {tiles.length > 0 ? (
                              tiles.map((tile, position) => (
                                <div key={tile.key} className="ds-media">
                                  <div className="absolute inset-0">
                                    <MediaImage
                                      media={tile.media}
                                      picture={tile.picture}
                                      alt=""
                                      aspect="none"
                                      rounded="none"
                                      sizes={
                                        position === 0 && tiles.length !== 2
                                          ? "(min-width: 701px) 260px, 66vw"
                                          : "(min-width: 701px) 130px, 33vw"
                                      }
                                      priority={index < EAGER_CARDS && position === 0}
                                      className="h-full w-full"
                                    />
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="ds-media ds-album-blank" aria-hidden="true">
                                <Images className="ds-ic" />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="ds-stack ds-g8">
                          <h3 className="ds-h3" {...voiceOf(locale, !shown.translated)}>
                            {shown.value.title}
                          </h3>
                          {meta.length > 0 ? (
                            <p className="ds-meta">
                              {meta.map((part, position) => (
                                <Fragment key={position}>
                                  {position > 0 ? " · " : null}
                                  {part}
                                </Fragment>
                              ))}
                            </p>
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {groups.length === 0 && yearCounts.length === 0 ? <div className="ds-list-foot">{showingLine}</div> : null}
              {pages > 1 ? (
                <Pager
                  page={page}
                  totalPages={pages}
                  href={(target) => localizeHref(listHref(type, year, range, target), locale)}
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
        </div>
      </section>

      <section className="ds-band is-tight is-tint">
        <div className="ds-wrap ds-row ds-between ds-wrapr ds-g24">
          <p className="ds-lead ds-credit-line" lang={lang("gallery.creditsLine")}>
            {text.creditsLine}
          </p>
          <Link className="ds-btn is-gho" href={localizeHref("/credits", locale)} lang={lang("gallery.creditsAction")}>
            {text.creditsAction}
            <ArrowRight aria-hidden="true" className="ds-ic ds-flip" />
          </Link>
        </div>
      </section>
    </div>
  );
}
