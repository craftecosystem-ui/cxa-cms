"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from "react";
import { ArrowRight } from "lucide-react";
import { navClearance, scrollToElement } from "@/components/motion/SmoothScroll";

export type NetworkMode = "wide" | "mid" | "tall";

export interface NetworkText {
  text: string;
  lang?: string;
  dir?: "ltr" | "rtl";
}

export interface NetworkNodeView {
  key: string;
  kind: "area" | "project" | "person";
  href: string;
  aria: string;
  style: Record<string, string>;
  senior?: boolean;
  completed?: boolean;
  team?: boolean;
}

export interface NetworkLabelView {
  key: string;
  style: Record<string, string>;
  number: NetworkText;
  title: NetworkText;
}

export interface NetworkSlotted extends NetworkText {
  value: NetworkText;
  after: string;
}

export interface NetworkCardView {
  eyebrow?: NetworkText;
  title: NetworkText;
  lines: NetworkText[];
  status?: NetworkSlotted;
  muted?: NetworkText;
  action: NetworkText;
}

export interface NetworkLinesView {
  width: number;
  height: number;
  ring: string | null;
  rings: { areaKey: string; d: string }[];
  spokes: { projectKey: string; areaKey: string; d: string }[];
  threads: { personKey: string; projectKey: string; d: string; join?: boolean }[];
}

export interface ResearchNetworkFigureProps {
  label: NetworkText;
  hintId: string;
  nodes: NetworkNodeView[];
  labels: NetworkLabelView[];
  ringLabel: (NetworkText & { style: Record<string, string> }) | null;
  cards: Record<string, NetworkCardView>;
  neighbours: Record<string, string[]>;
  lines: Record<NetworkMode, NetworkLinesView>;
  orders: Record<NetworkMode, string[]>;
  canvasStyle: Record<string, string>;
  faces: Record<string, ReactNode>;
  medallions: Record<string, ReactNode>;
  rtl: boolean;
}

const MID = 999;
const TALL = 699;
const CLOSE_DELAY = 140;

function textProps(value: NetworkText | undefined) {
  if (!value) return {};
  return { lang: value.lang, dir: value.dir };
}

const RestingLines = memo(function RestingLines({ mode, view, rtl }: { mode: NetworkMode; view: NetworkLinesView; rtl: boolean }) {
  const box = `0 0 ${view.width} ${view.height}`;
  const flip = rtl ? `matrix(-1 0 0 1 ${view.width} 0)` : undefined;
  return (
    <>
      <svg className={`rn-lines rn-frame is-${mode}`} viewBox={box} aria-hidden="true" focusable="false">
        <g transform={flip}>
          {view.ring ? <path d={view.ring} className="rn-ring-line" /> : null}
          {view.rings.map((ring) => (
            <path key={ring.areaKey} d={ring.d} className="rn-garland" />
          ))}
        </g>
      </svg>
      <svg className={`rn-lines rn-web is-${mode}`} viewBox={box} aria-hidden="true" focusable="false">
        <g transform={flip}>
          {view.threads.map((thread) => (
            <path key={`${thread.personKey}|${thread.projectKey}`} d={thread.d} className={thread.join ? "rn-thread is-join" : "rn-thread"} />
          ))}
          {view.spokes.map((spoke) => (
            <path key={spoke.projectKey} d={spoke.d} className="rn-spoke" />
          ))}
        </g>
      </svg>
    </>
  );
});

function LitLines({
  mode,
  view,
  lit,
  teamOn,
  rtl
}: {
  mode: NetworkMode;
  view: NetworkLinesView;
  lit: ReadonlySet<string>;
  teamOn: boolean;
  rtl: boolean;
}) {
  const box = `0 0 ${view.width} ${view.height}`;
  const flip = rtl ? `matrix(-1 0 0 1 ${view.width} 0)` : undefined;
  const both = (keys: string[]) => keys.every((key) => lit.has(key));
  const litThreads = view.threads.filter((thread) => both([thread.personKey, thread.projectKey]));
  return (
    <svg className={`rn-lines rn-lit is-${mode}`} viewBox={box} aria-hidden="true" focusable="false">
      <g transform={flip}>
        {teamOn && view.ring ? <path d={view.ring} className="rn-ring-line" /> : null}
        {view.rings
          .filter((ring) => lit.has(ring.areaKey))
          .map((ring) => (
            <path key={ring.areaKey} d={ring.d} className="rn-garland" />
          ))}
        {litThreads.map((thread) => (
          <path key={`${thread.personKey}|${thread.projectKey}`} d={thread.d} className="rn-thread" data-lit="" />
        ))}
        {litThreads.map((thread) => (
          <path key={`f${thread.personKey}|${thread.projectKey}`} d={thread.d} pathLength={100} className="rn-flowline" data-lit="" />
        ))}
        {view.spokes
          .filter((spoke) => both([spoke.projectKey, spoke.areaKey]))
          .map((spoke) => (
            <path key={spoke.projectKey} d={spoke.d} className="rn-spoke" />
          ))}
      </g>
    </svg>
  );
}

function Lines({
  mode,
  current,
  view,
  lit,
  litKey,
  teamOn,
  rtl
}: {
  mode: NetworkMode;
  current: NetworkMode;
  view: NetworkLinesView;
  lit: ReadonlySet<string> | null;
  litKey: string | null;
  teamOn: boolean;
  rtl: boolean;
}) {
  return (
    <>
      <RestingLines mode={mode} view={view} rtl={rtl} />
      {lit && mode === current ? <LitLines key={litKey ?? ""} mode={mode} view={view} lit={lit} teamOn={teamOn} rtl={rtl} /> : null}
    </>
  );
}

export function ResearchNetworkFigure({
  label,
  hintId,
  nodes,
  labels,
  ringLabel,
  cards,
  neighbours,
  lines,
  orders,
  canvasStyle,
  faces,
  medallions,
  rtl
}: ResearchNetworkFigureProps) {
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [stopKey, setStopKey] = useState<string | null>(null);
  const [mode, setMode] = useState<NetworkMode>("wide");
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLAnchorElement>());
  const pointer = useRef<string>("mouse");
  const closeTimer = useRef<number | null>(null);

  const nodeByKey = useMemo(() => new Map(nodes.map((node) => [node.key, node])), [nodes]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const read = () => {
      const width = root.getBoundingClientRect().width;
      setMode(width <= TALL ? "tall" : width <= MID ? "mid" : "wide");
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setActive((current) => (pinned && current === pinned ? current : pinned));
    }, CLOSE_DELAY);
  }, [cancelClose, pinned]);

  useEffect(() => () => cancelClose(), [cancelClose]);

  useEffect(() => {
    if (!pinned) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      for (const element of nodeRefs.current.values()) if (element.contains(target)) return;
      setPinned(null);
      setActive(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [pinned]);

  const lit = useMemo(() => {
    if (!active) return null;
    return new Set([active, ...(neighbours[active] ?? [])]);
  }, [active, neighbours]);

  const order = orders[mode];
  const stop = stopKey && order.includes(stopKey) ? stopKey : (order[0] ?? null);
  const card = active ? cards[active] : undefined;
  const activeNode = active ? nodeByKey.get(active) : undefined;

  useLayoutEffect(() => {
    const element = cardRef.current;
    const canvas = canvasRef.current;
    const anchor = active ? nodeRefs.current.get(active) : undefined;
    if (!element || !canvas || !anchor) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const cx = anchor.offsetLeft;
    const cy = anchor.offsetTop;
    const reach = anchor.offsetHeight / 2 + 12;
    const cardWidth = element.offsetWidth;
    const cardHeight = element.offsetHeight;
    type Box = { x: number; y: number; w: number; h: number; weight: number };
    const keep: Box[] = [];
    const titles: Box[] = [];
    const boxOf = (node: HTMLElement, weight: number): Box => {
      const w = node.offsetWidth;
      const h = node.offsetHeight;
      const translated = node.classList.contains("rn-alabel");
      return { x: node.offsetLeft - w / 2, y: translated ? node.offsetTop : node.offsetTop - h / 2, w, h, weight };
    };
    const weightOf = (key: string) => (key === active ? 60 : key.startsWith("f") ? 3 : key.startsWith("p") ? 1.5 : 8);
    const homes: { x: number; y: number }[] = [];
    for (const key of lit ?? []) {
      const node = nodeRefs.current.get(key);
      if (!node) continue;
      keep.push(boxOf(node, weightOf(key)));
      if (key.startsWith("a")) homes.push({ x: node.offsetLeft, y: node.offsetTop });
    }
    canvas.querySelectorAll<HTMLElement>(".rn-alabel").forEach((node) => {
      const box = boxOf(node, 1);
      titles.push({ x: box.x - 6, y: box.y - 6, w: box.w + 12, h: box.h + 12, weight: 1 });
    });
    const home = homes.length > 0 ? { x: homes.reduce((sum, point) => sum + point.x, 0) / homes.length, y: homes.reduce((sum, point) => sum + point.y, 0) / homes.length } : { x: cx, y: cy + 1 };
    const awayLength = Math.hypot(cx - home.x, cy - home.y);
    const away = awayLength < 1 ? { x: 0, y: -1 } : { x: (cx - home.x) / awayLength, y: (cy - home.y) / awayLength };
    const side = rtl ? -1 : 1;
    const clampX = (value: number) => Math.min(Math.max(value, 4), Math.max(4, width - cardWidth - 4));
    const clampY = (value: number) => Math.min(Math.max(value, 0), Math.max(0, height - cardHeight));
    const options = [0, 64, 128].flatMap((extra) => {
      const far = reach + extra;
      const near = far * 0.72;
      const after = (offset: number) => (side > 0 ? cx + offset : cx - offset - cardWidth);
      const before = (offset: number) => (side > 0 ? cx - offset - cardWidth : cx + offset);
      return [
        { left: cx - cardWidth / 2, top: cy - far - cardHeight },
        { left: cx - cardWidth / 2, top: cy + far },
        { left: after(far), top: cy - cardHeight / 2 },
        { left: before(far), top: cy - cardHeight / 2 },
        { left: after(near), top: cy - near - cardHeight },
        { left: before(near), top: cy - near - cardHeight },
        { left: after(near), top: cy + near },
        { left: before(near), top: cy + near }
      ].map((option) => ({ left: clampX(option.left), top: clampY(option.top), extra }));
    });
    const overlap = (option: { left: number; top: number }, box: Box) =>
      Math.max(0, Math.min(option.left + cardWidth, box.x + box.w) - Math.max(option.left, box.x)) *
      Math.max(0, Math.min(option.top + cardHeight, box.y + box.h) - Math.max(option.top, box.y));
    const TITLE = 100000;
    const canvasTop = canvas.getBoundingClientRect().top;
    const ceiling = navClearance() + 4 - canvasTop;
    const floor = window.innerHeight - 4 - canvasTop;
    const titleCost = (option: { left: number; top: number }) => {
      let cost = 0;
      for (const box of titles) {
        const covered = overlap(option, box);
        if (covered > 0) cost += TITLE + covered;
      }
      return cost;
    };
    const screenCost = (option: { left: number; top: number }) => {
      const hidden = Math.max(0, ceiling - option.top) + Math.max(0, option.top + cardHeight - floor);
      return hidden > 0 ? TITLE + hidden * cardWidth : 0;
    };
    const keepCost = (option: { left: number; top: number }) => {
      let cost = 0;
      for (const box of keep) cost += (overlap(option, box) * box.weight) / 100;
      return cost;
    };
    let best: { left: number; top: number } = options[0]!;
    let bestCost = Number.POSITIVE_INFINITY;
    options.forEach((option, index) => {
      const dx = option.left + cardWidth / 2 - cx;
      const dy = option.top + cardHeight / 2 - cy;
      const toward = 1 - (dx * away.x + dy * away.y) / Math.max(1, Math.hypot(dx, dy));
      const cost = toward * 60 + index * 0.25 + option.extra * 0.6 + titleCost(option) + screenCost(option) + keepCost(option);
      if (cost < bestCost) {
        bestCost = cost;
        best = option;
      }
    });
    let scroll = false;
    if (bestCost >= TITLE) {
      const anchorBox: Box = { x: cx - reach, y: cy - reach, w: reach * 2, h: reach * 2, weight: 1 };
      const lefts = new Set<number>([clampX(cx - cardWidth / 2)]);
      for (let left = 4; left <= width - cardWidth - 4 + 24; left += 24) lefts.add(clampX(left));
      let anywhere = best;
      let anywhereCost = Number.POSITIVE_INFINITY;
      for (const left of lefts) {
        for (let top = -cardHeight; top <= height; top += 8) {
          const option = { left, top };
          const outside = Math.max(0, -top) + Math.max(0, top + cardHeight - height);
          const nearX = Math.min(Math.max(cx, left), left + cardWidth);
          const nearY = Math.min(Math.max(cy, top), top + cardHeight);
          const cost =
            TITLE / 100 +
            Math.hypot(cx - nearX, cy - nearY) +
            (overlap(option, anchorBox) > 0 ? 3000 : 0) +
            (outside > 0 ? 2000 + outside * 20 : 0) +
            titleCost(option) +
            keepCost(option);
          if (cost < anywhereCost) {
            anywhereCost = cost;
            anywhere = option;
          }
          const shown = cost + screenCost(option);
          if (shown < bestCost) {
            bestCost = shown;
            best = option;
          }
        }
      }
      if (bestCost >= TITLE) {
        best = anywhere;
        scroll = true;
      }
    }
    element.style.left = `${Math.round(best.left)}px`;
    element.style.top = `${Math.round(best.top)}px`;
    element.style.visibility = "visible";
    if (scroll) scrollToElement(element, { immediate: true });
  }, [active, mode, lit, rtl]);

  const focusKey = (key: string) => {
    setStopKey(key);
    nodeRefs.current.get(key)?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      if (active || pinned) {
        event.preventDefault();
        setPinned(null);
        setActive(null);
      }
      return;
    }
    const count = order.length;
    if (count === 0) return;
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const step = event.key === forward || event.key === "ArrowDown" ? 1 : event.key === back || event.key === "ArrowUp" ? -1 : 0;
    const from = Math.max(0, stop ? order.indexOf(stop) : 0);
    const next =
      step !== 0
        ? (((from + step) % count) + count) % count
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? count - 1
            : null;
    if (next === null) return;
    event.preventDefault();
    focusKey(order[next]!);
  };

  const onEnter = (key: string) => (event: React.PointerEvent) => {
    pointer.current = event.pointerType;
    if (event.pointerType === "touch") return;
    cancelClose();
    setActive(key);
  };

  const onLeave = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    scheduleClose();
  };

  const onClick = (key: string) => (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (pointer.current !== "touch" && pointer.current !== "pen") return;
    if (pinned === key) return;
    event.preventDefault();
    cancelClose();
    setPinned(key);
    setActive(key);
  };

  const register = (key: string) => (element: HTMLAnchorElement | null) => {
    if (element) nodeRefs.current.set(key, element);
    else nodeRefs.current.delete(key);
  };

  const teamOn = Boolean(activeNode?.team);

  return (
    <div ref={rootRef} className="rn" data-on={active ? "" : undefined}>
      <div
        ref={canvasRef}
        className="rn-canvas"
        style={canvasStyle as CSSProperties}
        role="group"
        aria-label={label.text}
        lang={label.lang}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch" && !pinned) scheduleClose();
        }}
      >
        <Lines mode="wide" current={mode} view={lines.wide} lit={lit} litKey={active} teamOn={teamOn} rtl={rtl} />
        <Lines mode="mid" current={mode} view={lines.mid} lit={lit} litKey={active} teamOn={teamOn} rtl={rtl} />
        <Lines mode="tall" current={mode} view={lines.tall} lit={lit} litKey={active} teamOn={teamOn} rtl={rtl} />

        {labels.map((entry) => (
          <span
            key={entry.key}
            className="rn-n rn-alabel"
            style={entry.style as CSSProperties}
            data-lit={lit?.has(entry.key) ? "" : undefined}
            aria-hidden="true"
          >
            <small {...textProps(entry.number)}>{entry.number.text}</small>
            <span {...textProps(entry.title)}>{entry.title.text}</span>
          </span>
        ))}

        {ringLabel ? (
          <span className="rn-n rn-rlabel" style={ringLabel.style as CSSProperties} aria-hidden="true" {...textProps(ringLabel)}>
            {ringLabel.text}
          </span>
        ) : null}

        {nodes.map((node) => {
          const className =
            node.kind === "area"
              ? "rn-n rn-area"
              : node.kind === "project"
                ? `rn-n rn-bead${node.completed ? " is-done" : ""}`
                : `rn-n rn-face${node.senior ? " is-senior" : ""}${node.team ? " is-team" : ""}`;
          return (
            <a
              key={node.key}
              ref={register(node.key)}
              href={node.href}
              className={className}
              style={node.style as CSSProperties}
              aria-label={node.aria}
              tabIndex={node.key === stop ? 0 : -1}
              data-lit={lit?.has(node.key) ? "" : undefined}
              data-active={active === node.key ? "" : undefined}
              onPointerEnter={onEnter(node.key)}
              onPointerLeave={onLeave}
              onPointerDown={(event) => {
                pointer.current = event.pointerType;
              }}
              onClick={onClick(node.key)}
              onFocus={() => {
                cancelClose();
                setStopKey(node.key);
                setActive(node.key);
              }}
              onBlur={() => {
                if (!pinned) scheduleClose();
              }}
            >
              {node.kind === "area" ? medallions[node.key] : node.kind === "person" ? faces[node.key] : null}
            </a>
          );
        })}

        {card ? (
          <div
            key={active}
            ref={cardRef}
            className="rn-card"
            style={{ visibility: "hidden", left: 0, top: 0 }}
            aria-hidden="true"
            onPointerEnter={cancelClose}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch" && !pinned) scheduleClose();
            }}
          >
            {card.eyebrow ? (
              <span className="rn-card-eyebrow" {...textProps(card.eyebrow)}>
                {card.eyebrow.text}
              </span>
            ) : null}
            <span className="rn-card-title" {...textProps(card.title)}>
              {card.title.text}
            </span>
            {card.status ? (
              <span className="rn-card-line" {...textProps(card.status)}>
                {card.status.text}
                <span {...textProps(card.status.value)}>{card.status.value.text}</span>
                {card.status.after}
              </span>
            ) : null}
            {card.lines.map((line, index) => (
              <span key={index} className="rn-card-line" {...textProps(line)}>
                {line.text}
              </span>
            ))}
            {card.muted ? (
              <span className="rn-card-line is-muted" {...textProps(card.muted)}>
                {card.muted.text}
              </span>
            ) : null}
            <a className="rn-card-link" href={activeNode?.href} tabIndex={-1} {...textProps(card.action)}>
              {card.action.text}
              <ArrowRight aria-hidden="true" className="ds-ic is-sm ds-flip" />
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
