import * as THREE from 'three';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface CollisionObject {
  aabb: AABB;
  isWallRunnable?: boolean;
  isVaultable?: boolean;
  normal?: THREE.Vector3; // face normal for wall-run surface
}

export class CollisionWorld {
  objects: CollisionObject[] = [];

  add(obj: CollisionObject) {
    this.objects.push(obj);
  }

  addBox(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    opts: { isWallRunnable?: boolean; isVaultable?: boolean } = {}
  ) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    this.objects.push({
      aabb: {
        min: new THREE.Vector3(cx - hx, cy - hy, cz - hz),
        max: new THREE.Vector3(cx + hx, cy + hy, cz + hz),
      },
      ...opts,
    });
  }

  // Sweep a capsule (approximated as AABB) through the world.
  // Returns the final safe position and whether on ground.
  resolveAABB(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    halfW: number,
    halfH: number,
    dt: number
  ): { pos: THREE.Vector3; vel: THREE.Vector3; onGround: boolean; onWall: THREE.Vector3 | null } {
    const next = pos.clone().addScaledVector(vel, dt);
    let onGround = false;
    let onWall: THREE.Vector3 | null = null;

    for (const obj of this.objects) {
      const { min, max } = obj.aabb;
      // Broad phase
      if (
        next.x + halfW < min.x || next.x - halfW > max.x ||
        next.y + halfH * 2 < min.y || next.y > max.y + 0.05 ||
        next.z + halfW < min.z || next.z - halfW > max.z
      ) continue;

      // Penetration depth per axis
      const ox = Math.min(next.x + halfW - min.x, max.x - (next.x - halfW));
      const oy = Math.min(next.y + halfH * 2 - min.y, max.y - next.y);
      const oz = Math.min(next.z + halfW - min.z, max.z - (next.z - halfW));

      if (ox <= 0 || oy <= 0 || oz <= 0) continue;

      // Push out along smallest penetration axis
      if (oy <= ox && oy <= oz) {
        // vertical
        if (next.y + halfH * 2 - min.y < max.y - next.y) {
          next.y = min.y - halfH * 2;
          if (vel.y > 0) vel.y = 0;
        } else {
          next.y = max.y;
          onGround = true;
          if (vel.y < 0) vel.y = 0;
        }
      } else if (ox <= oz) {
        if (next.x + halfW - min.x < max.x - (next.x - halfW)) {
          next.x = min.x - halfW;
        } else {
          next.x = max.x + halfW;
        }
        if (obj.isWallRunnable) {
          onWall = new THREE.Vector3(vel.x < 0 ? 1 : -1, 0, 0);
        }
        vel.x = 0;
      } else {
        if (next.z + halfW - min.z < max.z - (next.z - halfW)) {
          next.z = min.z - halfW;
        } else {
          next.z = max.z + halfW;
        }
        if (obj.isWallRunnable) {
          onWall = new THREE.Vector3(0, 0, vel.z < 0 ? 1 : -1);
        }
        vel.z = 0;
      }
    }

    return { pos: next, vel, onGround, onWall };
  }

  // Find a nearby wall-runnable surface within reach distance (for wall-run initiation)
  findNearbyWall(
    pos: THREE.Vector3,
    halfW: number,
    halfH: number,
    reach = 0.5
  ): { normal: THREE.Vector3; side: number } | null {
    for (const obj of this.objects) {
      if (!obj.isWallRunnable) continue;
      const { min, max } = obj.aabb;
      if (pos.y + halfH * 2 < min.y || pos.y > max.y) continue;

      // X-axis walls (wall extends along Z): player runs in Z, wall to left or right in X
      if (pos.z + halfW >= min.z && pos.z - halfW <= max.z) {
        // Wall to the LEFT of player (wall right face = max.x, player left edge = pos.x - halfW)
        const dLeft = pos.x - halfW - max.x;
        if (dLeft >= -reach && dLeft <= 0.05) {
          // Wall is left side: normal points RIGHT (away from wall, toward player)
          return { normal: new THREE.Vector3(1, 0, 0), side: -1 };
        }
        // Wall to the RIGHT of player (wall left face = min.x, player right edge = pos.x + halfW)
        const dRight = min.x - (pos.x + halfW);
        if (dRight >= -reach && dRight <= 0.05) {
          // Wall is right side: normal points LEFT (away from wall, toward player)
          return { normal: new THREE.Vector3(-1, 0, 0), side: 1 };
        }
      }

      // Z-axis walls (wall extends along X): player runs in X, wall in front or behind in Z
      if (pos.x + halfW >= min.x && pos.x - halfW <= max.x) {
        // Wall in front (negative Z direction)
        const dFront = min.z - (pos.z - halfW);
        if (dFront >= -reach && dFront <= 0.05) {
          return { normal: new THREE.Vector3(0, 0, 1), side: 1 };
        }
        // Wall behind
        const dBack = pos.z + halfW - max.z;
        if (dBack >= -reach && dBack <= 0.05) {
          return { normal: new THREE.Vector3(0, 0, -1), side: -1 };
        }
      }
    }
    return null;
  }

  // Find floor height under a point (for coyote time and respawn snap)
  floorBelow(x: number, z: number, fromY: number): number | null {
    let best: number | null = null;
    for (const obj of this.objects) {
      const { min, max } = obj.aabb;
      if (x >= min.x && x <= max.x && z >= min.z && z <= max.z) {
        if (max.y <= fromY + 0.1) {
          if (best === null || max.y > best) best = max.y;
        }
      }
    }
    return best;
  }

  // Check if there's a vaultable obstacle in front
  findVaultable(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    halfW: number
  ): AABB | null {
    const reach = 1.2;
    const ahead = pos.clone().addScaledVector(dir, reach);
    for (const obj of this.objects) {
      if (!obj.isVaultable) continue;
      const { min, max } = obj.aabb;
      const h = max.y - min.y;
      if (h > 1.5) continue; // too tall
      if (
        ahead.x >= min.x - halfW && ahead.x <= max.x + halfW &&
        ahead.z >= min.z - halfW && ahead.z <= max.z + halfW &&
        pos.y <= max.y + 0.3 && pos.y >= min.y - 0.1
      ) {
        return obj.aabb;
      }
    }
    return null;
  }
}
