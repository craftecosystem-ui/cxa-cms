import { dateFormat, type DateFormat } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

const formats = new Map<string, DateFormat>();

/**
 * Today's date as the events block's boundary line writes it, in the block's language and the Centre's
 * zone. Shared by the server render and by `EventBoundaryDate`, which writes it again in the reader's
 * browser, so the two can only differ by the day.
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
