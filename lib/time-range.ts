import { fromZonedInput } from "@/lib/zoned-time";

export interface YearMonth {
  year: number;
  month: number | null;
}

export interface TimeRange {
  from: YearMonth | null;
  to: YearMonth | null;
}

export type RawParam = string | string[] | null | undefined;

function first(value: RawParam): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw.trim() : "";
}

export function parseYearMonth(value: RawParam, month?: RawParam): YearMonth | null {
  const match = /^([1-9]\d{3})(?:-(\d{1,2}))?$/.exec(first(value));
  if (!match) return null;
  const year = Number(match[1]);
  const monthText = match[2] ?? first(month);
  if (!monthText) return { year, month: null };
  if (!/^\d{1,2}$/.test(monthText)) return { year, month: null };
  const parsed = Number(monthText);
  return parsed >= 1 && parsed <= 12 ? { year, month: parsed } : { year, month: null };
}

export function startIndex(value: YearMonth): number {
  return value.year * 12 + (value.month ?? 1) - 1;
}

export function endIndex(value: YearMonth): number {
  return value.year * 12 + (value.month ?? 12) - 1;
}

function fromIndex(index: number): YearMonth {
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function parseTimeRange(params: { from?: RawParam; fromMonth?: RawParam; to?: RawParam; toMonth?: RawParam }): TimeRange {
  const from = parseYearMonth(params.from, params.fromMonth);
  const to = parseYearMonth(params.to, params.toMonth);
  if (from && to && startIndex(from) > endIndex(to)) {
    return { from: fromIndex(startIndex(to)), to: fromIndex(endIndex(from)) };
  }
  return { from, to };
}

export function hasTimeRange(range: TimeRange): boolean {
  return range.from !== null || range.to !== null;
}

export function yearMonthParam(value: YearMonth): string {
  return value.month === null ? String(value.year) : `${value.year}-${String(value.month).padStart(2, "0")}`;
}

export function timeRangeParams(range: TimeRange): Record<string, string> {
  const params: Record<string, string> = {};
  if (range.from) params.from = yearMonthParam(range.from);
  if (range.to) params.to = yearMonthParam(range.to);
  return params;
}

export function timeParams(year: number | string | null, range: TimeRange): Record<string, string> {
  if (hasTimeRange(range)) return timeRangeParams(range);
  return year === null || year === "" ? {} : { year: String(year) };
}

export function rangeHolds(range: TimeRange, index: number): boolean {
  if (range.from && index < startIndex(range.from)) return false;
  if (range.to && index > endIndex(range.to)) return false;
  return true;
}

function monthStart(index: number, timeZone: string | null): Date {
  const { year, month } = fromIndex(index);
  if (timeZone) {
    const iso = fromZonedInput(`${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01T00:00`, timeZone);
    if (iso) return new Date(iso);
  }
  return new Date(Date.UTC(year, (month ?? 1) - 1, 1));
}

export interface InstantBounds {
  gte: Date | null;
  lt: Date | null;
}

export function rangeBounds(range: TimeRange, timeZone: string | null): InstantBounds {
  return {
    gte: range.from ? monthStart(startIndex(range.from), timeZone) : null,
    lt: range.to ? monthStart(endIndex(range.to) + 1, timeZone) : null
  };
}

const zonedParts = new Map<string, Intl.DateTimeFormat>();

export function monthIndexIn(date: Date, timeZone: string | null): number {
  if (!timeZone) return date.getUTCFullYear() * 12 + date.getUTCMonth();
  let format = zonedParts.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" });
    zonedParts.set(timeZone, format);
  }
  const parts = format.formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value ?? Number.NaN);
  const month = Number(parts.find((part) => part.type === "month")?.value ?? Number.NaN);
  return year * 12 + month - 1;
}

export function yearIn(date: Date, timeZone: string | null): number {
  return Math.floor(monthIndexIn(date, timeZone) / 12);
}

export function yearTally(dates: readonly (Date | null | undefined)[], timeZone: string | null): { value: number; count: number }[] {
  const tally = new Map<number, number>();
  for (const date of dates) {
    if (!date || Number.isNaN(date.getTime())) continue;
    const year = yearIn(date, timeZone);
    if (Number.isFinite(year)) tally.set(year, (tally.get(year) ?? 0) + 1);
  }
  return [...tally.entries()].sort((a, b) => b[0] - a[0]).map(([value, count]) => ({ value, count }));
}
