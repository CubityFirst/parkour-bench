/**
 * Static collision world made of axis-aligned boxes.
 *
 * Pure TypeScript (no three.js, no DOM) so the whole simulation can run in
 * Node for the tests.
 *
 * A uniform grid over the XZ plane is used as broadphase: every collider is
 * listed in each cell its footprint touches, so a query only looks at the
 * handful of boxes around the queried region instead of the whole level.
 *
 * Overlap is STRICT everywhere in this file: two boxes that merely touch
 * (share a face, an edge or a corner) do not overlap. A player standing
 * exactly on a roof therefore does not "overlap" the roof.
 */
import type { LevelBox, Vec3Like } from '../core/types';

export interface Collider {
  readonly id: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly noWallRun: boolean;
  readonly noClimb: boolean;
  readonly box: LevelBox;
}

export interface RayHit {
  /** Distance from the ray origin to the hit point, in meters. */
  distance: number;
  point: Vec3Like;
  /** Outward normal of the face that was hit (unit length, axis aligned). */
  normal: Vec3Like;
  collider: Collider;
}

/** Preferred size of one broadphase cell, in meters. */
const PREFERRED_CELL_SIZE = 4;
/** The grid never has more cells than this per axis; the cell size grows instead. */
const MAX_CELLS_PER_AXIS = 256;

export class CollisionWorld {
  readonly colliders: readonly Collider[];

  private readonly originX: number;
  private readonly originZ: number;
  private readonly cellSize: number;
  private readonly columns: number;
  private readonly rows: number;
  /** Collider indices per cell (row-major), `null` for empty cells. */
  private readonly cells: (number[] | null)[];
  /** Per-collider marker of the last query that visited it (avoids duplicates). */
  private readonly visitStamp: Int32Array;
  private currentStamp = 0;

  /** Boxes with `collide === false` are visual only and are ignored. */
  constructor(boxes: readonly LevelBox[]) {
    const colliders: Collider[] = [];
    for (const box of boxes) {
      if (box.collide === false) continue;
      colliders.push({
        id: colliders.length,
        minX: Math.min(box.min[0], box.max[0]),
        minY: Math.min(box.min[1], box.max[1]),
        minZ: Math.min(box.min[2], box.max[2]),
        maxX: Math.max(box.min[0], box.max[0]),
        maxY: Math.max(box.min[1], box.max[1]),
        maxZ: Math.max(box.min[2], box.max[2]),
        noWallRun: box.noWallRun === true,
        noClimb: box.noClimb === true,
        box,
      });
    }
    this.colliders = colliders;
    this.visitStamp = new Int32Array(colliders.length);

    // Grid bounds = footprint of all colliders.
    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (const c of colliders) {
      if (c.minX < minX) minX = c.minX;
      if (c.minZ < minZ) minZ = c.minZ;
      if (c.maxX > maxX) maxX = c.maxX;
      if (c.maxZ > maxZ) maxZ = c.maxZ;
    }
    if (colliders.length === 0) {
      minX = minZ = 0;
      maxX = maxZ = 1;
    }
    const extent = Math.max(maxX - minX, maxZ - minZ, 1);
    this.cellSize = Math.max(PREFERRED_CELL_SIZE, extent / MAX_CELLS_PER_AXIS);
    this.originX = minX;
    this.originZ = minZ;
    this.columns = Math.max(1, Math.floor((maxX - minX) / this.cellSize) + 1);
    this.rows = Math.max(1, Math.floor((maxZ - minZ) / this.cellSize) + 1);
    this.cells = new Array<number[] | null>(this.columns * this.rows).fill(null);

    for (const c of colliders) {
      const col0 = this.columnOf(c.minX);
      const col1 = this.columnOf(c.maxX);
      const row0 = this.rowOf(c.minZ);
      const row1 = this.rowOf(c.maxZ);
      for (let row = row0; row <= row1; row++) {
        for (let col = col0; col <= col1; col++) {
          const index = row * this.columns + col;
          const cell = this.cells[index];
          if (cell) cell.push(c.id);
          else this.cells[index] = [c.id];
        }
      }
    }
  }

  /** True when the given box strictly overlaps at least one collider. */
  overlapsBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    if (this.isOutsideGrid(minX, minZ, maxX, maxZ)) return false;
    const col0 = this.columnOf(minX);
    const col1 = this.columnOf(maxX);
    const row0 = this.rowOf(minZ);
    const row1 = this.rowOf(maxZ);
    const colliders = this.colliders;
    for (let row = row0; row <= row1; row++) {
      for (let col = col0; col <= col1; col++) {
        const cell = this.cells[row * this.columns + col];
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = colliders[cell[i]!]!;
          if (c.minX < maxX && c.maxX > minX && c.minY < maxY && c.maxY > minY && c.minZ < maxZ && c.maxZ > minZ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Collects every collider that strictly overlaps the given box.
   * When `out` is given it is cleared and reused (no allocation).
   */
  queryBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[] = [],
  ): Collider[] {
    out.length = 0;
    if (this.isOutsideGrid(minX, minZ, maxX, maxZ)) return out;
    const col0 = this.columnOf(minX);
    const col1 = this.columnOf(maxX);
    const row0 = this.rowOf(minZ);
    const row1 = this.rowOf(maxZ);
    const colliders = this.colliders;
    const singleCell = col0 === col1 && row0 === row1;
    const stamp = singleCell ? 0 : this.nextStamp();
    for (let row = row0; row <= row1; row++) {
      for (let col = col0; col <= col1; col++) {
        const cell = this.cells[row * this.columns + col];
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const id = cell[i]!;
          if (!singleCell) {
            // A collider spanning several cells must only be reported once.
            if (this.visitStamp[id] === stamp) continue;
            this.visitStamp[id] = stamp;
          }
          const c = colliders[id]!;
          if (c.minX < maxX && c.maxX > minX && c.minY < maxY && c.maxY > minY && c.minZ < maxZ && c.maxZ > minZ) {
            out.push(c);
          }
        }
      }
    }
    return out;
  }

  /**
   * Casts a ray and returns the nearest hit within `maxDistance`, or null.
   * `direction` does not need to be normalized. A ray that starts inside a
   * collider reports that collider at distance 0 with the normal facing back
   * along the ray.
   */
  raycast(origin: Vec3Like, direction: Vec3Like, maxDistance: number): RayHit | null {
    const length = Math.hypot(direction.x, direction.y, direction.z);
    if (!(length > 0) || !(maxDistance > 0) || this.colliders.length === 0) return null;
    const dx = direction.x / length;
    const dy = direction.y / length;
    const dz = direction.z / length;

    // Clip the ray against the grid footprint so the traversal starts inside it.
    const gridMaxX = this.originX + this.columns * this.cellSize;
    const gridMaxZ = this.originZ + this.rows * this.cellSize;
    let tStart = 0;
    let tEnd = maxDistance;
    if (dx !== 0) {
      const t1 = (this.originX - origin.x) / dx;
      const t2 = (gridMaxX - origin.x) / dx;
      tStart = Math.max(tStart, Math.min(t1, t2));
      tEnd = Math.min(tEnd, Math.max(t1, t2));
    } else if (origin.x < this.originX || origin.x > gridMaxX) {
      return null;
    }
    if (dz !== 0) {
      const t1 = (this.originZ - origin.z) / dz;
      const t2 = (gridMaxZ - origin.z) / dz;
      tStart = Math.max(tStart, Math.min(t1, t2));
      tEnd = Math.min(tEnd, Math.max(t1, t2));
    } else if (origin.z < this.originZ || origin.z > gridMaxZ) {
      return null;
    }
    if (tStart > tEnd) return null;

    // Grid traversal (Amanatides & Woo) in the XZ plane.
    const startX = origin.x + dx * tStart;
    const startZ = origin.z + dz * tStart;
    let col = this.columnOf(startX);
    let row = this.rowOf(startZ);
    const stepCol = dx > 0 ? 1 : -1;
    const stepRow = dz > 0 ? 1 : -1;
    const tDeltaX = dx !== 0 ? this.cellSize / Math.abs(dx) : Infinity;
    const tDeltaZ = dz !== 0 ? this.cellSize / Math.abs(dz) : Infinity;
    const nextBoundaryX = this.originX + (col + (dx > 0 ? 1 : 0)) * this.cellSize;
    const nextBoundaryZ = this.originZ + (row + (dz > 0 ? 1 : 0)) * this.cellSize;
    let tMaxX = dx !== 0 ? tStart + (nextBoundaryX - startX) / dx : Infinity;
    let tMaxZ = dz !== 0 ? tStart + (nextBoundaryZ - startZ) / dz : Infinity;

    const stamp = this.nextStamp();
    const colliders = this.colliders;
    let bestDistance = Infinity;
    let bestCollider: Collider | null = null;
    let bestAxis = 0;

    while (col >= 0 && col < this.columns && row >= 0 && row < this.rows) {
      const cell = this.cells[row * this.columns + col];
      if (cell) {
        for (let i = 0; i < cell.length; i++) {
          const id = cell[i]!;
          if (this.visitStamp[id] === stamp) continue;
          this.visitStamp[id] = stamp;
          const c = colliders[id]!;

          // Slab test. `enter` is where the ray gets inside all three slabs.
          let enter = -Infinity;
          let exit = Infinity;
          let enterAxis = 0;
          let missed = false;
          for (let axis = 0; axis < 3; axis++) {
            const o = axis === 0 ? origin.x : axis === 1 ? origin.y : origin.z;
            const d = axis === 0 ? dx : axis === 1 ? dy : dz;
            const lo = axis === 0 ? c.minX : axis === 1 ? c.minY : c.minZ;
            const hi = axis === 0 ? c.maxX : axis === 1 ? c.maxY : c.maxZ;
            if (d === 0) {
              if (o <= lo || o >= hi) {
                missed = true;
                break;
              }
              continue;
            }
            const tA = (lo - o) / d;
            const tB = (hi - o) / d;
            const tNear = Math.min(tA, tB);
            const tFar = Math.max(tA, tB);
            if (tNear > enter) {
              enter = tNear;
              enterAxis = axis;
            }
            if (tFar < exit) exit = tFar;
            if (enter > exit) {
              missed = true;
              break;
            }
          }
          if (missed || exit < 0) continue;
          const distance = enter < 0 ? 0 : enter;
          if (distance > maxDistance || distance >= bestDistance) continue;
          bestDistance = distance;
          bestCollider = c;
          bestAxis = enter < 0 ? -1 : enterAxis;
        }
      }
      // The nearest hit is final once it lies before the end of this cell.
      const tCellExit = Math.min(tMaxX, tMaxZ);
      if (bestDistance <= tCellExit || tCellExit > tEnd) break;
      if (tMaxX < tMaxZ) {
        col += stepCol;
        tMaxX += tDeltaX;
      } else {
        row += stepRow;
        tMaxZ += tDeltaZ;
      }
    }

    if (!bestCollider) return null;
    const normal = { x: 0, y: 0, z: 0 };
    if (bestAxis === 0) normal.x = dx > 0 ? -1 : 1;
    else if (bestAxis === 1) normal.y = dy > 0 ? -1 : 1;
    else if (bestAxis === 2) normal.z = dz > 0 ? -1 : 1;
    else {
      normal.x = -dx;
      normal.y = -dy;
      normal.z = -dz;
    }
    return {
      distance: bestDistance,
      point: {
        x: origin.x + dx * bestDistance,
        y: origin.y + dy * bestDistance,
        z: origin.z + dz * bestDistance,
      },
      normal,
      collider: bestCollider,
    };
  }

  private columnOf(x: number): number {
    const col = Math.floor((x - this.originX) / this.cellSize);
    return col < 0 ? 0 : col >= this.columns ? this.columns - 1 : col;
  }

  private rowOf(z: number): number {
    const row = Math.floor((z - this.originZ) / this.cellSize);
    return row < 0 ? 0 : row >= this.rows ? this.rows - 1 : row;
  }

  private isOutsideGrid(minX: number, minZ: number, maxX: number, maxZ: number): boolean {
    return (
      maxX < this.originX ||
      maxZ < this.originZ ||
      minX > this.originX + this.columns * this.cellSize ||
      minZ > this.originZ + this.rows * this.cellSize
    );
  }

  private nextStamp(): number {
    this.currentStamp++;
    if (this.currentStamp >= 0x7fffffff) {
      this.visitStamp.fill(0);
      this.currentStamp = 1;
    }
    return this.currentStamp;
  }
}
