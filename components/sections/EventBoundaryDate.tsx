"use client";

import { useSyncExternalStore } from "react";

import type { Locale } from "@/lib/i18n/locales";
import { boundaryDay, boundaryFormat } from "./event-boundary";

const unchanging = () => () => {};

export interface EventBoundaryDateProps {
  locale: Locale;
  timeZone: string;
  /** Today's date in words, as the server wrote it. */
  rendered: string;
  /** The day the server wrote it on, from `boundaryDay`. */
  renderedDay: string;
}

/**
 * The date in the events block's boundary line, written again in the reader's browser when the day has
 * turned since the server wrote it.
 *
 * The page is a cached render, and the first visit after a quiet spell is served the old copy while a new
 * one is made, so a date written only on the server can be yesterday's. On hydration React compares the
 * server's words with these; they differ only when the day in the Centre's zone has changed.
 */
export function EventBoundaryDate({ locale, timeZone, rendered, renderedDay }: EventBoundaryDateProps) {
  const today = useSyncExternalStore(
    unchanging,
    () => {
      const now = new Date();
      return boundaryDay(now, timeZone) === renderedDay ? rendered : boundaryFormat(locale, timeZone).format(now);
    },
    () => rendered
  );
  return <>{today}</>;
}
