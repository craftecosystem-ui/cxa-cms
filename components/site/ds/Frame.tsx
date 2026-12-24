import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type FrameRatio = "a219" | "a169" | "a1610" | "a43" | "a32" | "a45" | "a34" | "a11";

export interface FrameProps {
  children: ReactNode;
  ratio?: FrameRatio;
  radius?: 12 | 16 | 24;
  credit?: ReactNode;
  className?: string;
}

const RATIO_CLASS: Record<FrameRatio, string> = {
  a219: "ds-a219",
  a169: "ds-a169",
  a1610: "ds-a1610",
  a43: "ds-a43",
  a32: "ds-a32",
  a45: "ds-a45",
  a34: "ds-a34",
  a11: "ds-a11"
};

const RADIUS_CLASS = { 12: "ds-r12", 16: "ds-r16", 24: "ds-r24" } as const;

export function Frame({ children, ratio, radius, credit, className }: FrameProps) {
  return (
    <div className={cn("ds-media", ratio && RATIO_CLASS[ratio], radius && RADIUS_CLASS[radius], className)}>
      {children}
      {credit ? <span className="ds-credit">{credit}</span> : null}
    </div>
  );
}
