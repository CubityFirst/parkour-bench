import type { SolidKind, SolidSpec } from './LevelLayout.js';

/** A static solid box with the derived flags the parkour system needs. */
export interface Solid {
  readonly id: number;
  readonly name: string;
  readonly kind: SolidKind;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** Scratch field used to de-duplicate solids that span several grid cells. */
  stamp: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * Static collision world. Solids are hashed into a coarse XZ grid so a query for a
 * player-sized box only touches a handful of cells. Pure logic: no three.js, no DOM.
 */
export class CollisionWorld {
  readonly solids: readonly Solid[];
  private readonly cells = new Map<string, Solid[]>();
  private readonly cellSize: number;
  private stampCounter = 0;
  private readonly scratch: Solid[] = [];

  constructor(specs: readonly SolidSpec[], cellSize = 8) {
    this.cellSize = cellSize;
    this.solids = specs.map((spec, id) => ({
      id,
      name: spec.name,
      kind: spec.kind,
      minX: spec.min[0],
      minY: spec.min[1],
      minZ: spec.min[2],
      maxX: spec.max[0],
      maxY: spec.max[1],
      maxZ: spec.max[2],
      stamp: 0,
    }));
    for (const solid of this.solids) {
      const ix0 = Math.floor(solid.minX / cellSize);
      const ix1 = Math.floor(solid.maxX / cellSize);
      const iz0 = Math.floor(solid.minZ / cellSize);
      const iz1 = Math.floor(solid.maxZ / cellSize);
      for (let ix = ix0; ix <= ix1; ix++) {
        for (let iz = iz0; iz <= iz1; iz++) {
          const key = `${ix},${iz}`;
          let list = this.cells.get(key);
          if (!list) {
            list = [];
            this.cells.set(key, list);
          }
          list.push(solid);
        }
      }
    }
  }

  /**
   * Solids whose bounds strictly overlap the query box. The returned array is reused by the
   * next call, so copy it if it must survive another query.
   */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Solid[] {
    const out = this.scratch;
    out.length = 0;
    const stamp = ++this.stampCounter;
    const cs = this.cellSize;
    const ix0 = Math.floor(minX / cs);
    const ix1 = Math.floor(maxX / cs);
    const iz0 = Math.floor(minZ / cs);
    const iz1 = Math.floor(maxZ / cs);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = this.cells.get(`${ix},${iz}`);
        if (!list) continue;
        for (const s of list) {
          if (s.stamp === stamp) continue;
          s.stamp = stamp;
          if (s.maxX > minX && s.minX < maxX && s.maxY > minY && s.minY < maxY && s.maxZ > minZ && s.minZ < maxZ) {
            out.push(s);
          }
        }
      }
    }
    return out;
  }

  /** True when the box overlaps any solid other than the ones listed in `ignore`. */
  isBlocked(b: Bounds, ignore: readonly Solid[] = []): boolean {
    const list = this.query(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
    for (const s of list) {
      if (!ignore.includes(s)) return true;
    }
    return false;
  }

  /**
   * Highest solid top directly under (x, z) whose top lies between `feetY - maxDrop` and
   * `feetY + maxRise`. Returns null when nothing qualifies.
   */
  supportTopAt(x: number, z: number, feetY: number, maxRise: number, maxDrop: number): number | null {
    const eps = 1e-4;
    const list = this.query(x - eps, feetY - maxDrop, z - eps, x + eps, feetY + maxRise, z + eps);
    let best: number | null = null;
    for (const s of list) {
      if (s.maxY > feetY + maxRise + 1e-3 || s.maxY < feetY - maxDrop) continue;
      if (best === null || s.maxY > best) best = s.maxY;
    }
    return best;
  }
}
