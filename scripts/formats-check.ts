/**
 * formats-check — every served language's dates, counts, distances and lists come out in the page's own
 * script.
 *
 * The site formats them with Intl, through lib/i18n/format.ts, and the runtime's ICU answers for a
 * language it has no data for with another one's: Node resolves `mni-Mtei` to Manipuri in Bengali
 * script, and a Santali list to English. Nothing else catches that. The page builds, and a date in the
 * wrong script is still a valid date. So this formats dates (whole, a range across a year, day and
 * month, month and year, a short month), a count, a distance in kilometres, and an "and" and an "or"
 * list in every language in `LOCALES`, with the helpers the pages use. It fails on any letter outside
 * the language's `script`
 * (lib/i18n/locales.ts), on any digit that is not 0–9, as the site writes figures in Latin digits in
 * every language, and on an ASCII comma in a date or a list in Arabic script. It prints each language's
 * line either way.
 *
 *   npm run formats-check
 */

import { dateFormat, formatCount, kilometreParts, listText } from "../lib/i18n/format";
import { LANGUAGES, LOCALES } from "../lib/i18n/locales";

function main() {
  const start = new Date(Date.UTC(2026, 11, 26, 4, 30));
  const end = new Date(Date.UTC(2027, 0, 2, 4, 30));
  const failures: string[] = [];

  for (const locale of LOCALES) {
    const script = LANGUAGES[locale].script;
    const own = new RegExp(`\\p{scx=${script}}`, "u");
    const prose = [
      dateFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(start),
      dateFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).formatRange(start, end),
      dateFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(start),
      dateFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(start),
      dateFormat(locale, { month: "short", timeZone: "UTC" }).format(start),
      listText(locale, ["1", "2", "3"]),
      listText(locale, ["1", "2", "3"], "disjunction"),
      Object.values(kilometreParts(locale, 500)).join("")
    ];
    const text = [...prose, formatCount(locale, 1234567)].join(" | ");
    const letters = [...new Set([...text].filter((c) => /[\p{L}\p{M}]/u.test(c) && !own.test(c)))];
    const digits = [...new Set([...text].filter((c) => /\p{Nd}/u.test(c) && !/[0-9]/.test(c)))];
    console.log(`${locale}: ${text}`);
    if (letters.length > 0) failures.push(`${locale}: letters outside ${script}: ${letters.join(" ")}`);
    if (digits.length > 0) failures.push(`${locale}: digits other than 0–9: ${digits.join(" ")}`);
    if (script === "Arab" && prose.some((line) => line.includes(","))) failures.push(`${locale}: an ASCII comma in a date or a list`);
  }

  if (failures.length > 0) {
    console.error(`\nformats-check: ${failures.length} problem${failures.length === 1 ? "" : "s"}:\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`\nformats-check: dates, counts, distances and lists of all ${LOCALES.length} languages are in their own script.`);
}

main();
