import "@/components/site/ds/design-system.css";

import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Images, MapPin } from "lucide-react";

import { VideoPlayer } from "@/components/sections/lazy-islands";
import { LightboxTrigger, MediaLightboxProvider, type LightboxItem } from "@/components/site/MediaLightbox";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ShareButtons } from "@/components/site/ds/ShareButtons";
import { MediaImage } from "@/components/ui/MediaImage";
import { leaveForMovedPage } from "@/lib/moved-page";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { listSources, loadTranslations, recordSources, translateList, translateRecord } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount, plural } from "@/lib/i18n/format";
import { lineSources, maybeLine } from "@/lib/i18n/lines";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf, type Voice } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE, MEDIA_IMAGE } from "@/lib/media/select";
import { publicObjectUrl } from "@/lib/media/url";
import { attachedFilmSettings, isVideoObjectKey } from "@/lib/media/video";
import { prerenderParams } from "@/lib/prerender";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";

export const revalidate = 600;

const PRERENDER_LIMIT = 200;
const EAGER_TILES = 2;
const WRAP = 1200;

const GROUP = ["m8x3", "m4x3", "m4x2", "m4x2", "m4x2", "m6x2", "m3x2", "m3x2"] as const;
type Span = (typeof GROUP)[number] | "m6x3" | "m12x3";
const TAILS: Readonly<Record<number, readonly Span[]>> = {
  0: [],
  1: ["m12x3"],
  2: ["m6x3", "m6x3"],
  3: ["m4x2", "m4x2", "m4x2"],
  4: ["m6x2", "m6x2", "m6x2", "m6x2"],
  5: ["m8x3", "m4x3", "m4x2", "m4x2", "m4x2"],
  6: ["m8x3", "m4x3", "m4x2", "m4x2", "m4x2", "m12x3"],
  7: ["m8x3", "m4x3", "m4x2", "m4x2", "m4x2", "m6x2", "m6x2"]
};
const COLUMNS: Readonly<Record<Span, number>> = { m8x3: 8, m4x3: 4, m4x2: 4, m6x2: 6, m3x2: 3, m6x3: 6, m12x3: 12 };
const PHONE_WIDE = new Set<Span>(["m8x3", "m6x3", "m12x3", "m6x2"]);

function spansFor(count: number): Span[] {
  const spans: Span[] = [];
  for (let group = 0; group < Math.floor(count / GROUP.length); group += 1) spans.push(...GROUP);
  spans.push(...(TAILS[count % GROUP.length] ?? []));
  return spans;
}

const KINDS = ["video", "panorama", "tour"] as const;
type Kind = (typeof KINDS)[number];

function kindOf(presentation: string): Kind | null {
  const value = presentation.trim().toLowerCase();
  return (KINDS as readonly string[]).includes(value) ? (value as Kind) : null;
}

const albumSelect = db.orm.public.GalleryAlbum.fragment((albums) =>
  albums
    .select("id", "slug", "title", "description", "category", "location", "credit", "happenedOn", "tags")
    .include("items", (items) =>
      items
        .orderBy((item) => item.position.asc())
        .select("id", "caption", "presentation", "assetId", "assetScreens")
        .include("asset", (asset) => asset.with(MEDIA_FIGURE))
    )
);

function albumDate(locale: Locale, value: Date | null): string | null {
  if (!value || Number.isNaN(value.getTime())) return null;
  return dateFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(value);
}

export async function generateStaticParams() {
  return prerenderParams("gallery/[slug]", async () => {
    const albums = await db.orm.public.GalleryAlbum.where(liveStatusWhere())
      .orderBy([(album) => album.happenedOn.desc({ nulls: "last" }), (album) => album.title.asc()])
      .limit(PRERENDER_LIMIT)
      .select("slug")
      .all();
    return albums.map((album) => ({ slug: album.slug }));
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const locale = getRequestLocale();
  const text = getMessages().gallery;

  const album = await db.orm.public.GalleryAlbum.where({ slug, ...liveStatusWhere() })
    .select("title", "description", "location", "happenedOn", "publishedAt", "updatedAt", "coverId", "coverScreens")
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .include("items", (items) => items.select("id").include("asset", (asset) => asset.select("objectKey")))
    .first();

  if (!album) {
    return pageMetadata({ title: text.album.notFound, path: `/gallery/${slug}`, noIndex: true });
  }
  const book = await loadTranslations(locale, [
    ...recordSources([album], RECORD_FIELDS.galleryAlbum),
    ...lineSources([album.location])
  ]);
  const shown = translateRecord(book, album, RECORD_FIELDS.galleryAlbum);
  const title = shown.value.title;

  const films = album.items.filter((item) => item.asset !== null && isVideoObjectKey(item.asset.objectKey)).length;
  const stills = album.items.length - films;
  const counted = [
    stills > 0 ? plural(locale, text.photographs, stills) : null,
    films > 0 ? plural(locale, text.films, films) : null
  ]
    .filter((part): part is string => part !== null)
    .join(", ");
  const description =
    shown.value.description?.trim() ||
    [counted ? fill(text.album.metaDescription, { counted, title }) : title, maybeLine(book, album.location)?.text ?? null, albumDate(locale, album.happenedOn)]
      .filter((part): part is string => typeof part === "string" && part.length > 0)
      .join(" · ");

  return pageMetadata({
    title,
    description,
    path: `/gallery/${slug}`,
    recordInLanguage: shown.translated,
    image: album.cover,
    type: "article",
    publishedTime: album.publishedAt,
    modifiedTime: album.updatedAt
  });
}

export default async function GalleryAlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const features = await getSettingCached("features");
  if (!features.gallery) notFound();

  const found = await db.orm.public.GalleryAlbum.where({ slug, ...liveStatusWhere() }).with(albumSelect).first();
  if (!found) return leaveForMovedPage(`gallery/${slug}`);

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.gallery;
  const words = text.album;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);

  const album = {
    ...found,
    tags: (found.tags ?? []).filter((tag): tag is string => tag !== null && tag.trim().length > 0),
    items: found.items.flatMap((item) => (item.asset ? [{ ...item, asset: item.asset }] : []))
  };
  const path = `/gallery/${album.slug}`;
  const when = albumDate(locale, album.happenedOn);

  const films = album.items.filter((item) => isVideoObjectKey(item.asset.objectKey));
  const stills = album.items.filter((item) => !isVideoObjectKey(item.asset.objectKey));

  const framings = stills.map((item) => (item.assetScreens ?? null) as unknown as ScreenFraming | null);
  const [alternates, book] = await Promise.all([
    framingAssets(...framings),
    loadTranslations(locale, [
      ...recordSources([album], RECORD_FIELDS.galleryAlbum),
      ...lineSources([album.category, album.location, album.credit]),
      ...listSources([album.tags]),
      ...lineSources(album.items.flatMap((item) => [item.caption, item.asset.caption, item.asset.altText]))
    ])
  ]);
  const shown = translateRecord(book, album, RECORD_FIELDS.galleryAlbum);
  const record = voiceOf(locale, !shown.translated);
  const title = shown.value.title;
  const description = shown.value.description?.trim() || null;
  const category = maybeLine(book, album.category);
  const location = maybeLine(book, album.location);
  const credit = maybeLine(book, album.credit);
  const tags = translateList(book, album.tags);
  const tagVoice = voiceOf(locale, !tags.translated);
  const names = voiceOf(locale, true);
  const lineOf = (...values: (string | null | undefined)[]) => maybeLine(book, values.find((value) => value?.trim()));
  const pictures = stills.map((item, index) =>
    pictureFromMap(item.assetId, framings[index] ?? null, withBaseAsset(alternates, item.assetId, item.asset))
  );

  const lightbox: LightboxItem[] = stills.map((item) => {
    const caption = lineOf(item.caption, item.asset.caption, item.asset.altText);
    return {
      id: item.id,
      objectKey: item.asset.objectKey,
      width: item.asset.width,
      height: item.asset.height,
      altText: lineOf(item.asset.altText)?.text ?? item.asset.altText,
      blurDataUrl: item.asset.blurDataUrl,
      cropX: item.asset.cropX ?? null,
      cropY: item.asset.cropY ?? null,
      cropWidth: item.asset.cropWidth ?? null,
      cropHeight: item.asset.cropHeight ?? null,
      variants: item.asset.variants,
      caption: caption?.text ?? null,
      captionLang: caption?.english ? "en" : undefined,
      credit: item.asset.credit?.trim() || credit?.text || null
    };
  });

  const spans = spansFor(stills.length);
  const counted = [
    stills.length > 0 ? plural(locale, text.photographs, stills.length) : null,
    films.length > 0 ? plural(locale, text.films, films.length) : null
  ].filter((part): part is string => part !== null);

  const facts: { term: string; key: MessageKey; value: string; voice?: Voice }[] = [];
  if (category) facts.push({ term: words.collection, key: "gallery.album.collection", value: category.text, voice: category.voice });
  if (location) facts.push({ term: words.place, key: "gallery.album.place", value: location.text, voice: location.voice });
  if (when) facts.push({ term: words.date, key: "gallery.album.date", value: when });
  if (stills.length > 0) facts.push({ term: words.photographs, key: "gallery.album.photographs", value: count(stills.length) });
  if (films.length > 0) facts.push({ term: words.filmsCount, key: "gallery.album.filmsCount", value: count(films.length) });
  if (credit) facts.push({ term: words.credit, key: "gallery.album.credit", value: credit.text, voice: credit.voice });

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="album-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/gallery" },
              { name: title, href: path, lang: record.lang }
            ]}
          />
          <div className="ds-stack ds-g20">
            {category ? (
              <p className="ds-eyebrow" {...category.voice}>
                {category.text}
              </p>
            ) : (
              <p className="ds-eyebrow" lang={lang("gallery.album.eyebrow")}>
                {words.eyebrow}
              </p>
            )}
            <h1 id="album-title" className="ds-h1 ds-measure-wide" {...record}>
              {title}
            </h1>
            {description ? (
              <p className="ds-deck" {...record}>
                {description}
              </p>
            ) : null}
          </div>
          <p className="ds-meta ds-row ds-g12 ds-wrapr ds-album-meta">
            {when && album.happenedOn ? (
              <span className="ds-row ds-g8">
                <CalendarDays aria-hidden="true" className="ds-ic is-sm" />
                <time dateTime={album.happenedOn.toISOString().slice(0, 10)}>{when}</time>
              </span>
            ) : null}
            {location ? (
              <span className="ds-row ds-g8">
                <MapPin aria-hidden="true" className="ds-ic is-sm" />
                <span {...location.voice}>{location.text}</span>
              </span>
            ) : null}
            {counted.length > 0 ? (
              <span className="ds-row ds-g8">
                <Images aria-hidden="true" className="ds-ic is-sm" />
                {counted.join(" · ")}
              </span>
            ) : null}
          </p>
        </div>
      </section>

      <section className="ds-band ds-album-band" aria-labelledby="album-photographs">
        <div className="ds-wrap">
          <h2 id="album-photographs" className="ds-sr" lang={lang("gallery.album.photographsOf")}>
            {fill(words.photographsOf, { title })}
          </h2>

          {album.items.length === 0 ? (
            <EmptyNote
              icon={Images}
              title={words.emptyTitle}
              titleLang={lang("gallery.album.emptyTitle")}
              text={<span lang={lang("gallery.album.emptyText")}>{words.emptyText}</span>}
            />
          ) : null}

          {stills.length > 0 ? (
            <MediaLightboxProvider
              items={lightbox}
              label={title}
              strings={{ ...messages.shared.lightbox, lang: lang("shared.lightbox.viewer") }}
            >
              <ul className="ds-masonry">
                {stills.map((item, index) => {
                  const span = spans[index] ?? "m4x2";
                  const kind = kindOf(item.presentation);
                  const described = lineOf(item.asset.altText, item.caption, item.asset.caption)?.text ?? "";
                  const label = described
                    ? fill(words.openImageDescribed, { n: count(index + 1), count: count(stills.length), text: described })
                    : fill(words.openImage, { n: count(index + 1), count: count(stills.length) });
                  const alt =
                    lineOf(item.asset.altText)?.text ||
                    (kind
                      ? fill(words.stillAlt, { kind: words.kinds[kind].toLowerCase(), title })
                      : fill(words.photoAlt, { title }));
                  return (
                    <li key={item.id} className={`ds-tile-b ds-${span}`}>
                      <div className="ds-media">
                        <div className="absolute inset-0">
                          <MediaImage
                            media={item.asset}
                            picture={pictures[index] ?? null}
                            alt={alt}
                            aspect="none"
                            rounded="none"
                            sizes={`(min-width: 701px) ${Math.round((COLUMNS[span] / 12) * WRAP)}px, ${PHONE_WIDE.has(span) ? "100vw" : "50vw"}`}
                            priority={index < EAGER_TILES}
                            className="h-full w-full"
                          />
                        </div>
                        {kind ? (
                          <span className="ds-badge is-gold ds-vbadge" lang={lang(`gallery.album.kinds.${kind}`)}>
                            {words.kinds[kind]}
                          </span>
                        ) : null}
                      </div>
                      <LightboxTrigger index={index} label={label} className="ds-tile-open" />
                    </li>
                  );
                })}
              </ul>
            </MediaLightboxProvider>
          ) : null}

          {films.length > 0 ? (
            <section className={stills.length > 0 ? "ds-album-films is-after" : "ds-album-films"} aria-labelledby="album-films">
              <h2 id="album-films" className="ds-h3" lang={lang("gallery.album.films")}>
                {words.films}
              </h2>
              <div className="ds-grid is-top">
                {films.map((item, index) => {
                  const described = lineOf(item.asset.altText, item.caption, item.asset.caption)?.text ?? "";
                  const note = maybeLine(book, item.caption);
                  const filmCredit = item.asset.credit?.trim() || null;
                  return (
                    <div key={item.id} className={films.length === 1 ? "ds-c8" : "ds-c6"}>
                      <VideoPlayer
                        src={publicObjectUrl(item.asset.objectKey)}
                        title={
                          described ||
                          (films.length === 1
                            ? fill(words.filmOne, { title })
                            : fill(words.filmOf, { n: count(index + 1), count: count(films.length), title }))
                        }
                        settings={attachedFilmSettings()}
                      />
                      {note || filmCredit ? (
                        <p className="ds-meta ds-film-note">
                          {note ? <span {...note.voice}>{note.text}</span> : null}
                          {note && filmCredit ? " · " : null}
                          {filmCredit ? <span {...names}>{filmCredit}</span> : null}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <div className="ds-grid is-top ds-album-foot">
            <div className="ds-c5 ds-card ds-pad ds-stack ds-g16">
              <h2 className="ds-eyebrow" lang={lang("gallery.album.about")}>
                {words.about}
              </h2>
              {facts.length > 0 ? (
                <dl className="ds-kv">
                  {facts.map((fact) => (
                    <Fragment key={fact.key}>
                      <dt lang={lang(fact.key)}>{fact.term}</dt>
                      <dd {...(fact.voice ?? {})}>{fact.value}</dd>
                    </Fragment>
                  ))}
                </dl>
              ) : null}
              {tags.value.length > 0 ? (
                <div className="ds-stack ds-g8">
                  <span className="ds-label" lang={lang("gallery.album.tags")}>
                    {words.tags}
                  </span>
                  <ul className="ds-row ds-g8 ds-wrapr ds-tag-list">
                    {tags.value.map((tag) => (
                      <li key={tag} className="ds-badge is-line" {...tagVoice}>
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <div className="ds-c7 ds-stack ds-g24 ds-album-side">
              <ShareButtons
                url={absoluteUrl(path)}
                title={title}
                text={description || counted.join(" · ") || title}
                headingId="album-share"
                strings={{ ...messages.shared.share, lang: lang("shared.share.heading") }}
              />
              <Link className="ds-lnk" href={localizeHref("/gallery", locale)} lang={lang("gallery.album.allAlbums")}>
                <ChevronLeft aria-hidden="true" className="ds-ic is-sm ds-flip" />
                {words.allAlbums}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
