import "@/components/site/ds/drawings/drawings.css";

import { Fragment, useId, type CSSProperties, type ReactNode } from "react";

import { RingFit } from "@/components/site/ds/drawings/RingFit";
import { RINGS_INSCRIPTION_PATH, RINGS_VIEWBOX, RingsArt } from "@/components/site/ds/drawings/RingsArt";
import { advance } from "@/lib/drawings/advance";
import { cn } from "@/lib/utils";

export type RingScript = "latin" | "indic" | "arabic";

export interface RingPart {
  text: string;
  lang: string;
  script: RingScript;
}

export type RingWord = RingPart;

export interface CentreRingsProps {
  label: string;
  labelLang?: string;
  inscription: readonly RingPart[];
  nodes: readonly RingWord[];
  className?: string;
}

const RING_ROOM = 2 * Math.PI * 276;
const LOCAL_RATIO: Record<RingScript, number> = { latin: 1, indic: 1.25, arabic: 1.1875 };
const ESTIMATE_MARGIN = 1.03;

const STEP = 72;
const HALF_SPAN = 37.8;
const CURVE = 13.2 / 36.8;
const UPPER_ARC = 82;
const LOWER_ARC = 88;
const RISE = 13;
const DROP = 26;
const TUCK = 14;
const CLEAR_RADIUS = 90.9;
const LABEL_ASCENT = 0.75;
const LABEL_DESCENT = 0.25;
const PAIR_MARGIN = 8;
const LEVEL_SIZE: Record<RingScript, number> = { latin: 13, indic: 16, arabic: 17 };
const STACK: Record<RingScript, { size: number; pitch: number; base: number }> = {
  latin: { size: 21, pitch: 24, base: 7.4 },
  indic: { size: 21, pitch: 30, base: 6.5 },
  arabic: { size: 21, pitch: 46, base: 13 }
};
const PAIR_ROOM = 150;
const PAIR_GAP = 4;

interface Network {
  radius: number;
  halo: number;
  node: number;
}

const WIDE: Network = { radius: 52, halo: 9, node: 4.6 };
const NARROW: Network = { radius: 92, halo: 6.5, node: 4 };

const PETAL = "M0-2.5C3-5 3-9 0-11.5C-3-9-3-5 0-2.5Z";

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function polar(radius: number, degrees: number): [number, number] {
  const angle = (degrees * Math.PI) / 180;
  return [round(radius * Math.cos(angle)), round(radius * Math.sin(angle))];
}

function times(delay: number, span?: number): CSSProperties {
  const vars: Record<string, string> = { "--d": `${delay.toFixed(1)}s` };
  if (span !== undefined) vars["--s"] = `${span.toFixed(1)}s`;
  return vars as CSSProperties;
}

function nodesOf({ radius }: Network) {
  return Array.from({ length: 5 }, (_, index) => {
    const angle = -90 + STEP * index;
    const [x, y] = polar(radius, angle);
    const [nx, ny] = polar(radius, angle + STEP);
    const [cx, cy] = polar(CURVE * radius * Math.cos(((STEP / 2) * Math.PI) / 180), angle + STEP / 2);
    return {
      angle,
      x,
      y,
      upper: Math.sin((angle * Math.PI) / 180) < 0,
      spoke: `M0 0L${x} ${y}`,
      rim: `M${x} ${y}Q${cx} ${cy} ${nx} ${ny}`
    };
  });
}

function arc(angle: number, upper: boolean): string {
  const radius = upper ? UPPER_ARC : LOWER_ARC;
  const [ax, ay] = polar(radius, upper ? angle - HALF_SPAN : angle + HALF_SPAN);
  const [bx, by] = polar(radius, upper ? angle + HALF_SPAN : angle - HALF_SPAN);
  return `M${ax} ${ay}A${radius} ${radius} 0 0 ${upper ? 1 : 0} ${bx} ${by}`;
}

function NetworkArt({ shape, children }: { shape: Network; children?: ReactNode }) {
  const nodes = nodesOf(shape);
  return (
    <>
      {nodes.map((node) => (
        <path key={`s${node.angle}`} d={node.spoke} className="ra-edge" />
      ))}
      {nodes.map((node) => (
        <path key={`r${node.angle}`} d={node.rim} className="ra-edge" />
      ))}
      {nodes.map((node, index) => (
        <path
          key={`fs${node.angle}`}
          d={node.spoke}
          pathLength={100}
          className="fl ra-flow"
          style={times(-1.7 * index, 8 + 1.3 * index)}
        />
      ))}
      {nodes.map((node, index) => (
        <path
          key={`fr${node.angle}`}
          d={node.rim}
          pathLength={100}
          className="fl ra-flow"
          style={times(-1.7 * (index + 5), 8.2 + 1.3 * index)}
        />
      ))}
      {nodes.map((node, index) => (
        <Fragment key={`n${node.angle}`}>
          <circle cx={node.x} cy={node.y} r={shape.halo} className="ra-halo" />
          <circle cx={node.x} cy={node.y} r={shape.node} className="ra-node" style={times(-1.5 * index)} />
        </Fragment>
      ))}
      {children}
    </>
  );
}

function inscriptionFit(parts: readonly RingPart[]) {
  let natural = 0;
  let spaced = 0;
  for (const part of parts) {
    natural += advance(part.text) * LOCAL_RATIO[part.script];
    if (part.script === "latin") spaced += Array.from(part.text).length;
  }
  const count = Math.max(spaced, 1);
  return {
    count,
    style: {
      "--ra-a": `${(RING_ROOM / count).toFixed(3)}px`,
      "--ra-b": ((natural * ESTIMATE_MARGIN) / count).toFixed(5)
    } as CSSProperties
  };
}

export function CentreRings({ label, labelLang, inscription, nodes, className }: CentreRingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${uid}${name}`;
  const fit = inscriptionFit(inscription);

  const edge = (
    <text className="ra-ins" data-fit="ring" data-count={fit.count} style={fit.style}>
      <textPath href={`#${id(RINGS_INSCRIPTION_PATH)}`}>
        {inscription.map((part, index) => (
          <tspan
            key={index}
            lang={part.lang}
            className={part.script === "latin" ? "ra-sp" : "ra-ns"}
            style={part.script === "latin" ? undefined : ({ "--ra-r": LOCAL_RATIO[part.script] } as CSSProperties)}
          >
            {part.text}
          </tspan>
        ))}
      </textPath>
    </text>
  );

  const wide = nodesOf(WIDE);
  const width = (index: number) => {
    const word = nodes[index];
    return word && word.script !== "latin" ? advance(word.text) * LEVEL_SIZE[word.script] : 0;
  };
  const crowded = (left: number, right: number, gap: number) => (width(left) + width(right)) / 2 > gap - PAIR_MARGIN;
  const x = (index: number) => wide[index]?.x ?? 0;
  const upperSpread = crowded(4, 1, x(1) - x(4));
  const lowerSpread = crowded(3, 2, x(2) - x(3));
  const outward = (index: number): number => {
    const spread = index === 1 || index === 4 ? upperSpread : index === 2 || index === 3 ? lowerSpread : false;
    return spread ? Math.sign(x(index)) : 0;
  };
  const slide = (index: number, upper: boolean): number => {
    const size = LEVEL_SIZE[nodes[index]?.script ?? "latin"];
    const baseline = upper ? -RISE : DROP;
    const far = (wide[index]?.y ?? 0) + baseline + (upper ? -LABEL_ASCENT : LABEL_DESCENT) * size;
    const room = Math.sqrt(Math.max(CLEAR_RADIUS ** 2 - far ** 2, 0));
    return Math.max(0, Math.abs(x(index)) + (width(index) * ESTIMATE_MARGIN) / 2 - room);
  };
  const wideLabels = wide.map((node, index) => {
    const word = nodes[index];
    if (!word) return null;
    if (word.script === "latin") {
      return (
        <Fragment key={`l${node.angle}`}>
          <path id={id(`a${index}`)} d={arc(node.angle, node.upper)} fill="none" />
          <text className="ra-lab is-latin" lang={word.lang} style={{ fontSize: `${LEVEL_SIZE.latin}px` }}>
            <textPath href={`#${id(`a${index}`)}`} startOffset="50%" textAnchor="middle">
              {word.text}
            </textPath>
          </text>
        </Fragment>
      );
    }
    const side = outward(index);
    return (
      <text
        key={`l${node.angle}`}
        className="ra-lab ra-col"
        lang={word.lang}
        x={side === 0 ? round(node.x - Math.sign(node.x) * slide(index, node.upper)) : round(node.x - side * TUCK)}
        y={round(node.upper ? node.y - RISE : node.y + DROP)}
        textAnchor={side === 0 ? "middle" : side < 0 ? "end" : "start"}
        style={{ fontSize: `${LEVEL_SIZE[word.script]}px` }}
      >
        {word.text}
      </text>
    );
  });

  const pitch = Math.max(...nodes.map((word) => STACK[word.script].pitch));
  const paired = nodes.some((word) => word.script === "arabic");
  const reach = (word: RingWord) => advance(word.text) * STACK[word.script].size;
  const rows: RingWord[][] = [];
  for (let index = 0; index < nodes.length; index += 1) {
    const first = nodes[index];
    const second = nodes[index + 1];
    if (!first) continue;
    if (paired && second && reach(first) + reach(second) + 2 * PAIR_GAP <= PAIR_ROOM) {
      rows.push([first, second]);
      index += 1;
    } else rows.push([first]);
  }
  const stack = rows.flatMap((row, rowIndex) => {
    const [first, second] = row;
    if (!first) return [];
    const y = (word: RingWord) => round((rowIndex - (rows.length - 1) / 2) * pitch + STACK[word.script].base);
    const seam = second ? round((reach(second) - reach(first)) / 2) : 0;
    return row.map((word, place) => (
      <text
        key={`c${rowIndex}-${place}`}
        className={cn("ra-lab ra-col", word.script === "latin" && "is-stacked")}
        lang={word.lang}
        x={second ? (place === 0 ? seam + PAIR_GAP : seam - PAIR_GAP) : 0}
        y={y(word)}
        textAnchor={second ? (place === 0 ? "start" : "end") : "middle"}
        direction={second ? "ltr" : undefined}
        style={{ fontSize: `${STACK[word.script].size}px` }}
      >
        {word.text}
      </text>
    ));
  });

  const core = (
    <>
      <g className="ra-core ra-wide">
        <NetworkArt shape={WIDE}>
          {Array.from({ length: 10 }, (_, index) => (
            <path key={`p${index}`} d={PETAL} transform={`rotate(${index * 36})`} className="ra-ros" />
          ))}
          <circle r={2.6} className="ra-ros" />
          {wideLabels}
        </NetworkArt>
      </g>
      <g className="ra-core ra-narrow">
        <NetworkArt shape={NARROW}>
          <g className="ra-stack">{stack}</g>
        </NetworkArt>
      </g>
    </>
  );

  return (
    <div role="img" aria-label={label} lang={labelLang} className={cn("ds-drw ds-drw-rings", className)}>
      <svg viewBox={RINGS_VIEWBOX} aria-hidden="true" focusable="false">
        <RingsArt id={id} inscription={edge} core={core} />
      </svg>
      <RingFit />
    </div>
  );
}
