import { dateFormat, type DateFormat } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

const formats = new Map<string, DateFormat>();
const dayKeys = new Map<string, Intl.DateTimeFormat>();

/**
 * Today's date as the events block's boundary line writes it, in the block's language and the Centre's
 * zone. Shared by the server render and by `EventBoundaryDate`, which writes it again in the reader's
 * browser once the day has turned.
 */
export function boundaryFormat(locale: Locale, timeZone: string): DateFormat {
  const key = `${locale}|${timeZone}`;
  const known = formats.get(key);
  if (known) return known;
  const options = { day: "numeric", month: "long", year: "numeric", timeZone } as const;
  const made = locale === DEFAULT_LOCALE ? new Intl.DateTimeFormat("en-GB", options) : dateFormat(locale, options);
  formats.set(key, made);
  return made;
}

/**
 * The calendar day in the Centre's zone as "2026-12-26". What the browser compares with the server's day,
 * because the words of a date can come out differently where a browser lacks a language's data, and the
 * day cannot.
 */
export function boundaryDay(date: Date, timeZone: string): string {
  let format = dayKeys.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone });
    dayKeys.set(timeZone, format);
  }
  return format.format(date);
}
