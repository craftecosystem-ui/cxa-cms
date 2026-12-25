import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { CalendarPlus, MapPin } from "lucide-react";

import { RichText } from "@/components/RichText";
import { VideoPlayer } from "@/components/sections/lazy-islands";
import {
  eventPhase,
  formatCentreDate,
  formatCentreTimeWithZone
} from "@/components/site/EventDateBlock";
import { EventRegistration, type RegistrationState } from "@/components/site/EventRegistration";
import { LightboxTrigger, MediaLightboxProvider, type LightboxItem } from "@/components/site/MediaLightbox";
import { eventDateParts } from "@/components/site/ds/eventDates";
import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { StageHero } from "@/components/site/ds/NightStage";
import { ShareButtons } from "@/components/site/ds/ShareButtons";
import { MediaImage } from "@/components/ui/MediaImage";
import { authMailInfo } from "@/lib/auth/auth-mail";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import {
  loadTranslations,
  needsTranslation,
  recordSources,
  translateRecord,
  translateRecords,
  type TranslationBook
} from "@/lib/i18n/content";
import { descriptionSources, readDescription, translateDescription } from "@/lib/i18n/descriptions";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, formatCount, plural } from "@/lib/i18n/format";
import { localeDir, localeTag, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { richTextStrings, voiceOf } from "@/lib/i18n/voice";
import { eventCalendarHref } from "@/lib/ical";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_FIGURE, MEDIA_IMAGE } from "@/lib/media/select";
import { ogImageUrl, publicObjectUrl } from "@/lib/media/url";
import { attachedFilmSettings, isVideoObjectKey } from "@/lib/media/video";
import { prerenderParams } from "@/lib/prerender";
import { isEmptyRichText, richTextExcerpt } from "@/lib/richtext";
import { absoluteUrl, eventJsonLd, pageMetadata, serializeJsonLd } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";

export const revalidate = 300;

const PRERENDER_LIMIT = 300;

const eventSelect = db.orm.public.CoeEvent.fragment((events) =>
  events
    .select(
      "id",
      "slug",
      "title",
      "subtitle",
      "summary",
      "body",
      "mode",
      "venue",
      "address",
      "latitude",
      "longitude",
      "onlineUrl",
      "startsAt",
      "endsAt",
      "registrationUrl",
      "registrationOpensAt",
      "registrationClosesAt",
      "capacity",
      "isRegistrationOpen",
      "publishedAt",
      "updatedAt",
      "coverId",
      "coverScreens"
    )
    .include("cover", (cover) => cover.with(MEDIA_FIGURE))
    .include("agenda", (agenda) =>
      agenda
        .orderBy([(item) => item.position.asc(), (item) => item.startsAt.asc()])
        .select("id", "title", "detail", "speaker", "startsAt", "endsAt")
    )
    .include("speakers", (speakers) =>
      speakers
        .orderBy((entry) => entry.position.asc())
        .select("role")
        .include("person", (person) =>
          person
            .select("id", "slug", "name", "designation", "department", "status", "isVisible", "deletedAt", "photoId", "photoScreens")
            .include("photo", (photo) => photo.with(MEDIA_IMAGE))
        )
    )
    .include("media", (media) =>
      media
        .orderBy((item) => item.position.asc())
        .select("assetId", "caption", "assetScreens")
        .include("asset", (asset) => asset.with(MEDIA_FIGURE))
    )
    .include("tags", (tags) => tags.orderBy((link) => link.tag.name.asc()).include("tag", (tag) => tag.select("slug", "name")))
);

function framingOf(value: JsonValue | null): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
}

/** A caption or a speaker's role: its translation, or its English marked so. */
function lineIn(locale: Locale, book: TranslationBook, english: string) {
  const text = needsTranslation(english) ? book.text(english) : english;
  return { text: text ?? english, english: text === null, voice: voiceOf(locale, text === null) };
}

function lineSources(values: readonly (string | null | undefined)[]) {
  return values.flatMap((value) => (value?.trim() ? [{ kind: "TEXT" as const, value }] : []));
}

const OCCUPYING_STATES = ["PENDING", "CONFIRMED", "ATTENDED"] as const;

export async function generateStaticParams() {
  return prerenderParams("events/[slug]", async () => {
    const events = await db.orm.public.CoeEvent.where(liveStatusWhere())
      .orderBy((event) => event.startsAt.desc())
      .limit(PRERENDER_LIMIT)
      .select("slug")
      .all();
    return events.map((event) => ({ slug: event.slug }));
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  const event = await db.orm.public.CoeEvent.where({ slug, ...liveStatusWhere() })
    .select("title", "subtitle", "summary", "body", "startsAt", "endsAt", "venue", "publishedAt", "updatedAt")
    .include("cover", (cover) => cover.with(MEDIA_IMAGE))
    .first();

  if (!event) {
    return pageMetadata({ title: getMessages().events.event.notFound, path: `/events/${slug}`, noIndex: true });
  }

  const locale = getRequestLocale();
  const english = readDescription(event.body);
  const book = await loadTranslations(locale, [...recordSources([event], RECORD_FIELDS.event), ...descriptionSources(english)]);
  const head = translateRecord(book, event, RECORD_FIELDS.event);
  const body = translateDescription(book, english);
  const shown = head.value;
  const dates = eventDateParts(locale, event.startsAt, event.endsAt);
  const description =
    shown.summary?.trim() ||
    shown.subtitle?.trim() ||
    richTextExcerpt(head.translated === body.translated ? body.value.body : head.translated ? null : english.body, 200) ||
    `${dates.rangeWithYear}${event.venue?.trim() ? ` · ${event.venue}` : ""}`;

  return pageMetadata({
    title: shown.title,
    description,
    path: `/events/${slug}`,
    recordInLanguage: head.translated,
    image: event.cover,
    type: "article",
    publishedTime: event.publishedAt,
    modifiedTime: event.updatedAt
  });
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [features, branding] = await Promise.all([getSettingCached("features"), getSettingCached("branding")]);
  if (!features.events) notFound();

  const found = await db.orm.public.CoeEvent.where({ slug, ...liveStatusWhere() }).with(eventSelect).first();
  if (!found) notFound();

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.events;
  const words = text.event;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);
  const names = voiceOf(locale, true);

  const english = readDescription(found.body);
  const event = {
    ...found,
    speakers: found.speakers.flatMap((entry) => (entry.person ? [{ ...entry, person: entry.person }] : [])),
    media: found.media.flatMap((item) => (item.asset ? [{ ...item, asset: item.asset }] : [])),
    tags: found.tags.flatMap((link) => (link.tag ? [link.tag] : []))
  };

  const now = new Date();
  const phase = eventPhase(event.startsAt, event.endsAt, now);
  const dates = eventDateParts(locale, event.startsAt, event.endsAt);
  const path = `/events/${event.slug}`;
  const coverFraming = framingOf(event.coverScreens);
  const speakerFramings = event.speakers.map((entry) => framingOf(entry.person.photoScreens));
  const stillRows = event.media.filter((item) => !isVideoObjectKey(item.asset.objectKey));
  const filmRows = event.media.filter((item) => isVideoObjectKey(item.asset.objectKey));
  const stillFramings = stillRows.map((item) => framingOf(item.assetScreens));

  const offersRegistration =
    event.isRegistrationOpen ||
    event.capacity !== null ||
    event.registrationOpensAt !== null ||
    event.registrationClosesAt !== null ||
    Boolean(event.registrationUrl?.trim());

  const [framingMedia, stillMedia, taken, speakerText, book] = await Promise.all([
    framingAssets(coverFraming, ...speakerFramings),
    framingAssets(...stillFramings),
    offersRegistration && event.capacity !== null
      ? db.orm.public.EventRegistration.where({ eventId: event.id })
          .where((registration) => registration.state.in([...OCCUPYING_STATES]))
          .aggregate((registrations) => ({ n: registrations.count() }))
          .then(({ n }) => n)
      : Promise.resolve(0),
    translateRecords(
      locale,
      event.speakers.map((entry) => entry.person),
      RECORD_FIELDS.person
    ),
    loadTranslations(locale, [
      ...recordSources([event], RECORD_FIELDS.event),
      ...descriptionSources(english),
      ...recordSources(event.agenda, RECORD_FIELDS.eventSession),
      ...recordSources(event.speakers, RECORD_FIELDS.eventSpeaker),
      ...lineSources(event.media.flatMap((item) => [item.caption ?? item.asset.caption, item.asset.altText]))
    ])
  ]);

  const row = translateRecord(book, event, RECORD_FIELDS.event);
  const shown = row.value;
  const record = voiceOf(locale, !row.translated);
  const described = translateDescription(book, english);
  const bodyVoice = voiceOf(locale, !described.translated);
  const agenda = event.agenda.map((item) => {
    const session = translateRecord(book, item, RECORD_FIELDS.eventSession);
    return { ...session.value, voice: voiceOf(locale, !session.translated) };
  });
  const captionOf = (item: (typeof event.media)[number]) => {
    const caption = (item.caption ?? item.asset.caption)?.trim();
    return caption ? lineIn(locale, book, caption) : null;
  };

  const coverPicture = pictureFromMap(event.coverId, coverFraming, withBaseAsset(framingMedia, event.coverId, event.cover));

  let registrationState: RegistrationState = "open";
  let waitlist = false;
  let placesLeft: number | null = null;
  let closedNote: string | null = null;
  if (phase === "finished") {
    registrationState = "finished";
  } else if (!features.eventRegistration) {
    registrationState = "closed";
    closedNote = messages.events.event.switchedOff;
  } else if (event.registrationOpensAt && event.registrationOpensAt.getTime() > now.getTime()) {
    registrationState = "not-open";
  } else if (event.registrationClosesAt && event.registrationClosesAt.getTime() <= now.getTime()) {
    registrationState = "closed";
  } else if (!event.isRegistrationOpen) {
    registrationState = "closed";
  } else if (event.capacity !== null && taken >= event.capacity) {
    registrationState = "full";
    waitlist = true;
  } else if (event.capacity !== null) {
    placesLeft = Math.max(0, event.capacity - taken);
  }

  const gallery: LightboxItem[] = stillRows.map((item) => {
    const caption = captionOf(item);
    const alt = item.asset.altText?.trim() ? lineIn(locale, book, item.asset.altText.trim()) : null;
    return {
      id: item.assetId,
      objectKey: item.asset.objectKey,
      width: item.asset.width,
      height: item.asset.height,
      altText: alt?.text ?? item.asset.altText,
      blurDataUrl: item.asset.blurDataUrl,
      cropX: item.asset.cropX,
      cropY: item.asset.cropY,
      cropWidth: item.asset.cropWidth,
      cropHeight: item.asset.cropHeight,
      variants: item.asset.variants,
      caption: caption?.text ?? null,
      captionLang: caption?.english ? "en" : undefined,
      credit: item.asset.credit
    };
  });
  const stillPictures = stillRows.map((item, index) =>
    pictureFromMap(item.assetId, stillFramings[index] ?? null, withBaseAsset(stillMedia, item.assetId, item.asset))
  );

  const body = described.value.body;
  const hasBody = body !== null && !isEmptyRichText(body);
  const lede = shown.summary?.trim() || null;
  const sourceVoice = hasBody ? bodyVoice : record;
  const leadVoice =
    record.lang === sourceVoice.lang ? {} : record.lang ? record : { lang: localeTag(locale), dir: localeDir(locale) };
  const showOnlineLink = phase !== "finished" && Boolean(event.onlineUrl?.trim()) && event.mode !== "IN_PERSON";
  const clock = dateFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Kolkata"
  });
  const dayOf = dateFormat(locale, {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata"
  });
  const factRange = dateFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata"
  });
  const factValue =
    dates.multiDay && event.endsAt ? factRange.formatRange(event.startsAt, event.endsAt) : factRange.format(event.startsAt);

  const facts = [
    { label: fill(words.dateFact, { year: dates.year }), value: factValue },
    event.speakers.length > 0
      ? { label: plural(locale, words.facts.speakers, event.speakers.length), value: count(event.speakers.length) }
      : null,
    event.agenda.length > 0
      ? { label: plural(locale, words.facts.sessions, event.agenda.length), value: count(event.agenda.length) }
      : null,
    stillRows.length > 0
      ? { label: plural(locale, words.facts.photographs, stillRows.length), value: count(stillRows.length) }
      : null
  ].flatMap((fact) => (fact ? [fact] : []));

  const jsonLd = eventJsonLd({
    title: shown.title,
    description: lede || shown.subtitle?.trim() || null,
    path,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    address: event.address,
    onlineUrl: event.onlineUrl,
    mode: event.mode,
    imageUrl: ogImageUrl(event.cover),
    organiserName: branding.siteName
  });

  const mapHref =
    event.latitude !== null && event.longitude !== null
      ? `https://www.openstreetmap.org/?mlat=${event.latitude}&mlon=${event.longitude}#map=17/${event.latitude}/${event.longitude}`
      : null;
  const modeLabel = text.modes[event.mode];
  const modeLang = lang(`events.modes.${event.mode}`);

  return (
    <div className="ds-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

      <StageHero
        crumbsLabel={messages.shared.breadcrumbs.label}
        crumbs={[
          { name: messages.common.home, href: "/" },
          { name: text.crumb, href: "/events" },
          { name: shown.title, href: path, lang: record.lang }
        ]}
        eyebrow={
          event.tags.length > 0 ? (
            <span {...names}>{event.tags.map((tag) => tag.name).join(" · ")}</span>
          ) : (
            <span lang={lang("events.event.eyebrow")}>{words.eyebrow}</span>
          )
        }
        title={<span {...record}>{shown.title}</span>}
        titleId="event-title"
        deck={shown.subtitle?.trim() ? <span {...record}>{shown.subtitle.trim()}</span> : undefined}
        mandala="page"
        facts={facts}
        media={
          event.cover ? (
            <MediaFrame
              media={event.cover}
              picture={coverPicture}
              ratio="a32"
              credit={event.cover.credit || undefined}
              sizes="(min-width: 1024px) 520px, 100vw"
              priority
            />
          ) : undefined
        }
      >
        <p className="ds-meta ds-row ds-g8 ds-hero-meta">
          <MapPin aria-hidden="true" className="ds-ic is-sm" />
          {event.venue?.trim() ? (
            <>
              <span {...names}>{event.venue.trim()}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span lang={modeLang}>{modeLabel}</span>
          {dates.time ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{dates.time}</span>
            </>
          ) : null}
        </p>
      </StageHero>

      <section className="ds-band ds-event-band">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7 ds-stack ds-g40">
            {lede || hasBody ? (
              <div className="ds-stack ds-g24" {...sourceVoice}>
                {lede ? (
                  <p className="ds-lead" {...leadVoice}>
                    {lede}
                  </p>
                ) : null}
                {hasBody ? <RichText value={body} variant="ds" strings={richTextStrings(locale, messages)} locale={locale} /> : null}
              </div>
            ) : null}

            {event.agenda.length > 0 ? (
              <section className="ds-stack ds-g16" aria-labelledby="event-programme">
                <div className="ds-stack ds-g8">
                  <h2 id="event-programme" className="ds-h3" lang={lang("events.event.programme")}>
                    {words.programme}
                  </h2>
                  <p className="ds-meta" lang={lang("events.event.programmeNote")}>
                    {words.programmeNote}
                  </p>
                </div>
                <ol className="ds-agenda">
                  {agenda.map((item) => {
                    const otherDay =
                      item.startsAt !== null && formatCentreDate(item.startsAt) !== formatCentreDate(event.startsAt);
                    return (
                      <li key={item.id} className="ds-agenda-row">
                        <p className="ds-meta ds-agenda-time">
                          {item.startsAt ? (
                            <time dateTime={item.startsAt.toISOString()}>
                              {item.endsAt && item.endsAt.getTime() !== item.startsAt.getTime()
                                ? clock.formatRange(item.startsAt, item.endsAt)
                                : clock.format(item.startsAt)}
                            </time>
                          ) : (
                            <span lang={lang("events.event.timeTbc")}>{words.timeTbc}</span>
                          )}
                          {otherDay && item.startsAt ? <span className="ds-agenda-day">{dayOf.format(item.startsAt)}</span> : null}
                        </p>
                        <div className="ds-stack ds-g4" {...item.voice}>
                          <h3 className="ds-h4">{item.title}</h3>
                          {item.speaker?.trim() ? (
                            <p className="ds-p" {...names}>
                              {item.speaker}
                            </p>
                          ) : null}
                          {item.detail?.trim() ? <p className="ds-p ds-muted">{item.detail}</p> : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null}

            {event.speakers.length > 0 ? (
              <section className="ds-stack ds-g16" aria-labelledby="event-speakers">
                <h2 id="event-speakers" className="ds-h3" lang={lang("events.event.speakers")}>
                  {words.speakers}
                </h2>
                <ul className="ds-speakers">
                  {event.speakers.map((entry, index) => {
                    const person = entry.person;
                    const linkable = person.deletedAt === null && person.isVisible && person.status === "PUBLISHED";
                    const translated = speakerText[index];
                    const designation = translated?.value.designation ?? person.designation;
                    const department = translated?.value.department ?? person.department;
                    const personVoice = voiceOf(locale, translated ? !translated.translated : true);
                    const role = entry.role?.trim() ? lineIn(locale, book, entry.role.trim()) : null;
                    return (
                      <li key={person.slug} className="ds-speaker">
                        {person.photo ? (
                          <span className="ds-avatar">
                            <MediaImage
                              media={person.photo}
                              picture={pictureFromMap(
                                person.photoId,
                                speakerFramings[index] ?? null,
                                withBaseAsset(framingMedia, person.photoId, person.photo)
                              )}
                              alt=""
                              aspect="none"
                              rounded="none"
                              sizes="56px"
                              className="h-full w-full"
                            />
                          </span>
                        ) : null}
                        <div className="ds-stack ds-g4">
                          <h3 className="ds-h4">
                            {linkable ? (
                              <Link className="ds-tlink" href={localizeHref(`/people/${person.slug}`, locale)}>
                                {person.name}
                              </Link>
                            ) : (
                              person.name
                            )}
                          </h3>
                          {role ? (
                            <p className="ds-eyebrow is-plain" {...role.voice}>
                              {role.text}
                            </p>
                          ) : null}
                          {designation?.trim() ? (
                            <p className="ds-meta" {...personVoice}>
                              {designation}
                              {department?.trim() ? `, ${department}` : ""}
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {filmRows.length > 0 ? (
              <section className="ds-stack ds-g16" aria-labelledby="event-videos">
                <h2 id="event-videos" className="ds-h3" lang={lang("events.event.videos")}>
                  {plural(locale, words.videos, filmRows.length)}
                </h2>
                {filmRows.map((item) => {
                  const caption = captionOf(item);
                  return (
                    <figure key={item.assetId} className="ds-figure">
                      <VideoPlayer
                        src={publicObjectUrl(item.asset.objectKey)}
                        title={caption?.text || fill(words.videoTitle, { title: shown.title })}
                        settings={attachedFilmSettings()}
                      />
                      {caption ? (
                        <figcaption className="ds-cap">
                          <span {...caption.voice}>{caption.text}</span>
                          {item.asset.credit ? <span {...names}>{` · ${item.asset.credit}`}</span> : null}
                        </figcaption>
                      ) : null}
                    </figure>
                  );
                })}
              </section>
            ) : null}
          </div>

          <aside className="ds-c5 ds-side">
            {phase === "finished" ? (
              <div className="ds-reg is-done">
                <span className="ds-badge is-line" lang={lang("events.event.finished")}>
                  {words.finished}
                </span>
                <h2 className="ds-h3" lang={lang("events.event.finishedTitle")}>
                  {words.finishedTitle}
                </h2>
                {stillRows.length > 0 ? (
                  <>
                    <p className="ds-p ds-muted" lang={lang("events.event.finishedText")}>
                      {words.finishedText}
                    </p>
                    <div className="ds-btn-row">
                      <a className="ds-btn is-pri" href="#photographs" lang={lang("events.event.photographs")}>
                        {words.photographs}
                      </a>
                    </div>
                  </>
                ) : null}
                <a className="ds-btn is-qui" href={eventCalendarHref(event.slug)} lang={lang("events.event.calendar")}>
                  <CalendarPlus aria-hidden="true" className="ds-ic is-sm" />
                  {words.calendar}
                </a>
              </div>
            ) : offersRegistration ? (
              <section className="ds-reg" {...names}>
                <EventRegistration
                  slug={event.slug}
                  eventTitle={event.title}
                  state={registrationState}
                  opensOn={
                    event.registrationOpensAt
                      ? `${formatCentreDate(event.registrationOpensAt)} at ${formatCentreTimeWithZone(event.registrationOpensAt)}`
                      : null
                  }
                  closesOn={
                    event.registrationClosesAt
                      ? `${formatCentreDate(event.registrationClosesAt)} at ${formatCentreTimeWithZone(event.registrationClosesAt)}`
                      : null
                  }
                  waitlist={waitlist}
                  capacity={event.capacity}
                  placesLeft={placesLeft}
                  externalUrl={event.registrationUrl}
                  note={closedNote}
                  canSendEmail={authMailInfo().configured}
                />
              </section>
            ) : null}

            <div className="ds-card ds-stack ds-g20">
              <p className="ds-eyebrow" lang={lang("events.event.details")}>
                {words.details}
              </p>
              <dl className="ds-kv">
                <dt lang={lang("events.event.format")}>{words.format}</dt>
                <dd lang={modeLang}>{modeLabel}</dd>
                {event.venue?.trim() ? (
                  <>
                    <dt lang={lang("events.event.venue")}>{words.venue}</dt>
                    <dd {...names}>{event.venue.trim()}</dd>
                  </>
                ) : null}
                {event.address?.trim() ? (
                  <>
                    <dt lang={lang("events.event.address")}>{words.address}</dt>
                    <dd {...names}>{event.address.trim()}</dd>
                  </>
                ) : null}
                {mapHref ? (
                  <>
                    <dt lang={lang("events.event.map")}>{words.map}</dt>
                    <dd>
                      <a className="ds-tlink" href={mapHref} target="_blank" rel="noopener noreferrer" lang={lang("events.event.mapLink")}>
                        {words.mapLink}
                      </a>
                    </dd>
                  </>
                ) : null}
                {showOnlineLink && event.onlineUrl ? (
                  <>
                    <dt lang={lang("events.event.online")}>{words.online}</dt>
                    <dd>
                      <a className="ds-tlink" href={event.onlineUrl} target="_blank" rel="noopener noreferrer" lang={lang("events.event.onlineLink")}>
                        {words.onlineLink}
                      </a>
                    </dd>
                  </>
                ) : null}
                {event.capacity !== null ? (
                  <>
                    <dt lang={lang("events.event.capacity")}>{words.capacity}</dt>
                    <dd lang={lang("events.event.places")}>
                      {plural(locale, words.places, event.capacity, { count: count(event.capacity) })}
                    </dd>
                  </>
                ) : null}
                {event.tags.length > 0 ? (
                  <>
                    <dt lang={lang("events.event.topics")}>{words.topics}</dt>
                    <dd className="ds-row ds-g8 ds-wrapr">
                      {event.tags.map((tag) => (
                        <Link key={tag.slug} className="ds-badge is-line" href={localizeHref(`/news/tag/${tag.slug}`, locale)} {...names}>
                          {tag.name}
                        </Link>
                      ))}
                    </dd>
                  </>
                ) : null}
              </dl>
              {phase !== "finished" ? (
                <a className="ds-btn is-qui" href={eventCalendarHref(event.slug)} lang={lang("events.event.calendar")}>
                  <CalendarPlus aria-hidden="true" className="ds-ic is-sm" />
                  {words.calendar}
                </a>
              ) : null}
            </div>

            <ShareButtons
              url={absoluteUrl(path)}
              title={shown.title}
              text={lede || dates.rangeWithYear}
              headingId="event-share"
              strings={{ ...messages.shared.share, lang: lang("shared.share.heading") }}
            />
          </aside>
        </div>
      </section>

      {gallery.length > 0 ? (
        <section id="photographs" className="ds-band is-tint" aria-labelledby="event-photographs">
          <div className="ds-wrap">
            <div className="ds-sec-head">
              <div className="ds-stack ds-g16">
                <p className="ds-eyebrow" lang={lang(phase === "finished" ? "events.event.fromEvent" : "events.event.pictures")}>
                  {phase === "finished" ? words.fromEvent : words.pictures}
                </p>
                <h2 id="event-photographs" className="ds-h2" lang={lang("events.event.photographs")}>
                  {words.photographs}
                </h2>
              </div>
            </div>
            <MediaLightboxProvider
              items={gallery}
              label={shown.title}
              strings={{ ...messages.shared.lightbox, lang: lang("shared.lightbox.viewer") }}
            >
              <ul className={gallery.length > 4 ? "ds-strip is-wrap" : "ds-strip"}>
                {gallery.map((item, index) => {
                  const described = item.altText?.trim() || item.caption?.trim() || "";
                  const label = described
                    ? fill(words.openImageDescribed, { n: count(index + 1), count: count(gallery.length), text: described })
                    : fill(words.openImage, { n: count(index + 1), count: count(gallery.length) });
                  return (
                    <li key={item.id} className="ds-media ds-a43">
                      <div className="absolute inset-0">
                        <MediaImage
                          media={item}
                          picture={stillPictures[index] ?? null}
                          aspect="none"
                          rounded="none"
                          sizes="(min-width: 701px) 25vw, 50vw"
                          className="h-full w-full"
                        />
                      </div>
                      <LightboxTrigger index={index} label={label} className="absolute inset-0 h-full w-full" />
                    </li>
                  );
                })}
              </ul>
            </MediaLightboxProvider>
          </div>
        </section>
      ) : null}
    </div>
  );
}
