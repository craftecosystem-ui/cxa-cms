import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";

import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { Crumbs } from "@/components/site/ds/Crumbs";
import { FactStrip, type Fact } from "@/components/site/ds/FactStrip";
import { Mandala } from "@/components/site/ds/Mandala";
import { cn } from "@/lib/utils";

export interface NightStageProps {
  children: ReactNode;
  thread?: boolean;
  mandala?: false | "page" | "cover";
  bleed?: boolean;
  labelledBy?: string;
  className?: string;
}

export function NightStage({
  children,
  thread = true,
  mandala = false,
  bleed = true,
  labelledBy,
  className
}: NightStageProps) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-bleed-top={bleed ? "" : undefined}
      data-splash-off=""
      className={cn("ds-night ds-anim", className)}
    >
      <div aria-hidden="true" className="ds-glow" />
      {thread ? <div aria-hidden="true" className="ds-thread" /> : null}
      {mandala ? <Mandala size={mandala} /> : null}
      {children}
    </section>
  );
}

export type StageTitleSize = "display" | "h1" | "long";

export interface StageHeroProps {
  crumbs?: readonly BreadcrumbItem[];
  crumbsLabel: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  titleId?: string;
  titleSize?: StageTitleSize;
  deck?: ReactNode;
  actions?: ReactNode;
  media?: ReactNode;
  facts?: readonly Fact[];
  children?: ReactNode;
  mandala?: false | "page" | "cover";
  thread?: boolean;
  className?: string;
  copyFrame?: { lang?: "en"; dir?: "rtl"; "data-lang-frame"?: "" };
}

const TITLE_CLASS: Record<StageTitleSize, string> = {
  display: "ds-display",
  h1: "ds-h1",
  long: "ds-h1 is-long"
};

export function StageHero({
  crumbs = [],
  crumbsLabel,
  eyebrow,
  title,
  titleId,
  titleSize = "h1",
  deck,
  actions,
  media,
  facts = [],
  children,
  mandala = false,
  thread = true,
  className,
  copyFrame = {}
}: StageHeroProps) {
  return (
    <NightStage mandala={mandala} thread={thread} labelledBy={titleId} className={className}>
      <div className={cn("ds-wrap ds-rel ds-stage", !media && "is-single")}>
        <div className="ds-stack ds-g20">
          <Crumbs items={crumbs} label={crumbsLabel} />
          {eyebrow ? (
            <p className="ds-eyebrow" {...copyFrame}>
              {eyebrow}
            </p>
          ) : null}
          <h1 id={titleId} className={TITLE_CLASS[titleSize]} {...copyFrame}>
            {title}
          </h1>
          {deck ? (
            <p className="ds-deck ds-after-h1" {...copyFrame}>
              {deck}
            </p>
          ) : null}
          {actions ? <div className="ds-btn-row ds-after-h1">{actions}</div> : null}
          {children}
          <FactStrip facts={facts} />
        </div>
        {media ? <div className="ds-ph-media ds-settle">{media}</div> : null}
      </div>
    </NightStage>
  );
}
