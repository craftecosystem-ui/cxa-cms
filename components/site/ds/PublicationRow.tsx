import "@/components/site/ds/design-system.css";

import Image from "next/image";
import Link from "next/link";

import { parseAuthorLine } from "@/lib/citation";
import type { PublicationKind } from "@/lib/enums";
import { fill, plural } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";

const SHOWN_AUTHORS = 4;
const SHORTEN_ABOVE = 5;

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
  authorLine: string;
  venue: string | null;
  year: number;
  area: { slug: string; title: string; english: boolean } | null;
  external: { href: string; doi: boolean } | null;
  pdf: { href: string } | null;
}

function ShortAuthorLine({ locale, authorLine }: { locale: Locale; authorLine: string }) {
  const record = voiceOf(locale, true);
  const parsed = parseAuthorLine(authorLine);
  if (parsed.length <= SHORTEN_ABOVE) return <span {...record}>{authorLine}</span>;
  const names = parsed
    .slice(0, SHOWN_AUTHORS)
    .map((author) => (author.given ? `${author.given} ${author.family}` : author.family))
    .join(", ");
  const template = plural(locale, getMessages().publications.others, parsed.length - SHOWN_AUTHORS);
  const [before = "", after = ""] = template.split("{names}");
  return (
    <span lang={englishFallback(locale, "publications.others")}>
      {before}
      <span {...record}>{names}</span>
      {after}
    </span>
  );
}

export function PublicationRow({ row, locale, headingLevel = 3 }: { row: PublicationRowData; locale: Locale; headingLevel?: 2 | 3 }) {
  const text = getMessages().publications;
  const lang = (key: Parameters<typeof englishFallback>[1]) => englishFallback(locale, key);
  const record = voiceOf(locale, true);
  const areaVoice = voiceOf(locale, row.area?.english ?? false);
  const kind = text.kinds[row.kind];
  const kindLang = lang(`publications.kinds.${row.kind}`);
  const tone = COVER_TONE[row.kind];
  const crest = tone === "is-gold" ? CREST_DARK : CREST_LIGHT;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = localizeHref(`/publications/${row.slug}`, locale);

  return (
    <article className="ds-pubx has-cover">
      <div className="ds-pub-cover" aria-hidden="true">
        <div className={`ds-tcover ${tone}`.trim()}>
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
        <p className="ds-meta">
          <ShortAuthorLine locale={locale} authorLine={row.authorLine} />
        </p>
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
