import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export interface PagerStrings {
  pages: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  number: (page: number) => string;
  lang?: "en";
}

export interface PagerProps {
  page: number;
  totalPages: number;
  href: (page: number) => string;
  strings: PagerStrings;
}

type Entry = number | "gap-start" | "gap-end";

function entries(current: number, total: number): Entry[] {
  const start = Math.max(1, current - 1);
  const end = Math.min(total, current + 1);
  const list: Entry[] = [];
  if (start > 1) {
    list.push(1);
    if (start > 2) list.push("gap-start");
  }
  for (let page = start; page <= end; page += 1) list.push(page);
  if (end < total) {
    if (end < total - 1) list.push("gap-end");
    list.push(total);
  }
  return list;
}

export function Pager({ page, totalPages, href, strings }: PagerProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={strings.pages} lang={strings.lang} className="ds-pager">
      {page > 1 ? (
        <Link className="ds-btn is-gho is-sm" href={href(page - 1)} rel="prev">
          <ArrowLeft aria-hidden="true" className="ds-ic is-sm ds-flip" />
          {strings.previous}
        </Link>
      ) : null}
      <ol className="ds-chips">
        {entries(page, totalPages).map((entry) =>
          typeof entry === "number" ? (
            <li key={entry}>
              <Link
                className="ds-chip"
                href={href(entry)}
                aria-label={strings.page(entry)}
                aria-current={entry === page ? "page" : undefined}
              >
                {strings.number(entry)}
              </Link>
            </li>
          ) : (
            <li key={entry} aria-hidden="true" className="ds-pager-gap">
              …
            </li>
          )
        )}
      </ol>
      {page < totalPages ? (
        <Link className="ds-btn is-gho is-sm" href={href(page + 1)} rel="next">
          {strings.next}
          <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
        </Link>
      ) : null}
    </nav>
  );
}
