/**
 * CollisionWorld – the whole playable world is described as a set of
 * axis-aligned boxes (AABBs). AABBs are cheap, exact and make the player
 * collision response completely predictable, which is what a movement game
 * needs. A uniform XZ grid is used as a broad phase.
 */

/** Surface flags used by the parkour system. */
export const SolidFlags = {
  NONE: 0,
  /** Vertical faces of this solid can be wall-run on. */
  WALLRUN: 1 << 0,
  /** Hint flag: designed as a vault target (vaulting works on any low solid). */
  VAULT: 1 << 1,
  /** Ledges of this solid must not be mantled (e.g. thin railings). */
  NO_MANTLE: 1 << 2,
} as const;

export interface Solid {
  readonly id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
  /** internal: query stamp used to de-duplicate grid hits */
  stamp: number;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

const CELL = 8;
/** Faces that merely touch are not considered overlapping. */
const EPS = 1e-4;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private grid = new Map<number, Solid[]>();
  private stamp = 1;

  private static key(cx: number, cz: number): number {
    // pack two signed 16-bit cell coords into one integer key
    return ((cx + 32768) << 16) | ((cz + 32768) & 0xffff);
  }

  add(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, flags = 0): Solid {
    const s: Solid = {
      id: this.solids.length,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      flags,
      stamp: 0,
    };
    this.solids.push(s);
    const cx0 = Math.floor(s.minX / CELL);
    const cx1 = Math.floor(s.maxX / CELL);
    const cz0 = Math.floor(s.minZ / CELL);
    const cz1 = Math.floor(s.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = CollisionWorld.key(cx, cz);
        let list = this.grid.get(k);
        if (!list) {
          list = [];
          this.grid.set(k, list);
        }
        list.push(s);
      }
    }
    return s;
  }

  /** Collects every solid that strictly overlaps the given box into `out`. */
  query(box: AABB, out: Solid[]): Solid[] {
    out.length = 0;
    const stamp = ++this.stamp;
    const cx0 = Math.floor(box.minX / CELL);
    const cx1 = Math.floor(box.maxX / CELL);
    const cz0 = Math.floor(box.minZ / CELL);
    const cz1 = Math.floor(box.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = this.grid.get(CollisionWorld.key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          if (s.stamp === stamp) continue;
          s.stamp = stamp;
          if (
            box.minX < s.maxX - EPS &&
            box.maxX > s.minX + EPS &&
            box.minY < s.maxY - EPS &&
            box.maxY > s.minY + EPS &&
            box.minZ < s.maxZ - EPS &&
            box.maxZ > s.minZ + EPS
          ) {
            out.push(s);
          }
        }
      }
    }
    return out;
  }

  private scratch: Solid[] = [];

  /** True when the box overlaps any solid. */
  blocked(box: AABB): boolean {
    return this.query(box, this.scratch).length > 0;
  }

  /** Highest solid top below `fromY` whose footprint overlaps the XZ footprint, or -Infinity. */
  groundHeight(minX: number, maxX: number, minZ: number, maxZ: number, fromY: number, maxDrop: number): number {
    const hits = this.query(
      { minX, maxX, minZ, maxZ, minY: fromY - maxDrop, maxY: fromY + 0.001 },
      this.scratch,
    );
    let best = -Infinity;
    for (const s of hits) {
      if (s.maxY <= fromY + 0.001 && s.maxY > best) best = s.maxY;
    }
    return best;
  }
}

/** Convenience to build an AABB object (reused by callers to avoid garbage). */
export function makeBox(): AABB {
  return { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
}

export function setPlayerBox(out: AABB, x: number, y: number, z: number, radius: number, height: number): AABB {
  out.minX = x - radius;
  out.maxX = x + radius;
  out.minY = y;
  out.maxY = y + height;
  out.minZ = z - radius;
  out.maxZ = z + radius;
  return out;
}
