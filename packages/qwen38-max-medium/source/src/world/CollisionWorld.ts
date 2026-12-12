import * as THREE from 'three';

/**
 * Axis-aligned box collision world.
 *
 * The player is an AABB (feet at pos.y). Movement is resolved one axis at a
 * time which keeps the solver simple and robust: no tunneling at our speeds
 * (fixed 120 Hz steps => <= ~0.1 m per step) and no corner catching.
 */

export interface Collider {
  id: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  tag?: string;
}

export interface AxisHit {
  hit: boolean;
  collider: Collider | null;
}

export interface WallHit {
  collider: Collider;
  /** Axis of the wall face normal. */
  axis: 'x' | 'z';
  /** Coordinate of the face along `axis`. */
  face: number;
  /** Horizontal unit direction to run along the wall (aligned with travel). */
  dir: THREE.Vector3;
  /** -1 = wall on the player's left, +1 = right (relative to `dir`). */
  side: number;
}

const EPS = 1e-6;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private nextId = 1;

  add(min: THREE.Vector3, max: THREE.Vector3, tag?: string): Collider {
    const c: Collider = { id: this.nextId++, min: min.clone(), max: max.clone(), tag };
    this.colliders.push(c);
    return c;
  }

  addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, tag?: string): Collider {
    return this.add(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      tag
    );
  }

  private overlapsBounds(
    c: Collider,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    exclude?: Set<number>
  ): boolean {
    if (exclude && exclude.has(c.id)) return false;
    return (
      c.min.x < maxX - EPS &&
      c.max.x > minX + EPS &&
      c.min.y < maxY - EPS &&
      c.max.y > minY + EPS &&
      c.min.z < maxZ - EPS &&
      c.max.z > minZ + EPS
    );
  }

  overlaps(min: THREE.Vector3, max: THREE.Vector3, exclude?: Set<number>): Collider | null {
    for (const c of this.colliders) {
      if (this.overlapsBounds(c, min.x, max.x, min.y, max.y, min.z, max.z, exclude)) return c;
    }
    return null;
  }

  collect(min: THREE.Vector3, max: THREE.Vector3, out: Collider[], exclude?: Set<number>): Collider[] {
    out.length = 0;
    for (const c of this.colliders) {
      if (this.overlapsBounds(c, min.x, max.x, min.y, max.y, min.z, max.z, exclude)) out.push(c);
    }
    return out;
  }

  /**
   * Moves the player AABB (feet at pos.y, height `height`) along a single axis
   * and pushes it out of anything it penetrates.
   */
  moveAxis(
    pos: THREE.Vector3,
    halfX: number,
    halfZ: number,
    height: number,
    axis: 'x' | 'y' | 'z',
    amount: number,
    exclude?: Set<number>
  ): AxisHit {
    if (amount === 0) return { hit: false, collider: null };
    pos[axis] += amount;
    let hitCollider: Collider | null = null;

    for (const c of this.colliders) {
      if (exclude && exclude.has(c.id)) continue;
      const minX = pos.x - halfX;
      const maxX = pos.x + halfX;
      const minY = pos.y;
      const maxY = pos.y + height;
      const minZ = pos.z - halfZ;
      const maxZ = pos.z + halfZ;
      if (!this.overlapsBounds(c, minX, maxX, minY, maxY, minZ, maxZ)) continue;

      if (axis === 'x') pos.x = amount > 0 ? c.min.x - halfX : c.max.x + halfX;
      else if (axis === 'z') pos.z = amount > 0 ? c.min.z - halfZ : c.max.z + halfZ;
      else pos.y = amount > 0 ? c.min.y - height : c.max.y;
      hitCollider = c;
    }
    return { hit: hitCollider !== null, collider: hitCollider };
  }

  /** True when a surface top sits within `depth` below the feet. */
  groundProbe(pos: THREE.Vector3, halfX: number, halfZ: number, depth: number): boolean {
    const minY = pos.y - depth;
    const maxY = pos.y + 0.04;
    for (const c of this.colliders) {
      if (c.max.y < minY || c.max.y > maxY) continue;
      if (c.min.x < pos.x + halfX - EPS && c.max.x > pos.x - halfX + EPS && c.min.z < pos.z + halfZ - EPS && c.max.z > pos.z - halfZ + EPS) {
        return true;
      }
    }
    return false;
  }

  /** True when the column above the feet is free between fromY and toY. */
  headroomClear(pos: THREE.Vector3, halfX: number, halfZ: number, fromY: number, toY: number, exclude?: Set<number>): boolean {
    for (const c of this.colliders) {
      if (exclude && exclude.has(c.id)) continue;
      if (c.max.y <= fromY + EPS || c.min.y >= toY - EPS) continue;
      if (c.min.x < pos.x + halfX - EPS && c.max.x > pos.x - halfX + EPS && c.min.z < pos.z + halfZ - EPS && c.max.z > pos.z - halfZ + EPS) {
        return false;
      }
    }
    return true;
  }

  /**
   * Looks for a tall vertical surface beside the player suitable for wall
   * running. `fwd` is the horizontal travel direction; `side` -1 left / +1 right.
   */
  findWall(
    pos: THREE.Vector3,
    halfX: number,
    halfZ: number,
    fwd: THREE.Vector3,
    side: -1 | 1
  ): WallHit | null {
    // Left of forward (yaw-independent): cross(up, fwd)
    const leftX = fwd.z;
    const leftZ = -fwd.x;
    const px = leftX * side;
    const pz = leftZ * side;

    const reach = (Math.abs(px) > Math.abs(pz) ? halfX : halfZ) + 0.3;
    const cx = pos.x + px * reach;
    const cz = pos.z + pz * reach;
    const probe = 0.24;

    let best: Collider | null = null;
    let bestDist = Infinity;
    for (const c of this.colliders) {
      // Must be a tall wall: top well above the feet, base below them.
      if (c.max.y < pos.y + 0.9 || c.min.y > pos.y - 0.25) continue;
      if (
        c.min.x < cx + probe &&
        c.max.x > cx - probe &&
        c.min.z < cz + probe &&
        c.max.z > cz - probe &&
        c.min.y < pos.y + 1.3 &&
        c.max.y > pos.y + 0.15
      ) {
        const d = Math.hypot(c.min.x - pos.x, c.min.z - pos.z);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
    }
    if (!best) return null;

    let axis: 'x' | 'z';
    let face: number;
    let dir: THREE.Vector3;
    if (Math.abs(px) >= Math.abs(pz)) {
      axis = 'x';
      face = side < 0 ? best.max.x : best.min.x;
      dir = new THREE.Vector3(0, 0, fwd.z >= 0 ? 1 : -1);
    } else {
      axis = 'z';
      face = side < 0 ? best.max.z : best.min.z;
      dir = new THREE.Vector3(fwd.x >= 0 ? 1 : -1, 0, 0);
    }
    if (dir.x * fwd.x + dir.z * fwd.z < 0.35) return null;
    return { collider: best, axis, face, dir, side };
  }
}
