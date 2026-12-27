/**
 * FieldRecordFigure — "what fieldwork brings home, catalogued with the place, hands and context".
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE PANEL'S SENTENCE, DRAWN AS ONE JOURNEY. A village on a hillside, read as a survey map
 * (contour rings, a river, a gold pin on the place); a dotted route from the pin to a record card;
 * and three things fieldwork actually brings back — a sound recording, a photograph, a measured
 * sketch of a pot — travelling the route one after another and settling into the card's three
 * slots. Then the card's fields light in order: PLACE (the pin), HANDS (the artisan), CONTEXT
 * (the season and setting), and a seal says the record is catalogued.
 *
 * ⚠ THE MARKUP IS THE FINISHED RECORD. Every piece rests where the story ends — finds in their
 * slots, fields lit, seal set — and only CSS (app/platform-pillars.css) rewinds and replays it, from
 * one number, `--pillars-t`, that the stylesheet animates from 0 to 1. With either reduced-motion
 * switch on, on a tablet-sized touch screen, or with the stylesheet's animation unsupported, that
 * number stays at its resting value and this is a complete, still picture (contract §8).
 *
 * ⚠ NO WORDS IN THE DRAWING. The fields are drawn glyphs and bars, never labels: the title and the
 * sentence under the drawing carry the meaning (contract §11), and a label here would be a string
 * to translate into every language the site speaks.
 *
 * Coordinates: the figure is a 360 × 208 box (the panel's drawing is 208px tall at every width);
 * the ground is the same coordinate system run 200 units further each way, so a wide single-column
 * panel shows more map rather than an island of drawing in an empty field.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import type { CSSProperties } from "react";

import type { Point } from "@/components/craft/motifs";
import { contourRing, n, smoothPath } from "@/components/sections/pillars/figureGeometry";

// ─────────────────────────────────────────────────────────────────────────────
// The map: hills, river, the place.
// ─────────────────────────────────────────────────────────────────────────────

/** The hills as contour rings. Hill 0 is the village's; every fourth ring is an index contour. */
const HILLS: readonly { centre: Point; rings: readonly number[]; squash: number; phase: number }[] = [
  { centre: { x: 82, y: 92 }, rings: [20, 38, 58, 80, 104, 130], squash: 0.6, phase: 0.6 },
  { centre: { x: 446, y: 66 }, rings: [18, 36, 56, 78, 100], squash: 0.58, phase: 2.1 },
  { centre: { x: -138, y: 150 }, rings: [18, 36, 56], squash: 0.62, phase: 4.2 }
];

const CONTOURS = HILLS.flatMap((hill, hillIndex) =>
  hill.rings.map((radius, ringIndex) => ({
    key: `${hillIndex}-${ringIndex}`,
    // The rings drift a little toward the hill's gentler side, the way real summits sit off-centre.
    d: contourRing(
      { x: hill.centre.x - ringIndex * 2.5, y: hill.centre.y + ringIndex * 1.5 },
      radius,
      hill.squash,
      hill.phase
    ),
    index: ringIndex % 3 === 2
  }))
);

/** The river, along the valley floor below the village and on under the card. */
const RIVER = smoothPath([
  { x: -200, y: 116 },
  { x: -150, y: 110 },
  { x: -104, y: 132 },
  { x: -62, y: 160 },
  { x: -8, y: 182 },
  { x: 48, y: 190 },
  { x: 108, y: 184 },
  { x: 162, y: 190 },
  { x: 214, y: 200 },
  { x: 290, y: 202 },
  { x: 370, y: 192 },
  { x: 440, y: 176 },
  { x: 500, y: 168 },
  { x: 560, y: 176 }
]);

/** The village under the pin: a few huts and trees, filled with the night so the contours stop at them. */
const HUTS: readonly Point[] = [
  { x: 52, y: 106 },
  { x: 37, y: 120 },
  { x: 60, y: 124 },
  { x: 100, y: 118 }
];
const TREES: readonly Point[] = [
  { x: 104, y: 84 },
  { x: 26, y: 104 },
  { x: 80, y: 128 }
];

/** A hut: the walls closed (for the night fill under it) or the walls and roof as an outline. */
function hutPath(hut: Point, filled: boolean): string {
  const { x, y } = hut;
  const walls = `M ${n(x - 4.5)} ${n(y)} L ${n(x - 4.5)} ${n(y + 6)} L ${n(x + 4.5)} ${n(y + 6)} L ${n(x + 4.5)} ${n(y)}`;
  const roof = `M ${n(x - 6)} ${n(y + 0.6)} L ${n(x)} ${n(y - 5)} L ${n(x + 6)} ${n(y + 0.6)}`;
  return filled ? `${roof} Z ${walls} Z` : `${walls} ${roof}`;
}

/**
 * The route home. The travelling finds move in straight lines between these waypoints, and the
 * drawn route is a spline THROUGH them, so the two agree wherever the eye checks.
 */
const ROUTE_POINTS: readonly Point[] = [
  { x: 92, y: 99 },
  { x: 122, y: 121 },
  { x: 158, y: 127 },
  { x: 190, y: 110 },
  { x: 222, y: 99 }
];
const ROUTE = smoothPath(ROUTE_POINTS);

// ─────────────────────────────────────────────────────────────────────────────
// The record card.
// ─────────────────────────────────────────────────────────────────────────────

const CARD = { x: 226, y: 30, width: 120, height: 148 };

/**
 * The three finds: each is drawn around its own centre and rests in its slot. `delay` is its place
 * in the procession (a share of the cycle); app/platform-pillars.css reads it, with the slot, as
 * custom properties and walks the find from the pin along ROUTE_POINTS into the slot.
 */
const FINDS: readonly { kind: "sound" | "photo" | "sketch"; slot: Point; delay: number }[] = [
  { kind: "sound", slot: { x: 253, y: 65 }, delay: 0 },
  { kind: "photo", slot: { x: 286, y: 65 }, delay: 0.06 },
  { kind: "sketch", slot: { x: 319, y: 65 }, delay: 0.12 }
];

/** The card's fields, lit in order once the last find lands (`at` is a share of the cycle). */
const FIELDS: readonly { glyph: "place" | "hands" | "context"; y: number; at: number; fill: number }[] = [
  { glyph: "place", y: 98, at: 0.38, fill: 46 },
  { glyph: "hands", y: 120, at: 0.44, fill: 38 },
  { glyph: "context", y: 142, at: 0.5, fill: 52 }
];

/** The waveform's bar heights — a voice, not a sine. */
const WAVE = [4, 7, 12, 6, 14, 9, 5, 10, 6] as const;

/** The catalogue number, as the short ticks of an accession mark. */
const TICKS = [6, 4, 6, 3, 5, 6] as const;

/** Custom properties ride inline, typed through one cast here rather than at every call site. */
function vars(values: Record<string, number>): CSSProperties {
  return values as CSSProperties;
}

// ─────────────────────────────────────────────────────────────────────────────

function FindDrawing({ kind }: { kind: (typeof FINDS)[number]["kind"] }) {
  if (kind === "sound") {
    return (
      <>
        <rect x={-15} y={-11} width={30} height={22} rx={3} className="cxa-pillars-night" fill="currentColor" />
        <rect
          x={-15}
          y={-11}
          width={30}
          height={22}
          rx={3}
          className="cxa-pillars-lilac"
          fill="currentColor"
          fillOpacity={0.14}
          stroke="currentColor"
          strokeOpacity={0.6}
        />
        <g className="cxa-pillars-lilac" fill="currentColor">
          {WAVE.map((height, index) => (
            <rect key={index} x={-11.2 + index * 2.6} y={-height / 2} width={1.4} height={height} rx={0.7} />
          ))}
        </g>
        <circle cx={11} cy={-7} r={1.3} className="cxa-pillars-gold" fill="currentColor" />
      </>
    );
  }
  if (kind === "photo") {
    return (
      <>
        <rect x={-15} y={-11} width={30} height={22} rx={2} className="cxa-pillars-paper" fill="currentColor" />
        <rect x={-13} y={-9} width={26} height={15} className="cxa-pillars-dusk" fill="currentColor" />
        <circle cx={7} cy={-4.5} r={2.2} className="cxa-pillars-gold" fill="currentColor" />
        <path d="M -13 6 L -6 -1 L -2 2.5 L 3 -2.5 L 13 6 Z" className="cxa-pillars-hill" fill="currentColor" />
        <path d="M -13 6 L -8 3 L -3 6 Z" className="cxa-pillars-night" fill="currentColor" opacity={0.6} />
      </>
    );
  }
  return (
    <>
      <rect x={-15} y={-11} width={30} height={22} rx={2} className="cxa-pillars-night" fill="currentColor" />
      <rect
        x={-15}
        y={-11}
        width={30}
        height={22}
        rx={2}
        className="cxa-pillars-ivory"
        fill="currentColor"
        fillOpacity={0.07}
        stroke="currentColor"
        strokeOpacity={0.45}
      />
      {/* A lota in outline, as a field sketch draws one, with its height and girth measured. */}
      <path
        d="M -5.5 -7.5 L 1.5 -7.5 M -4.5 -7.5 Q -4.5 -4.5 -7.5 -1.5 Q -9.5 3.5 -4.5 5.5 L 0.5 5.5 Q 5.5 3.5 3.5 -1.5 Q 0.5 -4.5 0.5 -7.5"
        className="cxa-pillars-gold"
        stroke="currentColor"
        strokeWidth={0.9}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="cxa-pillars-ivory" stroke="currentColor" strokeOpacity={0.6} strokeWidth={0.6} fill="none">
        <path d="M 9 -7.5 L 9 5.5 M 7.6 -7.5 L 10.4 -7.5 M 7.6 5.5 L 10.4 5.5" />
        <path d="M -9.5 8.5 L 5.5 8.5 M -9.5 7.3 L -9.5 9.7 M 5.5 7.3 L 5.5 9.7" />
      </g>
    </>
  );
}

function FieldGlyph({ glyph }: { glyph: (typeof FIELDS)[number]["glyph"] }) {
  if (glyph === "place") {
    return (
      <>
        <path d="M 0 4 C -1.4 2.2 -3 0.6 -3 -1 A 3 3 0 1 1 3 -1 C 3 0.6 1.4 2.2 0 4 Z" fill="currentColor" />
        <circle cx={0} cy={-1.1} r={1.1} className="cxa-pillars-night" fill="currentColor" />
      </>
    );
  }
  if (glyph === "hands") {
    // An open hand: four fingers, a thumb, the heel of the palm.
    return (
      <path
        d="M -2.4 1.2 L -2.4 -2.6 M -0.8 0.8 L -0.8 -3.6 M 0.8 0.8 L 0.8 -3.4 M 2.4 1.2 L 2.4 -2.2 M -2.4 1.2 Q -2.4 4 0 4 Q 2.4 4 2.4 1.2 M 2.4 1.6 L 3.8 -0.2"
        stroke="currentColor"
        strokeWidth={1.05}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  // Context: the sun on the horizon — the season, the setting, the day the record was made.
  return (
    <g stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none">
      <path d="M -4 2.4 L 4 2.4" />
      <path d="M -2.4 2.4 A 2.4 2.4 0 0 1 2.4 2.4" />
      <path d="M 0 -1.6 L 0 -3.4 M -2.8 -0.6 L -3.9 -1.7 M 2.8 -0.6 L 3.9 -1.7" />
    </g>
  );
}

/** The map under the figure: contours and the river, wider than the figure, faded at the edges. */
function FieldGround() {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        maskImage: "radial-gradient(85% 85% at 50% 46%, black 35%, transparent 90%)",
        WebkitMaskImage: "radial-gradient(85% 85% at 50% 46%, black 35%, transparent 90%)"
      }}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="-200 0 760 208"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <g className="cxa-pillars-lilac" fill="none" stroke="currentColor">
          {CONTOURS.map((contour) => (
            <path
              key={contour.key}
              d={contour.d}
              strokeWidth={contour.index ? 1 : 0.8}
              strokeOpacity={contour.index ? 0.22 : 0.12}
            />
          ))}
          <path d={RIVER} strokeWidth={4} strokeOpacity={0.12} strokeLinecap="round" />
          <path d={RIVER} strokeWidth={1} strokeOpacity={0.34} strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

export function FieldRecordFigure() {
  return (
    <>
      <FieldGround />
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 360 208"
        className="cxa-pillars-story pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          {/* One PLATFORM_PILLARS per page (registry `allowMultiple: false`), so these ids are unique. */}
          <radialGradient id="pillars-field-lamp">
            <stop offset="0" stopColor="currentColor" stopOpacity={0.32} />
            <stop offset="1" stopColor="currentColor" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* ── The place ─────────────────────────────────────────────────── */}
        <ellipse cx={78} cy={98} rx={30} ry={14} className="cxa-pillars-gold" fill="url(#pillars-field-lamp)" />

        {/* Night fills first, so the contours stop at the village; the outlines go over them. */}
        <g className="cxa-pillars-night" fill="currentColor">
          {HUTS.map((hut) => (
            <path key={`${hut.x}-${hut.y}`} d={hutPath(hut, true)} />
          ))}
          {TREES.map((tree) => (
            <circle key={`${tree.x}-${tree.y}`} cx={tree.x} cy={tree.y} r={4.2} />
          ))}
        </g>
        <g
          className="cxa-pillars-ivory"
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.42}
          strokeWidth={0.9}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {HUTS.map((hut) => (
            <path key={`${hut.x}-${hut.y}`} d={hutPath(hut, false)} />
          ))}
          {TREES.map((tree) => (
            <g key={`${tree.x}-${tree.y}`}>
              <circle cx={tree.x} cy={tree.y} r={4.2} />
              <path d={`M ${tree.x} ${tree.y + 4.2} L ${tree.x} ${tree.y + 8}`} />
            </g>
          ))}
        </g>

        {/* The ground ring is the place's static mark; the pulse over it is its motion pair. */}
        <g className="cxa-pillars-gold" fill="none" stroke="currentColor">
          <ellipse cx={78} cy={98} rx={12} ry={3.8} strokeOpacity={0.5} />
          <ellipse cx={78} cy={98} rx={12} ry={3.8} className="cxa-pillars-pulse" strokeOpacity={0.8} />
        </g>
        <g className="cxa-pillars-gold">
          <path d="M 78 97 C 74 90 69 84.5 69 76 A 9 9 0 1 1 87 76 C 87 84.5 82 90 78 97 Z" fill="currentColor" />
          <circle cx={78} cy={76} r={3.4} className="cxa-pillars-night" fill="currentColor" />
        </g>

        {/* ── The route home ────────────────────────────────────────────── */}
        <g className="cxa-pillars-gold" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d={ROUTE} strokeWidth={6} strokeOpacity={0.16} className="cxa-pillars-hover" />
          <path d={ROUTE} strokeWidth={1.6} strokeOpacity={0.65} strokeDasharray="0.01 5" className="cxa-pillars-march" />
          <path d={ROUTE} pathLength={1} strokeWidth={2.2} className="cxa-pillars-comet" />
        </g>

        {/* ── The record card ───────────────────────────────────────────── */}
        <rect
          x={CARD.x + 6}
          y={CARD.y + 6}
          width={CARD.width}
          height={CARD.height}
          rx={8}
          className="cxa-pillars-night"
          fill="currentColor"
        />
        <rect
          x={CARD.x + 6}
          y={CARD.y + 6}
          width={CARD.width}
          height={CARD.height}
          rx={8}
          className="cxa-pillars-gold"
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.14}
        />
        <rect {...CARD} rx={8} className="cxa-pillars-night" fill="currentColor" />
        <rect
          {...CARD}
          rx={8}
          className="cxa-pillars-gold"
          fill="currentColor"
          fillOpacity={0.04}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
        <rect
          {...CARD}
          rx={8}
          className="cxa-pillars-gold cxa-pillars-on"
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.75}
          style={vars({ "--at": 0.56 })}
        />

        <rect x={238} y={41} width={40} height={4} rx={2} className="cxa-pillars-gold" fill="currentColor" fillOpacity={0.85} />
        <g className="cxa-pillars-ivory" fill="currentColor" fillOpacity={0.36}>
          {TICKS.map((height, index) => (
            <rect key={index} x={318 + index * 2.8} y={45 - height} width={1.3} height={height} />
          ))}
        </g>

        <g className="cxa-pillars-ivory" fill="none" stroke="currentColor" strokeOpacity={0.2} strokeDasharray="2 2">
          {FINDS.map((find) => (
            <rect key={find.kind} x={find.slot.x - 15} y={find.slot.y - 11} width={30} height={22} rx={3} />
          ))}
        </g>

        <path d="M 238 85 L 334 85" className="cxa-pillars-ivory" stroke="currentColor" strokeOpacity={0.12} />

        {FIELDS.map((field) => (
          <g key={field.glyph}>
            <g className="cxa-pillars-ivory" fill="currentColor">
              <rect x={260} y={field.y - 4} width={58} height={3.4} rx={1.7} fillOpacity={0.16} />
              <rect x={260} y={field.y + 2.5} width={72} height={1.8} rx={0.9} fillOpacity={0.12} />
            </g>
            <circle
              cx={246}
              cy={field.y}
              r={7.5}
              className="cxa-pillars-ivory"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.22}
            />
            <g className="cxa-pillars-ivory" opacity={0.3} transform={`translate(246 ${field.y})`}>
              <FieldGlyph glyph={field.glyph} />
            </g>
            {/* The lit state, laid over the empty one. */}
            <g className="cxa-pillars-gold cxa-pillars-on" style={vars({ "--at": field.at })}>
              <circle cx={246} cy={field.y} r={7.5} fill="currentColor" fillOpacity={0.16} stroke="currentColor" strokeOpacity={0.85} />
              <g transform={`translate(246 ${field.y})`}>
                <FieldGlyph glyph={field.glyph} />
              </g>
              <rect x={260} y={field.y - 4} width={field.fill} height={3.4} rx={1.7} fill="currentColor" fillOpacity={0.9} />
            </g>
          </g>
        ))}

        <g className="cxa-pillars-ivory" fill="currentColor">
          <rect x={238} y={159} width={34} height={2} rx={1} fillOpacity={0.16} />
          <rect x={238} y={164} width={22} height={2} rx={1} fillOpacity={0.1} />
        </g>

        {/* The seal: catalogued. */}
        <g transform="translate(326 162)">
          <g className="cxa-pillars-gold cxa-pillars-pop" style={vars({ "--at": 0.56 })}>
            <circle r={8.5} fill="currentColor" fillOpacity={0.12} stroke="currentColor" strokeOpacity={0.9} />
            <circle r={5.5} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="1.2 1.6" />
            <circle r={1.8} fill="currentColor" />
          </g>
        </g>

        {/* ── The finds, resting in their slots ────────────────────────── */}
        {FINDS.map((find) => (
          // The attribute seats the find without the stylesheet; the stylesheet's transform replaces it.
          <g
            key={find.kind}
            transform={`translate(${find.slot.x} ${find.slot.y})`}
            className="cxa-pillars-find"
            style={vars({ "--delay": find.delay, "--slot-x": find.slot.x, "--slot-y": find.slot.y })}
          >
            <FindDrawing kind={find.kind} />
          </g>
        ))}
      </svg>
    </>
  );
}
