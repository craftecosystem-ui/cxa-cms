import type { CSSProperties, ReactNode } from "react";

import { advance } from "@/lib/drawings/advance";
import { cn } from "@/lib/utils";

export interface DrawingWord {
  text: ReactNode;
  plain: string;
  lang: string;
  rtl: boolean;
}

type Anchor = "start" | "middle" | "end";
type Adjust = "spacing" | "spacingAndGlyphs";

export interface WordProps {
  w: DrawingWord;
  className: string;
  size: number;
  room: number;
  fill?: boolean;
  path?: string;
  startOffset?: string;
  anchor?: Anchor;
  x?: number;
  y?: number;
  transform?: string;
  textLength?: number;
  adjust?: Adjust;
}

interface Fit {
  length?: number;
  adjust?: Adjust;
  fontSize?: number;
}

const MIN_SIZE = 12;

const FLIP: Record<Anchor, Anchor> = { start: "end", middle: "middle", end: "start" };

export function cssTimes(delay: string, span?: string): CSSProperties {
  const times: Record<string, string> = span ? { "--d": delay, "--s": span } : { "--d": delay };
  return times as CSSProperties;
}

function scriptFit(plain: string, size: number, room: number, fill: boolean): Fit {
  const natural = advance(plain) * size;
  if (natural <= 0) return {};
  if (fill) {
    const fontSize = Math.min(size * 1.25, Math.max(MIN_SIZE, size * 0.8, (size * room) / natural));
    return { length: room, adjust: "spacingAndGlyphs", fontSize: Math.round(fontSize * 100) / 100 };
  }
  return natural > room ? { length: room, adjust: "spacingAndGlyphs" } : {};
}

export function Word({
  w,
  className,
  size,
  room,
  fill = false,
  path,
  startOffset,
  anchor,
  x,
  y,
  transform,
  textLength,
  adjust
}: WordProps) {
  const english = w.lang === "en";
  const fit: Fit = english ? { length: textLength, adjust } : scriptFit(w.plain, size, room, fill);
  const style = fit.fontSize ? { fontSize: `${fit.fontSize}px` } : undefined;
  if (path) {
    return (
      <text className={cn("ds-word", className)} lang={w.lang} direction="ltr" style={style}>
        <textPath
          href={`#${path}`}
          startOffset={startOffset}
          textAnchor={anchor}
          textLength={fit.length}
          lengthAdjust={fit.adjust}
        >
          {w.text}
        </textPath>
      </text>
    );
  }
  const rtl = !english && w.rtl;
  return (
    <text
      className={cn("ds-word", className)}
      lang={w.lang}
      direction={rtl ? "rtl" : "ltr"}
      x={x}
      y={y}
      transform={transform}
      textAnchor={anchor && rtl ? FLIP[anchor] : anchor}
      textLength={fit.length}
      lengthAdjust={fit.adjust}
      style={style}
    >
      {w.text}
    </text>
  );
}
