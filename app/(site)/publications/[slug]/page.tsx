import "@/components/site/ds/design-system.css";

import { cache, Fragment, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { or } from "@prisma/orm-postgres/orm-client";
import { Download, ExternalLink } from "lucide-react";

import { CitationStyles } from "@/components/site/ds/CitationStyles";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { PublicationRow } from "@/components/site/ds/PublicationRow";
import { SectionHead } from "@/components/site/ds/SectionHead";
import { DocumentFrame } from "@/components/site/DocumentFrame";
import { houseProseTypeset } from "@/components/site/ProseArticle";
import { MediaImage } from "@/components/ui/MediaImage";
import { publicationDisplayVenue } from "@/lib/citation";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, intlLocales } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { voiceOf } from "@/lib/i18n/voice";
import { framingAssets, withBaseAsset } from "@/lib/media/framing";
import { pictureFromMap, type ScreenFraming } from "@/lib/media/screens";
import { MEDIA_IMAGE } from "@/lib/media/select";
import { fullAuthorList } from "@/lib/publications/authors";
import { citationEntries } from "@/lib/publications/citations";
import { safeExternalHref } from "@/lib/safe-href";
import { pageMetadata, scholarlyArticleJsonLd, serializeJsonLd } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { typesetClassName } from "@/lib/typography/typeset";
import { cn, formatBytes, truncateWords } from "@/lib/utils";

import { bareDoi, doiUrl } from "../filters";
import { publicationRows, publicationRowSelect } from "../rows";

export const revalidate = 300;

const MORE_CAP = 3;

const publicationSelect = db.orm.public.Publication.fragment((publications) =>
  publications
    .select(
      "id",
      "slug",
      "kind",
      "title",
      "abstract",
      "authorLine",
      "venue",
      "publisher",
      "volume",
      "issue",
      "pages",
      "year",
      "month",
      "doi",
      "isbn",
      "issn",
      "patentNumber",
      "arxivId",
      "url",
      "bibtex",
      "keywords",
      "pdfFileId",
      "publishedAt",
      "updatedAt"
    )
    .include("researchArea", (area) => area.select("id", "slug", "title", "summary"))
    .include("projects", (projects) =>
      projects
        .where(liveStatusWhere())
        .orderBy((project) => project.title.asc())
        .select("slug", "title", "tagline", "summary")
    )
    .include("authors", (authors) =>
      authors
        .where((author) => author.person.some({ ...liveStatusWhere(), isVisible: true }))
        .orderBy((author) => author.position.asc())
        .select("position")
        .include("person", (person) =>
          person.select("id", "slug", "name", "photoId", "photoScreens").include("photo", (photo) => photo.with(MEDIA_IMAGE))
        )
    )
);

const loadPublication = cache(async (slug: string) => {
  const publication = await db.orm.public.Publication.where({ ...liveStatusWhere(), slug }).with(publicationSelect).first();
  if (!publication) return null;
  return {
    ...publication,
    keywords: (publication.keywords ?? []).filter((keyword): keyword is string => keyword !== null && keyword.trim().length > 0),
    centreAuthors: publication.authors.flatMap((author) => (author.person ? [author.person] : []))
  };
});

function framingOf(value: JsonValue | null | undefined): ScreenFraming | null {
  return (value ?? null) as unknown as ScreenFraming | null;
}

function publishedLabel(locale: Locale, year: number, month: number | null): string {
  if (typeof month !== "number" || month < 1 || month > 12) return String(year);
  return new Intl.DateTimeFormat(intlLocales(locale, "-u-nu-latn"), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, Math.trunc(month) - 1, 1))
  );
}

function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter((part) => /\p{L}/u.test(part));
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function joinNames(locale: Locale, nodes: readonly ReactNode[]): ReactNode[] {
  if (nodes.length <= 1) return [...nodes];
  const parts = new Intl.ListFormat(intlLocales(locale), { type: "conjunction", style: "long" }).formatToParts(
    nodes.map((_, index) => `\u0000${index}\u0000`)
  );
  return parts.map((part, index) => {
    if (part.type === "literal") return <Fragment key={`l-${index}`}>{part.value}</Fragment>;
    const at = Number(part.value.replace(/\u0000/g, ""));
    return <Fragment key={`n-${index}`}>{nodes[at]}</Fragment>;
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const publication = await loadPublication(slug);
  const text = getMessages().publications;
  if (!publication) {
    return pageMetadata({ title: text.publication.notFound, path: `/publications/${slug}`, noIndex: true });
  }
  const venue = publicationDisplayVenue(publication);
  return pageMetadata({
    title: publication.title,
    description: publication.abstract?.trim()
      ? publication.abstract
      : `${publication.authorLine} (${publication.year}). ${venue ?? text.kinds[publication.kind]}.`,
    path: `/publications/${publication.slug}`,
    type: "article",
    publishedTime: publication.publishedAt,
    modifiedTime: publication.updatedAt,
    authors: [publication.authorLine],
    keywords: publication.keywords
  });
}

export default async function PublicationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const features = await getSettingCached("features");
  if (!features.publications) notFound();

  const publication = await loadPublication(slug);
  if (!publication) notFound();

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.publications;
  const page = text.publication;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const record = voiceOf(locale, true);
  const now = new Date();

  const moreWhere = db.orm.public.Publication.where({ ...liveStatusWhere(), year: publication.year }).where((row) =>
    row.id.neq(publication.id)
  );

  const [pdf, moreRows, typeset, branding, areaText, projectText] = await Promise.all([
    publication.pdfFileId
      ? db.orm.public.FileAsset.where({ id: publication.pdfFileId, deletedAt: null, isPublic: true })
          .where((file) => or(file.expiresAt.isNull(), file.expiresAt.gt(now)))
          .select("slug")
          .include("versions", (versions) =>
            versions
              .orderBy((version) => version.version.desc())
              .limit(1)
              .select("mimeType", "byteSize", "previewObjectKey")
          )
          .first()
      : Promise.resolve(null),
    moreWhere
      .orderBy([(row) => row.title.asc(), (row) => row.id.asc()])
      .limit(MORE_CAP)
      .with(publicationRowSelect)
      .all(),
    houseProseTypeset(),
    getSettingCached("branding"),
    publication.researchArea ? translateRecords(locale, [publication.researchArea], RECORD_FIELDS.researchArea) : Promise.resolve([]),
    translateRecords(locale, publication.projects, RECORD_FIELDS.project)
  ]);

  const framings = publication.centreAuthors.map((person) => framingOf(person.photoScreens));
  const [more, framingMedia] = await Promise.all([publicationRows(locale, moreRows), framingAssets(...framings)]);

  const doi = doiUrl(publication.doi);
  const external = doi ?? safeExternalHref(publication.url);
  const venue = publicationDisplayVenue(publication);
  const published = publishedLabel(locale, publication.year, publication.month);
  const kind = text.kinds[publication.kind];
  const kindLang = lang(`publications.kinds.${publication.kind}`);
  const area = publication.researchArea
    ? {
        slug: publication.researchArea.slug,
        title: areaText[0]?.value.title ?? publication.researchArea.title,
        voice: voiceOf(locale, areaText[0] ? !areaText[0].translated : false)
      }
    : null;
  const projects = publication.projects.map((project, index) => ({
    slug: project.slug,
    title: projectText[index]?.value.title ?? project.title,
    voice: voiceOf(locale, projectText[index] ? !projectText[index].translated : false)
  }));
  const { authors, unplaced } = fullAuthorList(publication.authorLine, publication.centreAuthors);
  const listed = [
    ...authors,
    ...unplaced.map((person) => ({ name: person.name, person }))
  ];
  const personIndex = new Map(publication.centreAuthors.map((person, index) => [person.id, index]));
  const pdfVersion = pdf?.versions[0] ?? null;
  const pdfFramable =
    pdfVersion !== null && (pdfVersion.previewObjectKey !== null || pdfVersion.mimeType.toLowerCase() === "application/pdf");
  const pdfHref = pdf ? `/api/public/files/${pdf.slug}` : null;
  const abstract = publication.abstract?.trim() ?? "";

  const authLine = joinNames(
    locale,
    listed.map((author, index) =>
      author.person ? (
        <Link key={`a-${index}`} href={localizeHref(`/people/${author.person.slug}`, locale)} {...record}>
          {author.name}
        </Link>
      ) : (
        <span key={`a-${index}`} {...record}>
          {author.name}
        </span>
      )
    )
  );

  const details: { term: string; termKey: MessageKey | null; value: ReactNode }[] = [];
  const addDetail = (termKey: MessageKey | null, term: string, value: ReactNode | null | undefined) => {
    if (value === null || value === undefined || value === "") return;
    details.push({ term, termKey, value });
  };
  addDetail("publications.publication.type", page.type, <span lang={kindLang}>{kind}</span>);
  const venueTerm = publication.kind === "BOOK_CHAPTER" ? page.chapterIn : page.publishedIn;
  addDetail(
    publication.kind === "BOOK_CHAPTER" ? "publications.publication.chapterIn" : "publications.publication.publishedIn",
    venueTerm,
    publication.venue?.trim() ? <i {...record}>{publication.venue.trim()}</i> : null
  );
  addDetail("publications.publication.publisherLabel", page.publisherLabel, publication.publisher?.trim() ? <span {...record}>{publication.publisher.trim()}</span> : null);
  addDetail(
    publication.month ? "publications.publication.published" : "publications.publication.year",
    publication.month ? page.published : page.year,
    published
  );
  addDetail("publications.publication.volume", page.volume, publication.volume?.trim());
  addDetail("publications.publication.issue", page.issue, publication.issue?.trim());
  addDetail("publications.publication.pages", page.pages, publication.pages?.trim());
  addDetail(
    "publications.doi",
    text.doi,
    doi ? (
      <a className="ds-lnk" href={doi} target="_blank" rel="noopener noreferrer">
        {bareDoi(publication.doi)}
      </a>
    ) : null
  );
  const arxiv = publication.arxivId?.trim().replace(/^arxiv:\s*/i, "") ?? "";
  addDetail(
    null,
    "arXiv",
    arxiv ? (
      <a className="ds-lnk" href={`https://arxiv.org/abs/${arxiv}`} target="_blank" rel="noopener noreferrer">
        arXiv:{arxiv}
      </a>
    ) : null
  );
  addDetail("publications.publication.isbn", page.isbn, publication.isbn?.trim());
  addDetail("publications.publication.issn", page.issn, publication.issn?.trim());
  addDetail("publications.publication.patent", page.patent, publication.patentNumber?.trim());
  addDetail(
    "publications.publication.area",
    page.area,
    area ? (
      <Link className="ds-lnk" href={localizeHref(`/research/${area.slug}`, locale)} {...area.voice}>
        {area.title}
      </Link>
    ) : null
  );
  addDetail(
    "publications.publication.project",
    projects.length === 1 ? page.project.one : page.project.other,
    projects.length > 0 ? (
      <span className="ds-stack ds-g4">
        {projects.map((project) => (
          <Link key={project.slug} className="ds-lnk" href={localizeHref(`/projects/${project.slug}`, locale)} {...project.voice}>
            {project.title}
          </Link>
        ))}
      </span>
    ) : null
  );

  const jsonLd = scholarlyArticleJsonLd({
    organisationName: branding.siteName,
    title: publication.title,
    authorLine: publication.authorLine,
    year: publication.year,
    venue: publication.venue,
    doi: bareDoi(publication.doi),
    path: `/publications/${publication.slug}`
  });

  return (
    <div className="ds-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

      <section className="ds-phero" aria-labelledby="publication-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/publications" },
              { name: truncateWords(publication.title, 60), href: `/publications/${publication.slug}` }
            ]}
          />
          <div className="ds-stack ds-g20 ds-pub-head">
            <div className="ds-row ds-g8 ds-wrapr">
              <span className="ds-badge" lang={kindLang}>
                {kind}
              </span>
              {area ? (
                <Link className="ds-badge is-line" href={localizeHref(`/research/${area.slug}`, locale)} {...area.voice}>
                  {area.title}
                </Link>
              ) : null}
            </div>
            <h1 id="publication-title" className="ds-h1 is-long" {...record}>
              {publication.title}
            </h1>
            {listed.length > 0 ? (
              <p className="ds-lead ds-authline">
                {authLine}
              </p>
            ) : null}
            <p className="ds-meta">
              {venue ? (
                <>
                  <i {...record}>{venue}</i>
                  <span aria-hidden="true"> · </span>
                </>
              ) : null}
              {published}
            </p>
            <div className="ds-btn-row">
              {external ? (
                <a className="ds-btn is-pri" href={external} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" className="ds-ic is-sm" />
                  <span lang={lang("publications.publication.viewAtPublisher")}>{page.viewAtPublisher}</span>
                  <span className="ds-sr" lang={lang("publications.opensInNewTab")}>
                    {" "}
                    {text.opensInNewTab}
                  </span>
                </a>
              ) : null}
              {pdfHref ? (
                <a className={cn("ds-btn", external ? "is-gho" : "is-pri")} href={pdfHref}>
                  <Download aria-hidden="true" className="ds-ic is-sm" />
                  <span lang={lang(pdfVersion ? "publications.publication.downloadSize" : "publications.publication.download")}>
                    {pdfVersion ? fill(page.downloadSize, { size: formatBytes(pdfVersion.byteSize) }) : page.download}
                  </span>
                </a>
              ) : null}
              <a className="ds-btn is-gho" href="#cite" lang={lang("publications.cite")}>
                {text.cite}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="ds-band is-after-hero">
        <div className="ds-wrap ds-grid is-top">
          <div className="ds-c7 ds-stack ds-g48">
            <section id="cite" aria-labelledby="cite-title" className="ds-stack ds-g24">
              <h2 id="cite-title" className="ds-h3" lang={lang("publications.publication.citeTitle")}>
                {page.citeTitle}
              </h2>
              <CitationStyles
                id="publication-cite"
                styleLabel={page.style}
                styles={citationEntries(publication)}
                copy={{ label: page.copy, done: page.copied, failed: page.copyFailed, lang: lang("publications.publication.copy") }}
                note={page.citeHelp}
                styleLang={lang("publications.publication.style")}
                noteLang={lang("publications.publication.citeHelp")}
                paneVoice={record}
              />
            </section>

            {abstract ? (
              <section aria-labelledby="abstract-title" className="ds-stack ds-g16">
                <h2 id="abstract-title" className="ds-h3" lang={lang("publications.publication.abstract")}>
                  {page.abstract}
                </h2>
                <div className={typesetClassName(typeset)} {...record}>
                  <p className="whitespace-pre-line">{abstract}</p>
                </div>
              </section>
            ) : null}

            {pdfFramable && pdf ? (
              <section aria-labelledby="fulltext-title" className="ds-stack ds-g16">
                <h2 id="fulltext-title" className="ds-h3" lang={lang("publications.publication.fullText")}>
                  {page.fullText}
                </h2>
                <DocumentFrame
                  src={`/api/public/files/${encodeURIComponent(pdf.slug)}/inline`}
                  title={fill(page.fullTextFrame, { title: publication.title })}
                  height="lg"
                />
              </section>
            ) : null}
          </div>

          <aside className="ds-c5 ds-side ds-stack ds-g32">
            {details.length > 0 ? (
              <div className="ds-card ds-stack ds-g20">
                <p className="ds-eyebrow" lang={lang("publications.publication.details")}>
                  {page.details}
                </p>
                <dl className="ds-kv">
                  {details.map((item) => (
                    <Fragment key={item.term}>
                      <dt lang={item.termKey ? lang(item.termKey) : undefined}>{item.term}</dt>
                      <dd>{item.value}</dd>
                    </Fragment>
                  ))}
                </dl>
              </div>
            ) : null}

            {listed.length > 0 ? (
              <section aria-labelledby="authors-title" className="ds-stack ds-g16">
                <h2 id="authors-title" className="ds-eyebrow" lang={lang("publications.publication.authors")}>
                  {fill(page.authors, { count: formatCount(locale, listed.length) })}
                </h2>
                <ol className="ds-authors">
                  {listed.map((author, index) => {
                    if (!author.person) {
                      return (
                        <li key={`x-${index}`}>
                          <span className="ds-arow is-ext">
                            <span className="ds-avatar is-sm is-initials" aria-hidden="true">
                              {initialsOf(author.name)}
                            </span>
                            <span className="ds-stack">
                              <span {...record}>{author.name}</span>
                              <small lang={lang("publications.publication.notAtCentre")}>{page.notAtCentre}</small>
                            </span>
                          </span>
                        </li>
                      );
                    }
                    const person = author.person;
                    const at = personIndex.get(person.id) ?? -1;
                    return (
                      <li key={`p-${person.id}`}>
                        <Link className="ds-arow" href={localizeHref(`/people/${person.slug}`, locale)}>
                          {person.photo ? (
                            <span className="ds-avatar is-sm">
                              <MediaImage
                                media={person.photo}
                                picture={pictureFromMap(
                                  person.photoId,
                                  framings[at] ?? null,
                                  withBaseAsset(framingMedia, person.photoId, person.photo)
                                )}
                                aspect="none"
                                rounded="none"
                                sizes="36px"
                                alt=""
                              />
                            </span>
                          ) : (
                            <span className="ds-avatar is-sm is-initials" aria-hidden="true">
                              {initialsOf(author.name)}
                            </span>
                          )}
                          <span {...record}>{author.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null}

            {publication.keywords.length > 0 ? (
              <section aria-labelledby="keywords-title" className="ds-stack ds-g16">
                <h2 id="keywords-title" className="ds-eyebrow" lang={lang("publications.publication.keywords")}>
                  {page.keywords}
                </h2>
                <ul className="ds-keywords" {...record}>
                  {publication.keywords.map((keyword) => (
                    <li key={keyword} className="ds-badge is-line">
                      {keyword}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </aside>
        </div>
      </section>

      {more.length > 0 ? (
        <section className="ds-band is-tint" aria-labelledby="more-title">
          <div className="ds-wrap">
            <SectionHead
              eyebrow={<span lang={lang("publications.publication.moreEyebrow")}>{fill(page.moreEyebrow, { year: String(publication.year) })}</span>}
              title={<span lang={lang("publications.publication.moreTitle")}>{page.moreTitle}</span>}
              titleId="more-title"
              action={
                <Link className="ds-btn is-gho" href={localizeHref("/publications", locale)} lang={lang("publications.publication.allPublications")}>
                  {page.allPublications}
                </Link>
              }
            />
            <div>
              {more.map((row) => (
                <PublicationRow key={row.id} row={row} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
