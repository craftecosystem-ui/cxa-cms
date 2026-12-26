/**
 * EventShowcaseSection — the calendar, split at today.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE ZONE FOR EVERY READER, AND IT IS NAMED ON SCREEN.
 *
 * `CoeEvent.startsAt` is an absolute instant, and the schema is explicit that the site renders it in
 * the CENTRE's zone rather than the viewer's: "the seminar is at 4pm" must mean one time for
 * everyone, or two people comparing notes disagree about when to arrive. There is no timezone
 * setting yet, so the zone is the constant below — and every time carries its abbreviation, so a
 * reader in another country can convert rather than guess. When a setting exists, this constant is
 * the one place that changes.
 *
 * The dates are also formatted on the SERVER. These pages are prerendered, so there is no hydration
 * mismatch to guard against, and a date computed in the browser would silently differ per reader. The one
 * exception is today's date in the boundary line: a cached page can be a day old when it is served, so
 * `EventBoundaryDate` writes it again in the browser, in the Centre's zone, when the day has turned.
 *
 * THE BOUNDARY IS STATED IN WORDS, not implied by two lists. "Upcoming" with no date beside it makes
 * a reader work out for themselves whether an event happening today is in the list.
 *
 * "UPCOMING" MEANS NOT YET FINISHED. A three-day conference on its second morning is still upcoming
 * for anyone who might attend the rest of it; the same rule is applied in lib/sections/resolve.ts, so
 * the split here cannot disagree with the query that fetched the rows.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import Link from "next/link";
import type { EventMode } from "@/lib/enums";
import type { PageSection } from "@/lib/models";
import { ArrowRight, Building2, CalendarDays, ExternalLink, Globe, MapPin, Video, type LucideIcon } from "lucide-react";

import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { fillNodes } from "@/components/site/text-nodes";
import { CardGrid } from "@/components/site/CardGrid";
import { EntityCard } from "@/components/site/EntityCard";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MediaImage } from "@/components/ui/MediaImage";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { dateFormat, fill, type DateFormat } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, messagesFor, type Messages } from "@/lib/i18n/messages";
import { voiceOf, type Voice } from "@/lib/i18n/voice";
import { shows } from "@/lib/media/fallback";
import { pictureFromMap, type Picture, type ScreenFraming } from "@/lib/media/screens";
import { pickShowcase, type EventRow, type ResolvedSectionData } from "@/lib/sections/resolve";
import type { EventShowcaseSectionData } from "@/lib/sections/schema";
import { cn, truncateWords } from "@/lib/utils";
import { safeHref } from "@/lib/safe-href";
import { boundaryDay, boundaryFormat } from "./event-boundary";
import { EventBoundaryDate } from "./EventBoundaryDate";
import "./event-ticket.css";

export interface EventShowcaseSectionProps {
  /** The block's language: the page's when the block is translated, English otherwise. */
  locale?: Locale;
  data: EventShowcaseSectionData;
  section: PageSection;
  /** The whole batched read from `lib/sections/resolve.ts`; this block's rows are pulled out by id. */
  resolved?: ResolvedSectionData;
  /** The rows directly, for a studio preview or a bespoke page. Wins over `resolved` when given. */
  rows?: EventRow[];
  total?: number;
  droppedIds?: number;
}

/**
 * The Centre's zone. See the header — this is the single place it is decided, and the single place
 * that changes when it becomes a setting.
 */
const CENTRE_TIME_ZONE = "Asia/Kolkata";

const FMT_DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: CENTRE_TIME_ZONE });
const FMT_MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: CENTRE_TIME_ZONE });
const FMT_YEAR = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: CENTRE_TIME_ZONE });
const FMT_LONG = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: CENTRE_TIME_ZONE
});
const FMT_LONG_NO_YEAR = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: CENTRE_TIME_ZONE
});
const FMT_TIME = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: CENTRE_TIME_ZONE
});
const FMT_ZONE = new Intl.DateTimeFormat("en-GB", {
  timeZone: CENTRE_TIME_ZONE,
  timeZoneName: "short"
});

/** "IST" — pulled out of a formatted string because `Intl` has no way to ask for the name alone. */
function zoneAbbreviation(date: Date): string {
  const part = FMT_ZONE.formatToParts(date).find((piece) => piece.type === "timeZoneName");
  return part?.value ?? "";
}

/** The calendar date IN THE CENTRE'S ZONE, as a sortable string — the basis of "is this multi-day". */
const FMT_ISO_DATE = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: CENTRE_TIME_ZONE
});

function calendarDay(date: Date): string {
  return FMT_ISO_DATE.format(date);
}

/** The format's glyph and tone; its word is the catalogue's `events.modes`, in the block's language. */
const MODE: Record<EventMode, { icon: LucideIcon; tone: BadgeTone }> = {
  IN_PERSON: { icon: MapPin, tone: "neutral" },
  ONLINE: { icon: Video, tone: "info" },
  HYBRID: { icon: Globe, tone: "info" }
};

interface Formats {
  day: DateFormat;
  month: DateFormat;
  year: DateFormat;
  long: DateFormat;
  longNoYear: DateFormat;
  time: DateFormat;
}

const ENGLISH_FORMATS: Formats = {
  day: FMT_DAY,
  month: FMT_MONTH,
  year: FMT_YEAR,
  long: FMT_LONG,
  longNoYear: FMT_LONG_NO_YEAR,
  time: FMT_TIME
};

/** The block's dates in its language, with the same parts English uses; English keeps its own formats. */
function formatsFor(locale: Locale): Formats {
  if (locale === DEFAULT_LOCALE) return ENGLISH_FORMATS;
  const zone = { timeZone: CENTRE_TIME_ZONE } as const;
  return {
    day: dateFormat(locale, { day: "numeric", ...zone }),
    month: dateFormat(locale, { month: "short", ...zone }),
    year: dateFormat(locale, { year: "numeric", ...zone }),
    long: dateFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", ...zone }),
    longNoYear: dateFormat(locale, { day: "numeric", month: "long", ...zone }),
    time: dateFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...zone })
  };
}

/** What a card and a row say beside the record's own words, in the block's language. */
interface CardWords {
  locale: Locale;
  formats: Formats;
  modes: Messages["events"]["modes"];
  modeLang: (mode: EventMode) => "en" | undefined;
  register: string;
  registerFor: string;
  opensInNewTab: string;
  registerLang: "en" | undefined;
  names: Voice;
}

type ShownEvent = EventRow & { voice: Voice };

interface EventDates {
  /** True when the event spans more than one calendar day in the Centre's zone. */
  multiDay: boolean;
  /** The three lines of the date block. */
  block: { top: string; middle: string; bottom: string };
  /** The whole range in words, for the line under the title. */
  sentence: string;
  /** The time of day, or null for an all-day or multi-day entry where a start time means little. */
  time: string | null;
}

/**
 * Describe an event's dates so both shapes read correctly.
 *
 * A single-day event wants a day, a month and a time. A multi-day one wants a RANGE — showing only
 * its first day makes a four-day festival look like an afternoon, and showing "6 Aug" beside a title
 * that mentions the closing ceremony is the kind of small wrongness a reader notices immediately.
 */
function describeDates(formats: Formats, startsAt: Date, endsAt: Date | null): EventDates {
  const { day, month, year, long, longNoYear, time: clock } = formats;
  // The null test is inside the condition rather than beside it so `endsAt` narrows to `Date` for the
  // whole multi-day branch below — no cast, and no way for the two halves to disagree.
  if (!endsAt || calendarDay(endsAt) === calendarDay(startsAt)) {
    const zone = zoneAbbreviation(startsAt);
    const from = clock.format(startsAt);
    const to = endsAt ? clock.format(endsAt) : null;
    return {
      multiDay: false,
      block: {
        top: day.format(startsAt),
        middle: month.format(startsAt),
        bottom: year.format(startsAt)
      },
      sentence: long.format(startsAt),
      time: to && to !== from ? `${from}–${to} ${zone}` : `${from} ${zone}`
    };
  }

  const end = endsAt;
  const sameMonth = month.format(end) === month.format(startsAt);
  const sameYear = year.format(end) === year.format(startsAt);

  return {
    multiDay: true,
    block: sameMonth && sameYear
      ? {
          top: `${day.format(startsAt)}–${day.format(end)}`,
          middle: month.format(startsAt),
          bottom: year.format(startsAt)
        }
      : {
          top: `${day.format(startsAt)} ${month.format(startsAt)}`,
          middle: `– ${day.format(end)} ${month.format(end)}`,
          bottom: sameYear
            ? year.format(startsAt)
            : `${year.format(startsAt)}–${year.format(end)}`
        },
    // "6 August – 9 August 2026" collapses to "6 – 9 August 2026" where the year is shared, which is
    // how a person writes it. Another language takes the range as its own dates write one.
    sentence:
      formats !== ENGLISH_FORMATS
        ? sameYear
          ? `${longNoYear.formatRange(startsAt, end)} ${year.format(end)}`
          : long.formatRange(startsAt, end)
        : sameYear
          ? `${longNoYear.format(startsAt)} – ${longNoYear.format(end)} ${year.format(end)}`
          : `${long.format(startsAt)} – ${long.format(end)}`,
    // A start time on a multi-day entry invites a reader to arrive on the wrong day; the individual
    // sessions are on the event's own page, where the agenda is.
    time: null
  };
}

/**
 * One cover, framed per screen size where an editor has framed it.
 *
 * `attachEventFraming` in lib/sections/resolve.ts puts both the cover and every alternate a framing names
 * into `resolved.media`, so this is the same one-line lookup the hero makes. On the `rows` path — a studio
 * preview, a bespoke page — there is no map and the cover simply draws unframed.
 *
 * The column is `Json?`, so its shape is a claim rather than a proof. That is safe because the resolver
 * reads a framing defensively, which is what makes a hand-edited row degrade to no framing.
 */
function coverPicture(event: EventRow, resolved: ResolvedSectionData | undefined): Picture | null {
  return pictureFromMap(
    event.coverId,
    event.coverScreens as unknown as ScreenFraming | null,
    resolved?.media
  );
}

/** Not yet finished — the same rule the resolver's query uses. */
function isUpcoming(event: EventRow, now: Date): boolean {
  const boundary = event.endsAt ?? event.startsAt;
  return boundary.getTime() >= now.getTime();
}

export async function EventShowcaseSection({
  data,
  section,
  resolved,
  rows: given,
  total: givenTotal,
  droppedIds: givenDropped,
  locale = DEFAULT_LOCALE
}: EventShowcaseSectionProps) {
  const messages = messagesFor(locale);
  const text = messages.shared.blocks;
  const { rows: englishRows, total: matched } = pickShowcase(resolved?.events, section.id, {
    rows: given,
    total: givenTotal,
    droppedIds: givenDropped
  });
  // A block of events still to come has nothing to say while none is, so it is not drawn at all and
  // returns by itself once one is published. "All" lists what is still to come first, under its own
  // heading, and falls back to what has happened.
  if (data.when === "upcoming" && englishRows.length === 0) return null;
  const translated = await translateRecords(locale, englishRows, RECORD_FIELDS.event);
  const rows: ShownEvent[] = englishRows.map((english, index) => {
    const row = translated[index];
    return { ...(row?.value ?? english), voice: voiceOf(locale, row ? !row.translated : false) };
  });
  const formats = formatsFor(locale);
  const words: CardWords = {
    locale,
    formats,
    modes: messages.events.modes,
    modeLang: (mode) => englishFallback(locale, `events.modes.${mode}`),
    register: text.register,
    registerFor: text.registerFor,
    opensInNewTab: text.opensInNewTab,
    registerLang: englishFallback(locale, "shared.blocks.register"),
    names: voiceOf(locale, true)
  };

  const heading = data.heading.trim();
  const eyebrow = data.eyebrow.trim();
  const body = data.body.trim();
  const label = data.ctaLabel.trim();
  // lib/safe-href.ts: an href it refuses (`//evil.example`, `javascript:`) means no "see all" link.
  const href = safeHref(data.ctaHref) ?? "";
  const link = label && href ? { href, label } : undefined;
  const showsHeader = Boolean(heading || eyebrow || body || link);
  const hidden = Math.max(0, matched - rows.length);

  const now = new Date();
  const upcoming = rows.filter((event) => isUpcoming(event, now));
  const past = rows.filter((event) => !isUpcoming(event, now));
  const bothGroups = upcoming.length > 0 && past.length > 0;
  /**
   * ⚠ ALWAYS 4, BECAUSE THE GROUP HEADING IS ALWAYS IN THE OUTLINE.
   *
   * `bothGroups` decides whether that heading is SEEN, not whether it exists: `EventGroup` renders its
   * `<h3>` either visibly or `sr-only`, on purpose, so a screen-reader user navigating by heading
   * always knows which half of the list they are in. Levelling the titles at 3 with one group would
   * therefore make them SIBLINGS of the heading that is there to scope them — the label would read as
   * an empty section followed by unrelated ones, which is the failure EmptyState's header names ("never
   * duplicate a rank they should sit under"). Levels still never skip (contract §11): h2 → h3 → h4.
   */
  const titleLevel: 3 | 4 = 4;

  const boundary = boundaryFormat(locale, CENTRE_TIME_ZONE).format(now);
  const boundaryOn = boundaryDay(now, CENTRE_TIME_ZONE);
  // Derived from WHAT IS ACTUALLY ON SCREEN rather than from `when`. A hand-curated block set to
  // "upcoming" can legitimately contain an event that has since passed, and a line reading "still to
  // come" above a finished seminar is the block contradicting itself.
  const boundaryKey = bothGroups ? "eventsSplit" : past.length > 0 ? "eventsBefore" : "eventsFrom";
  const boundaryLine = fillNodes(text[boundaryKey], {
    date: <EventBoundaryDate locale={locale} timeZone={CENTRE_TIME_ZONE} rendered={boundary} renderedDay={boundaryOn} />
  });
  const boundaryLang = englishFallback(locale, `shared.blocks.${boundaryKey}`);

  const empty = {
    icon: CalendarDays,
    title: data.when === "past" ? text.eventsEmptyPast : text.eventsEmptyUpcoming,
    description: data.when === "past" ? text.eventsEmptyPastText : text.eventsEmptyText,
    headingLevel: 3 as const
  };

  return (
    <section id={`block-${section.id}`} className="py-20 md:py-28">
      <div className="shell">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow || undefined}
            title={heading || text.fallbackHeadings.EVENT_SHOWCASE}
            titleClassName={heading ? undefined : "sr-only"}
            description={body || undefined}
            // ⚠ Withheld when the heading is off screen: `SectionHeading` gates its trailing link on
            // the link alone, so an `sr-only` title still paints it — and the row below would draw
            // the same call to action a second time. Exactly one of the two ever renders.
            link={heading ? link : undefined}
          />
        </Reveal>

        {/* The boundary, in words. Rendered even when only one group has anything in it — "upcoming"
            with no date beside it leaves a reader working out for themselves whether an event
            happening today counts. Suppressed when the list is empty, where the empty state says
            everything there is to say. */}
        {rows.length > 0 ? (
          <div className={showsHeader ? "mt-10" : undefined}>
            <p className="text-sm text-ink-500" lang={boundaryLang}>
              {boundaryLine}
            </p>
          </div>
        ) : null}

        <div className="mt-8">
          {rows.length === 0 ? (
            <EmptyState {...empty} />
          ) : (
            <div className="flex flex-col gap-12">
              {upcoming.length > 0 ? (
                <EventGroup
                  title={messages.events.upcoming}
                  titleLang={englishFallback(locale, "events.upcoming")}
                  words={words}
                  showTitle={bothGroups}
                  events={upcoming}
                  resolved={resolved}
                  layout={data.layout}
                  titleLevel={titleLevel}
                  allowRegistration
                />
              ) : null}

              {past.length > 0 ? (
                <EventGroup
                  title={messages.events.past}
                  titleLang={englishFallback(locale, "events.past")}
                  words={words}
                  showTitle={bothGroups}
                  events={past}
                  resolved={resolved}
                  layout={data.layout}
                  titleLevel={titleLevel}
                  allowRegistration={false}
                />
              ) : null}
            </div>
          )}
        </div>

        <ShowcaseNote hidden={hidden} matched={matched} link={link} note={text.eventsNote} />

        {/* The CTA's one copy when the heading is off screen — see the note beside `SectionHeading`. */}
        {!heading && link ? (
          <div className="mt-10">
            <LinkButton href={link.href} variant="secondary" icon={ArrowRight} iconPosition="end">
              {link.label}
            </LinkButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function EventGroup({
  title,
  titleLang,
  words,
  showTitle,
  events,
  resolved,
  layout,
  titleLevel,
  allowRegistration
}: {
  title: string;
  titleLang: "en" | undefined;
  words: CardWords;
  showTitle: boolean;
  events: ShownEvent[];
  /** Carried down only so a card can look its cover's framing up — see `coverPicture`. */
  resolved: ResolvedSectionData | undefined;
  layout: EventShowcaseSectionData["layout"];
  titleLevel: 3 | 4;
  /** Registration links are drawn for upcoming events only — a "Register" on a finished seminar is a
   *  dead end dressed as an invitation. */
  allowRegistration: boolean;
}) {
  return (
    <section>
      {/* Kept in the outline even when it is not shown, so a screen-reader user navigating by heading
          still knows which half of the list they are in. ⚠ That is exactly why `titleLevel` is 4
          whether or not this heading is visible — see the note where it is decided. */}
      <h3
        className={cn(
          showTitle
            ? "display-title text-sm font-semibold uppercase tracking-[0.14em] text-ink-500"
            : "sr-only"
        )}
        lang={titleLang}
      >
        {title}
      </h3>

      {layout === "grid" ? (
        <div className={showTitle ? "mt-5" : undefined}>
          <CardGrid columns={3} stagger>
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                resolved={resolved}
                headingLevel={titleLevel}
                words={words}
              />
            ))}
          </CardGrid>
        </div>
      ) : (
        <ul className={cn("flex flex-col gap-5", showTitle ? "mt-5" : undefined)}>
          {events.map((event, index) => (
            <li key={event.id}>
              <Reveal delay={Math.min(index, 8) * 0.05}>
                <EventListRow
                  event={event}
                  resolved={resolved}
                  titleLevel={titleLevel}
                  allowRegistration={allowRegistration}
                  words={words}
                />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EventCard({
  event,
  resolved,
  headingLevel,
  words
}: {
  event: ShownEvent;
  resolved: ResolvedSectionData | undefined;
  headingLevel: 3 | 4;
  words: CardWords;
}) {
  const dates = describeDates(words.formats, event.startsAt, event.endsAt);
  const mode = MODE[event.mode];
  const line = event.summary?.trim() ? truncateWords(event.summary, 180) : event.subtitle?.trim() || null;

  return (
    <EntityCard
      href={localizeHref(`/events/${event.slug}`, words.locale)}
      media={event.cover}
      picture={coverPicture(event, resolved)}
      variant="cover"
      headingLevel={headingLevel}
      eyebrow={dates.sentence}
      title={<span {...event.voice}>{event.title}</span>}
      description={line ? <span {...event.voice}>{line}</span> : undefined}
      meta={
        <>
          <Badge tone={mode.tone} icon={mode.icon} size="sm">
            <span lang={words.modeLang(event.mode)}>{words.modes[event.mode]}</span>
          </Badge>
          {dates.time ? <span className="tabular-nums">{dates.time}</span> : null}
          {event.venue ? <span {...words.names}>{event.venue}</span> : null}
        </>
      }
    />
  );
}

function EventListRow({
  event,
  resolved,
  titleLevel,
  allowRegistration,
  words
}: {
  event: ShownEvent;
  resolved: ResolvedSectionData | undefined;
  titleLevel: 3 | 4;
  allowRegistration: boolean;
  words: CardWords;
}) {
  const dates = describeDates(words.formats, event.startsAt, event.endsAt);
  const mode = MODE[event.mode];
  const registration = allowRegistration && event.isRegistrationOpen && event.registrationUrl?.trim();
  const picture = coverPicture(event, resolved);
  const hasPicture = shows(event.cover, picture);
  const titleId = `event-ticket-${event.id}`;
  const Title = titleLevel === 3 ? "h3" : "h4";

  // The ticket. DOM order follows `EntityCard`: the cover, then the one overlay link, then the
  // content, so the cover is part of the link's target and the registration link (lifted in
  // event-ticket.css) still paints above it. The stub's dates are `aria-hidden` because the sentence
  // under the title says the same dates in words and in a machine-readable `<time>`.
  return (
    <article className={cn("ds-evt", hasPicture && "has-pic")}>
      {hasPicture ? (
        <MediaImage
          media={event.cover}
          picture={picture}
          aspect="4 / 3"
          sizes="(min-width: 768px) 360px, 100vw"
          className="ds-evt-pic"
        />
      ) : null}

      <Link
        href={localizeHref(`/events/${event.slug}`, words.locale)}
        aria-labelledby={titleId}
        className="ds-evt-link"
      />

      <div aria-hidden="true" className="ds-evt-stub">
        <span className={cn("ds-evt-day", dates.block.top.length > 5 && "is-long")}>{dates.block.top}</span>
        <span className="ds-evt-mon">{dates.block.middle}</span>
        <span className="ds-evt-rule">
          <i />
        </span>
        <span className="ds-evt-yr">{dates.block.bottom}</span>
      </div>
      <span aria-hidden="true" className="ds-evt-seam" />

      <div className="ds-evt-body">
        <Title id={titleId} className="display-title ds-evt-title" {...event.voice}>
          {event.title}
        </Title>

        <p className="ds-evt-when">
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
          <time dateTime={event.startsAt.toISOString()}>{dates.sentence}</time>
          {dates.time ? <span className="tabular-nums">· {dates.time}</span> : null}
        </p>

        {event.summary?.trim() ? (
          <p className="ds-evt-sum" {...event.voice}>
            {truncateWords(event.summary, 200)}
          </p>
        ) : null}

        <div className="ds-evt-meta">
          <Badge tone={mode.tone} icon={mode.icon} size="sm">
            <span lang={words.modeLang(event.mode)}>{words.modes[event.mode]}</span>
          </Badge>
          {event.venue ? (
            <span className="ds-evt-place">
              <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span {...words.names}>{event.venue}</span>
            </span>
          ) : null}

          {registration ? (
            <a
              href={registration}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 transition-colors hover:text-purple-800"
              aria-label={`${fill(words.registerFor, { title: event.title })}${words.opensInNewTab}`}
              lang={words.registerLang}
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              {words.register}
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** The honest footnote — contract §1.6. */
function ShowcaseNote({
  hidden,
  matched,
  link,
  note
}: {
  hidden: number;
  matched: number;
  link?: { href: string; label: string };
  note: string;
}) {
  if (hidden === 0) return null;

  return (
    <p className="mt-8 text-sm text-ink-500">
      {hidden > 0 ? (
        <>
          {fill(note, { shown: matched - hidden, matched })}{" "}
          {link ? (
            <Link href={link.href} className="font-medium text-purple-700 hover:text-purple-800">
              {link.label}
            </Link>
          ) : null}
        </>
      ) : null}
    </p>
  );
}
