/**
 * Axis-aligned box collision world with a uniform grid broad-phase.
 *
 * Every solid surface in the level is one (or a few) axis-aligned boxes. That
 * keeps collision resolution trivial to reason about and completely stable at
 * high speed, which matters far more here than simulating arbitrary shapes.
 */

import * as THREE from 'three';

export const enum ColliderFlags {
  None = 0,
  /** Cannot be wall-run on (parapets, thin trim, decorative pipes). */
  NoWallRun = 1 << 0,
  /** Cannot be vaulted over (walls, big blocks). */
  NoVault = 1 << 1,
  /** Cannot be mantled onto. */
  NoMantle = 1 << 2,
  /** Marked in the level as an intended runner-vision surface. */
  Runner = 1 << 3,
}

export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  flags: number;
}

const CELL = 8;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private readonly grid = new Map<number, number[]>();
  private built = false;

  /** Lowest point of any collider; used to pick the "fell off the world" plane. */
  lowestY = Infinity;

  add(min: THREE.Vector3, max: THREE.Vector3, flags = ColliderFlags.None): number {
    if (this.built) throw new Error('CollisionWorld already built');
    this.colliders.push({ min: min.clone(), max: max.clone(), flags });
    if (min.y < this.lowestY) this.lowestY = min.y;
    return this.colliders.length - 1;
  }

  addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, flags = ColliderFlags.None): number {
    return this.add(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      flags,
    );
  }

  /** Hashes a grid cell into a single integer key. */
  private key(cx: number, cz: number): number {
    return (cx + 4096) * 16384 + (cz + 4096);
  }

  build(): void {
    this.grid.clear();
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const x0 = Math.floor(c.min.x / CELL), x1 = Math.floor(c.max.x / CELL);
      const z0 = Math.floor(c.min.z / CELL), z1 = Math.floor(c.max.z / CELL);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const k = this.key(cx, cz);
          let list = this.grid.get(k);
          if (!list) { list = []; this.grid.set(k, list); }
          list.push(i);
        }
      }
    }
    this.built = true;
  }

  /**
   * Collects collider indices whose cells overlap the given AABB.
   * `out` is reused by the caller to avoid per-step allocation.
   */
  query(min: THREE.Vector3, max: THREE.Vector3, out: number[]): number[] {
    out.length = 0;
    const x0 = Math.floor(min.x / CELL), x1 = Math.floor(max.x / CELL);
    const z0 = Math.floor(min.z / CELL), z1 = Math.floor(max.z / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.grid.get(this.key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          const c = this.colliders[idx];
          if (c.max.x <= min.x || c.min.x >= max.x) continue;
          if (c.max.y <= min.y || c.min.y >= max.y) continue;
          if (c.max.z <= min.z || c.min.z >= max.z) continue;
          if (out.indexOf(idx) === -1) out.push(idx);
        }
      }
    }
    return out;
  }

  /** True when anything solid intersects the box (used for headroom checks). */
  overlaps(min: THREE.Vector3, max: THREE.Vector3, scratch: number[]): boolean {
    return this.query(min, max, scratch).length > 0;
  }

  /**
   * Horizontal face normal of collider `idx` closest to `point`.
   * All colliders are axis aligned, so this is just "which side is nearest".
   */
  faceNormal(idx: number, point: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    const c = this.colliders[idx];
    const dxMin = Math.abs(point.x - c.min.x);
    const dxMax = Math.abs(c.max.x - point.x);
    const dzMin = Math.abs(point.z - c.min.z);
    const dzMax = Math.abs(c.max.z - point.z);
    const m = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (m === dxMin) out.set(-1, 0, 0);
    else if (m === dxMax) out.set(1, 0, 0);
    else if (m === dzMin) out.set(0, 0, -1);
    else out.set(0, 0, 1);
    return out;
  }

  /** Highest collider top inside the probe box, or -Infinity. */
  highestTop(min: THREE.Vector3, max: THREE.Vector3, scratch: number[], mask = 0): { top: number; index: number } {
    const hits = this.query(min, max, scratch);
    let best = -Infinity;
    let index = -1;
    for (const idx of hits) {
      const c = this.colliders[idx];
      if (mask && (c.flags & mask) !== 0) continue;
      if (c.max.y > best) { best = c.max.y; index = idx; }
    }
    return { top: best, index };
  }

  get size(): number { return this.colliders.length; }
}
