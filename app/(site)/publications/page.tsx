import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Download } from "lucide-react";

import { NewsletterSignup } from "@/components/site/NewsletterSignup";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar, type ToolbarActive } from "@/components/site/ds/ListToolbar";
import { listToolbarStrings } from "@/components/site/ds/toolbar-strings";
import { Pager } from "@/components/site/ds/Pager";
import { PublicationRow, type PublicationRowData } from "@/components/site/ds/PublicationRow";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import type { PublicationKind } from "@/lib/enums";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import { localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { pageMetadata } from "@/lib/seo";
import { getSettingCached } from "@/lib/settings/service";
import { yearMonthParam } from "@/lib/time-range";

import {
  BIBTEX_EXPORT_CAP,
  bibtexExportHref,
  DEFAULT_PUBLICATION_SORT,
  hasPublicationFilters,
  parsePublicationFilters,
  PUBLICATION_KIND_ORDER,
  PUBLICATION_SORTS,
  PUBLICATIONS_PAGE_SIZE,
  PUBLICATIONS_RESULT_CAP,
  publicationOrder,
  publicationQuery,
  publicationsHref,
  type PublicationFilters
} from "./filters";
import { publicationRows, publicationRowSelect } from "./rows";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const text = getMessages().publications;
  return pageMetadata({ title: text.metaTitle, description: text.metaDescription, path: "/publications" });
}

function groupByYear(rows: readonly PublicationRowData[]): { year: number; rows: PublicationRowData[] }[] {
  const groups: { year: number; rows: PublicationRowData[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.year === row.year) last.rows.push(row);
    else groups.push({ year: row.year, rows: [row] });
  }
  return groups;
}

function paramsOf(filters: PublicationFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.q) params.q = filters.q;
  if (filters.kinds.length === 1 && filters.kinds[0]) params.kind = filters.kinds[0];
  if (filters.years[0] !== undefined) params.year = String(filters.years[0]);
  if (filters.from) params.from = yearMonthParam(filters.from);
  if (filters.to) params.to = yearMonthParam(filters.to);
  if (filters.areas[0]) params.area = filters.areas[0];
  if (filters.authors[0]) params.author = filters.authors[0];
  if (filters.sort !== DEFAULT_PUBLICATION_SORT) params.sort = filters.sort;
  return params;
}

export default async function PublicationsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const features = await getSettingCached("features");
  if (!features.publications) notFound();

  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.publications;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);

  const raw = await searchParams;
  const parsed = parsePublicationFilters(raw);
  const filters: PublicationFilters =
    parsed.kinds.length > 0 ? { ...parsed, kinds: parsed.kinds.slice(0, 1) } : { ...parsed, kindRequested: false };
  const where = publicationQuery(filters);
  const filtering = hasPublicationFilters(filters);
  const anyKind = publicationQuery({ ...filters, kinds: [], kindRequested: false });
  const anyTime = publicationQuery({ ...filters, years: [], yearRequested: false, from: null, to: null });

  const maxPage = Math.max(1, Math.ceil(PUBLICATIONS_RESULT_CAP / PUBLICATIONS_PAGE_SIZE));
  const inRange = filters.page <= maxPage;
  const skip = inRange ? (filters.page - 1) * PUBLICATIONS_PAGE_SIZE : 0;
  const areaSlug = filters.areas[0] ?? null;
  const authorSlug = filters.authors[0] ?? null;

  const [matched, kindCounts, yearCounts, timeCounts, areaRow, authorRow, rows] = await Promise.all([
    where.aggregate((publications) => ({ n: publications.count() })).then(({ n }) => n),
    anyKind
      .groupBy("kind")
      .orderBy((row) => row.kind.asc())
      .aggregate((publications) => ({ count: publications.count() })),
    where
      .groupBy("year")
      .orderBy((row) => row.year.desc())
      .aggregate((publications) => ({ count: publications.count() })),
    anyTime
      .groupBy("year")
      .orderBy((row) => row.year.desc())
      .aggregate((publications) => ({ count: publications.count() })),
    areaSlug
      ? db.orm.public.ResearchArea.where({ ...liveStatusWhere(), slug: areaSlug }).select("slug", "title", "summary").first()
      : Promise.resolve(null),
    authorSlug
      ? db.orm.public.Person.where({ ...liveStatusWhere(), slug: authorSlug }).select("slug", "name").first()
      : Promise.resolve(null),
    inRange
      ? where.orderBy(publicationOrder(filters.sort)).offset(skip).limit(PUBLICATIONS_PAGE_SIZE).with(publicationRowSelect).all()
      : Promise.resolve([])
  ]);

  const [shown, areaTitle] = await Promise.all([
    publicationRows(locale, rows),
    areaRow
      ? translateRecords(locale, [areaRow], RECORD_FIELDS.researchArea).then(([row]) => ({
          title: row?.value.title ?? areaRow.title,
          english: row ? !row.translated : false
        }))
      : Promise.resolve(null)
  ]);

  const reachable = Math.min(matched, PUBLICATIONS_RESULT_CAP);
  const totalPages = Math.max(1, Math.ceil(reachable / PUBLICATIONS_PAGE_SIZE));
  const beyondEnd = matched > 0 && (!inRange || filters.page > totalPages);
  const kindCount = new Map<PublicationKind, number>(kindCounts.map((row) => [row.kind, row.count]));
  const allCount = [...kindCount.values()].reduce((sum, value) => sum + value, 0);
  const yearCount = new Map<number, number>(yearCounts.map((row) => [row.year, row.count]));
  const grouped = filters.sort !== "title";
  const action = localizeHref("/publications", locale);
  const hrefFor = (next: PublicationFilters, page: number | null = null) => localizeHref(publicationsHref(next, { page }), locale);

  const rawYear = [raw.year].flat()[0]?.trim() ?? "";
  const active: ToolbarActive[] = [
    areaSlug
      ? {
          key: "area",
          label: fill(text.filters.area, { value: areaTitle?.title ?? areaSlug }),
          lang: areaTitle?.english ? "en" : lang("publications.filters.area"),
          href: hrefFor({ ...filters, areas: [] })
        }
      : null,
    authorSlug
      ? {
          key: "author",
          label: fill(text.filters.author, { value: authorRow?.name ?? authorSlug }),
          lang: lang("publications.filters.author"),
          href: hrefFor({ ...filters, authors: [] })
        }
      : null,
    filters.yearRequested && filters.years.length === 0
      ? {
          key: "year",
          label: fill(text.filters.year, { value: rawYear }),
          lang: lang("publications.filters.year"),
          href: hrefFor({ ...filters, years: [], yearRequested: false })
        }
      : null,
    filters.q
      ? {
          key: "q",
          label: fill(text.filters.query, { value: filters.q }),
          lang: lang("publications.filters.query"),
          href: hrefFor({ ...filters, q: "" })
        }
      : null
  ].flatMap((entry) => (entry ? [entry] : []));
  const clearHref = hrefFor({ ...filters, q: "", kinds: [], kindRequested: false, years: [], yearRequested: false, from: null, to: null, areas: [], authors: [] });

  const kinds = PUBLICATION_KIND_ORDER.filter((kind) => (kindCount.get(kind) ?? 0) > 0);

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="publications-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: text.crumb, href: "/publications" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("publications.eyebrow")}>
              {text.eyebrow}
            </p>
            <h1 id="publications-title" className="ds-h1 ds-measure-wide" lang={lang("publications.title")}>
              {text.title}
            </h1>
            <p className="ds-deck" lang={lang("publications.deck")}>
              {text.deck}
            </p>
          </div>
          <ListToolbar
            id="publications"
            action={action}
            params={filters.page > 1 ? { ...paramsOf(filters), page: String(filters.page) } : paramsOf(filters)}
            label={text.filters.label}
            formatCount={count}
            className="ds-hero-tools"
            strings={listToolbarStrings(locale)}
            locale={locale}
            active={active}
            clearHref={clearHref}
            time={{
              years: timeCounts.map((row) => ({ value: row.year, count: row.count })),
              year: filters.years[0] ?? null,
              from: filters.from,
              to: filters.to
            }}
            groups={[
              {
                name: "kind",
                label: text.filters.type,
                labelLang: lang("publications.filters.type"),
                allLabel: text.filters.typeAll,
                allLang: lang("publications.filters.typeAll"),
                allCount: allCount,
                value: filters.kinds.length === 1 ? (filters.kinds[0] ?? null) : null,
                options: kinds.map((kind) => ({
                  value: kind,
                  label: text.kinds[kind],
                  count: kindCount.get(kind) ?? 0,
                  lang: lang(`publications.kinds.${kind}`)
                }))
              },
              {
                name: "sort",
                sort: true,
                label: text.filters.sort,
                labelLang: lang("publications.filters.sort"),
                value: filters.sort,
                options: PUBLICATION_SORTS.map((option) => ({
                  value: option.value,
                  label: text.filters.sorts[option.value],
                  lang: lang(`publications.filters.sorts.${option.value}`)
                }))
              }
            ]}
            extra={
              matched > 0 ? (
                <a
                  className="ds-btn is-gho"
                  href={bibtexExportHref(filters)}
                  lang={lang(matched > BIBTEX_EXPORT_CAP ? "publications.bibtexFirst" : "publications.bibtexAll")}
                >
                  <Download aria-hidden="true" className="ds-ic is-sm" />
                  {matched > BIBTEX_EXPORT_CAP
                    ? fill(text.bibtexFirst, { count: count(BIBTEX_EXPORT_CAP) })
                    : plural(locale, text.bibtexAll, matched)}
                </a>
              ) : null
            }
          />
        </div>
      </section>

      <section className="ds-band is-after-hero is-close">
        <div className="ds-wrap">
          {beyondEnd ? (
            <EmptyNote
              icon={BookOpen}
              title={fill(text.pastEndTitle, { page: count(filters.page) })}
              titleLang={lang("publications.pastEndTitle")}
              action={
                <Link className="ds-btn is-gho" href={hrefFor(filters)} lang={lang("publications.firstPage")}>
                  {text.firstPage}
                </Link>
              }
            />
          ) : shown.length === 0 ? (
            filtering ? (
              <EmptyNote
                icon={BookOpen}
                title={text.noMatchTitle}
              titleLang={lang("publications.noMatchTitle")}
                text={text.noMatchText}
                action={
                  <Link className="ds-btn is-gho" href={action} scroll={false} lang={lang("publications.filters.clear")}>
                    {text.filters.clear}
                  </Link>
                }
              />
            ) : (
              <EmptyNote
                icon={BookOpen}
                title={text.emptyTitle}
              titleLang={lang("publications.emptyTitle")}
                text={text.emptyText}
                action={
                  <Link className="ds-btn is-gho" href={localizeHref("/research", locale)} lang={lang("publications.emptyAction")}>
                    {text.emptyAction}
                  </Link>
                }
              />
            )
          ) : grouped ? (
            groupByYear(shown).map((group) => {
              const headingId = `year-${group.year}`;
              const total = yearCount.get(group.year) ?? group.rows.length;
              return (
                <section key={group.year} aria-labelledby={headingId} className="ds-year">
                  <div className="ds-group-h">
                    <h2 id={headingId} className="ds-h3">
                      {group.year}
                    </h2>
                    <span className="ds-n">
                      <span aria-hidden="true">{count(total)}</span>
                      <span className="ds-sr" lang={lang("publications.yearCount")}>
                        {plural(locale, text.yearCount, total)}
                      </span>
                    </span>
                  </div>
                  {group.rows.map((row) => (
                    <PublicationRow key={row.id} row={row} locale={locale} />
                  ))}
                </section>
              );
            })
          ) : (
            <section aria-labelledby="publications-all">
              <h2 id="publications-all" className="ds-sr" lang={lang("publications.allHeading")}>
                {text.allHeading}
              </h2>
              {shown.map((row) => (
                <PublicationRow key={row.id} row={row} locale={locale} />
              ))}
            </section>
          )}

          {matched > PUBLICATIONS_RESULT_CAP && shown.length > 0 ? (
            <p className="ds-small ds-muted ds-list-notes" lang={lang("publications.capNote")}>
              {fill(text.capNote, { count: count(PUBLICATIONS_RESULT_CAP), total: count(matched) })}
            </p>
          ) : null}

          {shown.length > 0 ? (
            <Pager
              page={filters.page}
              totalPages={totalPages}
              href={(page) => hrefFor(filters, page)}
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

          <div className="ds-nl-gap">
            <NewsletterSignup
              source="publication"
              variant="ds"
              tone="paper"
              className="is-inline"
              headingLevel={2}
              eyebrow={text.newsletterEyebrow}
              heading={text.newsletterTitle}
              blurb={<span lang={lang("publications.newsletterNote")}>{text.newsletterNote}</span>}
              submitLabel={messages.chrome.footer.subscribe}
              strings={messages.chrome.newsletterSignup}
              locale={locale}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
