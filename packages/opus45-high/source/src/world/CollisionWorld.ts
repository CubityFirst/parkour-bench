import * as THREE from 'three';

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  isWallRunnable?: boolean;
  isVaultable?: boolean;
  wallNormal?: THREE.Vector3;
  isSlideUnder?: boolean;
}

export class CollisionWorld {
  private boxes: CollisionBox[] = [];
  private groundY = -1000;

  addBox(box: CollisionBox) {
    this.boxes.push(box);
  }

  addPlatform(x: number, y: number, z: number, width: number, height: number, depth: number, options: Partial<CollisionBox> = {}) {
    this.boxes.push({
      min: new THREE.Vector3(x - width / 2, y, z - depth / 2),
      max: new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
      ...options
    });
  }

  addWall(x: number, y: number, z: number, width: number, height: number, depth: number, normal: THREE.Vector3, wallRunnable = false) {
    this.boxes.push({
      min: new THREE.Vector3(x - width / 2, y, z - depth / 2),
      max: new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
      isWallRunnable: wallRunnable,
      wallNormal: normal.clone()
    });
  }

  setGroundY(y: number) {
    this.groundY = y;
  }

  getGroundY() {
    return this.groundY;
  }

  checkGroundBelow(position: THREE.Vector3, radius: number): { grounded: boolean; groundY: number } {
    let highestGround = this.groundY;
    let grounded = false;

    for (const box of this.boxes) {
      if (position.x + radius > box.min.x && position.x - radius < box.max.x &&
          position.z + radius > box.min.z && position.z - radius < box.max.z) {
        if (position.y >= box.max.y - 0.1 && position.y <= box.max.y + 0.5) {
          if (box.max.y > highestGround) {
            highestGround = box.max.y;
            grounded = true;
          }
        }
      }
    }

    return { grounded, groundY: highestGround };
  }

  checkCeilingAbove(position: THREE.Vector3, height: number, radius: number): number | null {
    for (const box of this.boxes) {
      if (position.x + radius > box.min.x && position.x - radius < box.max.x &&
          position.z + radius > box.min.z && position.z - radius < box.max.z) {
        if (position.y + height > box.min.y && position.y < box.min.y) {
          return box.min.y;
        }
      }
    }
    return null;
  }

  resolveCollision(position: THREE.Vector3, velocity: THREE.Vector3, radius: number, height: number): THREE.Vector3 {
    const resolved = position.clone();
    const playerMin = new THREE.Vector3(position.x - radius, position.y, position.z - radius);
    const playerMax = new THREE.Vector3(position.x + radius, position.y + height, position.z + radius);

    for (const box of this.boxes) {
      if (playerMax.x > box.min.x && playerMin.x < box.max.x &&
          playerMax.y > box.min.y && playerMin.y < box.max.y &&
          playerMax.z > box.min.z && playerMin.z < box.max.z) {

        const overlapX = Math.min(playerMax.x - box.min.x, box.max.x - playerMin.x);
        const overlapY = Math.min(playerMax.y - box.min.y, box.max.y - playerMin.y);
        const overlapZ = Math.min(playerMax.z - box.min.z, box.max.z - playerMin.z);

        if (overlapX < overlapY && overlapX < overlapZ) {
          if (velocity.x > 0) {
            resolved.x = box.min.x - radius;
          } else {
            resolved.x = box.max.x + radius;
          }
        } else if (overlapZ < overlapY) {
          if (velocity.z > 0) {
            resolved.z = box.min.z - radius;
          } else {
            resolved.z = box.max.z + radius;
          }
        } else {
          if (velocity.y > 0) {
            resolved.y = box.min.y - height;
          } else {
            resolved.y = box.max.y;
          }
        }
      }
    }

    return resolved;
  }

  findWallRun(position: THREE.Vector3, velocity: THREE.Vector3, radius: number, height: number): { wall: CollisionBox; side: 'left' | 'right' } | null {
    const moveDir = velocity.clone().normalize();
    const leftCheck = new THREE.Vector3(-moveDir.z, 0, moveDir.x).multiplyScalar(radius + 0.5);
    const rightCheck = new THREE.Vector3(moveDir.z, 0, -moveDir.x).multiplyScalar(radius + 0.5);

    for (const box of this.boxes) {
      if (!box.isWallRunnable) continue;

      const leftPos = position.clone().add(leftCheck);
      if (this.pointInBox(leftPos, box, height)) {
        return { wall: box, side: 'left' };
      }

      const rightPos = position.clone().add(rightCheck);
      if (this.pointInBox(rightPos, box, height)) {
        return { wall: box, side: 'right' };
      }
    }

    return null;
  }

  private pointInBox(point: THREE.Vector3, box: CollisionBox, height: number): boolean {
    return point.x > box.min.x && point.x < box.max.x &&
           point.y > box.min.y && point.y + height > box.min.y && point.y < box.max.y &&
           point.z > box.min.z && point.z < box.max.z;
  }

  findVaultable(position: THREE.Vector3, forward: THREE.Vector3, radius: number): CollisionBox | null {
    const checkPos = position.clone().add(forward.clone().multiplyScalar(radius + 0.8));

    for (const box of this.boxes) {
      if (!box.isVaultable) continue;

      const vaultHeight = box.max.y - position.y;
      if (vaultHeight > 0.3 && vaultHeight < 1.5) {
        if (checkPos.x > box.min.x && checkPos.x < box.max.x &&
            checkPos.z > box.min.z && checkPos.z < box.max.z) {
          return box;
        }
      }
    }

    return null;
  }

  findLedge(position: THREE.Vector3, _velocity: THREE.Vector3, radius: number): { ledgeY: number; ledgePos: THREE.Vector3 } | null {
    const checkDist = radius + 0.3;
    const directions = [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0, -1)
    ];

    for (const dir of directions) {
      const checkPos = position.clone().add(dir.clone().multiplyScalar(checkDist));

      for (const box of this.boxes) {
        if (checkPos.x > box.min.x && checkPos.x < box.max.x &&
            checkPos.z > box.min.z && checkPos.z < box.max.z) {
          const ledgeDiff = box.max.y - position.y;
          if (ledgeDiff > 0.3 && ledgeDiff < 2.5) {
            return {
              ledgeY: box.max.y,
              ledgePos: new THREE.Vector3(
                position.x,
                box.max.y,
                position.z
              )
            };
          }
        }
      }
    }

    return null;
  }

  checkSlideUnder(position: THREE.Vector3, forward: THREE.Vector3, slideHeight: number, _radius: number): boolean {
    const checkDist = 2;
    const checkPos = position.clone().add(forward.clone().multiplyScalar(checkDist));

    for (const box of this.boxes) {
      if (!box.isSlideUnder) continue;

      if (checkPos.x > box.min.x && checkPos.x < box.max.x &&
          checkPos.z > box.min.z && checkPos.z < box.max.z) {
        if (position.y + slideHeight < box.min.y) {
          return true;
        }
      }
    }

    return false;
  }
}
