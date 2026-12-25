import "@/components/site/ds/design-system.css";

import Link from "next/link";

import { BreadcrumbJsonLd, crumbLang, type BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { localizeHref } from "@/lib/i18n/locales";
import { getRequestLocale } from "@/lib/i18n/request";
import { cn } from "@/lib/utils";

export interface CrumbsProps {
  items: readonly BreadcrumbItem[];
  label: string;
  className?: string;
}

export function Crumbs({ items, label, className }: CrumbsProps) {
  if (items.length === 0) return null;
  const locale = getRequestLocale();
  const lastIndex = items.length - 1;
  return (
    <>
      <nav aria-label={label} className={cn("ds-crumbs", className)}>
        <ol>
          {items.map((item, index) => (
            <li key={`${item.href}-${index}`}>
              {index > 0 ? (
                <span aria-hidden="true" className="ds-sep">
                  /
                </span>
              ) : null}
              {index === lastIndex ? (
                <b aria-current="page" lang={crumbLang(item, locale)}>
                  {item.name}
                </b>
              ) : (
                <Link href={localizeHref(item.href, locale)} lang={crumbLang(item, locale)}>
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <BreadcrumbJsonLd items={items} />
    </>
  );
}
