export type ColliderKind = 'roof' | 'wall' | 'obstacle' | 'duct' | 'wallrun' | 'railing' | 'prop';

export interface Collider {
  id: string;
  kind: ColliderKind;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Vertical surface that supports wall-running. */
  wallRun?: boolean;
  /** Low obstacle that can be cleared with the vault move. */
  vaultable?: boolean;
}

export interface BoxSpec {
  id: string;
  kind: ColliderKind;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  wallRun?: boolean;
  vaultable?: boolean;
}

export interface RayHit {
  collider: Collider;
  /** Distance along the ray to the entry point (0 when the origin is already inside). */
  tEnter: number;
  /** Distance along the ray to the exit point. */
  tExit: number;
}

/**
 * Lightweight static AABB collision world.
 * There are only a few dozen colliders, so linear scans are faster than maintaining a broadphase.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];

  addBox(spec: BoxSpec): Collider {
    const collider: Collider = { ...spec };
    this.colliders.push(collider);
    return collider;
  }

  /** True when a player-sized AABB intersects any solid collider. */
  isBlocked(
    x: number,
    y: number,
    z: number,
    halfWidth: number,
    height: number,
    ignoreId?: string,
  ): boolean {
    const minX = x - halfWidth;
    const maxX = x + halfWidth;
    const minY = y;
    const maxY = y + height;
    const minZ = z - halfWidth;
    const maxZ = z + halfWidth;

    for (const c of this.colliders) {
      if (ignoreId && c.id === ignoreId) continue;
      if (minX < c.maxX && maxX > c.minX && minY < c.maxY && maxY > c.minY && minZ < c.maxZ && maxZ > c.minZ) {
        return true;
      }
    }
    return false;
  }

  /** True if there is a walkable surface directly below the given point. */
  hasSupportNear(x: number, z: number, y: number, toleranceUp = 0.35, toleranceDown = 0.5): boolean {
    for (const c of this.colliders) {
      if (x < c.minX - 0.02 || x > c.maxX + 0.02 || z < c.minZ - 0.02 || z > c.maxZ + 0.02) continue;
      if (c.maxY <= y + toleranceUp && c.maxY >= y - toleranceDown) return true;
    }
    return false;
  }

  /**
   * 2D slab raycast on the XZ plane. Boxes are optionally expanded by `expand`
   * (used to treat the player as a circle-ish footprint during vault/ledge scans).
   */
  raycastXZ(
    originX: number,
    originZ: number,
    dirX: number,
    dirZ: number,
    maxDistance: number,
    filter?: (collider: Collider) => boolean,
    expand = 0,
  ): RayHit | null {
    let best: RayHit | null = null;
    const len = Math.hypot(dirX, dirZ);
    if (len < 1e-6) return null;
    const dx = dirX / len;
    const dz = dirZ / len;

    for (const c of this.colliders) {
      if (filter && !filter(c)) continue;
      const minX = c.minX - expand;
      const maxX = c.maxX + expand;
      const minZ = c.minZ - expand;
      const maxZ = c.maxZ + expand;

      let tMin = -Infinity;
      let tMax = Infinity;

      if (Math.abs(dx) < 1e-8) {
        if (originX < minX || originX > maxX) continue;
      } else {
        const inv = 1 / dx;
        let t1 = (minX - originX) * inv;
        let t2 = (maxX - originX) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
      }

      if (Math.abs(dz) < 1e-8) {
        if (originZ < minZ || originZ > maxZ) continue;
      } else {
        const inv = 1 / dz;
        let t1 = (minZ - originZ) * inv;
        let t2 = (maxZ - originZ) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
      }

      if (tMin > tMax || tMax < 0) continue;
      const tEnter = Math.max(0, tMin);
      if (tEnter > maxDistance) continue;
      if (!best || tEnter < best.tEnter) {
        best = { collider: c, tEnter, tExit: tMax };
      }
    }
    return best;
  }
}
