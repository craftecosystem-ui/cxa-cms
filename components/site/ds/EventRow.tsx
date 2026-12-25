import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { eventDateParts } from "@/components/site/ds/eventDates";
import { MediaImage } from "@/components/ui/MediaImage";
import type { EventMode } from "@/lib/enums";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";
import { truncateWords } from "@/lib/utils";

export interface EventRowData {
  id: string;
  slug: string;
  title: string;
  line: string | null;
  mode: EventMode;
  venue: string | null;
  startsAt: Date;
  endsAt: Date | null;
  cover: MediaLike | null;
  picture: Picture | null;
  tags: { slug: string; name: string }[];
  running: boolean;
  /** The title and line are English: the event has no translation into the page's language. */
  english: boolean;
}

const LINE_LIMIT = 170;
const TAGS_SHOWN = 2;

export function EventRow({ event, locale }: { event: EventRowData; locale: Locale }) {
  const text = getMessages().events;
  const record = voiceOf(locale, event.english);
  const names = voiceOf(locale, true);
  const dates = eventDateParts(locale, event.startsAt, event.endsAt);
  const titleId = `event-${event.slug}`;

  return (
    <Link className="ds-erow" href={localizeHref(`/events/${event.slug}`, locale)} aria-labelledby={titleId}>
      <div className="ds-datebox" aria-hidden="true">
        <span>{dates.month}</span>
        <b>{dates.day}</b>
        <i>{dates.year}</i>
      </div>
      {event.cover ? (
        <div className="ds-media ds-a43">
          <div className="absolute inset-0">
            <MediaImage
              media={event.cover}
              picture={event.picture}
              alt=""
              aspect="none"
              rounded="none"
              sizes="(min-width: 701px) 220px, 70vw"
              className="h-full w-full"
            />
          </div>
        </div>
      ) : (
        <div className="ds-media ds-a43 ds-evtype" aria-hidden="true">
          <b>{dates.plateDays}</b>
          <span>{dates.plateMonth}</span>
        </div>
      )}
      <div className="ds-stack ds-g12 ds-erow-body">
        <div className="ds-row ds-g8 ds-wrapr">
          {event.tags.slice(0, TAGS_SHOWN).map((tag) => (
            <span key={tag.slug} className="ds-badge" {...names}>
              {tag.name}
            </span>
          ))}
          <span className="ds-badge is-line" lang={englishFallback(locale, `events.modes.${event.mode}`)}>
            {text.modes[event.mode]}
          </span>
          {event.running ? (
            <span className="ds-badge is-dot" lang={englishFallback(locale, "events.running")}>
              {text.running}
            </span>
          ) : null}
          <span className="ds-meta">
            <time dateTime={event.startsAt.toISOString()}>
              {dates.range}
              <span className="ds-sr"> {dates.year}</span>
            </time>
            {dates.time ? <span> · {dates.time}</span> : null}
          </span>
        </div>
        <h3 id={titleId} className="ds-h3" {...record}>
          {event.title}
        </h3>
        {event.line ? (
          <p className="ds-p ds-muted" {...record}>
            {truncateWords(event.line, LINE_LIMIT)}
          </p>
        ) : null}
        {event.venue ? (
          <p className="ds-meta ds-row ds-g8">
            <MapPin aria-hidden="true" className="ds-ic is-sm" />
            <span {...names}>{event.venue}</span>
          </p>
        ) : null}
      </div>
      <span className="ds-go" aria-hidden="true">
        <ArrowRight className="ds-ic is-sm ds-flip" />
      </span>
    </Link>
  );
}
