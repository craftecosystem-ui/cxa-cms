"use client";

import { useEffect, useMemo, useRef } from "react";

import { RING_STROKE, RingWedges, lengthWedges, pillOutline, usePillSize, useRingMaskId, type RingStop } from "@/components/site/pillRing";

const STOPS: readonly RingStop[] = [
  [0, "var(--ring-1)"],
  [0.125, "var(--ring-2)"],
  [0.25, "var(--ring-3)"],
  [0.375, "var(--ring-2)"],
  [0.5, "var(--ring-1)"],
  [0.625, "var(--ring-2)"],
  [0.75, "var(--ring-3)"],
  [0.875, "var(--ring-2)"],
  [1, "var(--ring-1)"]
];

const FULL = 0.999;

function pageProgress(): number {
  const root = document.documentElement;
  const room = root.scrollHeight - window.innerHeight;
  if (room <= 1) return 0;
  return Math.min(1, Math.max(0, window.scrollY / room));
}

export function ScrollRing() {
  const ref = useRef<SVGSVGElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const schedule = useRef<() => void>(() => {});
  const size = usePillSize(ref);
  const mask = useRingMaskId();
  const wedges = useMemo(() => (size ? lengthWedges(size, 120, STOPS) : []), [size]);

  useEffect(() => {
    const ring = ref.current;
    if (!ring) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const progress = pageProgress();
      reveal.current?.setAttribute("stroke-dasharray", progress >= FULL ? "none" : `${progress.toFixed(4)} 2`);
      ring.dataset.filled = progress > 0 ? "true" : "false";
    };
    const later = () => {
      if (frame === 0) frame = window.requestAnimationFrame(paint);
    };
    schedule.current = later;
    paint();
    const pageSize = new ResizeObserver(later);
    pageSize.observe(document.body);
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      schedule.current = () => {};
      pageSize.disconnect();
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, []);

  useEffect(() => {
    schedule.current();
  }, [size]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      data-filled="false"
      className="cxa-scroll-ring"
      width={size?.width ?? 0}
      height={size?.height ?? 0}
      viewBox={size ? `0 0 ${size.width} ${size.height}` : undefined}
    >
      {size ? (
        <>
          <defs>
            <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={size.width} height={size.height}>
              <path ref={reveal} d={pillOutline(size)} pathLength={1} fill="none" stroke="#fff" strokeWidth={RING_STROKE} strokeDasharray="0 2" />
            </mask>
          </defs>
          <path d={pillOutline(size)} strokeWidth={RING_STROKE} className="cxa-ring-track" />
          <g mask={`url(#${mask})`}>
            <RingWedges wedges={wedges} />
          </g>
        </>
      ) : null}
    </svg>
  );
}
