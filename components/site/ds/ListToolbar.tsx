import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";

import { PickMenu } from "@/components/site/ds/PickMenu";
import { cn } from "@/lib/utils";

export interface ToolbarOption {
  value: string;
  label: string;
  count?: number;
  lang?: "en";
}

interface ToolbarGroupBase {
  name: string;
  label: string;
  labelLang?: "en";
  allLabel: string;
  allLang?: "en";
  options: readonly ToolbarOption[];
  value: string | null;
  noAll?: boolean;
}

export interface ToolbarChips extends ToolbarGroupBase {
  kind: "chips";
  allCount?: number;
  unlabelled?: boolean;
}

export interface ToolbarSelect extends ToolbarGroupBase {
  kind: "select";
  width?: number;
}

export type ToolbarGroup = ToolbarChips | ToolbarSelect;

export interface ListToolbarProps {
  action: string;
  params: Readonly<Record<string, string>>;
  groups: readonly ToolbarGroup[];
  label: string;
  formatCount?: (count: number) => string;
  extra?: ReactNode;
  spread?: boolean;
  className?: string;
}

const CHIP_LIMIT = 5;

function hrefWith(action: string, params: Readonly<Record<string, string>>, name: string, value: string | null): string {
  const next = new URLSearchParams();
  for (const [key, current] of Object.entries(params)) {
    if (key !== name && key !== "page" && current) next.set(key, current);
  }
  if (value) next.set(name, value);
  const query = next.toString();
  return query ? `${action}?${query}` : action;
}

function chosenValue(group: ToolbarGroupBase): string | null {
  if (group.options.some((option) => option.value === group.value)) return group.value;
  return group.noAll ? (group.options[0]?.value ?? null) : null;
}

function Chips({ group, action, params, count }: { group: ToolbarChips; action: string; params: Readonly<Record<string, string>>; count: (value: number) => string }) {
  const labelId = `filter-${group.name}`;
  const chosen = chosenValue(group);
  return (
    <div className="ds-stack ds-g8">
      <span id={labelId} className={group.unlabelled ? "ds-sr" : "ds-label"} lang={group.labelLang}>
        {group.label}
      </span>
      <div className="ds-chips" role="group" aria-labelledby={labelId}>
        {group.noAll ? null : (
          <Link
            className="ds-chip"
            scroll={false}
            href={hrefWith(action, params, group.name, null)}
            aria-current={chosen === null ? "true" : undefined}
            lang={group.allLang}
          >
            {group.allLabel}
            {group.allCount !== undefined ? <b>{count(group.allCount)}</b> : null}
          </Link>
        )}
        {group.options.map((option) => (
          <Link
            key={option.value}
            className="ds-chip"
            scroll={false}
            href={hrefWith(action, params, group.name, option.value)}
            aria-current={chosen === option.value ? "true" : undefined}
            lang={option.lang}
          >
            {option.label}
            {option.count !== undefined ? <b>{count(option.count)}</b> : null}
          </Link>
        ))}
      </div>
    </div>
  );
}

function Pick({ group, action, params }: { group: ToolbarSelect; action: string; params: Readonly<Record<string, string>> }) {
  const labelId = `filter-${group.name}`;
  const valueId = `${labelId}-value`;
  const chosen = chosenValue(group);
  const choices: { value: string | null; label: string; lang?: "en" }[] = [
    ...(group.noAll ? [] : [{ value: null, label: group.allLabel, lang: group.allLang }]),
    ...group.options
  ];
  const shown = choices.find((choice) => choice.value === chosen) ?? { label: group.allLabel, lang: group.allLang };
  return (
    <div className="ds-field ds-filter" style={group.width ? { inlineSize: group.width } : undefined}>
      <span className="ds-label" id={labelId} lang={group.labelLang}>
        {group.label}
      </span>
      <PickMenu key={chosen ?? ""} name={group.name} className="ds-pick">
        <summary className="ds-input" aria-labelledby={`${labelId} ${valueId}`}>
          <span id={valueId} className="ds-pick-val" lang={shown.lang}>
            {shown.label}
          </span>
          <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
        </summary>
        <ul className="ds-pick-list" aria-labelledby={labelId}>
          {choices.map((choice) => {
            const on = choice.value === chosen;
            return (
              <li key={choice.value ?? ""}>
                <Link
                  className="ds-pick-opt"
                  scroll={false}
                  href={hrefWith(action, params, group.name, choice.value)}
                  aria-current={on ? "true" : undefined}
                  lang={choice.lang}
                >
                  <span>{choice.label}</span>
                  {on ? <Check aria-hidden="true" className="ds-ic is-sm" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </PickMenu>
    </div>
  );
}

export function ListToolbar({ action, params, groups, label, formatCount, extra, spread, className }: ListToolbarProps) {
  const ends = groups.filter((group): group is ToolbarSelect => group.kind === "select");
  const chips = groups.filter((group): group is ToolbarChips => group.kind === "chips");
  const count = (value: number) => (formatCount ? formatCount(value) : String(value));

  return (
    <div role="group" aria-label={label} className={cn("ds-toolbar", spread && "ds-between", className)}>
      {chips.map((group) => (
        <Chips key={group.name} group={group} action={action} params={params} count={count} />
      ))}
      {ends.length > 0 || extra ? (
        <div className={cn("ds-row ds-endx ds-wrapr ds-toolbar-end", spread ? "ds-g12" : "ds-g16")}>
          {ends.map((group) =>
            group.options.length <= CHIP_LIMIT ? (
              <Chips key={group.name} group={{ ...group, kind: "chips" }} action={action} params={params} count={count} />
            ) : (
              <Pick key={group.name} group={group} action={action} params={params} />
            )
          )}
          {extra}
        </div>
      ) : null}
    </div>
  );
}
