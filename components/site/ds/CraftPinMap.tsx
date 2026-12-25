import "@/components/site/ds/design-system.css";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { project, VIEW_BOX } from "@/components/map/projection";
import { cn } from "@/lib/utils";

export interface MapCraft {
  key: string;
  name: string;
  place: string | null;
  href: string;
  longitude: number;
  latitude: number;
  lang?: "en";
  placeLang?: "en";
}

export interface MapPlace {
  key: string;
  x: number;
  y: number;
  crafts: MapCraft[];
}

export interface PinMapStrings {
  alt: string;
  craft: string;
  centre: string;
  centreName: string;
  group: string;
  pinGroup: string;
  lang?: "en";
}

export interface CraftPinMapProps {
  crafts: readonly MapCraft[];
  centre?: { longitude: number; latitude: number } | null;
  strings: PinMapStrings;
  idPrefix: string;
  renderedWidth?: number;
  mini?: boolean;
}

const MERGE_UNITS = 16;
const CHAR_PX = 7;
const LABEL_EXTRA_PX = 38;
const LABEL_HEIGHT_PX = 28;

function inside(longitude: number, latitude: number): boolean {
  const { x, y } = project(longitude, latitude);
  return x >= 0 && y >= 0 && x <= VIEW_BOX.width && y <= VIEW_BOX.height;
}

export function groupPlaces(crafts: readonly MapCraft[]): MapPlace[] {
  const places: MapPlace[] = [];
  for (const craft of crafts) {
    if (!inside(craft.longitude, craft.latitude)) continue;
    const { x, y } = project(craft.longitude, craft.latitude);
    const near = places.find((place) => Math.hypot(place.x - x, place.y - y) < MERGE_UNITS);
    if (near) near.crafts.push(craft);
    else places.push({ key: craft.key, x, y, crafts: [craft] });
  }
  return places;
}

function fillText(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function at(x: number, y: number): CSSProperties {
  return {
    left: `${((x / VIEW_BOX.width) * 100).toFixed(2)}%`,
    top: `${((y / VIEW_BOX.height) * 100).toFixed(2)}%`
  };
}

interface Placed {
  place: MapPlace;
  label: string;
  start: boolean;
  shown: boolean;
}

function placeLabels(
  places: readonly MapPlace[],
  strings: PinMapStrings,
  renderedWidth: number,
  home: { x: number; y: number } | null
): Placed[] {
  const scale = renderedWidth / VIEW_BOX.width;
  const boxes: { left: number; right: number; top: number; bottom: number }[] = [];
  if (home) {
    const width = (Array.from(strings.centreName).length * CHAR_PX + LABEL_EXTRA_PX) / scale;
    boxes.push({
      left: home.x - 10 / scale,
      right: home.x + width,
      top: home.y - LABEL_HEIGHT_PX / scale,
      bottom: home.y + LABEL_HEIGHT_PX / scale
    });
  }
  const ordered = [...places].sort((a, b) => b.crafts.length - a.crafts.length || a.y - b.y);
  const verdict = new Map<string, Placed>();
  for (const place of ordered) {
    const first = place.crafts[0];
    const label =
      place.crafts.length === 1 || !first
        ? (first?.name ?? "")
        : fillText(strings.group, { place: first.place ?? first.name, count: String(place.crafts.length) });
    const start = place.x < VIEW_BOX.width * 0.385;
    const width = (Array.from(label).length * CHAR_PX + LABEL_EXTRA_PX) / scale;
    const height = LABEL_HEIGHT_PX / scale;
    const box = {
      left: start ? place.x - width : place.x - 10 / scale,
      right: start ? place.x + 10 / scale : place.x + width,
      top: place.y - height / 2,
      bottom: place.y + height / 2
    };
    const clear =
      box.left >= 0 &&
      box.right <= VIEW_BOX.width &&
      !boxes.some(
        (other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top
      );
    boxes.push(
      clear
        ? box
        : { left: place.x - 10 / scale, right: place.x + 10 / scale, top: place.y - 10 / scale, bottom: place.y + 10 / scale }
    );
    verdict.set(place.key, { place, label, start, shown: clear });
  }
  return places.map((place) => verdict.get(place.key)).filter((entry): entry is Placed => entry !== undefined);
}

export function CraftPinMap({ crafts, centre, strings, idPrefix, renderedWidth = 600, mini = false }: CraftPinMapProps) {
  const home = centre && inside(centre.longitude, centre.latitude) ? project(centre.longitude, centre.latitude) : null;
  const placed = placeLabels(groupPlaces(crafts), strings, renderedWidth, home);

  return (
    <figure className={cn("ds-mapw ds-pin-map", mini && "is-mini")}>
      <div className="ds-mapbox">
        <Image
          src="/maps/india.svg"
          alt={strings.alt}
          width={1000}
          height={1114}
          loading="eager"
          unoptimized
          lang={strings.lang}
        />
        {placed.map(({ place, label, start, shown }, index) => {
          const id = `${idPrefix}-${index}`;
          const first = place.crafts[0];
          const single = place.crafts.length === 1;
          const aria = single
            ? [first?.name, first?.place].filter(Boolean).join(", ")
            : fillText(strings.pinGroup, {
                place: first?.place ?? "",
                names: place.crafts.map((craft) => craft.name).join(", ")
              });
          return (
            <span key={place.key}>
              <button
                type="button"
                className={cn("ds-pin", start && "is-start", !shown && "is-quiet")}
                style={{ ...at(place.x, place.y), anchorName: `--${id}` } as CSSProperties}
                popoverTarget={id}
                aria-label={aria}
                lang={single ? first?.lang : undefined}
              >
                <i aria-hidden="true" />
                <b aria-hidden="true" dir="auto">
                  {label}
                </b>
              </button>
              <span
                id={id}
                popover="auto"
                className="ds-pin-tip"
                style={{ positionAnchor: `--${id}` } as CSSProperties}
              >
                {first?.place ? (
                  <span className="ds-eyebrow" lang={first.placeLang}>
                    {first.place}
                  </span>
                ) : null}
                <span className="ds-pin-tip-list">
                  {place.crafts.map((craft) => (
                    <Link key={craft.key} className="ds-pin-tip-go" href={craft.href} lang={craft.lang}>
                      <span>{craft.name}</span>
                      <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
                    </Link>
                  ))}
                </span>
              </span>
            </span>
          );
        })}
        {home ? (
          <span className="ds-pin is-home" style={at(home.x, home.y)}>
            <i aria-hidden="true" />
            <b lang={strings.lang}>{strings.centreName}</b>
          </span>
        ) : null}
      </div>
      {mini ? null : (
      <figcaption className="ds-map-cap" lang={strings.lang}>
        <span className="ds-row ds-g8">
          <i className="ds-dotg" aria-hidden="true" />
          {strings.craft}
        </span>
        {home ? (
          <span className="ds-row ds-g8">
            <i className="ds-dotw" aria-hidden="true" />
            {strings.centre}
          </span>
        ) : null}
      </figcaption>
      )}
    </figure>
  );
}
