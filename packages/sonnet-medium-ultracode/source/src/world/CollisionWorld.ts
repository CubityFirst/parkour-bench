/**
 * CollisionWorld - tiny axis-aligned-box collision world.
 *
 * Everything solid in the level is an AABB. The player is an AABB too, so all
 * queries are box-vs-box. Movement is resolved with *swept* axis moves
 * (`sweep`), which cannot tunnel through geometry no matter how fast the player
 * travels or how thin the obstacle is.
 *
 * A uniform XZ grid keeps broad-phase queries cheap.
 */

export const EPS = 1e-4;

export interface Box {
  id: number;
  /** min corner [x, y, z] */
  lo: [number, number, number];
  /** max corner [x, y, z] */
  hi: [number, number, number];
  /** Surfaces the player may wall-run on (shown with red accents). */
  runnable: boolean;
  /** Free-form label, handy for debugging. */
  tag: string;
  /** internal: query de-duplication stamp */
  stamp: number;
}

export interface SweepResult {
  /** Signed distance the mover may travel along the axis (|dist| <= |delta|). */
  dist: number;
  /** Box that stopped the move, or null if the full delta was free. */
  hit: Box | null;
}

export interface RayHit {
  box: Box;
  /** Distance along the ray where the (expanded) box is entered. */
  tEnter: number;
  /** Distance along the ray where the (un-expanded) box is exited. */
  tExit: number;
}

const CELL = 8;

export class CollisionWorld {
  readonly boxes: Box[] = [];
  private grid = new Map<number, Box[]>();
  private stampCounter = 0;
  private scratch: Box[] = [];

  add(lo: [number, number, number], hi: [number, number, number], opts: { runnable?: boolean; tag?: string } = {}): Box {
    const box: Box = {
      id: this.boxes.length,
      lo: [Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1]), Math.min(lo[2], hi[2])],
      hi: [Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1]), Math.max(lo[2], hi[2])],
      runnable: !!opts.runnable,
      tag: opts.tag ?? '',
      stamp: 0,
    };
    this.boxes.push(box);
    const x0 = Math.floor(box.lo[0] / CELL), x1 = Math.floor(box.hi[0] / CELL);
    const z0 = Math.floor(box.lo[2] / CELL), z1 = Math.floor(box.hi[2] / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const key = ix * 100003 + iz;
        let cell = this.grid.get(key);
        if (!cell) { cell = []; this.grid.set(key, cell); }
        cell.push(box);
      }
    }
    return box;
  }

  /** Boxes whose XZ footprint touches the given region (superset of true overlaps). */
  query(minX: number, minZ: number, maxX: number, maxZ: number): Box[] {
    const out = this.scratch;
    out.length = 0;
    const stamp = ++this.stampCounter;
    const x0 = Math.floor(minX / CELL), x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL), z1 = Math.floor(maxZ / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const cell = this.grid.get(ix * 100003 + iz);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if (b.stamp !== stamp) { b.stamp = stamp; out.push(b); }
        }
      }
    }
    return out;
  }

  /** True if the AABB (strictly) overlaps any solid. */
  overlaps(lo: readonly number[], hi: readonly number[]): boolean {
    const cands = this.query(lo[0], lo[2], hi[0], hi[2]);
    for (let i = 0; i < cands.length; i++) {
      const b = cands[i];
      if (lo[0] < b.hi[0] - EPS && hi[0] > b.lo[0] + EPS &&
          lo[1] < b.hi[1] - EPS && hi[1] > b.lo[1] + EPS &&
          lo[2] < b.hi[2] - EPS && hi[2] > b.lo[2] + EPS) return true;
    }
    return false;
  }

  /**
   * Sweep an AABB along one axis (0=x, 1=y, 2=z) by `delta` and report how far
   * it can actually move. Boxes the mover already penetrates on this axis are
   * ignored so the mover can always back out of an overlap.
   */
  sweep(lo: readonly number[], hi: readonly number[], axis: 0 | 1 | 2, delta: number): SweepResult {
    if (delta === 0) return { dist: 0, hit: null };
    const a1 = axis === 0 ? 1 : 0;
    const a2 = axis === 2 ? 1 : 2;
    // Query region: AABB expanded by the move along the axis (XZ only needed for grid)
    let qMinX = lo[0], qMaxX = hi[0], qMinZ = lo[2], qMaxZ = hi[2];
    if (axis === 0) { if (delta > 0) qMaxX += delta; else qMinX += delta; }
    if (axis === 2) { if (delta > 0) qMaxZ += delta; else qMinZ += delta; }
    const cands = this.query(qMinX, qMinZ, qMaxX, qMaxZ);
    let allowed = Math.abs(delta);
    let hit: Box | null = null;
    for (let i = 0; i < cands.length; i++) {
      const b = cands[i];
      // must overlap on the two other axes
      if (!(lo[a1] < b.hi[a1] - EPS && hi[a1] > b.lo[a1] + EPS &&
            lo[a2] < b.hi[a2] - EPS && hi[a2] > b.lo[a2] + EPS)) continue;
      let gap: number;
      if (delta > 0) gap = b.lo[axis] - hi[axis];
      else gap = lo[axis] - b.hi[axis];
      if (gap < -EPS) continue; // already inside on this axis -> ignore
      if (gap < allowed) { allowed = gap < 0 ? 0 : gap; hit = b; }
    }
    return { dist: delta > 0 ? allowed : -allowed, hit };
  }

  /**
   * Horizontal ray (in XZ) against boxes that vertically intersect [yLo, yHi].
   * Boxes are expanded by `radius` for the entry test (a capsule-ish probe),
   * but `tExit` is measured against the real box so callers can read its depth.
   * Results are sorted by entry distance.
   */
  rayXZ(ox: number, oz: number, dx: number, dz: number, maxDist: number, radius: number, yLo: number, yHi: number): RayHit[] {
    const hits: RayHit[] = [];
    const cands = this.query(
      Math.min(ox, ox + dx * maxDist) - radius - 3, Math.min(oz, oz + dz * maxDist) - radius - 3,
      Math.max(ox, ox + dx * maxDist) + radius + 3, Math.max(oz, oz + dz * maxDist) + radius + 3);
    for (let i = 0; i < cands.length; i++) {
      const b = cands[i];
      if (b.hi[1] <= yLo || b.lo[1] >= yHi) continue;
      const e = rayBox2D(ox, oz, dx, dz, b.lo[0] - radius, b.lo[2] - radius, b.hi[0] + radius, b.hi[2] + radius);
      if (!e || e.tEnter > maxDist || e.tExit < 0) continue;
      const r = rayBox2D(ox, oz, dx, dz, b.lo[0], b.lo[2], b.hi[0], b.hi[2]);
      hits.push({ box: b, tEnter: Math.max(0, e.tEnter), tExit: r ? r.tExit : e.tExit });
    }
    hits.sort((p, q) => p.tEnter - q.tEnter);
    return hits;
  }
}

function rayBox2D(ox: number, oz: number, dx: number, dz: number, x0: number, z0: number, x1: number, z1: number): { tEnter: number; tExit: number } | null {
  let tMin = -Infinity, tMax = Infinity;
  if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) return null; }
  else {
    let t0 = (x0 - ox) / dx, t1 = (x1 - ox) / dx;
    if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
    tMin = Math.max(tMin, t0); tMax = Math.min(tMax, t1);
  }
  if (Math.abs(dz) < 1e-9) { if (oz < z0 || oz > z1) return null; }
  else {
    let t0 = (z0 - oz) / dz, t1 = (z1 - oz) / dz;
    if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
    tMin = Math.max(tMin, t0); tMax = Math.min(tMax, t1);
  }
  if (tMax < tMin) return null;
  return { tEnter: tMin, tExit: tMax };
}
