/**
 * figureGeometry — the few curve helpers the PLATFORM_PILLARS drawings share.
 *
 * Nothing here renders. The field record and the intelligence layer are hand-placed drawings, and
 * these turn their hand-placed points into path data: a smooth line through waypoints, a closed
 * contour, a thread bowed between two records. Everything is computed once, on the server, from
 * fixed numbers — no `Math.random()`, for the hydration reason components/craft/motifs.ts gives.
 */

import type { Point } from "@/components/craft/motifs";

/** One decimal is a tenth of a pixel at the drawings' own scale: invisible, and half the bytes. */
export function n(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * A Catmull-Rom spline through the points, written as cubic Béziers, so the line passes THROUGH
 * every waypoint — which is what lets a travelling piece follow the same waypoints in a straight
 * line between them and still sit on the drawn route.
 */
export function smoothPath(points: readonly Point[], closed = false): string {
  const count = points.length;
  if (count < 2) return "";
  const at = (index: number): Point => {
    if (closed) return points[((index % count) + count) % count] as Point;
    return points[Math.min(count - 1, Math.max(0, index))] as Point;
  };
  const first = at(0);
  const parts = [`M ${n(first.x)} ${n(first.y)}`];
  const segments = closed ? count : count - 1;
  for (let index = 0; index < segments; index += 1) {
    const before = at(index - 1);
    const from = at(index);
    const to = at(index + 1);
    const after = at(index + 2);
    const c1 = { x: from.x + (to.x - before.x) / 6, y: from.y + (to.y - before.y) / 6 };
    const c2 = { x: to.x - (after.x - from.x) / 6, y: to.y - (after.y - from.y) / 6 };
    parts.push(`C ${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(to.x)} ${n(to.y)}`);
  }
  if (closed) parts.push("Z");
  return parts.join(" ");
}

/**
 * One contour line of a hill: an ellipse with a slow wobble. Every ring of one hill shares the
 * wobble's phase and only grows, so the rings scale into one another and never cross — a contour
 * map whose lines cross is a cliff, not a hill.
 */
export function contourRing(centre: Point, radius: number, squash: number, phase: number): string {
  const steps = 10;
  const points: Point[] = [];
  for (let step = 0; step < steps; step += 1) {
    const angle = (step / steps) * Math.PI * 2;
    const wobble = 1 + 0.09 * Math.sin(2 * angle + phase) + 0.05 * Math.sin(3 * angle + phase * 1.7);
    points.push({
      x: centre.x + Math.cos(angle) * radius * wobble,
      y: centre.y + Math.sin(angle) * radius * squash * wobble
    });
  }
  return smoothPath(points, true);
}

/**
 * A thread between two points, bowed sideways by `bow` (a share of its length; negative bows the
 * other way) and trimmed at both ends so it meets a record's edge rather than its centre.
 */
export function thread(from: Point, to: Point, bow: number, trimFrom = 0, trimTo = 0): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const start = { x: from.x + ux * trimFrom, y: from.y + uy * trimFrom };
  const end = { x: to.x - ux * trimTo, y: to.y - uy * trimTo };
  const control = {
    x: (start.x + end.x) / 2 - uy * length * bow,
    y: (start.y + end.y) / 2 + ux * length * bow
  };
  return `M ${n(start.x)} ${n(start.y)} Q ${n(control.x)} ${n(control.y)} ${n(end.x)} ${n(end.y)}`;
}

/**
 * Scale and move path data whose commands are all absolute (M, L, Q, C, Z — what `kolamFigure`
 * emits). Baking the transform into the numbers, rather than wrapping the path in a scaled group,
 * keeps its stroke width and its `pathLength` dash arithmetic in the drawing's own units.
 */
export function placePath(d: string, scale: number, dx: number, dy: number): string {
  let axis = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (match) => {
    const value = Number(match);
    const placed = axis === 0 ? value * scale + dx : value * scale + dy;
    axis = 1 - axis;
    return n(placed);
  });
}
