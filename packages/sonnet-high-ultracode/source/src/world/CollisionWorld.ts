/**
 * Axis-aligned box collision world.
 *
 * Every solid thing in the level (roof slabs, walls, vents, ducts, ...) is an
 * AABB. Boxes are bucketed into a coarse XZ grid so a query only looks at the
 * handful of boxes near the player. This module has no rendering dependency so
 * it can be unit-tested headlessly.
 */

/** Faces of a box, named by outward normal. */
export type Face = '+x' | '-x' | '+z' | '-z';

export interface Box {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Vertical faces the player is allowed to wall-run on. */
  wallrun?: Face[];
  /** Free-form label, handy for debugging. */
  label?: string;
}

export type BoxInit = Omit<Box, 'id'>;

const CELL = 8;
const OFFSET = 2048;
const STRIDE = 4096;

function cellKey(cx: number, cz: number): number {
  return (cx + OFFSET) * STRIDE + (cz + OFFSET);
}

export class CollisionWorld {
  readonly boxes: Box[] = [];
  private readonly grid = new Map<number, Box[]>();
  /** Per-box stamp used to de-duplicate results of a multi-cell query. */
  private readonly stamps: number[] = [];
  private stamp = 0;

  add(init: BoxInit): Box {
    const box: Box = { ...init, id: this.boxes.length };
    this.boxes.push(box);
    this.stamps.push(0);
    const x0 = Math.floor(box.minX / CELL);
    const x1 = Math.floor(box.maxX / CELL);
    const z0 = Math.floor(box.minZ / CELL);
    const z1 = Math.floor(box.maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = cellKey(cx, cz);
        let list = this.grid.get(key);
        if (!list) {
          list = [];
          this.grid.set(key, list);
        }
        list.push(box);
      }
    }
    return box;
  }

  /**
   * Collect every box whose volume overlaps the query volume (strictly, with a
   * tiny epsilon so resting contact does not count as overlap).
   */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Box[],
  ): Box[] {
    out.length = 0;
    const EPS = 1e-4;
    this.stamp++;
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.grid.get(cellKey(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (this.stamps[b.id] === this.stamp) continue;
          this.stamps[b.id] = this.stamp;
          if (
            minX + EPS < b.maxX &&
            maxX - EPS > b.minX &&
            minY + EPS < b.maxY &&
            maxY - EPS > b.minY &&
            minZ + EPS < b.maxZ &&
            maxZ - EPS > b.minZ
          ) {
            out.push(b);
          }
        }
      }
    }
    return out;
  }

  private readonly scratch: Box[] = [];

  /** True if the volume overlaps any solid. */
  overlaps(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    return this.query(minX, minY, minZ, maxX, maxY, maxZ, this.scratch).length > 0;
  }

  /**
   * Highest solid surface at/below `fromY` under the XZ point (within `maxDrop`).
   * Returns -Infinity if nothing is found.
   */
  floorHeightAt(x: number, z: number, fromY: number, maxDrop: number, halfWidth = 0.1): number {
    const found = this.query(x - halfWidth, fromY - maxDrop, z - halfWidth, x + halfWidth, fromY + 0.001, z + halfWidth, this.scratch);
    let best = -Infinity;
    for (const b of found) {
      if (b.maxY <= fromY + 0.001 && b.maxY > best) best = b.maxY;
    }
    // Boxes that merely *contain* fromY count with their top as well.
    return best;
  }
}
