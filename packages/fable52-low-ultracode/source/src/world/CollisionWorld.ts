import type { Collider, ColliderOptions, ICollisionWorld, RayHit } from '../types';

const CELL = 8;
const INV_CELL = 1 / CELL;
const KEY_OFFSET = 0x8000;
const KEY_MUL = 0x10000;
/** Queries spanning more cells than this simply scan every collider. */
const MAX_CELLS_PER_QUERY = 400;

/** Collider with a visit stamp used to de-duplicate boxes that span several cells. */
interface StampedCollider extends Collider {
  _stamp?: number;
}

function cellKey(ix: number, iz: number): number {
  return (ix + KEY_OFFSET) * KEY_MUL + (iz + KEY_OFFSET);
}

/**
 * Static world made of axis-aligned boxes with a uniform XZ hash grid as the
 * broadphase. Y is not partitioned: rooftops are spread out horizontally.
 */
export class CollisionWorld implements ICollisionWorld {
  readonly colliders: Collider[] = [];

  private readonly grid = new Map<number, StampedCollider[]>();
  private builtCount = -1;
  private stamp = 0;
  private readonly rayScratch: Collider[] = [];

  addBox(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    opts?: ColliderOptions,
  ): Collider {
    const hx = Math.abs(sx) * 0.5;
    const hy = Math.abs(sy) * 0.5;
    const hz = Math.abs(sz) * 0.5;
    const collider: StampedCollider = {
      minX: cx - hx, minY: cy - hy, minZ: cz - hz,
      maxX: cx + hx, maxY: cy + hy, maxZ: cz + hz,
      wallRun: opts?.wallRun ?? false,
      tag: opts?.tag ?? '',
      _stamp: 0,
    };
    this.colliders.push(collider);
    return collider;
  }

  build(): void {
    this.grid.clear();
    const list = this.colliders as StampedCollider[];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      c._stamp = 0;
      const ix0 = Math.floor(c.minX * INV_CELL);
      const ix1 = Math.floor(c.maxX * INV_CELL);
      const iz0 = Math.floor(c.minZ * INV_CELL);
      const iz1 = Math.floor(c.maxZ * INV_CELL);
      for (let ix = ix0; ix <= ix1; ix++) {
        for (let iz = iz0; iz <= iz1; iz++) {
          const key = cellKey(ix, iz);
          let cell = this.grid.get(key);
          if (!cell) {
            cell = [];
            this.grid.set(key, cell);
          }
          cell.push(c);
        }
      }
    }
    this.builtCount = list.length;
    this.stamp = 0;
  }

  query(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    out: Collider[],
  ): Collider[] {
    out.length = 0;
    if (this.builtCount !== this.colliders.length) this.build();

    const ix0 = Math.floor(minX * INV_CELL);
    const ix1 = Math.floor(maxX * INV_CELL);
    const iz0 = Math.floor(minZ * INV_CELL);
    const iz1 = Math.floor(maxZ * INV_CELL);

    if (ix0 === ix1 && iz0 === iz1) {
      // Fast path: one cell, no de-duplication needed.
      const cell = this.grid.get(cellKey(ix0, iz0));
      if (cell) {
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (
            c.minX < maxX && c.maxX > minX &&
            c.minY < maxY && c.maxY > minY &&
            c.minZ < maxZ && c.maxZ > minZ
          ) out.push(c);
        }
      }
      return out;
    }

    const cellCount = (ix1 - ix0 + 1) * (iz1 - iz0 + 1);
    if (!(cellCount <= MAX_CELLS_PER_QUERY)) {
      const all = this.colliders;
      for (let i = 0; i < all.length; i++) {
        const c = all[i];
        if (
          c.minX < maxX && c.maxX > minX &&
          c.minY < maxY && c.maxY > minY &&
          c.minZ < maxZ && c.maxZ > minZ
        ) out.push(c);
      }
      return out;
    }

    const stamp = ++this.stamp;
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const cell = this.grid.get(cellKey(ix, iz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (c._stamp === stamp) continue;
          c._stamp = stamp;
          if (
            c.minX < maxX && c.maxX > minX &&
            c.minY < maxY && c.maxY > minY &&
            c.minZ < maxZ && c.maxZ > minZ
          ) out.push(c);
        }
      }
    }
    return out;
  }

  overlaps(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
  ): boolean {
    if (this.builtCount !== this.colliders.length) this.build();

    const ix0 = Math.floor(minX * INV_CELL);
    const ix1 = Math.floor(maxX * INV_CELL);
    const iz0 = Math.floor(minZ * INV_CELL);
    const iz1 = Math.floor(maxZ * INV_CELL);
    const cellCount = (ix1 - ix0 + 1) * (iz1 - iz0 + 1);

    if (!(cellCount <= MAX_CELLS_PER_QUERY)) {
      const all = this.colliders;
      for (let i = 0; i < all.length; i++) {
        const c = all[i];
        if (
          c.minX < maxX && c.maxX > minX &&
          c.minY < maxY && c.maxY > minY &&
          c.minZ < maxZ && c.maxZ > minZ
        ) return true;
      }
      return false;
    }

    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const cell = this.grid.get(cellKey(ix, iz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (
            c.minX < maxX && c.maxX > minX &&
            c.minY < maxY && c.maxY > minY &&
            c.minZ < maxZ && c.maxZ > minZ
          ) return true;
        }
      }
    }
    return false;
  }

  raycast(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    maxDistance: number,
  ): RayHit | null {
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (!(len > 1e-9) || !(maxDistance > 0)) return null;
    dx /= len; dy /= len; dz /= len;

    // Broadphase: every box touching the segment's bounding box.
    const ex = ox + dx * maxDistance;
    const ey = oy + dy * maxDistance;
    const ez = oz + dz * maxDistance;
    const pad = 1e-4;
    const candidates = this.query(
      Math.min(ox, ex) - pad, Math.min(oy, ey) - pad, Math.min(oz, ez) - pad,
      Math.max(ox, ex) + pad, Math.max(oy, ey) + pad, Math.max(oz, ez) + pad,
      this.rayScratch,
    );

    let best = maxDistance;
    let bestCollider: Collider | null = null;
    let bnx = 0, bny = 0, bnz = 0;

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      // Slab test. `axis` remembers which slab produced the entry distance.
      let tMin = -Infinity;
      let tMax = Infinity;
      let axis = -1;

      if (Math.abs(dx) < 1e-12) {
        if (ox < c.minX || ox > c.maxX) continue;
      } else {
        let t1 = (c.minX - ox) / dx;
        let t2 = (c.maxX - ox) / dx;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tMin) { tMin = t1; axis = 0; }
        if (t2 < tMax) tMax = t2;
      }
      if (Math.abs(dy) < 1e-12) {
        if (oy < c.minY || oy > c.maxY) continue;
      } else {
        let t1 = (c.minY - oy) / dy;
        let t2 = (c.maxY - oy) / dy;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tMin) { tMin = t1; axis = 1; }
        if (t2 < tMax) tMax = t2;
      }
      if (Math.abs(dz) < 1e-12) {
        if (oz < c.minZ || oz > c.maxZ) continue;
      } else {
        let t1 = (c.minZ - oz) / dz;
        let t2 = (c.maxZ - oz) / dz;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tMin) { tMin = t1; axis = 2; }
        if (t2 < tMax) tMax = t2;
      }

      // tMin < 0 means the origin is inside the box (or the box is behind): ignored.
      if (tMin > tMax || tMin < 0 || tMin >= best || axis < 0) continue;

      best = tMin;
      bestCollider = c;
      bnx = 0; bny = 0; bnz = 0;
      if (axis === 0) bnx = dx > 0 ? -1 : 1;
      else if (axis === 1) bny = dy > 0 ? -1 : 1;
      else bnz = dz > 0 ? -1 : 1;
    }

    if (!bestCollider) return null;
    return { distance: best, nx: bnx, ny: bny, nz: bnz, collider: bestCollider };
  }

  clear(): void {
    this.colliders.length = 0;
    this.grid.clear();
    this.builtCount = -1;
    this.stamp = 0;
  }
}
