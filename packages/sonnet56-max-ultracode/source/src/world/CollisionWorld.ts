/**
 * Static collision world made of axis-aligned boxes, bucketed into a uniform XZ grid.
 * All queries treat boxes as open sets (touching is not overlapping), which lets the player rest flush
 * against floors and walls without jitter.
 */
import type { Solid } from './types.ts';

/** Contact tolerance. Smaller than anything visible, larger than floating point noise. */
export const EPS = 1e-4;

export interface RayHit {
  solid: Solid;
  /** Distance along the (normalised) ray where it enters the box. */
  distance: number;
  /** Distance where it leaves the box. */
  exit: number;
}

export class CollisionWorld {
  readonly solids: readonly Solid[];
  private readonly cellSize: number;
  private readonly cells = new Map<number, number[]>();
  private readonly visited: Uint32Array;
  private stamp = 0;

  constructor(solids: readonly Solid[], cellSize = 8) {
    this.solids = solids;
    this.cellSize = cellSize;
    this.visited = new Uint32Array(solids.length);
    solids.forEach((solid, index) => {
      this.forEachCell(solid.min.x, solid.min.z, solid.max.x, solid.max.z, (key) => {
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(index);
        else this.cells.set(key, [index]);
      });
    });
  }

  /** Every solid intersecting the given box. */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Solid[] {
    const out: Solid[] = [];
    const stamp = this.nextStamp();
    this.forEachCell(minX, minZ, maxX, maxZ, (key) => {
      const bucket = this.cells.get(key);
      if (!bucket) return;
      for (const index of bucket) {
        if (this.visited[index] === stamp) continue;
        this.visited[index] = stamp;
        const s = this.solids[index];
        if (
          minX < s.max.x - EPS &&
          maxX > s.min.x + EPS &&
          minY < s.max.y - EPS &&
          maxY > s.min.y + EPS &&
          minZ < s.max.z - EPS &&
          maxZ > s.min.z + EPS
        ) {
          out.push(s);
        }
      }
    });
    return out;
  }

  isBlocked(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    return this.query(minX, minY, minZ, maxX, maxY, maxZ).length > 0;
  }

  /** True if a point lies strictly inside any solid. */
  containsPoint(x: number, y: number, z: number): boolean {
    return this.isBlocked(x - EPS * 2, y - EPS * 2, z - EPS * 2, x + EPS * 2, y + EPS * 2, z + EPS * 2);
  }

  /**
   * Nearest box hit by a ray. `dir` must be normalised. Boxes that already contain the origin are
   * ignored: a ray starting inside something is never a meaningful parkour target.
   */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDistance: number,
    filter?: (solid: Solid) => boolean,
  ): RayHit | null {
    const ex = ox + dx * maxDistance;
    const ey = oy + dy * maxDistance;
    const ez = oz + dz * maxDistance;
    const candidates = this.query(
      Math.min(ox, ex) - 0.01,
      Math.min(oy, ey) - 0.01,
      Math.min(oz, ez) - 0.01,
      Math.max(ox, ex) + 0.01,
      Math.max(oy, ey) + 0.01,
      Math.max(oz, ez) + 0.01,
    );
    let best: RayHit | null = null;
    for (const solid of candidates) {
      if (filter && !filter(solid)) continue;
      const hit = rayBox(ox, oy, oz, dx, dy, dz, solid.min, solid.max);
      if (!hit || hit.enter < 0 || hit.enter > maxDistance) continue;
      if (!best || hit.enter < best.distance) best = { solid, distance: hit.enter, exit: hit.exit };
    }
    return best;
  }

  private nextStamp(): number {
    this.stamp += 1;
    if (this.stamp === 0xffffffff) {
      this.visited.fill(0);
      this.stamp = 1;
    }
    return this.stamp;
  }

  private forEachCell(
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    visit: (key: number) => void,
  ): void {
    const x0 = Math.floor(minX / this.cellSize);
    const x1 = Math.floor(maxX / this.cellSize);
    const z0 = Math.floor(minZ / this.cellSize);
    const z1 = Math.floor(maxZ / this.cellSize);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        visit((x + 2048) * 4096 + (z + 2048));
      }
    }
  }
}

/** Slab test. Returns entry and exit distances, or null when the ray misses the box. */
export function rayBox(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  min: { x: number; y: number; z: number },
  max: { x: number; y: number; z: number },
): { enter: number; exit: number } | null {
  let enter = -Infinity;
  let exit = Infinity;
  const axes: [number, number, number, number][] = [
    [ox, dx, min.x, max.x],
    [oy, dy, min.y, max.y],
    [oz, dz, min.z, max.z],
  ];
  for (const [o, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (o <= lo || o >= hi) return null;
      continue;
    }
    let t0 = (lo - o) / d;
    let t1 = (hi - o) / d;
    if (t0 > t1) [t0, t1] = [t1, t0];
    enter = Math.max(enter, t0);
    exit = Math.min(exit, t1);
    if (enter > exit) return null;
  }
  return { enter, exit };
}
