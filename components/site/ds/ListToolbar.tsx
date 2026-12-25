import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";
import Form from "next/form";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { AutoSubmitSelect } from "@/components/site/ds/AutoSubmitSelect";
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
}

export interface ToolbarChips extends ToolbarGroupBase {
  kind: "chips";
  allCount?: number;
  unlabelled?: boolean;
}

export interface ToolbarSelect extends ToolbarGroupBase {
  kind: "select";
  width?: number;
  noAll?: boolean;
}

export type ToolbarGroup = ToolbarChips | ToolbarSelect;

export interface ListToolbarProps {
  action: string;
  params: Readonly<Record<string, string>>;
  groups: readonly ToolbarGroup[];
  label: string;
  apply: string;
  applyLang?: "en";
  formatCount?: (count: number) => string;
  extra?: ReactNode;
  spread?: boolean;
  className?: string;
}

function hrefWith(action: string, params: Readonly<Record<string, string>>, name: string, value: string | null): string {
  const next = new URLSearchParams();
  for (const [key, current] of Object.entries(params)) {
    if (key !== name && key !== "page" && current) next.set(key, current);
  }
  if (value) next.set(name, value);
  const query = next.toString();
  return query ? `${action}?${query}` : action;
}

function Chips({ group, action, params, count }: { group: ToolbarChips; action: string; params: Readonly<Record<string, string>>; count: (value: number) => string }) {
  const labelId = `filter-${group.name}`;
  return (
    <div className="ds-stack ds-g8">
      <span id={labelId} className={group.unlabelled ? "ds-sr" : "ds-label"} lang={group.labelLang}>
        {group.label}
      </span>
      <div className="ds-chips" role="group" aria-labelledby={labelId}>
        <Link
          className="ds-chip"
          scroll={false}
          href={hrefWith(action, params, group.name, null)}
          aria-current={group.value === null ? "true" : undefined}
          lang={group.allLang}
        >
          {group.allLabel}
          {group.allCount !== undefined ? <b>{count(group.allCount)}</b> : null}
        </Link>
        {group.options.map((option) => (
          <Link
            key={option.value}
            className="ds-chip"
            scroll={false}
            href={hrefWith(action, params, group.name, option.value)}
            aria-current={group.value === option.value ? "true" : undefined}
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

function Select({ group }: { group: ToolbarSelect }) {
  const labelId = `filter-${group.name}`;
  return (
    <div className="ds-field ds-filter" style={group.width ? { inlineSize: group.width } : undefined}>
      <label className="ds-label" htmlFor={labelId} lang={group.labelLang}>
        {group.label}
      </label>
      <span className="ds-selw">
        <AutoSubmitSelect
          key={group.value ?? ""}
          id={labelId}
          name={group.name}
          defaultValue={group.value ?? (group.noAll ? group.options[0]?.value : "")}
          className="ds-input"
        >
          {group.noAll ? null : (
            <option value="" lang={group.allLang}>
              {group.allLabel}
            </option>
          )}
          {group.options.map((option) => (
            <option key={option.value} value={option.value} lang={option.lang}>
              {option.label}
            </option>
          ))}
        </AutoSubmitSelect>
        <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
      </span>
    </div>
  );
}

export function ListToolbar({
  action,
  params,
  groups,
  label,
  apply,
  applyLang,
  formatCount,
  extra,
  spread,
  className
}: ListToolbarProps) {
  const selects = groups.filter((group): group is ToolbarSelect => group.kind === "select");
  const chips = groups.filter((group): group is ToolbarChips => group.kind === "chips");
  const selectNames = new Set(selects.map((group) => group.name));
  const carried = Object.entries(params).filter(([key, value]) => value && key !== "page" && !selectNames.has(key));
  const count = (value: number) => (formatCount ? formatCount(value) : String(value));

  return (
    <Form action={action} scroll={false} aria-label={label} className={cn("ds-toolbar", spread && "ds-between", className)}>
      {carried.map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      {chips.map((group) => (
        <Chips key={group.name} group={group} action={action} params={params} count={count} />
      ))}
      {selects.length > 0 || extra ? (
        <div className={cn("ds-row ds-endx ds-wrapr ds-toolbar-end", spread ? "ds-g12" : "ds-g16")}>
          {selects.map((group) => (
            <Select key={group.name} group={group} />
          ))}
          {selects.length > 0 ? (
            <noscript>
              <button type="submit" className="ds-btn is-gho" lang={applyLang}>
                {apply}
              </button>
            </noscript>
          ) : null}
          {extra}
        </div>
      ) : null}
    </Form>
  );
}
