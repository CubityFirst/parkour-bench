/**
 * Static collision world made of axis-aligned boxes.
 *
 * Everything the player can touch is an AABB, which keeps the collision code
 * tiny, exact and impossible to tunnel through. A uniform XZ grid is used as a
 * broadphase so queries only look at boxes near the player.
 */

/** Surface is never used for wall running (props, small units, railings). */
export const NO_WALLRUN = 1;
/** Surface can not be vaulted (masts, thin posts). */
export const NO_VAULT = 2;
/** Surface can not be mantled onto. */
export const NO_MANTLE = 4;

export interface Box {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
  id: number;
  /** Query stamp used to de-duplicate boxes that live in several grid cells. */
  stamp: number;
}

/** Minimal shape of a level collision box, see LevelTypes.Solid. */
interface SolidLike {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  flags: number;
}

const CELL = 8;
const EPS = 1e-5;

export class CollisionWorld {
  readonly boxes: Box[] = [];
  private readonly grid = new Map<number, Box[]>();
  private queryStamp = 0;
  private readonly scratch: Box[] = [];

  static fromSolids(solids: ReadonlyArray<SolidLike>): CollisionWorld {
    const world = new CollisionWorld();
    for (const s of solids) world.add(s.x0, s.y0, s.z0, s.x1, s.y1, s.z1, s.flags);
    return world;
  }

  add(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    flags = 0,
  ): Box {
    const box: Box = { minX, minY, minZ, maxX, maxY, maxZ, flags, id: this.boxes.length, stamp: 0 };
    this.boxes.push(box);
    const cx0 = Math.floor(minX / CELL);
    const cx1 = Math.floor(maxX / CELL);
    const cz0 = Math.floor(minZ / CELL);
    const cz1 = Math.floor(maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = cellKey(cx, cz);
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

  /** Collects every box whose bounds touch the given region (inclusive). */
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
    const stamp = ++this.queryStamp;
    const cx0 = Math.floor(minX / CELL);
    const cx1 = Math.floor(maxX / CELL);
    const cz0 = Math.floor(minZ / CELL);
    const cz1 = Math.floor(maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const cell = this.grid.get(cellKey(cx, cz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if (b.stamp === stamp) continue;
          b.stamp = stamp;
          if (
            b.maxX < minX ||
            b.minX > maxX ||
            b.maxY < minY ||
            b.minY > maxY ||
            b.maxZ < minZ ||
            b.minZ > maxZ
          ) {
            continue;
          }
          out.push(b);
        }
      }
    }
    return out;
  }

  /** True when the region strictly overlaps any solid box (touching does not count). */
  overlaps(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): boolean {
    const found = this.query(minX, minY, minZ, maxX, maxY, maxZ, this.scratch);
    for (let i = 0; i < found.length; i++) {
      const b = found[i];
      if (
        maxX > b.minX + EPS &&
        minX < b.maxX - EPS &&
        maxY > b.minY + EPS &&
        minY < b.maxY - EPS &&
        maxZ > b.minZ + EPS &&
        minZ < b.maxZ - EPS
      ) {
        return true;
      }
    }
    return false;
  }
}

function cellKey(cx: number, cz: number): number {
  return (cx + 4096) * 8192 + (cz + 4096);
}
