/**
 * formats-check — every served language's dates, counts and lists come out in the page's own script.
 *
 * The site formats them with Intl, through lib/i18n/format.ts, and the runtime's ICU answers for a
 * language it has no data for with another one's: Node resolves `mni-Mtei` to Manipuri in Bengali
 * script, and a Santali list to English. Nothing else catches that. The page builds, and a date in the
 * wrong script is still a valid date. So this formats a date, a range across a year, a month and year, a
 * count and a list in every language in `LOCALES`, with the helpers the pages use, and fails on any
 * letter outside the language's `script` (lib/i18n/locales.ts) and on any digit that is not 0–9, as the
 * site writes figures in Latin digits in every language. It prints each language's line either way.
 *
 *   npm run formats-check
 */

import { dateFormat, formatCount, listParts } from "../lib/i18n/format";
import { LANGUAGES, LOCALES } from "../lib/i18n/locales";

function main() {
  const start = new Date(Date.UTC(2026, 11, 26, 4, 30));
  const end = new Date(Date.UTC(2027, 0, 2, 4, 30));
  const failures: string[] = [];

  for (const locale of LOCALES) {
    const script = LANGUAGES[locale].script;
    const own = new RegExp(`\\p{scx=${script}}`, "u");
    const text = [
      dateFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(start),
      dateFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).formatRange(start, end),
      dateFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(start),
      formatCount(locale, 1234567),
      listParts(locale, ["1", "2", "3"])
        .map((part) => part.value)
        .join("")
    ].join(" | ");
    const letters = [...new Set([...text].filter((c) => /[\p{L}\p{M}]/u.test(c) && !own.test(c)))];
    const digits = [...new Set([...text].filter((c) => /\p{Nd}/u.test(c) && !/[0-9]/.test(c)))];
    console.log(`${locale}: ${text}`);
    if (letters.length > 0) failures.push(`${locale}: letters outside ${script}: ${letters.join(" ")}`);
    if (digits.length > 0) failures.push(`${locale}: digits other than 0–9: ${digits.join(" ")}`);
  }

  if (failures.length > 0) {
    console.error(`\nformats-check: ${failures.length} problem${failures.length === 1 ? "" : "s"}:\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`\nformats-check: dates, counts and lists of all ${LOCALES.length} languages are in their own script.`);
}

main();
