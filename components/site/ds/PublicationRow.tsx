import "@/components/site/ds/design-system.css";

import Image from "next/image";
import Link from "next/link";

import { AuthorNames, type AuthorName } from "@/components/site/ds/AuthorNames";
import { MediaImage } from "@/components/ui/MediaImage";
import type { PublicationKind } from "@/lib/enums";
import { fill } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";
import { shows } from "@/lib/media/fallback";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";


const COVER_TONE: Record<PublicationKind, "" | "is-gold" | "is-earth"> = {
  JOURNAL_ARTICLE: "",
  CONFERENCE_PAPER: "",
  PREPRINT: "",
  THESIS: "",
  PATENT: "",
  BOOK: "is-gold",
  BOOK_CHAPTER: "is-gold",
  BOOKLET: "is-gold",
  FLYER: "is-gold",
  REPORT: "is-earth",
  DATASET: "is-earth",
  SOFTWARE: "is-earth"
};

const CREST_LIGHT = { src: "/logos/iit-kharagpur-white.png", width: 132, height: 148 };
const CREST_DARK = { src: "/logos/iit-kharagpur.svg", width: 132, height: 148 };

export interface PublicationRowData {
  id: string;
  slug: string;
  kind: PublicationKind;
  title: string;
  authors: AuthorName[];
  venue: string | null;
  year: number;
  area: { slug: string; title: string; english: boolean } | null;
  external: { href: string; doi: boolean } | null;
  pdf: { href: string } | null;
  cover: { media: MediaLike; picture: Picture | null } | null;
}

export function PublicationRow({ row, locale, headingLevel = 3 }: { row: PublicationRowData; locale: Locale; headingLevel?: 2 | 3 }) {
  const text = getMessages().publications;
  const lang = (key: Parameters<typeof englishFallback>[1]) => englishFallback(locale, key);
  const record = voiceOf(locale, true);
  const areaVoice = voiceOf(locale, row.area?.english ?? false);
  const kind = text.kinds[row.kind];
  const kindLang = lang(`publications.kinds.${row.kind}`);
  const tone = COVER_TONE[row.kind];
  const photo = row.cover && shows(row.cover.media, row.cover.picture) ? row.cover : null;
  const crest = tone === "is-gold" && !photo ? CREST_DARK : CREST_LIGHT;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = localizeHref(`/publications/${row.slug}`, locale);

  return (
    <article className="ds-pubx has-cover">
      <div className="ds-pub-cover" aria-hidden="true">
        <div className={`ds-tcover ${tone}${photo ? " has-photo" : ""}`.trim()}>
          {photo ? (
            <span className="ds-tc-photo">
              <MediaImage media={photo.media} picture={photo.picture} sizes="120px" aspect="none" rounded="none" alt="" className="h-full w-full" />
            </span>
          ) : null}
          <span className="ds-eyebrow is-plain" lang={kindLang}>
            {kind}
          </span>
          <b {...record}>{row.title}</b>
          <Image className="ds-tc-logo" src={crest.src} width={crest.width} height={crest.height} alt="" unoptimized />
        </div>
      </div>
      <div className="ds-stack ds-g12 ds-pub-body">
        <div className="ds-row ds-g8 ds-wrapr">
          <span className="ds-badge" lang={kindLang}>
            {kind}
          </span>
          {row.area ? (
            <Link className="ds-badge is-line" href={localizeHref(`/research/${row.area.slug}`, locale)} {...areaVoice}>
              {row.area.title}
            </Link>
          ) : null}
        </div>
        <Heading className="ds-h3" {...record}>
          <Link className="ds-tlink" href={href}>
            {row.title}
          </Link>
        </Heading>
        {row.authors.length > 0 ? (
          <p className="ds-meta ds-pub-authors">
            <AuthorNames authors={row.authors} locale={locale} />
          </p>
        ) : null}
        <p className="ds-meta">
          {row.venue ? (
            <>
              <i {...record}>{row.venue}</i>
              <span aria-hidden="true"> · </span>
            </>
          ) : null}
          {row.year}
        </p>
      </div>
      <div className="ds-row ds-g8 ds-pub-act">
        <Link
          className="ds-btn is-sm is-gho"
          href={`${href}#cite`}
          aria-label={fill(text.citeLabel, { title: row.title })}
          lang={lang("publications.cite")}
        >
          {text.cite}
        </Link>
        {row.external ? (
          <a className="ds-btn is-sm is-gho" href={row.external.href} target="_blank" rel="noopener noreferrer">
            <span lang={lang(row.external.doi ? "publications.doi" : "publications.publisher")}>
              {row.external.doi ? text.doi : text.publisher}
            </span>
            <span className="ds-sr" lang={lang("publications.opensInNewTab")}>
              {" "}
              {text.opensInNewTab}
            </span>
          </a>
        ) : null}
        {row.pdf ? (
          <a className="ds-btn is-sm is-gho" href={row.pdf.href} lang={lang("publications.pdf")}>
            {text.pdf}
          </a>
        ) : null}
      </div>
    </article>
  );
}
