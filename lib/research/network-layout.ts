export type NetworkLayoutName = "wide" | "mid" | "tall";

export interface NetworkPoint {
  x: number;
  y: number;
}

export interface NetworkLayoutInput {
  areas: readonly { id: string }[];
  projects: readonly { id: string; areaId: string }[];
  people: readonly { id: string; projectIds: readonly string[]; areaIds?: readonly string[] }[];
  team: readonly { id: string }[];
  /** Who stands at the middle of all the areas; everybody else is placed round them. */
  centreId?: string;
}

interface LayoutSpec {
  name: NetworkLayoutName;
  width: number;
  medallion: number;
  beadRing: number;
  bead: number;
  face: number;
  gap: number;
  label: { width: number; height: number; gap: number };
  margin: number;
  inner: number;
  team: "ring" | "bands";
  ringPower: number;
  gutter: number;
  centers: (count: number) => NetworkPoint[];
}

export interface PlacedArea extends NetworkPoint {
  id: string;
  label: NetworkPoint & { below: boolean };
}

export interface PlacedProject extends NetworkPoint {
  id: string;
  areaId: string;
}

export interface PlacedPerson extends NetworkPoint {
  id: string;
}

export interface NetworkThread {
  personId: string;
  projectId: string;
  d: string;
}

export interface NetworkLink {
  personId: string;
  areaId: string;
  d: string;
}

export interface NetworkSpoke {
  projectId: string;
  areaId: string;
  d: string;
}

export interface NetworkLayout {
  name: NetworkLayoutName;
  width: number;
  height: number;
  medallion: number;
  beadRing: number;
  bead: number;
  face: number;
  label: { width: number; height: number };
  areas: PlacedArea[];
  projects: PlacedProject[];
  people: PlacedPerson[];
  team: PlacedPerson[];
  ring: string | null;
  ringLabel: NetworkPoint | null;
  rings: { areaId: string; d: string }[];
  spokes: NetworkSpoke[];
  threads: NetworkThread[];
  links: NetworkLink[];
  minGap: number;
}

const TAU = Math.PI * 2;

function ellipse(count: number, rx: number, ry: number, start: number): NetworkPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = start + (index * TAU) / count;
    return { x: Math.cos(angle) * rx, y: Math.sin(angle) * ry };
  });
}

export const NETWORK_LAYOUTS: Record<NetworkLayoutName, LayoutSpec> = {
  wide: {
    name: "wide",
    width: 1200,
    medallion: 68,
    beadRing: 100,
    bead: 7,
    face: 46,
    gap: 10,
    label: { width: 236, height: 60, gap: 14 },
    margin: 14,
    inner: 0.9,
    team: "ring",
    ringPower: 2.6,
    gutter: 0,
    centers: (count) => {
      if (count === 1) return [{ x: 0, y: 0 }];
      if (count === 2) return [{ x: -250, y: 0 }, { x: 250, y: 0 }];
      if (count === 3) return [{ x: -255, y: 0 }, { x: 255, y: 0 }, { x: 0, y: 380 }];
      return ellipse(count, 330, 250, -Math.PI * 0.75);
    }
  },
  mid: {
    name: "mid",
    width: 880,
    medallion: 58,
    beadRing: 86,
    bead: 6.5,
    face: 44,
    gap: 8,
    label: { width: 210, height: 64, gap: 12 },
    margin: 12,
    inner: 0.9,
    team: "ring",
    ringPower: 4.2,
    gutter: 0,
    centers: (count) => {
      if (count === 1) return [{ x: 0, y: 0 }];
      if (count === 2) return [{ x: -190, y: 0 }, { x: 190, y: 0 }];
      if (count === 3) return [{ x: -195, y: 0 }, { x: 195, y: 0 }, { x: 0, y: 350 }];
      return ellipse(count, 240, 230, -Math.PI * 0.75);
    }
  },
  tall: {
    name: "tall",
    width: 400,
    medallion: 54,
    beadRing: 80,
    bead: 6.5,
    face: 44,
    gap: 8,
    label: { width: 212, height: 58, gap: 12 },
    margin: 8,
    inner: 1,
    team: "bands",
    ringPower: 4,
    gutter: 20,
    centers: (count) =>
      Array.from({ length: count }, (_, index) => ({
        x: count === 1 ? 0 : index % 2 === 0 ? -70 : 70,
        y: index * 410
      }))
  }
};

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function distance(a: NetworkPoint, b: NetworkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function wrap(angle: number): number {
  let value = angle % TAU;
  if (value < 0) value += TAU;
  return value;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function segmentBox(a: NetworkPoint, b: NetworkPoint, box: Box, pad: number): boolean {
  const steps = Math.max(2, Math.ceil(distance(a, b) / 8));
  for (let index = 1; index < steps; index += 1) {
    const t = index / steps;
    if (boxDistance({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, box) < pad) return true;
  }
  return false;
}

function segmentDisc(a: NetworkPoint, b: NetworkPoint, centre: NetworkPoint, radius: number): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy || 1;
  const t = Math.min(1, Math.max(0, ((centre.x - a.x) * dx + (centre.y - a.y) * dy) / length));
  return Math.hypot(a.x + dx * t - centre.x, a.y + dy * t - centre.y) < radius;
}

function boxDistance(point: NetworkPoint, box: Box): number {
  const dx = Math.max(Math.abs(point.x - box.x) - box.w / 2, 0);
  const dy = Math.max(Math.abs(point.y - box.y) - box.h / 2, 0);
  return Math.hypot(dx, dy);
}

function spread(preferred: readonly number[], step: number, start: number, end: number): number[] {
  const count = preferred.length;
  if (count === 0) return [];
  const room = end - start;
  const gap = count > 1 ? Math.min(step, room / (count - 1)) : step;
  const out = preferred.map((value) => Math.min(Math.max(value, start), end));
  for (let index = 1; index < count; index += 1) out[index] = Math.max(out[index]!, out[index - 1]! + gap);
  if (out[count - 1]! > end) {
    out[count - 1] = end;
    for (let index = count - 2; index >= 0; index -= 1) out[index] = Math.min(out[index]!, out[index + 1]! - gap);
  }
  return out;
}

interface Route {
  d: string;
  points: NetworkPoint[];
  bend: number;
}

function quadPoints(from: NetworkPoint, control: NetworkPoint, to: NetworkPoint): NetworkPoint[] {
  const length = distance(from, control) + distance(control, to);
  const count = Math.max(8, Math.ceil(length / 6));
  return Array.from({ length: count + 1 }, (_, index) => {
    const t = index / count;
    const u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * control.x + t * t * to.x, y: u * u * from.y + 2 * u * t * control.y + t * t * to.y };
  });
}

function bowRoute(from: NetworkPoint, to: NetworkPoint, away: NetworkPoint, amount: number): Route {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const span = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / span;
  const ny = dx / span;
  const side = nx * (away.x - mx) + ny * (away.y - my) > 0 ? -1 : 1;
  const bow = side * Math.sign(amount) * Math.min(span * Math.abs(amount), 150);
  const control = { x: mx + nx * bow, y: my + ny * bow };
  return {
    d: `M${round(from.x)} ${round(from.y)}Q${round(control.x)} ${round(control.y)} ${round(to.x)} ${round(to.y)}`,
    points: quadPoints(from, control, to),
    bend: Math.abs(amount - 0.14)
  };
}

function gutterRoute(from: NetworkPoint, to: NetworkPoint, gx: number, radius: number): Route {
  const direction = Math.sign(to.y - from.y) || 1;
  const r = Math.min(radius, Math.abs(to.y - from.y) / 2);
  const a = { x: gx, y: from.y + direction * r };
  const b = { x: gx, y: to.y - direction * r };
  const turnIn = { x: gx, y: from.y };
  const turnOut = { x: gx, y: to.y };
  const run = Math.max(1, Math.ceil(distance(a, b) / 6));
  const line = Array.from({ length: run + 1 }, (_, index) => ({ x: gx, y: a.y + ((b.y - a.y) * index) / run }));
  return {
    d:
      `M${round(from.x)} ${round(from.y)}Q${round(turnIn.x)} ${round(turnIn.y)} ${round(a.x)} ${round(a.y)}` +
      `L${round(b.x)} ${round(b.y)}Q${round(turnOut.x)} ${round(turnOut.y)} ${round(to.x)} ${round(to.y)}`,
    points: [...quadPoints(from, turnIn, a), ...line, ...quadPoints(b, turnOut, to)],
    bend: 0.4
  };
}

function superellipse(a: number, b: number, n: number, t: number): NetworkPoint {
  const c = Math.cos(t);
  const s = Math.sin(t);
  return {
    x: a * Math.sign(c) * Math.abs(c) ** (2 / n),
    y: b * Math.sign(s) * Math.abs(s) ** (2 / n)
  };
}

const RING_SAMPLES = 1440;

function sharedInMiddle(input: NetworkLayoutInput): NetworkLayoutInput["areas"] {
  if (input.areas.length < 3) return input.areas;
  const areaOf = new Map(input.projects.map((project) => [project.id, project.areaId]));
  const shared = new Map<string, number>();
  for (const person of input.people) {
    const zone = new Set(person.projectIds.map((id) => areaOf.get(id)).filter((id): id is string => id !== undefined));
    if (zone.size < 2) continue;
    for (const areaId of zone) shared.set(areaId, (shared.get(areaId) ?? 0) + zone.size - 1);
  }
  let hub = input.areas[0]!;
  for (const area of input.areas) if ((shared.get(area.id) ?? 0) > (shared.get(hub.id) ?? 0)) hub = area;
  const rest = input.areas.filter((area) => area !== hub);
  const middle = Math.floor((input.areas.length - 1) / 2);
  return [...rest.slice(0, middle), hub, ...rest.slice(middle)];
}

export function layoutNetwork(given: NetworkLayoutInput, name: NetworkLayoutName): NetworkLayout {
  const input = name === "tall" ? { ...given, areas: sharedInMiddle(given) } : given;
  const spec = NETWORK_LAYOUTS[name];
  const { width, face, gap, bead, beadRing, margin } = spec;
  const slot = face + gap;
  const half = face / 2;

  const areaIndex = new Map(input.areas.map((area, index) => [area.id, index]));
  const projectArea = new Map(input.projects.map((project) => [project.id, project.areaId]));
  const relative = spec.centers(input.areas.length);
  const centreX = width / 2;
  const centers = relative.map((point) => ({ x: centreX + point.x, y: point.y }));
  const mean = centers.reduce((sum, point) => ({ x: sum.x + point.x / centers.length, y: sum.y + point.y / centers.length }), {
    x: 0,
    y: 0
  });

  const outward = centers.map((point) => {
    const dx = point.x - mean.x;
    const dy = point.y - mean.y;
    return Math.hypot(dx, dy) < 1 ? -Math.PI / 2 : Math.atan2(dy, dx);
  });

  const labelBelow = centers.map(() => true);
  const labels: Box[] = centers.map((point, index) => {
    const offset = beadRing + bead + spec.label.gap + spec.label.height / 2;
    return { x: point.x, y: point.y + (labelBelow[index] ? offset : -offset), w: spec.label.width, h: spec.label.height };
  });

  const zoneOf = new Map<string, number[]>();
  const directOf = new Map<string, number[]>();
  for (const person of input.people) {
    const zone = new Set<number>();
    for (const projectId of person.projectIds) {
      const areaId = projectArea.get(projectId);
      const index = areaId === undefined ? undefined : areaIndex.get(areaId);
      if (index !== undefined) zone.add(index);
    }
    const direct = new Set<number>();
    for (const areaId of person.areaIds ?? []) {
      const index = areaIndex.get(areaId);
      if (index !== undefined && !zone.has(index)) direct.add(index);
    }
    directOf.set(person.id, [...direct].sort((a, b) => a - b));
    zoneOf.set(person.id, [...new Set([...zone, ...direct])].sort((a, b) => a - b));
  }

  const membersOf = new Map<string, string[]>();
  for (const person of input.people) {
    for (const projectId of person.projectIds) {
      const list = membersOf.get(projectId);
      if (list) list.push(person.id);
      else membersOf.set(projectId, [person.id]);
    }
  }

  const zoneCentre = (zone: readonly number[]): NetworkPoint => {
    const points = zone.map((index) => centers[index]!);
    return points.reduce((sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }), { x: 0, y: 0 });
  };

  const projectPoint = new Map<string, NetworkPoint>();
  const placedProjects: PlacedProject[] = [];
  const beadStep = (bead * 2 + Math.max(20, gap * 2.4)) / beadRing;

  const arcOf = (index: number) => {
    const labelAngle = labelBelow[index] ? Math.PI / 2 : -Math.PI / 2;
    const keepOut = Math.min(0.62, Math.asin(Math.min(1, spec.label.width / 2 / (beadRing + spec.label.gap + spec.label.height))) * 0.7);
    return { start: labelAngle + keepOut, end: labelAngle + TAU - keepOut };
  };
  const fitAngle = (angle: number, start: number, end: number) => {
    let value = wrap(angle - start) + start;
    if (value > end) value = Math.abs(value - end) < Math.abs(value - TAU - start) ? end : start;
    return value;
  };
  const assignBeads = (areaId: string, index: number, wanted: { project: { id: string }; angle: number; order: number }[]) => {
    const centre = centers[index]!;
    const { start, end } = arcOf(index);
    const groups = new Map<string, typeof wanted>();
    for (const entry of wanted) {
      const key = entry.angle.toFixed(3);
      const list = groups.get(key);
      if (list) list.push(entry);
      else groups.set(key, [entry]);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      list.forEach((entry, position) => {
        entry.angle += (position - (list.length - 1) / 2) * beadStep;
      });
    }
    wanted.sort((a, b) => a.angle - b.angle || a.order - b.order);
    const angles = spread(
      wanted.map((entry) => entry.angle),
      beadStep,
      start,
      end
    );
    wanted.forEach((entry, position) => {
      const angle = angles[position]!;
      const point = { x: centre.x + Math.cos(angle) * beadRing, y: centre.y + Math.sin(angle) * beadRing };
      projectPoint.set(entry.project.id, point);
      const existing = placedProjects.find((placed) => placed.id === entry.project.id);
      if (existing) {
        existing.x = point.x;
        existing.y = point.y;
      } else placedProjects.push({ id: entry.project.id, areaId, x: point.x, y: point.y });
    });
  };

  input.areas.forEach((area, index) => {
    const centre = centers[index]!;
    const own = input.projects.filter((project) => project.areaId === area.id);
    const { start, end } = arcOf(index);

    const wanted = own.map((project, order) => {
      let vx = 0;
      let vy = 0;
      for (const personId of membersOf.get(project.id) ?? []) {
        const zone = zoneOf.get(personId) ?? [index];
        let angle: number;
        if (zone.length <= 1) angle = outward[index]!;
        else {
          const target = zoneCentre(zone);
          angle = Math.atan2(target.y - centre.y, target.x - centre.x);
        }
        vx += Math.cos(angle);
        vy += Math.sin(angle);
      }
      const angle = Math.hypot(vx, vy) < 1e-6 ? outward[index]! : Math.atan2(vy, vx);
      return { project, angle: fitAngle(angle, start, end), order };
    });
    assignBeads(area.id, index, wanted);
  });

  const keep = beadRing + bead + half + gap;
  const innerHalf = (width / 2 - margin - spec.gutter - (spec.team === "ring" ? face + gap * 2 : 0)) * spec.inner - half;
  const xMin = centreX - innerHalf;
  const xMax = centreX + innerHalf;
  const yMin = Math.min(...centers.map((point) => point.y)) - keep - slot * 6;
  const yMax = Math.max(...centers.map((point) => point.y)) + keep + slot * 6;
  const rowHeight = (slot * Math.sqrt(3)) / 2;

  const hasCentre = input.centreId !== undefined && input.people.some((person) => person.id === input.centreId);
  // The middle of the areas. Where an area stands on it (the phone's stack), the nearest point clear of that area.
  const middle = { ...mean };
  if (hasCentre) {
    const over = centers.find((centre) => distance(centre, mean) < keep + 1);
    if (over) {
      const away = distance(over, mean) < 1 ? Math.PI : Math.atan2(mean.y - over.y, mean.x - over.x);
      middle.x = Math.min(Math.max(over.x + Math.cos(away) * (keep + 1), xMin), xMax);
      middle.y = over.y + Math.sin(away) * (keep + 1);
    }
  }

  const slots: NetworkPoint[] = [];
  // With somebody in the middle, the lattice is laid out from their place, so the faces close round them evenly.
  const middleRow = Math.ceil((middle.y - yMin) / rowHeight);
  const firstRow = hasCentre ? middle.y - middleRow * rowHeight : yMin;
  const rows = Math.ceil((yMax - firstRow) / rowHeight);
  for (let row = 0; row <= rows; row += 1) {
    const y = firstRow + row * rowHeight;
    const offset = row % 2 === 0 ? 0 : slot / 2;
    const span = xMax - xMin;
    let count = Math.floor((span - offset) / slot);
    let lead = xMin + offset + (span - offset - count * slot) / 2;
    if (hasCentre) {
      const anchor = middle.x + (Math.abs(row - middleRow) % 2 === 0 ? 0 : slot / 2);
      lead = anchor - Math.floor((anchor - xMin) / slot + 1e-6) * slot;
      count = Math.floor((xMax - lead) / slot + 1e-6);
    }
    for (let column = 0; column <= count; column += 1) {
      const point = { x: lead + column * slot, y };
      if (centers.some((centre) => distance(point, centre) < keep)) continue;
      if (labels.some((box) => boxDistance(point, box) < half + gap / 2)) continue;
      slots.push(point);
    }
  }

  const nearestArea = (point: NetworkPoint, among: readonly number[]): number =>
    Math.min(...among.map((index) => distance(point, centers[index]!)));
  const allAreas = centers.map((_, index) => index);

  const order = input.people
    .map((person, position) => ({ person, position, zone: zoneOf.get(person.id) ?? [] }))
    .filter((entry) => entry.zone.length > 0)
    .sort(
      (a, b) =>
        b.zone.length - a.zone.length ||
        b.person.projectIds.length - a.person.projectIds.length ||
        (directOf.get(b.person.id)?.length ?? 0) - (directOf.get(a.person.id)?.length ?? 0) ||
        a.position - b.position
    );

  const taken = new Set<number>();
  const personPoint = new Map<string, NetworkPoint>();
  if (hasCentre) {
    personPoint.set(input.centreId!, middle);
    slots.forEach((point, index) => {
      if (distance(point, middle) < slot - 1) taken.add(index);
    });
  }
  for (const { person, zone } of order) {
    if (personPoint.has(person.id)) continue;
    const beads = [
      ...person.projectIds.map((id) => projectPoint.get(id)).filter((point): point is NetworkPoint => Boolean(point)),
      ...(directOf.get(person.id) ?? []).map((index) => centers[index]!)
    ];
    const centroid = beads.reduce((sum, point) => ({ x: sum.x + point.x / beads.length, y: sum.y + point.y / beads.length }), {
      x: 0,
      y: 0
    });
    let target = centroid;
    if (zone.length === 1) {
      const index = zone[0]!;
      const centre = centers[index]!;
      const length = Math.hypot(centroid.x - centre.x, centroid.y - centre.y);
      const angle = length < 1 ? outward[index]! : Math.atan2(centroid.y - centre.y, centroid.x - centre.x);
      target = { x: centre.x + Math.cos(angle) * (keep + slot * 0.3), y: centre.y + Math.sin(angle) * (keep + slot * 0.3) };
    }
    const others = allAreas.filter((index) => !zone.includes(index));
    let best = -1;
    let bestCost = Number.POSITIVE_INFINITY;
    slots.forEach((point, index) => {
      if (taken.has(index)) return;
      let cost = distance(point, target);
      for (const own of zone) {
        const centre = centers[own]!;
        const edge = { x: centre.x + ((point.x - centre.x) / Math.max(1, distance(point, centre))) * beadRing, y: centre.y + ((point.y - centre.y) / Math.max(1, distance(point, centre))) * beadRing };
        for (const box of labels) if (segmentBox(point, edge, box, 4)) cost += 420;
        centers.forEach((other, index) => {
          if (index !== own && segmentDisc(point, edge, other, spec.medallion + 6)) cost += 160;
        });
      }
      if (others.length > 0) {
        const mine = nearestArea(point, zone);
        const theirs = nearestArea(point, others);
        if (mine > theirs - slot * 0.5) cost += (mine - theirs + slot * 0.5) * 2.2;
      }
      if (cost < bestCost - 1e-9) {
        bestCost = cost;
        best = index;
      }
    });
    if (best < 0) continue;
    taken.add(best);
    personPoint.set(person.id, slots[best]!);
  }

  input.areas.forEach((area, index) => {
    const centre = centers[index]!;
    const { start, end } = arcOf(index);
    const wanted = input.projects
      .filter((project) => project.areaId === area.id)
      .map((project, order) => {
        const points = (membersOf.get(project.id) ?? []).map((id) => personPoint.get(id)).filter((point): point is NetworkPoint => Boolean(point));
        const current = projectPoint.get(project.id)!;
        const angle =
          points.length === 0
            ? Math.atan2(current.y - centre.y, current.x - centre.x)
            : Math.atan2(
                points.reduce((sum, point) => sum + point.y, 0) / points.length - centre.y,
                points.reduce((sum, point) => sum + point.x, 0) / points.length - centre.x
              );
        return { project, angle: fitAngle(angle, start, end), order };
      });
    assignBeads(area.id, index, wanted);
  });

  const placedPeople: PlacedPerson[] = input.people
    .map((person) => {
      const point = personPoint.get(person.id);
      return point ? { id: person.id, x: point.x, y: point.y } : null;
    })
    .filter((entry): entry is PlacedPerson => entry !== null);

  interface Obstacle {
    point: NetworkPoint;
    radius: number;
  }
  const obstacles: Obstacle[] = [
    ...centers.map((point) => ({ point, radius: beadRing + bead })),
    ...placedPeople.map((point) => ({ point, radius: half }))
  ];
  const clearance = (point: NetworkPoint): number => {
    let least = Number.POSITIVE_INFINITY;
    for (const obstacle of obstacles) least = Math.min(least, distance(point, obstacle.point) - obstacle.radius);
    for (const box of labels) least = Math.min(least, boxDistance(point, box));
    return least;
  };

  let minX = Math.min(...obstacles.map((o) => o.point.x - o.radius), ...labels.map((box) => box.x - box.w / 2));
  let maxX = Math.max(...obstacles.map((o) => o.point.x + o.radius), ...labels.map((box) => box.x + box.w / 2));
  let minY = Math.min(...obstacles.map((o) => o.point.y - o.radius), ...labels.map((box) => box.y - box.h / 2));
  let maxY = Math.max(...obstacles.map((o) => o.point.y + o.radius), ...labels.map((box) => box.y + box.h / 2));

  const team: PlacedPerson[] = [];
  let ringOf: ((move: (point: NetworkPoint) => NetworkPoint) => string) | null = null;
  let ringLabel: NetworkPoint | null = null;

  if (input.team.length > 0 && spec.team === "ring") {
    const cx = centreX;
    const cy = (minY + maxY) / 2;
    const a = width / 2 - margin - half;
    const lineRoom = gap * 1.5;
    let b = 0;
    for (const obstacle of obstacles) {
      const px = Math.abs(obstacle.point.x - cx) + obstacle.radius + lineRoom;
      const py = Math.abs(obstacle.point.y - cy) + obstacle.radius + lineRoom;
      const share = Math.min(0.999, (px / a) ** spec.ringPower);
      b = Math.max(b, py / (1 - share) ** (1 / spec.ringPower));
    }
    for (const box of labels) {
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const px = Math.abs(box.x + (sx * box.w) / 2 - cx) + lineRoom;
          const py = Math.abs(box.y + (sy * box.h) / 2 - cy) + lineRoom;
          const share = Math.min(0.999, (px / a) ** spec.ringPower);
          b = Math.max(b, py / (1 - share) ** (1 / spec.ringPower));
        }
      }
    }
    b = Math.max(b, maxY - cy + slot);
    const labelRoom = spec.label.width * 0.82;

    for (let attempt = 0; attempt < 16; attempt += 1) {
      const samples: NetworkPoint[] = [];
      for (let index = 0; index < RING_SAMPLES; index += 1) {
        const t = -Math.PI / 2 + (index / RING_SAMPLES) * TAU;
        const point = superellipse(a, b, spec.ringPower, t);
        samples.push({ x: cx + point.x, y: cy + point.y });
      }
      const lengths = [0];
      for (let index = 1; index <= RING_SAMPLES; index += 1) {
        lengths.push(lengths[index - 1]! + distance(samples[index - 1]!, samples[index % RING_SAMPLES]!));
      }
      const total = lengths[RING_SAMPLES]!;
      const open = samples.map((point, index) => {
        const along = lengths[index]!;
        const fromTop = Math.min(along, total - along);
        return fromTop > labelRoom / 2 + half + gap && clearance(point) >= half + gap;
      });
      const room = open.reduce((sum, ok, index) => sum + (ok ? lengths[index + 1]! - lengths[index]! : 0), 0);
      if (room / input.team.length < slot * 1.05 && attempt < 15) {
        b += slot * 0.6;
        continue;
      }
      const step = room / input.team.length;
      let walked = 0;
      let next = step / 2;
      for (let index = 0; index < RING_SAMPLES && team.length < input.team.length; index += 1) {
        if (!open[index]) continue;
        const piece = lengths[index + 1]! - lengths[index]!;
        while (walked + piece >= next && team.length < input.team.length) {
          const share = (next - walked) / piece;
          const from = samples[index]!;
          const to = samples[(index + 1) % RING_SAMPLES]!;
          team.push({ id: input.team[team.length]!.id, x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });
          next += step;
        }
        walked += piece;
      }
      const outline = samples.filter((_, index) => index % 6 === 0);
      ringOf = (move) =>
        `${outline
          .map(move)
          .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
          .join("")}Z`;
      ringLabel = samples[0]!;
      minY = Math.min(minY, cy - b - half - 6);
      maxY = Math.max(maxY, cy + b + half);
      minX = Math.min(minX, cx - a - half);
      maxX = Math.max(maxX, cx + a + half);
      break;
    }
  }

  if (input.team.length > 0 && spec.team === "bands") {
    const perRow = Math.max(1, Math.floor((width - margin * 2 - face) / slot) + 1);
    const top = Math.ceil(input.team.length / 2);
    const groups = [input.team.slice(0, top), input.team.slice(top)];
    const rowGap = (slot * Math.sqrt(3)) / 2;
    const placeBand = (members: readonly { id: string }[], edge: number, direction: -1 | 1) => {
      const rowsNeeded = Math.ceil(members.length / perRow);
      const even = Math.ceil(members.length / rowsNeeded);
      let cursor = 0;
      for (let row = 0; row < rowsNeeded; row += 1) {
        const count = Math.min(even, members.length - cursor);
        const y = edge + direction * (row * rowGap);
        const stagger = rowsNeeded > 1 ? (row % 2 === 0 ? -slot / 4 : slot / 4) : 0;
        const lead = centreX - ((count - 1) * slot) / 2 + stagger;
        for (let column = 0; column < count; column += 1) {
          team.push({ id: members[cursor]!.id, x: lead + column * slot, y });
          cursor += 1;
        }
      }
      return rowsNeeded;
    };
    const labelSpace = 34;
    const topEdge = minY - gap * 2.2 - half - (Math.ceil(groups[0]!.length / perRow) - 1) * rowGap;
    placeBand(groups[0]!, topEdge, 1);
    const bottomEdge = maxY + gap * 2.2 + half + (Math.ceil(groups[1]!.length / perRow) - 1) * rowGap;
    if (groups[1]!.length > 0) placeBand(groups[1]!, bottomEdge, -1);
    const left = margin + 3;
    const right = width - margin - 3;
    const upper = topEdge;
    const lower = groups[1]!.length > 0 ? bottomEdge : maxY + gap * 2;
    const corner = Math.min(70, (right - left) / 3);
    ringOf = (move) => {
      const y = (value: number) => move({ x: 0, y: value }).y;
      return (
        `M${round(centreX)} ${y(upper)}H${round(right - corner)}Q${round(right)} ${y(upper)} ${round(right)} ${y(upper + corner)}` +
        `V${y(lower - corner)}Q${round(right)} ${y(lower)} ${round(right - corner)} ${y(lower)}H${round(left + corner)}` +
        `Q${round(left)} ${y(lower)} ${round(left)} ${y(lower - corner)}V${y(upper + corner)}Q${round(left)} ${y(upper)} ${round(left + corner)} ${y(upper)}Z`
      );
    };
    ringLabel = { x: centreX, y: upper - half - labelSpace / 2 - 4 };
    minY = Math.min(minY, ringLabel.y - labelSpace / 2);
    maxY = Math.max(maxY, lower + half);
    minX = Math.min(minX, left);
    maxX = Math.max(maxX, right);
  }

  const top = Math.min(minY, ...centers.map((point) => point.y - spec.medallion)) - margin;
  const height = Math.ceil(Math.max(maxY, ...centers.map((point) => point.y + spec.medallion)) + margin - top);
  const shift = (point: NetworkPoint): NetworkPoint => ({ x: round(point.x), y: round(point.y - top) });

  const shiftedCentres = centers.map(shift);
  const areas: PlacedArea[] = input.areas.map((area, index) => {
    const box = labels[index]!;
    const below = labelBelow[index]!;
    return {
      id: area.id,
      ...shiftedCentres[index]!,
      label: { ...shift({ x: box.x, y: below ? box.y - box.h / 2 : box.y + box.h / 2 }), below }
    };
  });
  const projects = placedProjects.map((project) => ({ ...project, ...shift(project) }));
  const people = placedPeople.map((person) => ({ ...person, ...shift(person) }));
  const teamShifted = team.map((person) => ({ ...person, ...shift(person) }));
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const areaById = new Map(areas.map((area) => [area.id, area]));

  const shiftedLabels = labels.map((box) => ({ ...box, y: box.y - top }));
  const routeCost = (route: Route, personId: string, target: NetworkPoint): number => {
    let hits = 0;
    let length = 0;
    route.points.forEach((point, index) => {
      if (index > 0) length += distance(point, route.points[index - 1]!);
      if (distance(point, target) < bead + 3) return;
      for (const box of shiftedLabels) if (boxDistance(point, box) < 3) hits += 6;
      for (const centre of areas) if (distance(point, centre) < spec.medallion + 4) hits += 6;
      for (const other of people) if (other.id !== personId && distance(point, other) < half + 1) hits += 2;
      for (const other of teamShifted) if (distance(point, other) < half + 1) hits += 2;
    });
    return hits * 10 + length * 0.04 + route.bend * 30;
  };
  const BENDS = [0.14, -0.14, 0.3, -0.3, 0.5, -0.5, 0.8, -0.8];
  const threads: NetworkThread[] = [];
  for (const person of input.people) {
    const from = people.find((entry) => entry.id === person.id);
    if (!from) continue;
    for (const projectId of person.projectIds) {
      const to = projectById.get(projectId);
      const area = to ? areaById.get(to.areaId) : undefined;
      if (!to || !area) continue;
      const candidates = BENDS.map((amount) => bowRoute(from, to, area, amount));
      if (spec.gutter > 0 && Math.abs(to.y - from.y) > slot * 3) {
        candidates.push(gutterRoute(from, to, margin + spec.gutter / 2, slot));
        candidates.push(gutterRoute(from, to, width - margin - spec.gutter / 2, slot));
      }
      let best = candidates[0]!;
      let bestCost = routeCost(best, person.id, to);
      for (const candidate of candidates.slice(1)) {
        const cost = routeCost(candidate, person.id, to);
        if (cost < bestCost) {
          best = candidate;
          bestCost = cost;
        }
      }
      threads.push({ personId: person.id, projectId, d: best.d });
    }
  }

  const links: NetworkLink[] = [];
  const clearOfBeads = (area: PlacedArea, wanted: number): number => {
    const own = projects.filter((project) => project.areaId === area.id).map((project) => Math.atan2(project.y - area.y, project.x - area.x));
    const room = (bead * 2 + 8) / beadRing;
    const free = (angle: number) => own.every((taken) => Math.abs(wrap(angle - taken + Math.PI) - Math.PI) >= room);
    if (free(wanted)) return wanted;
    for (let step = 1; step <= 24; step += 1) {
      for (const sign of [1, -1]) {
        const angle = wanted + sign * step * (room / 3);
        if (free(angle)) return angle;
      }
    }
    return wanted;
  };
  for (const person of input.people) {
    const from = people.find((entry) => entry.id === person.id);
    if (!from) continue;
    for (const index of directOf.get(person.id) ?? []) {
      const area = areas[index]!;
      const angle = clearOfBeads(area, Math.atan2(from.y - area.y, from.x - area.x));
      const to = { x: area.x + Math.cos(angle) * beadRing, y: area.y + Math.sin(angle) * beadRing };
      const candidates = BENDS.map((amount) => bowRoute(from, to, area, amount));
      if (spec.gutter > 0 && Math.abs(to.y - from.y) > slot * 3) {
        candidates.push(gutterRoute(from, to, margin + spec.gutter / 2, slot));
        candidates.push(gutterRoute(from, to, width - margin - spec.gutter / 2, slot));
      }
      let best = candidates[0]!;
      let bestCost = routeCost(best, person.id, to);
      for (const candidate of candidates.slice(1)) {
        const cost = routeCost(candidate, person.id, to);
        if (cost < bestCost) {
          best = candidate;
          bestCost = cost;
        }
      }
      links.push({ personId: person.id, areaId: area.id, d: best.d });
    }
  }

  const spokes: NetworkSpoke[] = projects.map((project) => {
    const area = areaById.get(project.areaId)!;
    const angle = Math.atan2(project.y - area.y, project.x - area.x);
    const inner = spec.medallion + 3;
    const outer = beadRing - bead - 2;
    return {
      projectId: project.id,
      areaId: project.areaId,
      d: `M${round(area.x + Math.cos(angle) * inner)} ${round(area.y + Math.sin(angle) * inner)}L${round(area.x + Math.cos(angle) * outer)} ${round(area.y + Math.sin(angle) * outer)}`
    };
  });

  const rings = areas.map((area) => ({
    areaId: area.id,
    d: `M${round(area.x)} ${round(area.y - beadRing)}A${beadRing} ${beadRing} 0 1 1 ${round(area.x)} ${round(area.y + beadRing)}A${beadRing} ${beadRing} 0 1 1 ${round(area.x)} ${round(area.y - beadRing)}`
  }));

  const faces = [...people, ...teamShifted];
  let minGap = Number.POSITIVE_INFINITY;
  for (let i = 0; i < faces.length; i += 1) {
    for (let j = i + 1; j < faces.length; j += 1) minGap = Math.min(minGap, distance(faces[i]!, faces[j]!) - face);
  }

  return {
    name,
    width,
    height,
    medallion: spec.medallion,
    beadRing,
    bead,
    face,
    label: { width: spec.label.width, height: spec.label.height },
    areas,
    projects,
    people,
    team: teamShifted,
    ring: ringOf ? ringOf(shift) : null,
    ringLabel: ringLabel ? shift(ringLabel) : null,
    rings,
    spokes,
    threads,
    links,
    minGap: Number.isFinite(minGap) ? round(minGap) : face
  };
}

export function readingOrder(
  layout: NetworkLayout,
  keys: { area: (id: string) => string; project: (id: string) => string; person: (id: string) => string },
  rtl: boolean
): string[] {
  const band = layout.face * 1.2;
  const shown = (x: number) => (rtl ? layout.width - x : x);
  const entries = [
    ...layout.areas.map((area) => ({ key: keys.area(area.id), x: shown(area.x), y: area.y })),
    ...layout.projects.map((project) => ({ key: keys.project(project.id), x: shown(project.x), y: project.y })),
    ...layout.people.map((person) => ({ key: keys.person(person.id), x: shown(person.x), y: person.y })),
    ...layout.team.map((person) => ({ key: keys.person(person.id), x: shown(person.x), y: person.y }))
  ];
  return entries
    .sort((a, b) => {
      const rowA = Math.round(a.y / band);
      const rowB = Math.round(b.y / band);
      if (rowA !== rowB) return rowA - rowB;
      if (a.x !== b.x) return rtl ? b.x - a.x : a.x - b.x;
      return a.key.localeCompare(b.key);
    })
    .map((entry) => entry.key);
}
