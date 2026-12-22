/**
 * Collision world: a set of static axis-aligned boxes ("solids") in a uniform XZ grid.
 *
 * The whole game deliberately uses nothing but AABBs for collision. That keeps every
 * query exact and cheap, makes wall normals trivial (always axis aligned) and lets the
 * player controller reason about ledges, vault targets and wall-run surfaces without
 * a general purpose physics engine.
 *
 * The player is a vertical cylinder (see `PlayerPhysics.ts`), so most queries here are
 * "cylinder vs boxes".
 */

export const SolidFlags = {
  None: 0,
  /** Surface cannot be wall-run on (props, rails, small boxes). */
  NoWallRun: 1 << 0,
  /** Ledge cannot be mantled / vaulted (e.g. decorative thin geometry). */
  NoClimb: 1 << 1,
  /** Footsteps on this solid sound metallic. */
  Metal: 1 << 2,
  /** Footsteps on this solid sound like glass. */
  Glass: 1 << 3,
} as const;

export interface Solid {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
  id: number;
  /** Broad-phase de-duplication stamp (internal). */
  stamp: number;
}

export interface RayHit {
  dist: number;
  solid: Solid;
  /** Horizontal face normal that was hit. */
  nx: number;
  nz: number;
}

const CELL = 6;
const GRID_OFFSET = 4096;

function cellKey(ix: number, iz: number): number {
  return (ix + GRID_OFFSET) * 16384 + (iz + GRID_OFFSET);
}

/** Squared horizontal distance from a point to a solid's XZ footprint (0 when inside). */
export function footprintDist2(x: number, z: number, s: Solid): number {
  const dx = x < s.minX ? s.minX - x : x > s.maxX ? x - s.maxX : 0;
  const dz = z < s.minZ ? s.minZ - z : z > s.maxZ ? z - s.maxZ : 0;
  return dx * dx + dz * dz;
}

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly grid = new Map<number, Solid[]>();
  private stamp = 1;
  private finalized = false;
  private readonly scratch: Solid[] = [];

  add(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    flags: number = SolidFlags.None,
  ): Solid {
    if (!(maxX > minX && maxY > minY && maxZ > minZ)) {
      throw new Error(`Degenerate solid: ${[minX, minY, minZ, maxX, maxY, maxZ].join(', ')}`);
    }
    const solid: Solid = { minX, minY, minZ, maxX, maxY, maxZ, flags, id: this.solids.length, stamp: 0 };
    this.solids.push(solid);
    if (this.finalized) this.insert(solid);
    return solid;
  }

  /** Build the broad-phase grid. Solids added afterwards are inserted incrementally. */
  finalize(): void {
    this.grid.clear();
    for (const s of this.solids) this.insert(s);
    this.finalized = true;
  }

  private insert(s: Solid): void {
    const x0 = Math.floor(s.minX / CELL);
    const x1 = Math.floor(s.maxX / CELL);
    const z0 = Math.floor(s.minZ / CELL);
    const z1 = Math.floor(s.maxZ / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const key = cellKey(ix, iz);
        let cell = this.grid.get(key);
        if (!cell) {
          cell = [];
          this.grid.set(key, cell);
        }
        cell.push(s);
      }
    }
  }

  /** Collect every solid whose grid cells touch the XZ rectangle. `out` is cleared first. */
  query(minX: number, minZ: number, maxX: number, maxZ: number, out: Solid[]): Solid[] {
    out.length = 0;
    const stamp = ++this.stamp;
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const cell = this.grid.get(cellKey(ix, iz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const s = cell[i];
          if (s.stamp === stamp) continue;
          s.stamp = stamp;
          if (s.maxX < minX || s.minX > maxX || s.maxZ < minZ || s.minZ > maxZ) continue;
          out.push(s);
        }
      }
    }
    return out;
  }

  /**
   * Returns the first solid overlapping the vertical cylinder whose base centre is at
   * (x, y, z), or null when the space is free. `shrink` trims the test volume slightly so
   * resting contacts (standing on a floor, touching a wall) do not count as overlap.
   */
  overlapCylinder(x: number, y: number, z: number, radius: number, height: number, shrink = 1e-4): Solid | null {
    const r = radius - shrink;
    const list = this.query(x - r, z - r, x + r, z + r, this.scratch);
    const r2 = r * r;
    const lo = y + shrink;
    const hi = y + height - shrink;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.maxY <= lo || s.minY >= hi) continue;
      if (footprintDist2(x, z, s) < r2) return s;
    }
    return null;
  }

  cylinderFree(x: number, y: number, z: number, radius: number, height: number, shrink = 1e-4): boolean {
    return this.overlapCylinder(x, y, z, radius, height, shrink) === null;
  }

  /**
   * Highest walkable top underneath the cylinder footprint that lies within
   * [fromY - maxDrop, fromY + tolerance]. Returns null when there is nothing to stand on.
   */
  groundBelow(x: number, z: number, radius: number, fromY: number, maxDrop: number, tolerance = 1e-3): Solid | null {
    const list = this.query(x - radius, z - radius, x + radius, z + radius, this.scratch);
    const r2 = radius * radius;
    let best: Solid | null = null;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.maxY > fromY + tolerance || s.maxY < fromY - maxDrop) continue;
      if (footprintDist2(x, z, s) >= r2) continue;
      if (!best || s.maxY > best.maxY) best = s;
    }
    return best;
  }

  /**
   * Highest solid top at a single XZ point that is not above `maxY`.
   * Returns -Infinity when the point is over open air.
   */
  surfaceHeightAt(x: number, z: number, maxY: number): number {
    const list = this.query(x, z, x, z, this.scratch);
    let top = -Infinity;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      if (s.maxY <= maxY && s.maxY > top) top = s.maxY;
    }
    return top;
  }

  /** True when some solid at the XZ point occupies any part of the vertical span. */
  pointColumnBlocked(x: number, z: number, minY: number, maxY: number): boolean {
    const list = this.query(x, z, x, z, this.scratch);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      if (s.maxY > minY && s.minY < maxY) return true;
    }
    return false;
  }

  /**
   * Horizontal ray against the side faces of every solid overlapping the vertical band
   * [bandMinY, bandMaxY]. Used to find vault obstacles in front of the player.
   */
  raycastXZ(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    maxDist: number,
    bandMinY: number,
    bandMaxY: number,
  ): RayHit | null {
    const ex = ox + dx * maxDist;
    const ez = oz + dz * maxDist;
    const list = this.query(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez), this.scratch);
    let best: RayHit | null = null;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.maxY <= bandMinY || s.minY >= bandMaxY) continue;
      // Slab test in XZ.
      let tMin = 0;
      let tMax = maxDist;
      let nx = 0;
      let nz = 0;
      if (Math.abs(dx) < 1e-9) {
        if (ox < s.minX || ox > s.maxX) continue;
      } else {
        let t1 = (s.minX - ox) / dx;
        let t2 = (s.maxX - ox) / dx;
        let n = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          n = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          nx = n;
          nz = 0;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) continue;
      }
      if (Math.abs(dz) < 1e-9) {
        if (oz < s.minZ || oz > s.maxZ) continue;
      } else {
        let t1 = (s.minZ - oz) / dz;
        let t2 = (s.maxZ - oz) / dz;
        let n = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          n = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          nx = 0;
          nz = n;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) continue;
      }
      if (nx === 0 && nz === 0) continue; // ray starts inside the solid
      if (!best || tMin < best.dist) best = { dist: tMin, solid: s, nx, nz };
    }
    return best;
  }
}
