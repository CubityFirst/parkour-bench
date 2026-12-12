import * as THREE from 'three';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRunnable?: boolean;
  vaultable?: boolean;
  slideUnder?: boolean;
}

export class CollisionWorld {
  boxes: AABB[] = [];

  addBox(min: THREE.Vector3, max: THREE.Vector3, opts?: { wallRunnable?: boolean; vaultable?: boolean; slideUnder?: boolean }) {
    this.boxes.push({ min: min.clone(), max: max.clone(), ...opts });
  }

  getGroundHeight(x: number, z: number, currentY: number): number | null {
    let best: number | null = null;
    for (const b of this.boxes) {
      if (x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z) {
        if (b.max.y <= currentY + 0.1) {
          if (best === null || b.max.y > best) best = b.max.y;
        }
      }
    }
    return best;
  }

  checkWallCollision(pos: THREE.Vector3, radius: number, height: number): THREE.Vector3 {
    const push = new THREE.Vector3();
    const feetY = pos.y;
    const headY = pos.y + height;

    for (const b of this.boxes) {
      if (feetY >= b.max.y || headY <= b.min.y) continue;

      const closestX = Math.max(b.min.x, Math.min(pos.x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(pos.z, b.max.z));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < radius && dist > 0.0001) {
        const overlap = radius - dist;
        push.x += (dx / dist) * overlap;
        push.z += (dz / dist) * overlap;
      } else if (dist < 0.0001 && pos.x >= b.min.x && pos.x <= b.max.x && pos.z >= b.min.z && pos.z <= b.max.z) {
        const toLeft = pos.x - b.min.x;
        const toRight = b.max.x - pos.x;
        const toFront = pos.z - b.min.z;
        const toBack = b.max.z - pos.z;
        const minPush = Math.min(toLeft, toRight, toFront, toBack);
        if (minPush === toLeft) push.x -= toLeft + radius;
        else if (minPush === toRight) push.x += toRight + radius;
        else if (minPush === toFront) push.z -= toFront + radius;
        else push.z += toBack + radius;
      }
    }
    return push;
  }

  checkCeiling(x: number, z: number, headY: number): number | null {
    let lowest: number | null = null;
    for (const b of this.boxes) {
      if (x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z) {
        if (b.min.y > headY - 0.5 && b.min.y < headY + 1.0) {
          if (lowest === null || b.min.y < lowest) lowest = b.min.y;
        }
      }
    }
    return lowest;
  }

  findWallRun(pos: THREE.Vector3, velocity: THREE.Vector3, radius: number): { normal: THREE.Vector3; point: THREE.Vector3 } | null {
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (speed < 4) return null;

    const checkDist = radius + 0.5;
    let closestDist = Infinity;
    let result: { normal: THREE.Vector3; point: THREE.Vector3 } | null = null;

    for (const b of this.boxes) {
      if (!b.wallRunnable) continue;
      if (pos.y < b.min.y || pos.y > b.max.y - 0.5) continue;

      const sides: { nx: number; nz: number; dist: number }[] = [];
      if (pos.x < b.min.x) sides.push({ nx: -1, nz: 0, dist: b.min.x - pos.x });
      if (pos.x > b.max.x) sides.push({ nx: 1, nz: 0, dist: pos.x - b.max.x });
      if (pos.z < b.min.z) sides.push({ nx: 0, nz: -1, dist: b.min.z - pos.z });
      if (pos.z > b.max.z) sides.push({ nx: 0, nz: 1, dist: pos.z - b.max.z });

      for (const s of sides) {
        if (s.dist < checkDist && s.dist < closestDist) {
          if (s.nx !== 0) {
            if (pos.z >= b.min.z && pos.z <= b.max.z) {
              closestDist = s.dist;
              result = {
                normal: new THREE.Vector3(s.nx, 0, 0),
                point: new THREE.Vector3(s.nx > 0 ? b.max.x : b.min.x, pos.y, pos.z)
              };
            }
          } else {
            if (pos.x >= b.min.x && pos.x <= b.max.x) {
              closestDist = s.dist;
              result = {
                normal: new THREE.Vector3(0, 0, s.nz),
                point: new THREE.Vector3(pos.x, pos.y, s.nz > 0 ? b.max.z : b.min.z)
              };
            }
          }
        }
      }
    }
    return result;
  }

  findVaultTarget(pos: THREE.Vector3, forward: THREE.Vector3, height: number): { top: number; far: THREE.Vector3 } | null {
    const checkPos = pos.clone().add(forward.clone().multiplyScalar(1.2));
    for (const b of this.boxes) {
      if (!b.vaultable) continue;
      if (checkPos.x >= b.min.x && checkPos.x <= b.max.x && checkPos.z >= b.min.z && checkPos.z <= b.max.z) {
        const obstacleH = b.max.y - pos.y;
        if (obstacleH > 0.2 && obstacleH < 1.5) {
          const landPos = pos.clone().add(forward.clone().multiplyScalar(2.5));
          landPos.y = b.max.y;
          return { top: b.max.y, far: landPos };
        }
      }
    }
    return null;
  }

  findLedge(pos: THREE.Vector3, velocity: THREE.Vector3, height: number): { y: number; push: THREE.Vector3 } | null {
    const feetY = pos.y;
    for (const b of this.boxes) {
      if (feetY >= b.max.y - 0.1 || feetY <= b.max.y - 2.0) continue;
      const dx = Math.max(b.min.x - pos.x, 0, pos.x - b.max.x);
      const dz = Math.max(b.min.z - pos.z, 0, pos.z - b.max.z);
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < 1.0 && dist > 0.01) {
        const pushDir = new THREE.Vector3(
          pos.x < b.min.x ? 1 : pos.x > b.max.x ? -1 : 0,
          0,
          pos.z < b.min.z ? 1 : pos.z > b.max.z ? -1 : 0
        ).normalize().multiplyScalar(0.5);
        return { y: b.max.y, push: pushDir };
      }
    }
    return null;
  }
}
