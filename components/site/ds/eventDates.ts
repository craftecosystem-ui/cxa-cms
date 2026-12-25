import { CENTRE_TIME_ZONE, centreZoneName } from "@/components/site/EventDateBlock";
import { dateFormat } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";

export interface EventDateParts {
  month: string;
  day: string;
  year: string;
  plateDays: string;
  plateMonth: string;
  range: string;
  rangeWithYear: string;
  time: string | null;
  multiDay: boolean;
}

const ISO_DAY = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: CENTRE_TIME_ZONE
});

function dayOf(date: Date): string {
  return ISO_DAY.format(date);
}

export function eventDateParts(locale: Locale, startsAt: Date, endsAt: Date | null | undefined): EventDateParts {
  const zone = { timeZone: CENTRE_TIME_ZONE } as const;
  const end = endsAt && dayOf(endsAt) !== dayOf(startsAt) ? endsAt : null;
  const sameMonth = end !== null && dayOf(end).slice(0, 7) === dayOf(startsAt).slice(0, 7);
  const dayFormat = dateFormat(locale, { day: "numeric", ...zone });
  const range = dateFormat(locale, { day: "numeric", month: "long", ...zone });
  const rangeYear = dateFormat(locale, { day: "numeric", month: "long", year: "numeric", ...zone });
  const clock = dateFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...zone });

  return {
    month: dateFormat(locale, { month: "short", ...zone }).format(startsAt),
    day: dayFormat.format(startsAt),
    year: dateFormat(locale, { year: "numeric", ...zone }).format(startsAt),
    plateDays: end && sameMonth ? `${dayFormat.format(startsAt)}–${dayFormat.format(end)}` : dayFormat.format(startsAt),
    plateMonth: dateFormat(locale, { month: "long", year: "numeric", ...zone }).format(startsAt),
    range: end ? range.formatRange(startsAt, end) : range.format(startsAt),
    rangeWithYear: end ? rangeYear.formatRange(startsAt, end) : rangeYear.format(startsAt),
    time: end
      ? null
      : `${endsAt && endsAt.getTime() !== startsAt.getTime() ? clock.formatRange(startsAt, endsAt) : clock.format(startsAt)} ${centreZoneName(startsAt)}`,
    multiDay: end !== null
  };
}
