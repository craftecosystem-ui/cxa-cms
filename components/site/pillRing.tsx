"use client";

import { useEffect, useId, useState, type RefObject } from "react";

export type PillSize = { width: number; height: number };
export type RingStop = readonly [at: number, color: string];

export const RING_STROKE = 2;

function fixed(value: number): number {
  return Math.round(value * 100) / 100;
}

export function usePillSize(ref: RefObject<SVGSVGElement | null>): PillSize | null {
  const [size, setSize] = useState<PillSize | null>(null);

  useEffect(() => {
    const pill = ref.current?.parentElement;
    if (!pill) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.borderBoxSize?.[0];
      const width = fixed(box ? box.inlineSize : pill.offsetWidth);
      const height = fixed(box ? box.blockSize : pill.offsetHeight);
      setSize((last) => (last && last.width === width && last.height === height ? last : { width, height }));
    });
    observer.observe(pill, { box: "border-box" });
    return () => observer.disconnect();
  }, [ref]);

  return size;
}

export function useRingMaskId(): string {
  return `cxa-ring-${useId().replace(/[^\w-]/g, "")}`;
}

export function pillOutline({ width, height }: PillSize): string {
  const inset = RING_STROKE / 2;
  const r = fixed(Math.max(0, Math.min(width, height) / 2 - inset));
  const left = inset;
  const top = inset;
  const right = fixed(width - inset);
  const bottom = fixed(height - inset);
  const arc = `A${r} ${r} 0 0 1`;
  return [
    `M${fixed(width / 2)} ${top}`,
    `H${fixed(right - r)}`,
    `${arc} ${right} ${fixed(top + r)}`,
    `V${fixed(bottom - r)}`,
    `${arc} ${fixed(right - r)} ${bottom}`,
    `H${fixed(left + r)}`,
    `${arc} ${left} ${fixed(bottom - r)}`,
    `V${fixed(top + r)}`,
    `${arc} ${fixed(left + r)} ${top}`,
    "Z"
  ].join("");
}

function colorAt(stops: readonly RingStop[], t: number): string {
  for (let index = 1; index < stops.length; index += 1) {
    const [at, color] = stops[index]!;
    const [fromAt, from] = stops[index - 1]!;
    if (t > at) continue;
    const share = at === fromAt ? 100 : Math.round(((t - fromAt) / (at - fromAt)) * 100);
    if (share <= 0) return from;
    if (share >= 100) return color;
    return `color-mix(in oklab, ${color} ${share}%, ${from})`;
  }
  return stops[stops.length - 1]![1];
}

export type Wedge = { d: string; fill: string };

function corners({ width, height }: PillSize) {
  const inset = RING_STROKE / 2;
  const r = Math.max(0, Math.min(width, height) / 2 - inset);
  return { inset, r, flatX: width - 2 * inset - 2 * r, flatY: height - 2 * inset - 2 * r };
}

function pointAlong(size: PillSize, distance: number): [number, number] {
  const { width, height } = size;
  const { inset, r, flatX, flatY } = corners(size);
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  const arc = (Math.PI * r) / 2;
  const legs: [number, (t: number) => [number, number]][] = [
    [flatX / 2, (t) => [width / 2 + t, top]],
    [arc, (t) => [right - r + r * Math.sin(t / r), top + r - r * Math.cos(t / r)]],
    [flatY, (t) => [right, top + r + t]],
    [arc, (t) => [right - r + r * Math.cos(t / r), bottom - r + r * Math.sin(t / r)]],
    [flatX, (t) => [right - r - t, bottom]],
    [arc, (t) => [left + r - r * Math.sin(t / r), bottom - r + r * Math.cos(t / r)]],
    [flatY, (t) => [left, bottom - r - t]],
    [arc, (t) => [left + r - r * Math.cos(t / r), top + r - r * Math.sin(t / r)]],
    [flatX / 2, (t) => [left + r + t, top]]
  ];
  let rest = distance;
  for (const [length, at] of legs) {
    if (rest <= length) return at(Math.max(0, rest));
    rest -= length;
  }
  return [width / 2, top];
}

function wedge(size: PillSize, from: [number, number], to: [number, number], fill: string): Wedge {
  const cx = size.width / 2;
  const cy = size.height / 2;
  const reach = Math.hypot(size.width, size.height);
  const out = ([x, y]: [number, number]) => {
    const length = Math.hypot(x - cx, y - cy) || 1;
    return `${fixed(cx + ((x - cx) * reach) / length)} ${fixed(cy + ((y - cy) * reach) / length)}`;
  };
  return { d: `M${fixed(cx)} ${fixed(cy)}L${out(from)}L${out(to)}Z`, fill };
}

export function angleWedges(size: PillSize, sweep: number, step: number, stops: readonly RingStop[]): Wedge[] {
  const cx = size.width / 2;
  const cy = size.height / 2;
  const toward = (degrees: number): [number, number] => {
    const angle = (degrees * Math.PI) / 180;
    return [cx + Math.sin(angle), cy - Math.cos(angle)];
  };
  const wedges: Wedge[] = [];
  for (let start = 0; start < sweep; start += step) {
    const end = Math.min(start + step, sweep);
    wedges.push(wedge(size, toward(start), toward(end), colorAt(stops, (start + end) / 2 / sweep)));
  }
  return wedges;
}

export function lengthWedges(size: PillSize, count: number, stops: readonly RingStop[]): Wedge[] {
  const { r, flatX, flatY } = corners(size);
  const perimeter = 2 * flatX + 2 * flatY + 2 * Math.PI * r;
  const wedges: Wedge[] = [];
  for (let index = 0; index < count; index += 1) {
    const from = pointAlong(size, (index / count) * perimeter);
    const to = pointAlong(size, ((index + 1) / count) * perimeter);
    wedges.push(wedge(size, from, to, colorAt(stops, (index + 0.5) / count)));
  }
  return wedges;
}

export function RingWedges({ wedges }: { wedges: readonly Wedge[] }) {
  return (
    <g shapeRendering="crispEdges">
      {wedges.map((item) => (
        <path key={item.d} d={item.d} style={{ fill: item.fill }} />
      ))}
    </g>
  );
}
