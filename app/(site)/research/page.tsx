import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Microscope } from "lucide-react";

import { CardGrid } from "@/components/site/CardGrid";
import { PageHero } from "@/components/site/PageHero";
import { ResearchAreaIcon } from "@/components/site/ResearchAreaIcon";
import { ResultSummary } from "@/components/site/ResultSummary";
import { liveStatusWhere } from "@/lib/content";
import { db } from "@/lib/db";
import { translateRecords } from "@/lib/i18n/content";
import { RECORD_FIELDS } from "@/lib/i18n/fields";
import { DEFAULT_LOCALE, isRtl, localizeHref, type Locale } from "@/lib/i18n/locales";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { prerenderSafe } from "@/lib/prerender";
import { pageMetadata } from "@/lib/seo";
import { cn, stableHash, truncateWords } from "@/lib/utils";

const AREA_LIMIT = 48;

export async function generateMetadata(): Promise<Metadata> {
  const text = getMessages().research;
  return pageMetadata({
    title: text.metaTitle,
    description: text.metaDescription,
    path: "/research"
  });
}

const COLOUR_SHAPE =
  /^(?:#[0-9a-f]{3,8}|(?:oklch|oklab|lab|lch|rgb|rgba|hsl|hsla|color)\([^;{}()]*\)|[a-z]{3,20})$/i;

function accentOf(value: string | null): string | null {
  const colour = value?.trim() ?? "";
  return colour && COLOUR_SHAPE.test(colour) ? colour : null;
}

interface AreaCardRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  icon: string | null;
  accentColor: string | null;
  projects: number;
  publications: number;
  inEnglish?: boolean;
}

type ResearchText = Messages["research"];

export const revalidate = 300;

export default async function ResearchIndexPage() {
  const live = liveStatusWhere();
  const locale = getRequestLocale();
  const messages = getMessages();
  const text = messages.research;

  const [englishAreas, areaTotal] = await prerenderSafe(
    "research",
    () =>
      Promise.all([
        db.orm.public.ResearchArea.where(live)
          .orderBy([(area) => area.sortOrder.asc(), (area) => area.title.asc(), (area) => area.id.asc()])
          .limit(AREA_LIMIT)
          .select("id", "slug", "title", "summary", "icon", "accentColor")
          .include("projects", (projects) => projects.where(live).count())
          .include("publications", (publications) => publications.where(live).count())
          .all(),
        db.orm.public.ResearchArea.where(live)
          .aggregate((rows) => ({ n: rows.count() }))
          .then(({ n }) => n)
      ]),
    [[], 0]
  );

  const areas = await localizeAreas(locale, englishAreas);
  const areasTruncated = areaTotal > areas.length;

  return (
    <>
      <PageHero
        eyebrow={text.eyebrow}
        title={text.title}
        description={text.description}
        breadcrumbs={[
          { name: messages.common.home, href: "/" },
          { name: text.crumb, href: "/research" }
        ]}
      />

      <section className="shell pb-16 md:pb-24">
        {areas.length > 0 ? (
          <ResultSummary
            shown={areas.length}
            total={areaTotal}
            noun={text.noun}
            truncated={areasTruncated}
            cap={areasTruncated ? AREA_LIMIT : undefined}
            omitted={areasTruncated ? areaTotal - areas.length : undefined}
            className="mb-8"
          />
        ) : null}

        <CardGrid
          columns={3}
          stagger
          empty={{
            icon: Microscope,
            headingLevel: 2,
            title: text.emptyTitle,
            description: text.emptyText
          }}
        >
          {areas.map((area) => (
            <ResearchAreaCard key={area.id} area={area} locale={locale} text={text} />
          ))}
        </CardGrid>
      </section>
    </>
  );
}

async function localizeAreas<A extends { title: string; summary: string | null }>(
  locale: Locale,
  areas: A[]
): Promise<(A & { inEnglish?: boolean })[]> {
  if (locale === DEFAULT_LOCALE) return areas;
  const rows = await translateRecords(locale, areas, RECORD_FIELDS.researchArea);
  return rows.map(({ value, translated }) => (translated ? value : { ...value, inEnglish: true }));
}

function ResearchAreaCard({ area, locale, text }: { area: AreaCardRow; locale: Locale; text: ResearchText }) {
  const recordLang = area.inEnglish ? "en" : undefined;
  const recordDir = recordLang && isRtl(locale) ? "ltr" : undefined;
  const recordFrame = recordLang ? "" : undefined;
  const accent = accentOf(area.accentColor);
  const titleId = `research-area-${stableHash(area.slug).toString(36)}`;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-line-200 bg-card",
        "transition duration-200 ease-out hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md",
        "active:translate-y-0 active:shadow-sm"
      )}
    >
      <span
        aria-hidden="true"
        style={accent ? { backgroundColor: accent } : undefined}
        className={cn("h-1 w-full", accent ? undefined : "bg-purple-200")}
      />

      <Link
        href={localizeHref(`/research/${area.slug}`, locale)}
        aria-labelledby={titleId}
        className="absolute inset-0 rounded-lg"
      />

      <div className="flex flex-1 flex-col p-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-purple-50 text-purple-700">
          <ResearchAreaIcon name={area.icon} aria-hidden="true" className="h-5 w-5" />
        </span>

        <h2
          id={titleId}
          lang={recordLang}
          dir={recordDir}
          data-lang-frame={recordFrame}
          className="display-title mt-5 text-balance text-lg leading-snug transition-colors group-hover:text-purple-700"
        >
          {area.title}
        </h2>

        {area.summary ? (
          <p lang={recordLang} dir={recordDir} data-lang-frame={recordFrame} className="mt-2 text-sm leading-relaxed text-ink-500">
            {truncateWords(area.summary, 160)}
          </p>
        ) : null}

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div>
            <dt className="field-label">{text.card.projects}</dt>
            <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums text-ink-900">{area.projects}</dd>
          </div>
          <div>
            <dt className="field-label">{text.card.publications}</dt>
            <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums text-ink-900">{area.publications}</dd>
          </div>
        </dl>

        <p className="mt-auto flex items-center gap-2 pt-6 text-sm font-medium text-purple-700">
          <span
            aria-hidden="true"
            style={accent ? { backgroundColor: accent } : undefined}
            className={cn("h-2 w-2 shrink-0 rounded-full", accent ? undefined : "bg-purple-300")}
          />
          {text.card.explore}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </p>
      </div>
    </article>
  );
}
