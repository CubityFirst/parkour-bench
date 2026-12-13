import type { Vector3Like } from 'three';

export interface Collider {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Whether this surface can be used for wall running. */
  canWallRun: boolean;
  /** Loose category used by gameplay systems and the test harness. */
  tag: string;
}

export interface Aabb {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * The entire level's static collision is a collection of axis-aligned boxes.
 * Rooftops are the top faces of building volumes, which keeps ground checks,
 * wall runs, ledges and vault detection extremely predictable.
 */
export class CollisionWorld {
  readonly boxes: Collider[] = [];

  addBox(
    centerX: number,
    bottom: number,
    centerZ: number,
    width: number,
    height: number,
    depth: number,
    tag = 'solid',
    canWallRun = true,
  ): Collider {
    return this.addAabb(
      centerX - width / 2,
      bottom,
      centerZ - depth / 2,
      centerX + width / 2,
      bottom + height,
      centerZ + depth / 2,
      tag,
      canWallRun,
    );
  }

  addAabb(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    tag = 'solid',
    canWallRun = true,
  ): Collider {
    const collider: Collider = { minX, minY, minZ, maxX, maxY, maxZ, tag, canWallRun };
    this.boxes.push(collider);
    return collider;
  }

  /** Returns every box intersecting the given AABB (inclusive of touching faces). */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[] = [],
  ): Collider[] {
    out.length = 0;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]!;
      if (
        b.minX <= maxX &&
        b.maxX >= minX &&
        b.minY <= maxY &&
        b.maxY >= minY &&
        b.minZ <= maxZ &&
        b.maxZ >= minZ
      ) {
        out.push(b);
      }
    }
    return out;
  }

  overlaps(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    padding = 0,
  ): Collider | null {
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]!;
      if (
        b.minX < maxX - padding &&
        b.maxX > minX + padding &&
        b.minY < maxY - padding &&
        b.maxY > minY + padding &&
        b.minZ < maxZ - padding &&
        b.maxZ > minZ + padding
      ) {
        return b;
      }
    }
    return null;
  }

  /**
   * Finds the highest solid top face below `fromY` around a point.
   * Used by vaulting and by the test harness to reason about the route.
   */
  supportHeightAt(x: number, z: number, fromY: number, radius = 0.25): number | null {
    let best: number | null = null;
    for (const b of this.boxes) {
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ &&
        b.maxY <= fromY + 0.05
      ) {
        if (best === null || b.maxY > best) best = b.maxY;
      }
    }
    return best;
  }

  /** Slab raycast used for vault detection and debug tooling. */
  raycast(
    origin: Vector3Like,
    direction: Vector3Like,
    maxDistance: number,
    canWallRunOnly = false,
  ): { collider: Collider; distance: number; tFar: number } | null {
    let closest: { collider: Collider; distance: number; tFar: number } | null = null;
    const invX = 1 / (direction.x || 1e-9);
    const invY = 1 / (direction.y || 1e-9);
    const invZ = 1 / (direction.z || 1e-9);

    for (const b of this.boxes) {
      if (canWallRunOnly && !b.canWallRun) continue;

      let tmin = 0;
      let tmax = maxDistance;

      const tx1 = (b.minX - origin.x) * invX;
      const tx2 = (b.maxX - origin.x) * invX;
      const ty1 = (b.minY - origin.y) * invY;
      const ty2 = (b.maxY - origin.y) * invY;
      const tz1 = (b.minZ - origin.z) * invZ;
      const tz2 = (b.maxZ - origin.z) * invZ;

      const tNearX = Math.min(tx1, tx2);
      const tFarX = Math.max(tx1, tx2);
      const tNearY = Math.min(ty1, ty2);
      const tFarY = Math.max(ty1, ty2);
      const tNearZ = Math.min(tz1, tz2);
      const tFarZ = Math.max(tz1, tz2);

      tmin = Math.max(tNearX, tNearY, tNearZ);
      tmax = Math.min(tFarX, tFarY, tFarZ);

      if (tmax < tmin || tmax < 0 || tmin > maxDistance) continue;

      const distance = Math.max(tmin, 0);
      if (!closest || distance < closest.distance) {
        closest = { collider: b, distance, tFar: tmax };
      }
    }

    return closest;
  }

  get count(): number {
    return this.boxes.length;
  }
}
