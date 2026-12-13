/**
 * CollisionWorld - static axis-aligned-box world with a uniform XZ grid broad phase.
 *
 * The player collider is an AABB, the world is a set of AABBs: everything reduces to
 * robust interval maths.
 *  - `sweep` moves a box along ONE axis and returns how far it can travel. Because it
 *    considers every solid in the whole swept volume it cannot tunnel, however fast the
 *    body moves. Moving X, then Z, then Y gives natural wall sliding.
 *  - `supportBelow` finds the floor under a footprint (ground detection / height above ground).
 *  - `raycast` is used by the parkour system (walls, ledges, vault obstacles).
 *  - `resolvePenetration` is a safety net after teleports / kinematic moves.
 *
 * No THREE dependency: it runs in Node for tests.
 */
import type { AABB, SolidBox } from '../types';

/** Gap kept between a body and the surface it stopped against (stops float jitter re-penetrating). */
export const SKIN = 0.0005;
/** Overlaps smaller than this count as "touching" (must be larger than SKIN). */
export const EPS = 0.002;

export interface RayHit {
  distance: number;
  x: number;
  y: number;
  z: number;
  /** Axis-aligned surface normal of the face that was hit. */
  nx: number;
  ny: number;
  nz: number;
  box: SolidBox | null;
}

export function createRayHit(): RayHit {
  return { distance: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, box: null };
}

export interface SupportHit {
  /** Height of the supporting surface. */
  y: number;
  box: SolidBox;
}

export class CollisionWorld {
  readonly solids: readonly SolidBox[];
  private readonly invCell: number;
  private readonly cells = new Map<number, number[]>();
  private readonly marks: Int32Array;
  private markId = 0;
  private readonly scratch: SolidBox[] = [];
  private readonly scratch2: SolidBox[] = [];

  constructor(solids: readonly SolidBox[], cellSize = 8) {
    this.solids = solids;
    this.invCell = 1 / cellSize;
    this.marks = new Int32Array(solids.length);
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      const ix0 = Math.floor(s.minX * this.invCell);
      const ix1 = Math.floor(s.maxX * this.invCell);
      const iz0 = Math.floor(s.minZ * this.invCell);
      const iz1 = Math.floor(s.maxZ * this.invCell);
      for (let ix = ix0; ix <= ix1; ix++) {
        for (let iz = iz0; iz <= iz1; iz++) {
          const key = cellKey(ix, iz);
          let list = this.cells.get(key);
          if (!list) {
            list = [];
            this.cells.set(key, list);
          }
          list.push(i);
        }
      }
    }
  }

  /**
   * Collect solids whose AABB overlaps the region (touching faces do not count).
   * `out` is cleared and returned.
   */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, out: SolidBox[]): SolidBox[] {
    out.length = 0;
    if (++this.markId >= 0x7fffffff) {
      this.marks.fill(0);
      this.markId = 1;
    }
    const id = this.markId;
    const ix0 = Math.floor(minX * this.invCell);
    const ix1 = Math.floor(maxX * this.invCell);
    const iz0 = Math.floor(minZ * this.invCell);
    const iz1 = Math.floor(maxZ * this.invCell);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = this.cells.get(cellKey(ix, iz));
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const idx = list[k];
          if (this.marks[idx] === id) continue;
          this.marks[idx] = id;
          const s = this.solids[idx];
          if (s.maxX > minX && s.minX < maxX && s.maxY > minY && s.minY < maxY && s.maxZ > minZ && s.minZ < maxZ) out.push(s);
        }
      }
    }
    return out;
  }

  /** True if no solid overlaps `b` by more than `tolerance` on every axis. */
  isFree(b: AABB, tolerance = EPS): boolean {
    const list = this.query(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ, this.scratch2);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (
        b.minX < s.maxX - tolerance &&
        b.maxX > s.minX + tolerance &&
        b.minY < s.maxY - tolerance &&
        b.maxY > s.minY + tolerance &&
        b.minZ < s.maxZ - tolerance &&
        b.maxZ > s.minZ + tolerance
      ) {
        return false;
      }
    }
    return true;
  }

  /** Is the point inside any solid? */
  isPointSolid(x: number, y: number, z: number): boolean {
    const list = this.query(x - 1e-4, y - 1e-4, z - 1e-4, x + 1e-4, y + 1e-4, z + 1e-4, this.scratch2);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (x > s.minX && x < s.maxX && y > s.minY && y < s.maxY && z > s.minZ && z < s.maxZ) return true;
    }
    return false;
  }

  /**
   * Sweep `b` along one axis (0 = X, 1 = Y, 2 = Z) by `delta`.
   * Returns the signed distance actually travelled (|result| <= |delta|); `b` is not modified.
   */
  sweep(axis: 0 | 1 | 2, b: AABB, delta: number): number {
    if (delta === 0) return 0;
    const pos = delta > 0;
    let minX = b.minX;
    let minY = b.minY;
    let minZ = b.minZ;
    let maxX = b.maxX;
    let maxY = b.maxY;
    let maxZ = b.maxZ;
    if (axis === 0) {
      if (pos) maxX += delta;
      else minX += delta;
    } else if (axis === 1) {
      if (pos) maxY += delta;
      else minY += delta;
    } else if (pos) maxZ += delta;
    else minZ += delta;

    const list = this.query(minX, minY, minZ, maxX, maxY, maxZ, this.scratch);
    let allowed = Math.abs(delta);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      // The box must overlap the body on the two axes we are NOT moving along.
      if (axis !== 0 && !(b.minX < s.maxX - EPS && b.maxX > s.minX + EPS)) continue;
      if (axis !== 1 && !(b.minY < s.maxY - EPS && b.maxY > s.minY + EPS)) continue;
      if (axis !== 2 && !(b.minZ < s.maxZ - EPS && b.maxZ > s.minZ + EPS)) continue;
      let gap: number;
      if (axis === 0) gap = pos ? s.minX - b.maxX : b.minX - s.maxX;
      else if (axis === 1) gap = pos ? s.minY - b.maxY : b.minY - s.maxY;
      else gap = pos ? s.minZ - b.maxZ : b.minZ - s.maxZ;
      // gap < -EPS: the solid is already (deeply) overlapping along this axis - ignore, depenetration handles it.
      if (gap < -EPS) continue;
      const room = Math.max(0, gap - SKIN);
      if (room < allowed) allowed = room;
    }
    return pos ? allowed : -allowed;
  }

  /**
   * Highest surface directly under the footprint of `b` whose top is within
   * [b.minY - maxDrop, b.minY + rise]. Returns null when there is nothing.
   */
  supportBelow(b: AABB, maxDrop: number, rise = EPS * 4, out?: { y: number; box: SolidBox | null }): SupportHit | null {
    const list = this.query(b.minX, b.minY - maxDrop - 1e-3, b.minZ, b.maxX, b.minY + rise, b.maxZ, this.scratch2);
    let bestY = -Infinity;
    let best: SolidBox | null = null;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!(b.minX < s.maxX - EPS && b.maxX > s.minX + EPS && b.minZ < s.maxZ - EPS && b.maxZ > s.minZ + EPS)) continue;
      const top = s.maxY;
      if (top > b.minY + rise || top < b.minY - maxDrop) continue;
      if (top > bestY) {
        bestY = top;
        best = s;
      }
    }
    if (!best) return null;
    if (out) {
      out.y = bestY;
      out.box = best;
    }
    return { y: bestY, box: best };
  }

  /**
   * Height of the highest solid top at (x, z) that is at or below `fromY` and no deeper than `maxDrop`.
   * Returns null when nothing is found. Uses a thin footprint (a point).
   */
  topAt(x: number, z: number, fromY: number, maxDrop: number): SupportHit | null {
    const list = this.query(x - 1e-4, fromY - maxDrop - 1e-3, z - 1e-4, x + 1e-4, fromY + 1e-4, z + 1e-4, this.scratch2);
    let bestY = -Infinity;
    let best: SolidBox | null = null;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!(x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ)) continue;
      const top = s.maxY;
      if (top > fromY + 1e-4 || top < fromY - maxDrop) continue;
      if (top > bestY) {
        bestY = top;
        best = s;
      }
    }
    return best ? { y: bestY, box: best } : null;
  }

  /**
   * Cast a ray (direction need not be normalised, but `maxDist` is in units of the direction length).
   * Boxes that contain the origin are ignored. Fills `out` and returns true on a hit.
   */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
    out: RayHit,
    filter?: (s: SolidBox) => boolean,
  ): boolean {
    const ex = ox + dx * maxDist;
    const ey = oy + dy * maxDist;
    const ez = oz + dz * maxDist;
    const pad = 1e-3;
    const list = this.query(
      Math.min(ox, ex) - pad,
      Math.min(oy, ey) - pad,
      Math.min(oz, ez) - pad,
      Math.max(ox, ex) + pad,
      Math.max(oy, ey) + pad,
      Math.max(oz, ez) + pad,
      this.scratch,
    );
    let best = maxDist;
    let hit: SolidBox | null = null;
    let bnx = 0;
    let bny = 0;
    let bnz = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (filter && !filter(s)) continue;
      let tmin = -Infinity;
      let tmax = Infinity;
      let nx = 0;
      let ny = 0;
      let nz = 0;
      // X slab
      if (dx !== 0) {
        const inv = 1 / dx;
        let t1 = (s.minX - ox) * inv;
        let t2 = (s.maxX - ox) * inv;
        let n = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          n = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          nx = n;
          ny = 0;
          nz = 0;
        }
        if (t2 < tmax) tmax = t2;
      } else if (ox <= s.minX || ox >= s.maxX) continue;
      // Y slab
      if (dy !== 0) {
        const inv = 1 / dy;
        let t1 = (s.minY - oy) * inv;
        let t2 = (s.maxY - oy) * inv;
        let n = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          n = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          nx = 0;
          ny = n;
          nz = 0;
        }
        if (t2 < tmax) tmax = t2;
      } else if (oy <= s.minY || oy >= s.maxY) continue;
      // Z slab
      if (dz !== 0) {
        const inv = 1 / dz;
        let t1 = (s.minZ - oz) * inv;
        let t2 = (s.maxZ - oz) * inv;
        let n = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          n = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          nx = 0;
          ny = 0;
          nz = n;
        }
        if (t2 < tmax) tmax = t2;
      } else if (oz <= s.minZ || oz >= s.maxZ) continue;

      if (tmax < tmin) continue;
      if (tmin < 0) continue; // origin inside the box or box behind the ray
      if (tmin < best) {
        best = tmin;
        hit = s;
        bnx = nx;
        bny = ny;
        bnz = nz;
      }
    }
    if (!hit) return false;
    out.distance = best;
    out.x = ox + dx * best;
    out.y = oy + dy * best;
    out.z = oz + dz * best;
    out.nx = bnx;
    out.ny = bny;
    out.nz = bnz;
    out.box = hit;
    return true;
  }

  /**
   * Push a box out of any solids it overlaps (smallest-axis push, a few iterations).
   * `p` holds the feet-centre position and is modified. Returns true if anything moved.
   */
  resolvePenetration(p: { x: number; y: number; z: number }, halfW: number, height: number): boolean {
    let moved = false;
    for (let iter = 0; iter < 6; iter++) {
      const minX = p.x - halfW;
      const maxX = p.x + halfW;
      const minZ = p.z - halfW;
      const maxZ = p.z + halfW;
      const minY = p.y;
      const maxY = p.y + height;
      const list = this.query(minX, minY, minZ, maxX, maxY, maxZ, this.scratch2);
      let worst: SolidBox | null = null;
      let worstDepth = EPS;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const ox = Math.min(maxX, s.maxX) - Math.max(minX, s.minX);
        const oy = Math.min(maxY, s.maxY) - Math.max(minY, s.minY);
        const oz = Math.min(maxZ, s.maxZ) - Math.max(minZ, s.minZ);
        const depth = Math.min(ox, oy, oz);
        if (depth > worstDepth) {
          worstDepth = depth;
          worst = s;
        }
      }
      if (!worst) break;
      const s = worst;
      // Candidate pushes (distance needed to clear the box in each direction).
      const pushes: [number, number, number, number][] = [
        [maxX - s.minX, -1, 0, 0],
        [s.maxX - minX, 1, 0, 0],
        [maxZ - s.minZ, 0, 0, -1],
        [s.maxZ - minZ, 0, 0, 1],
        [s.maxY - minY, 0, 1, 0],
        [maxY - s.minY, 0, -1, 0],
      ];
      // Prefer pushing UP (landing on top) unless it is far more expensive than sideways.
      let best = pushes[0];
      let bestCost = Infinity;
      for (const c of pushes) {
        const cost = c[0] + (c[2] === 1 ? -0.05 : 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = c;
        }
      }
      const d = best[0] + SKIN * 2;
      p.x += best[1] * d;
      p.y += best[2] * d;
      p.z += best[3] * d;
      moved = true;
    }
    return moved;
  }
}

function cellKey(ix: number, iz: number): number {
  // Levels are far smaller than +-32k cells; this packs the pair into one integer key.
  return (ix + 32768) * 65536 + (iz + 32768);
}
