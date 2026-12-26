/**
 * ReasoningFigure — "the layer that reasons over it all, connecting records to answer new questions".
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE PANEL'S SENTENCE, DRAWN AS ONE ANSWER BEING MADE. Records from both halves of the platform
 * sit around a reasoning core — gold record tiles from the archive (the same tile the archive panel
 * shelves) and lavender beads from the field (a recording, a photograph, a place, a sketch) — over a
 * field of kolam `pulli`, every record faintly linked to its neighbours. A question, held in the
 * pill at the head of an answer card, travels in to the core; the core's kolam line is walked
 * through its dots (the thread of reasoning); gold threads reach out to the three records that
 * answer, the records that answer are tied to one another, and the threads carry them back into
 * the card, which assembles row by row, each row marked with the kind of record it came from.
 *
 * It is a kolam at the centre on purpose: a line walked through a field of dots without lifting
 * the hand is this site's own picture of connection (components/craft/motifs.ts), and here the
 * dots of the ground are the same grammar.
 *
 * ⚠ THE MARKUP IS THE ANSWERED STATE — threads drawn, records lit, card assembled — and only CSS
 * (app/platform-pillars.css) rewinds and replays it from the one number `--pillars-t`. Reduced
 * motion, a tablet-sized touch screen or no animation support all leave this still picture
 * (contract §8). No words in the drawing: the text beside it carries the meaning (contract §11).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import type { CSSProperties } from "react";

import { kolamFigure, type Point } from "@/components/craft/motifs";
import { n, placePath, thread } from "@/components/sections/pillars/figureGeometry";

// ─────────────────────────────────────────────────────────────────────────────
// The records and the core.
// ─────────────────────────────────────────────────────────────────────────────

type Glyph = "wave" | "photo" | "place" | "sketch";
type RecordMark = { kind: "tile" } | { kind: "bead"; glyph: Glyph };
type PlacedRecord = RecordMark & Point;

const CORE: Point = { x: 150, y: 104 };

/** Hand-placed around the core, leaving the right for the answer card and the question's path. */
const RECORDS: readonly PlacedRecord[] = [
  { kind: "tile", x: 40, y: 36 },
  { kind: "bead", glyph: "wave", x: 94, y: 22 },
  { kind: "tile", x: 26, y: 100 },
  { kind: "bead", glyph: "photo", x: 76, y: 72 },
  { kind: "tile", x: 64, y: 142 },
  { kind: "bead", glyph: "place", x: 30, y: 174 },
  { kind: "tile", x: 120, y: 182 },
  { kind: "bead", glyph: "sketch", x: 200, y: 180 },
  { kind: "tile", x: 152, y: 26 }
];

/** Neighbour links: the archive and the field are already a web before any question arrives. */
const MESH: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 8],
  [2, 3],
  [2, 4],
  [3, 4],
  [4, 5],
  [4, 6],
  [5, 6],
  [6, 7]
];

/** How far a thread stops short of a record's centre, by kind. */
const EDGE = { tile: 13, bead: 10 } as const;

/**
 * The answer: which records answer the question, in the order the threads reach them, and when
 * (`at`, a share of the cycle). Each one comes back as a row of the answer card.
 */
const ANSWERS: readonly { record: number; at: number; row: number; bow: number; fill: number }[] = [
  { record: 2, at: 0.22, row: 82, bow: 0.1, fill: 44 },
  { record: 1, at: 0.27, row: 108, bow: -0.12, fill: 36 },
  { record: 6, at: 0.32, row: 134, bow: 0.12, fill: 48 }
];

/** The answering records, tied to one another once all three are lit. */
const TIES: readonly { from: number; to: number; bow: number }[] = [
  { from: 2, to: 1, bow: -0.22 },
  { from: 2, to: 6, bow: 0.22 }
];

const CARD = { x: 250, y: 32, width: 98, height: 148 };
const QUESTION: Point = { x: 258, y: 49.5 };

/** The core's kolam: three `pulli` by two, one unbroken line (coprime, so a true single stroke). */
const KOLAM_SCALE = 4.4;
const KOLAM = kolamFigure(3, 2);
const KOLAM_DX = CORE.x - (KOLAM.width * KOLAM_SCALE) / 2;
const KOLAM_DY = CORE.y - (KOLAM.height * KOLAM_SCALE) / 2;
const KOLAM_PATH = placePath(KOLAM.d, KOLAM_SCALE, KOLAM_DX, KOLAM_DY);

function record(index: number): PlacedRecord {
  return RECORDS[index] as PlacedRecord;
}

function vars(values: Record<string, number>): CSSProperties {
  return values as CSSProperties;
}

// ─────────────────────────────────────────────────────────────────────────────
// The record marks.
// ─────────────────────────────────────────────────────────────────────────────

function BeadGlyph({ glyph }: { glyph: Glyph }) {
  if (glyph === "wave") {
    return (
      <g fill="currentColor">
        {[3, 6, 4, 7, 3].map((height, index) => (
          <rect key={index} x={-4.1 + index * 1.8} y={-height / 2} width={1} height={height} rx={0.5} />
        ))}
      </g>
    );
  }
  if (glyph === "photo") {
    return (
      <g fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinejoin="round">
        <rect x={-4} y={-3} width={8} height={6} rx={0.8} />
        <path d="M -4 2.4 L -1.4 0 L 0.4 1.4 L 2 0 L 4 2" />
      </g>
    );
  }
  if (glyph === "place") {
    return <path d="M 0 3.6 C -1.3 2 -2.7 0.5 -2.7 -0.9 A 2.7 2.7 0 1 1 2.7 -0.9 C 2.7 0.5 1.3 2 0 3.6 Z" fill="currentColor" />;
  }
  return (
    <path
      d="M -1.6 -3.4 L 1.6 -3.4 M -1.2 -3.4 Q -1.2 -1.6 -2.9 -0.4 Q -3.8 2 -1.6 3 L 1.6 3 Q 3.8 2 2.9 -0.4 Q 1.2 -1.6 1.2 -3.4"
      fill="none"
      stroke="currentColor"
      strokeWidth={0.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** A record as it sits in the web: an archive tile (the archive panel's own) or a field bead. */
function RecordMarkDrawing({ mark, small = false }: { mark: RecordMark; small?: boolean }) {
  if (mark.kind === "tile") {
    const w = small ? 20 : 24;
    const h = small ? 13 : 16;
    return (
      <>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={2.5} className="cxa-pillars-night" fill="currentColor" />
        <rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={2.5}
          className="cxa-pillars-gold"
          fill="currentColor"
          fillOpacity={0.05}
          stroke="currentColor"
          strokeOpacity={0.38}
        />
        <rect x={-w / 2 + 3.5} y={-h / 2 + 3.5} width={w * 0.45} height={2.2} rx={1.1} className="cxa-pillars-gold" fill="currentColor" fillOpacity={0.85} />
        <g className="cxa-pillars-ivory" fill="currentColor">
          <rect x={-w / 2 + 3.5} y={-h / 2 + 7.5} width={w - 7} height={1.2} rx={0.6} fillOpacity={0.26} />
          {!small && <rect x={-w / 2 + 3.5} y={-h / 2 + 10.5} width={(w - 7) * 0.75} height={1.2} rx={0.6} fillOpacity={0.18} />}
        </g>
      </>
    );
  }
  const r = small ? 6.5 : 8;
  return (
    <>
      <circle r={r} className="cxa-pillars-night" fill="currentColor" />
      <circle r={r} className="cxa-pillars-lilac" fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.65} />
      <g className="cxa-pillars-lilac" transform={small ? "scale(0.85)" : undefined}>
        <BeadGlyph glyph={mark.glyph} />
      </g>
    </>
  );
}

/** The lit state of an answering record: a gold edge and a halo. */
function RecordLit({ mark }: { mark: RecordMark }) {
  if (mark.kind === "tile") {
    return (
      <g className="cxa-pillars-gold" fill="none" stroke="currentColor">
        <rect x={-12} y={-8} width={24} height={16} rx={2.5} strokeOpacity={0.95} />
        <rect x={-16} y={-12} width={32} height={24} rx={5} strokeOpacity={0.35} />
      </g>
    );
  }
  return (
    <g className="cxa-pillars-gold" stroke="currentColor">
      <circle r={8} fill="currentColor" fillOpacity={0.14} strokeOpacity={0.95} />
      <circle r={12} fill="none" strokeOpacity={0.35} />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

/** The ground: a field of kolam dots, and the rest of the archive faint at the far edges. */
function ReasoningGround() {
  const far: readonly PlacedRecord[] = [
    { kind: "tile", x: -150, y: 40 },
    { kind: "bead", glyph: "wave", x: -96, y: 84 },
    { kind: "tile", x: -164, y: 132 },
    { kind: "bead", glyph: "photo", x: -60, y: 168 },
    { kind: "bead", glyph: "place", x: 400, y: 30 },
    { kind: "tile", x: 452, y: 86 },
    { kind: "bead", glyph: "sketch", x: 410, y: 150 },
    { kind: "tile", x: 506, y: 176 }
  ];
  const farLinks: readonly (readonly [number, number])[] = [
    [0, 1],
    [1, 2],
    [1, 3],
    [4, 5],
    [5, 6],
    [6, 7]
  ];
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
        <defs>
          <pattern id="pillars-pulli" width={14} height={14} patternUnits="userSpaceOnUse">
            <circle cx={7} cy={7} r={0.8} fill="currentColor" />
          </pattern>
        </defs>
        <rect x={-200} y={0} width={760} height={208} className="cxa-pillars-lilac" fill="url(#pillars-pulli)" opacity={0.3} />
        <g className="cxa-pillars-ivory" stroke="currentColor" strokeOpacity={0.1} fill="none">
          {farLinks.map(([from, to]) => {
            const a = far[from] as PlacedRecord;
            const b = far[to] as PlacedRecord;
            return <path key={`${from}-${to}`} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} />;
          })}
        </g>
        <g opacity={0.4}>
          {far.map((mark) => (
            <g key={`${mark.x}-${mark.y}`} transform={`translate(${mark.x} ${mark.y})`}>
              <RecordMarkDrawing mark={mark} />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

export function ReasoningFigure() {
  const questionPath = thread(QUESTION, CORE, 0.14, 0, 32);

  return (
    <>
      <ReasoningGround />
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 360 208"
        className="cxa-pillars-story pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="pillars-core-glow">
            <stop offset="0" stopColor="currentColor" stopOpacity={0.3} />
            <stop offset="1" stopColor="currentColor" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* ── The web: every record faintly tied to its neighbours and to the core ─────── */}
        <g className="cxa-pillars-recede">
          <g className="cxa-pillars-ivory" fill="none" stroke="currentColor" strokeOpacity={0.12}>
            {MESH.map(([from, to]) => {
              const a = record(from);
              const b = record(to);
              return <path key={`${from}-${to}`} d={thread(a, b, 0, EDGE[a.kind], EDGE[b.kind])} />;
            })}
          </g>
          <g className="cxa-pillars-ivory" fill="none" stroke="currentColor" strokeOpacity={0.22} strokeDasharray="0.01 3.4" strokeLinecap="round">
            {RECORDS.map((mark, index) => (
              <path key={index} d={thread(CORE, mark, 0, 34, EDGE[mark.kind])} />
            ))}
          </g>
        </g>

        {/* ── The core ─────────────────────────────────────────────────── */}
        <circle cx={CORE.x} cy={CORE.y} r={46} className="cxa-pillars-gold cxa-pillars-glow" fill="url(#pillars-core-glow)" style={vars({ "--at": 0.12 })} />
        <g className="cxa-pillars-lilac" fill="none" stroke="currentColor">
          <circle cx={CORE.x} cy={CORE.y} r={31} strokeOpacity={0.5} strokeDasharray="2 5" className="cxa-pillars-orbit" />
        </g>
        <circle
          cx={CORE.x}
          cy={CORE.y}
          r={24}
          className="cxa-pillars-gold cxa-pillars-flare"
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.4}
          style={vars({ "--at": 0.12 })}
        />
        <circle cx={CORE.x} cy={CORE.y} r={18} className="cxa-pillars-night" fill="currentColor" />
        <circle cx={CORE.x} cy={CORE.y} r={18} className="cxa-pillars-gold" fill="none" stroke="currentColor" strokeOpacity={0.25} />
        <g className="cxa-pillars-gold" fill="currentColor" opacity={0.7}>
          {KOLAM.dots.map((dot) => (
            <circle key={`${dot.x}-${dot.y}`} cx={n(dot.x * KOLAM_SCALE + KOLAM_DX)} cy={n(dot.y * KOLAM_SCALE + KOLAM_DY)} r={1.4} />
          ))}
        </g>
        <path
          d={KOLAM_PATH}
          pathLength={1}
          className="cxa-pillars-gold cxa-pillars-draw"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.3}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={vars({ "--at": 0.12, "--span": 0.18 })}
        />

        {/* ── The question's way in ────────────────────────────────────── */}
        <g className="cxa-pillars-lilac" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d={questionPath} strokeOpacity={0.5} strokeDasharray="0.01 3.4" strokeWidth={1.4} />
          <path d={questionPath} pathLength={1} strokeWidth={2.6} className="cxa-pillars-spark" style={vars({ "--at": 0.02, "--span": 0.1 })} />
        </g>

        {/* ── The answer: threads out to the records, ties between them, threads home ──── */}
        <g className="cxa-pillars-gold" fill="none" stroke="currentColor" strokeLinecap="round">
          {ANSWERS.map((answer) => {
            const mark = record(answer.record);
            const out = thread(CORE, mark, answer.bow, 20, EDGE[mark.kind]);
            const home = thread(CORE, { x: CARD.x + 7, y: answer.row }, -answer.bow * 0.8, 20, 0);
            return (
              <g key={answer.record}>
                <path d={out} strokeWidth={5} strokeOpacity={0.14} className="cxa-pillars-hover" />
                <path d={out} pathLength={1} strokeWidth={1.3} strokeOpacity={0.9} className="cxa-pillars-draw" style={vars({ "--at": answer.at, "--span": 0.08 })} />
                <path d={out} pathLength={1} strokeWidth={2.2} className="cxa-pillars-comet" />
                <path d={home} strokeWidth={5} strokeOpacity={0.14} className="cxa-pillars-hover" />
                <path d={home} pathLength={1} strokeWidth={1.1} strokeOpacity={0.75} className="cxa-pillars-draw" style={vars({ "--at": answer.at + 0.28, "--span": 0.07 })} />
                <path d={home} pathLength={1} strokeWidth={2} className="cxa-pillars-comet cxa-pillars-comet-late" />
              </g>
            );
          })}
          {TIES.map((tie) => {
            const a = record(tie.from);
            const b = record(tie.to);
            return (
              <path
                key={`${tie.from}-${tie.to}`}
                d={thread(a, b, tie.bow, EDGE[a.kind] + 2, EDGE[b.kind] + 2)}
                pathLength={1}
                strokeWidth={1}
                strokeOpacity={0.6}
                strokeDasharray="1 1.02"
                className="cxa-pillars-draw"
                style={vars({ "--at": 0.42, "--span": 0.08 })}
              />
            );
          })}
        </g>

        {/* ── The records ──────────────────────────────────────────────── */}
        {RECORDS.map((mark, index) => {
          const answer = ANSWERS.find((entry) => entry.record === index);
          return (
            <g key={index} transform={`translate(${mark.x} ${mark.y})`}>
              <g className={answer ? undefined : "cxa-pillars-recede"}>
                <RecordMarkDrawing mark={mark} />
              </g>
              {answer && (
                <g className="cxa-pillars-on" style={vars({ "--at": answer.at + 0.07 })}>
                  <RecordLit mark={mark} />
                </g>
              )}
            </g>
          );
        })}

        {/* ── The answer card ──────────────────────────────────────────── */}
        <rect {...CARD} rx={8} className="cxa-pillars-night" fill="currentColor" />
        <rect {...CARD} rx={8} className="cxa-pillars-gold" fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
        <rect {...CARD} rx={8} className="cxa-pillars-gold cxa-pillars-on" fill="none" stroke="currentColor" strokeOpacity={0.75} style={vars({ "--at": 0.7 })} />

        <rect x={258} y={41} width={82} height={17} rx={8.5} className="cxa-pillars-lilac" fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.6} />
        <g className="cxa-pillars-lilac" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round">
          <circle cx={268.5} cy={49} r={3.3} />
          <path d="M 271 51.5 L 273.6 54.1" />
        </g>
        <g className="cxa-pillars-ivory" fill="currentColor">
          <rect x={278} y={46.4} width={48} height={2.4} rx={1.2} fillOpacity={0.55} />
          <rect x={278} y={51.2} width={30} height={2} rx={1} fillOpacity={0.3} />
        </g>
        <path d="M 258 67 L 340 67" className="cxa-pillars-ivory" stroke="currentColor" strokeOpacity={0.12} />

        {ANSWERS.map((answer) => (
          <g key={answer.row}>
            <g className="cxa-pillars-ivory" fill="currentColor">
              <rect x={284} y={answer.row - 3.6} width={50} height={3.2} rx={1.6} fillOpacity={0.14} />
              <rect x={284} y={answer.row + 2.6} width={40} height={1.8} rx={0.9} fillOpacity={0.12} />
            </g>
            <rect
              x={258}
              y={answer.row - 7}
              width={20}
              height={14}
              rx={3}
              className="cxa-pillars-ivory"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.2}
              strokeDasharray="2 2"
            />
            <g className="cxa-pillars-slide" style={vars({ "--at": answer.at + 0.33 })}>
              <g transform={`translate(268 ${answer.row})`}>
                <RecordMarkDrawing mark={record(answer.record)} small />
              </g>
              <rect x={284} y={answer.row - 3.6} width={answer.fill} height={3.2} rx={1.6} className="cxa-pillars-gold" fill="currentColor" fillOpacity={0.9} />
            </g>
          </g>
        ))}

        <g className="cxa-pillars-ivory" fill="currentColor">
          <rect x={258} y={163} width={36} height={1.8} rx={0.9} fillOpacity={0.14} />
        </g>
        <g className="cxa-pillars-gold cxa-pillars-on" style={vars({ "--at": 0.7 })}>
          <rect x={258} y={155} width={52} height={3.6} rx={1.8} fill="currentColor" />
          {/* The composed answer: a four-point star, the spark the question went in as. */}
          <path d="M 334 151 Q 335 156 340 157 Q 335 158 334 163 Q 333 158 328 157 Q 333 156 334 151 Z" fill="currentColor" />
        </g>
      </svg>
    </>
  );
}
