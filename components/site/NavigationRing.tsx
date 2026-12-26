"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { RING_STROKE, RingWedges, angleWedges, pillOutline, usePillSize, useRingMaskId, type RingStop } from "@/components/site/pillRing";

type RingState = "idle" | "loading" | "done";

const SHOW_AFTER_MS = 120;
const SETTLE_MS = 550;
const GIVE_UP_MS = 15000;
const STREAK_SWEEP = 120;
const STREAK: readonly RingStop[] = [
  [0, "transparent"],
  [0.22, "var(--ring-1)"],
  [0.55, "var(--ring-2)"],
  [0.8, "var(--ring-3)"],
  [1, "var(--ring-4)"]
];

function leadsElsewhere(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return false;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  return url.pathname + url.search !== window.location.pathname + window.location.search;
}

export function NavigationRing() {
  const pathname = usePathname();
  const [state, setState] = useState<RingState>("idle");
  const pending = useRef(false);
  const shown = useRef(false);
  const timers = useRef<number[]>([]);
  const finishRef = useRef<() => void>(() => {});
  const ref = useRef<SVGSVGElement>(null);
  const size = usePillSize(ref);
  const mask = useRingMaskId();
  const wedges = useMemo(() => (size ? angleWedges(size, STREAK_SWEEP, 2, STREAK) : []), [size]);

  useEffect(() => {
    const clear = () => {
      for (const timer of timers.current) window.clearTimeout(timer);
      timers.current = [];
    };
    const finish = () => {
      if (!pending.current) return;
      pending.current = false;
      clear();
      if (!shown.current) return;
      shown.current = false;
      setState("done");
      timers.current.push(window.setTimeout(() => setState("idle"), SETTLE_MS));
    };
    const start = () => {
      clear();
      pending.current = true;
      timers.current.push(
        window.setTimeout(() => {
          if (!pending.current) return;
          shown.current = true;
          setState("loading");
        }, SHOW_AFTER_MS),
        window.setTimeout(finish, GIVE_UP_MS)
      );
    };
    finishRef.current = finish;

    const onClick = (event: MouseEvent) => {
      if (leadsElsewhere(event)) start();
    };
    const push = window.history.pushState;
    window.history.pushState = function pushState(this: History, ...args: Parameters<History["pushState"]>) {
      push.apply(this, args);
      queueMicrotask(finish);
    };
    const onPageShow = () => {
      pending.current = false;
      shown.current = false;
      clear();
      setState("idle");
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", finish);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", finish);
      window.removeEventListener("pageshow", onPageShow);
      window.history.pushState = push;
      clear();
    };
  }, []);

  useEffect(() => {
    finishRef.current();
  }, [pathname]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      data-state={state}
      className="cxa-nav-ring"
      width={size?.width ?? 0}
      height={size?.height ?? 0}
      viewBox={size ? `0 0 ${size.width} ${size.height}` : undefined}
    >
      {size ? (
        <>
          <defs>
            <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={size.width} height={size.height}>
              <path d={pillOutline(size)} fill="none" stroke="#fff" strokeWidth={RING_STROKE} />
            </mask>
          </defs>
          <g mask={`url(#${mask})`}>
            <g className="cxa-ring-spin">
              <RingWedges wedges={wedges} />
            </g>
            <path d={pillOutline(size)} strokeWidth={RING_STROKE} className="cxa-ring-full" />
          </g>
        </>
      ) : null}
    </svg>
  );
}
