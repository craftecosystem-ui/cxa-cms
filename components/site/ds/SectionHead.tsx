import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface SectionHeadProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  titleId?: string;
  level?: 2 | 3;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function SectionHead({ eyebrow, title, titleId, level = 2, action, children, className }: SectionHeadProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={cn("ds-sec-head", className)}>
      <div className="ds-stack ds-g16">
        {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
        <Heading id={titleId} className={level === 2 ? "ds-h2" : "ds-h3"}>
          {title}
        </Heading>
        {children}
      </div>
      {action}
    </div>
  );
}
