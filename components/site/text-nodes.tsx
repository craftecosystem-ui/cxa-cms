import { createElement, Fragment, type ReactNode } from "react";

import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

/**
 * Interface text that has to carry an element inside it. Client-safe, like `fill` in
 * lib/i18n/format.ts, which is the string form of the first function here.
 */

/**
 * A message whose placeholders are filled with nodes — a craft or place name from the database, marked
 * `lang="en"` inside a Hindi sentence. Empty pieces are dropped, so an English message renders the same
 * text nodes it did when its words were written inline in the JSX. Unknown placeholders stay visible.
 */
export function fillNodes(template: string, values: Readonly<Record<string, ReactNode>>): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of template.matchAll(/\{(\w+)\}/g)) {
    const key = match[1] ?? "";
    if (!(key in values)) continue;
    if (match.index > last) parts.push(template.slice(last, match.index));
    parts.push(values[key]);
    last = match.index + match[0].length;
  }
  if (last < template.length) parts.push(template.slice(last));
  return createElement(Fragment, null, ...parts);
}

/** A run of Latin-script words: "Centre of Excellence", "KalaVigyan", "iitkgp.ac.in". */
const LATIN_RUN = /[A-Za-z][A-Za-z0-9]*(?:[ .’'&–-]+[A-Za-z0-9]+)*/g;

/**
 * The English names inside a translated message — the Centre's name, which stays in English in every
 * language (docs/ARCHITECTURE.md §8.8), KalaVigyan, a domain — each marked `lang="en"`, so a screen
 * reader says them in English. On an English page the text comes back exactly as it was.
 */
export function markEnglish(text: string, locale: Locale): ReactNode {
  if (locale === DEFAULT_LOCALE) return text;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LATIN_RUN)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(createElement("span", { lang: "en" }, match[0]));
    last = match.index + match[0].length;
  }
  if (parts.length === 0) return text;
  if (last < text.length) parts.push(text.slice(last));
  return createElement(Fragment, null, ...parts);
}
