/**
 * rings-check — every language's About ring words stay inside the innermost ring of motifs, and
 * never run into each other.
 *
 * The About page's drawing (components/site/ds/drawings/CentreRings.tsx) sets the Centre's five aims by
 * five nodes, inside the innermost ring of motifs (`ra-r6` in RingsArt.tsx, which starts at r 96 in the
 * drawing's units). Each language's words come from components/site/ds/drawings/words.tsx: the
 * catalogue's `drawings.rings.aims.*` where the language has them, otherwise the English aims in English
 * letters on their arcs. lib/drawings/ring-labels.ts places them: each label centred, moved within its
 * room, stepped down together when a set cannot fit at full size, and, when it cannot fit even then, the
 * whole set drawn as the stacked list at every width (`is-stack` on the drawing). A word one letter too
 * long runs into the motifs or into its neighbour, and nothing else catches it: the catalogue checks see a
 * valid string and the build sees a valid page.
 *
 * So this renders the real drawing with `react-dom/server` for every locale, with the words words.tsx
 * actually chooses, and reads the labels back out of the markup: their centre, baseline and size are the
 * component's own, never a copy of its layout. Each word is measured as the layout measures it, with
 * `labelAdvance` in lib/drawings/advance.ts and the label's own `lang`: the per-letter widths of the site's
 * own bold Noto fonts, and for Urdu, Kashmiri and Sindhi the word's shaped width from the font the site
 * serves (Noto Nastaliq Urdu, Noto Naskh Arabic), plus a margin of 6%.
 *
 *   - **Labels by their nodes** (a language's own words, on screens wider than 554 px): the far corner of
 *     each word (0.75 em above an upper label's baseline, 0.25 em below a lower one's) stays inside
 *     `CLEAR_RADIUS` (r 90.9, about 2 px inside the motifs with the 7 px halo every label is stroked
 *     with), and the two words of a pair keep `LABEL_GAP` (8 units) between them.
 *   - **Arc labels** (English letters, letter-spaced 0.08 em): the word fits its arc.
 *   - **Shaped widths** (Perso-Arabic words, whose letters join and stack): every such word on the ring
 *     or in the stack has its own entry in advance.ts's shaped table. A word without one is measured at
 *     twice its letters, which errs wide, and fails here, so its shaped width is added before it ships.
 *   - **The phone stack** (below 554 px, and at every width for a set drawn as the stack): after the
 *     stack's own step-down (`data-scale`) and before its CSS scale, no row reaches further than
 *     `STACK_CLEAR` (r 86.7, the widest row accepted after review, Urdu's first pair). The CSS scale
 *     (`--k` in drawings.css) is the same for every language, so a row that passes here stays as far inside
 *     the rings as the accepted ones at every width.
 *
 * The limits are exact, with no allowance: the layout leaves room for the drawing's rounding to one
 * decimal (`DRAWN_STEP` in ring-labels.ts, and a stepped-down size rounded down), so the label as drawn
 * is held to r 90.9 and to a gap of 8, and the last lines name the widest word and the closest pair.
 *
 * A set that is stepped down, on the ring or in the stack, or drawn as the stack is not a failure, but it is never silent: the last line
 * names every such language, so a shorter accurate word can be looked for.
 *
 *   npm run rings-check
 *
 * ⚠ The CSS import of CentreRings.tsx is answered with an empty module: plain node cannot load a style
 * sheet, and nothing this script reads comes from it.
 *
 * ⚠ WHAT IT CANNOT SEE: shaping outside Perso-Arabic. advance() adds up letters; an Indic script that joins
 * or stacks them can draw a little wider or narrower, which the 6% margin covers in the measurements made
 * so far. A new language's words are still looked at on the About page at phone and desktop widths.
 */

import Module from "node:module";

const WIDTH_MARGIN = 1.06;
const LATIN_SPACING = 0.08;
const ARABIC_SCRIPT = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/u;

interface Label {
  text: string;
  x: number;
  y: number;
  anchor: string;
  size: number;
  lang: string | undefined;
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
      x: Number(attribute(tag, "x") ?? 0),
      y: Number(attribute(tag, "y") ?? 0),
      anchor: attribute(tag, "text-anchor") ?? "start",
      size: Number(size ?? 0),
      lang: attribute(tag, "lang")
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

function span(label: Label, width: number): [number, number] {
  const left = label.anchor === "middle" ? label.x - width / 2 : label.anchor === "end" ? label.x - width : label.x;
  return [left, left + width];
}

async function main() {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { CentreRings } = await import("../components/site/ds/drawings/CentreRings");
  const { ringsDrawing } = await import("../components/site/ds/drawings/words");
  const { advance, labelAdvance, shapedAdvance } = await import("../lib/drawings/advance");
  const { CLEAR_RADIUS, LABEL_ASCENT, LABEL_DESCENT, LABEL_GAP, STACK_CLEAR } = await import("../lib/drawings/ring-labels");
  const { LOCALES } = await import("../lib/i18n/locales");

  const failures: string[] = [];
  const stacked: string[] = [];
  const stepped: string[] = [];
  const shrunk: string[] = [];
  const unshaped: string[] = [];
  let widestLevel = { radius: 0, where: "" };
  let widestStack = { radius: 0, where: "" };
  let narrowestGap = { gap: Infinity, where: "" };
  for (const locale of LOCALES) {
    const markup = renderToStaticMarkup(createElement(CentreRings, ringsDrawing(locale, "Centre")));
    const root = /<div\b[^>]*\bclass="([^"]*\bds-drw-rings\b[^"]*)"/.exec(markup)?.[1];
    if (root === undefined) throw new Error(`${locale}: the drawing has no ds-drw-rings root this check can find`);
    const isStack = root.split(/\s+/).includes("is-stack");
    const split = markup.indexOf('class="ra-core ra-narrow"');
    if (split === -1) throw new Error(`${locale}: the drawing has no phone stack this check can find`);
    const level = labels(markup.slice(0, split));
    const stack = labels(markup.slice(split));
    const scale = Number(/class="ra-stack" data-scale="([\d.]+)"/.exec(markup.slice(split))?.[1] ?? NaN);
    if (!(scale > 0 && scale <= 1)) throw new Error(`${locale}: the phone stack has no scale this check can read`);
    if (scale < 1) shrunk.push(`${locale} ${scale}`);
    const curved = arcs(markup.slice(0, split));
    if (stack.length !== 5) throw new Error(`${locale}: found ${stack.length} stacked aims, not 5`);
    if (isStack) {
      if (level.length > 0) throw new Error(`${locale}: drawn as the stack, yet ${level.length} aims are still set by their nodes`);
      stacked.push(locale);
    } else if (level.length + curved.length !== 5) {
      throw new Error(`${locale}: found ${level.length} aims by their nodes and ${curved.length} on arcs, not 5`);
    }

    const sizes = new Set<number>();
    const rows = new Map<number, Array<[number, number, string]>>();
    for (const label of level) {
      sizes.add(label.size);
      const width = labelAdvance(label.text, label.lang) * label.size * WIDTH_MARGIN;
      const [left, right] = span(label, width);
      const far = label.y < 0 ? label.y - LABEL_ASCENT * label.size : label.y + LABEL_DESCENT * label.size;
      const radius = Math.hypot(Math.max(Math.abs(left), Math.abs(right)), far);
      if (radius > widestLevel.radius) widestLevel = { radius, where: `${locale} "${label.text}"` };
      if (radius > CLEAR_RADIUS) {
        failures.push(`${locale}: "${label.text}" reaches r ${radius.toFixed(2)} by its node (${width.toFixed(1)} px at ${label.size} px); the limit is r ${CLEAR_RADIUS}`);
      }
      rows.set(label.y, [...(rows.get(label.y) ?? []), [left, right, label.text]]);
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a[0] - b[0]);
      for (let index = 1; index < row.length; index += 1) {
        const [, end, first] = row[index - 1] as [number, number, string];
        const [start, , second] = row[index] as [number, number, string];
        if (start - end < narrowestGap.gap) narrowestGap = { gap: start - end, where: `${locale} "${first}" and "${second}"` };
        if (start - end < LABEL_GAP) {
          failures.push(`${locale}: "${first}" and "${second}" are ${(start - end).toFixed(2)} apart by their nodes; they need ${LABEL_GAP}`);
        }
      }
    }
    const step = [...sizes].filter((size) => size !== 16 && size !== 17);
    if (step.length > 0) stepped.push(`${locale} ${step.join("/")} px`);

    for (const arc of curved) {
      const width = (advance(arc.text) + LATIN_SPACING * Array.from(arc.text).length) * arc.size;
      if (width > arc.length) failures.push(`${locale}: "${arc.text}" is ${width.toFixed(1)} px on an arc of ${arc.length.toFixed(1)} px`);
    }
    for (const label of [...level, ...stack]) {
      if (ARABIC_SCRIPT.test(label.text) && shapedAdvance(label.text, label.lang) === undefined && !unshaped.includes(`${locale} "${label.text}"`)) {
        unshaped.push(`${locale} "${label.text}"`);
      }
    }
    for (const label of stack) {
      const width = labelAdvance(label.text, label.lang) * label.size;
      const [left, right] = span(label, width);
      const far = label.y < 0 ? label.y - 0.75 * label.size : label.y + 0.25 * label.size;
      const radius = scale * Math.hypot(Math.max(Math.abs(left), Math.abs(right)), far);
      if (radius > widestStack.radius) widestStack = { radius, where: `${locale} "${label.text}"` };
      if (radius > STACK_CLEAR) {
        failures.push(`${locale}: "${label.text}" reaches r ${radius.toFixed(2)} in the phone stack (${width.toFixed(1)} px at scale ${scale}); the limit is r ${STACK_CLEAR}`);
      }
    }
  }

  if (unshaped.length > 0) {
    failures.push(`no shaped width in lib/drawings/advance.ts for ${unshaped.join(", ")}; add each word's width from the font the site serves`);
  }
  if (failures.length > 0) {
    console.error(`rings-check: ${failures.length} About ring word(s) would run into the motifs or each other:\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(
    `rings-check: the About ring words of all ${LOCALES.length} languages fit inside the motifs.\n` +
      `  widest by a node: ${widestLevel.where} at r ${widestLevel.radius.toFixed(3)}, the limit r ${CLEAR_RADIUS.toFixed(3)}\n` +
      `  closest pair: ${narrowestGap.where} ${narrowestGap.gap.toFixed(3)} apart, the least ${LABEL_GAP.toFixed(3)}\n` +
      `  widest in the phone stack: ${widestStack.where} at r ${widestStack.radius.toFixed(3)}, the limit r ${STACK_CLEAR.toFixed(3)}`
  );
  console.log(`  stepped down to fit: ${stepped.join(", ") || "none"}`);
  console.log(`  phone stack stepped down to fit: ${shrunk.join(", ") || "none"}`);
  console.log(`  drawn as the stacked list at every width: ${stacked.join(", ") || "none"}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
