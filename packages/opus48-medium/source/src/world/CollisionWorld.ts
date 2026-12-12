import * as THREE from "three";

/**
 * An axis-aligned bounding box collider.
 * Optional flags let the parkour systems query subsets cheaply.
 */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRun: boolean; // can be wall-run along
  mantle: boolean; // its top surface can be mantled onto
  tag?: string;
}

export interface WallHit {
  collider: Collider;
  normal: THREE.Vector3; // horizontal, points from wall toward the player
  distance: number;
  side: number; // +1 = wall on player's right, -1 = left
}

/**
 * Holds every solid AABB in the level and provides the collision queries
 * used by the player physics and parkour systems. Brute-force iteration is
 * fine for a hand-built level of a few hundred boxes.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  readonly walls: Collider[] = [];

  /** Add a collider from a centre + full-size box. */
  addBox(
    center: THREE.Vector3,
    size: THREE.Vector3,
    opts: { wallRun?: boolean; mantle?: boolean; tag?: string } = {}
  ): Collider {
    const half = size.clone().multiplyScalar(0.5);
    const c: Collider = {
      min: center.clone().sub(half),
      max: center.clone().add(half),
      wallRun: opts.wallRun ?? false,
      mantle: opts.mantle ?? true,
      tag: opts.tag,
    };
    this.colliders.push(c);
    if (c.wallRun) this.walls.push(c);
    return c;
  }

  /** True if the given AABB overlaps any solid collider. */
  overlapsAny(min: THREE.Vector3, max: THREE.Vector3): boolean {
    for (const c of this.colliders) {
      if (
        min.x < c.max.x &&
        max.x > c.min.x &&
        min.y < c.max.y &&
        max.y > c.min.y &&
        min.z < c.max.z &&
        max.z > c.min.z
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Find a wall-runnable surface beside the player.
   * `pos` is the player's feet position; `height` the body height.
   */
  findWall(
    pos: THREE.Vector3,
    height: number,
    radius: number,
    forward: THREE.Vector3,
    detectDist: number
  ): WallHit | null {
    let best: WallHit | null = null;
    const footY = pos.y;
    const headY = pos.y + height;

    for (const c of this.walls) {
      // Require vertical overlap between the body and the wall.
      if (headY < c.min.y + 0.1 || footY > c.max.y - 0.1) continue;

      // Closest point on the box in the XZ plane.
      const cx = Math.min(Math.max(pos.x, c.min.x), c.max.x);
      const cz = Math.min(Math.max(pos.z, c.min.z), c.max.z);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < 1e-4 || dist > radius + detectDist) continue;

      const normal = new THREE.Vector3(dx / dist, 0, dz / dist);

      // The player must be moving roughly along the wall, not into it.
      const into = Math.abs(forward.dot(normal));
      if (into > 0.65) continue;

      // Cross product (y component) of forward x normal gives the side.
      const side = Math.sign(forward.x * normal.z - forward.z * normal.x) || 1;

      if (!best || dist < best.distance) {
        best = { collider: c, normal, distance: dist, side };
      }
    }
    return best;
  }

  /**
   * Find a ledge directly in front of the player that can be mantled onto.
   * Returns the target top Y and the collider, or null.
   */
  findMantle(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    maxReach: number
  ): { top: number; collider: Collider } | null {
    // Probe a little in front of the player at chest level.
    const probeX = pos.x + forward.x * (radius + 0.35);
    const probeZ = pos.z + forward.z * (radius + 0.35);
    let best: { top: number; collider: Collider } | null = null;

    for (const c of this.colliders) {
      if (!c.mantle) continue;
      // Probe point must be within the box footprint (XZ).
      if (
        probeX < c.min.x - 0.05 ||
        probeX > c.max.x + 0.05 ||
        probeZ < c.min.z - 0.05 ||
        probeZ > c.max.z + 0.05
      ) {
        continue;
      }
      const top = c.max.y;
      // Top must be above the feet but within reach.
      if (top <= pos.y + 0.1) continue;
      if (top - pos.y > maxReach) continue;
      if (!best || top < best.top) best = { top, collider: c };
    }
    return best;
  }

  /**
   * Find a low obstacle directly in front of the player that can be vaulted.
   * Requires the top to sit within [feet, feet+maxTop] and the obstacle face
   * to be within `reach`.
   */
  findVault(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    reach: number,
    maxTop: number
  ): { collider: Collider; top: number; farZ: THREE.Vector3 } | null {
    const fx = pos.x + forward.x * (radius + reach);
    const fz = pos.z + forward.z * (radius + reach);
    let best: { collider: Collider; top: number; farZ: THREE.Vector3 } | null = null;
    for (const c of this.colliders) {
      const top = c.max.y;
      if (top < pos.y + 0.25 || top > pos.y + maxTop) continue;
      // The probe line from player to `reach` ahead must cross the box footprint.
      // Cheap test: is the forward probe point inside the box footprint, OR is
      // the player already adjacent to the near face?
      const nearX = Math.min(Math.max(pos.x, c.min.x), c.max.x);
      const nearZ = Math.min(Math.max(pos.z, c.min.z), c.max.z);
      const d = Math.hypot(pos.x - nearX, pos.z - nearZ);
      const probeInside =
        fx >= c.min.x && fx <= c.max.x && fz >= c.min.z && fz <= c.max.z;
      if (d > radius + reach && !probeInside) continue;
      // Must be roughly in front (dot of forward and direction to box > 0).
      const toBox = new THREE.Vector3(nearX - pos.x, 0, nearZ - pos.z);
      if (toBox.lengthSq() > 1e-4 && forward.dot(toBox.normalize()) < 0.3) continue;
      if (!best || top < best.top) {
        best = { collider: c, top, farZ: new THREE.Vector3() };
      }
    }
    return best;
  }
}
