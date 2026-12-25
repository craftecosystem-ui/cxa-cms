"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type RingState = "idle" | "loading" | "done";

const SHOW_AFTER_MS = 120;
const SETTLE_MS = 550;
const GIVE_UP_MS = 15000;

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

  return <span aria-hidden="true" data-state={state} className="cxa-nav-ring" />;
}
