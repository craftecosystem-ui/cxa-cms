import type { Locale } from "@/lib/i18n/locales";

/**
 * Filling the interface text's placeholders. Client-safe, and deliberately tiny: every message is a
 * plain string (or a one/other pair) so a slice of the dictionary can be handed to a client component
 * as a prop, and the words themselves never ship in a client bundle.
 */

export interface Plural {
  one: string;
  other: string;
}

/** `fill("Showing {count} of {total}", { count: 3, total: 9 })`. Unknown placeholders stay visible. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/** Latin digits in every language, as Indian government Hindi and the site's own figures use. */
export function formatCount(locale: Locale, value: number): string {
  return new Intl.NumberFormat(`${locale}-IN-u-nu-latn`).format(value);
}

/** The one/other form for a count, with `{count}` filled. Hindi and Bengali treat 0 and 1 as one. */
export function plural(locale: Locale, forms: Plural, count: number, extra: Record<string, string | number> = {}): string {
  const rule = new Intl.PluralRules(`${locale}-IN`).select(count);
  return fill(rule === "one" ? forms.one : forms.other, { ...extra, count: formatCount(locale, count) });
}
