/**
 * Static collision world made of axis-aligned boxes (AABBs).
 *
 * Every solid thing the player can touch is an AABB. This keeps collision exact,
 * fast and predictable:
 *  - a uniform grid on the XZ plane gives cheap broad-phase queries;
 *  - movement is resolved one axis at a time with *continuous* sweeps
 *    (see sweepAxis), so no speed can tunnel through geometry;
 *  - wall normals are always ±X or ±Z, which makes wall-run, vault and
 *    ledge detection simple and robust.
 *
 * Pure TypeScript (no Three.js / DOM), so the physics also runs in Node tests.
 */

export type Axis = 0 | 1 | 2;
export type Vec3T = [number, number, number];

export interface AABB {
  min: Vec3T;
  max: Vec3T;
}

/**
 * Bit flags that change how parkour detection treats a collider. Vaults and ledges need no
 * flag: any obstacle or ledge of the right size qualifies (see ParkourSystem.ts).
 */
export const SurfaceFlag = {
  None: 0,
  /**
   * Intended wall-run surface (marked red): it catches the runner from further away and only
   * has to cover the body. Other walls can be run on only if they rise well above the head.
   */
  WallRun: 1 << 0,
  /** Never start a wall-run on this collider (railings, masts, tanks, beams, gantry legs). */
  NoWallRun: 1 << 1,
  /** Never mantle or lip-step onto this collider (slide ducts: you must slide underneath; railings). */
  NoMantle: 1 << 2,
  /** Never vault this collider. */
  NoVault: 1 << 3,
} as const;

export interface Collider extends AABB {
  readonly id: number;
  flags: number;
  /** Debug label. */
  tag: string;
}

/** Small tolerance used for "touching vs overlapping" decisions. */
export const CONTACT_EPS = 1e-4;
const CELL_SIZE = 8;
const GRID_OFFSET = 4096;

function cellKey(ix: number, iz: number): number {
  return (ix + GRID_OFFSET) * 8192 + (iz + GRID_OFFSET);
}

/** Strict overlap of two boxes (touching faces do not count). */
export function boxesOverlap(a: AABB, b: AABB, eps = CONTACT_EPS): boolean {
  return (
    a.min[0] < b.max[0] - eps &&
    a.max[0] > b.min[0] + eps &&
    a.min[1] < b.max[1] - eps &&
    a.max[1] > b.min[1] + eps &&
    a.min[2] < b.max[2] - eps &&
    a.max[2] > b.min[2] + eps
  );
}

export function makeBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB {
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
}

/** Result object for sweeps (reused to avoid allocations). */
export interface SweepResult {
  /** Distance actually travelled along the axis (same sign as the request). */
  moved: number;
  /** First collider hit, or null when the full distance was travelled. */
  hit: Collider | null;
}

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private readonly grid = new Map<number, Collider[]>();
  private readonly stamps: number[] = [];
  private stamp = 0;

  add(box: AABB, flags: number = SurfaceFlag.None, tag = ''): Collider {
    if (box.min[0] > box.max[0] || box.min[1] > box.max[1] || box.min[2] > box.max[2]) {
      throw new Error(`Inverted collider box "${tag}"`);
    }
    const c: Collider = {
      id: this.colliders.length,
      min: [box.min[0], box.min[1], box.min[2]],
      max: [box.max[0], box.max[1], box.max[2]],
      flags,
      tag,
    };
    this.colliders.push(c);
    this.stamps.push(0);
    const x0 = Math.floor(c.min[0] / CELL_SIZE);
    const x1 = Math.floor(c.max[0] / CELL_SIZE);
    const z0 = Math.floor(c.min[2] / CELL_SIZE);
    const z1 = Math.floor(c.max[2] / CELL_SIZE);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const key = cellKey(ix, iz);
        let cell = this.grid.get(key);
        if (!cell) {
          cell = [];
          this.grid.set(key, cell);
        }
        cell.push(c);
      }
    }
    return c;
  }

  /**
   * Collects colliders whose boxes intersect (or touch) the query region.
   * `out` is cleared and returned.
   */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[],
  ): Collider[] {
    out.length = 0;
    this.stamp++;
    const x0 = Math.floor(minX / CELL_SIZE);
    const x1 = Math.floor(maxX / CELL_SIZE);
    const z0 = Math.floor(minZ / CELL_SIZE);
    const z1 = Math.floor(maxZ / CELL_SIZE);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const cell = this.grid.get(cellKey(ix, iz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (this.stamps[c.id] === this.stamp) continue;
          this.stamps[c.id] = this.stamp;
          if (
            c.max[0] >= minX &&
            c.min[0] <= maxX &&
            c.max[1] >= minY &&
            c.min[1] <= maxY &&
            c.max[2] >= minZ &&
            c.min[2] <= maxZ
          ) {
            out.push(c);
          }
        }
      }
    }
    return out;
  }

  private readonly scratch: Collider[] = [];

  /** True if `box` strictly overlaps any collider other than `ignore`. */
  overlapsAny(box: AABB, eps = CONTACT_EPS, ignore: Collider | null = null): boolean {
    const list = this.query(box.min[0], box.min[1], box.min[2], box.max[0], box.max[1], box.max[2], this.scratch);
    for (let i = 0; i < list.length; i++) if (list[i] !== ignore && boxesOverlap(box, list[i], eps)) return true;
    return false;
  }

  /** Returns the first collider strictly overlapping `box`, or null. */
  firstOverlap(box: AABB, eps = CONTACT_EPS): Collider | null {
    const list = this.query(box.min[0], box.min[1], box.min[2], box.max[0], box.max[1], box.max[2], this.scratch);
    for (let i = 0; i < list.length; i++) if (boxesOverlap(box, list[i], eps)) return list[i];
    return null;
  }

  /**
   * Continuous sweep of `box` along one axis against `candidates`.
   * Only colliders overlapping the box on the two other axes can block it, and only
   * when they lie ahead in the direction of travel. Boxes already overlapping on the
   * sweep axis are ignored (depenetration handles those), so a sweep can never get stuck.
   * The box itself is NOT modified.
   */
  sweepAxis(box: AABB, axis: Axis, delta: number, candidates: readonly Collider[], out: SweepResult): SweepResult {
    out.moved = delta;
    out.hit = null;
    if (delta === 0) return out;
    const a1 = axis === 0 ? 1 : 0;
    const a2 = axis === 2 ? 1 : 2;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (box.min[a1] >= c.max[a1] - CONTACT_EPS || box.max[a1] <= c.min[a1] + CONTACT_EPS) continue;
      if (box.min[a2] >= c.max[a2] - CONTACT_EPS || box.max[a2] <= c.min[a2] + CONTACT_EPS) continue;
      if (delta > 0) {
        if (c.min[axis] >= box.max[axis] - CONTACT_EPS) {
          const dist = Math.max(0, c.min[axis] - box.max[axis]);
          if (dist < out.moved) {
            out.moved = dist;
            out.hit = c;
          }
        }
      } else if (c.max[axis] <= box.min[axis] + CONTACT_EPS) {
        const dist = Math.min(0, c.max[axis] - box.min[axis]);
        if (dist > out.moved) {
          out.moved = dist;
          out.hit = c;
        }
      }
    }
    return out;
  }

  /**
   * Height of the highest walkable top surface under the footprint
   * [x±halfW, z±halfW] between fromY (inclusive) and fromY - maxDrop.
   * Returns null when nothing is there.
   */
  floorBelow(x: number, z: number, halfW: number, fromY: number, maxDrop: number): number | null {
    const list = this.query(x - halfW, fromY - maxDrop, z - halfW, x + halfW, fromY + 0.001, z + halfW, this.scratch);
    let best: number | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.max[0] <= x - halfW + CONTACT_EPS || c.min[0] >= x + halfW - CONTACT_EPS) continue;
      if (c.max[2] <= z - halfW + CONTACT_EPS || c.min[2] >= z + halfW - CONTACT_EPS) continue;
      const top = c.max[1];
      if (top <= fromY + 0.001 && top >= fromY - maxDrop && (best === null || top > best)) best = top;
    }
    return best;
  }
}
