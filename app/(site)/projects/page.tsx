import "@/components/site/ds/design-system.css";

import type { Metadata } from "next";
import Link from "next/link";
import { and } from "@prisma/orm-postgres/orm-client";
import { FolderKanban } from "lucide-react";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { EmptyNote } from "@/components/site/ds/EmptyNote";
import { ListToolbar } from "@/components/site/ds/ListToolbar";
import { listToolbarStrings } from "@/components/site/ds/toolbar-strings";
import { Pager } from "@/components/site/ds/Pager";
import { ProjectCard } from "@/components/site/ds/ProjectCard";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import type { ProjectStatus } from "@/lib/enums";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { fill, formatCount, plural } from "@/lib/i18n/format";
import { localizeHref } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { prerenderSafe } from "@/lib/prerender";
import { projectCards, projectCardSelect } from "@/lib/projects/card";
import { projectListOrder } from "@/lib/projects/order";
import { pageMetadata } from "@/lib/seo";
import { hasTimeRange, parseTimeRange, rangeBounds, timeParams, yearTally } from "@/lib/time-range";

export const revalidate = 300;

const PAGE_SIZE = 12;
const AREA_OPTION_LIMIT = 60;
const YEAR_SCAN_LIMIT = 500;

const STAGE_ORDER: readonly ProjectStatus[] = ["ACTIVE", "COMPLETED", "PROPOSED", "ON_HOLD"];

function isProjectStatus(value: string): value is ProjectStatus {
  return (STAGE_ORDER as readonly string[]).includes(value);
}

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return typeof value === "string" ? value.trim() : "";
}

export async function generateMetadata(): Promise<Metadata> {
  const text = getMessages().projects;
  return pageMetadata({ title: text.metaTitle, description: text.metaDescription, path: "/projects" });
}

interface ProjectsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProjectsIndexPage({ searchParams }: ProjectsPageProps) {
  const params = await searchParams;
  const live = liveStatusWhere();
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.projects;
  const listing = messages.shared.listing;
  const lang = (key: MessageKey) => englishFallback(locale, key);
  const count = (value: number) => formatCount(locale, value);

  const requestedState = firstValue(params.state).toUpperCase();
  const requestedArea = firstValue(params.area);
  const requestedYear = firstValue(params.year);
  const requestedPage = Number.parseInt(firstValue(params.page), 10);
  const range = parseTimeRange(params);
  const ranged = hasTimeRange(range);

  const [areaRows, yearScan, stageRows] = await prerenderSafe(
    "projects facets",
    () =>
      Promise.all([
        db.orm.public.ResearchArea.where(live)
          .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc(), (area) => area.id.asc()])
          .limit(AREA_OPTION_LIMIT + 1)
          .select("id", "slug", "title", "summary")
          .all(),
        db.orm.public.Project.where(live)
          .where((project) => project.startedOn.isNotNull())
          .orderBy([(project) => project.startedOn.desc(), (project) => project.id.asc()])
          .limit(YEAR_SCAN_LIMIT + 1)
          .select("startedOn")
          .all(),
        Promise.all(
          STAGE_ORDER.map((state) =>
            db.orm.public.Project.where({ ...live, state })
              .aggregate((rows) => ({ n: rows.count() }))
              .then(({ n }) => [state, n] as const)
          )
        )
      ]),
    [[], [], []]
  );

  const areaOptionsTruncated = areaRows.length > AREA_OPTION_LIMIT;
  const englishAreas = areaRows.slice(0, AREA_OPTION_LIMIT);
  const translatedAreas = await translateRecords(locale, englishAreas, RECORD_FIELDS.researchArea);
  const areaTitle = new Map(
    englishAreas.map((area, index) => {
      const translated = translatedAreas[index];
      return [area.slug, { title: translated?.value.title ?? area.title, english: translated ? !translated.translated : false }];
    })
  );

  const yearScanTruncated = yearScan.length > YEAR_SCAN_LIMIT;
  const yearCounts = yearTally(
    yearScan.slice(0, YEAR_SCAN_LIMIT).map((row) => row.startedOn),
    null
  );
  const years = yearCounts.map((entry) => entry.value);

  const stageCounts = new Map<ProjectStatus, number>(stageRows);
  const allCount = [...stageCounts.values()].reduce((sum, value) => sum + value, 0);

  const ignored: { key: MessageKey; text: string }[] = [];

  const state = isProjectStatus(requestedState) ? requestedState : null;
  if (requestedState && !state) {
    ignored.push({ key: "projects.filters.stageIgnored", text: fill(text.filters.stageIgnored, { value: requestedState }) });
  }

  const areaSlug = requestedArea && areaTitle.has(requestedArea) ? requestedArea : null;
  if (requestedArea && !areaSlug) {
    ignored.push({ key: "projects.filters.areaIgnored", text: fill(text.filters.areaIgnored, { value: requestedArea }) });
  }

  const parsedYear = Number.parseInt(requestedYear, 10);
  const year = !ranged && Number.isFinite(parsedYear) && years.includes(parsedYear) ? parsedYear : null;
  if (requestedYear && !ranged && year === null) {
    ignored.push({ key: "projects.filters.yearIgnored", text: fill(text.filters.yearIgnored, { value: requestedYear }) });
  }

  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const bounds = rangeBounds(range, null);
  const where = db.orm.public.Project.where(live)
    .with((projects) => state !== null && projects.where({ state }))
    .with(
      (projects) =>
        areaSlug !== null && projects.where((project) => project.researchArea.some((area) => area.slug.eq(areaSlug)))
    )
    .with(
      (projects) =>
        year !== null &&
        projects.where((project) =>
          and(
            project.startedOn.gte(new Date(Date.UTC(year, 0, 1))),
            project.startedOn.lt(new Date(Date.UTC(year + 1, 0, 1)))
          )
        )
    )
    .with((projects) => bounds.gte !== null && projects.where((project) => project.startedOn.gte(bounds.gte as Date)))
    .with((projects) => bounds.lt !== null && projects.where((project) => project.startedOn.lt(bounds.lt as Date)));

  const [total, englishProjects] = await prerenderSafe(
    "projects",
    () =>
      Promise.all([
        where.aggregate((rows) => ({ n: rows.count() })).then(({ n }) => n),
        where
          .with(projectListOrder)
          .offset((page - 1) * PAGE_SIZE)
          .limit(PAGE_SIZE)
          .with(projectCardSelect)
          .all()
      ]),
    [0, []]
  );

  const projects = await projectCards(locale, englishProjects);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pastTheEnd = total > 0 && projects.length === 0 && page > totalPages;
  const hasFilters = Boolean(state || areaSlug || year !== null || ranged);

  const current: Record<string, string> = {};
  if (state) current.state = state;
  if (areaSlug) current.area = areaSlug;
  Object.assign(current, timeParams(year, range));
  const action = localizeHref("/projects", locale);
  const pageHref = (target: number) => {
    const query = new URLSearchParams(current);
    if (target > 1) query.set("page", String(target));
    const search = query.toString();
    return search ? `${action}?${search}` : action;
  };

  return (
    <div className="ds-page">
      <section className="ds-phero" aria-labelledby="projects-title">
        <div className="ds-wrap">
          <Crumbs
            label={messages.shared.breadcrumbs.label}
            items={[
              { name: messages.common.home, href: "/" },
              { name: messages.research.crumb, href: "/research" },
              { name: text.crumb, href: "/projects" }
            ]}
          />
          <div className="ds-stack ds-g20">
            <p className="ds-eyebrow" lang={lang("projects.eyebrow")}>
              {text.eyebrow}
            </p>
            <h1 id="projects-title" className="ds-h1 ds-measure-wide" lang={lang("projects.title")}>
              {text.title}
            </h1>
            <p className="ds-deck" lang={lang("projects.deck")}>
              {text.deck}
            </p>
          </div>
          <ListToolbar
            id="projects"
            action={action}
            params={page > 1 ? { ...current, page: String(page) } : current}
            label={text.filters.label}
            formatCount={count}
            className="ds-hero-tools"
            strings={listToolbarStrings(locale)}
            locale={locale}
            groups={[
              {
                name: "state",
                label: text.filters.stage,
                labelLang: lang("projects.filters.stage"),
                allLabel: text.filters.stageAll,
                allLang: lang("projects.filters.stageAll"),
                allCount: allCount,
                value: state,
                options: STAGE_ORDER.map((value) => ({
                  value,
                  label: text.stages[value],
                  count: stageCounts.get(value) ?? 0,
                  lang: lang(`projects.stages.${value}`)
                }))
              },
              {
                name: "area",
                label: text.filters.area,
                labelLang: lang("projects.filters.area"),
                allLabel: text.filters.areaAll,
                allLang: lang("projects.filters.areaAll"),
                value: areaSlug,
                options: englishAreas.map((area) => {
                  const shown = areaTitle.get(area.slug);
                  return { value: area.slug, label: shown?.title ?? area.title, lang: shown?.english ? "en" : undefined };
                })
              }
            ]}
            time={{
              label: text.filters.year,
              labelLang: lang("projects.filters.year"),
              anyLabel: text.filters.yearAll,
              anyLang: lang("projects.filters.yearAll"),
              years: yearCounts,
              year,
              from: range.from,
              to: range.to
            }}
          />
        </div>
      </section>

      <section className="ds-band is-after-hero">
        <div className="ds-wrap">
          {ignored.length > 0 || areaOptionsTruncated || yearScanTruncated ? (
            <div className="ds-stack ds-g8 ds-list-notes">
              {ignored.map((note) => (
                <p key={note.key} className="ds-small ds-muted" lang={lang(note.key)}>
                  {note.text}
                </p>
              ))}
              {areaOptionsTruncated ? (
                <p className="ds-small ds-muted" lang={lang("projects.filters.areaCap")}>
                  {fill(text.filters.areaCap, { count: count(AREA_OPTION_LIMIT) })}
                </p>
              ) : null}
              {yearScanTruncated ? (
                <p className="ds-small ds-muted" lang={lang("projects.filters.yearCap")}>
                  {fill(text.filters.yearCap, { count: count(YEAR_SCAN_LIMIT) })}
                </p>
              ) : null}
            </div>
          ) : null}

          {pastTheEnd ? (
            <EmptyNote
              icon={FolderKanban}
              title={fill(text.pastEndTitle, { page: count(page) })}
              titleLang={lang("projects.pastEndTitle")}
              action={
                <Link className="ds-btn is-gho" href={pageHref(1)} lang={lang("projects.firstPage")}>
                  {text.firstPage}
                </Link>
              }
            />
          ) : projects.length === 0 ? (
            hasFilters ? (
              <EmptyNote
                icon={FolderKanban}
                title={text.noMatchTitle}
              titleLang={lang("projects.noMatchTitle")}
                text={text.noMatchText}
                action={
                  <Link className="ds-btn is-gho" href={action} scroll={false} lang={lang("projects.clearFilters")}>
                    {text.clearFilters}
                  </Link>
                }
              />
            ) : (
              <EmptyNote
                icon={FolderKanban}
                title={text.emptyTitle}
              titleLang={lang("projects.emptyTitle")}
                text={text.emptyText}
                action={
                  <Link className="ds-btn is-gho" href={localizeHref("/research", locale)} lang={lang("projects.emptyAction")}>
                    {text.emptyAction}
                  </Link>
                }
              />
            )
          ) : (
            <>
              <p className="ds-meta ds-list-count" role="status" lang={lang("projects.showing")}>
                {plural(locale, text.showing, total, { shown: count(projects.length) })}
              </p>
              <ul className="ds-cols3" role="list">
                {projects.map((project) => (
                  <li key={project.id}>
                    <ProjectCard project={project} locale={locale} />
                  </li>
                ))}
              </ul>
              <Pager
                page={page}
                totalPages={totalPages}
                href={pageHref}
                strings={{
                  pages: listing.pages,
                  previous: listing.previous,
                  next: listing.next,
                  page: (target) => fill(listing.page, { page: count(target) }),
                  number: count,
                  lang: lang("shared.listing.pages")
                }}
              />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
