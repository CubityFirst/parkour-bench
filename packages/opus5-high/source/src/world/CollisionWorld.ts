/**
 * Collision world.
 *
 * The whole level is described as axis-aligned boxes. That keeps collision
 * resolution trivially robust (no tunnelling, no stuck corners, no mesh
 * raycasts in the hot loop) which matters far more for movement feel than
 * geometric fidelity would. A uniform grid on the XZ plane is used for
 * broad-phase so queries stay O(nearby) regardless of city size.
 */

import * as THREE from 'three';

export const SOLID = 1; // blocks the player
export const WALLRUN = 2; // may be wall-run on
export const VAULT = 4; // may be vaulted with E
export const NOMANTLE = 8; // ledge recovery refuses this surface

export interface CollisionBox {
  id: number;
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  flags: number;
}

const CELL = 12;

export class CollisionWorld {
  readonly boxes: CollisionBox[] = [];
  private grid = new Map<number, CollisionBox[]>();
  private nextId = 1;
  private queryStamp = 0;
  private stamps = new Map<number, number>();

  private key(cx: number, cz: number): number {
    // pack two 16-bit cell coordinates into one number key
    return ((cx + 2048) << 12) | (cz + 2048);
  }

  /** Add a box given its centre and full size. */
  add(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, flags = SOLID): CollisionBox {
    return this.addBounds(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, flags);
  }

  addBounds(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    flags = SOLID,
  ): CollisionBox {
    const box: CollisionBox = { id: this.nextId++, minX, minY, minZ, maxX, maxY, maxZ, flags };
    this.boxes.push(box);
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = this.key(x, z);
        let cell = this.grid.get(k);
        if (!cell) this.grid.set(k, (cell = []));
        cell.push(box);
      }
    }
    return box;
  }

  /**
   * Collect every box overlapping the given AABB.
   * Results are appended to `out` (cleared first) and de-duplicated.
   */
  query(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    mask: number,
    out: CollisionBox[],
  ): CollisionBox[] {
    out.length = 0;
    const stamp = ++this.queryStamp;
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const cell = this.grid.get(this.key(x, z));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if ((b.flags & mask) === 0) continue;
          if (this.stamps.get(b.id) === stamp) continue;
          if (b.maxX <= minX || b.minX >= maxX) continue;
          if (b.maxY <= minY || b.minY >= maxY) continue;
          if (b.maxZ <= minZ || b.minZ >= maxZ) continue;
          this.stamps.set(b.id, stamp);
          out.push(b);
        }
      }
    }
    return out;
  }

  /** True when anything solid overlaps the box (used for headroom checks). */
  overlaps(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    mask = SOLID,
  ): boolean {
    this.query(minX, minY, minZ, maxX, maxY, maxZ, mask, scratch);
    return scratch.length > 0;
  }

  /**
   * Highest surface under the given footprint within [fromY-depth, fromY].
   * Returns -Infinity when nothing is below.
   */
  groundUnder(x: number, z: number, radius: number, fromY: number, depth: number): number {
    this.query(x - radius, fromY - depth, z - radius, x + radius, fromY + 0.001, z + radius, SOLID, scratch);
    let best = -Infinity;
    for (const b of scratch) {
      if (b.maxY <= fromY + 0.001 && b.maxY > best) best = b.maxY;
    }
    return best;
  }

  /** Simple downward ray used by the spawn placement helpers. */
  dropTo(x: number, z: number, fromY: number): number {
    return this.groundUnder(x, z, 0.3, fromY, 400);
  }

  clear(): void {
    this.boxes.length = 0;
    this.grid.clear();
    this.stamps.clear();
    this.nextId = 1;
  }
}

const scratch: CollisionBox[] = [];

/** Which face of `box` the point is nearest to, as an outward normal. */
export function faceNormal(box: CollisionBox, px: number, pz: number, out: THREE.Vector2): THREE.Vector2 {
  const dxMin = Math.abs(px - box.minX);
  const dxMax = Math.abs(px - box.maxX);
  const dzMin = Math.abs(pz - box.minZ);
  const dzMax = Math.abs(pz - box.maxZ);
  const m = Math.min(dxMin, dxMax, dzMin, dzMax);
  if (m === dxMin) out.set(-1, 0);
  else if (m === dxMax) out.set(1, 0);
  else if (m === dzMin) out.set(0, -1);
  else out.set(0, 1);
  return out;
}
