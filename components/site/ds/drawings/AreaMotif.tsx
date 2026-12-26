import "@/components/site/ds/drawings/drawings.css";
import "@/components/site/ds/drawings/area-motif.css";

import type { CSSProperties, ReactNode } from "react";

export type AreaMotifKind = "book" | "lab" | "workshop";

const TAU = Math.PI * 2;

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function polar(radius: number, angle: number): [number, number] {
  return [round(Math.cos(angle) * radius), round(Math.sin(angle) * radius)];
}

function script(y: number, from: number, to: number): string {
  let d = `M${from} ${y}`;
  const count = Math.max(1, Math.floor((to - from) / 6));
  for (let index = 0; index < count; index += 1) d += "q1.5 -3.2 3 0t3 0";
  return d;
}

function kolamLine(cx: number, cy: number, outer: number, inner: number): string {
  const loops = 8;
  const steps = 720;
  let d = "";
  for (let step = 0; step <= steps; step += 1) {
    const t = (step / steps) * TAU - Math.PI / 2;
    const x = cx + outer * Math.cos(t) + inner * Math.cos(-(loops - 1) * t);
    const y = cy + outer * Math.sin(t) + inner * Math.sin(-(loops - 1) * t);
    d += `${step === 0 ? "M" : "L"}${round(x)} ${round(y)}`;
  }
  return `${d}Z`;
}

function kolamInner(cx: number, cy: number, base: number, swing: number): string {
  const steps = 360;
  let d = "";
  for (let step = 0; step <= steps; step += 1) {
    const t = (step / steps) * TAU;
    const r = base + swing * Math.cos(8 * t);
    d += `${step === 0 ? "M" : "L"}${round(cx + Math.cos(t) * r)} ${round(cy + Math.sin(t) * r)}`;
  }
  return `${d}Z`;
}

function charkhaParts(cx: number, cy: number, scale: number) {
  const at = (radius: number, angle: number): [number, number] => {
    const [x, y] = polar(radius * scale, angle);
    return [round(cx + x), round(cy + y)];
  };
  const spokes: string[] = [];
  for (let index = 0; index < 8; index += 1) {
    const angle = (index * TAU) / 8;
    const [ax, ay] = at(11, angle - 0.18);
    const [bx, by] = at(58, angle - 0.04);
    const [qx, qy] = at(11, angle + 0.18);
    const [dx, dy] = at(58, angle + 0.04);
    spokes.push(`M${ax} ${ay}L${bx} ${by}M${qx} ${qy}L${dx} ${dy}`);
  }
  let lacing = "";
  for (let index = 0; index <= 32; index += 1) {
    const [x, y] = at(index % 2 === 0 ? 58 : 66, (index * TAU) / 32);
    lacing += `${index === 0 ? "M" : "L"}${x} ${y}`;
  }
  return { spokes: spokes.join(""), lacing };
}

const PETAL = "M0-3C3.4-5.6 3.4-10 0-12.8C-3.4-10-3.4-5.6 0-3Z";

const BOOK = {
  cover: "M-66 -36V46C-45 40-18 42 0 51C18 42 45 40 66 46V-36",
  edge: "M-62 42C-42 36-16 38 0 46.5C16 38 42 36 62 42",
  left: "M0 -33C-15 -42-42 -44-62 -38V38C-42 32-15 34 0 42Z",
  right: "M0 -33C15 -42 42 -44 62 -38V38C42 32 15 34 0 42Z",
  spine: "M0 -33V42",
  ribbon: "M4 -32V60L8.5 55L13 60V-32Z"
};

const PAGE_CENTRE: [number, number] = [-31, 0];

const RIGHT_PAGE = {
  heading: "M12 -27H38",
  lines: [script(-17, 12, 50), script(-9, 12, 52), script(-1, 12, 52), script(7, 12, 46)].join(""),
  pulli: Array.from({ length: 12 }, (_, index) => [16 + (index % 4) * 10, 17 + Math.floor(index / 4) * 6.5] as [number, number]),
  trace: "M16 17C21 12 26 22 31 17S41 12 46 17"
};

const KOLAM_ON_PAGE = {
  line: kolamLine(PAGE_CENTRE[0], PAGE_CENTRE[1], 17, 7),
  inner: kolamInner(PAGE_CENTRE[0], PAGE_CENTRE[1], 6.8, 2.3),
  dots: Array.from({ length: 8 }, (_, index) => {
    const [x, y] = polar(21.5, -Math.PI / 2 + (index * TAU) / 8);
    return [round(PAGE_CENTRE[0] + x), round(PAGE_CENTRE[1] + y)] as [number, number];
  })
};

function BookBase({ children }: { children: ReactNode }) {
  return (
    <g transform="translate(0 -8)">
      <path d={BOOK.cover} className="rm-cover" />
      <path d={BOOK.edge} className="rm-page-edge" />
      <path d={BOOK.left} className="rm-page" />
      <path d={BOOK.right} className="rm-page" />
      {children}
      <path d={RIGHT_PAGE.heading} className="rm-heading" />
      <path d={RIGHT_PAGE.lines} className="rm-script" />
      {RIGHT_PAGE.pulli.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.3} className="rm-pulli" />
      ))}
      <path d={RIGHT_PAGE.trace} className="rm-script is-gold" />
      <path d={BOOK.ribbon} className="rm-ribbon" />
      <path d={BOOK.spine} className="rm-spine" />
    </g>
  );
}

function Book() {
  return (
    <BookBase>
      <path d={KOLAM_ON_PAGE.line} className="rm-line is-page" />
      <path d={KOLAM_ON_PAGE.line} pathLength={100} className="rm-flow is-page" />
      <path d={KOLAM_ON_PAGE.inner} className="rm-line is-thin is-page" />
      {KOLAM_ON_PAGE.dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} className="rm-dot" />
      ))}
      <circle cx={PAGE_CENTRE[0]} cy={PAGE_CENTRE[1]} r={1.9} className="rm-dot" />
    </BookBase>
  );
}

const LAB = (() => {
  const flask = {
    outline: "M-9 -50V-24L-38 34Q-43 44-32 44H32Q43 44 38 34L9 -24V-50",
    lip: "M-14.5 -50H14.5",
    liquid: "M-25.7 6C-15 1-8 11 0 6S15 1 25.7 6L38 34Q43 44 32 44H-32Q-43 44-38 34Z",
    marks: "M-4 -38H4M-4 -31H2M-24 17H-16M-28 25H-19",
    bubbles: [
      [-14, 30, 3.1],
      [5, 20, 2.2],
      [-25, 36, 1.8],
      [-3, 37, 1.5],
      [12, 31, 2.4],
      [-8, 15, 1.3]
    ] as const
  };
  const dial: string[] = [];
  for (let index = 0; index < 72; index += 1) {
    const angle = (index * TAU) / 72;
    const [ax, ay] = polar(index % 6 === 0 ? 74 : 76.5, angle);
    const [bx, by] = polar(79.5, angle);
    dial.push(`M${ax} ${ay}L${bx} ${by}`);
  }
  const orbit = { rx: 68, ry: 21, turns: [-28, 28] };
  const onOrbit = (turn: number, t: number): [number, number] => {
    const x = orbit.rx * Math.cos(t);
    const y = orbit.ry * Math.sin(t);
    const a = (turn * Math.PI) / 180;
    return [round(x * Math.cos(a) - y * Math.sin(a)), round(x * Math.sin(a) + y * Math.cos(a))];
  };
  const molecule = (() => {
    const size = 11;
    const hexAt = (cx: number, cy: number) =>
      Array.from({ length: 6 }, (_, index) => {
        const [x, y] = polar(size, -Math.PI / 2 + (index * TAU) / 6);
        return [round(cx + x), round(cy + y)] as [number, number];
      });
    const centre: [number, number] = [30, -46];
    const a = hexAt(centre[0], centre[1]);
    const b = hexAt(round(centre[0] + (Math.sqrt(3) * size) / 2), round(centre[1] + 1.5 * size));
    const ring = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
    const inner = [0, 4]
      .map((index) => {
        const [ax, ay] = a[index]!;
        const [bx, by] = a[(index + 1) % 6]!;
        const pull = (x: number, y: number) => [round(centre[0] + (x - centre[0]) * 0.68), round(centre[1] + (y - centre[1]) * 0.68)];
        const [cx, cy] = pull(ax, ay);
        const [dx, dy] = pull(bx, by);
        return `M${cx} ${cy}L${dx} ${dy}`;
      })
      .join("");
    const [tx, ty] = a[0]!;
    const [lx, ly] = a[4]!;
    const [rx, ry] = b[1]!;
    return {
      rings: ring(a) + ring(b),
      inner,
      bonds: `M${tx} ${ty}V${round(ty - 7)}M${lx} ${ly}L${round(lx - 7)} ${round(ly)}M${rx} ${ry}L${round(rx + 6)} ${round(ry - 3.5)}`,
      atoms: [
        [tx, round(ty - 9.5)],
        [round(lx - 9.5), ly],
        [round(rx + 8), round(ry - 4.6)],
        [b[2]![0], b[2]![1]],
        [b[3]![0], b[3]![1]]
      ] as [number, number][]
    };
  })();
  const lens = { cx: 22, cy: 22, r: 23 };
  const weave = (() => {
    const pitch = 7.2;
    const half = 2.7;
    const inside = lens.r - 3.2;
    const warp: string[] = [];
    const weft: string[] = [];
    const over: string[] = [];
    const shine: string[] = [];
    const chord = (offset: number) => {
      const reach = inside * inside - offset * offset;
      return reach > 0 ? Math.sqrt(reach) : 0;
    };
    const band = (x0: number, y0: number, x1: number, y1: number) => {
      const r = Math.min(half, (x1 - x0) / 2, (y1 - y0) / 2);
      return `M${round(x0 + r)} ${round(y0)}H${round(x1 - r)}A${r} ${r} 0 0 1 ${round(x1)} ${round(y0 + r)}V${round(y1 - r)}A${r} ${r} 0 0 1 ${round(x1 - r)} ${round(y1)}H${round(x0 + r)}A${r} ${r} 0 0 1 ${round(x0)} ${round(y1 - r)}V${round(y0 + r)}A${r} ${r} 0 0 1 ${round(x0 + r)} ${round(y0)}Z`;
    };
    for (let k = -2; k <= 2; k += 1) {
      const offset = k * pitch;
      const reach = round(chord(Math.abs(offset) + half) - 0.6);
      if (reach < half * 1.4) continue;
      warp.push(band(lens.cx + offset - half, lens.cy - reach, lens.cx + offset + half, lens.cy + reach));
      weft.push(band(lens.cx - reach, lens.cy + offset - half, lens.cx + reach, lens.cy + offset + half));
      shine.push(`M${round(lens.cx + offset - 0.9)} ${round(lens.cy - reach + 2)}V${round(lens.cy - reach + 5)}`);
    }
    for (let row = -2; row <= 2; row += 1) {
      for (let col = -2; col <= 2; col += 1) {
        if ((row + col + 4) % 2 !== 0) continue;
        const x = lens.cx + col * pitch;
        const y = lens.cy + row * pitch;
        if (Math.hypot(Math.abs(col * pitch) + half + 1.4, Math.abs(row * pitch) + half) >= inside) continue;
        over.push(band(x - half - 1.4, y - half, x + half + 1.4, y + half));
      }
    }
    return { warp: warp.join(""), weft: weft.join(""), over: over.join(""), shine: shine.join("") };
  })();
  let thread = `M${lens.cx + lens.r - 1} ${lens.cy - 5}`;
  for (let index = 0; index < 3; index += 1) thread += index % 2 === 0 ? "q3 -6 6 0" : "q3 6 6 0";
  return {
    flask,
    dial: dial.join(""),
    orbit,
    electrons: [onOrbit(-28, 0.35), onOrbit(28, 2.55), onOrbit(28, -1.2)],
    molecule,
    lens,
    weave,
    thread,
    dropper: {
      tube: "M-14 -47H-10L-10.6 -57H-13.4Z",
      bulb: "M-16.5 -57H-7.5V-61C-7.5 -69-16.5 -69-16.5 -61Z",
      collar: "M-17 -57.5H-7"
    },
    drop: "M-15 -39C-15 -42 -12 -45 -12 -45C-12 -45 -9 -42 -9 -39A3 3 0 0 1 -15 -39Z",
    vapour: [
      [4, -40, 2],
      [10, -48, 1.5],
      [-2, -52, 1.3]
    ] as const,
    stars: [
      [-60, -20, 4.4],
      [-66, 22, 3.4],
      [62, -4, 3.2],
      [-34, -54, 2.8]
    ] as const
  };
})();

function star(x: number, y: number, r: number): string {
  const w = r * 0.28;
  return `M${x} ${round(y - r)}Q${round(x + w)} ${round(y - w)} ${round(x + r)} ${y}Q${round(x + w)} ${round(y + w)} ${x} ${round(y + r)}Q${round(x - w)} ${round(y + w)} ${round(x - r)} ${y}Q${round(x - w)} ${round(y - w)} ${x} ${round(y - r)}Z`;
}

function Lab() {
  const { flask, lens, weave, orbit } = LAB;
  return (
    <g>
      <path d={LAB.dial} className="rm-dial" />
      {orbit.turns.map((turn) => (
        <ellipse key={turn} rx={orbit.rx} ry={orbit.ry} transform={`rotate(${turn})`} className="rm-orbit" />
      ))}
      {LAB.electrons.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} className="rm-dot" />
      ))}
      {LAB.stars.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d={star(x, y, r)} className="rm-star" />
      ))}
      <path d={LAB.molecule.rings} className="rm-bond" />
      <path d={LAB.molecule.inner} className="rm-bond is-thin" />
      <path d={LAB.molecule.bonds} className="rm-bond" />
      {LAB.molecule.atoms.map(([x, y], index) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={index < 3 ? 3 : 2.2} className={index < 3 ? "rm-dot" : "rm-atom"} />
      ))}
      <g transform="translate(-12 12) scale(0.92)">
        <path d={flask.outline} className="rm-glass-fill" />
        <path d={flask.liquid} className="rm-liquid" />
        {flask.bubbles.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="rm-bubble" />
        ))}
        <path d={flask.marks} className="rm-marks" />
        <path d={flask.outline} className="rm-glass" />
        <path d={flask.lip} className="rm-glass" />
      </g>
      <path d={LAB.drop} className="rm-drop" />
      {LAB.vapour.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="rm-dot is-soft" />
      ))}
      <path d={LAB.dropper.tube} className="rm-steel" />
      <path d={LAB.dropper.bulb} className="rm-bulb" />
      <path d={LAB.dropper.collar} className="rm-band is-thick" />
      <path d={LAB.thread} className="rm-thread" />
      <path d={`M${lens.cx + 17} ${lens.cy + 17}L${lens.cx + 26} ${lens.cy + 26}`} className="rm-handle" />
      <path d={`M${lens.cx + 16.8} ${lens.cy + 16.8}L${lens.cx + 19.5} ${lens.cy + 19.5}`} className="rm-band is-collar" />
      <circle cx={lens.cx} cy={lens.cy} r={lens.r} className="rm-lens-glass" />
      <path d={weave.weft} className="rm-weft-band" />
      <path d={weave.warp} className="rm-warp-band" />
      <path d={weave.over} className="rm-weft-band" />
      <path d={weave.shine} className="rm-shine" />
      <circle cx={lens.cx} cy={lens.cy} r={lens.r} className="rm-glass is-rim" />
      <path d={`M${lens.cx - 15} ${lens.cy - 9}A18 18 0 0 1 ${lens.cx - 5} ${lens.cy - 17}`} className="rm-glint" />
    </g>
  );
}

const WORKSHOP = (() => {
  const teeth = 18;
  const root = 64;
  const tip = 73;
  let gear = "";
  for (let index = 0; index < teeth; index += 1) {
    const base = (index * TAU) / teeth;
    const step = TAU / teeth;
    const points: [number, number][] = [polar(root, base), polar(tip, base + step * 0.12), polar(tip, base + step * 0.38), polar(root, base + step * 0.5)];
    for (const [pointIndex, [x, y]] of points.entries()) gear += `${index === 0 && pointIndex === 0 ? "M" : "L"}${x} ${y}`;
    const [ex, ey] = polar(root, base + step);
    gear += `A${root} ${root} 0 0 1 ${ex} ${ey}`;
  }
  gear += `ZM${root - 3} 0A${root - 3} ${root - 3} 0 1 0 ${-(root - 3)} 0A${root - 3} ${root - 3} 0 1 0 ${root - 3} 0Z`;
  const holes = Array.from({ length: teeth }, (_, index) => polar(root + 4.2, ((index + 0.25) * TAU) / teeth));
  const wheel = charkhaParts(0, 0, 0.86);
  return { gear, holes, wheel };
})();

const CHISEL = {
  handle: "M-64 -6H-20A3 3 0 0 1 -17 -3V3A3 3 0 0 1 -20 6H-64A6 6 0 0 1 -64 -6Z",
  ferrule: "M-17 -4.5H-10V4.5H-17Z",
  blade: "M-10 -2.6H40L58 -5.5L61 0L58 5.5L40 2.6H-10Z",
  bevel: "M50 -4.2L52.5 0L50 4.2",
  grain: "M-58 -2H-26M-54 2H-30"
};

const MALLET = {
  handle: "M-56 -3.6H20V3.6H-56A3.6 3.6 0 0 1 -56 -3.6Z",
  head: "M20 -15C20 -21 24 -23 34 -23C44 -23 48 -21 48 -15V15C48 21 44 23 34 23C24 23 20 21 20 15Z",
  bands: "M20 -9H48M20 9H48",
  grain: "M26 -15V15M42 -15V15"
};

function Workshop() {
  return (
    <g>
      <g className="rm-wheel">
        <path d={WORKSHOP.gear} className="rm-gear is-ring" fillRule="evenodd" />
        {WORKSHOP.holes.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={1.2} className="rm-pulli" />
        ))}
        <circle r={61} className="rm-rim" />
        <circle r={50} className="rm-rim is-inner" />
        <path d={WORKSHOP.wheel.lacing} className="rm-lace" />
        <path d={WORKSHOP.wheel.spokes} className="rm-spoke" />
        {Array.from({ length: 8 }, (_, index) => (
          <path key={index} d={PETAL} transform={`rotate(${index * 45 + 22.5}) scale(1.15)`} className="rm-petal" />
        ))}
      </g>
      <g transform="rotate(-135)">
        <path d={MALLET.handle} className="rm-wood" />
        <path d={MALLET.head} className="rm-wood is-head" />
        <path d={MALLET.grain} className="rm-grain" />
        <path d={MALLET.bands} className="rm-band" />
      </g>
      <g transform="rotate(-45)">
        <path d={CHISEL.handle} className="rm-wood" />
        <path d={CHISEL.grain} className="rm-grain" />
        <path d={CHISEL.ferrule} className="rm-steel is-dark" />
        <path d={CHISEL.blade} className="rm-steel" />
        <path d={CHISEL.bevel} className="rm-band" />
      </g>
      <circle r={5} className="rm-hub" />
      <circle r={2.4} className="rm-dot" />
    </g>
  );
}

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

export function AreaMotif({ kind, style }: { kind: AreaMotifKind; style?: CSSProperties }) {
  const body = kind === "book" ? <Book /> : kind === "lab" ? <Lab /> : <Workshop />;
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false" className="rm" style={style}>
      <Frame />
      {body}
    </svg>
  );
}
