/**
 * CollisionWorld
 * --------------
 * A deliberately small, very predictable collision system: the whole level is a
 * list of axis-aligned boxes stored in a uniform XZ grid for broad-phase lookups.
 *
 * Everything the player can touch (floors, walls, vault crates, vent ducts,
 * railings) is one of these boxes. Because they are all axis-aligned we can
 * resolve movement one axis at a time with simple push-outs, which is extremely
 * robust: no tunnelling, no jitter, no "stuck in geometry" states.
 */

/** Bit flags describing what a box means to the gameplay systems. */
export const SURF = {
  /** Blocks movement. Every box has this unless it is a pure trigger. */
  SOLID: 1 << 0,
  /** Can be wall-run along (red marked surfaces in the level). */
  WALLRUN: 1 << 1,
  /** Can be vaulted over with E. */
  VAULT: 1 << 2,
  /** Ledge-grab / mantle is not allowed on this box (e.g. thin railings). */
  NO_MANTLE: 1 << 3,
} as const;

export interface CollisionBox {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
  /** Stable id, used to remember "which wall did I just run on". */
  id: number;
}

export interface BoxSpec {
  /** Centre on X/Z, bottom on Y. */
  cx: number;
  cz: number;
  /** World-space Y of the bottom and top faces. */
  bottom: number;
  top: number;
  /** Full size on X and Z. */
  sx: number;
  sz: number;
  flags?: number;
}

const CELL = 16;
const GRID_OFFSET = 4096;

function cellKey(cx: number, cz: number): number {
  return (cx + GRID_OFFSET) * 65536 + (cz + GRID_OFFSET);
}

export class CollisionWorld {
  readonly boxes: CollisionBox[] = [];
  private grid = new Map<number, number[]>();
  private queryStamp = 0;
  private stamps: Int32Array = new Int32Array(0);

  /** Adds a box from a centre/size spec and returns it. */
  addSpec(spec: BoxSpec): CollisionBox {
    return this.add({
      minX: spec.cx - spec.sx / 2,
      maxX: spec.cx + spec.sx / 2,
      minZ: spec.cz - spec.sz / 2,
      maxZ: spec.cz + spec.sz / 2,
      minY: spec.bottom,
      maxY: spec.top,
      flags: spec.flags ?? SURF.SOLID,
      id: this.boxes.length,
    });
  }

  add(box: CollisionBox): CollisionBox {
    box.id = this.boxes.length;
    this.boxes.push(box);
    return box;
  }

  /** Builds the broad-phase grid. Must be called once after all boxes are added. */
  build(): void {
    this.grid.clear();
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      const x0 = Math.floor(b.minX / CELL);
      const x1 = Math.floor(b.maxX / CELL);
      const z0 = Math.floor(b.minZ / CELL);
      const z1 = Math.floor(b.maxZ / CELL);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const key = cellKey(cx, cz);
          let list = this.grid.get(key);
          if (!list) {
            list = [];
            this.grid.set(key, list);
          }
          list.push(i);
        }
      }
    }
    this.stamps = new Int32Array(this.boxes.length);
    this.queryStamp = 0;
  }

  /**
   * Collects every box overlapping the given AABB into `out` (which is cleared
   * first) and returns it. Uses a stamp array so a box spanning several grid
   * cells is only reported once, without allocating a Set per query.
   */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: CollisionBox[],
  ): CollisionBox[] {
    out.length = 0;
    const stamp = ++this.queryStamp;
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.grid.get(cellKey(cx, cz));
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const idx = list[k];
          if (this.stamps[idx] === stamp) continue;
          this.stamps[idx] = stamp;
          const b = this.boxes[idx];
          if (
            b.maxX > minX &&
            b.minX < maxX &&
            b.maxY > minY &&
            b.minY < maxY &&
            b.maxZ > minZ &&
            b.minZ < maxZ
          ) {
            out.push(b);
          }
        }
      }
    }
    return out;
  }

  /** True when the given AABB overlaps any solid box. */
  overlapsSolid(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    scratch: CollisionBox[],
  ): boolean {
    this.query(minX, minY, minZ, maxX, maxY, maxZ, scratch);
    for (let i = 0; i < scratch.length; i++) {
      if (scratch[i].flags & SURF.SOLID) return true;
    }
    return false;
  }

  /**
   * Highest solid surface strictly below `fromY` under the given XZ footprint,
   * searching at most `maxDrop` metres down. Returns -Infinity when nothing is
   * found. Used to make sure vault/mantle never drops the player into the void.
   */
  groundBelow(
    cx: number,
    cz: number,
    radius: number,
    fromY: number,
    maxDrop: number,
    scratch: CollisionBox[],
  ): number {
    this.query(cx - radius, fromY - maxDrop, cz - radius, cx + radius, fromY, cz + radius, scratch);
    let best = -Infinity;
    for (let i = 0; i < scratch.length; i++) {
      const b = scratch[i];
      if (!(b.flags & SURF.SOLID)) continue;
      if (b.maxY <= fromY + 1e-4 && b.maxY > best) best = b.maxY;
    }
    return best;
  }
}

/** Dominant-axis outward normal from a box towards a point (used for walls). */
export function boxNormalTowards(b: CollisionBox, x: number, y: number, z: number, out: { x: number; y: number; z: number }): void {
  // Distance to each face; the smallest one wins (the face we are "outside" of).
  // A face may only compete when the point is actually outside that axis's
  // span. Without this, a point beside a long wall but near one of its ends
  // gets the end-cap normal instead of the face normal - which made the first
  // ~1.3 m of each wall-run alley reject a perfectly good wall.
  const insideX = x > b.minX && x < b.maxX;
  const insideZ = z > b.minZ && z < b.maxZ;
  const skipX = insideX && !insideZ;
  const skipZ = insideZ && !insideX;
  const dxMin = skipX ? Infinity : Math.abs(x - b.minX);
  const dxMax = skipX ? Infinity : Math.abs(b.maxX - x);
  const dzMin = skipZ ? Infinity : Math.abs(z - b.minZ);
  const dzMax = skipZ ? Infinity : Math.abs(b.maxZ - z);
  const dyMax = Math.abs(b.maxY - y);
  let best = dxMin;
  out.x = -1;
  out.y = 0;
  out.z = 0;
  if (dxMax < best) {
    best = dxMax;
    out.x = 1;
    out.z = 0;
  }
  if (dzMin < best) {
    best = dzMin;
    out.x = 0;
    out.z = -1;
  }
  if (dzMax < best) {
    best = dzMax;
    out.x = 0;
    out.z = 1;
  }
  if (dyMax < best) {
    out.x = 0;
    out.y = 1;
    out.z = 0;
  }
}
