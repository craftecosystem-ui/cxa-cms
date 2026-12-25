/**
 * rings-check — every language's About ring words stay inside the innermost ring of motifs.
 *
 * The About page's drawing (components/site/ds/drawings/CentreRings.tsx) sets the Centre's five aims by
 * five nodes, inside the innermost ring of motifs (`ra-r6` in RingsArt.tsx, which starts at r 96 in the
 * drawing's units). Each language's words come from components/site/ds/drawings/words.tsx: the
 * catalogue's `drawings.rings.aims.*` where the language has them, otherwise the English aims in English
 * letters on their arcs. A word one letter too long runs into the motifs, and nothing else catches it: the
 * catalogue checks see a valid string and the build sees a valid page.
 *
 * So this renders the real drawing with `react-dom/server` for every locale, with the words words.tsx
 * actually chooses, and reads the labels back out of the markup: their position, anchor and size are the
 * component's own, never a copy of its layout. Each word is measured with the drawing's own width
 * estimate (lib/drawings/advance.ts, the one the component lays its labels out with).
 *
 *   - **Level labels** (a language's own words, by their nodes, on screens wider than 554 px): the far
 *     corner of a word's ink may reach r 90.9 and no further. That is the widest label accepted after
 *     review (Urdu کھوجیں and بنائیں); with the 7 px halo every label is stroked with, its ink then ends
 *     about 2 px inside the motifs. Ink is taken as 12 units above an upper label's baseline and 4 below a
 *     lower one's, the measure the language reviews used.
 *   - **Arc labels** (English letters, letter-spaced 0.08 em): the word fits its arc.
 *   - **The phone stack** (below 554 px the five aims stack over the network): no row reaches further
 *     than r 86.7 before the stack's scale, the widest row accepted after review (Urdu's first pair). The
 *     scale (`--k` in drawings.css) is the same for every language, so a row that passes here stays as far
 *     inside the rings as the accepted ones at every width.
 *
 *   npm run rings-check
 *
 * ⚠ The CSS import of CentreRings.tsx is answered with an empty module: plain node cannot load a style
 * sheet, and nothing this script reads comes from it.
 *
 * ⚠ WHAT IT CANNOT SEE: the real font's widths. advance() is an estimate, which is why the limits are the
 * accepted labels rather than the motifs' own radius, and why a new language's words are still looked at
 * on the About page at phone and desktop widths.
 */

import Module from "node:module";

const LEVEL_CEILING = 90.9;
const STACK_CEILING = 86.7;
const INK_ABOVE = 12 / 16;
const INK_BELOW = 4 / 16;
const LEVEL_INK_ABOVE = 12;
const LEVEL_INK_BELOW = 4;
const LATIN_SPACING = 0.08;

interface Label {
  text: string;
  lang: string;
  x: number;
  y: number;
  anchor: string;
  size: number;
}

interface Arc {
  text: string;
  length: number;
  size: number;
}

const extensions = (Module as unknown as { _extensions: Record<string, (module: { exports: unknown }) => void> })._extensions;
extensions[".css"] = (module) => {
  module.exports = {};
};

function decode(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}

function attribute(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
}

function labels(markup: string): Label[] {
  const found: Label[] = [];
  for (const match of markup.matchAll(/<text\b([^>]*\bclass="ra-lab ra-col[^"]*"[^>]*)>([^<]*)<\/text>/g)) {
    const tag = match[1] ?? "";
    const size = /font-size:\s*([\d.]+)px/.exec(attribute(tag, "style") ?? "")?.[1];
    found.push({
      text: decode(match[2] ?? ""),
      lang: attribute(tag, "lang") ?? "",
      x: Number(attribute(tag, "x") ?? 0),
      y: Number(attribute(tag, "y") ?? 0),
      anchor: attribute(tag, "text-anchor") ?? "start",
      size: Number(size ?? 0)
    });
  }
  return found;
}

function arcs(markup: string): Arc[] {
  const paths = new Map<string, string>();
  for (const match of markup.matchAll(/<path\b([^>]*)\/?>/g)) {
    const id = attribute(match[1] ?? "", "id");
    const d = attribute(match[1] ?? "", "d");
    if (id && d) paths.set(id, d);
  }
  const found: Arc[] = [];
  const pattern = /<text\b([^>]*\bclass="ra-lab is-latin"[^>]*)><textPath\b([^>]*)>([^<]*)<\/textPath><\/text>/g;
  for (const match of markup.matchAll(pattern)) {
    const size = Number(/font-size:\s*([\d.]+)px/.exec(attribute(match[1] ?? "", "style") ?? "")?.[1] ?? 0);
    const d = paths.get((attribute(match[2] ?? "", "href") ?? "").replace(/^#/, "")) ?? "";
    const numbers = /M(-?[\d.]+) (-?[\d.]+)A([\d.]+) [\d.]+ \d \d \d (-?[\d.]+) (-?[\d.]+)/.exec(d);
    if (!numbers) throw new Error(`the arc of "${match[3]}" is not an arc this check can read: ${d}`);
    const [ax, ay, radius, bx, by] = numbers.slice(1).map(Number) as [number, number, number, number, number];
    const angle = 2 * Math.asin(Math.min(1, Math.hypot(bx - ax, by - ay) / (2 * radius)));
    found.push({ text: decode(match[3] ?? ""), length: radius * angle, size });
  }
  return found;
}

function reach(label: Label, width: number): number {
  const left = label.anchor === "middle" ? label.x - width / 2 : label.anchor === "end" ? label.x - width : label.x;
  return Math.max(Math.abs(left), Math.abs(left + width));
}

async function main() {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { CentreRings } = await import("../components/site/ds/drawings/CentreRings");
  const { ringsDrawing } = await import("../components/site/ds/drawings/words");
  const { advance } = await import("../lib/drawings/advance");
  const { LOCALES } = await import("../lib/i18n/locales");

  const failures: string[] = [];
  let widestLevel = 0;
  let widestStack = 0;
  for (const locale of LOCALES) {
    const markup = renderToStaticMarkup(createElement(CentreRings, ringsDrawing(locale, "Centre")));
    const split = markup.indexOf('class="ra-core ra-narrow"');
    if (split === -1) throw new Error(`${locale}: the drawing has no phone stack this check can find`);
    const level = labels(markup.slice(0, split));
    const stack = labels(markup.slice(split));
    const curved = arcs(markup.slice(0, split));
    if (level.length + curved.length !== 5 || stack.length !== 5) {
      throw new Error(`${locale}: found ${level.length} level, ${curved.length} arc and ${stack.length} stacked aims, not 5 and 5`);
    }
    for (const label of level) {
      const width = advance(label.text) * label.size;
      const ink = label.y < 0 ? label.y - LEVEL_INK_ABOVE : label.y + LEVEL_INK_BELOW;
      const radius = Math.hypot(reach(label, width), ink);
      widestLevel = Math.max(widestLevel, radius);
      if (Math.round(radius * 10) / 10 > LEVEL_CEILING) {
        failures.push(`${locale}: "${label.text}" reaches r ${radius.toFixed(1)} by its node (${width.toFixed(1)} px); the limit is r ${LEVEL_CEILING}`);
      }
    }
    for (const arc of curved) {
      const width = (advance(arc.text) + LATIN_SPACING * Array.from(arc.text).length) * arc.size;
      if (width > arc.length) failures.push(`${locale}: "${arc.text}" is ${width.toFixed(1)} px on an arc of ${arc.length.toFixed(1)} px`);
    }
    for (const label of stack) {
      const width = advance(label.text) * label.size;
      const ink = label.y < 0 ? label.y - INK_ABOVE * label.size : label.y + INK_BELOW * label.size;
      const radius = Math.hypot(reach(label, width), ink);
      widestStack = Math.max(widestStack, radius);
      if (Math.round(radius * 10) / 10 > STACK_CEILING) {
        failures.push(`${locale}: "${label.text}" reaches r ${radius.toFixed(1)} in the phone stack (${width.toFixed(1)} px); the limit is r ${STACK_CEILING}`);
      }
    }
  }

  if (failures.length > 0) {
    console.error(`rings-check: ${failures.length} About ring word(s) would run into the motifs:\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(
    `rings-check: the About ring words of all ${LOCALES.length} languages fit (widest by a node r ${widestLevel.toFixed(1)} of ${LEVEL_CEILING}, widest in the phone stack r ${widestStack.toFixed(1)} of ${STACK_CEILING}).`
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
