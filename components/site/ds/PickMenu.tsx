"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
    const links = () => Array.from(details.querySelectorAll<HTMLAnchorElement>("a[href]"));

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
        (items.find((item) => item.hasAttribute("aria-current")) ?? items[0])?.focus();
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
      if (event.target instanceof Element && event.target.closest("a[href]")) close(false);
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
