import { localeTag, type LanguageCode, type Locale } from "@/lib/i18n/locales";

/**
 * Filling the interface text's placeholders. Client-safe, and deliberately tiny: every message is a
 * plain string (or a set of plural forms) so a slice of the dictionary can be handed to a client
 * component as a prop, and the words themselves never ship in a client bundle.
 */

/**
 * A message that depends on a count, one form per CLDR plural category the language uses. English,
 * Hindi and Bengali use `one` and `other`; Santali adds `two`. `other` is the one every language has.
 * `npm run messages-check` holds each language to exactly its own categories.
 */
export interface Plural {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

/** `fill("Showing {count} of {total}", { count: 3, total: 9 })`. Unknown placeholders stay visible. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/**
 * The locales Intl is asked for: the language as written in India, then Indian English. The runtime's
 * ICU may have no data for a language (Node's has none for Maithili, Manipuri or Sanskrit), and Intl
 * would then fall back to whatever the machine's own locale is; naming the fallback keeps the server
 * and the browser on the same rules.
 */
export function intlLocales(locale: LanguageCode, extension = ""): string[] {
  return [`${localeTag(locale)}-IN${extension}`, `en-IN${extension}`];
}

/** Latin digits in every language, as Indian government Hindi and the site's own figures use. */
export function formatCount(locale: Locale, value: number): string {
  return new Intl.NumberFormat(intlLocales(locale, "-u-nu-latn")).format(value);
}

/** The form for a count in the language's own plural rules, with `{count}` filled. */
export function plural(locale: Locale, forms: Plural, count: number, extra: Record<string, string | number> = {}): string {
  const rule = new Intl.PluralRules(intlLocales(locale)).select(count);
  return fill(forms[rule] ?? forms.other, { ...extra, count: formatCount(locale, count) });
}
