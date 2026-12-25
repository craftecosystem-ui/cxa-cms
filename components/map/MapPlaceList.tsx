"use client";

/**
 * MapPlaceList — the map's other half: every place as a real row with a real count and a real link.
 *
 * The picture (`IndiaMap`) is aria-hidden decoration; THIS is the interface. Each row carries the
 * same ordinal the map's hover label prints, so "3 · Kachchh" means one thing in both views, and
 * each row is an ordinary link into the craft explorer filtered to that region — a keyboard or
 * screen-reader user loses nothing to the graphic and gains a plain list.
 *
 * Hover and focus are REPORTED UPWARD rather than owned: the parent holds one hovered key and
 * feeds it to both halves, so pointing at a pin highlights the row and focusing a row lights the
 * pin — one state, two views (the source app's contract, kept).
 *
 * That one state is also what stops the map's hover card being a mouse-only feature: `onFocus` here
 * is the same signal as `onPointerEnter` on a pin, so tabbing down this list opens the card over the
 * map beside it, place by place, with no pointer anywhere near the picture.
 */

import { useEffect, useRef } from "react";
import Link from "next/link";

import type { IndiaMapStrings, MapPoint } from "@/components/map/layout";
import { useReducedMotionPreference } from "@/components/motion/useReducedMotionPreference";
import { fillNodes } from "@/components/site/text-nodes";
import { formatCount, plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

export interface MapPlaceListProps {
  points: MapPoint[];
  /** The explorer path with the region filter, e.g. `/craft-explorer?region=`. */
  hrefBase: string;
  strings: IndiaMapStrings;
  locale: Locale;
  hoveredKey?: string | null;
  reveal?: { key: string; nonce: number } | null;
  onHover?: (key: string | null) => void;
  className?: string;
}

const REVEAL_MARGIN_PX = 8;

export function MapPlaceList({
  points,
  hrefBase,
  strings,
  locale,
  hoveredKey = null,
  reveal = null,
  onHover,
  className
}: MapPlaceListProps) {
  const list = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotionPreference();

  useEffect(() => {
    const element = list.current;
    if (!element || !reveal || element.scrollHeight <= element.clientHeight + 1) return;
    const row = Array.from(element.children).find(
      (child): child is HTMLElement => child instanceof HTMLElement && child.dataset.place === reveal.key
    );
    if (!row) return;
    const box = element.getBoundingClientRect();
    const target = row.getBoundingClientRect();
    const shift =
      target.top < box.top + REVEAL_MARGIN_PX
        ? target.top - box.top - REVEAL_MARGIN_PX
        : target.bottom > box.bottom - REVEAL_MARGIN_PX
          ? target.bottom - box.bottom + REVEAL_MARGIN_PX
          : 0;
    if (shift !== 0) element.scrollTo({ top: element.scrollTop + shift, behavior: reduce ? "auto" : "smooth" });
  }, [reveal, reduce]);

  return (
    <ol ref={list} className={cn("flex flex-col", className)}>
      {points.map((point, index) => {
        const active = point.key === hoveredKey;
        const ordinal = formatCount(locale, index + 1);
        const crafts = plural(locale, strings.crafts, point.total);
        return (
          <li key={point.key} data-place={point.key}>
            <Link
              href={`${hrefBase}${encodeURIComponent(point.key)}`}
              onPointerEnter={() => onHover?.(point.key)}
              onPointerLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(point.key)}
              onBlur={() => onHover?.(null)}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 py-1.5 transition-colors",
                active ? "bg-purple-700/10" : "hover:bg-surface-100"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1 font-display text-xs leading-none font-bold tabular-nums text-white ring-2",
                  active ? "bg-purple-900 ring-gold-400" : "bg-purple-700 ring-transparent"
                )}
              >
                {ordinal}
              </span>
              <span
                aria-hidden="true"
                lang={point.lang}
                className="min-w-0 flex-1 truncate text-sm leading-5 font-medium text-ink-900"
              >
                {point.name}
              </span>
              <span aria-hidden="true" className="shrink-0 text-xs leading-5 tabular-nums text-ink-500">
                {crafts}
              </span>
              <span className="sr-only">
                {fillNodes(strings.place, {
                  ordinal,
                  name: point.lang ? <span lang={point.lang}>{point.name}</span> : point.name,
                  crafts
                })}
              </span>
              {/*
                The one craft the map's hover card shows a picture of, said in words.

                ⚠ IT IS THE ONLY PLACE THAT CRAFT IS ANNOUNCED. The card itself is `aria-hidden`
                decoration — it appears when this very row takes focus, and a row that named a craft
                while a card announced the same craft would say it twice in one breath. Here it is
                part of the link's accessible name ("3, Kachchh, 12 crafts, including Ajrakh"), which
                is the sentence a screen-reader user is already listening to.

                `sr-only` is `position: absolute`, so it is not a flex item and opens no gap in the
                row above it.
              */}
              {point.craft ? (
                <span className="sr-only">
                  {fillNodes(strings.including, {
                    name: point.craft.lang ? (
                      <span lang={point.craft.lang}>{point.craft.name}</span>
                    ) : (
                      point.craft.name
                    )
                  })}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
