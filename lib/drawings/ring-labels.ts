export const LABEL_RISE = 13;
export const LABEL_DROP = 26;
export const CLEAR_RADIUS = 90.9;
export const LABEL_ASCENT = 0.75;
export const LABEL_DESCENT = 0.25;
export const LABEL_GAP = 8;
export const SMALLEST_SCALE = 0.875;
export const STACK_CLEAR = 86.7;
export const DRAWN_STEP = 0.05;

export interface RingLabel {
  x: number;
  y: number;
  upper: boolean;
  width: number;
  size: number;
}

export interface RingPlacement {
  scale: number;
  centres: Array<number | null>;
}

const UPPER_PAIR = [4, 1] as const;
const LOWER_PAIR = [3, 2] as const;

export function labelBaseline(label: Pick<RingLabel, "y" | "upper">): number {
  return label.y + (label.upper ? -LABEL_RISE : LABEL_DROP);
}

function room(label: RingLabel, scale: number): number {
  const far = labelBaseline(label) + (label.upper ? -LABEL_ASCENT : LABEL_DESCENT) * label.size * scale;
  return Math.max(Math.sqrt(Math.max(CLEAR_RADIUS ** 2 - far ** 2, 0)) - DRAWN_STEP, 0);
}

function alone(label: RingLabel, scale: number): number | null {
  const half = (label.width * scale) / 2;
  const limit = room(label, scale) - half;
  if (limit < 0) return null;
  return Math.min(Math.max(label.x, -limit), limit);
}

function pair(left: RingLabel | null, right: RingLabel | null, scale: number): [number | null, number | null] | null {
  if (!left || !right) {
    const one = left ?? right;
    if (!one) return [null, null];
    const centre = alone(one, scale);
    if (centre === null) return null;
    return left ? [centre, null] : [null, centre];
  }
  const leftWidth = left.width * scale;
  const rightWidth = right.width * scale;
  const leftRoom = room(left, scale);
  const rightRoom = room(right, scale);
  if (leftWidth > 2 * leftRoom || rightWidth > 2 * rightRoom) return null;
  let start = Math.min(right.x - rightWidth / 2, rightRoom - rightWidth);
  let end = Math.max(left.x + leftWidth / 2, leftWidth - leftRoom);
  const short = LABEL_GAP + 2 * DRAWN_STEP - (start - end);
  if (short > 0) {
    const rightSlack = rightRoom - rightWidth - start;
    const leftSlack = end - (leftWidth - leftRoom);
    if (rightSlack + leftSlack < short) return null;
    const rightMove = Math.min(rightSlack, Math.max(short / 2, short - leftSlack));
    start += rightMove;
    end -= short - rightMove;
  }
  return [end - leftWidth / 2, start + rightWidth / 2];
}

function solve(labels: ReadonlyArray<RingLabel | null>, scale: number): Array<number | null> | null {
  const centres: Array<number | null> = labels.map(() => null);
  const top = labels[0];
  if (top) {
    const centre = alone(top, scale);
    if (centre === null) return null;
    centres[0] = centre;
  }
  for (const [leftIndex, rightIndex] of [UPPER_PAIR, LOWER_PAIR]) {
    const placed = pair(labels[leftIndex] ?? null, labels[rightIndex] ?? null, scale);
    if (!placed) return null;
    centres[leftIndex] = placed[0];
    centres[rightIndex] = placed[1];
  }
  return centres;
}

export interface StackWord {
  left: number;
  right: number;
  y: number;
  size: number;
}

export function stackScale(words: ReadonlyArray<StackWord>): number {
  const reach = Math.max(
    0,
    ...words.map((word) =>
      Math.hypot(Math.max(Math.abs(word.left), Math.abs(word.right)), Math.max(Math.abs(word.y - LABEL_ASCENT * word.size), Math.abs(word.y + LABEL_DESCENT * word.size)))
    )
  );
  if (reach <= STACK_CLEAR) return 1;
  return Math.max(SMALLEST_SCALE, Math.floor((STACK_CLEAR / reach) * 1000) / 1000);
}

export function placeLabels(labels: ReadonlyArray<RingLabel | null>): RingPlacement | null {
  const full = solve(labels, 1);
  if (full) return { scale: 1, centres: full };
  let low = SMALLEST_SCALE;
  let lowCentres = solve(labels, low);
  if (!lowCentres) return null;
  let high = 1;
  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2;
    const centres = solve(labels, middle);
    if (centres) {
      low = middle;
      lowCentres = centres;
    } else high = middle;
  }
  return { scale: Math.floor(low * 1000) / 1000, centres: lowCentres };
}
