import * as THREE from 'three';

export interface ColliderBox {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  wallRunnable: boolean;
  vaultable: boolean;
  mantleable: boolean;
}

export interface WallCheckResult {
  collider: ColliderBox;
  normal: THREE.Vector3;
  side: 'left' | 'right';
  distance: number;
}

export interface VaultTarget {
  collider: ColliderBox;
  landingPosition: THREE.Vector3;
  peakY: number;
}

export interface MantleTarget {
  collider: ColliderBox;
  targetPosition: THREE.Vector3;
}

export interface CollisionMoveResult {
  grounded: boolean;
  hitCeiling: boolean;
  hitWallNormal: THREE.Vector3 | null;
  groundY: number;
}

/**
 * Lightweight AABB collision world for fast, rock-solid parkour physics.
 * Player is represented as a vertical cylinder/AABB with feet at `pos` (pos.x, pos.y, pos.z),
 * horizontal half-extent `radius`, and height `height`.
 */
export class CollisionWorld {
  private colliders: ColliderBox[] = [];
  private nextId = 1;

  public addBox(
    centerX: number,
    centerY: number,
    centerZ: number,
    sizeX: number,
    sizeY: number,
    sizeZ: number,
    options?: {
      wallRunnable?: boolean;
      vaultable?: boolean;
      mantleable?: boolean;
    }
  ): ColliderBox {
    const hx = sizeX * 0.5;
    const hy = sizeY * 0.5;
    const hz = sizeZ * 0.5;
    const box: ColliderBox = {
      id: this.nextId++,
      minX: centerX - hx,
      minY: centerY - hy,
      minZ: centerZ - hz,
      maxX: centerX + hx,
      maxY: centerY + hy,
      maxZ: centerZ + hz,
      wallRunnable: Boolean(options?.wallRunnable),
      vaultable: Boolean(options?.vaultable),
      mantleable: options?.mantleable !== false,
    };
    this.colliders.push(box);
    return box;
  }

  public getColliders(): readonly ColliderBox[] {
    return this.colliders;
  }

  public clear(): void {
    this.colliders = [];
    this.nextId = 1;
  }

  /**
   * Moves the player AABB by (dx, dy, dz) using axis-separated swept substeps to prevent tunneling.
   * `pos` is the player's feet position and is mutated in place.
   */
  public moveAndCollide(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    height: number,
    dt: number,
    stepHeight = 0.35
  ): CollisionMoveResult {
    const totalDx = vel.x * dt;
    const totalDy = vel.y * dt;
    const totalDz = vel.z * dt;

    // Substep if displacement in any axis exceeds half the player radius to prevent high-speed tunneling
    const maxDisp = Math.max(Math.abs(totalDx), Math.abs(totalDy), Math.abs(totalDz));
    const steps = Math.max(1, Math.ceil(maxDisp / (radius * 0.5)));
    const stepDx = totalDx / steps;
    const stepDy = totalDy / steps;
    const stepDz = totalDz / steps;

    let grounded = false;
    let hitCeiling = false;
    let groundY = pos.y;
    let hitWallNormal: THREE.Vector3 | null = null;
    const eps = 0.0005;

    for (let s = 0; s < steps; s++) {
      // 1. Move X
      pos.x += stepDx;
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (!this.overlaps(pos, radius, height, b)) continue;

        // Small step-up check when grounded or barely off ground
        const stepDiff = b.maxY - pos.y;
        if (stepDiff > 0 && stepDiff <= stepHeight && vel.y <= 0.5) {
          const testPos = pos.clone();
          testPos.y = b.maxY + eps;
          if (!this.overlapsAny(testPos, radius, height)) {
            pos.y = b.maxY;
            grounded = true;
            groundY = b.maxY;
            continue;
          }
        }

        if (stepDx > 0) {
          pos.x = b.minX - radius - eps;
          hitWallNormal = new THREE.Vector3(-1, 0, 0);
        } else if (stepDx < 0) {
          pos.x = b.maxX + radius + eps;
          hitWallNormal = new THREE.Vector3(1, 0, 0);
        }
        vel.x = 0;
      }

      // 2. Move Z
      pos.z += stepDz;
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (!this.overlaps(pos, radius, height, b)) continue;

        const stepDiff = b.maxY - pos.y;
        if (stepDiff > 0 && stepDiff <= stepHeight && vel.y <= 0.5) {
          const testPos = pos.clone();
          testPos.y = b.maxY + eps;
          if (!this.overlapsAny(testPos, radius, height)) {
            pos.y = b.maxY;
            grounded = true;
            groundY = b.maxY;
            continue;
          }
        }

        if (stepDz > 0) {
          pos.z = b.minZ - radius - eps;
          hitWallNormal = new THREE.Vector3(0, 0, -1);
        } else if (stepDz < 0) {
          pos.z = b.maxZ + radius + eps;
          hitWallNormal = new THREE.Vector3(0, 0, 1);
        }
        vel.z = 0;
      }

      // 3. Move Y
      pos.y += stepDy;
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (!this.overlaps(pos, radius, height, b)) continue;

        if (stepDy <= 0) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
          groundY = b.maxY;
        } else {
          pos.y = b.minY - height - eps;
          vel.y = 0;
          hitCeiling = true;
        }
      }
    }

    // Ground probe slightly beneath feet when not jumping upward
    if (!grounded && vel.y <= 0.05) {
      const probeDepth = 0.06;
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (
          pos.x + radius > b.minX + 0.002 &&
          pos.x - radius < b.maxX - 0.002 &&
          pos.z + radius > b.minZ + 0.002 &&
          pos.z - radius < b.maxZ - 0.002 &&
          pos.y >= b.maxY - 0.02 &&
          pos.y - probeDepth <= b.maxY
        ) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
          groundY = b.maxY;
          break;
        }
      }
    }

    return { grounded, hitCeiling, hitWallNormal, groundY };
  }

  /**
   * Returns true if the player has enough headroom to stand up from a slide.
   */
  public canStandUp(pos: THREE.Vector3, radius: number, standingHeight: number): boolean {
    const testPos = pos.clone();
    testPos.y += 0.02;
    return !this.overlapsAny(testPos, radius * 0.95, standingHeight - 0.04);
  }

  /**
   * Detects a runnable vertical wall to the left or right of the player.
   */
  public findRunnableWall(
    pos: THREE.Vector3,
    rightDir: THREE.Vector3,
    radius: number,
    height: number,
    reach = 0.65
  ): WallCheckResult | null {
    const midY = pos.y + height * 0.55;
    let best: WallCheckResult | null = null;

    const checks: Array<{ side: 'left' | 'right'; dirX: number; dirZ: number }> = [
      { side: 'right', dirX: rightDir.x, dirZ: rightDir.z },
      { side: 'left', dirX: -rightDir.x, dirZ: -rightDir.z },
    ];

    for (const check of checks) {
      // Sample 3 distances along the side direction
      for (const dist of [radius + 0.15, radius + 0.38, radius + reach]) {
        const px = pos.x + check.dirX * dist;
        const pz = pos.z + check.dirZ * dist;

        for (let i = 0; i < this.colliders.length; i++) {
          const b = this.colliders[i];
          if (!b.wallRunnable) continue;
          if (midY < b.minY + 0.25 || midY > b.maxY - 0.25) continue;
          if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
            // Compute outward wall normal based on which face the player is closest to
            const normal = this.computeFaceNormal(pos.x, pos.z, b);
            if (!best || dist < best.distance) {
              best = {
                collider: b,
                normal,
                side: check.side,
                distance: dist,
              };
            }
            break;
          }
        }
        if (best && best.side === check.side) break;
      }
    }

    return best;
  }

  /**
   * Detects a vaultable obstacle directly ahead of the player.
   */
  public findVaultTarget(
    pos: THREE.Vector3,
    forwardDir: THREE.Vector3,
    radius: number,
    standingHeight: number
  ): VaultTarget | null {
    const fLen = Math.hypot(forwardDir.x, forwardDir.z);
    if (fLen < 0.001) return null;
    const fx = forwardDir.x / fLen;
    const fz = forwardDir.z / fLen;

    for (const dist of [radius + 0.35, radius + 0.85, radius + 1.35]) {
      const px = pos.x + fx * dist;
      const pz = pos.z + fz * dist;

      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (!b.vaultable) continue;
        if (px < b.minX - 0.15 || px > b.maxX + 0.15 || pz < b.minZ - 0.15 || pz > b.maxZ + 0.15) {
          continue;
        }

        const obstacleHeight = b.maxY - pos.y;
        // Must be waist-to-chest height (not a floor, not a tall wall)
        if (obstacleHeight < 0.55 || obstacleHeight > 1.75) continue;

        // Compute thickness along forward direction to find the other side
        const extentX = b.maxX - b.minX;
        const extentZ = b.maxZ - b.minZ;
        const thickness = Math.abs(fx) * extentX + Math.abs(fz) * extentZ;
        if (thickness > 2.6) continue;

        // Place landing just past the far edge of the obstacle
        const farDist = dist + thickness * 0.55 + radius + 0.55;
        const landX = pos.x + fx * farDist;
        const landZ = pos.z + fz * farDist;
        const peakY = b.maxY + 0.25;

        // Verify headroom above the obstacle and at landing
        const peakPos = new THREE.Vector3(
          (pos.x + landX) * 0.5,
          peakY,
          (pos.z + landZ) * 0.5
        );
        if (this.overlapsAny(peakPos, radius * 0.8, standingHeight * 0.7)) continue;

        // Find floor height at landing or keep at current/obstacle height
        const landY = this.findGroundBelow(landX, peakY, landZ, 2.2) ?? pos.y;
        const landingPosition = new THREE.Vector3(landX, landY, landZ);
        if (this.overlapsAny(new THREE.Vector3(landX, landY + 0.08, landZ), radius * 0.85, standingHeight * 0.85)) {
          continue;
        }

        return {
          collider: b,
          landingPosition,
          peakY,
        };
      }
    }

    return null;
  }

  /**
   * Detects a reachable rooftop ledge right in front of an airborne player whose chest/hands are near the top edge.
   */
  public findMantleTarget(
    pos: THREE.Vector3,
    forwardDir: THREE.Vector3,
    radius: number,
    standingHeight: number
  ): MantleTarget | null {
    const fLen = Math.hypot(forwardDir.x, forwardDir.z);
    if (fLen < 0.001) return null;
    const fx = forwardDir.x / fLen;
    const fz = forwardDir.z / fLen;

    const probeDist = radius + 0.55;
    const px = pos.x + fx * probeDist;
    const pz = pos.z + fz * probeDist;

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (!b.mantleable) continue;
      if (px < b.minX || px > b.maxX || pz < b.minZ || pz > b.maxZ) continue;

      const ledgeDelta = b.maxY - pos.y;
      // Player feet are 0.35m to 2.15m below the ledge top
      if (ledgeDelta < 0.35 || ledgeDelta > 2.15) continue;

      const targetX = pos.x + fx * (radius + 0.7);
      const targetZ = pos.z + fz * (radius + 0.7);
      const targetPos = new THREE.Vector3(targetX, b.maxY + 0.02, targetZ);

      // Must be clear on top of the ledge
      if (this.overlapsAny(targetPos, radius * 0.85, standingHeight * 0.9)) continue;

      return {
        collider: b,
        targetPosition: new THREE.Vector3(targetX, b.maxY, targetZ),
      };
    }

    return null;
  }

  public findGroundBelow(x: number, y: number, z: number, maxDrop: number): number | null {
    let highest: number | null = null;
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      if (b.maxY <= y + 0.05 && b.maxY >= y - maxDrop) {
        if (highest === null || b.maxY > highest) {
          highest = b.maxY;
        }
      }
    }
    return highest;
  }

  private overlaps(pos: THREE.Vector3, radius: number, height: number, b: ColliderBox): boolean {
    return (
      pos.x + radius > b.minX &&
      pos.x - radius < b.maxX &&
      pos.y + height > b.minY &&
      pos.y < b.maxY &&
      pos.z + radius > b.minZ &&
      pos.z - radius < b.maxZ
    );
  }

  private overlapsAny(pos: THREE.Vector3, radius: number, height: number): boolean {
    for (let i = 0; i < this.colliders.length; i++) {
      if (this.overlaps(pos, radius, height, this.colliders[i])) {
        return true;
      }
    }
    return false;
  }

  private computeFaceNormal(px: number, pz: number, b: ColliderBox): THREE.Vector3 {
    const dMinX = Math.abs(px - b.minX);
    const dMaxX = Math.abs(px - b.maxX);
    const dMinZ = Math.abs(pz - b.minZ);
    const dMaxZ = Math.abs(pz - b.maxZ);
    const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
    if (m === dMinX) return new THREE.Vector3(-1, 0, 0);
    if (m === dMaxX) return new THREE.Vector3(1, 0, 0);
    if (m === dMinZ) return new THREE.Vector3(0, 0, -1);
    return new THREE.Vector3(0, 0, 1);
  }
}
