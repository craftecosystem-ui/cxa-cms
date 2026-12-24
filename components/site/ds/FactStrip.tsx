import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface Fact {
  label: string;
  value: ReactNode;
}

export interface FactStripProps {
  facts: readonly Fact[];
  className?: string;
}

export function FactStrip({ facts, className }: FactStripProps) {
  if (facts.length === 0) return null;
  return (
    <dl className={cn("ds-facts", className)}>
      {facts.map((fact) => (
        <div key={fact.label} className="ds-fact">
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
