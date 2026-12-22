import type { BoxDef } from './types.ts';

/** Axis-aligned solid used by the physics. */
export interface Collider {
  id: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  runnable: boolean;
  /** Cannot be climbed: wall-run panels and ducts would otherwise be ladders past the course. */
  noGrab: boolean;
  /** 0 when the surface is not a springboard. */
  spring: number;
  /** Internal de-duplication marker for grid queries. */
  stamp: number;
}

/** Touching faces do not count as overlapping. */
const EPS = 1e-4;
const CELL = 8;

/**
 * Static world of axis-aligned boxes stored in a uniform grid over the XZ plane, so queries
 * stay cheap no matter how long the course is.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private readonly grid = new Map<number, Collider[]>();
  private queryStamp = 0;

  constructor(boxes: readonly BoxDef[]) {
    boxes.forEach((b, id) => {
      const c: Collider = {
        id,
        x0: b.min[0],
        y0: b.min[1],
        z0: b.min[2],
        x1: b.max[0],
        y1: b.max[1],
        z1: b.max[2],
        runnable: b.runnable === true,
        noGrab: b.runnable === true || b.style === 'duct-red' || b.style === 'duct-white',
        spring: b.spring ?? 0,
        stamp: 0,
      };
      this.colliders.push(c);
      for (let ix = cellOf(c.x0); ix <= cellOf(c.x1); ix++) {
        for (let iz = cellOf(c.z0); iz <= cellOf(c.z1); iz++) {
          const key = cellKey(ix, iz);
          let list = this.grid.get(key);
          if (!list) this.grid.set(key, (list = []));
          list.push(c);
        }
      }
    });
  }

  /** Every collider overlapping the given box. `out` is cleared and returned. */
  query(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, out: Collider[] = []): Collider[] {
    out.length = 0;
    const stamp = ++this.queryStamp;
    for (let ix = cellOf(x0); ix <= cellOf(x1); ix++) {
      for (let iz = cellOf(z0); iz <= cellOf(z1); iz++) {
        const list = this.grid.get(cellKey(ix, iz));
        if (!list) continue;
        for (const c of list) {
          if (c.stamp === stamp) continue;
          c.stamp = stamp;
          if (
            x0 < c.x1 - EPS &&
            x1 > c.x0 + EPS &&
            y0 < c.y1 - EPS &&
            y1 > c.y0 + EPS &&
            z0 < c.z1 - EPS &&
            z1 > c.z0 + EPS
          ) {
            out.push(c);
          }
        }
      }
    }
    return out;
  }

  /** Is a square-footprint body of the given size overlapping anything? */
  bodyBlocked(x: number, y: number, z: number, radius: number, height: number): boolean {
    return this.query(x - radius, y, z - radius, x + radius, y + height, z + radius, scratch).length > 0;
  }

  /** Highest surface under the footprint between `fromY - maxDrop` and `fromY`, or null. */
  groundBelow(x: number, z: number, fromY: number, radius: number, maxDrop: number): number | null {
    const hits = this.query(x - radius, fromY - maxDrop, z - radius, x + radius, fromY + 0.01, z + radius, scratch);
    let best: number | null = null;
    for (const c of hits) {
      if (c.y1 <= fromY + 0.01 && (best === null || c.y1 > best)) best = c.y1;
    }
    return best;
  }
}

const scratch: Collider[] = [];

const cellOf = (v: number): number => Math.floor(v / CELL);
const cellKey = (ix: number, iz: number): number => (ix + 2048) * 4096 + (iz + 2048);
