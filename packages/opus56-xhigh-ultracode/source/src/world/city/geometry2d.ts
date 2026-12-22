/** Plan geometry on the street plane (x, z). Free of Three.js so the city plan can be checked in Node. */

export interface Point {
  x: number;
  z: number;
}

/** Oriented rectangle. Same yaw convention as Object3D.rotation.y: local +X = (cos, -sin), local +Z = (sin, cos). */
export interface Rect extends Point {
  w: number;
  d: number;
  yaw: number;
}

export function toWorld(frame: Point & { yaw: number }, lx: number, lz: number): Point {
  const cos = Math.cos(frame.yaw);
  const sin = Math.sin(frame.yaw);
  return { x: frame.x + lx * cos + lz * sin, z: frame.z - lx * sin + lz * cos };
}

export function toLocal(frame: Point & { yaw: number }, p: Point): Point {
  const cos = Math.cos(frame.yaw);
  const sin = Math.sin(frame.yaw);
  const dx = p.x - frame.x;
  const dz = p.z - frame.z;
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

/** Corners in order around the rectangle, optionally grown outwards. */
export function corners(r: Rect, grow = 0): Point[] {
  const hw = r.w / 2 + grow;
  const hd = r.d / 2 + grow;
  return [toWorld(r, -hw, hd), toWorld(r, hw, hd), toWorld(r, hw, -hd), toWorld(r, -hw, -hd)];
}

/** Separating-axis test. `margin` is the free distance that has to remain between the two. */
export function overlaps(a: Rect, b: Rect, margin = 0): boolean {
  const reach = (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + margin;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  if (dx * dx + dz * dz > reach * reach) return false;
  for (const [p, q] of [[a, b], [b, a]]) {
    const cos = Math.cos(p.yaw);
    const sin = Math.sin(p.yaw);
    const relCos = Math.abs(Math.cos(q.yaw - p.yaw));
    const relSin = Math.abs(Math.sin(q.yaw - p.yaw));
    const alongX = Math.abs(dx * cos - dz * sin);
    const alongZ = Math.abs(dx * sin + dz * cos);
    if (alongX > p.w / 2 + (q.w * relCos + q.d * relSin) / 2 + margin) return false;
    if (alongZ > p.d / 2 + (q.w * relSin + q.d * relCos) / 2 + margin) return false;
  }
  return true;
}

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSq)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}

/** Shortest distance from a rectangle to a segment; 0 if they touch. */
export function rectToSegment(r: Rect, a: Point, b: Point): number {
  const la = toLocal(r, a);
  const lb = toLocal(r, b);
  if (segmentHitsBox(la, lb, r.w / 2, r.d / 2)) return 0;
  let best = Math.min(pointToBox(la, r), pointToBox(lb, r));
  for (const sx of [-0.5, 0.5]) {
    for (const sz of [-0.5, 0.5]) best = Math.min(best, distanceToSegment({ x: sx * r.w, z: sz * r.d }, la, lb));
  }
  return best;
}

function pointToBox(p: Point, r: Rect): number {
  return Math.hypot(Math.max(0, Math.abs(p.x) - r.w / 2), Math.max(0, Math.abs(p.z) - r.d / 2));
}

function segmentHitsBox(a: Point, b: Point, hw: number, hd: number): boolean {
  return boxInterval(a, { x: b.x - a.x, z: b.z - a.z }, hw, hd, 1) !== null;
}

/** Parameter range in which the ray `from + t * dir` (0 <= t <= max) is inside a centred box. */
function boxInterval(from: Point, dir: Point, hw: number, hd: number, max: number): [number, number] | null {
  let t0 = 0;
  let t1 = max;
  for (const [p, d, h] of [[from.x, dir.x, hw], [from.z, dir.z, hd]]) {
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(p) > h) return null;
      continue;
    }
    const a = (-h - p) / d;
    const b = (h - p) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return null;
  }
  return [t0, t1];
}

/** Distance along a unit direction at which a ray enters the rectangle, or null if it misses. */
export function rayIntoRect(r: Rect, from: Point, dir: Point, max: number): number | null {
  const cos = Math.cos(r.yaw);
  const sin = Math.sin(r.yaw);
  const local = { x: dir.x * cos - dir.z * sin, z: dir.x * sin + dir.z * cos };
  return boxInterval(toLocal(r, from), local, r.w / 2, r.d / 2, max)?.[0] ?? null;
}

/** Convex hull (monotone chain). */
export function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  const half = (list: Point[]): Point[] => {
    const chain: Point[] = [];
    for (const p of list) {
      while (chain.length >= 2) {
        const a = chain[chain.length - 2];
        const b = chain[chain.length - 1];
        if ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x) > 0) break;
        chain.pop();
      }
      chain.push(p);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Part of a convex polygon that lies inside a rectangle (Sutherland-Hodgman). */
export function clipToRect(polygon: Point[], r: Rect): Point[] {
  let points = polygon.map((p) => toLocal(r, p));
  const planes: [keyof Point, number, number][] = [['x', 1, r.w / 2], ['x', -1, r.w / 2], ['z', 1, r.d / 2], ['z', -1, r.d / 2]];
  for (const [axis, sign, limit] of planes) {
    const next: Point[] = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const dp = limit - sign * p[axis];
      const dq = limit - sign * q[axis];
      if (dp >= 0) next.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        next.push({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t });
      }
    });
    points = next;
  }
  return points.map((p) => toWorld(r, p.x, p.z));
}

/** Open poly-line with arc-length access. */
export class Polyline {
  readonly length: number;
  private readonly distances: number[] = [0];

  constructor(readonly points: readonly Point[]) {
    for (let i = 1; i < points.length; i++) {
      const step = Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
      this.distances.push(this.distances[i - 1] + step);
    }
    this.length = this.distances[points.length - 1];
  }

  /** Point at a distance from the start, `side` metres to the right of the walking direction, and the heading there. */
  at(distance: number, side = 0): Point & { yaw: number } {
    const s = Math.min(this.length, Math.max(0, distance));
    let i = 1;
    let high = this.points.length - 1;
    while (i < high) {
      const mid = (i + high) >> 1;
      if (this.distances[mid] < s) i = mid + 1;
      else high = mid;
    }
    const a = this.points[i - 1];
    const b = this.points[i];
    const span = this.distances[i] - this.distances[i - 1] || 1;
    const t = (s - this.distances[i - 1]) / span;
    const dx = (b.x - a.x) / span;
    const dz = (b.z - a.z) / span;
    return { x: a.x + (b.x - a.x) * t - dz * side, z: a.z + (b.z - a.z) * t + dx * side, yaw: Math.atan2(-dx, -dz) };
  }

  /** Arc length of the point on the line that is closest to `p`. */
  project(p: Point): number {
    let best = Infinity;
    let along = 0;
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      const distance = distanceToSegment(p, a, b);
      if (distance >= best) continue;
      best = distance;
      const span = this.distances[i] - this.distances[i - 1] || 1;
      const t = ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (span * span);
      along = this.distances[i - 1] + Math.min(1, Math.max(0, t)) * span;
    }
    return along;
  }

  distanceTo(p: Point): number {
    let best = Infinity;
    for (let i = 1; i < this.points.length; i++) best = Math.min(best, distanceToSegment(p, this.points[i - 1], this.points[i]));
    return best;
  }

  distanceToRect(r: Rect): number {
    const reach = Math.hypot(r.w, r.d) / 2;
    let best = Infinity;
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      // Skip the exact test for segments that cannot beat the best result.
      if (distanceToSegment(r, a, b) - reach < best) best = Math.min(best, rectToSegment(r, a, b));
    }
    return best;
  }

  /** The same line, evenly resampled and rounded off by averaging over `radius` metres each way. */
  smoothed(step: number, radius: number): Polyline {
    const count = Math.ceil(this.length / step);
    const result: Point[] = [];
    for (let i = 0; i <= count; i++) {
      const s = (i / count) * this.length;
      // The window shrinks towards the ends, so the end points stay where they are.
      const reach = Math.min(radius, s, this.length - s);
      const sum = { x: 0, z: 0 };
      for (let k = -4; k <= 4; k++) {
        const p = this.at(s + (k / 4) * reach);
        sum.x += p.x / 9;
        sum.z += p.z / 9;
      }
      result.push(sum);
    }
    return new Polyline(result);
  }
}
