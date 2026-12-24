import "@/components/site/ds/design-system.css";

import Link from "next/link";

import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { cn } from "@/lib/utils";

export interface CrumbsProps {
  items: readonly BreadcrumbItem[];
  label: string;
  className?: string;
}

export function Crumbs({ items, label, className }: CrumbsProps) {
  if (items.length === 0) return null;
  const lastIndex = items.length - 1;
  return (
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
              <b aria-current="page">{item.name}</b>
            ) : (
              <Link href={item.href}>{item.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
