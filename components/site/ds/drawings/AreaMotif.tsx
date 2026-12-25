import type { CSSProperties } from "react";

export type AreaMotifKind = "kolam" | "weave" | "charkha";

const TAU = Math.PI * 2;

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function polar(radius: number, angle: number): [number, number] {
  return [round(Math.cos(angle) * radius), round(Math.sin(angle) * radius)];
}

function kolamLine(): string {
  const loops = 8;
  const outer = 33;
  const inner = 13.5;
  const steps = 720;
  let d = "";
  for (let step = 0; step <= steps; step += 1) {
    const t = (step / steps) * TAU - Math.PI / 2;
    const x = outer * Math.cos(t) + inner * Math.cos(-(loops - 1) * t);
    const y = outer * Math.sin(t) + inner * Math.sin(-(loops - 1) * t);
    d += `${step === 0 ? "M" : "L"}${round(x)} ${round(y)}`;
  }
  return `${d}Z`;
}

function kolamInner(): string {
  const petals = 8;
  const steps = 360;
  let d = "";
  for (let step = 0; step <= steps; step += 1) {
    const t = (step / steps) * TAU;
    const r = 13 + 4.5 * Math.cos(petals * t);
    d += `${step === 0 ? "M" : "L"}${round(Math.cos(t) * r)} ${round(Math.sin(t) * r)}`;
  }
  return `${d}Z`;
}

const KOLAM = {
  line: kolamLine(),
  inner: kolamInner(),
  dots: Array.from({ length: 8 }, (_, index) => polar(41, -Math.PI / 2 + (index * TAU) / 8)),
  pulli: Array.from({ length: 16 }, (_, index) => polar(64, -Math.PI / 2 + ((index + 0.5) * TAU) / 16)),
  ticks: Array.from({ length: 8 }, (_, index) => {
    const angle = -Math.PI / 2 + ((index + 0.5) * TAU) / 8;
    const [ax, ay] = polar(54, angle - 0.16);
    const [bx, by] = polar(60, angle);
    const [cx, cy] = polar(54, angle + 0.16);
    return `M${ax} ${ay}Q${bx} ${by} ${cx} ${cy}`;
  })
};

const WEAVE_CELL = 21;
const WEAVE_HALF = 6.4;
const WEAVE_REACH = 66;

const WEAVE = (() => {
  const warp: string[] = [];
  const weft: string[] = [];
  const shine: string[] = [];
  for (let i = -3; i <= 3; i += 1) {
    for (let j = -3; j <= 3; j += 1) {
      const x = i * WEAVE_CELL;
      const y = j * WEAVE_CELL;
      if (Math.hypot(x, y) > WEAVE_REACH) continue;
      const long = WEAVE_CELL / 2 + 2.2;
      if ((i + j) % 2 === 0) {
        warp.push(
          `M${round(x - WEAVE_HALF)} ${round(y - long + WEAVE_HALF)}A${WEAVE_HALF} ${WEAVE_HALF} 0 0 1 ${round(x + WEAVE_HALF)} ${round(y - long + WEAVE_HALF)}V${round(y + long - WEAVE_HALF)}A${WEAVE_HALF} ${WEAVE_HALF} 0 0 1 ${round(x - WEAVE_HALF)} ${round(y + long - WEAVE_HALF)}Z`
        );
        shine.push(`M${round(x - 1.6)} ${round(y - long + 5)}V${round(y + long - 5)}`);
      } else {
        weft.push(
          `M${round(x - long + WEAVE_HALF)} ${round(y + WEAVE_HALF)}A${WEAVE_HALF} ${WEAVE_HALF} 0 0 1 ${round(x - long + WEAVE_HALF)} ${round(y - WEAVE_HALF)}H${round(x + long - WEAVE_HALF)}A${WEAVE_HALF} ${WEAVE_HALF} 0 0 1 ${round(x + long - WEAVE_HALF)} ${round(y + WEAVE_HALF)}Z`
        );
        shine.push(`M${round(x - long + 5)} ${round(y - 1.6)}H${round(x + long - 5)}`);
      }
    }
  }
  const ticks = Array.from({ length: 24 }, (_, index) => {
    const angle = (index * TAU) / 24;
    const [ax, ay] = polar(index % 6 === 0 ? 68 : 71, angle);
    const [bx, by] = polar(75, angle);
    return `M${ax} ${ay}L${bx} ${by}`;
  }).join("");
  return { warp: warp.join(""), weft: weft.join(""), shine: shine.join(""), ticks };
})();

const CHARKHA = (() => {
  const spokes: string[] = [];
  for (let index = 0; index < 8; index += 1) {
    const angle = (index * TAU) / 8;
    const [ax, ay] = polar(11, angle - 0.18);
    const [bx, by] = polar(58, angle - 0.04);
    const [cx, cy] = polar(11, angle + 0.18);
    const [dx, dy] = polar(58, angle + 0.04);
    spokes.push(`M${ax} ${ay}L${bx} ${by}M${cx} ${cy}L${dx} ${dy}`);
  }
  let lacing = "";
  for (let index = 0; index <= 32; index += 1) {
    const angle = (index * TAU) / 32;
    const [x, y] = polar(index % 2 === 0 ? 58 : 66, angle);
    lacing += `${index === 0 ? "M" : "L"}${x} ${y}`;
  }
  const petals = Array.from({ length: 8 }, (_, index) => index * 45);
  return { spokes: spokes.join(""), lacing, petals };
})();

const PETAL = "M0-3C3.4-5.6 3.4-10 0-12.8C-3.4-10-3.4-5.6 0-3Z";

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

function Kolam() {
  return (
    <g className="rm-kolam">
      {KOLAM.pulli.map(([x, y], index) => (
        <circle key={`p${index}`} cx={x} cy={y} r={1.9} className="rm-pulli" />
      ))}
      <path d={KOLAM.ticks.join("")} className="rm-tick" />
      <path d={KOLAM.line} className="rm-line" />
      <path d={KOLAM.line} pathLength={100} className="rm-flow" />
      <path d={KOLAM.inner} className="rm-line is-thin" />
      {KOLAM.dots.map(([x, y], index) => (
        <circle key={`d${index}`} cx={x} cy={y} r={2.8} className="rm-dot" />
      ))}
      <circle r={3.4} className="rm-dot" />
    </g>
  );
}

function Weave() {
  return (
    <g className="rm-weave">
      <path d={WEAVE.weft} className="rm-weft-band" />
      <path d={WEAVE.warp} className="rm-warp-band" />
      <path d={WEAVE.shine} className="rm-shine" />
      <circle r={66} className="rm-lens" />
      <path d={WEAVE.ticks} className="rm-tick" />
    </g>
  );
}

function Charkha() {
  return (
    <g className="rm-charkha">
      <g className="rm-wheel">
        <circle r={66} className="rm-rim" />
        <circle r={58} className="rm-rim is-inner" />
        <path d={CHARKHA.lacing} className="rm-lace" />
        <path d={CHARKHA.spokes} className="rm-spoke" />
        {CHARKHA.petals.map((angle) => (
          <path key={angle} d={PETAL} transform={`rotate(${angle})`} className="rm-petal" />
        ))}
      </g>
      <circle r={3.2} className="rm-dot" />
    </g>
  );
}

export function AreaMotif({ kind, style }: { kind: AreaMotifKind; style?: CSSProperties }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false" className="rm" style={style}>
      <Frame />
      {kind === "kolam" ? <Kolam /> : kind === "weave" ? <Weave /> : <Charkha />}
    </svg>
  );
}
