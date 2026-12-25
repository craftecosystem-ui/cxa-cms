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
 * ICU may have no data for a language, and Intl would then fall back to whatever the machine's own
 * locale is; naming the fallback keeps the server and the browser on the same rules. Where it has the
 * language only in another script (Node gives `mni-Mtei` Manipuri in Bengali script), `dateFormat` and
 * `listParts` below put the page's own script back.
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

/**
 * Month names for a language whose own script the runtime's ICU has no dates for. Node resolves
 * `mni-Mtei` to Manipuri in Bengali script, so a Meetei Mayek page would print ডিসেম্বর; these are
 * the Manipuri Wikipedia titles of the twelve months (Wikidata Q108 to Q126). Short forms use the
 * same names, as no abbreviations are published.
 */
const OWN_MONTHS: Partial<Record<LanguageCode, readonly string[]>> = {
  mni: ["ꯖꯥꯅꯨꯋꯥꯔꯤ", "ꯐꯦꯕꯔꯨꯋꯥꯔꯤ", "ꯃꯥꯔꯆ", "ꯑꯦꯄꯔꯤꯜ", "ꯃꯦ", "ꯖꯨꯟ", "ꯖꯨꯂꯥꯏ", "ꯑꯒꯨꯁꯠ", "ꯁꯦꯞꯇꯦꯝꯕꯔ", "ꯑꯣꯛꯇꯣꯕꯔ", "ꯅꯣꯕꯦꯝꯕꯔ", "ꯗꯤꯁꯦꯝꯕꯔ"]
};

/**
 * The word before a list's last item, where ICU's is in another script or another language: Manipuri
 * falls back to Bengali script, Santali to English, and Maithili's data has the Hindi और. Each is the
 * word the language's catalogue uses for "and".
 */
const OWN_AND: Partial<Record<LanguageCode, string>> = { mai: "आ", mni: "ꯑꯃꯁꯨꯡ", sat: "ᱟᱨ" };

/** What the site asks of a date format: one date, or a range of two. */
export interface DateFormat {
  format(date: Date): string;
  formatRange(start: Date, end: Date): string;
}

const monthIndex = new Map<string, Map<string, number>>();

function monthsAsIcuWrites(locale: LanguageCode, month: Intl.DateTimeFormatOptions["month"]): Map<string, number> {
  const key = `${locale}:${month}`;
  let index = monthIndex.get(key);
  if (!index) {
    index = new Map();
    const locales = intlLocales(locale, "-u-nu-latn");
    const alone = new Intl.DateTimeFormat(locales, { month, timeZone: "UTC" });
    const inDate = new Intl.DateTimeFormat(locales, { day: "numeric", month, year: "numeric", timeZone: "UTC" });
    for (let m = 0; m < 12; m++) {
      const day = new Date(Date.UTC(2026, m, 15));
      for (const format of [alone, inDate]) {
        const name = format.formatToParts(day).find((part) => part.type === "month")?.value;
        if (name) index.set(name, m);
      }
    }
    monthIndex.set(key, index);
  }
  return index;
}

/**
 * The one way the public site formats a date: the language's own Intl rules with Latin digits, and the
 * month in the page's own script where the runtime has none for it (`OWN_MONTHS`). Numeric months, and
 * every other language, are Intl's own output unchanged.
 */
export function dateFormat(locale: LanguageCode, options: Intl.DateTimeFormatOptions): DateFormat {
  const format = new Intl.DateTimeFormat(intlLocales(locale, "-u-nu-latn"), options);
  const months = OWN_MONTHS[locale];
  if (!months || !options.month || options.month === "numeric" || options.month === "2-digit") return format;
  const index = monthsAsIcuWrites(locale, options.month);
  const own = (parts: Intl.DateTimeFormatPart[]) =>
    parts.map((part) => (part.type === "month" ? (months[index.get(part.value) ?? -1] ?? part.value) : part.value)).join("");
  return {
    format: (date) => own(format.formatToParts(date)),
    formatRange: (start, end) => own(format.formatRangeToParts(start, end))
  };
}

/** A list of items joined as the language joins them: "A, B and C", with its own word for "and". */
export function listParts(locale: LanguageCode, items: readonly string[]): { type: "element" | "literal"; value: string }[] {
  const and = OWN_AND[locale];
  const parts = new Intl.ListFormat(and ? ["en-IN"] : intlLocales(locale), { type: "conjunction", style: "long" }).formatToParts(items);
  return and ? parts.map((part) => (part.type === "literal" ? { ...part, value: part.value.replace(/\band\b/, and) } : part)) : parts;
}
