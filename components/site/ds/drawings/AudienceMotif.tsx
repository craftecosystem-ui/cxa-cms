/**
 * AudienceMotif — the six people the Centre is for, drawn as medallions in the research emblems' language.
 *
 * The frame is AreaMotif's, element for element (card disc, stitched rules, the slowly turning gold weft
 * ring), and it reuses that file's classes so the two families can never drift apart; the drawings inside
 * are this file's own, styled by audience-motif.css with the same palette tokens, so both themes work.
 *
 * DRAWN FOR 72–96 PX, NOT FOR A STAGE. AreaMotif is painted around 200 px; these sit beside a card's
 * heading, where one unit of the viewBox is under half a pixel. So outlines are 2.2 units and up, detail
 * is carried by filled shapes rather than hairlines, and each picture has one silhouette that reads at a
 * glance: a printing block over cloth, people under a tree, a microscope, a compass, a cap over a book,
 * a pillared hall with a jaali.
 *
 * THE RING IS THE ONLY MOTION. Six medallions that each move would not let a grid of cards read calm, so
 * nothing inside the frame animates; the ring turns under area-motif.css's two reduced-motion gates.
 *
 * `audienceMotifKind` maps the icon name a FEATURE_GRID item stores to a drawing. Only the six names the
 * home page's "Who it is for" cards use are mapped; every other name returns null and keeps its lucide
 * glyph (components/sections/FeatureGridSection.tsx).
 */

import "@/components/site/ds/drawings/drawings.css";
import "@/components/site/ds/drawings/area-motif.css";
import "@/components/site/ds/drawings/audience-motif.css";

import type { CSSProperties, JSX } from "react";

export type AudienceMotifKind = "artisan" | "community" | "research" | "design" | "student" | "institution";

const MOTIF_BY_ICON: ReadonlyMap<string, AudienceMotifKind> = new Map([
  ["Hammer", "artisan"],
  ["Handshake", "community"],
  ["Microscope", "research"],
  ["PenTool", "design"],
  ["GraduationCap", "student"],
  ["Landmark", "institution"]
]);

/** The emblem for a stored icon name, or null when the name keeps its lucide glyph. */
export function audienceMotifKind(icon: string): AudienceMotifKind | null {
  return MOTIF_BY_ICON.get(icon) ?? null;
}

const DEG = Math.PI / 180;

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function at(cx: number, cy: number, radius: number, degrees: number): [number, number] {
  return [round(cx + Math.cos(degrees * DEG) * radius), round(cy + Math.sin(degrees * DEG) * radius)];
}

/** A four-point sparkle, as AreaMotif draws its stars. */
function star(x: number, y: number, r: number): string {
  const w = r * 0.28;
  return `M${x} ${round(y - r)}Q${round(x + w)} ${round(y - w)} ${round(x + r)} ${y}Q${round(x + w)} ${round(y + w)} ${x} ${round(y + r)}Q${round(x - w)} ${round(y + w)} ${round(x - r)} ${y}Q${round(x - w)} ${round(y - w)} ${x} ${round(y - r)}Z`;
}

/** Almond petals radiating from a centre: a block-print buti, a rosette, a laurel leaf. */
function petals(cx: number, cy: number, count: number, length: number, width: number, start: number): string {
  let d = "";
  for (let index = 0; index < count; index += 1) {
    const angle = start + (index * 360) / count;
    const [tx, ty] = at(cx, cy, length, angle);
    const [mx, my] = at(cx, cy, length * 0.5, angle);
    const [ax, ay] = at(mx, my, width, angle + 90);
    const [bx, by] = at(mx, my, width, angle - 90);
    d += `M${cx} ${cy}Q${ax} ${ay} ${tx} ${ty}Q${bx} ${by} ${cx} ${cy}Z`;
  }
  return d;
}

/** A single almond leaf from (x, y) pointing at `angle`. */
function leaf(x: number, y: number, length: number, width: number, angle: number): string {
  return petals(x, y, 1, length, width, angle);
}

/** An arc of a circle from one angle to another, clockwise on screen. */
function arc(cx: number, cy: number, radius: number, from: number, to: number): string {
  const [ax, ay] = at(cx, cy, radius, from);
  const [bx, by] = at(cx, cy, radius, to);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${ax} ${ay}A${radius} ${radius} 0 ${large} 1 ${bx} ${by}`;
}

/** A rounded band, for the woven threads seen through the lens. */
function band(x0: number, y0: number, x1: number, y1: number): string {
  const r = round(Math.min(2.4, (x1 - x0) / 2, (y1 - y0) / 2));
  return `M${round(x0 + r)} ${y0}H${round(x1 - r)}A${r} ${r} 0 0 1 ${x1} ${round(y0 + r)}V${round(y1 - r)}A${r} ${r} 0 0 1 ${round(x1 - r)} ${y1}H${round(x0 + r)}A${r} ${r} 0 0 1 ${x0} ${round(y1 - r)}V${round(y0 + r)}A${r} ${r} 0 0 1 ${round(x0 + r)} ${y0}Z`;
}

function dots(points: readonly (readonly [number, number])[], r: number, className: string) {
  return points.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className={className} />);
}

// ── Artisans: a carved printing block lifted from a freshly printed cloth ─────────────────────────────

const ARTISAN = (() => {
  const butis = [-40, -20, 0, 20, 40];
  const fringe: string[] = [];
  for (let x = -50; x <= 50; x += 6.25) fringe.push(`M${round(x)} 47V53`);
  return {
    cloth: "M-54 12H54V47H-54Z",
    border: "M-48 19H48M-48 40H48",
    fringe: fringe.join(""),
    butis: butis.map((x) => petals(x, 29.5, 4, 7.4, 3.6, 45)).join(""),
    butiCentres: butis.map((x) => [x, 29.5] as const),
    diamonds: [-30, -10, 10, 30].map((x) => `M${x} 26.5L${x + 3} 29.5L${x} 32.5L${x - 3} 29.5Z`).join(""),
    block: "M-30 -24H30Q34 -24 34 -20V-1H-34V-20Q-34 -24-30 -24Z",
    face: "M-34 -1H34V5H-34Z",
    panel: "M-27 -19H27V-6H-27Z",
    rosette: petals(0, -12.5, 6, 5.6, 2.6, -90),
    neck: "M-5.5 -36H5.5V-24H-5.5Z",
    knob: "M-15 -42C-15 -55 15 -55 15 -42C15 -34-15 -34-15 -42Z",
    collar: "M-8 -36H8",
    press: "M-44 0L-39 4M-46 7H-40M44 0L39 4M46 7H40",
    spatter: [
      [-46, -10, 2.2],
      [48, -14, 1.8],
      [-40, -22, 1.4]
    ] as const,
    stars: [
      [-50, -36, 5],
      [50, -34, 4]
    ] as const
  };
})();

function Artisan() {
  return (
    <g>
      <path d={ARTISAN.cloth} className="am-cloth" />
      <path d={ARTISAN.fringe} className="am-ink is-fine" />
      <path d={ARTISAN.border} className="am-gold" />
      <path d={ARTISAN.butis} className="am-solid" />
      {dots(ARTISAN.butiCentres, 2, "am-goldfill")}
      <path d={ARTISAN.diamonds} className="am-goldfill" />
      <path d={ARTISAN.press} className="am-gold" />
      {ARTISAN.spatter.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="am-solid" />
      ))}
      {ARTISAN.stars.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d={star(x, y, r)} className="am-goldfill" />
      ))}
      <path d={ARTISAN.neck} className="am-wood" />
      <path d={ARTISAN.knob} className="am-brass" />
      <path d={ARTISAN.collar} className="am-band" />
      <path d={ARTISAN.block} className="am-wood" />
      <path d={ARTISAN.panel} className="am-band" />
      <path d={ARTISAN.rosette} className="am-solid" />
      <circle cx={0} cy={-12.5} r={2.2} className="am-goldfill" />
      <circle cx={-19} cy={-12.5} r={2.4} className="am-solid" />
      <circle cx={19} cy={-12.5} r={2.4} className="am-solid" />
      <path d={ARTISAN.face} className="am-solid" />
    </g>
  );
}

// ── Communities: people gathered in a circle under a banyan ──────────────────────────────────────────

const COMMUNITY = (() => {
  const canopy: [number, number, number][] = [
    [0, -38, 18],
    [-24, -33, 17],
    [24, -33, 17],
    [-44, -20, 14],
    [44, -20, 14],
    [-27, -13, 15],
    [27, -13, 15],
    [0, -18, 19]
  ];
  const fan = (x: number, y: number, direction: number) =>
    leaf(x, y, 10.5, 3.7, direction - 42) + leaf(x, y, 12, 3.9, direction) + leaf(x, y, 10.5, 3.7, direction + 42);
  const tips: [number, number, number][] = [
    [0, -41, -90],
    [-36, -25, -165],
    [36, -25, -15],
    [-20, -39, -122],
    [20, -39, -58]
  ];
  const person = "M-8.5 0C-8.5 -9.5-5 -13.5 0 -13.5C5 -13.5 8.5 -9.5 8.5 0Z";
  return {
    canopy,
    branches:
      "M0 5V-41M0 -4C-8 -10-22 -15-36 -25M0 -4C8 -10 22 -15 36 -25M0 -18C-6 -24-14 -30-20 -39M0 -18C6 -24 14 -30 20 -39",
    leaves: tips.map(([x, y, direction]) => fan(x, y, direction)).join(""),
    fruit: [
      [-12, -30],
      [12, -30],
      [-24, -10],
      [24, -10],
      [-44, -16],
      [44, -16],
      [0, -26]
    ] as const,
    trunk: "M-11 40C-8 30-9 18-5 4L5 4C9 18 8 30 11 40Z",
    boughs: "M-4 8C-12 0-22 -4-34 -5M4 8C12 0 22 -2 34 -5M0 5V-10",
    roots: "M-34 -2V16M34 -2V14M-22 0V22M22 0V21",
    ground: "M-60 44A60 12.5 0 0 0 60 44A60 12.5 0 0 0-60 44Z",
    platform: "M-22 40A22 6 0 0 0 22 40A22 6 0 0 0-22 40Z",
    pulli: [
      [-50, 45],
      [50, 45],
      [-27, 51],
      [27, 51]
    ] as const,
    person,
    back: [
      [-31, 37],
      [31, 37]
    ] as const,
    front: [
      [-42, 55, "am-solid"],
      [-14, 59, "am-goldfill is-deep"],
      [14, 59, "am-solid"],
      [42, 55, "am-goldfill is-deep"]
    ] as const
  };
})();

function Figure({ x, y, scale, body }: { x: number; y: number; scale: number; body: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={COMMUNITY.person} className={body} />
      <circle cy={-19.5} r={5.8} className="am-brass" />
    </g>
  );
}

function Community() {
  return (
    <g>
      <path d={COMMUNITY.ground} className="am-tint" />
      {dots(COMMUNITY.pulli, 1.9, "am-goldfill")}
      <path d={COMMUNITY.roots} className="am-gold is-fine" />
      <path d={COMMUNITY.trunk} className="am-wood" />
      <path d={COMMUNITY.boughs} className="am-bough" />
      <path d={COMMUNITY.platform} className="am-wood" />
      <g className="am-canopy-edge">
        {COMMUNITY.canopy.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <g className="am-canopy">
        {COMMUNITY.canopy.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <path d={COMMUNITY.branches} className="am-bough is-fine" />
      <path d={COMMUNITY.leaves} className="am-goldfill" />
      {dots(COMMUNITY.fruit, 2.2, "am-solid")}
      {COMMUNITY.back.map(([x, y]) => (
        <Figure key={x} x={x} y={y} scale={0.8} body="am-lavfill" />
      ))}
      {COMMUNITY.front.map(([x, y, body]) => (
        <Figure key={x} x={x} y={y} scale={1} body={body} />
      ))}
    </g>
  );
}

// ── Researchers: a microscope over a woven sample, the weave seen through the lens, and the notebook ──

const RESEARCH = (() => {
  const lens = { cx: 45, cy: -34, r: 19 };
  const pitch = 8;
  const half = 2.9;
  const inside = lens.r - 3.4;
  const reach = (offset: number) => {
    const span = inside * inside - (Math.abs(offset) + half) * (Math.abs(offset) + half);
    return span > 0 ? round(Math.sqrt(span) - 0.4) : 0;
  };
  const warp: string[] = [];
  const weft: string[] = [];
  const over: string[] = [];
  for (let k = -1; k <= 1; k += 1) {
    const offset = k * pitch;
    const length = reach(offset);
    warp.push(band(round(lens.cx + offset - half), round(lens.cy - length), round(lens.cx + offset + half), round(lens.cy + length)));
    weft.push(band(round(lens.cx - length), round(lens.cy + offset - half), round(lens.cx + length), round(lens.cy + offset + half)));
  }
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      if ((row + col + 2) % 2 !== 0) continue;
      const x = lens.cx + col * pitch;
      const y = lens.cy + row * pitch;
      over.push(band(round(x - half - 1.6), round(y - half), round(x + half + 1.6), round(y + half)));
    }
  }
  return {
    lens,
    weave: { warp: warp.join(""), weft: weft.join(""), over: over.join("") },
    trail: [
      [2, -58],
      [11, -57],
      [20, -53]
    ] as const,
    base: "M-30 54H30Q35 54 33.5 49.5L29.5 42H-29.5L-33.5 49.5Q-35 54-30 54Z",
    baseLine: "M-26 47H26",
    foot: "M5 35H25V43H5Z",
    arm: "M15 40C37 22 35-14 2-28",
    armShine: "M20 33C33 19 31-10 7-22",
    stage: "M-26 12H20V18.5H-26Z",
    slide: "M-17 7.5H5V12H-17Z",
    lamp: "M-10 18.5H2V23H-10Z",
    knob: [28, 6] as const,
    tube: {
      objective: "M-4 0H4L6.5 -9H-6.5Z",
      turret: "M-11 -9H11V-15H-11Z",
      body: "M-8 -15V-50H8V-15Z",
      bands: "M-8 -26H8M-8 -40H8",
      eyepiece: "M-5.5 -50V-59H5.5V-50Z",
      cap: "M-8.5 -59H8.5V-63.5H-8.5Z"
    },
    notebook: {
      cover: "M-23 -15H21V20H-23Z",
      paper: "M-21 -17H23V18H-21Z",
      lines: "M-14 -6H10M-14 1H15M-14 8H4",
      rings: [-13, -5, 3, 11, 19].map((x) => [x, -17] as const)
    },
    stars: [
      [-52, -26, 5],
      [-38, -48, 3.4],
      [60, 16, 3.6]
    ] as const
  };
})();

function Research() {
  const { lens, weave, tube, notebook } = RESEARCH;
  return (
    <g>
      {RESEARCH.stars.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d={star(x, y, r)} className="am-goldfill" />
      ))}
      {dots(RESEARCH.trail, 2.3, "am-goldfill")}
      <circle cx={lens.cx} cy={lens.cy} r={lens.r} className="am-lens" />
      <path d={weave.weft} className="am-weft" />
      <path d={weave.warp} className="am-warp" />
      <path d={weave.over} className="am-weft" />
      <circle cx={lens.cx} cy={lens.cy} r={lens.r} className="am-ink is-rim" />
      <path d={arc(lens.cx, lens.cy, lens.r - 5.5, 200, 250)} className="am-glint" />
      <g transform="translate(2 4)">
        <path d={RESEARCH.arm} className="am-arm" />
        <path d={RESEARCH.armShine} className="am-arm-shine" />
        <path d={RESEARCH.foot} className="am-solid" />
        <path d={RESEARCH.base} className="am-solid" />
        <path d={RESEARCH.baseLine} className="am-gold" />
        <path d={RESEARCH.lamp} className="am-solid" />
        <circle cx={-4} cy={28} r={4.2} className="am-brass" />
        <path d={RESEARCH.stage} className="am-steel" />
        <path d={RESEARCH.slide} className="am-goldfill" />
        <circle cx={RESEARCH.knob[0]} cy={RESEARCH.knob[1]} r={6.8} className="am-brass" />
        <circle cx={RESEARCH.knob[0]} cy={RESEARCH.knob[1]} r={2.6} className="am-solid" />
        <g transform="translate(-6 3) rotate(-22)">
          <path d={tube.body} className="am-steel" />
          <path d={tube.bands} className="am-gold is-bold" />
          <path d={tube.turret} className="am-brass" />
          <path d={tube.objective} className="am-solid" />
          <path d={tube.eyepiece} className="am-solid" />
          <path d={tube.cap} className="am-brass" />
        </g>
      </g>
      <g transform="translate(-45 28) rotate(-9) scale(0.86)">
        <path d={notebook.cover} className="am-solid" />
        <path d={notebook.paper} className="am-paper" />
        <path d={notebook.lines} className="am-ink is-fine" />
        <circle cx={14} cy={8} r={4.4} className="am-gold is-fine" />
        <circle cx={14} cy={8} r={1.6} className="am-goldfill" />
        {notebook.rings.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={2.5} className="am-ring" />
        ))}
      </g>
    </g>
  );
}

// ── Designers: a compass swinging round a paisley being drawn, and the pen that inks it ───────────────

const DESIGN = (() => {
  const grid: string[] = [];
  const r = 76;
  for (let offset = -72; offset <= 72; offset += 12) {
    const span = round(Math.sqrt(r * r - offset * offset));
    grid.push(`M${offset} ${-span}V${span}M${-span} ${offset}H${span}`);
  }
  const centre: [number, number] = [-6, 6];
  const pencil: [number, number] = [44, 12];
  const radius = round(Math.hypot(pencil[0] - centre[0], pencil[1] - centre[1]));
  const from = Math.atan2(pencil[1] - centre[1], pencil[0] - centre[0]) / DEG - 118;
  return {
    grid: grid.join(""),
    centre,
    pencil,
    radius,
    drawn: arc(centre[0], centre[1], radius, from, from + 118),
    hinge: [16, -56] as const,
    paisley:
      "M-8 32C-25 32-31 17-29 5C-27 -10-15 -19-3 -23C5 -26 12 -28 14 -21C15 -16 10 -15 6 -15C14 -8 17 6 11 18C7 26 0 32-8 32Z",
    flower: petals(-9, 12, 6, 7.4, 2.9, -90),
    pulli: [
      [-36, 8],
      [-31, -12],
      [-17, -26],
      [20, -24],
      [21, 10],
      [10, 30],
      [-22, 36]
    ] as const,
    anchors: [
      [-29, 5],
      [11, 18]
    ] as const,
    handles: "M-29 -5V15M5 24L17 12",
    nib: {
      body: "M0 20L-9 1C-9 -7-6.5 -13-6.5 -18H6.5C6.5 -13 9 -7 9 1Z",
      slit: "M0 19V3",
      grip: "M-7.5 -18H7.5V-27H-7.5Z"
    }
  };
})();

function Design() {
  const { centre, pencil, hinge, nib } = DESIGN;
  return (
    <g>
      <path d={DESIGN.grid} className="am-grid" />
      <g transform={`translate(${-centre[0]} ${-centre[1]})`}>
      <circle cx={centre[0]} cy={centre[1]} r={DESIGN.radius} className="am-dash" />
      <path d={DESIGN.drawn} className="am-gold is-bold" />
      {dots(DESIGN.pulli, 2, "am-goldfill")}
      <path d={DESIGN.paisley} className="am-motif" />
      <path d={DESIGN.paisley} transform="translate(-4.5 7) scale(0.62)" className="am-gold" />
      <path d={DESIGN.flower} className="am-solid" />
      <circle cx={-9} cy={12} r={2.4} className="am-goldfill" />
      <path d={DESIGN.handles} className="am-ink is-hair" />
      {[
        [-29, -5],
        [-29, 15],
        [5, 24],
        [17, 12]
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} className="am-solid" />
      ))}
      {DESIGN.anchors.map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x - 3} ${y - 3}h6v6h-6Z`} className="am-node" />
      ))}
      <g transform="translate(-40 44) rotate(-135)">
        <path d={nib.grip} className="am-solid" />
        <path d={nib.body} className="am-brass" />
        <path d={nib.slit} className="am-slit" />
        <circle cy={1} r={2.3} className="am-solid" />
      </g>
      <path d={`M${hinge[0]} ${hinge[1]}L${centre[0]} ${centre[1] - 3}`} className="am-leg" />
      <path d={`M${hinge[0]} ${hinge[1]}L${pencil[0] - 2} ${pencil[1] - 9}`} className="am-leg" />
      <path d={`M${centre[0] - 1.6} ${centre[1] - 4}L${centre[0]} ${centre[1] + 1}L${centre[0] + 1.6} ${centre[1] - 4}Z`} className="am-solid" />
      <path d={`M${pencil[0] - 4.6} ${pencil[1] - 9}L${pencil[0]} ${pencil[1]}L${pencil[0] + 1.2} ${pencil[1] - 10.4}Z`} className="am-goldfill" />
      <path d={`M${hinge[0] - 3} ${hinge[1] - 6}V${hinge[1] - 12}H${hinge[0] + 3}V${hinge[1] - 6}Z`} className="am-solid" />
      <circle cx={hinge[0]} cy={hinge[1]} r={6.5} className="am-brass" />
      <circle cx={hinge[0]} cy={hinge[1]} r={2.2} className="am-solid" />
      </g>
    </g>
  );
}

// ── Students: a mortarboard over an open book, inside a laurel ────────────────────────────────────────

const STUDENT = (() => {
  const stemRadius = 67;
  const sprig = (from: number, to: number, side: 1 | -1) => {
    const leaves: string[] = [];
    const steps = 7;
    for (let index = 0; index < steps; index += 1) {
      const angle = from + ((to - from) * (index + 0.5)) / steps;
      const [x, y] = at(0, 0, stemRadius, angle);
      const tangent = angle + 90 * side;
      leaves.push(leaf(x, y, 11, 3.8, tangent + 34));
      leaves.push(leaf(x, y, 11, 3.8, tangent - 34));
    }
    return { stem: arc(0, 0, stemRadius, Math.min(from, to), Math.max(from, to)), leaves: leaves.join("") };
  };
  const left = sprig(108, 196, 1);
  const right = sprig(72, -16, -1);
  return {
    stems: left.stem + right.stem,
    leaves: left.leaves + right.leaves,
    berries: [at(0, 0, stemRadius, 112), at(0, 0, stemRadius, 68)],
    cover: "M-44 5V41C-28 37-12 38 0 45C12 38 28 37 44 41V5Z",
    left: "M0 7C-12 -1-29 -2-41 2V37C-29 33-12 34 0 41Z",
    right: "M0 7C12 -1 29 -2 41 2V37C29 33 12 34 0 41Z",
    edges: "M-41 40C-29 36-12 37 0 44M41 40C29 36 12 37 0 44",
    lines: "M-33 11C-25 9-15 9-8 12M-33 18C-25 16-15 16-8 19M-33 25C-25 23-17 23-12 25",
    rosette: petals(21, 19, 8, 8, 2.6, -90),
    ribbon: "M3.5 8V52L7.5 47.5L11.5 52V6",
    skull: "M-25 -40V-21C-25 -13 25 -13 25 -21V-40Z",
    board: "M0 -62L46 -46L0 -30L-46 -46Z",
    sheen: "M0 -56.5L31 -46L0 -35.5L-31 -46Z",
    cord: "M0 -46L37 -41V-26",
    tassel: "M33 -27H41L43.5 -14H30.5Z",
    stars: [
      [-34, -14, 4.2],
      [36, -8, 3.6],
      [-6, -6, 2.8]
    ] as const
  };
})();

function Student() {
  return (
    <g>
      <path d={STUDENT.stems} className="am-gold" />
      <path d={STUDENT.leaves} className="am-goldfill" />
      {STUDENT.berries.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} className="am-solid" />
      ))}
      {STUDENT.stars.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d={star(x, y, r)} className="am-goldfill" />
      ))}
      <path d={STUDENT.cover} className="am-solid" />
      <path d={STUDENT.edges} className="am-gold" />
      <path d={STUDENT.left} className="am-paper" />
      <path d={STUDENT.right} className="am-paper" />
      <path d={STUDENT.lines} className="am-ink is-fine" />
      <path d={STUDENT.rosette} className="am-goldfill" />
      <circle cx={21} cy={19} r={2.4} className="am-solid" />
      <path d={STUDENT.ribbon} className="am-goldfill" />
      <path d="M0 7V41" className="am-ink is-fine" />
      <path d={STUDENT.skull} className="am-deep" />
      <path d={STUDENT.board} className="am-solid" />
      <path d={STUDENT.sheen} className="am-sheen" />
      <path d={STUDENT.cord} className="am-gold is-bold" />
      <path d={STUDENT.tassel} className="am-goldfill" />
      <circle cx={0} cy={-46} r={3.6} className="am-brass" />
    </g>
  );
}

// ── Institutions: a pillared hall with a jaali in its arch, under a dome ──────────────────────────────

const INSTITUTION = (() => {
  const archTop = (x: number) => -24 + 22 * Math.pow(Math.abs(x) / 15, 1.35);
  let jaali = "";
  for (let row = 0; row < 8; row += 1) {
    const y = -15 + row * 5.4;
    const shift = row % 2 === 0 ? 0 : 2.7;
    for (let x = -10.8 + shift; x <= 10.8; x += 5.4) {
      if (Math.abs(x) > 11 || y < archTop(x) + 4 || y > 23) continue;
      jaali += `M${round(x)} ${round(y - 2.2)}L${round(x + 2.2)} ${round(y)}L${round(x)} ${round(y + 2.2)}L${round(x - 2.2)} ${round(y)}Z`;
    }
  }
  const column = (x: number) => `M${x - 4.5} -12H${x + 4.5}V26H${x - 4.5}Z`;
  const capital = (x: number) => `M${x - 6.5} -16H${x + 6.5}V-12H${x - 6.5}Z`;
  const plinth = (x: number) => `M${x - 6} 22H${x + 6}V26H${x - 6}Z`;
  const xs = [-40, -26, 26, 40];
  const chhatri = (x: number) =>
    `M${x - 8} -26C${x - 8} -34 ${x - 4} -38 ${x} -40C${x + 4} -38 ${x + 8} -34 ${x + 8} -26Z`;
  return {
    wall: "M-48 -14H48V26H-48Z",
    columns: xs.map(column).join(""),
    capitals: xs.map(capital).join(""),
    plinths: xs.map(plinth).join(""),
    arch: "M-15 26V-2C-15 -14-7 -20 0 -24C7 -20 15 -14 15 -2V26Z",
    jaali,
    frieze: "M-50 -22H50V-14H-50Z",
    friezeDots: Array.from({ length: 12 }, (_, index) => [round(-44 + index * 8), -18] as const),
    cornice: "M-55 -26H55V-22H-55Z",
    steps: ["M-48 26H48V33H-48Z", "M-53 33H53V40H-53Z", "M-58 40H58V47H-58Z"],
    drum: "M-20 -26V-32H20V-26Z",
    dome: "M-22 -32C-22 -50-8 -56 0 -60C8 -56 22 -50 22 -32Z",
    ribs: "M0 -60V-32M-11 -55C-14 -47-14 -39-13 -32M11 -55C14 -47 14 -39 13 -32",
    finial: "M0 -60V-69M-42 -40V-46M42 -40V-46",
    chhatris: chhatri(-42) + chhatri(42),
    stars: [
      [-56, -46, 4.4],
      [56, -46, 4.4]
    ] as const
  };
})();

function Institution() {
  return (
    <g>
      {INSTITUTION.stars.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d={star(x, y, r)} className="am-goldfill" />
      ))}
      <path d={INSTITUTION.wall} className="am-wall" />
      {INSTITUTION.steps.map((d) => (
        <path key={d} d={d} className="am-wood" />
      ))}
      <path d={INSTITUTION.arch} className="am-deep" />
      <path d={INSTITUTION.jaali} className="am-jaali" />
      <path d={INSTITUTION.arch} className="am-gold is-bold" />
      <path d={INSTITUTION.columns} className="am-steel" />
      <path d={INSTITUTION.capitals} className="am-goldfill" />
      <path d={INSTITUTION.plinths} className="am-goldfill" />
      <path d={INSTITUTION.finial} className="am-band is-bold" />
      <circle cx={0} cy={-64} r={2.4} className="am-goldfill" />
      <circle cx={0} cy={-70} r={1.8} className="am-goldfill" />
      <path d={INSTITUTION.chhatris} className="am-brass" />
      <path d={INSTITUTION.drum} className="am-wood" />
      <path d={INSTITUTION.dome} className="am-brass" />
      <path d={INSTITUTION.ribs} className="am-band" />
      <path d={INSTITUTION.cornice} className="am-brass" />
      <path d={INSTITUTION.frieze} className="am-solid" />
      {dots(INSTITUTION.friezeDots, 1.5, "am-goldfill")}
    </g>
  );
}

const DRAWINGS: Record<AudienceMotifKind, () => JSX.Element> = {
  artisan: Artisan,
  community: Community,
  research: Research,
  design: Design,
  student: Student,
  institution: Institution
};

/** AreaMotif's frame, copied element for element and styled by its classes. */
function Frame() {
  return (
    <>
      <circle r={98} className="rm-disc" />
      <circle r={96.5} className="rm-rule" />
      <g className="rm-turn">
        <circle r={89} pathLength={120} className="rm-weft" />
      </g>
      <circle r={82} className="rm-rule" />
    </>
  );
}

export function AudienceMotif({
  kind,
  className,
  style
}: {
  kind: AudienceMotifKind;
  className?: string;
  style?: CSSProperties;
}) {
  const Drawing = DRAWINGS[kind];
  return (
    <svg
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      focusable="false"
      className={className ? `rm am ${className}` : "rm am"}
      style={style}
    >
      <Frame />
      <Drawing />
    </svg>
  );
}

export const AUDIENCE_MOTIF_KINDS: readonly AudienceMotifKind[] = [
  "artisan",
  "community",
  "research",
  "design",
  "student",
  "institution"
];

