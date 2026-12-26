"use client";

import { useSyncExternalStore } from "react";

import type { Locale } from "@/lib/i18n/locales";
import { boundaryFormat } from "./event-boundary";

const unchanging = () => () => {};

/**
 * The date in the events block's boundary line, written again in the reader's browser.
 *
 * The page is a cached render, and the first visit after a quiet spell is served the old copy while a new
 * one is made, so a date written only on the server can be yesterday's. The server's date is what the page
 * arrives with; on hydration React compares it with today's and redraws it if the day has turned.
 */
export function EventBoundaryDate({ locale, timeZone, rendered }: { locale: Locale; timeZone: string; rendered: string }) {
  const today = useSyncExternalStore(
    unchanging,
    () => boundaryFormat(locale, timeZone).format(new Date()),
    () => rendered
  );
  return <>{today}</>;
}
