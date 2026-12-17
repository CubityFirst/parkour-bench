/**
 * Static collision world made of axis-aligned boxes.
 *
 * Pure number maths (no DOM, no Three.js) so it runs headlessly under Node.
 *
 * Everything is built on one exact primitive, `sweep`: move an AABB along a single
 * axis and return how far it can travel before touching something. Because the sweep
 * is exact along its axis, speed can never tunnel a box through geometry on that axis;
 * `move` additionally splits long displacements into short sub-steps so the
 * axis-separated path stays close to the true diagonal path.
 *
 * Contact convention: resting surfaces touch exactly (feet y === floor top). Overlap
 * tests are shrunk by EPS so touching boxes never count as overlapping.
 */
import type { BoxDef } from '../core/types';

/** Boxes must interpenetrate by more than this to count as overlapping. */
const EPS = 1e-5;
/** A box already penetrated deeper than this along the sweep axis is ignored (lets a body escape). */
const PENETRATION_TOLERANCE = 0.02;
/** Longest displacement handled in one axis-separated pass. */
const MAX_SUBSTEP = 0.2;

export interface Collider {
  readonly index: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** [minX, minY, minZ, maxX, maxY, maxZ] - same numbers, indexable by axis. */
  readonly b: Float64Array;
  /** Vertical faces may be wall-run on. */
  readonly wallRun: boolean;
  /** False only when the BoxDef explicitly says `vaultable: false`. */
  readonly vaultable: boolean;
  /** Ledges of this box cannot be mantled. */
  readonly noMantle: boolean;
  readonly def: BoxDef;
  /** Internal: de-duplication stamp for grid queries. */
  stamp: number;
}

/** Anything with a feet position; mutated in place by `move`. */
export interface MovablePosition {
  x: number;
  y: number;
  z: number;
}

/** Filled by `CollisionWorld.move`. hitX/Y/Z are the SIGN of the blocked direction (0 = not blocked). */
export class MoveResult {
  hitX = 0;
  hitY = 0;
  hitZ = 0;
  colliderX: Collider | null = null;
  colliderY: Collider | null = null;
  colliderZ: Collider | null = null;

  reset(): void {
    this.hitX = 0;
    this.hitY = 0;
    this.hitZ = 0;
    this.colliderX = null;
    this.colliderY = null;
    this.colliderZ = null;
  }
}

export class CollisionWorld {
  readonly colliders: Collider[] = [];

  /** Collider touched by the most recent sweep / probe / raycast (null = nothing). */
  hit: Collider | null = null;
  /** Raycast only: distance at which the ray leaves `hit`. */
  hitExit = 0;
  /** Raycast only: axis (0 = X, 1 = Y, 2 = Z) of the face that was entered. */
  hitAxis = 0;

  private readonly cellSize: number;
  private readonly originX: number;
  private readonly originZ: number;
  private readonly cellsX: number;
  private readonly cellsZ: number;
  private readonly cells: Collider[][];
  private stamp = 0;

  // Scratch (no allocations in queries).
  private readonly lo = new Float64Array(3);
  private readonly hi = new Float64Array(3);
  private cx0 = 0;
  private cx1 = -1;
  private cz0 = 0;
  private cz1 = -1;

  constructor(boxes: readonly BoxDef[], cellSize = 4) {
    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (const def of boxes) {
      if (def.collide === false) continue;
      const hx = Math.abs(def.size[0]) * 0.5;
      const hy = Math.abs(def.size[1]) * 0.5;
      const hz = Math.abs(def.size[2]) * 0.5;
      const b = new Float64Array(6);
      b[0] = def.center[0] - hx;
      b[1] = def.center[1] - hy;
      b[2] = def.center[2] - hz;
      b[3] = def.center[0] + hx;
      b[4] = def.center[1] + hy;
      b[5] = def.center[2] + hz;
      this.colliders.push({
        index: this.colliders.length,
        minX: b[0],
        minY: b[1],
        minZ: b[2],
        maxX: b[3],
        maxY: b[4],
        maxZ: b[5],
        b,
        wallRun: def.wallRun === true,
        vaultable: def.vaultable !== false,
        noMantle: def.noMantle === true,
        def,
        stamp: 0,
      });
      if (b[0] < minX) minX = b[0];
      if (b[2] < minZ) minZ = b[2];
      if (b[3] > maxX) maxX = b[3];
      if (b[5] > maxZ) maxZ = b[5];
    }

    if (this.colliders.length === 0) {
      minX = minZ = 0;
      maxX = maxZ = 1;
    }

    // Uniform XZ grid; grow the cell size if the world is huge so the table stays small.
    let size = Math.max(0.5, cellSize);
    const maxCells = 262144;
    while (Math.ceil((maxX - minX) / size + 1) * Math.ceil((maxZ - minZ) / size + 1) > maxCells) {
      size *= 2;
    }
    this.cellSize = size;
    this.originX = minX;
    this.originZ = minZ;
    this.cellsX = Math.max(1, Math.floor((maxX - minX) / size) + 1);
    this.cellsZ = Math.max(1, Math.floor((maxZ - minZ) / size) + 1);
    this.cells = new Array<Collider[]>(this.cellsX * this.cellsZ);
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];

    for (const c of this.colliders) {
      this.cellRange(c.minX, c.maxX, c.minZ, c.maxZ);
      for (let cz = this.cz0; cz <= this.cz1; cz++) {
        for (let cx = this.cx0; cx <= this.cx1; cx++) {
          this.cells[cz * this.cellsX + cx].push(c);
        }
      }
    }
  }

  /** Computes the (clamped) grid cell range covering an XZ rectangle into cx0..cz1. */
  private cellRange(minX: number, maxX: number, minZ: number, maxZ: number): void {
    const inv = 1 / this.cellSize;
    let a = Math.floor((minX - this.originX) * inv);
    let b = Math.floor((maxX - this.originX) * inv);
    this.cx0 = a < 0 ? 0 : a;
    this.cx1 = b >= this.cellsX ? this.cellsX - 1 : b;
    a = Math.floor((minZ - this.originZ) * inv);
    b = Math.floor((maxZ - this.originZ) * inv);
    this.cz0 = a < 0 ? 0 : a;
    this.cz1 = b >= this.cellsZ ? this.cellsZ - 1 : b;
  }

  /* ------------------------------------------------------------------ */
  /* Overlap queries                                                     */
  /* ------------------------------------------------------------------ */

  /** True when no collider overlaps the given AABB (touching does not count). */
  isFree(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    this.cellRange(minX, maxX, minZ, maxZ);
    const cells = this.cells;
    for (let cz = this.cz0; cz <= this.cz1; cz++) {
      for (let cx = this.cx0; cx <= this.cx1; cx++) {
        const list = cells[cz * this.cellsX + cx];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (
            maxX > c.minX + EPS &&
            minX < c.maxX - EPS &&
            maxY > c.minY + EPS &&
            minY < c.maxY - EPS &&
            maxZ > c.minZ + EPS &&
            minZ < c.maxZ - EPS
          ) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /** `isFree` for a player-shaped box given by its feet position. */
  isBodyFree(x: number, y: number, z: number, halfWidth: number, height: number): boolean {
    return this.isFree(x - halfWidth, y, z - halfWidth, x + halfWidth, y + height, z + halfWidth);
  }

  /** Collects every collider overlapping the AABB into `out` (cleared first). Returns the count. */
  queryAABB(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[],
  ): number {
    out.length = 0;
    const stamp = ++this.stamp;
    this.cellRange(minX, maxX, minZ, maxZ);
    const cells = this.cells;
    for (let cz = this.cz0; cz <= this.cz1; cz++) {
      for (let cx = this.cx0; cx <= this.cx1; cx++) {
        const list = cells[cz * this.cellsX + cx];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c.stamp === stamp) continue;
          c.stamp = stamp;
          if (
            maxX > c.minX + EPS &&
            minX < c.maxX - EPS &&
            maxY > c.minY + EPS &&
            minY < c.maxY - EPS &&
            maxZ > c.minZ + EPS &&
            minZ < c.maxZ - EPS
          ) {
            out.push(c);
          }
        }
      }
    }
    return out.length;
  }

  /* ------------------------------------------------------------------ */
  /* Sweeps                                                              */
  /* ------------------------------------------------------------------ */

  /**
   * Sweeps an AABB along one axis (0 = X, 1 = Y, 2 = Z) by the signed distance `dist`.
   * Returns the signed distance it can actually travel; `this.hit` is the blocking
   * collider or null when the full distance is free. The result can be very slightly
   * opposite to `dist` when the box started a hair inside a surface (it is pushed out).
   */
  sweep(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    axis: 0 | 1 | 2,
    dist: number,
  ): number {
    this.hit = null;
    if (dist === 0) return 0;
    const lo = this.lo;
    const hi = this.hi;
    lo[0] = minX;
    lo[1] = minY;
    lo[2] = minZ;
    hi[0] = maxX;
    hi[1] = maxY;
    hi[2] = maxZ;

    const positive = dist > 0;
    const a1 = (axis + 1) % 3;
    const a2 = (axis + 2) % 3;
    const lead = positive ? hi[axis] : lo[axis];

    // Grid range of the swept volume.
    let qMinX = minX;
    let qMaxX = maxX;
    let qMinZ = minZ;
    let qMaxZ = maxZ;
    if (axis === 0) {
      if (positive) qMaxX += dist;
      else qMinX += dist;
    } else if (axis === 2) {
      if (positive) qMaxZ += dist;
      else qMinZ += dist;
    }
    this.cellRange(qMinX, qMaxX, qMinZ, qMaxZ);

    const lo1 = lo[a1];
    const hi1 = hi[a1];
    const lo2 = lo[a2];
    const hi2 = hi[a2];
    let best = positive ? dist : -dist;
    let hit: Collider | null = null;
    const stamp = ++this.stamp;
    const cells = this.cells;
    for (let cz = this.cz0; cz <= this.cz1; cz++) {
      for (let cx = this.cx0; cx <= this.cx1; cx++) {
        const list = cells[cz * this.cellsX + cx];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c.stamp === stamp) continue;
          c.stamp = stamp;
          const b = c.b;
          if (hi1 <= b[a1] + EPS || lo1 >= b[a1 + 3] - EPS) continue;
          if (hi2 <= b[a2] + EPS || lo2 >= b[a2 + 3] - EPS) continue;
          const gap = positive ? b[axis] - lead : lead - b[axis + 3];
          if (gap < -PENETRATION_TOLERANCE) continue;
          if (gap < best) {
            best = gap;
            hit = c;
          }
        }
      }
    }
    this.hit = hit;
    return positive ? best : -best;
  }

  /**
   * Move-and-slide for a player box (feet position `pos`, half-width, height).
   * Axis-separated (X, then Z, then Y) and sub-stepped; an axis that gets blocked stops
   * for the rest of the call while the others keep sliding. `pos` is updated in place.
   */
  move(
    pos: MovablePosition,
    halfWidth: number,
    height: number,
    dx: number,
    dy: number,
    dz: number,
    out: MoveResult,
  ): void {
    out.reset();
    const ax = dx < 0 ? -dx : dx;
    const ay = dy < 0 ? -dy : dy;
    const az = dz < 0 ? -dz : dz;
    const longest = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
    if (longest === 0) return;
    const steps = longest > MAX_SUBSTEP ? Math.ceil(longest / MAX_SUBSTEP) : 1;
    const sx = dx / steps;
    const sy = dy / steps;
    const sz = dz / steps;
    const h = halfWidth;

    for (let i = 0; i < steps; i++) {
      if (sx !== 0 && out.hitX === 0) {
        pos.x += this.sweep(pos.x - h, pos.y, pos.z - h, pos.x + h, pos.y + height, pos.z + h, 0, sx);
        if (this.hit !== null) {
          out.hitX = sx > 0 ? 1 : -1;
          out.colliderX = this.hit;
        }
      }
      if (sz !== 0 && out.hitZ === 0) {
        pos.z += this.sweep(pos.x - h, pos.y, pos.z - h, pos.x + h, pos.y + height, pos.z + h, 2, sz);
        if (this.hit !== null) {
          out.hitZ = sz > 0 ? 1 : -1;
          out.colliderZ = this.hit;
        }
      }
      if (sy !== 0 && out.hitY === 0) {
        pos.y += this.sweep(pos.x - h, pos.y, pos.z - h, pos.x + h, pos.y + height, pos.z + h, 1, sy);
        if (this.hit !== null) {
          out.hitY = sy > 0 ? 1 : -1;
          out.colliderY = this.hit;
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Probes                                                              */
  /* ------------------------------------------------------------------ */

  /**
   * Downward ground probe under a feet position. Returns the distance to the ground
   * (0 when standing on it) or -1 when there is none within `maxDist`. `this.hit` = ground collider.
   */
  probeGround(x: number, y: number, z: number, halfWidth: number, maxDist: number): number {
    const d = this.sweep(x - halfWidth, y, z - halfWidth, x + halfWidth, y + 0.1, z + halfWidth, 1, -maxDist);
    if (this.hit === null) return -1;
    return d > 0 ? 0 : -d;
  }

  /**
   * Horizontal box probe: pushes the slab [y0, y1] of a player-sized box along +/-X
   * (axis 0) or +/-Z (axis 2). Returns the gap to the nearest face or -1 when nothing
   * is within `maxDist`. `this.hit` = the collider owning that face.
   */
  probeSide(
    x: number,
    y0: number,
    y1: number,
    z: number,
    halfWidth: number,
    axis: 0 | 2,
    sign: number,
    maxDist: number,
  ): number {
    const d = this.sweep(
      x - halfWidth,
      y0,
      z - halfWidth,
      x + halfWidth,
      y1,
      z + halfWidth,
      axis,
      sign >= 0 ? maxDist : -maxDist,
    );
    if (this.hit === null) return -1;
    const gap = d < 0 ? -d : d;
    // A slightly-penetrating start reports a tiny opposite-signed distance: treat as contact.
    return (d < 0) === (sign < 0) ? gap : 0;
  }

  /**
   * Ray cast against every collider. The direction must be normalised.
   * Returns the entry distance or -1. On a hit: `hit`, `hitExit` (distance at which the
   * ray leaves that collider) and `hitAxis` are set. Colliders containing the origin are ignored.
   */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number): number {
    this.hit = null;
    const ex = ox + dx * maxDist;
    const ez = oz + dz * maxDist;
    this.cellRange(ox < ex ? ox : ex, ox > ex ? ox : ex, oz < ez ? oz : ez, oz > ez ? oz : ez);
    const idx = dx !== 0 ? 1 / dx : Infinity;
    const idy = dy !== 0 ? 1 / dy : Infinity;
    const idz = dz !== 0 ? 1 / dz : Infinity;
    let best = maxDist;
    let hit: Collider | null = null;
    let bestExit = 0;
    let bestAxis = 0;
    const stamp = ++this.stamp;
    const cells = this.cells;
    for (let cz = this.cz0; cz <= this.cz1; cz++) {
      for (let cx = this.cx0; cx <= this.cx1; cx++) {
        const list = cells[cz * this.cellsX + cx];
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c.stamp === stamp) continue;
          c.stamp = stamp;
          let tNear = -Infinity;
          let tFar = Infinity;
          let axis = 0;
          // X slab
          if (dx === 0) {
            if (ox <= c.minX || ox >= c.maxX) continue;
          } else {
            let t0 = (c.minX - ox) * idx;
            let t1 = (c.maxX - ox) * idx;
            if (t0 > t1) {
              const t = t0;
              t0 = t1;
              t1 = t;
            }
            tNear = t0;
            tFar = t1;
          }
          // Y slab
          if (dy === 0) {
            if (oy <= c.minY || oy >= c.maxY) continue;
          } else {
            let t0 = (c.minY - oy) * idy;
            let t1 = (c.maxY - oy) * idy;
            if (t0 > t1) {
              const t = t0;
              t0 = t1;
              t1 = t;
            }
            if (t0 > tNear) {
              tNear = t0;
              axis = 1;
            }
            if (t1 < tFar) tFar = t1;
          }
          // Z slab
          if (dz === 0) {
            if (oz <= c.minZ || oz >= c.maxZ) continue;
          } else {
            let t0 = (c.minZ - oz) * idz;
            let t1 = (c.maxZ - oz) * idz;
            if (t0 > t1) {
              const t = t0;
              t0 = t1;
              t1 = t;
            }
            if (t0 > tNear) {
              tNear = t0;
              axis = 2;
            }
            if (t1 < tFar) tFar = t1;
          }
          if (tNear > tFar || tNear < 0 || tNear >= best) continue;
          best = tNear;
          bestExit = tFar;
          bestAxis = axis;
          hit = c;
        }
      }
    }
    this.hit = hit;
    if (hit === null) return -1;
    this.hitExit = bestExit;
    this.hitAxis = bestAxis;
    return best;
  }
}
