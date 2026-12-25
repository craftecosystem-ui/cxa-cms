"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { animate, type AnimationPlaybackControls } from "framer-motion";
import { DURATION, EASE_OUT, SPRING_ISLAND } from "@/components/motion";

const PAD_LEAD_REM = 0.25;
const PAD_TRAIL_REM = 0.125;
const PAD_BLOCK_REM = 0.125;
const PROGRESS_END = 1000;

interface Geometry {
  width: number;
  height: number;
  strip: number;
  gap: number;
  lead: number;
  trail: number;
  block: number;
  clamped: boolean;
  sign: number;
}

interface Box {
  w: number;
  h: number;
  cy: number;
}

interface Run {
  geometry: Geometry;
  collapsing: boolean;
  compactLayout: boolean;
  strip: number;
  stripPresent: boolean;
  progress: number;
  from: { sx: number; sy: number; ty: number };
  spring: AnimationPlaybackControls | null;
  tween: AnimationPlaybackControls | null;
  springDone: boolean;
  tweenDone: boolean;
  menuOpen: boolean;
}

export interface PillCollapseRefs {
  pill: RefObject<HTMLDivElement | null>;
  glass: RefObject<HTMLSpanElement | null>;
  strip: RefObject<HTMLDivElement | null>;
  brand: RefObject<HTMLAnchorElement | null>;
  nav: RefObject<HTMLElement | null>;
  controls: RefObject<HTMLDivElement | null>;
}

function measure(refs: PillCollapseRefs, compactLayout: boolean): Geometry | null {
  const pill = refs.pill.current;
  const nav = refs.nav.current;
  if (!pill || !nav) return null;
  const box = pill.getBoundingClientRect();
  const frame = pill.parentElement;
  const frameStyle = frame ? getComputedStyle(frame) : null;
  const room = frame && frameStyle
    ? frame.clientWidth - (parseFloat(frameStyle.paddingLeft) || 0) - (parseFloat(frameStyle.paddingRight) || 0)
    : Infinity;
  const strip = refs.strip.current;
  const shown = strip ? getComputedStyle(strip).display !== "none" : false;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const stripWidth = shown && strip ? strip.getBoundingClientRect().width : 0;
  const gap = shown ? parseFloat(getComputedStyle(nav).columnGap) || 0 : 0;
  const lead = PAD_LEAD_REM * rem;
  const trail = PAD_TRAIL_REM * rem;
  const block = PAD_BLOCK_REM * rem;
  const clamped = box.width >= room - 0.5;
  return {
    width: compactLayout && !clamped ? box.width + lead + trail + stripWidth + gap : box.width,
    height: box.height + (compactLayout ? 2 * block : 0),
    strip: stripWidth,
    gap,
    lead,
    trail,
    block,
    clamped,
    sign: getComputedStyle(pill).direction === "rtl" ? -1 : 1
  };
}

function liveBox(run: Run) {
  const g = run.geometry;
  const narrow = run.collapsing;
  const width = g.clamped
    ? g.width
    : g.width - (narrow ? g.lead + g.trail : 0) - (run.stripPresent ? g.strip - run.strip : g.strip + g.gap);
  const height = g.height - (narrow ? 2 * g.block : 0);
  return { width, height, narrow };
}

function layoutBox(run: Run) {
  const g = run.geometry;
  const width = run.compactLayout && !g.clamped ? g.width - g.lead - g.trail - g.strip - g.gap : g.width;
  return { width, height: g.height - (run.compactLayout ? 2 * g.block : 0) };
}

function near(value: number, target: number, distance: number) {
  return Math.abs(value - target) <= distance ? target : value;
}

function projection(run: Run, height: number) {
  const layout = layoutBox(run);
  const p = run.progress;
  const sx = near(run.from.sx + (1 - run.from.sx) * p, 1, 0.0001);
  const sy = near(run.from.sy + (1 - run.from.sy) * p, 1, 0.0001);
  const ty = near(run.from.ty * (1 - p), 0, 0.01);
  let transform = ty ? `translate(0px, ${ty}px) ` : "";
  if (sx !== 1 || sy !== 1) transform += `scale(${sx}, ${sy})`;
  return { transform: transform.trim() || "none", sx, sy, ty, origin: `${layout.width / 2}px ${height / 2}px` };
}

function visualBox(run: Run): Box {
  const { width, height } = liveBox(run);
  const { sx, sy, ty } = projection(run, height);
  return { w: width * sx, h: height * sy, cy: height / 2 + ty };
}

function restBox(geometry: Geometry, collapsed: boolean): Box {
  if (!collapsed) return { w: geometry.width, h: geometry.height, cy: geometry.height / 2 };
  const h = geometry.height - 2 * geometry.block;
  const w = geometry.clamped
    ? geometry.width
    : geometry.width - geometry.lead - geometry.trail - geometry.strip - geometry.gap;
  return { w, h, cy: h / 2 };
}

function paint(run: Run, refs: PillCollapseRefs) {
  const pill = refs.pill.current;
  const glass = refs.glass.current;
  if (!pill || !glass) return;
  const g = run.geometry;
  const { width, height, narrow } = liveBox(run);
  const settledAt = run.compactLayout;
  const shift = (layoutBox(run).width - width) / 2;
  const { transform, origin } = projection(run, height);
  pill.style.transform = transform;
  pill.style.transformOrigin = origin;
  const rise = (narrow ? -g.block : 0) + (settledAt ? g.block : 0);
  const lead = shift - (narrow ? g.lead : 0) + (settledAt ? g.lead : 0);
  const trail = (narrow ? g.trail : 0) - (settledAt ? g.trail : 0);
  const tail = (run.stripPresent ? run.strip + g.gap : 0) - (settledAt ? 0 : g.strip + g.gap);
  move(refs.brand.current, g.sign * lead, rise);
  move(refs.nav.current, g.sign * (g.clamped ? trail : lead), rise);
  move(refs.controls.current, g.sign * tail, 0);
  glass.style.width = `${width}px`;
  glass.style.height = `${height}px`;
  move(glass, g.sign * shift, 0);
  const strip = refs.strip.current;
  if (strip && g.strip > 0) {
    const hidden = g.strip - run.strip;
    if (run.menuOpen) strip.style.removeProperty("clip-path");
    else strip.style.clipPath = g.sign > 0 ? `inset(0px ${hidden}px 0px 0px)` : `inset(0px 0px 0px ${hidden}px)`;
    strip.style.opacity = String(run.strip / g.strip);
  }
}

function move(element: HTMLElement | null, x: number, y: number) {
  if (element) element.style.translate = `${x}px ${y}px`;
}

function clear(refs: PillCollapseRefs) {
  const pill = refs.pill.current;
  if (pill) {
    pill.style.removeProperty("transform");
    pill.style.removeProperty("transform-origin");
  }
  const glass = refs.glass.current;
  if (glass) {
    glass.style.removeProperty("width");
    glass.style.removeProperty("height");
  }
  for (const element of [glass, refs.brand.current, refs.nav.current, refs.controls.current]) {
    element?.style.removeProperty("translate");
  }
  const strip = refs.strip.current;
  if (strip) {
    strip.style.removeProperty("clip-path");
    strip.style.removeProperty("opacity");
  }
}

export function usePillCollapse(compact: boolean, reduce: boolean, menuOpen: boolean, refs: PillCollapseRefs) {
  const [collapsed, setCollapsed] = useState(false);
  const [stripGone, setStripGone] = useState(false);
  const [settled, setSettled] = useState(0);
  const run = useRef<Run | null>(null);
  const shown = useRef({ compact, collapsed });

  if (!compact && stripGone) setStripGone(false);
  if (reduce && compact !== collapsed) setCollapsed(compact);
  if (reduce && compact && !stripGone) setStripGone(true);

  useLayoutEffect(() => {
    const previous = shown.current;
    shown.current = { compact, collapsed };
    if (reduce) {
      run.current?.spring?.stop();
      run.current?.tween?.stop();
      run.current = null;
      clear(refs);
      return;
    }
    if (previous.compact === compact) return;

    const active = run.current;
    const geometry = active ? active.geometry : measure(refs, collapsed);
    if (!geometry) return;
    const from = active ? visualBox(active) : restBox(geometry, previous.collapsed);
    active?.spring?.stop();
    active?.tween?.stop();

    const next: Run = {
      geometry,
      collapsing: compact,
      compactLayout: collapsed,
      strip: active ? active.strip : compact ? geometry.strip : 0,
      stripPresent: true,
      progress: 0,
      from: { sx: 1, sy: 1, ty: 0 },
      spring: null,
      tween: null,
      springDone: false,
      tweenDone: false,
      menuOpen
    };
    const target = liveBox(next);
    next.from = {
      sx: from.w / target.width,
      sy: from.h / target.height,
      ty: from.cy - target.height / 2
    };
    run.current = next;
    paint(next, refs);

    const finish = () => {
      if (run.current !== next || !next.springDone || !next.tweenDone) return;
      setSettled((count) => count + 1);
    };
    next.tween = animate(next.strip, compact ? 0 : geometry.strip, {
      duration: DURATION.page,
      ease: EASE_OUT,
      onUpdate: (value) => {
        next.strip = value;
        paint(next, refs);
      },
      onComplete: () => {
        next.tweenDone = true;
        if (compact) setStripGone(true);
        finish();
      }
    });
    next.spring = animate(0, PROGRESS_END, {
      ...SPRING_ISLAND,
      onUpdate: (value) => {
        next.progress = value / PROGRESS_END;
        paint(next, refs);
      },
      onComplete: () => {
        next.springDone = true;
        finish();
      }
    });
  }, [compact, collapsed, reduce, menuOpen, refs]);

  useLayoutEffect(() => {
    const active = run.current;
    if (!active || !stripGone || !active.collapsing) return;
    active.stripPresent = false;
    paint(active, refs);
  }, [stripGone, refs]);

  useLayoutEffect(() => {
    const active = run.current;
    if (!settled || !active) return;
    run.current = null;
    if (active.collapsing !== active.compactLayout) {
      setCollapsed(active.collapsing);
      return;
    }
    clear(refs);
  }, [settled, refs]);

  useLayoutEffect(() => {
    if (!run.current) clear(refs);
  }, [collapsed, refs]);

  useLayoutEffect(() => {
    const active = run.current;
    if (!active) return;
    active.menuOpen = menuOpen;
    paint(active, refs);
  }, [menuOpen, refs]);

  useLayoutEffect(
    () => () => {
      run.current?.spring?.stop();
      run.current?.tween?.stop();
    },
    []
  );

  return { collapsed, stripGone, floating: collapsed && (!compact || !stripGone) };
}
