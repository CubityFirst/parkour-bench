import * as THREE from 'three';

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  isWallRunnable?: boolean;
  isVaultable?: boolean;
  wallNormal?: THREE.Vector3;
}

export class CollisionWorld {
  boxes: CollisionBox[] = [];
  private tempVec = new THREE.Vector3();

  addBox(
    x: number, y: number, z: number,
    width: number, height: number, depth: number,
    options: { wallRunnable?: boolean; vaultable?: boolean; wallNormal?: THREE.Vector3 } = {}
  ): void {
    this.boxes.push({
      min: new THREE.Vector3(x - width / 2, y, z - depth / 2),
      max: new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
      isWallRunnable: options.wallRunnable,
      isVaultable: options.vaultable,
      wallNormal: options.wallNormal,
    });
  }

  addPlatform(x: number, y: number, z: number, width: number, depth: number): void {
    this.addBox(x, y - 0.5, z, width, 0.5, depth);
  }

  checkCollision(
    position: THREE.Vector3,
    radius: number,
    height: number
  ): { grounded: boolean; correction: THREE.Vector3; ceiling: boolean } {
    const correction = new THREE.Vector3();
    let grounded = false;
    let ceiling = false;

    const playerMin = new THREE.Vector3(
      position.x - radius,
      position.y,
      position.z - radius
    );
    const playerMax = new THREE.Vector3(
      position.x + radius,
      position.y + height,
      position.z + radius
    );

    for (const box of this.boxes) {
      if (
        playerMax.x > box.min.x && playerMin.x < box.max.x &&
        playerMax.y > box.min.y && playerMin.y < box.max.y &&
        playerMax.z > box.min.z && playerMin.z < box.max.z
      ) {
        const overlapX = Math.min(playerMax.x - box.min.x, box.max.x - playerMin.x);
        const overlapY = Math.min(playerMax.y - box.min.y, box.max.y - playerMin.y);
        const overlapZ = Math.min(playerMax.z - box.min.z, box.max.z - playerMin.z);

        if (overlapY < overlapX && overlapY < overlapZ) {
          if (position.y + height / 2 > (box.min.y + box.max.y) / 2) {
            correction.y = Math.max(correction.y, overlapY);
            grounded = true;
          } else {
            correction.y = Math.min(correction.y, -overlapY);
            ceiling = true;
          }
        } else if (overlapX < overlapZ) {
          if (position.x > (box.min.x + box.max.x) / 2) {
            correction.x = Math.max(correction.x, overlapX);
          } else {
            correction.x = Math.min(correction.x, -overlapX);
          }
        } else {
          if (position.z > (box.min.z + box.max.z) / 2) {
            correction.z = Math.max(correction.z, overlapZ);
          } else {
            correction.z = Math.min(correction.z, -overlapZ);
          }
        }
      }
    }

    return { grounded, correction, ceiling };
  }

  findWallRunSurface(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    _playerHeight: number
  ): { wall: CollisionBox; side: 'left' | 'right'; normal: THREE.Vector3 } | null {
    const searchRadius = 1.2;
    const moveDir = this.tempVec.copy(velocity).normalize();

    let closestWall: CollisionBox | null = null;
    let closestDist = Infinity;
    let wallSide: 'left' | 'right' = 'left';
    let wallNormal = new THREE.Vector3();

    for (const box of this.boxes) {
      if (!box.isWallRunnable) continue;

      const normals = [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, -1),
      ];

      for (const normal of normals) {
        let wallX: number, wallZ: number;
        if (normal.x !== 0) {
          wallX = normal.x > 0 ? box.max.x : box.min.x;
          wallZ = (box.min.z + box.max.z) / 2;
        } else {
          wallX = (box.min.x + box.max.x) / 2;
          wallZ = normal.z > 0 ? box.max.z : box.min.z;
        }

        const dist = Math.sqrt(
          Math.pow(position.x - wallX, 2) +
          Math.pow(position.z - wallZ, 2)
        );

        if (dist < searchRadius && dist < closestDist) {
          if (position.y > box.min.y && position.y < box.max.y - 1) {
            const cross = moveDir.x * normal.z - moveDir.z * normal.x;
            if (Math.abs(cross) > 0.3) {
              closestWall = box;
              closestDist = dist;
              wallNormal = normal.clone();
              wallSide = cross > 0 ? 'right' : 'left';
            }
          }
        }
      }
    }

    if (closestWall) {
      return { wall: closestWall, side: wallSide, normal: wallNormal };
    }
    return null;
  }

  findVaultTarget(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    _playerHeight: number
  ): CollisionBox | null {
    const searchDist = 1.5;
    const targetPos = this.tempVec.copy(position).addScaledVector(forward, searchDist);

    for (const box of this.boxes) {
      if (!box.isVaultable) continue;

      const height = box.max.y - box.min.y;
      if (height > 1.5 || height < 0.3) continue;

      if (
        targetPos.x > box.min.x && targetPos.x < box.max.x &&
        targetPos.z > box.min.z && targetPos.z < box.max.z &&
        position.y < box.max.y + 0.5 && position.y > box.min.y - 0.5
      ) {
        return box;
      }
    }
    return null;
  }

  findLedge(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    _playerHeight: number
  ): { ledgeY: number; box: CollisionBox } | null {
    const searchRadius = 1.0;
    const moveDir = this.tempVec.copy(velocity).normalize();

    for (const box of this.boxes) {
      const ledgeY = box.max.y;

      if (position.y < ledgeY && position.y > ledgeY - 2) {
        const checkX = position.x + moveDir.x * searchRadius;
        const checkZ = position.z + moveDir.z * searchRadius;

        if (
          checkX > box.min.x && checkX < box.max.x &&
          checkZ > box.min.z && checkZ < box.max.z
        ) {
          return { ledgeY, box };
        }
      }
    }
    return null;
  }

  clear(): void {
    this.boxes = [];
  }
}
