/**
 * CollisionWorld - static collision geometry for the whole level.
 *
 * The world is made exclusively of axis-aligned boxes (buildings, platforms,
 * obstacles) plus a few axis-aligned "wedges" used for ramps. Keeping every
 * collider convex and axis-aligned makes the player collision solver both
 * simple and robust: there are no rotated hulls, no mesh raycasts and no
 * tunnelling risk once movement is sub-stepped.
 *
 * A uniform grid over the XZ plane acts as a broadphase so that the player
 * only ever tests the handful of boxes near it.
 */

export type ColliderKind = 'roof' | 'wall' | 'obstacle' | 'prop' | 'railing';

export interface BoxCollider {
  readonly id: number;
  readonly kind: ColliderKind;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** Purely visual hint: this face is part of an intended wall-run route. */
  readonly wallRunHint?: boolean;
}

/** An axis-aligned ramp that rises from yLow to yHigh along one axis. */
export interface WedgeCollider {
  readonly id: number;
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
  readonly yLow: number;
  readonly yHigh: number;
  /** Axis along which the ramp rises. */
  readonly axis: 'x' | 'z';
  /** +1: rises toward +axis, -1: rises toward -axis. */
  readonly sign: 1 | -1;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export function aabb(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB {
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Height of the ramp surface at a point (assumes the point is inside the footprint). */
export function wedgeHeight(w: WedgeCollider, x: number, z: number): number {
  const span = w.axis === 'x' ? w.maxX - w.minX : w.maxZ - w.minZ;
  if (span <= 1e-6) return w.yHigh;
  const t = w.axis === 'x' ? (x - w.minX) / span : (z - w.minZ) / span;
  const k = w.sign > 0 ? t : 1 - t;
  return w.yLow + (w.yHigh - w.yLow) * Math.min(1, Math.max(0, k));
}

export function wedgeContains(w: WedgeCollider, x: number, z: number, margin = 0): boolean {
  return x >= w.minX - margin && x <= w.maxX + margin && z >= w.minZ - margin && z <= w.maxZ + margin;
}

const CELL = 8;
const GRID_OFFSET = 4096;

export class CollisionWorld {
  readonly boxes: BoxCollider[] = [];
  readonly wedges: WedgeCollider[] = [];

  private readonly grid = new Map<number, number[]>();
  private readonly stamp: number[] = [];
  private queryStamp = 1;
  private nextId = 1;

  addBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, kind: ColliderKind = 'prop', wallRunHint = false): BoxCollider {
    const box: BoxCollider = {
      id: this.nextId++,
      kind,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      wallRunHint,
    };
    this.boxes.push(box);
    this.stamp.push(0);
    const index = this.boxes.length - 1;

    const cx0 = Math.floor(box.minX / CELL);
    const cx1 = Math.floor(box.maxX / CELL);
    const cz0 = Math.floor(box.minZ / CELL);
    const cz1 = Math.floor(box.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = (cx + GRID_OFFSET) * 65536 + (cz + GRID_OFFSET);
        let list = this.grid.get(key);
        if (!list) {
          list = [];
          this.grid.set(key, list);
        }
        list.push(index);
      }
    }
    return box;
  }

  addWedge(
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    yLow: number,
    yHigh: number,
    axis: 'x' | 'z',
    sign: 1 | -1,
  ): WedgeCollider {
    const w: WedgeCollider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxZ: Math.max(minZ, maxZ),
      yLow,
      yHigh,
      axis,
      sign,
    };
    this.wedges.push(w);
    return w;
  }

  /**
   * Fills `out` with every box overlapping the given AABB (no duplicates).
   * The caller must treat `out` as a scratch buffer valid until the next query.
   */
  query(b: AABB, out: BoxCollider[]): void {
    out.length = 0;
    const stamp = ++this.queryStamp;
    const cx0 = Math.floor(b.minX / CELL);
    const cx1 = Math.floor(b.maxX / CELL);
    const cz0 = Math.floor(b.minZ / CELL);
    const cz1 = Math.floor(b.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = this.grid.get((cx + GRID_OFFSET) * 65536 + (cz + GRID_OFFSET));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (this.stamp[idx] === stamp) continue;
          this.stamp[idx] = stamp;
          const box = this.boxes[idx];
          if (aabbOverlap(b, box)) out.push(box);
        }
      }
    }
  }

  /** All boxes overlapping an AABB, as a new array (convenience for one-off queries). */
  queryToList(b: AABB): BoxCollider[] {
    const out: BoxCollider[] = [];
    this.query(b, out);
    return out;
  }

  /** Returns the first box overlapping the AABB, or null. */
  overlapFirst(b: AABB): BoxCollider | null {
    const stamp = ++this.queryStamp;
    const cx0 = Math.floor(b.minX / CELL);
    const cx1 = Math.floor(b.maxX / CELL);
    const cz0 = Math.floor(b.minZ / CELL);
    const cz1 = Math.floor(b.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = this.grid.get((cx + GRID_OFFSET) * 65536 + (cz + GRID_OFFSET));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (this.stamp[idx] === stamp) continue;
          this.stamp[idx] = stamp;
          const box = this.boxes[idx];
          if (aabbOverlap(b, box)) return box;
        }
      }
    }
    return null;
  }

  /**
   * Highest solid surface (box top or ramp) under the footprint, at or below `fromY`.
   * Used for ground previews (vault landing spots, spawn validation).
   */
  groundBelow(b: AABB, fromY: number, maxDistance: number): { y: number; kind: BoxCollider | WedgeCollider } | null {
    let bestY = -Infinity;
    let best: BoxCollider | WedgeCollider | null = null;
    const scratch = this.scratch;
    this.query({ ...b, minY: fromY - maxDistance, maxY: fromY + 1e-4 }, scratch);
    for (const box of scratch) {
      if (box.maxY <= fromY + 1e-4 && box.maxY > bestY) {
        bestY = box.maxY;
        best = box;
      }
    }
    for (const w of this.wedges) {
      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      if (!wedgeContains(w, cx, cz)) continue;
      const h = wedgeHeight(w, cx, cz);
      if (h <= fromY + 1e-4 && h > bestY) {
        bestY = h;
        best = w;
      }
    }
    if (!best) return null;
    if (fromY - bestY > maxDistance) return null;
    return { y: bestY, kind: best };
  }

  private scratch: BoxCollider[] = [];
}
