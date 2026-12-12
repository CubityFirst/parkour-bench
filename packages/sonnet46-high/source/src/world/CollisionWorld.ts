import * as THREE from 'three';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
  isWallRunnable?: boolean;
  isVaultable?: boolean;
  checkpointIndex?: number;
  isFinish?: boolean;
  isTrigger?: boolean;
}

export interface CollisionResult {
  hit: boolean;
  normal: THREE.Vector3;
  depth: number;
  onGround: boolean;
  wallRunNormal?: THREE.Vector3;
  vaultable?: boolean;
  checkpointIndex?: number;
  isFinish?: boolean;
}

export class CollisionWorld {
  boxes: AABB[] = [];

  addBox(min: THREE.Vector3, max: THREE.Vector3, opts: Partial<AABB> = {}) {
    this.boxes.push({ min, max, ...opts });
  }

  // Sweep player AABB against world, returns resolved position and collision info
  sweepPlayer(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    halfExtents: THREE.Vector3,
    dt: number
  ): { pos: THREE.Vector3; vel: THREE.Vector3; onGround: boolean; wallRunNormal?: THREE.Vector3; vaultable?: boolean; checkpointIndex?: number; isFinish?: boolean } {
    let p = pos.clone();
    let v = vel.clone();
    let onGround = false;
    let wallRunNormal: THREE.Vector3 | undefined;
    let vaultable = false;
    let checkpointIndex: number | undefined;
    let isFinish = false;

    const steps = 3;
    const subDt = dt / steps;

    for (let step = 0; step < steps; step++) {
      const newP = p.clone().addScaledVector(v, subDt);
      const pMin = newP.clone().sub(halfExtents);
      const pMax = newP.clone().add(halfExtents);

      for (const box of this.boxes) {
        if (box.isTrigger) {
          // Trigger check at current pos
          const cp = p.clone();
          const cm = cp.clone().sub(halfExtents);
          const cM = cp.clone().add(halfExtents);
          if (this.overlaps(cm, cM, box.min, box.max)) {
            if (box.checkpointIndex !== undefined) checkpointIndex = box.checkpointIndex;
            if (box.isFinish) isFinish = true;
          }
          continue;
        }

        if (!this.overlaps(pMin, pMax, box.min, box.max)) continue;

        const overlapX = Math.min(pMax.x, box.max.x) - Math.max(pMin.x, box.min.x);
        const overlapY = Math.min(pMax.y, box.max.y) - Math.max(pMin.y, box.min.y);
        const overlapZ = Math.min(pMax.z, box.max.z) - Math.max(pMin.z, box.min.z);

        if (box.isVaultable && overlapY < 0.6) {
          vaultable = true;
          continue;
        }

        // Resolve smallest overlap axis
        const minOverlap = Math.min(overlapX, overlapY, overlapZ);
        if (minOverlap === overlapY) {
          if (p.y > box.min.y + (box.max.y - box.min.y) * 0.5) {
            newP.y = box.max.y + halfExtents.y;
            if (v.y < 0) { v.y = 0; onGround = true; }
          } else {
            newP.y = box.min.y - halfExtents.y;
            if (v.y > 0) v.y = 0;
          }
        } else if (minOverlap === overlapX) {
          const nx = p.x < (box.min.x + box.max.x) * 0.5 ? -1 : 1;
          newP.x = nx < 0 ? box.min.x - halfExtents.x : box.max.x + halfExtents.x;
          if (box.isWallRunnable && Math.abs(v.y) < 2 && Math.abs(v.x) > 2) {
            wallRunNormal = new THREE.Vector3(nx, 0, 0);
          }
          v.x = 0;
        } else {
          const nz = p.z < (box.min.z + box.max.z) * 0.5 ? -1 : 1;
          newP.z = nz < 0 ? box.min.z - halfExtents.z : box.max.z + halfExtents.z;
          if (box.isWallRunnable && Math.abs(v.y) < 2 && Math.abs(v.z) > 2) {
            wallRunNormal = new THREE.Vector3(0, 0, nz);
          }
          v.z = 0;
        }

        // Update pMin/pMax for subsequent checks in same step
        pMin.copy(newP).sub(halfExtents);
        pMax.copy(newP).add(halfExtents);
      }

      p.copy(newP);
    }

    return { pos: p, vel: v, onGround, wallRunNormal, vaultable, checkpointIndex, isFinish };
  }

  private overlaps(aMin: THREE.Vector3, aMax: THREE.Vector3, bMin: THREE.Vector3, bMax: THREE.Vector3): boolean {
    return aMax.x > bMin.x && aMin.x < bMax.x &&
           aMax.y > bMin.y && aMin.y < bMax.y &&
           aMax.z > bMin.z && aMin.z < bMax.z;
  }

  // Ground probe slightly below player feet
  isOnGround(pos: THREE.Vector3, halfExtents: THREE.Vector3, margin = 0.08): boolean {
    const pMin = new THREE.Vector3(pos.x - halfExtents.x + 0.05, pos.y - halfExtents.y - margin, pos.z - halfExtents.z + 0.05);
    const pMax = new THREE.Vector3(pos.x + halfExtents.x - 0.05, pos.y - halfExtents.y, pos.z + halfExtents.z - 0.05);
    for (const box of this.boxes) {
      if (box.isTrigger) continue;
      if (this.overlaps(pMin, pMax, box.min, box.max)) return true;
    }
    return false;
  }

  // Check for wall on left/right of player for wall running
  checkWall(pos: THREE.Vector3, halfExtents: THREE.Vector3, side: 'left' | 'right', dir: THREE.Vector3): THREE.Vector3 | null {
    const offset = side === 'left' ? -1 : 1;
    const right = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    const probe = pos.clone().addScaledVector(right, offset * (halfExtents.x + 0.2));
    const pMin = new THREE.Vector3(probe.x - 0.1, pos.y - halfExtents.y + 0.3, probe.z - 0.1);
    const pMax = new THREE.Vector3(probe.x + 0.1, pos.y + halfExtents.y * 0.5, probe.z + 0.1);
    for (const box of this.boxes) {
      if (box.isTrigger || !box.isWallRunnable) continue;
      if (this.overlaps(pMin, pMax, box.min, box.max)) {
        return right.clone().multiplyScalar(offset);
      }
    }
    return null;
  }

  // Check if there is a vaultable object in front
  checkVault(pos: THREE.Vector3, forward: THREE.Vector3, halfExtents: THREE.Vector3): AABB | null {
    const probe = pos.clone().addScaledVector(forward, halfExtents.x + 0.5);
    const pMin = new THREE.Vector3(probe.x - 0.3, pos.y - halfExtents.y, probe.z - 0.3);
    const pMax = new THREE.Vector3(probe.x + 0.3, pos.y + 0.8, probe.z + 0.3);
    for (const box of this.boxes) {
      if (!box.isVaultable) continue;
      if (this.overlaps(pMin, pMax, box.min, box.max)) return box;
    }
    return null;
  }

  // Ledge check: is there a ledge we can mantle?
  checkLedge(pos: THREE.Vector3, forward: THREE.Vector3, halfExtents: THREE.Vector3): number | null {
    const probe = pos.clone().addScaledVector(forward, halfExtents.x + 0.4);
    // Check 0.3 to 1.0 above current pos
    for (let dy = 0.3; dy <= 1.0; dy += 0.1) {
      const testY = pos.y + dy;
      const pMin = new THREE.Vector3(probe.x - 0.25, testY - 0.15, probe.z - 0.25);
      const pMax = new THREE.Vector3(probe.x + 0.25, testY, probe.z + 0.25);
      let hasFloor = false;
      let hasSpace = true;
      for (const box of this.boxes) {
        if (box.isTrigger) continue;
        if (this.overlaps(pMin, pMax, box.min, box.max)) hasFloor = true;
        // Check head space at ledge
        const headMin = new THREE.Vector3(probe.x - 0.25, testY, probe.z - 0.25);
        const headMax = new THREE.Vector3(probe.x + 0.25, testY + 1.5, probe.z + 0.25);
        if (this.overlaps(headMin, headMax, box.min, box.max)) hasSpace = false;
      }
      if (hasFloor && hasSpace) return testY;
    }
    return null;
  }
}
