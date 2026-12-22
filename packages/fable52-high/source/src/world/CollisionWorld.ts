/**
 * Static collision world made of axis-aligned boxes, indexed by a uniform XZ grid.
 * Everything the player can touch is a Collider; the level is authored so that
 * axis-aligned boxes are all we need, which keeps the solver simple and robust.
 */
export interface Collider {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Vertical faces of this box can be wall-run on. */
  wallRun: boolean;
  /** The top of this box can be vaulted over / climbed onto. */
  climb: boolean;
}

export type ColliderDef = Omit<Collider, 'id'>;

const CELL = 8;
const OFFSET = 2048; // keeps cell indices positive for hashing
const EPS = 1e-6;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private readonly grid = new Map<number, Collider[]>();
  private stamps: Uint32Array = new Uint32Array(0);
  private stamp = 0;

  constructor(defs: readonly ColliderDef[] = []) {
    for (const def of defs) this.add(def);
    this.stamps = new Uint32Array(this.colliders.length);
  }

  private add(def: ColliderDef): void {
    const collider: Collider = { ...def, id: this.colliders.length };
    this.colliders.push(collider);
    const x0 = Math.floor(collider.minX / CELL);
    const x1 = Math.floor(collider.maxX / CELL);
    const z0 = Math.floor(collider.minZ / CELL);
    const z1 = Math.floor(collider.maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = (cx + OFFSET) * 4096 + (cz + OFFSET);
        let cell = this.grid.get(key);
        if (!cell) {
          cell = [];
          this.grid.set(key, cell);
        }
        cell.push(collider);
      }
    }
  }

  /** Collects every collider whose XZ footprint may touch the given rectangle. */
  queryXZ(minX: number, minZ: number, maxX: number, maxZ: number, out: Collider[]): Collider[] {
    out.length = 0;
    this.stamp++;
    if (this.stamp === 0xffffffff) {
      this.stamps.fill(0);
      this.stamp = 1;
    }
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const cell = this.grid.get((cx + OFFSET) * 4096 + (cz + OFFSET));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (this.stamps[c.id] === this.stamp) continue;
          this.stamps[c.id] = this.stamp;
          out.push(c);
        }
      }
    }
    return out;
  }

  private readonly scratch: Collider[] = [];

  /** True when the given box strictly overlaps any collider (touching faces do not count). */
  overlapsAny(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): boolean {
    const list = this.queryXZ(minX, minZ, maxX, maxZ, this.scratch);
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
        return true;
      }
    }
    return false;
  }

  /** Highest collider top below the given point within `maxDrop`, or null when there is none. */
  groundBelow(x: number, y: number, z: number, halfWidth: number, maxDrop: number): number | null {
    const list = this.queryXZ(x - halfWidth, z - halfWidth, x + halfWidth, z + halfWidth, this.scratch);
    let best: number | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (
        x + halfWidth > c.minX + EPS &&
        x - halfWidth < c.maxX - EPS &&
        z + halfWidth > c.minZ + EPS &&
        z - halfWidth < c.maxZ - EPS &&
        c.maxY <= y + EPS &&
        c.maxY >= y - maxDrop
      ) {
        if (best === null || c.maxY > best) best = c.maxY;
      }
    }
    return best;
  }
}

export const COLLISION_EPS = EPS;
