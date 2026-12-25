import "@/components/site/ds/design-system.css";

import type { ComponentType, ReactNode } from "react";
import { Search } from "lucide-react";

export interface EmptyNoteProps {
  title: string;
  titleLang?: "en";
  text?: ReactNode;
  action?: ReactNode;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  headingLevel?: 2 | 3;
}

export function EmptyNote({ title, titleLang, text, action, icon: Icon = Search, headingLevel = 2 }: EmptyNoteProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="ds-empty">
      <span className="ds-ring">
        <Icon aria-hidden="true" className="ds-ic" />
      </span>
      <Heading className="ds-h4" lang={titleLang}>
        {title}
      </Heading>
      {text ? <p className="ds-p ds-muted">{text}</p> : null}
      {action}
    </div>
  );
}
