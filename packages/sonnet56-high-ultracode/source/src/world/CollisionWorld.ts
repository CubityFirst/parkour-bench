import type { Box, Solid } from './types';

export type Axis = 'x' | 'y' | 'z';

export interface SweepResult {
  /** Distance that can actually be travelled along the axis. */
  moved: number;
  /** The solid that stopped the movement, if any. */
  hit: Solid | null;
}

const CELL = 8;
const SKIN = 1e-4;

/** True when two boxes share volume (touching faces do not count). */
export function boxesOverlap(a: Box, b: Box): boolean {
  return (
    a.minX < b.maxX - SKIN && a.maxX > b.minX + SKIN &&
    a.minY < b.maxY - SKIN && a.maxY > b.minY + SKIN &&
    a.minZ < b.maxZ - SKIN && a.maxZ > b.minZ + SKIN
  );
}

/**
 * Static axis-aligned collision world with a uniform grid broadphase on the XZ plane.
 * All movement uses true sweeps (not overlap push-out), so nothing can tunnel at any speed.
 */
export class CollisionWorld {
  private readonly cells = new Map<number, Solid[]>();

  constructor(readonly solids: readonly Solid[]) {
    for (const solid of solids) {
      this.forEachCell(solid, (key) => {
        let list = this.cells.get(key);
        if (!list) this.cells.set(key, (list = []));
        list.push(solid);
      });
    }
  }

  private forEachCell(box: Box, fn: (key: number) => void): void {
    const x0 = Math.floor(box.minX / CELL);
    const x1 = Math.floor(box.maxX / CELL);
    const z0 = Math.floor(box.minZ / CELL);
    const z1 = Math.floor(box.maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) fn((x + 4096) * 8192 + (z + 4096));
    }
  }

  /** Every solid that overlaps the given box. */
  query(box: Box): Solid[] {
    const found: Solid[] = [];
    const seen = new Set<number>();
    this.forEachCell(box, (key) => {
      const list = this.cells.get(key);
      if (!list) return;
      for (const solid of list) {
        if (seen.has(solid.id)) continue;
        seen.add(solid.id);
        if (boxesOverlap(box, solid)) found.push(solid);
      }
    });
    return found;
  }

  isFree(box: Box): boolean {
    return this.query(box).length === 0;
  }

  /** How far `box` can move by `delta` along one axis before touching a solid. */
  sweep(box: Box, axis: Axis, delta: number): SweepResult {
    if (delta === 0) return { moved: 0, hit: null };
    const region: Box = { ...box };
    const lo = axis === 'x' ? 'minX' : axis === 'y' ? 'minY' : 'minZ';
    const hi = axis === 'x' ? 'maxX' : axis === 'y' ? 'maxY' : 'maxZ';
    if (delta > 0) region[hi] += delta;
    else region[lo] += delta;

    let moved = delta;
    let hit: Solid | null = null;
    for (const solid of this.query(region)) {
      if (delta > 0) {
        const gap = solid[lo] - box[hi];
        // Solids already overlapping or behind us never block.
        if (gap >= -SKIN * 10 && gap < moved) {
          moved = Math.max(0, gap);
          hit = solid;
        }
      } else {
        const gap = solid[hi] - box[lo];
        if (gap <= SKIN * 10 && gap > moved) {
          moved = Math.min(0, gap);
          hit = solid;
        }
      }
    }
    return { moved, hit };
  }
}
