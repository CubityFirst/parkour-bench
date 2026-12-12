/**
 * CollisionWorld - a tiny axis-aligned-box collision world.
 *
 * Everything solid in the level (roofs, walls, vents, ducts...) is an AABB. Boxes are bucketed in a
 * uniform XZ grid so queries around the player only touch a handful of boxes. The world is pure data
 * (no Three.js), which lets the same code run in the browser and in the headless simulation tool.
 */

export interface Box {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Vertical face that the player may wall-run on. */
  wallRun: boolean;
  /** Free-form tag for debugging / level scripting. */
  tag: string;
}

export interface BoxOptions {
  wallRun?: boolean;
  tag?: string;
}

const CELL = 16;
const EPS = 1e-5;

export class CollisionWorld {
  readonly boxes: Box[] = [];
  private readonly grid = new Map<number, Box[]>();
  private stamp = 0;
  private readonly stamps: number[] = [];

  private static key(cx: number, cz: number): number {
    return (cx + 512) * 4096 + (cz + 512);
  }

  add(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    opts: BoxOptions = {},
  ): Box {
    const box: Box = {
      id: this.boxes.length,
      minX, minY, minZ, maxX, maxY, maxZ,
      wallRun: opts.wallRun ?? false,
      tag: opts.tag ?? '',
    };
    this.boxes.push(box);
    this.stamps.push(0);
    const x0 = Math.floor(minX / CELL), x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL), z1 = Math.floor(maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = CollisionWorld.key(cx, cz);
        let bucket = this.grid.get(k);
        if (!bucket) { bucket = []; this.grid.set(k, bucket); }
        bucket.push(box);
      }
    }
    return box;
  }

  /** Collect every box whose AABB overlaps (or touches within `pad`) the given region. */
  query(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    out: Box[], pad = 0,
  ): Box[] {
    out.length = 0;
    this.stamp++;
    const x0 = Math.floor((minX - pad) / CELL), x1 = Math.floor((maxX + pad) / CELL);
    const z0 = Math.floor((minZ - pad) / CELL), z1 = Math.floor((maxZ + pad) / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const bucket = this.grid.get(CollisionWorld.key(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const b = bucket[i];
          if (this.stamps[b.id] === this.stamp) continue;
          this.stamps[b.id] = this.stamp;
          if (
            b.maxX > minX - pad && b.minX < maxX + pad &&
            b.maxY > minY - pad && b.minY < maxY + pad &&
            b.maxZ > minZ - pad && b.minZ < maxZ + pad
          ) out.push(b);
        }
      }
    }
    return out;
  }

  private readonly scratch: Box[] = [];

  /** True if any solid strictly overlaps the region (touching faces do not count). */
  overlaps(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
  ): boolean {
    const list = this.query(minX, minY, minZ, maxX, maxY, maxZ, this.scratch);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (
        b.maxX - EPS > minX && b.minX + EPS < maxX &&
        b.maxY - EPS > minY && b.minY + EPS < maxY &&
        b.maxZ - EPS > minZ && b.minZ + EPS < maxZ
      ) return true;
    }
    return false;
  }

  /**
   * Highest walkable surface below `fromY` (within `maxDrop`) under the point (x, z) with the given
   * horizontal radius. Returns null when there is nothing there.
   */
  floorAt(x: number, z: number, fromY: number, maxDrop: number, radius = 0): number | null {
    const list = this.query(x - radius, fromY - maxDrop, z - radius, x + radius, fromY, z + radius, this.scratch);
    let best: number | null = null;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.maxX - EPS <= x - radius || b.minX + EPS >= x + radius) continue;
      if (b.maxZ - EPS <= z - radius || b.minZ + EPS >= z + radius) continue;
      if (b.maxY > fromY + EPS || b.maxY < fromY - maxDrop) continue;
      if (best === null || b.maxY > best) best = b.maxY;
    }
    return best;
  }
}

export const COLLISION_EPS = EPS;
