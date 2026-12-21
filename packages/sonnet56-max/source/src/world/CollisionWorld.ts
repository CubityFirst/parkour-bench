/**
 * Static collision geometry: axis-aligned boxes plus a few sloped "kicker"
 * ramps, bucketed into a horizontal grid so queries only touch nearby solids.
 *
 * Movement is resolved with swept tests (see `sweep`), so a fast body cannot
 * tunnel through a thin obstacle no matter how large a single step is.
 */

export const FLAG = {
  noWallRun: 1,
  noMantle: 2,
  noVault: 4,
} as const;

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface Solid extends AABB {
  flags: number;
  /** Query stamp used to avoid testing a solid twice. */
  mark: number;
}

export type RiseDirection = '+x' | '-x' | '+z' | '-z';

export interface Ramp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  topY: number;
  /** Direction in which the ramp climbs from baseY to topY. */
  rise: RiseDirection;
}

export interface SweepResult {
  moved: number;
  hit: Solid | null;
}

export type Axis = 0 | 1 | 2;

const MIN_KEYS = ['minX', 'minY', 'minZ'] as const;
const MAX_KEYS = ['maxX', 'maxY', 'maxZ'] as const;
const CELL = 8;
/** Contacts closer than this count as touching, not overlapping. */
const EPS = 1e-4;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  readonly ramps: Ramp[] = [];
  private readonly cells = new Map<number, Solid[]>();
  private stamp = 0;
  private readonly scratch: Solid[] = [];

  addBox(box: AABB, flags = 0): Solid {
    const solid: Solid = { ...box, flags, mark: 0 };
    this.solids.push(solid);
    for (let ix = Math.floor(box.minX / CELL); ix <= Math.floor(box.maxX / CELL); ix++) {
      for (let iz = Math.floor(box.minZ / CELL); iz <= Math.floor(box.maxZ / CELL); iz++) {
        const key = cellKey(ix, iz);
        const list = this.cells.get(key);
        if (list) list.push(solid);
        else this.cells.set(key, [solid]);
      }
    }
    return solid;
  }

  addRamp(ramp: Ramp): void {
    this.ramps.push(ramp);
  }

  /** Solids whose grid cells intersect the given horizontal rectangle. */
  query(minX: number, maxX: number, minZ: number, maxZ: number): Solid[] {
    const out = this.scratch;
    out.length = 0;
    this.stamp++;
    for (let ix = Math.floor(minX / CELL); ix <= Math.floor(maxX / CELL); ix++) {
      for (let iz = Math.floor(minZ / CELL); iz <= Math.floor(maxZ / CELL); iz++) {
        const list = this.cells.get(cellKey(ix, iz));
        if (!list) continue;
        for (const solid of list) {
          if (solid.mark === this.stamp) continue;
          solid.mark = this.stamp;
          out.push(solid);
        }
      }
    }
    return out;
  }

  /** First solid that overlaps the box, or null when the space is free. */
  overlap(box: AABB, ignore: Solid | null = null): Solid | null {
    for (const s of this.query(box.minX, box.maxX, box.minZ, box.maxZ)) {
      if (s === ignore) continue;
      if (
        box.maxX > s.minX + EPS &&
        box.minX < s.maxX - EPS &&
        box.maxY > s.minY + EPS &&
        box.minY < s.maxY - EPS &&
        box.maxZ > s.minZ + EPS &&
        box.minZ < s.maxZ - EPS
      ) {
        return s;
      }
    }
    return null;
  }

  /** Move the box along one axis and stop at the first face in the way. */
  sweep(box: AABB, axis: Axis, delta: number): SweepResult {
    if (delta === 0) return { moved: 0, hit: null };
    const lo = MIN_KEYS[axis];
    const hi = MAX_KEYS[axis];
    const a = ((axis + 1) % 3) as Axis;
    const b = ((axis + 2) % 3) as Axis;
    const reachX = axis === 0 ? Math.abs(delta) : 0;
    const reachZ = axis === 2 ? Math.abs(delta) : 0;
    let moved = delta;
    let hit: Solid | null = null;

    for (const s of this.query(box.minX - reachX, box.maxX + reachX, box.minZ - reachZ, box.maxZ + reachZ)) {
      if (box[MAX_KEYS[a]] <= s[MIN_KEYS[a]] + EPS || box[MIN_KEYS[a]] >= s[MAX_KEYS[a]] - EPS) continue;
      if (box[MAX_KEYS[b]] <= s[MIN_KEYS[b]] + EPS || box[MIN_KEYS[b]] >= s[MAX_KEYS[b]] - EPS) continue;
      if (delta > 0) {
        const gap = s[lo] - box[hi];
        if (gap >= -EPS && gap < moved) {
          moved = Math.max(0, gap);
          hit = s;
        }
      } else {
        const gap = s[hi] - box[lo];
        if (gap <= EPS && gap > moved) {
          moved = Math.min(0, gap);
          hit = s;
        }
      }
    }
    return { moved, hit };
  }

  /**
   * Height of the highest walkable surface under a square footprint, looking
   * from `fromY` down to `fromY - maxDrop`. Null when there is nothing there.
   */
  floorBelow(x: number, z: number, radius: number, fromY: number, maxDrop: number): number | null {
    let best: number | null = null;
    for (const s of this.query(x - radius, x + radius, z - radius, z + radius)) {
      if (x + radius <= s.minX + EPS || x - radius >= s.maxX - EPS) continue;
      if (z + radius <= s.minZ + EPS || z - radius >= s.maxZ - EPS) continue;
      if (s.maxY <= fromY + EPS && s.maxY >= fromY - maxDrop && (best === null || s.maxY > best)) {
        best = s.maxY;
      }
    }
    const ramp = this.rampAt(x, z);
    if (ramp && ramp.y <= fromY + EPS && ramp.y >= fromY - maxDrop && (best === null || ramp.y > best)) {
      best = ramp.y;
    }
    return best;
  }

  /** Surface height of the ramp under a point, if any. */
  rampAt(x: number, z: number): { y: number; ramp: Ramp } | null {
    for (const ramp of this.ramps) {
      if (x < ramp.minX || x > ramp.maxX || z < ramp.minZ || z > ramp.maxZ) continue;
      return { y: rampHeight(ramp, x, z), ramp };
    }
    return null;
  }
}

export function rampHeight(ramp: Ramp, x: number, z: number): number {
  let t: number;
  if (ramp.rise === '+x') t = (x - ramp.minX) / (ramp.maxX - ramp.minX);
  else if (ramp.rise === '-x') t = (ramp.maxX - x) / (ramp.maxX - ramp.minX);
  else if (ramp.rise === '+z') t = (z - ramp.minZ) / (ramp.maxZ - ramp.minZ);
  else t = (ramp.maxZ - z) / (ramp.maxZ - ramp.minZ);
  return ramp.baseY + (ramp.topY - ramp.baseY) * Math.min(1, Math.max(0, t));
}

/** Vertical speed a ramp gives a body moving across it at (vx, vz). */
export function rampLift(ramp: Ramp, vx: number, vz: number): number {
  const alongX = ramp.rise === '+x' || ramp.rise === '-x';
  const length = alongX ? ramp.maxX - ramp.minX : ramp.maxZ - ramp.minZ;
  const slope = (ramp.topY - ramp.baseY) / length;
  const sign = ramp.rise === '+x' || ramp.rise === '+z' ? 1 : -1;
  return Math.max(0, (alongX ? vx : vz) * sign * slope);
}

function cellKey(ix: number, iz: number): number {
  return (ix + 4096) * 8192 + (iz + 4096);
}
