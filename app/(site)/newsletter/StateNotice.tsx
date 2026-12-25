import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Mail, MailCheck, TriangleAlert } from "lucide-react";

import { Crumbs } from "@/components/site/ds/Crumbs";
import { NightStage } from "@/components/site/ds/NightStage";
import type { BreadcrumbItem } from "@/components/site/Breadcrumbs";
import { NEWSLETTER_OUTCOME_ID } from "@/lib/newsletter/paths";
import type { NewsletterNotice } from "@/lib/newsletter/states";
import { cn } from "@/lib/utils";

const TONE_ICON = {
  done: Check,
  waiting: MailCheck,
  problem: TriangleAlert,
  left: Mail
} as const;

export function StateNotice({ notice, className }: { notice: NewsletterNotice; className?: string }) {
  const Icon = TONE_ICON[notice.tone];
  return (
    <div
      id={NEWSLETTER_OUTCOME_ID}
      tabIndex={-1}
      role={notice.tone === "problem" ? "alert" : "status"}
      className={cn("ds-nl-notice", `is-${notice.tone}`, className)}
    >
      <p className="ds-nl-notice-h">
        <Icon aria-hidden="true" className="ds-ic" />
        {notice.title}
      </p>
      <p className="ds-small">{notice.body}</p>
    </div>
  );
}

export interface StateLink {
  href: string;
  label: string;
  primary?: boolean;
  lang?: string;
}

export interface StateStageProps {
  crumbs: readonly BreadcrumbItem[];
  crumbsLabel: string;
  tone: keyof typeof TONE_ICON;
  title: string;
  deck: ReactNode;
  links?: readonly StateLink[];
  lang?: string;
  children?: ReactNode;
}

export function StateStage({ crumbs, crumbsLabel, tone, title, deck, links = [], lang, children }: StateStageProps) {
  const Icon = TONE_ICON[tone];
  return (
    <NightStage thread={false} labelledBy="nl-state-title" className="ds-nlpage is-state">
      <div
        id={NEWSLETTER_OUTCOME_ID}
        tabIndex={-1}
        className="ds-wrap ds-rel ds-stack ds-g24 ds-state-in"
      >
        <Crumbs items={crumbs} label={crumbsLabel} />
        <span className="ds-ring is-night" aria-hidden="true">
          <Icon className="ds-ic is-lg" />
        </span>
        <h1 id="nl-state-title" className="ds-h1" lang={lang}>
          {title}
        </h1>
        <p className="ds-deck" lang={lang}>
          {deck}
        </p>
        {children}
        {links.length > 0 ? (
          <div className="ds-btn-row is-center">
            {links.map((link) => (
              <Link key={link.href + link.label} className={cn("ds-btn", link.primary ? "is-pri" : "is-gho")} href={link.href} lang={link.lang}>
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </NightStage>
  );
}
