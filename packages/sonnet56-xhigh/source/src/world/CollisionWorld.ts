/**
 * The whole course is made of axis-aligned boxes. That keeps collision exact,
 * cheap and predictable: every query below is a box-overlap test against a
 * small spatial hash.
 */
export interface Solid {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Tall flat surfaces that can be wall run. */
  runnable: boolean;
  /** Surfaces that must never be climbed onto (for example slide ducts). */
  noMantle: boolean;
}

export type SolidInit = Omit<Solid, 'id' | 'runnable' | 'noMantle'> & {
  runnable?: boolean;
  noMantle?: boolean;
};

export const EPS = 1e-4;
const CELL = 10;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly cells = new Map<number, Solid[]>();
  private readonly stamps: number[] = [];
  private stamp = 0;

  add(init: SolidInit): Solid {
    const solid: Solid = {
      ...init,
      id: this.solids.length,
      runnable: init.runnable ?? false,
      noMantle: init.noMantle ?? false,
    };
    this.solids.push(solid);
    this.stamps.push(0);
    for (let cx = Math.floor(solid.minX / CELL); cx <= Math.floor(solid.maxX / CELL); cx++) {
      for (let cz = Math.floor(solid.minZ / CELL); cz <= Math.floor(solid.maxZ / CELL); cz++) {
        const key = cellKey(cx, cz);
        const list = this.cells.get(key);
        if (list) list.push(solid);
        else this.cells.set(key, [solid]);
      }
    }
    return solid;
  }

  /** All solids whose interior overlaps the given box. */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Solid[] = [],
  ): Solid[] {
    out.length = 0;
    this.stamp++;
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const list = this.cells.get(cellKey(cx, cz));
        if (!list) continue;
        for (const s of list) {
          if (this.stamps[s.id] === this.stamp) continue;
          this.stamps[s.id] = this.stamp;
          if (
            s.minX < maxX - EPS &&
            s.maxX > minX + EPS &&
            s.minY < maxY - EPS &&
            s.maxY > minY + EPS &&
            s.minZ < maxZ - EPS &&
            s.maxZ > minZ + EPS
          ) {
            out.push(s);
          }
        }
      }
    }
    return out;
  }

  /** The first solid that contains a point, if any. */
  solidAt(x: number, y: number, z: number): Solid | null {
    const list = this.cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return null;
    for (const s of list) {
      if (x > s.minX && x < s.maxX && y > s.minY && y < s.maxY && z > s.minZ && z < s.maxZ) return s;
    }
    return null;
  }
}

function cellKey(cx: number, cz: number): number {
  return (cx + 2048) * 4096 + (cz + 2048);
}
