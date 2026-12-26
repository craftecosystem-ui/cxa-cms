"use client";

import { useEffect, useRef } from "react";

function pageProgress(): number {
  const root = document.documentElement;
  const room = root.scrollHeight - window.innerHeight;
  if (room <= 1) return 0;
  return Math.min(1, Math.max(0, window.scrollY / room));
}

function pointAlong(width: number, height: number, radius: number, distance: number): [number, number] {
  const r = Math.min(radius, width / 2, height / 2);
  const flatX = width - 2 * r;
  const flatY = height - 2 * r;
  const arc = (Math.PI * r) / 2;
  const legs: Array<[number, (t: number) => [number, number]]> = [
    [flatX / 2, (t) => [width / 2 + t, 0]],
    [arc, (t) => { const a = t / r; return [width - r + r * Math.sin(a), r - r * Math.cos(a)]; }],
    [flatY, (t) => [width, r + t]],
    [arc, (t) => { const a = t / r; return [width - r + r * Math.cos(a), height - r + r * Math.sin(a)]; }],
    [flatX, (t) => [width - r - t, height]],
    [arc, (t) => { const a = t / r; return [r - r * Math.sin(a), height - r + r * Math.cos(a)]; }],
    [flatY, (t) => [0, height - r - t]],
    [arc, (t) => { const a = t / r; return [r - r * Math.cos(a), r - r * Math.sin(a)]; }],
    [flatX / 2, (t) => [r + t, 0]],
  ];
  let left = distance;
  for (const [length, at] of legs) {
    if (left <= length) return at(Math.max(0, left));
    left -= length;
  }
  return [width / 2, 0];
}

function ringAngle(width: number, height: number, radius: number, progress: number): number {
  if (progress <= 0 || width <= 0 || height <= 0) return 0;
  if (progress >= 1) return 360;
  const r = Math.min(radius, width / 2, height / 2);
  const perimeter = 2 * (width - 2 * r) + 2 * (height - 2 * r) + 2 * Math.PI * r;
  const [x, y] = pointAlong(width, height, r, progress * perimeter);
  const degrees = (Math.atan2(x - width / 2, height / 2 - y) * 180) / Math.PI;
  return degrees < 0 ? degrees + 360 : degrees;
}

export function ScrollRing() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ref.current;
    const pill = ring?.parentElement;
    if (!ring || !pill) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let radius = 0;

    const measure = () => {
      width = pill.offsetWidth;
      height = pill.offsetHeight;
      radius = Number.parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0;
    };
    const paint = () => {
      frame = 0;
      const progress = pageProgress();
      ring.style.setProperty("--cxa-scroll-angle", `${ringAngle(width, height, radius, progress).toFixed(2)}deg`);
      ring.dataset.filled = progress > 0 ? "true" : "false";
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(paint);
    };
    const resized = () => {
      measure();
      schedule();
    };

    measure();
    paint();
    const pillSize = new ResizeObserver(resized);
    pillSize.observe(pill);
    const pageSize = new ResizeObserver(schedule);
    pageSize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resized);
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      pillSize.disconnect();
      pageSize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resized);
    };
  }, []);

  return <span ref={ref} aria-hidden="true" data-filled="false" className="cxa-scroll-ring" />;
}
