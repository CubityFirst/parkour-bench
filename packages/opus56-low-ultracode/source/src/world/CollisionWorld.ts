/**
 * Static collision world made only of axis-aligned boxes, indexed by a uniform
 * XZ grid. Every surface the player can touch - roofs, ducts, ramps (built from
 * shallow steps) - is one of these boxes, which keeps queries exact and cheap.
 */
export interface Solid {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  /** Parapets and railings: solid, but never a vault / climb / wall-run target. */
  noGrab?: boolean;
  /** Jump-speed multiplier when taking off from this surface (springboards). */
  launch?: number;
}

export interface Aabb {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

const CELL = 8;
/** Touching faces do not count as overlap; this also absorbs float error. */
const SKIN = 1e-5;

export class CollisionWorld {
  readonly solids: readonly Solid[];
  private readonly grid = new Map<number, number[]>();
  private readonly stamp: Uint32Array;
  private queryId = 0;
  private readonly results: Solid[] = [];

  constructor(solids: readonly Solid[]) {
    this.solids = solids;
    this.stamp = new Uint32Array(solids.length);
    solids.forEach((s, index) => {
      for (let cx = Math.floor(s.minX / CELL); cx <= Math.floor(s.maxX / CELL); cx++) {
        for (let cz = Math.floor(s.minZ / CELL); cz <= Math.floor(s.maxZ / CELL); cz++) {
          const key = this.key(cx, cz);
          const bucket = this.grid.get(key);
          if (bucket) bucket.push(index);
          else this.grid.set(key, [index]);
        }
      }
    });
  }

  private key(cx: number, cz: number): number {
    return (cx + 4096) * 8192 + (cz + 4096);
  }

  /** All solids overlapping the box. The returned array is reused by the next query. */
  query(b: Aabb): readonly Solid[] {
    const out = this.results;
    out.length = 0;
    const id = ++this.queryId;
    for (let cx = Math.floor(b.minX / CELL); cx <= Math.floor(b.maxX / CELL); cx++) {
      for (let cz = Math.floor(b.minZ / CELL); cz <= Math.floor(b.maxZ / CELL); cz++) {
        const bucket = this.grid.get(this.key(cx, cz));
        if (!bucket) continue;
        for (const index of bucket) {
          if (this.stamp[index] === id) continue;
          this.stamp[index] = id;
          const s = this.solids[index];
          if (
            s.maxX > b.minX + SKIN && s.minX < b.maxX - SKIN &&
            s.maxY > b.minY + SKIN && s.minY < b.maxY - SKIN &&
            s.maxZ > b.minZ + SKIN && s.minZ < b.maxZ - SKIN
          ) out.push(s);
        }
      }
    }
    return out;
  }

  isFree(b: Aabb): boolean {
    return this.query(b).length === 0;
  }
}
