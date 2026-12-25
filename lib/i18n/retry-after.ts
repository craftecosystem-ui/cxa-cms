import { plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { messagesFor } from "@/lib/i18n/messages";
import { retryAfterUnit } from "@/lib/ratelimit";

export function retryAfterIn(locale: Locale, seconds: number): string {
  const { unit, count } = retryAfterUnit(seconds);
  return plural(locale, messagesFor(locale).shared.retryAfter[unit], count);
}
