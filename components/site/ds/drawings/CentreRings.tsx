import "@/components/site/ds/drawings/drawings.css";

import { Fragment, useId, type CSSProperties } from "react";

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

export interface RingWord {
  text: string;
  lang: string;
  script: RingScript;
}

export interface CentreRingsProps {
  label: string;
  labelLang?: string;
  inscription: readonly RingPart[];
  nodes: readonly RingWord[];
  className?: string;
}

const INSCRIPTION_SIZE: Record<RingScript, number> = { latin: 15, indic: 19, arabic: 18 };
const LABEL_SIZE: Record<RingScript, number> = { latin: 13, indic: 16, arabic: 17 };
const LATIN_TRACKING = 0.08;
const PHONE_SCALE = 1.5;
const MIN_SIZE = 12;
const RING_ROOM = round(2 * Math.PI * 276 * 0.99);
const ESTIMATE_SHARE = 0.97;

const NODE_RADIUS = 52;
const CURVE = 13.2 / 36.8;
const STEP = 72;
const UPPER_RADIUS = 82;
const LOWER_RADIUS = 90;
const LEVEL_RADIUS = 70;
const ARC_SHARE = 0.943;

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

const NODES = Array.from({ length: 5 }, (_, index) => {
  const angle = -90 + STEP * index;
  const [x, y] = polar(NODE_RADIUS, angle);
  const [nx, ny] = polar(NODE_RADIUS, angle + STEP);
  const [cx, cy] = polar(CURVE * NODE_RADIUS * Math.cos(((STEP / 2) * Math.PI) / 180), angle + STEP / 2);
  const upper = Math.sin((angle * Math.PI) / 180) < 0;
  const radius = upper ? UPPER_RADIUS : LOWER_RADIUS;
  const [ax, ay] = polar(radius, upper ? angle - STEP / 2 : angle + STEP / 2);
  const [bx, by] = polar(radius, upper ? angle + STEP / 2 : angle - STEP / 2);
  return {
    angle,
    x,
    y,
    spoke: `M0 0L${x} ${y}`,
    rim: `M${x} ${y}Q${cx} ${cy} ${nx} ${ny}`,
    arc: `M${ax} ${ay}A${radius} ${radius} 0 0 ${upper ? 1 : 0} ${bx} ${by}`,
    room: round(radius * ((STEP * Math.PI) / 180) * ARC_SHARE),
    level: polar(LEVEL_RADIUS, angle)
  };
});

const PETAL = "M0-2.5C3-5 3-9 0-11.5C-3-9-3-5 0-2.5Z";

function inscriptionFit(parts: readonly RingPart[]) {
  let natural = 0;
  let spaced = 0;
  for (const part of parts) {
    natural += advance(part.text) * INSCRIPTION_SIZE[part.script];
    if (part.script === "latin") spaced += Array.from(part.text).length;
  }
  const spacing = (scale: number) =>
    spaced === 0 ? 0 : Math.max(0, (RING_ROOM * ESTIMATE_SHARE - natural * scale) / spaced);
  return { "--ls": `${spacing(1).toFixed(2)}px`, "--ls-sm": `${spacing(PHONE_SCALE).toFixed(2)}px` } as CSSProperties;
}

function labelSize(word: RingWord, room: number): number {
  const size = LABEL_SIZE[word.script];
  const tracking = word.script === "latin" ? Array.from(word.text).length * LATIN_TRACKING : 0;
  const natural = (advance(word.text) + tracking) * size;
  return natural > room ? round(Math.max(MIN_SIZE, (size * room) / natural)) : size;
}

export function CentreRings({ label, labelLang, inscription, nodes, className }: CentreRingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${uid}${name}`;

  const edge = (
    <text className="ra-ins" data-fit="ring" data-room={RING_ROOM} style={inscriptionFit(inscription)}>
      <textPath href={`#${id(RINGS_INSCRIPTION_PATH)}`}>
        {inscription.map((part, index) => (
          <tspan
            key={index}
            lang={part.lang}
            className={part.script === "latin" ? "ra-sp" : "ra-ns"}
            style={part.script === "latin" ? undefined : ({ "--ns": `${INSCRIPTION_SIZE[part.script]}px` } as CSSProperties)}
          >
            {part.text}
          </tspan>
        ))}
      </textPath>
    </text>
  );

  const core = (
    <g className="ra-core">
      {NODES.map((node) => (
        <path key={`s${node.angle}`} d={node.spoke} className="ra-edge" />
      ))}
      {NODES.map((node) => (
        <path key={`r${node.angle}`} d={node.rim} className="ra-edge" />
      ))}
      {NODES.map((node, index) => (
        <path
          key={`fs${node.angle}`}
          d={node.spoke}
          pathLength={100}
          className="fl ra-flow"
          style={times(-1.7 * index, 8 + 1.3 * index)}
        />
      ))}
      {NODES.map((node, index) => (
        <path
          key={`fr${node.angle}`}
          d={node.rim}
          pathLength={100}
          className="fl ra-flow"
          style={times(-1.7 * (index + 5), 8.2 + 1.3 * index)}
        />
      ))}
      {NODES.map((node, index) => (
        <Fragment key={`n${node.angle}`}>
          <circle cx={node.x} cy={node.y} r={9} className="ra-halo" />
          <circle cx={node.x} cy={node.y} r={4.6} className="ra-node" style={times(-1.2 * index)} />
        </Fragment>
      ))}
      {Array.from({ length: 8 }, (_, index) => (
        <path key={`p${index}`} d={PETAL} transform={`rotate(${index * 45})`} className="ra-ros" />
      ))}
      <circle r={2.6} className="ra-ros" />
      {NODES.map((node, index) => {
        const word = nodes[index];
        if (!word) return null;
        const size = LABEL_SIZE[word.script];
        const latin = word.script === "latin";
        if (word.script === "arabic") {
          const [x, y] = node.level;
          return (
            <text
              key={`l${node.angle}`}
              className="ra-lab"
              lang={word.lang}
              x={x}
              y={round(y + size * 0.3)}
              textAnchor="middle"
              style={{ fontSize: `${size}px` }}
            >
              {word.text}
            </text>
          );
        }
        return (
          <Fragment key={`l${node.angle}`}>
            <path id={id(`a${index}`)} d={node.arc} fill="none" />
            <text
              className={cn("ra-lab", latin && "is-latin")}
              lang={word.lang}
              data-fit="arc"
              data-room={node.room}
              data-size={size}
              style={{ fontSize: `${labelSize(word, node.room)}px` }}
            >
              <textPath href={`#${id(`a${index}`)}`} startOffset="50%" textAnchor="middle">
                {word.text}
              </textPath>
            </text>
          </Fragment>
        );
      })}
    </g>
  );

  return (
    <div role="img" aria-label={label} lang={labelLang} className={cn("ds-drw ds-drw-rings", className)}>
      <svg viewBox={RINGS_VIEWBOX} aria-hidden="true" focusable="false">
        <RingsArt id={id} inscription={edge} core={core} />
      </svg>
      <p className="ra-line" aria-hidden="true">
        {nodes.map((word, index) => (
          <Fragment key={index}>
            {index > 0 ? <span className="ra-mid">·</span> : null}
            <span className="ra-wd" lang={word.lang} style={times(-1.2 * index)}>
              {word.text}
            </span>
          </Fragment>
        ))}
      </p>
      <RingFit />
    </div>
  );
}
