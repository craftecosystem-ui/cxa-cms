import "@/components/site/ds/design-system.css";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";

import { PickMenu } from "@/components/site/ds/PickMenu";
import { TimeRangeForm } from "@/components/site/ds/TimeRangeForm";
import { dateFormat, fill } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { endIndex, startIndex, type YearMonth } from "@/lib/time-range";
import { cn } from "@/lib/utils";

export interface ToolbarText {
  text: string;
  lang?: "en";
}

export interface ToolbarStrings {
  all: ToolbarText;
  filters: ToolbarText;
  clearAll: ToolbarText;
  remove: ToolbarText;
  close: ToolbarText;
  time: ToolbarText;
  anyTime: ToolbarText;
  from: ToolbarText;
  to: ToolbarText;
  apply: ToolbarText;
  earliest: ToolbarText;
  latest: ToolbarText;
  range: ToolbarText;
  since: ToolbarText;
  until: ToolbarText;
}

export interface ToolbarOption {
  value: string;
  label: string;
  count?: number;
  lang?: "en";
}

export interface ToolbarGroup {
  name: string;
  label: string;
  labelLang?: "en";
  allLabel?: string;
  allLang?: "en";
  allCount?: number;
  options: readonly ToolbarOption[];
  value: string | null;
  sort?: boolean;
}

export interface ToolbarTime {
  label?: string;
  labelLang?: "en";
  anyLabel?: string;
  anyLang?: "en";
  years: readonly { value: number; count?: number }[];
  year: number | null;
  from: YearMonth | null;
  to: YearMonth | null;
}

export interface ToolbarActive {
  key: string;
  label: ReactNode;
  lang?: string;
  href: string;
}

export type ToolbarParams = Readonly<Record<string, string | readonly string[] | undefined>>;

export interface ListToolbarProps {
  id?: string;
  action: string;
  params: ToolbarParams;
  label: string;
  groups: readonly ToolbarGroup[];
  time?: ToolbarTime;
  active?: readonly ToolbarActive[];
  clearHref?: string;
  strings: ToolbarStrings;
  locale: Locale;
  formatCount?: (count: number) => string;
  extra?: ReactNode;
  className?: string;
}

const TIME_KEYS = ["year", "from", "to", "fromMonth", "toMonth"] as const;
const NO_TIME = { year: null, from: null, to: null, fromMonth: null, toMonth: null } as const;

function valuesOf(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : value;
}

function hrefWith(action: string, params: ToolbarParams, set: Readonly<Record<string, string | null>>, keepPage = false): string {
  const next = new URLSearchParams();
  for (const [key, current] of Object.entries(params)) {
    if ((key === "page" && !keepPage) || key in set) continue;
    for (const value of valuesOf(current)) if (value) next.append(key, value);
  }
  for (const [key, value] of Object.entries(set)) if (value) next.set(key, value);
  const query = next.toString();
  return query ? `${action}?${query}` : action;
}

function carried(params: ToolbarParams): [string, string][] {
  const out: [string, string][] = [];
  for (const [key, current] of Object.entries(params)) {
    if (key === "page" || (TIME_KEYS as readonly string[]).includes(key)) continue;
    for (const value of valuesOf(current)) if (value) out.push([key, value]);
  }
  return out;
}

interface Shown {
  text: string;
  lang?: "en";
}

function groupChoice(group: ToolbarGroup): { value: string | null; shown: Shown | null } {
  if (group.sort) {
    const option = group.options.find((entry) => entry.value === group.value) ?? group.options[0];
    return { value: option?.value ?? null, shown: option ? { text: option.label, lang: option.lang } : null };
  }
  if (group.value === null) return { value: null, shown: null };
  const option = group.options.find((entry) => entry.value === group.value);
  return { value: group.value, shown: option ? { text: option.label, lang: option.lang } : { text: group.value } };
}

function monthDate(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1));
}

function timeShown(time: ToolbarTime, strings: ToolbarStrings, locale: Locale): Shown | null {
  if (time.from === null && time.to === null) return time.year === null ? null : { text: String(time.year) };
  const named = dateFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" });
  const start = (value: YearMonth) => (value.month === null ? String(value.year) : named.format(monthDate(value.year, value.month)));
  const end = (value: YearMonth) => (value.month === null ? String(value.year) : named.format(monthDate(value.year, value.month)));
  if (time.from && time.to) {
    if (startIndex(time.from) === startIndex(time.to) && endIndex(time.from) === endIndex(time.to)) return { text: start(time.from) };
    return { text: fill(strings.range.text, { from: start(time.from), to: end(time.to) }), lang: strings.range.lang };
  }
  if (time.from) return { text: fill(strings.since.text, { from: start(time.from) }), lang: strings.since.lang };
  return time.to ? { text: fill(strings.until.text, { to: end(time.to) }), lang: strings.until.lang } : null;
}

function Opt({ href, on, label, lang, count }: { href: string; on: boolean; label: string; lang?: "en"; count?: string }) {
  return (
    <li>
      <Link className="ds-pick-opt" href={href} scroll={false} aria-current={on ? "true" : undefined} lang={lang}>
        <span className="ds-fopt-name">{label}</span>
        <span className="ds-fopt-end">
          {count !== undefined ? <b>{count}</b> : null}
          {on ? <Check aria-hidden="true" className="ds-ic is-sm" /> : <span className="ds-fopt-tick" aria-hidden="true" />}
        </span>
      </Link>
    </li>
  );
}

function Chip({ href, on, label, lang, count }: { href: string; on: boolean; label: string; lang?: "en"; count?: string }) {
  return (
    <li>
      <Link className="ds-chip" href={href} scroll={false} aria-current={on ? "true" : undefined} lang={lang}>
        {label}
        {count !== undefined ? <b>{count}</b> : null}
      </Link>
    </li>
  );
}

function Trigger({ label, labelLang, shown, fallback, set }: { label: string; labelLang?: "en"; shown: Shown | null; fallback: Shown; set: boolean }) {
  const value = shown ?? fallback;
  return (
    <summary className={cn("ds-ftrig", set && "is-set")}>
      <span className="ds-ftrig-k" lang={labelLang}>
        {label}:
      </span>
      <span className="ds-ftrig-v" lang={value.lang}>
        {value.text}
      </span>
      <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
    </summary>
  );
}

interface RangeProps {
  idPrefix: string;
  action: string;
  params: ToolbarParams;
  time: ToolbarTime;
  strings: ToolbarStrings;
  locale: Locale;
}

function RangeForm({ idPrefix, action, params, time, strings, locale }: RangeProps) {
  const short = dateFormat(locale, { month: "short", timeZone: "UTC" });
  const months = Array.from({ length: 12 }, (_, index) => short.format(monthDate(2024, index + 1)));
  const years = [...new Set([...time.years.map((entry) => entry.value), time.from?.year, time.to?.year])]
    .filter((value): value is number => typeof value === "number")
    .sort((a, b) => a - b);
  const pad = (value: number) => String(value).padStart(2, "0");
  const bound = (name: "from" | "to", value: YearMonth | null, open: ToolbarText, monthDefault: number) => {
    const yearRadios = years.map((year) => (
      <label key={year} className="ds-fradio">
        <input type="radio" name={name} value={String(year)} defaultChecked={value?.year === year} />
        <span>{year}</span>
      </label>
    ));
    const openRadio = (
      <label key="open" className="ds-fradio">
        <input type="radio" name={name} value="" defaultChecked={value === null} />
        <span lang={open.lang}>{open.text}</span>
      </label>
    );
    const legend = name === "from" ? strings.from : strings.to;
    return (
      <fieldset className="ds-fset">
        <legend className="ds-label" lang={legend.lang} id={`${idPrefix}-${name}`}>
          {legend.text}
        </legend>
        <div className="ds-fradios is-years">{name === "from" ? [openRadio, ...yearRadios] : [...yearRadios, openRadio]}</div>
        <div className="ds-fradios is-months">
          {months.map((month, index) => (
            <label key={month + index} className="ds-fradio">
              <input type="radio" name={`${name}Month`} value={pad(index + 1)} defaultChecked={(value?.month ?? monthDefault) === index + 1} />
              <span>{month}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  };
  return (
    <TimeRangeForm action={action} className="ds-frange-form">
      {carried(params).map(([key, value]) => (
        <input key={`${key}-${value}`} type="hidden" name={key} value={value} />
      ))}
      {bound("from", time.from, strings.earliest, 1)}
      {bound("to", time.to, strings.latest, 12)}
      <button className="ds-btn is-pri is-sm ds-frange-go" type="submit" lang={strings.apply.lang}>
        {strings.apply.text}
      </button>
    </TimeRangeForm>
  );
}

export function ListToolbar({
  id = "filters",
  action,
  params,
  label,
  groups,
  time: timeAsked,
  active = [],
  clearHref,
  strings,
  locale,
  formatCount,
  extra,
  className
}: ListToolbarProps) {
  const count = (value: number) => (formatCount ? formatCount(value) : String(value));
  const picks = groups.filter((group) => !group.sort);
  const sorts = groups.filter((group) => group.sort);
  const here = hrefWith(action, params, {}, true);
  const dropGroup = `${id}-drops`;

  const time =
    timeAsked && (timeAsked.years.length > 0 || timeAsked.year !== null || timeAsked.from !== null || timeAsked.to !== null)
      ? timeAsked
      : undefined;
  const timeValue = time ? timeShown(time, strings, locale) : null;
  const timeLabel: Shown = time?.label ? { text: time.label, lang: time.labelLang } : strings.time;
  const anyTime: Shown = time?.anyLabel ? { text: time.anyLabel, lang: time.anyLang } : strings.anyTime;
  const rangeOn = Boolean(time && (time.from || time.to));
  const rangeSummary = `${strings.from.text} – ${strings.to.text}`;
  const rangeLang = strings.from.lang ?? strings.to.lang;

  const chips: ToolbarActive[] = [];
  for (const group of picks) {
    const { value, shown } = groupChoice(group);
    if (value === null || !shown) continue;
    chips.push({
      key: group.name,
      href: hrefWith(action, params, { [group.name]: null }),
      label: (
        <>
          <span className="ds-factive-k" lang={group.labelLang}>
            {group.label}:
          </span>
          <span lang={shown.lang}>{shown.text}</span>
        </>
      )
    });
  }
  if (time && timeValue) {
    chips.push({
      key: "time",
      href: hrefWith(action, params, NO_TIME),
      label: (
        <>
          <span className="ds-factive-k" lang={timeLabel.lang}>
            {timeLabel.text}:
          </span>
          <span lang={timeValue.lang}>{timeValue.text}</span>
        </>
      )
    });
  }
  chips.push(...active);
  const clear = clearHref ?? hrefWith(action, params, Object.fromEntries([...picks.map((group) => [group.name, null]), ...TIME_KEYS.map((key) => [key, null])]));

  const timeYears = (render: typeof Opt) =>
    time
      ? [
          render({ href: hrefWith(action, params, NO_TIME), on: timeValue === null, label: anyTime.text, lang: anyTime.lang }),
          ...time.years.map((entry) =>
            render({
              href: hrefWith(action, params, { ...NO_TIME, year: String(entry.value) }),
              on: !rangeOn && time.year === entry.value,
              label: String(entry.value),
              count: entry.count !== undefined ? count(entry.count) : undefined
            })
          )
        ].map((node, index) => <Fragment key={index}>{node}</Fragment>)
      : null;

  const groupOptions = (group: ToolbarGroup, render: typeof Opt) => {
    const { value } = groupChoice(group);
    const nodes = [
      ...(group.sort
        ? []
        : [
            render({
              href: hrefWith(action, params, { [group.name]: null }),
              on: value === null,
              label: group.allLabel ?? strings.all.text,
              lang: group.allLabel ? group.allLang : strings.all.lang,
              count: group.allCount !== undefined ? count(group.allCount) : undefined
            })
          ]),
      ...group.options.map((option) =>
        render({
          href: hrefWith(action, params, { [group.name]: option.value }),
          on: value === option.value,
          label: option.label,
          lang: option.lang,
          count: option.count !== undefined ? count(option.count) : undefined
        })
      )
    ];
    return nodes.map((node, index) => <Fragment key={index}>{node}</Fragment>);
  };

  const drop = (group: ToolbarGroup) => {
    const { value, shown } = groupChoice(group);
    return (
      <PickMenu key={group.name} name={group.name} group={dropGroup} className={cn("ds-fdrop", group.sort && "is-sort")}>
        <Trigger label={group.label} labelLang={group.labelLang} shown={shown} fallback={strings.all} set={!group.sort && value !== null} />
        <div className="ds-fmenu">
          <ul className="ds-fmenu-list" aria-label={group.label} lang={group.labelLang}>
            {groupOptions(group, Opt)}
          </ul>
        </div>
      </PickMenu>
    );
  };

  const hasLine = picks.length > 0 || Boolean(time);
  const hasSheet = hasLine || sorts.length > 0;

  return (
    <div className={cn("ds-ftools", className)}>
      <div className="ds-fbar">
        {hasLine ? (
          <div className="ds-fline" role="group" aria-label={label}>
            {picks.map(drop)}
            {time ? (
              <PickMenu name="time" group={dropGroup} className="ds-fdrop is-time">
                <Trigger label={timeLabel.text} labelLang={timeLabel.lang} shown={timeValue} fallback={strings.all} set={timeValue !== null} />
                <div className="ds-fmenu is-time">
                  <ul className="ds-fmenu-list" aria-label={timeLabel.text} lang={timeLabel.lang}>
                    {timeYears(Opt)}
                  </ul>
                  <details className="ds-frange" open={rangeOn}>
                    <summary className="ds-frange-sum" lang={rangeLang}>
                      <span>{rangeSummary}</span>
                      <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
                    </summary>
                    <RangeForm idPrefix={`${id}-line`} action={action} params={params} time={time} strings={strings} locale={locale} />
                  </details>
                </div>
              </PickMenu>
            ) : null}
          </div>
        ) : null}

        {hasSheet ? (
          <PickMenu name="sheet" modal className="ds-fsheet">
            <summary className={cn("ds-ftrig is-sheet", chips.length > 0 && "is-set")}>
              <SlidersHorizontal aria-hidden="true" className="ds-ic is-sm" />
              <span lang={strings.filters.lang}>{strings.filters.text}</span>
              {chips.length > 0 ? <b className="ds-fcount">{count(chips.length)}</b> : null}
            </summary>
            <div className="ds-fsheet-panel" data-pick-panel role="dialog" aria-modal="true" aria-labelledby={`${id}-sheet`}>
              <p id={`${id}-sheet`} className="ds-fsheet-title" lang={strings.filters.lang}>
                {strings.filters.text}
              </p>
              <div className="ds-fsheet-body">
                {[...picks, ...sorts].map((group) => (
                  <section key={group.name} className="ds-fsec" aria-labelledby={`${id}-sheet-${group.name}`}>
                    <p id={`${id}-sheet-${group.name}`} className="ds-label" lang={group.labelLang}>
                      {group.label}
                    </p>
                    <ul className="ds-chips" role="list">
                      {groupOptions(group, Chip)}
                    </ul>
                  </section>
                ))}
                {time ? (
                  <section className="ds-fsec" aria-labelledby={`${id}-sheet-time`}>
                    <p id={`${id}-sheet-time`} className="ds-label" lang={timeLabel.lang}>
                      {timeLabel.text}
                    </p>
                    <ul className="ds-chips" role="list">
                      {timeYears(Chip)}
                    </ul>
                    <RangeForm idPrefix={`${id}-sheet`} action={action} params={params} time={time} strings={strings} locale={locale} />
                  </section>
                ) : null}
              </div>
              <div className="ds-fsheet-foot">
                {chips.length > 0 ? (
                  <Link className="ds-btn is-gho" href={clear} scroll={false} lang={strings.clearAll.lang}>
                    {strings.clearAll.text}
                  </Link>
                ) : null}
                <a className="ds-btn is-pri" href={here} data-pick-close lang={strings.close.lang}>
                  {strings.close.text}
                </a>
              </div>
            </div>
          </PickMenu>
        ) : null}

        {sorts.length > 0 || extra ? (
          <div className="ds-fend">
            {sorts.map(drop)}
            {extra}
          </div>
        ) : null}
      </div>

      {chips.length > 0 ? (
        <div className="ds-factive">
          <ul className="ds-factive-list" role="list">
            {chips.map((chip) => (
              <li key={chip.key}>
                <Link className="ds-chip is-on" href={chip.href} scroll={false} lang={chip.lang}>
                  {chip.label}
                  <X aria-hidden="true" className="ds-ic is-sm" />
                  <span className="ds-sr" lang={strings.remove.lang}>
                    {strings.remove.text}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="ds-lnk ds-factive-clear" href={clear} scroll={false} lang={strings.clearAll.lang}>
            {strings.clearAll.text}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
