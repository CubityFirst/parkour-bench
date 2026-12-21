/**
 * Static axis-aligned collision geometry with a uniform XZ grid for lookups.
 * The player is itself an axis-aligned box (half-width x height x half-width),
 * which keeps every query exact and free of corner cases.
 */
import type { Decor, LevelBox } from '../types';

/** Collision for the bulky roof dressing, so nobody runs through a water tank. */
export function decorColliders(decor: readonly Decor[]): LevelBox[] {
  const out: LevelBox[] = [];
  for (const d of decor) {
    if (d.type === 'railing') {
      const { from, to } = d;
      out.push({
        min: [Math.min(from[0], to[0]) - 0.04, from[1], Math.min(from[2], to[2]) - 0.04],
        max: [Math.max(from[0], to[0]) + 0.04, from[1] + 1.05, Math.max(from[2], to[2]) + 0.04],
        kind: 'metal',
      });
      continue;
    }
    if (d.type !== 'waterTank' && d.type !== 'mast' && d.type !== 'beacon') continue;
    const half = d.type === 'waterTank' ? d.radius * 0.8 : d.type === 'mast' ? 0.6 : 0.4;
    const [x, y, z] = d.pos;
    out.push({ min: [x - half, y, z - half], max: [x + half, y + d.height, z + half], kind: 'metal' });
  }
  return out;
}

export interface Solid {
  id: number;
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  wallRun: boolean;
}

const CELL = 12;
/** Touching faces do not count as overlapping. */
const EPS = 1e-5;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly grid = new Map<number, Solid[]>();
  private readonly found: Solid[] = [];
  private stamp = 0;
  private readonly seen: number[] = [];

  constructor(boxes: readonly LevelBox[]) {
    for (const b of boxes) {
      if (b.solid === false) continue;
      const s: Solid = {
        id: this.solids.length,
        minX: b.min[0], minY: b.min[1], minZ: b.min[2],
        maxX: b.max[0], maxY: b.max[1], maxZ: b.max[2],
        wallRun: b.wallRun === true,
      };
      this.solids.push(s);
      this.seen.push(0);
      for (let cx = Math.floor(s.minX / CELL); cx <= Math.floor(s.maxX / CELL); cx++) {
        for (let cz = Math.floor(s.minZ / CELL); cz <= Math.floor(s.maxZ / CELL); cz++) {
          const key = cx * 100003 + cz;
          let list = this.grid.get(key);
          if (!list) this.grid.set(key, (list = []));
          list.push(s);
        }
      }
    }
  }

  /**
   * Solids overlapping the given volume. The returned array is reused by the
   * next call, so consume it before querying again.
   */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): readonly Solid[] {
    const out = this.found;
    out.length = 0;
    this.stamp++;
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const list = this.grid.get(cx * 100003 + cz);
        if (!list) continue;
        for (const s of list) {
          if (this.seen[s.id] === this.stamp) continue;
          this.seen[s.id] = this.stamp;
          if (
            s.minX < maxX - EPS && s.maxX > minX + EPS &&
            s.minY < maxY - EPS && s.maxY > minY + EPS &&
            s.minZ < maxZ - EPS && s.maxZ > minZ + EPS
          ) out.push(s);
        }
      }
    }
    return out;
  }

  /** True if a player-shaped box with its feet at (x,y,z) overlaps nothing. */
  isFree(x: number, y: number, z: number, half: number, height: number): boolean {
    return this.query(x - half, y, z - half, x + half, y + height, z + half).length === 0;
  }

  /** Highest solid top under the footprint within [y - depth, y], or null. */
  groundBelow(x: number, y: number, z: number, half: number, depth: number): number | null {
    let best: number | null = null;
    for (const s of this.query(x - half, y - depth, z - half, x + half, y + 0.001, z + half)) {
      if (s.maxY <= y + 0.001 && (best === null || s.maxY > best)) best = s.maxY;
    }
    return best;
  }
}
