"use client";

/**
 * IndiaMapStage — the one piece of state the map needs: which place is under the pointer.
 *
 * The picture and the list are two views of one hover (point at a pin → the row highlights; focus
 * a row → the pin lights AND its hover card opens), so the key lives here, above both, and nowhere
 * else. Selection is a navigation (the rows are links), so there is no selected state to hold —
 * clicking a PIN merely pins the hover so the card survives the pointer leaving, which is what a tap
 * on a touch screen needs to show anything at all: no touch device has a hover, so a tap is the only
 * way to open a card there, and a second tap on the same pin closes it. A reader who taps nothing at
 * all loses no information, because below `lg` this grid stacks and the list sits directly under the
 * map with every place, every count and a link.
 *
 * ⚠ THE LIST IS A SCROLLER (`lg:overflow-y-auto` below) AND THEREFORE A CLIPPING CONTAINER. The map's
 * hover card belongs to the map's own wrapper, on the other side of this grid, for that exact reason
 * — see MapHoverCard.tsx.
 */

import { useState } from "react";

import { IndiaMap } from "@/components/map/IndiaMap";
import type { IndiaMapStrings, MapPoint } from "@/components/map/layout";
import { MapPlaceList } from "@/components/map/MapPlaceList";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import { en as sharedEn } from "@/lib/i18n/messages/shared/en";

const ENGLISH: IndiaMapStrings = { ...sharedEn.indiaMap, plateAlt: sharedEn.hero.plateAlt, sheets: sharedEn.sheets };

export function IndiaMapStage({
  points,
  hrefBase,
  strings = ENGLISH,
  locale = DEFAULT_LOCALE
}: {
  points: MapPoint[];
  hrefBase: string;
  /** The map's words in the page's language. English when absent, which is what an English page passes. */
  strings?: IndiaMapStrings;
  locale?: Locale;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{ key: string; nonce: number } | null>(null);

  const revealRow = (key: string) => setReveal((current) => ({ key, nonce: (current?.nonce ?? 0) + 1 }));

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
      <IndiaMap
        points={points}
        strings={strings}
        locale={locale}
        hoveredKey={hoveredKey}
        selectedKey={pinnedKey}
        onHover={(key) => {
          setHoveredKey(key);
          if (key) revealRow(key);
        }}
        onSelect={(key) => {
          setPinnedKey((current) => (current === key ? null : key));
          revealRow(key);
        }}
      />
      <MapPlaceList
        points={points}
        hrefBase={hrefBase}
        strings={strings}
        locale={locale}
        hoveredKey={hoveredKey ?? pinnedKey}
        reveal={reveal}
        onHover={setHoveredKey}
        className="lg:max-h-136 lg:overflow-y-auto lg:overscroll-contain"
      />
    </div>
  );
}
