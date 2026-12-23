/**
 * Static collision world: a set of axis-aligned boxes behind a uniform XZ grid.
 *
 * Pure data and arithmetic (no DOM, no Three.js) so the simulation runs headlessly. The queries
 * used by the player every tick (`collectBox` / `collectBounds`, `isBoxFree` / `isBoundsFree`)
 * never allocate: they write into a caller-owned array that is only ever grown, and use a
 * per-solid visit stamp instead of a Set to skip solids that span several grid cells. Only the
 * conveniences for occasional callers allocate: `queryBox` / `queryBounds` (an array cut down to
 * the result gives up its storage when the result is empty) and the hit record returned by
 * `raycast`.
 */
import type { AABB } from '../core/math';
import type { Solid } from './LevelTypes';

export interface RayHit {
  /** Distance along the (normalised) ray, metres. 0 when the ray starts inside a solid. */
  distance: number;
  solid: Solid;
  /** Unit normal of the face that was hit (axis-aligned, pointing back toward the ray origin). */
  normalX: number;
  normalY: number;
  normalZ: number;
}

/** Edge length of a grid cell. A rooftop is a few cells; the player hull touches at most four. */
const TARGET_CELL_SIZE = 8;
/** Upper bound on grid resolution; larger worlds get proportionally larger cells. */
const MAX_CELLS_PER_AXIS = 512;

export class CollisionWorld {
  readonly solids: readonly Solid[];

  private readonly cellSize: number;
  private readonly originX: number;
  private readonly originZ: number;
  private readonly limitX: number;
  private readonly limitZ: number;
  private readonly columns: number;
  private readonly rows: number;
  /** Compressed rows: the solids of cell c are cellItems[cellStart[c] .. cellStart[c + 1]). */
  private readonly cellStart: Int32Array;
  private readonly cellItems: Int32Array;
  /** visitStamp[i] === stamp means solid i was already looked at during the current query. */
  private readonly visitStamp: Int32Array;
  private stamp = 0;
  /** The box of the query in progress when it was given as six numbers (see `boxOf`). */
  private readonly queryScratch: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(solids: readonly Solid[]) {
    this.solids = solids;

    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (const solid of solids) {
      if (solid.minX < minX) minX = solid.minX;
      if (solid.minZ < minZ) minZ = solid.minZ;
      if (solid.maxX > maxX) maxX = solid.maxX;
      if (solid.maxZ > maxZ) maxZ = solid.maxZ;
    }
    if (solids.length === 0) {
      minX = minZ = 0;
      maxX = maxZ = 1;
    }

    let cellSize = TARGET_CELL_SIZE;
    while ((maxX - minX) / cellSize > MAX_CELLS_PER_AXIS || (maxZ - minZ) / cellSize > MAX_CELLS_PER_AXIS) {
      cellSize *= 2;
    }
    this.cellSize = cellSize;
    this.originX = Math.floor(minX / cellSize) * cellSize;
    this.originZ = Math.floor(minZ / cellSize) * cellSize;
    this.columns = Math.max(1, Math.floor((maxX - this.originX) / cellSize) + 1);
    this.rows = Math.max(1, Math.floor((maxZ - this.originZ) / cellSize) + 1);
    this.limitX = this.originX + this.columns * cellSize;
    this.limitZ = this.originZ + this.rows * cellSize;

    // Two passes: count the solids of every cell, then fill the packed item list.
    const cellCount = this.columns * this.rows;
    const counts = new Int32Array(cellCount + 1);
    for (const solid of solids) {
      const x0 = this.column(solid.minX);
      const x1 = this.column(solid.maxX);
      const z0 = this.row(solid.minZ);
      const z1 = this.row(solid.maxZ);
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) counts[z * this.columns + x + 1]++;
      }
    }
    for (let c = 0; c < cellCount; c++) counts[c + 1] += counts[c];
    this.cellStart = counts;
    this.cellItems = new Int32Array(counts[cellCount]);
    const cursor = counts.slice(0, cellCount);
    for (let i = 0; i < solids.length; i++) {
      const solid = solids[i];
      const x0 = this.column(solid.minX);
      const x1 = this.column(solid.maxX);
      const z0 = this.row(solid.minZ);
      const z1 = this.row(solid.maxZ);
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) this.cellItems[cursor[z * this.columns + x]++] = i;
      }
    }
    this.visitStamp = new Int32Array(solids.length);
  }

  /** True if the box strictly overlaps no solid (touching faces are free). */
  isBoxFree(box: AABB): boolean {
    const minX = box.minX;
    const minY = box.minY;
    const minZ = box.minZ;
    const maxX = box.maxX;
    const maxY = box.maxY;
    const maxZ = box.maxZ;
    if (maxX <= this.originX || minX >= this.limitX || maxZ <= this.originZ || minZ >= this.limitZ) return true;
    const x0 = this.column(minX);
    const x1 = this.column(maxX);
    const z0 = this.row(minZ);
    const z1 = this.row(maxZ);
    // No visit stamp here: testing a solid twice is cheaper than bookkeeping for a yes/no answer.
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const cell = z * this.columns + x;
        for (let k = this.cellStart[cell], end = this.cellStart[cell + 1]; k < end; k++) {
          const s = this.solids[this.cellItems[k]];
          if (minX < s.maxX && maxX > s.minX && minY < s.maxY && maxY > s.minY && minZ < s.maxZ && maxZ > s.minZ) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /**
   * Solids strictly overlapping the box. `out` is cleared, filled and returned; pass one wherever
   * the query runs often, because without it every call returns a new array.
   */
  queryBox(box: AABB, out: Solid[] = []): Solid[] {
    out.length = this.collectBox(box, out);
    return out;
  }

  /** Same as `isBoxFree`, with the box given as six numbers (no temporary object needed). */
  isBoundsFree(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    return this.isBoxFree(this.boxOf(minX, minY, minZ, maxX, maxY, maxZ));
  }

  /** Same as `queryBox`, with the box given as six numbers. `out` is cleared, filled and returned. */
  queryBounds(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Solid[],
  ): Solid[] {
    out.length = this.collectBox(this.boxOf(minX, minY, minZ, maxX, maxY, maxZ), out);
    return out;
  }

  /** Same as `collectBox`, with the box given as six numbers. */
  collectBounds(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Solid[],
  ): number {
    return this.collectBox(this.boxOf(minX, minY, minZ, maxX, maxY, maxZ), out);
  }

  /**
   * The six numbers as the one box the queries below read from. The forms that take six numbers
   * are thin enough to be compiled into their callers, so the numbers go straight into this box:
   * handed on as arguments of a real call, every one of them would become a heap number.
   */
  private boxOf(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB {
    const box = this.queryScratch;
    box.minX = minX;
    box.minY = minY;
    box.minZ = minZ;
    box.maxX = maxX;
    box.maxY = maxY;
    box.maxZ = maxZ;
    return box;
  }

  /**
   * The form of `queryBox` for per-tick use: writes the solids overlapping the box to
   * out[0 .. count) and returns the count. The array is only ever grown, never cleared: an array
   * whose length is set to 0 gives up its storage, and the next result would have to allocate it
   * again. Entries from `count` on are leftovers of earlier queries.
   */
  collectBox(box: AABB, out: Solid[]): number {
    const minX = box.minX;
    const minY = box.minY;
    const minZ = box.minZ;
    const maxX = box.maxX;
    const maxY = box.maxY;
    const maxZ = box.maxZ;
    if (maxX <= this.originX || minX >= this.limitX || maxZ <= this.originZ || minZ >= this.limitZ) return 0;
    const x0 = this.column(minX);
    const x1 = this.column(maxX);
    const z0 = this.row(minZ);
    const z1 = this.row(maxZ);
    const stamp = this.nextStamp();
    let count = 0;
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const cell = z * this.columns + x;
        for (let k = this.cellStart[cell], end = this.cellStart[cell + 1]; k < end; k++) {
          const index = this.cellItems[k];
          if (this.visitStamp[index] === stamp) continue;
          this.visitStamp[index] = stamp;
          const s = this.solids[index];
          if (minX < s.maxX && maxX > s.minX && minY < s.maxY && maxY > s.minY && minZ < s.maxZ && maxZ > s.minZ) {
            out[count++] = s;
          }
        }
      }
    }
    return count;
  }

  /** First solid containing the point (faces included), or null. */
  solidAtPoint(x: number, y: number, z: number): Solid | null {
    if (x < this.originX || x > this.limitX || z < this.originZ || z > this.limitZ) return null;
    const cell = this.row(z) * this.columns + this.column(x);
    for (let k = this.cellStart[cell], end = this.cellStart[cell + 1]; k < end; k++) {
      const s = this.solids[this.cellItems[k]];
      if (x >= s.minX && x <= s.maxX && y >= s.minY && y <= s.maxY && z >= s.minZ && z <= s.maxZ) return s;
    }
    return null;
  }

  /**
   * Nearest solid hit by a ray. The direction does not need to be normalised; `maxDistance` and
   * the returned distance are in metres. A ray that starts inside a solid reports distance 0 with
   * a normal opposing the ray along its dominant axis.
   */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDistance: number,
  ): RayHit | null {
    const length = Math.hypot(dx, dy, dz);
    if (!(length > 0) || !(maxDistance > 0)) return null;
    // An origin that is not a number defeats every comparison below, the exits of the cell walk
    // included: such a ray hits nothing.
    if (Number.isNaN(ox) || Number.isNaN(oy) || Number.isNaN(oz)) return null;
    dx /= length;
    dy /= length;
    dz /= length;

    // Clip the ray to the grid footprint so the cell walk starts and ends inside it.
    let tStart = 0;
    let tEnd = maxDistance;
    if (dx === 0) {
      if (ox < this.originX || ox > this.limitX) return null;
    } else {
      const a = (this.originX - ox) / dx;
      const b = (this.limitX - ox) / dx;
      tStart = Math.max(tStart, Math.min(a, b));
      tEnd = Math.min(tEnd, Math.max(a, b));
    }
    if (dz === 0) {
      if (oz < this.originZ || oz > this.limitZ) return null;
    } else {
      const a = (this.originZ - oz) / dz;
      const b = (this.limitZ - oz) / dz;
      tStart = Math.max(tStart, Math.min(a, b));
      tEnd = Math.min(tEnd, Math.max(a, b));
    }
    if (tStart > tEnd) return null;

    // Walk the grid cells along the ray (2D DDA), nearest first.
    let cellX = this.column(ox + dx * tStart);
    let cellZ = this.row(oz + dz * tStart);
    const stepX = dx > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;
    const deltaX = dx === 0 ? Infinity : this.cellSize / Math.abs(dx);
    const deltaZ = dz === 0 ? Infinity : this.cellSize / Math.abs(dz);
    let nextX = dx === 0 ? Infinity : (this.originX + (cellX + (dx > 0 ? 1 : 0)) * this.cellSize - ox) / dx;
    let nextZ = dz === 0 ? Infinity : (this.originZ + (cellZ + (dz > 0 ? 1 : 0)) * this.cellSize - oz) / dz;

    const stamp = this.nextStamp();
    let bestDistance = Infinity;
    let bestSolid: Solid | null = null;
    let bestAxis = 0;

    for (;;) {
      const cell = cellZ * this.columns + cellX;
      for (let k = this.cellStart[cell], end = this.cellStart[cell + 1]; k < end; k++) {
        const index = this.cellItems[k];
        if (this.visitStamp[index] === stamp) continue;
        this.visitStamp[index] = stamp;
        const s = this.solids[index];

        // Slab test: intersect the ray with the three pairs of planes, remembering the entry axis.
        let enter = -Infinity;
        let exit = Infinity;
        let axis = 0;
        if (dx === 0) {
          if (ox < s.minX || ox > s.maxX) continue;
        } else {
          const a = (s.minX - ox) / dx;
          const b = (s.maxX - ox) / dx;
          enter = Math.min(a, b);
          exit = Math.max(a, b);
        }
        if (dy === 0) {
          if (oy < s.minY || oy > s.maxY) continue;
        } else {
          const a = (s.minY - oy) / dy;
          const b = (s.maxY - oy) / dy;
          const near = Math.min(a, b);
          if (near > enter) {
            enter = near;
            axis = 1;
          }
          exit = Math.min(exit, Math.max(a, b));
        }
        if (dz === 0) {
          if (oz < s.minZ || oz > s.maxZ) continue;
        } else {
          const a = (s.minZ - oz) / dz;
          const b = (s.maxZ - oz) / dz;
          const near = Math.min(a, b);
          if (near > enter) {
            enter = near;
            axis = 2;
          }
          exit = Math.min(exit, Math.max(a, b));
        }
        if (enter > exit || exit < 0) continue;

        let distance = enter;
        if (enter < 0) {
          // The origin is inside this solid.
          distance = 0;
          const ax = Math.abs(dx);
          const ay = Math.abs(dy);
          const az = Math.abs(dz);
          axis = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2;
        }
        if (distance < bestDistance && distance <= maxDistance) {
          bestDistance = distance;
          bestSolid = s;
          bestAxis = axis;
        }
      }

      // A hit inside the part of the ray covered by this cell cannot be beaten by a later cell.
      const cellExit = Math.min(nextX, nextZ);
      if (bestDistance <= cellExit || cellExit > tEnd) break;
      if (nextX < nextZ) {
        cellX += stepX;
        nextX += deltaX;
        if (cellX < 0 || cellX >= this.columns) break;
      } else {
        cellZ += stepZ;
        nextZ += deltaZ;
        if (cellZ < 0 || cellZ >= this.rows) break;
      }
    }

    if (!bestSolid) return null;
    return {
      distance: bestDistance,
      solid: bestSolid,
      normalX: bestAxis === 0 ? (dx > 0 ? -1 : 1) : 0,
      normalY: bestAxis === 1 ? (dy > 0 ? -1 : 1) : 0,
      normalZ: bestAxis === 2 ? (dz > 0 ? -1 : 1) : 0,
    };
  }

  private column(x: number): number {
    const c = Math.floor((x - this.originX) / this.cellSize);
    return c < 0 ? 0 : c >= this.columns ? this.columns - 1 : c;
  }

  private row(z: number): number {
    const r = Math.floor((z - this.originZ) / this.cellSize);
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  private nextStamp(): number {
    this.stamp++;
    if (this.stamp === 0x7fffffff) {
      this.visitStamp.fill(0);
      this.stamp = 1;
    }
    return this.stamp;
  }
}
