// Axis-aligned collision world with a coarse XZ hash grid.
// Movement is resolved by *sweeping* a box along one axis at a time and clamping the
// distance to the first face in the way, so nothing can be tunnelled through at any speed.

import type { Box, Collider } from './types.ts';

export type Axis = 'x' | 'y' | 'z';

export interface SweepResult {
  /** Distance that can actually be travelled. */
  delta: number;
  /** Collider that stopped the movement, if any. */
  hit: Collider | null;
}

const CELL = 10;
const EPS = 1e-4;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private grid = new Map<number, Collider[]>();
  private stamps: number[] = [];
  private stamp = 0;
  private scratch: Collider[] = [];

  add(collider: Collider): void {
    this.colliders.push(collider);
    this.stamps[collider.id] = 0;
    for (let cx = cellOf(collider.minX); cx <= cellOf(collider.maxX); cx++) {
      for (let cz = cellOf(collider.minZ); cz <= cellOf(collider.maxZ); cz++) {
        const key = keyOf(cx, cz);
        let list = this.grid.get(key);
        if (!list) this.grid.set(key, (list = []));
        list.push(collider);
      }
    }
  }

  /** Colliders whose cells touch the box. The returned array is reused between calls. */
  query(box: Box): Collider[] {
    const out = this.scratch;
    out.length = 0;
    this.stamp++;
    for (let cx = cellOf(box.minX); cx <= cellOf(box.maxX); cx++) {
      for (let cz = cellOf(box.minZ); cz <= cellOf(box.maxZ); cz++) {
        const list = this.grid.get(keyOf(cx, cz));
        if (!list) continue;
        for (const c of list) {
          if (this.stamps[c.id] === this.stamp) continue;
          this.stamps[c.id] = this.stamp;
          out.push(c);
        }
      }
    }
    return out;
  }

  /** True if the box intersects any solid (touching faces do not count). */
  overlaps(box: Box): boolean {
    for (const c of this.query(box)) {
      if (intersects(box, c)) return true;
    }
    return false;
  }

  sweep(box: Box, axis: Axis, delta: number): SweepResult {
    if (delta === 0) return { delta: 0, hit: null };
    const swept = { ...box };
    if (axis === 'x') delta > 0 ? (swept.maxX += delta) : (swept.minX += delta);
    else if (axis === 'y') delta > 0 ? (swept.maxY += delta) : (swept.minY += delta);
    else delta > 0 ? (swept.maxZ += delta) : (swept.minZ += delta);

    let allowed = delta;
    let hit: Collider | null = null;
    for (const c of this.query(swept)) {
      if (!intersects(swept, c)) continue;
      let gap: number;
      if (axis === 'x') gap = delta > 0 ? c.minX - box.maxX : c.maxX - box.minX;
      else if (axis === 'y') gap = delta > 0 ? c.minY - box.maxY : c.maxY - box.minY;
      else gap = delta > 0 ? c.minZ - box.maxZ : c.maxZ - box.minZ;
      // Faces behind us (already overlapping) are ignored rather than snapping backwards.
      if (delta > 0 ? gap < -0.02 : gap > 0.02) continue;
      if (delta > 0 ? gap < allowed : gap > allowed) {
        allowed = delta > 0 ? Math.max(0, gap) : Math.min(0, gap);
        hit = c;
      }
    }
    return { delta: allowed, hit };
  }
}

export function intersects(a: Box, b: Box): boolean {
  return (
    a.minX < b.maxX - EPS &&
    a.maxX > b.minX + EPS &&
    a.minY < b.maxY - EPS &&
    a.maxY > b.minY + EPS &&
    a.minZ < b.maxZ - EPS &&
    a.maxZ > b.minZ + EPS
  );
}

/** The box of a player standing with their feet at (x, y, z). */
export function bodyBox(x: number, y: number, z: number, radius: number, height: number): Box {
  return { minX: x - radius, minY: y, minZ: z - radius, maxX: x + radius, maxY: y + height, maxZ: z + radius };
}

function cellOf(v: number): number {
  return Math.floor(v / CELL);
}

function keyOf(cx: number, cz: number): number {
  return (cx + 2048) * 4096 + (cz + 2048);
}
