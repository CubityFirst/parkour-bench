/**
 * Static collision world made of axis-aligned boxes (and a few ramps).
 *
 * Everything the player can touch in the level is an AABB. That keeps collision
 * resolution exact and cheap, makes wall-run / vault / ledge queries simple face
 * tests, and avoids the "sticky slopes" and tunnelling problems of triangle soups.
 * A uniform XZ grid is used as a broadphase so queries only test nearby boxes.
 */

export type SurfaceKind = 'roof' | 'metal';

export interface ColliderFlags {
  /** Explicitly runnable (red wall-run panels). Tall walls are runnable anyway unless noWallRun. */
  wallRun?: boolean;
  /** Never wall-run on this box (glass, railings, ducts). */
  noWallRun?: boolean;
  /** Ledges of this box cannot be grabbed (round ducts / pipes). */
  noMantle?: boolean;
  /** Marked as a vault obstacle (red). Purely informative: any low box can be vaulted. */
  vault?: boolean;
  /** Footstep sound. */
  surface?: SurfaceKind;
}

export interface Box {
  readonly id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: ColliderFlags;
}

/** A wedge whose top surface rises linearly along one axis. */
export interface Ramp {
  readonly id: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Height of the low end. */
  baseY: number;
  /** Height gained from the low end to the high end. */
  rise: number;
  /** Axis along which the surface rises. */
  axis: 'x' | 'z';
  /** +1: rises toward +axis, -1: rises toward -axis. */
  dir: 1 | -1;
  flags: ColliderFlags;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

const CELL = 16;

export class CollisionWorld {
  readonly boxes: Box[] = [];
  readonly ramps: Ramp[] = [];
  private readonly grid = new Map<string, Box[]>();
  private nextId = 1;
  /** Query stamp used to de-duplicate boxes that live in several grid cells. */
  private stamp = 0;
  private readonly stamps = new Map<number, number>();

  addBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, flags: ColliderFlags = {}): Box {
    const box: Box = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      flags,
    };
    this.boxes.push(box);
    const x0 = Math.floor(box.minX / CELL);
    const x1 = Math.floor(box.maxX / CELL);
    const z0 = Math.floor(box.minZ / CELL);
    const z1 = Math.floor(box.maxZ / CELL);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const key = gx + ',' + gz;
        let cell = this.grid.get(key);
        if (!cell) {
          cell = [];
          this.grid.set(key, cell);
        }
        cell.push(box);
      }
    }
    return box;
  }

  addRamp(ramp: Omit<Ramp, 'id'>): Ramp {
    const r: Ramp = { ...ramp, id: this.nextId++ };
    this.ramps.push(r);
    return r;
  }

  /** Collects boxes whose bounds intersect the query AABB (strictly overlapping, with optional epsilon). */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, out: Box[], eps = 0): Box[] {
    out.length = 0;
    const stamp = ++this.stamp;
    const x0 = Math.floor((minX - eps) / CELL);
    const x1 = Math.floor((maxX + eps) / CELL);
    const z0 = Math.floor((minZ - eps) / CELL);
    const z1 = Math.floor((maxZ + eps) / CELL);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const cell = this.grid.get(gx + ',' + gz);
        if (!cell) continue;
        for (const b of cell) {
          if (this.stamps.get(b.id) === stamp) continue;
          this.stamps.set(b.id, stamp);
          if (
            b.maxX > minX - eps &&
            b.minX < maxX + eps &&
            b.maxY > minY - eps &&
            b.minY < maxY + eps &&
            b.maxZ > minZ - eps &&
            b.minZ < maxZ + eps
          ) {
            out.push(b);
          }
        }
      }
    }
    return out;
  }

  private readonly scratch: Box[] = [];

  /** True if the AABB overlaps any solid box (ramps excluded). */
  overlapsAny(a: AABB, shrink = 0.001): boolean {
    const hits = this.query(a.minX + shrink, a.minY + shrink, a.minZ + shrink, a.maxX - shrink, a.maxY - shrink, a.maxZ - shrink, this.scratch);
    return hits.length > 0;
  }

  /** Height of a ramp's surface at (x, z) or -Infinity when outside every ramp. */
  rampHeightAt(x: number, z: number): { height: number; ramp: Ramp | null } {
    let best = -Infinity;
    let bestRamp: Ramp | null = null;
    for (const r of this.ramps) {
      if (x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue;
      const h = rampSurface(r, x, z);
      if (h > best) {
        best = h;
        bestRamp = r;
      }
    }
    return { height: best, ramp: bestRamp };
  }

  /**
   * Highest walkable top (box top or ramp surface) under the footprint whose height is
   * within [fromY - maxDrop, fromY + maxRise]. Returns -Infinity when there is none.
   */
  groundHeight(minX: number, maxX: number, minZ: number, maxZ: number, fromY: number, maxDrop: number, maxRise: number): { height: number; box: Box | null; ramp: Ramp | null } {
    let best = -Infinity;
    let bestBox: Box | null = null;
    let bestRamp: Ramp | null = null;
    const hits = this.query(minX, fromY - maxDrop - 0.01, minZ, maxX, fromY + maxRise, maxZ, this.scratch);
    for (const b of hits) {
      if (b.maxY > fromY + maxRise || b.maxY < fromY - maxDrop) continue;
      if (b.maxY > best) {
        best = b.maxY;
        bestBox = b;
        bestRamp = null;
      }
    }
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const r = this.rampHeightAt(cx, cz);
    if (r.ramp && r.height <= fromY + maxRise && r.height >= fromY - maxDrop && r.height > best) {
      best = r.height;
      bestBox = null;
      bestRamp = r.ramp;
    }
    return { height: best, box: bestBox, ramp: bestRamp };
  }
}

/** Surface height of a ramp at a point (clamped to the ramp's extent). */
export function rampSurface(r: Ramp, x: number, z: number): number {
  let t: number;
  if (r.axis === 'x') {
    t = (Math.min(Math.max(x, r.minX), r.maxX) - r.minX) / (r.maxX - r.minX);
  } else {
    t = (Math.min(Math.max(z, r.minZ), r.maxZ) - r.minZ) / (r.maxZ - r.minZ);
  }
  if (r.dir < 0) t = 1 - t;
  return r.baseY + r.rise * t;
}
