import * as THREE from 'three';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface CollisionBox {
  aabb: AABB;
  isWallRunnable?: boolean;
  isVaultable?: boolean;
  normal?: THREE.Vector3; // wall-run surface normal
}

export class CollisionWorld {
  boxes: CollisionBox[] = [];

  add(box: CollisionBox) {
    this.boxes.push(box);
  }

  addFromMesh(mesh: THREE.Mesh, opts: Partial<CollisionBox> = {}) {
    const bbox = new THREE.Box3().setFromObject(mesh);
    this.add({ aabb: { min: bbox.min.clone(), max: bbox.max.clone() }, ...opts });
  }

  // Sweep AABB along delta, returns new position and collisions
  sweepAABB(
    pos: THREE.Vector3,
    halfW: number,
    halfH: number,
    delta: THREE.Vector3
  ): { pos: THREE.Vector3; grounded: boolean; hitCeiling: boolean; wallNormal: THREE.Vector3 | null } {
    const result = pos.clone().add(delta);
    let grounded = false;
    let hitCeiling = false;
    let wallNormal: THREE.Vector3 | null = null;

    // Simple axis-by-axis sweep
    const pMin = new THREE.Vector3(result.x - halfW, result.y, result.z - halfW);
    const pMax = new THREE.Vector3(result.x + halfW, result.y + halfH * 2, result.z + halfW);

    for (const box of this.boxes) {
      const { min, max } = box.aabb;

      if (pMax.x <= min.x || pMin.x >= max.x) continue;
      // 0.02 tolerance: lets a player resting exactly at max.y still be detected as grounded
      if (pMax.y <= min.y || pMin.y >= max.y + 0.02) continue;
      if (pMax.z <= min.z || pMin.z >= max.z) continue;

      // Penetration depths
      const ox = Math.min(pMax.x - min.x, max.x - pMin.x);
      const oy = Math.min(pMax.y - min.y, max.y - pMin.y);
      const oz = Math.min(pMax.z - min.z, max.z - pMin.z);

      // Resolve smallest penetration axis
      if (oy <= ox && oy <= oz) {
        // Vertical
        if (delta.y <= 0) {
          // Landing on top of surface
          result.y = max.y;
          grounded = true;
        } else {
          // Hitting ceiling from below
          result.y = min.y - halfH * 2;
          hitCeiling = true;
        }
      } else if (ox <= oz) {
        // X wall
        if (result.x < (min.x + max.x) / 2) {
          result.x = min.x - halfW - 0.001;
          wallNormal = new THREE.Vector3(-1, 0, 0);
        } else {
          result.x = max.x + halfW + 0.001;
          wallNormal = new THREE.Vector3(1, 0, 0);
        }
      } else {
        // Z wall
        if (result.z < (min.z + max.z) / 2) {
          result.z = min.z - halfW - 0.001;
          wallNormal = new THREE.Vector3(0, 0, -1);
        } else {
          result.z = max.z + halfW + 0.001;
          wallNormal = new THREE.Vector3(0, 0, 1);
        }
      }

      // Recompute pMin/pMax after resolve
      pMin.set(result.x - halfW, result.y, result.z - halfW);
      pMax.set(result.x + halfW, result.y + halfH * 2, result.z + halfW);
    }

    return { pos: result, grounded, hitCeiling, wallNormal };
  }

  isGrounded(pos: THREE.Vector3, halfW: number): boolean {
    const testY = pos.y - 0.08;
    for (const box of this.boxes) {
      const { min, max } = box.aabb;
      if (pos.x - halfW < max.x && pos.x + halfW > min.x &&
        pos.z - halfW < max.z && pos.z + halfW > min.z &&
        testY >= min.y - 0.05 && testY <= max.y + 0.05) return true;
    }
    return false;
  }

  // Check wall to the left/right of player for wall-running
  checkWallRun(pos: THREE.Vector3, forward: THREE.Vector3, halfW: number, height: number): {
    side: 'left' | 'right' | null;
    wallNormal: THREE.Vector3;
  } {
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const checkDist = halfW + 0.4;

    for (const side of ['left', 'right'] as const) {
      const dir = side === 'right' ? right : right.clone().negate();
      const checkPos = pos.clone().add(dir.clone().multiplyScalar(checkDist));

      for (const box of this.boxes) {
        const { min, max } = box.aabb;
        const midY = pos.y + height;
        if (midY < min.y || midY > max.y) continue;
        if (checkPos.x >= min.x && checkPos.x <= max.x &&
          checkPos.z >= min.z && checkPos.z <= max.z) {
          return { side, wallNormal: dir.clone().negate() };
        }
      }
    }
    return { side: null, wallNormal: new THREE.Vector3() };
  }

  // Find vaultable obstacle directly ahead
  findVaultTarget(pos: THREE.Vector3, forward: THREE.Vector3, halfW: number): CollisionBox | null {
    const checkPos = pos.clone().add(forward.clone().multiplyScalar(halfW + 0.6));
    const checkY = pos.y;

    for (const box of this.boxes) {
      if (!box.isVaultable) continue;
      const { min, max } = box.aabb;
      const h = max.y - min.y;
      if (h > 1.5) continue; // too tall
      if (checkPos.x >= min.x - 0.2 && checkPos.x <= max.x + 0.2 &&
        checkPos.z >= min.z - 0.2 && checkPos.z <= max.z + 0.2 &&
        checkY < max.y && checkY > min.y - 0.3) {
        return box;
      }
    }
    return null;
  }

  // Find ledge above player for mantling
  findLedge(pos: THREE.Vector3, forward: THREE.Vector3, halfW: number): number | null {
    const checkPos = pos.clone().add(forward.clone().multiplyScalar(halfW + 0.4));
    for (const box of this.boxes) {
      const { min, max } = box.aabb;
      const topY = max.y;
      if (topY < pos.y + 0.5 || topY > pos.y + 2.2) continue;
      if (checkPos.x >= min.x - 0.1 && checkPos.x <= max.x + 0.1 &&
        checkPos.z >= min.z - 0.1 && checkPos.z <= max.z + 0.1) {
        return topY;
      }
    }
    return null;
  }
}
