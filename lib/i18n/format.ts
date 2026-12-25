import { LANGUAGES, localeTag, type LanguageCode, type Locale } from "@/lib/i18n/locales";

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
 * The word before a list's last item, where ICU's is in another script or another language. For "and",
 * Manipuri falls back to Bengali script, Santali to English, and Maithili's data has the Hindi और; for
 * "or", seven languages fall back to the English word. Each is the word the language's catalogue uses
 * in its own lists ("crafts, places or materials").
 */
const OWN_WORD: Record<"conjunction" | "disjunction", Partial<Record<LanguageCode, string>>> = {
  conjunction: { mai: "आ", mni: "ꯑꯃꯁꯨꯡ", sat: "ᱟᱨ" },
  disjunction: { brx: "एबा", doi: "जां", ks: "یا", mai: "वा", mni: "ꯅꯠꯇ꯭ꯔꯒ", sat: "ᱥᱮ" }
};

/**
 * The word that follows a list's last item instead of preceding it. Sanskrit's catalogue lists as
 * "हस्तकलाः, स्थानानि, सामग्रीः वा": every item takes a comma, and वा closes the list.
 */
const AFTER_LAST: Record<"conjunction" | "disjunction", Partial<Record<LanguageCode, string>>> = {
  conjunction: {},
  disjunction: { sa: "वा" }
};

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
 * The one way the public site formats a date: the language's own Intl rules with Latin digits, the month
 * in the page's own script where the runtime has none for it (`OWN_MONTHS`), and in a language written in
 * Arabic script the Arabic comma, as its catalogue writes it (Kashmiri's ICU pattern has ","). Every
 * other language is Intl's own output unchanged.
 */
export function dateFormat(locale: LanguageCode, options: Intl.DateTimeFormatOptions): DateFormat {
  const format = new Intl.DateTimeFormat(intlLocales(locale, "-u-nu-latn"), options);
  const months = OWN_MONTHS[locale];
  const named = months !== undefined && options.month !== undefined && options.month !== "numeric" && options.month !== "2-digit";
  const arabic = LANGUAGES[locale].script === "Arab";
  if (!named && !arabic) return format;
  const index = named ? monthsAsIcuWrites(locale, options.month) : undefined;
  const own = (parts: Intl.DateTimeFormatPart[]) =>
    parts
      .map((part) => {
        if (part.type === "month" && months && index) return months[index.get(part.value) ?? -1] ?? part.value;
        if (part.type === "literal" && arabic) return part.value.replace(/,/g, "،");
        return part.value;
      })
      .join("");
  return {
    format: (date) => own(format.formatToParts(date)),
    formatRange: (start, end) => own(format.formatRangeToParts(start, end))
  };
}

/**
 * A list of items joined as the language joins them, "A, B and C" or "A, B or C", with its own word
 * where ICU has none (`OWN_WORD`, or `AFTER_LAST` where the word closes the list), which goes into
 * Indian English's pattern. A language written in Arabic
 * script takes the Arabic comma, as its catalogue does; Sindhi's ICU "or" pattern has ",".
 */
export function listParts(
  locale: LanguageCode,
  items: readonly string[],
  type: "conjunction" | "disjunction" = "conjunction"
): { type: "element" | "literal"; value: string }[] {
  const after = AFTER_LAST[type][locale];
  if (after) {
    return items.flatMap((item, index) => [
      ...(index > 0 ? [{ type: "literal" as const, value: ", " }] : []),
      { type: "element" as const, value: item },
      ...(index === items.length - 1 && items.length > 1 ? [{ type: "literal" as const, value: ` ${after}` }] : [])
    ]);
  }
  const word = OWN_WORD[type][locale];
  const arabic = LANGUAGES[locale].script === "Arab";
  const parts = new Intl.ListFormat(word ? ["en-IN"] : intlLocales(locale), { type, style: "long" }).formatToParts(items);
  if (!word && !arabic) return parts;
  return parts.map((part) => {
    if (part.type !== "literal") return part;
    const value = word ? part.value.replace(/\b(and|or)\b/, word) : part.value;
    return { ...part, value: arabic ? value.replace(/,/g, "،") : value };
  });
}

/** Items in a plain run, "cotton, indigo, madder", with the language's comma: the Arabic comma in Arabic script. */
export function commaList(locale: LanguageCode, items: readonly string[]): string {
  return items.join(LANGUAGES[locale].script === "Arab" ? "، " : ", ");
}

/** `listParts` as one string. */
export function listText(locale: LanguageCode, items: readonly string[], type: "conjunction" | "disjunction" = "conjunction"): string {
  return listParts(locale, items, type)
    .map((part) => part.value)
    .join("");
}

/**
 * Kilometres where ICU has no unit for the language and prints the Latin "km": the unit as each
 * language's published text writes it with a number. Manipuri Wikipedia puts the word first,
 * "ꯀꯤꯂꯣꯃꯤꯇꯔ 75" (68 uses against 3 after). Dogri's is CLDR's approved short name; the others are
 * the commonest form after a number in each language's Wikipedia or web text.
 */
const OWN_KILOMETRES: Partial<Record<LanguageCode, { unit: string; first?: true }>> = {
  brx: { unit: "कि.मि." },
  doi: { unit: "कि.मी." },
  ks: { unit: "کلومیٹر" },
  mai: { unit: "किमी" },
  mni: { unit: "ꯀꯤꯂꯣꯃꯤꯇꯔ", first: true },
  sa: { unit: "कि.मी." },
  sat: { unit: "ᱠᱤᱢᱤ" }
};

/**
 * A distance in kilometres in the page's language, with Latin digits as `formatCount` writes them, split
 * so the number can stay its own text node: what comes before it, the number, and what comes after.
 */
export function kilometreParts(locale: Locale, value: number): { before: string; number: string; after: string } {
  const number = formatCount(locale, value);
  const own = locale === "en" ? undefined : OWN_KILOMETRES[locale];
  if (own) return own.first ? { before: `${own.unit} `, number, after: "" } : { before: "", number, after: ` ${own.unit}` };
  const label = new Intl.NumberFormat(intlLocales(locale, "-u-nu-latn"), { style: "unit", unit: "kilometer" }).format(value);
  const at = label.indexOf(number);
  return at < 0 ? { before: "", number: label, after: "" } : { before: label.slice(0, at), number, after: label.slice(at + number.length) };
}
