/**
 * CollisionWorld - static axis-aligned box world with a uniform XZ grid for fast queries.
 *
 * All level solids (roof slabs, parapets, vents, beams, walls ...) are registered here as
 * AABBs. Everything is axis aligned, which keeps the character collision simple and robust:
 * the player is also an AABB, and wall normals are always +-X or +-Z.
 */
import type { AABB } from '../types';

/** Tolerance used for "touching is not overlapping". */
export const EPS = 1e-4;

export interface SolidBox extends AABB {
  readonly id: number;
  /** Vertical side faces of this box can be wall-run on (they carry red "runner vision" paint). */
  readonly wallRun: boolean;
  /** Query de-duplication stamp (internal). */
  stamp: number;
}

const CELL = 8; // metres
const KEY_RANGE = 4096;

function cellKey(cx: number, cz: number): number {
  return (cx + KEY_RANGE / 2) * KEY_RANGE + (cz + KEY_RANGE / 2);
}

export class CollisionWorld {
  readonly boxes: SolidBox[] = [];
  private readonly grid = new Map<number, SolidBox[]>();
  private nextId = 1;
  private stampCounter = 0;

  /** Registers a solid box. min/max are normalised, so callers may pass them in any order. */
  add(a: AABB, opts: { wallRun?: boolean } = {}): SolidBox {
    const box: SolidBox = {
      id: this.nextId++,
      minX: Math.min(a.minX, a.maxX),
      maxX: Math.max(a.minX, a.maxX),
      minY: Math.min(a.minY, a.maxY),
      maxY: Math.max(a.minY, a.maxY),
      minZ: Math.min(a.minZ, a.maxZ),
      maxZ: Math.max(a.minZ, a.maxZ),
      wallRun: opts.wallRun === true,
      stamp: 0,
    };
    this.boxes.push(box);

    const cx0 = Math.floor(box.minX / CELL);
    const cx1 = Math.floor(box.maxX / CELL);
    const cz0 = Math.floor(box.minZ / CELL);
    const cz1 = Math.floor(box.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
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
   * Collects every box that strictly overlaps `q` (touching faces do not count) into `out`.
   * `out` is cleared first and returned for convenience.
   */
  query(q: AABB, out: SolidBox[]): SolidBox[] {
    out.length = 0;
    const stamp = ++this.stampCounter;
    const cx0 = Math.floor(q.minX / CELL);
    const cx1 = Math.floor(q.maxX / CELL);
    const cz0 = Math.floor(q.minZ / CELL);
    const cz1 = Math.floor(q.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = this.grid.get(cellKey(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.stamp === stamp) continue;
          b.stamp = stamp;
          if (
            q.minX < b.maxX - EPS &&
            q.maxX > b.minX + EPS &&
            q.minY < b.maxY - EPS &&
            q.maxY > b.minY + EPS &&
            q.minZ < b.maxZ - EPS &&
            q.maxZ > b.minZ + EPS
          ) {
            out.push(b);
          }
        }
      }
    }
    return out;
  }

  private readonly scratch: SolidBox[] = [];

  /** True when no solid overlaps the box. */
  isFree(q: AABB): boolean {
    return this.query(q, this.scratch).length === 0;
  }

  /**
   * Height of the highest walkable surface under the XZ footprint of `q`, searching from
   * `fromY` downwards at most `maxDrop` metres. Returns null when nothing is found.
   */
  groundHeight(q: AABB, fromY: number, maxDrop: number): number | null {
    const probe: AABB = {
      minX: q.minX,
      maxX: q.maxX,
      minZ: q.minZ,
      maxZ: q.maxZ,
      minY: fromY - maxDrop,
      maxY: fromY + EPS * 4,
    };
    const hits = this.query(probe, this.scratch);
    let best: number | null = null;
    for (let i = 0; i < hits.length; i++) {
      const top = hits[i].maxY;
      if (top <= fromY + EPS * 2 && (best === null || top > best)) best = top;
    }
    return best;
  }

  /** Lowest roof-ish surface in the world (used to derive the kill plane). */
  get lowestTop(): number {
    let lowest = Infinity;
    for (const b of this.boxes) lowest = Math.min(lowest, b.maxY);
    return lowest;
  }

  clear(): void {
    this.boxes.length = 0;
    this.grid.clear();
    this.nextId = 1;
  }
}
