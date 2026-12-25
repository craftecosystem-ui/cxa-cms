import "@/components/site/ds/design-system.css";

import { Fragment, type ComponentType } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  FileDown,
  FileText,
  FlaskConical,
  FolderKanban,
  Images,
  Newspaper,
  Palette,
  UserRound
} from "lucide-react";

import { MediaImage } from "@/components/ui/MediaImage";
import type { ResultRowData } from "@/app/(site)/search/results";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";

const TYPE_KEYS = {
  page: "page",
  person: "person",
  "research-area": "researchArea",
  project: "project",
  publication: "publication",
  post: "post",
  event: "event",
  craft: "craft",
  album: "album",
  file: "file"
} as const;

export type SearchTypeKey = (typeof TYPE_KEYS)[keyof typeof TYPE_KEYS] | "content";

export function searchTypeKey(entityType: string): SearchTypeKey {
  return (TYPE_KEYS as Record<string, SearchTypeKey>)[entityType] ?? "content";
}

const ICONS: Record<SearchTypeKey, ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>> = {
  page: FileText,
  person: UserRound,
  researchArea: FlaskConical,
  project: FolderKanban,
  publication: BookOpen,
  post: Newspaper,
  event: CalendarDays,
  craft: Palette,
  album: Images,
  file: FileDown,
  content: FileText
};

function escapeTerm(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function Highlighted({ text, terms }: { text: string; terms: readonly string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}\\p{M}])(${terms.map(escapeTerm).join("|")})`, "giu");
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <mark key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>
      )}
    </>
  );
}

export function SearchResultRow({
  row,
  locale,
  terms,
  headingLevel = 3
}: {
  row: ResultRowData;
  locale: Locale;
  terms: readonly string[];
  headingLevel?: 2 | 3;
}) {
  const text = getMessages().search;
  const key = searchTypeKey(row.entityType);
  const Icon = ICONS[key];
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const record = voiceOf(locale, !row.translated);
  const isFile = row.entityType === "file";
  const href = isFile ? row.url : localizeHref(row.url, locale);
  const shownPath = isFile ? row.url : href;
  const lang = (messageKey: MessageKey) => englishFallback(locale, messageKey);
  const content = (
    <>
      {row.thumb ? (
        <span className="ds-media" aria-hidden="true">
          <MediaImage media={row.thumb.media} picture={row.thumb.picture} sizes="96px" aspect="none" rounded="none" alt="" />
        </span>
      ) : (
        <span className="ds-ini" aria-hidden="true">
          <Icon className="ds-ic" aria-hidden="true" />
        </span>
      )}
      <span className="ds-stack ds-g8 ds-res-body">
        <span className="ds-row ds-g8 ds-wrapr">
          <span className="ds-badge" lang={lang(`search.types.${key}`)}>
            {text.types[key]}
          </span>
          <span className="ds-meta ds-res-path" dir="ltr">
            {shownPath}
          </span>
        </span>
        <Heading className="ds-h4 ds-res-title" {...record}>
          {row.highlight ? <Highlighted text={row.title} terms={terms} /> : row.title}
        </Heading>
        {row.meta ? (
          <span className="ds-p ds-muted ds-res-text">{row.meta}</span>
        ) : row.text ? (
          <span className="ds-p ds-muted ds-res-text" {...record}>
            {row.highlight ? <Highlighted text={row.text} terms={terms} /> : row.text}
          </span>
        ) : null}
      </span>
    </>
  );
  return isFile ? (
    <a className="ds-res" href={href}>
      {content}
    </a>
  ) : (
    <Link className="ds-res" href={href}>
      {content}
    </Link>
  );
}
