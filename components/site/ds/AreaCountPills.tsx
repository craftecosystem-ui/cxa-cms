import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { formatCount, plural } from "@/lib/i18n/format";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, type Messages } from "@/lib/i18n/messages";
import { areaCounts, type AreaCount } from "@/lib/research/area-counts";
import { cn } from "@/lib/utils";

export interface AreaCountPillsProps {
  slug: string;
  projects: number;
  publications: number;
  locale: Locale;
  text: Messages["research"];
  night?: boolean;
}

export function AreaCountPills({ slug, projects, publications, locale, text, night = false }: AreaCountPillsProps) {
  const counts = areaCounts(slug, { projects, publications });
  return (
    <div className={cn("ds-counts", night && "is-night")}>
      <CountPill
        count={counts.projects}
        locale={locale}
        word={plural(locale, text.index.projects, projects)}
        label={plural(locale, text.index.projectsLabel, projects)}
        lang={englishFallback(locale, "research.index.projects")}
      />
      <CountPill
        count={counts.publications}
        locale={locale}
        word={plural(locale, text.index.publications, publications)}
        label={plural(locale, text.index.publicationsLabel, publications)}
        lang={englishFallback(locale, "research.index.publications")}
      />
    </div>
  );
}

function CountPill({
  count,
  word,
  label,
  locale,
  lang
}: {
  count: AreaCount;
  word: string;
  label: string;
  locale: Locale;
  lang: "en" | undefined;
}) {
  const body = (
    <>
      <b>{formatCount(locale, count.count)}</b>
      <span lang={lang}>{word}</span>
    </>
  );
  if (!count.href) return <span className="ds-count">{body}</span>;
  return (
    <Link className="ds-count" href={localizeHref(count.href, locale)} aria-label={label}>
      {body}
      <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
    </Link>
  );
}
