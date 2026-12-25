"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = "a[href], button";

export interface PickMenuProps {
  name: string;
  className?: string;
  children: ReactNode;
}

export function PickMenu({ name, className, children }: PickMenuProps) {
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const summary = details.querySelector("summary");
    const links = () => Array.from(details.querySelectorAll<HTMLElement>(ITEMS));

    const close = (refocus: boolean) => {
      if (!details.open) return;
      details.open = false;
      if (refocus) summary?.focus();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && details.open) {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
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
      if (event.relatedTarget instanceof Node && !details.contains(event.relatedTarget)) close(false);
    };

    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest(ITEMS)) close(true);
    };

    details.addEventListener("keydown", onKey);
    details.addEventListener("focusout", onFocusOut);
    details.addEventListener("click", onClick);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      details.removeEventListener("keydown", onKey);
      details.removeEventListener("focusout", onFocusOut);
      details.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  return (
    <details ref={ref} className={className} data-pick={name}>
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
