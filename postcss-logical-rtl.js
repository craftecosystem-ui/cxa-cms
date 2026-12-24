"use strict";

/**
 * Right to left without a second stylesheet: every left and right in the compiled CSS, rewritten so it
 * follows the page's `dir`.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * Urdu, Kashmiri and Sindhi pages carry `dir="rtl"` on `<html>` (docs/ARCHITECTURE.md §8.11). The site
 * was written with physical classes — `ml-4`, `left-0`, `text-left`, `-translate-x-1/2`,
 * `bg-linear-to-r` — and rewriting a few hundred components to logical ones is not a change anybody can
 * review. So this runs after Tailwind, on the CSS it emits, and changes the declarations instead:
 *
 *   margin-, padding-, scroll-margin-, scroll-padding-left/right   → …-inline-start / -end
 *   left / right                                                   → inset-inline-start / -end
 *   border-left* / border-right*                                   → border-inline-start* / -end*
 *   border-top-left-radius and the other three corners             → border-start-start-radius …
 *   text-align: left / right                                       → start / end
 *   four-value margin, padding, inset, scroll-*, border-width/
 *   -style/-color and border-radius that differ left to right      → their block and inline halves
 *
 * In a left-to-right document every one of those is the same box as before. An English page renders
 * exactly as it did; only the bytes of its stylesheet differ.
 *
 * What has no logical keyword in the browsers the site supports is rewritten onto three custom
 * properties that app/globals.css sets on every `[dir]` element and that everything below inherits:
 *
 *   --tw-translate-x, translate, translate()/translateX()/translate3d() → × var(--rtl-sign, 1)
 *   float / clear: left / right               → var(--rtl-start-side, left) / var(--rtl-end-side, right)
 *   `to left` / `to right` in a gradient      → to var(--rtl-start-side, left) / to var(--rtl-end-side, right)
 *
 * `float: inline-start` would be the keyword, but Chrome has it only from 118 and the site supports
 * 111. Each fallback is the original value, so where nothing sets the property — every English page —
 * the declaration computes to exactly what was written.
 *
 * ⚠ A RULE THAT MUST STAY PHYSICAL SAYS SO WITH `--rtl-mirror: none`. A comment would not survive:
 * in production Tailwind minifies its output before this plugin sees it. The marker leaves every
 * declaration of that rule alone, and is removed. It is for geometry that belongs to a picture, not to
 * the reading direction — `.cxa-crop` places a crop box measured from the image's left edge.
 *
 * NOT TOUCHED: anything from node_modules (maplibre's controls are positioned for a map, which does not
 * mirror); `@font-face`, `@page`, `@property` and the other descriptor blocks; and values that are a
 * bare `0`. Inline styles and positions written by script are out of its reach; §8.11 lists them.
 *
 * Registered in postcss.config.js after `@tailwindcss/postcss`, by absolute path, because Turbopack
 * requires plugins from its own chunk rather than from the project.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const MARKER = "--rtl-mirror";

const DESCRIPTOR_AT_RULES = new Set([
  "font-face",
  "page",
  "property",
  "counter-style",
  "font-feature-values",
  "font-palette-values"
]);

const LOGICAL = new Map([
  ["margin-left", "margin-inline-start"],
  ["margin-right", "margin-inline-end"],
  ["padding-left", "padding-inline-start"],
  ["padding-right", "padding-inline-end"],
  ["scroll-margin-left", "scroll-margin-inline-start"],
  ["scroll-margin-right", "scroll-margin-inline-end"],
  ["scroll-padding-left", "scroll-padding-inline-start"],
  ["scroll-padding-right", "scroll-padding-inline-end"],
  ["left", "inset-inline-start"],
  ["right", "inset-inline-end"],
  ["border-left", "border-inline-start"],
  ["border-right", "border-inline-end"],
  ["border-left-width", "border-inline-start-width"],
  ["border-right-width", "border-inline-end-width"],
  ["border-left-style", "border-inline-start-style"],
  ["border-right-style", "border-inline-end-style"],
  ["border-left-color", "border-inline-start-color"],
  ["border-right-color", "border-inline-end-color"],
  ["border-top-left-radius", "border-start-start-radius"],
  ["border-top-right-radius", "border-start-end-radius"],
  ["border-bottom-left-radius", "border-end-start-radius"],
  ["border-bottom-right-radius", "border-end-end-radius"]
]);

/** Shorthands whose four values run top, right, bottom, left, and the logical pair each splits into. */
const BOX_SHORTHANDS = new Map([
  ["margin", ["margin-block", "margin-inline"]],
  ["padding", ["padding-block", "padding-inline"]],
  ["inset", ["inset-block", "inset-inline"]],
  ["scroll-margin", ["scroll-margin-block", "scroll-margin-inline"]],
  ["scroll-padding", ["scroll-padding-block", "scroll-padding-inline"]],
  ["border-width", ["border-block-width", "border-inline-width"]],
  ["border-style", ["border-block-style", "border-inline-style"]],
  ["border-color", ["border-block-color", "border-inline-color"]]
]);

const SIDE_VARIABLE = { left: "var(--rtl-start-side, left)", right: "var(--rtl-end-side, right)" };

const CSS_WIDE = /^(initial|inherit|unset|revert|revert-layer|none)$/i;

/** Whitespace- or comma-separated parts of a value, never splitting inside brackets or quotes. */
function split(value, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = "";
  for (const char of value) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    const splits = separator === "," ? char === "," : /\s/.test(char);
    if (depth === 0 && splits) {
      if (separator === "," || current !== "") parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (separator === "," || current !== "") parts.push(current);
  return parts;
}

function isZero(value) {
  return /^[-+]?0*\.?0+([a-z%]+)?$/i.test(value.trim());
}

/** The horizontal component, sign-flipped by the page's direction. `null` where nothing would change. */
function signed(value) {
  const trimmed = value.trim();
  if (trimmed === "" || isZero(trimmed) || CSS_WIDE.test(trimmed) || trimmed.includes("--rtl-sign")) return null;
  return `calc(${trimmed} * var(--rtl-sign, 1))`;
}

/** `translate(x, y)`, `translateX(x)` and `translate3d(x, y, z)`: the first argument of each, signed. */
function mirrorTransformFunctions(value) {
  const pattern = /\b(translate3d|translateX|translate)\(/gi;
  let output = "";
  let cursor = 0;
  let match;
  while ((match = pattern.exec(value)) !== null) {
    const open = match.index + match[0].length;
    let depth = 1;
    let close = open;
    while (close < value.length && depth > 0) {
      if (value[close] === "(") depth += 1;
      else if (value[close] === ")") depth -= 1;
      if (depth > 0) close += 1;
    }
    if (depth !== 0) break;
    const inner = value.slice(open, close);
    const [first] = split(inner, ",");
    const replacement = signed(first);
    output += value.slice(cursor, open);
    output += replacement === null ? inner : inner.replace(first.trim(), replacement);
    cursor = close;
    pattern.lastIndex = close;
  }
  return output + value.slice(cursor);
}

/** `translate: x [y [z]]`. Tailwind's own `var(--tw-translate-x)` is left to the variable's rewrite. */
function mirrorTranslate(value) {
  const parts = split(value, " ");
  if (parts.length === 0 || parts[0].startsWith("var(--tw-translate-x")) return value;
  const replacement = signed(parts[0]);
  if (replacement === null) return value;
  return [replacement, ...parts.slice(1)].join(" ");
}

function mirrorGradientSides(value) {
  return value.replace(/\b(to\s+(?:(?:top|bottom)\s+)?)(left|right)\b/gi, (_, lead, side) =>
    `${lead}${SIDE_VARIABLE[side.toLowerCase()]}`
  );
}

/** The four corners of a `border-radius` part, in the order top-left, top-right, bottom-right, bottom-left. */
function corners(part) {
  const [a, b = a, c = a, d = b] = split(part, " ");
  return [a, b, c, d];
}

function replaceWith(decl, entries) {
  for (const [prop, value] of entries) decl.cloneBefore({ prop, value });
  decl.remove();
}

function rewriteShorthand(decl, halves) {
  if (decl.value.includes("var(")) return;
  const parts = split(decl.value, " ");
  if (parts.length !== 4 || parts[1] === parts[3]) return;
  const [top, right, bottom, left] = parts;
  replaceWith(decl, [
    [halves[0], top === bottom ? top : `${top} ${bottom}`],
    [halves[1], `${left} ${right}`]
  ]);
}

function rewriteRadius(decl) {
  if (decl.value.includes("var(")) return;
  const [horizontal, vertical] = decl.value.split("/").map((part) => part.trim());
  const h = corners(horizontal);
  const v = vertical ? corners(vertical) : null;
  const symmetric = h[0] === h[1] && h[2] === h[3] && (!v || (v[0] === v[1] && v[2] === v[3]));
  if (symmetric) return;
  const corner = (index) => (v ? `${h[index]} ${v[index]}` : h[index]);
  replaceWith(decl, [
    ["border-start-start-radius", corner(0)],
    ["border-start-end-radius", corner(1)],
    ["border-end-end-radius", corner(2)],
    ["border-end-start-radius", corner(3)]
  ]);
}

function insideDescriptorBlock(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "atrule" && DESCRIPTOR_AT_RULES.has(parent.name.toLowerCase())) return true;
  }
  return false;
}

function keptPhysical(decl) {
  const rule = decl.parent;
  return Boolean(rule && rule.nodes && rule.nodes.some((node) => node.type === "decl" && node.prop === MARKER));
}

function rewrite(decl) {
  const prop = decl.prop.toLowerCase();

  const logical = LOGICAL.get(prop);
  if (logical) {
    decl.prop = logical;
    return;
  }

  const halves = BOX_SHORTHANDS.get(prop);
  if (halves) {
    rewriteShorthand(decl, halves);
    return;
  }

  const value = decl.value;
  const keyword = value.trim().toLowerCase();

  switch (prop) {
    case "border-radius":
      rewriteRadius(decl);
      return;
    case "text-align":
      if (keyword === "left") decl.value = "start";
      else if (keyword === "right") decl.value = "end";
      return;
    case "float":
    case "clear":
      if (keyword === "left" || keyword === "right") decl.value = SIDE_VARIABLE[keyword];
      return;
    case "--tw-translate-x": {
      const replacement = signed(value);
      if (replacement !== null) decl.value = replacement;
      return;
    }
    case "--tw-gradient-position":
      decl.value = mirrorGradientSides(value);
      return;
    case "translate":
      decl.value = mirrorTranslate(value);
      return;
    case "transform":
    case "-webkit-transform":
      decl.value = mirrorTransformFunctions(value);
      return;
    default:
      if (/gradient\(/i.test(value) && !/url\(/i.test(value)) decl.value = mirrorGradientSides(value);
  }
}

function logicalRtl() {
  return {
    postcssPlugin: "logical-rtl",
    OnceExit(root) {
      const file = (root.source && root.source.input && root.source.input.file) || "";
      if (file.includes("node_modules")) return;
      const markers = [];
      root.walkDecls((decl) => {
        if (decl.prop === MARKER) {
          markers.push(decl);
          return;
        }
        if (insideDescriptorBlock(decl) || keptPhysical(decl)) return;
        rewrite(decl);
      });
      for (const marker of markers) marker.remove();
    }
  };
}

logicalRtl.postcss = true;

module.exports = logicalRtl;
