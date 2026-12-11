import * as THREE from 'three';

export type ColliderTag =
  | 'ground'
  | 'wallrun'
  | 'vault'
  | 'wall'
  | 'finish'
  | 'hazard';

export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  tags: Set<ColliderTag>;
}

export interface SweepResult {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  grounded: boolean;
  groundCollider: Collider | null;
  hitCeiling: boolean;
  collidedX: boolean;
  collidedZ: boolean;
  sideCollider: Collider | null;
  sideNormal: THREE.Vector3 | null;
}

const EPS = 1e-4;

/**
 * Minimal static AABB world. All world geometry is represented as axis-aligned
 * boxes tagged with gameplay meaning (ground, wallrun surface, vault target...).
 * Movement is resolved by sweeping per-axis against every box, which is cheap
 * enough at this scene scale and avoids tunneling at the speeds this game uses.
 */
export class CollisionWorld {
  colliders: Collider[] = [];

  add(
    center: THREE.Vector3,
    size: THREE.Vector3,
    tags: ColliderTag[] = ['ground', 'wall']
  ): Collider {
    const half = size.clone().multiplyScalar(0.5);
    const collider: Collider = {
      min: center.clone().sub(half),
      max: center.clone().add(half),
      tags: new Set(tags),
    };
    this.colliders.push(collider);
    return collider;
  }

  addBox(min: THREE.Vector3, max: THREE.Vector3, tags: ColliderTag[]): Collider {
    const collider: Collider = { min: min.clone(), max: max.clone(), tags: new Set(tags) };
    this.colliders.push(collider);
    return collider;
  }

  private boxesOverlap(
    aMin: THREE.Vector3,
    aMax: THREE.Vector3,
    bMin: THREE.Vector3,
    bMax: THREE.Vector3
  ): boolean {
    return (
      aMin.x < bMax.x &&
      aMax.x > bMin.x &&
      aMin.y < bMax.y &&
      aMax.y > bMin.y &&
      aMin.z < bMax.z &&
      aMax.z > bMin.z
    );
  }

  /** Moves an AABB (center + halfExtents) by delta, resolving collisions axis by axis. */
  sweep(center: THREE.Vector3, halfExtents: THREE.Vector3, delta: THREE.Vector3, velocity: THREE.Vector3): SweepResult {
    const pos = center.clone();
    let grounded = false;
    let groundCollider: Collider | null = null;
    let hitCeiling = false;
    let collidedX = false;
    let collidedZ = false;
    let sideCollider: Collider | null = null;
    let sideNormal: THREE.Vector3 | null = null;

    // X axis
    if (Math.abs(delta.x) > 0) {
      pos.x += delta.x;
      const min = new THREE.Vector3(pos.x - halfExtents.x, pos.y - halfExtents.y, pos.z - halfExtents.z);
      const max = new THREE.Vector3(pos.x + halfExtents.x, pos.y + halfExtents.y, pos.z + halfExtents.z);
      for (const c of this.colliders) {
        if (!this.boxesOverlap(min, max, c.min, c.max)) continue;
        if (delta.x > 0) {
          pos.x = c.min.x - halfExtents.x - EPS;
        } else {
          pos.x = c.max.x + halfExtents.x + EPS;
        }
        velocity.x = 0;
        collidedX = true;
        sideCollider = c;
        sideNormal = new THREE.Vector3(delta.x > 0 ? -1 : 1, 0, 0);
        min.x = pos.x - halfExtents.x;
        max.x = pos.x + halfExtents.x;
      }
    }

    // Z axis
    if (Math.abs(delta.z) > 0) {
      pos.z += delta.z;
      const min = new THREE.Vector3(pos.x - halfExtents.x, pos.y - halfExtents.y, pos.z - halfExtents.z);
      const max = new THREE.Vector3(pos.x + halfExtents.x, pos.y + halfExtents.y, pos.z + halfExtents.z);
      for (const c of this.colliders) {
        if (!this.boxesOverlap(min, max, c.min, c.max)) continue;
        if (delta.z > 0) {
          pos.z = c.min.z - halfExtents.z - EPS;
        } else {
          pos.z = c.max.z + halfExtents.z + EPS;
        }
        velocity.z = 0;
        collidedZ = true;
        sideCollider = c;
        sideNormal = new THREE.Vector3(0, 0, delta.z > 0 ? -1 : 1);
        min.z = pos.z - halfExtents.z;
        max.z = pos.z + halfExtents.z;
      }
    }

    // Y axis
    if (Math.abs(delta.y) > 0) {
      pos.y += delta.y;
      const min = new THREE.Vector3(pos.x - halfExtents.x, pos.y - halfExtents.y, pos.z - halfExtents.z);
      const max = new THREE.Vector3(pos.x + halfExtents.x, pos.y + halfExtents.y, pos.z + halfExtents.z);
      for (const c of this.colliders) {
        if (!this.boxesOverlap(min, max, c.min, c.max)) continue;
        if (delta.y > 0) {
          pos.y = c.min.y - halfExtents.y - EPS;
          hitCeiling = true;
        } else {
          pos.y = c.max.y + halfExtents.y + EPS;
          grounded = true;
          groundCollider = c;
        }
        velocity.y = 0;
        min.y = pos.y - halfExtents.y;
        max.y = pos.y + halfExtents.y;
      }
    }

    // Extra grounded check: small probe downward even if we didn't move this frame,
    // so standing still on a platform still reports grounded.
    if (!grounded) {
      const probeMin = new THREE.Vector3(pos.x - halfExtents.x, pos.y - halfExtents.y - 0.08, pos.z - halfExtents.z);
      const probeMax = new THREE.Vector3(pos.x + halfExtents.x, pos.y - halfExtents.y + EPS, pos.z + halfExtents.z);
      for (const c of this.colliders) {
        if (this.boxesOverlap(probeMin, probeMax, c.min, c.max)) {
          grounded = true;
          groundCollider = c;
          break;
        }
      }
    }

    return { position: pos, velocity, grounded, groundCollider, hitCeiling, collidedX, collidedZ, sideCollider, sideNormal };
  }

  /** Checks whether an AABB centered at `center` overlaps any collider carrying `tag`. */
  overlapsTag(center: THREE.Vector3, halfExtents: THREE.Vector3, tag: ColliderTag): boolean {
    const min = new THREE.Vector3(center.x - halfExtents.x, center.y - halfExtents.y, center.z - halfExtents.z);
    const max = new THREE.Vector3(center.x + halfExtents.x, center.y + halfExtents.y, center.z + halfExtents.z);
    for (const c of this.colliders) {
      if (!c.tags.has(tag)) continue;
      if (this.boxesOverlap(min, max, c.min, c.max)) return true;
    }
    return false;
  }

  /** Finds a wallrun-tagged collider adjacent to a vertical side probe box. */
  probeWall(center: THREE.Vector3, halfExtents: THREE.Vector3, direction: THREE.Vector3, distance: number): Collider | null {
    const probeCenter = center.clone().add(direction.clone().normalize().multiplyScalar(halfExtents.x + distance));
    const min = new THREE.Vector3(
      probeCenter.x - 0.15,
      center.y - halfExtents.y * 0.6,
      probeCenter.z - 0.15
    );
    const max = new THREE.Vector3(probeCenter.x + 0.15, center.y + halfExtents.y * 0.6, probeCenter.z + 0.15);
    for (const c of this.colliders) {
      if (!c.tags.has('wallrun')) continue;
      if (this.boxesOverlap(min, max, c.min, c.max)) return c;
    }
    return null;
  }

  /** Finds a vault-tagged collider directly in front within range and below max height. */
  probeVault(center: THREE.Vector3, forward: THREE.Vector3, maxDistance: number, playerHalfHeight: number): Collider | null {
    const feetY = center.y - playerHalfHeight;
    const probeCenter = center.clone().add(forward.clone().normalize().multiplyScalar(maxDistance * 0.5));
    const min = new THREE.Vector3(probeCenter.x - 0.5, feetY - 0.1, probeCenter.z - 0.5);
    const max = new THREE.Vector3(probeCenter.x + 0.5, feetY + 1.3, probeCenter.z + 0.5);
    for (const c of this.colliders) {
      if (!c.tags.has('vault')) continue;
      if (this.boxesOverlap(min, max, c.min, c.max)) return c;
    }
    return null;
  }

  /** Finds reachable ledge top near the player for mantle: a ground box whose top is
   *  slightly above current position and has clearance above it. */
  probeLedge(center: THREE.Vector3, forward: THREE.Vector3, halfExtents: THREE.Vector3): { top: number; collider: Collider } | null {
    const feetY = center.y - halfExtents.y;
    const probeCenter = center.clone().add(forward.clone().normalize().multiplyScalar(0.6));
    const min = new THREE.Vector3(probeCenter.x - 0.3, feetY - 0.1, probeCenter.z - 0.3);
    const max = new THREE.Vector3(probeCenter.x + 0.3, feetY + 1.1, probeCenter.z + 0.3);
    let best: { top: number; collider: Collider } | null = null;
    for (const c of this.colliders) {
      if (!c.tags.has('ground')) continue;
      if (!this.boxesOverlap(min, max, c.min, c.max)) continue;
      if (c.max.y <= feetY + 0.05) continue;
      // require clearance above the ledge top for the player's full height
      const clearMin = new THREE.Vector3(probeCenter.x - 0.3, c.max.y, probeCenter.z - 0.3);
      const clearMax = new THREE.Vector3(probeCenter.x + 0.3, c.max.y + halfExtents.y * 2 + 0.2, probeCenter.z + 0.3);
      let blocked = false;
      for (const other of this.colliders) {
        if (other === c) continue;
        if (this.boxesOverlap(clearMin, clearMax, other.min, other.max)) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      if (!best || c.max.y < best.top) best = { top: c.max.y, collider: c };
    }
    return best;
  }
}
