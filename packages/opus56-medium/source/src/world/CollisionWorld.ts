/** Axis-aligned solid. All playable geometry is made of these. */
export interface Collider {
  x0: number; y0: number; z0: number;
  x1: number; y1: number; z1: number;
  /** Leaving a ramp with a jump gives extra height. */
  ramp?: boolean;
  /** Stamp used to visit each box once per query. */
  mark?: number;
}

const CELL = 8;

/** Static AABB world with a uniform grid in plan as the broad phase. */
export class CollisionWorld {
  readonly colliders: Collider[];
  private readonly cells = new Map<number, Collider[]>();
  private stamp = 0;
  private readonly hits: Collider[] = [];

  constructor(colliders: Collider[]) {
    this.colliders = colliders;
    for (const c of colliders) {
      for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++) {
        for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) {
          const key = CollisionWorld.key(i, j);
          const cell = this.cells.get(key);
          if (cell) cell.push(c);
          else this.cells.set(key, [c]);
        }
      }
    }
  }

  private static key(i: number, j: number): number {
    return (i + 4096) * 8192 + (j + 4096);
  }

  /** Boxes overlapping the given volume. The array is reused by the next call. */
  query(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Collider[] {
    const out = this.hits;
    out.length = 0;
    const stamp = ++this.stamp;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const cell = this.cells.get(CollisionWorld.key(i, j));
        if (!cell) continue;
        for (const c of cell) {
          if (c.mark === stamp) continue;
          c.mark = stamp;
          if (c.x0 < x1 && c.x1 > x0 && c.y0 < y1 && c.y1 > y0 && c.z0 < z1 && c.z1 > z0) out.push(c);
        }
      }
    }
    return out;
  }

  /** Is an upright body of this size, standing at (x, y, z), free of solids? */
  isFree(x: number, y: number, z: number, radius: number, height: number): boolean {
    return this.query(x - radius, y, z - radius, x + radius, y + height, z + radius).length === 0;
  }
}
