"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = "a[href], button";
const FIELDS = "input, select, textarea";
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex='-1'])";

export interface PickMenuProps {
  name: string;
  group?: string;
  modal?: boolean;
  className?: string;
  children: ReactNode;
}

export function PickMenu({ name, group, modal = false, className, children }: PickMenuProps) {
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const summary = details.querySelector("summary");
    const links = () => Array.from(details.querySelectorAll<HTMLElement>(ITEMS));
    const panel = () => details.querySelector<HTMLElement>("[data-pick-panel]");
    const focusables = () =>
      Array.from(panel()?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((item) => item.getClientRects().length > 0);

    const close = (refocus: boolean) => {
      if (!details.open) return;
      details.open = false;
      if (refocus) summary?.focus();
    };

    const onToggle = () => {
      if (modal && details.open) focusables()[0]?.focus();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape" && details.open) {
        event.preventDefault();
        close(true);
        return;
      }
      if (modal && event.key === "Tab" && details.open) {
        const items = focusables();
        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        if (!firstItem || !lastItem) return;
        const inside = items.includes(document.activeElement as HTMLElement);
        if (!inside || (event.shiftKey && document.activeElement === firstItem)) {
          event.preventDefault();
          (event.shiftKey ? lastItem : firstItem).focus();
        } else if (!event.shiftKey && document.activeElement === lastItem) {
          event.preventDefault();
          firstItem.focus();
        }
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      if (modal || (event.target instanceof Element && event.target.closest(FIELDS))) return;
      const items = links();
      if (items.length === 0) return;
      event.preventDefault();
      if (!details.open) {
        details.open = true;
        (items.find((item) => item.matches("[aria-current], [aria-pressed=\"true\"]")) ?? items[0])?.focus();
        return;
      }
      const at = items.findIndex((item) => item === document.activeElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = at < 0 ? (step > 0 ? 0 : items.length - 1) : (at + step + items.length) % items.length;
      items[next]?.focus();
    };

    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !details.contains(event.target)) close(false);
    };

    const onFocusOut = (event: FocusEvent) => {
      if (modal) return;
      if (event.relatedTarget instanceof Node && !details.contains(event.relatedTarget)) close(false);
    };

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("[data-pick-close]")) {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.target.closest(ITEMS)) close(true);
    };

    details.addEventListener("toggle", onToggle);
    details.addEventListener("keydown", onKey);
    details.addEventListener("focusout", onFocusOut);
    details.addEventListener("click", onClick);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      details.removeEventListener("toggle", onToggle);
      details.removeEventListener("keydown", onKey);
      details.removeEventListener("focusout", onFocusOut);
      details.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [modal]);

  return (
    <details ref={ref} className={className} data-pick={name} name={group}>
      {children}
    </details>
  );
}

export interface PickChoice {
  value: string;
  label: string;
  lang?: string;
}

export interface PickChoicesProps {
  name: string;
  label: string;
  allLabel: string;
  value: string;
  options: readonly PickChoice[];
  onChoose: (value: string) => void;
  className?: string;
  labelClassName?: string;
  buttonClassName?: string;
}

export function PickChoices({
  name,
  label,
  allLabel,
  value,
  options,
  onChoose,
  className,
  labelClassName = "ds-label",
  buttonClassName = "ds-input"
}: PickChoicesProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const choices: readonly PickChoice[] = [{ value: "", label: allLabel }, ...options];
  const shown = choices.find((choice) => choice.value === value) ?? choices[0];
  return (
    <div className={cn("ds-field", className)}>
      <span id={labelId} className={labelClassName}>
        {label}
      </span>
      <PickMenu name={name} className="ds-pick">
        <summary className={buttonClassName} aria-labelledby={`${labelId} ${valueId}`}>
          <span id={valueId} className="ds-pick-val" lang={shown?.lang}>
            {shown?.label}
          </span>
          <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
        </summary>
        <ul className="ds-pick-list" aria-labelledby={labelId}>
          {choices.map((choice) => {
            const on = choice.value === value;
            return (
              <li key={choice.value}>
                <button
                  type="button"
                  className="ds-pick-opt"
                  aria-pressed={on}
                  lang={choice.lang}
                  onClick={() => onChoose(choice.value)}
                >
                  <span>{choice.label}</span>
                  {on ? <Check aria-hidden="true" className="ds-ic is-sm" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </PickMenu>
    </div>
  );
}
