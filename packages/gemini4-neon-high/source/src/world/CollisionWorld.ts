import * as THREE from 'three';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isWallRun?: boolean;
  /** Optional explicit wall-run normal; if omitted, derived from nearest side face */
  wallNormalX?: number;
  wallNormalZ?: number;
  isVaultable?: boolean;
  /** Whether player can mantle onto this box's top edge (defaults to true) */
  isClimbable?: boolean;
  isLaunchPad?: boolean;
}

export interface RampCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  yAtMin: number;
  yAtMax: number;
  thickness: number;
  isLaunchPad?: boolean;
}

export interface WallRunHit {
  wallId: string;
  side: 'left' | 'right';
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  distance: number;
  contactPoint: THREE.Vector3;
  collider: BoxCollider;
}

export interface VaultCandidate {
  collider: BoxCollider;
  targetPos: THREE.Vector3;
  apexY: number;
  forward: THREE.Vector3;
}

export interface LedgeCandidate {
  collider: BoxCollider;
  targetPos: THREE.Vector3;
  ledgeY: number;
  forward: THREE.Vector3;
}

export interface RampSample {
  y: number;
  isLaunchPad: boolean;
  slopeX: number;
  slopeZ: number;
  ramp: RampCollider;
}

const EPS = 0.001;

export class CollisionWorld {
  public readonly boxes: BoxCollider[] = [];
  public readonly ramps: RampCollider[] = [];
  private nextId = 1;

  public clear(): void {
    this.boxes.length = 0;
    this.ramps.length = 0;
    this.nextId = 1;
  }

  public addBox(box: Omit<BoxCollider, 'id'> & { id?: string }): BoxCollider {
    const collider: BoxCollider = {
      id: box.id ?? `box_${this.nextId++}`,
      minX: Math.min(box.minX, box.maxX),
      maxX: Math.max(box.minX, box.maxX),
      minY: Math.min(box.minY, box.maxY),
      maxY: Math.max(box.minY, box.maxY),
      minZ: Math.min(box.minZ, box.maxZ),
      maxZ: Math.max(box.minZ, box.maxZ),
      isWallRun: box.isWallRun ?? false,
      wallNormalX: box.wallNormalX,
      wallNormalZ: box.wallNormalZ,
      isVaultable: box.isVaultable ?? false,
      isClimbable: box.isClimbable ?? true,
      isLaunchPad: box.isLaunchPad ?? false,
    };
    this.boxes.push(collider);
    return collider;
  }

  public addRamp(ramp: Omit<RampCollider, 'id'> & { id?: string }): RampCollider {
    const collider: RampCollider = {
      id: ramp.id ?? `ramp_${this.nextId++}`,
      minX: Math.min(ramp.minX, ramp.maxX),
      maxX: Math.max(ramp.minX, ramp.maxX),
      minZ: Math.min(ramp.minZ, ramp.maxZ),
      maxZ: Math.max(ramp.minZ, ramp.maxZ),
      axis: ramp.axis,
      yAtMin: ramp.yAtMin,
      yAtMax: ramp.yAtMax,
      thickness: ramp.thickness,
      isLaunchPad: ramp.isLaunchPad ?? false,
    };
    this.ramps.push(collider);
    return collider;
  }

  /**
   * Computes the surface height of a ramp at world (x, z), clamped to the ramp's bounds.
   */
  public getRampSurfaceY(ramp: RampCollider, x: number, z: number): number {
    if (ramp.axis === 'x') {
      const span = Math.max(0.001, ramp.maxX - ramp.minX);
      const t = THREE.MathUtils.clamp((x - ramp.minX) / span, 0, 1);
      return THREE.MathUtils.lerp(ramp.yAtMin, ramp.yAtMax, t);
    } else {
      const span = Math.max(0.001, ramp.maxZ - ramp.minZ);
      const t = THREE.MathUtils.clamp((z - ramp.minZ) / span, 0, 1);
      return THREE.MathUtils.lerp(ramp.yAtMin, ramp.yAtMax, t);
    }
  }

  /**
   * Returns the highest ramp surface under or very close to the player's footprint.
   */
  public sampleRampUnderPlayer(x: number, y: number, z: number, radius: number): RampSample | null {
    let best: RampSample | null = null;
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x + radius <= r.minX || x - radius >= r.maxX || z + radius <= r.minZ || z - radius >= r.maxZ) {
        continue;
      }
      const cx = THREE.MathUtils.clamp(x, r.minX, r.maxX);
      const cz = THREE.MathUtils.clamp(z, r.minZ, r.maxZ);
      const surfY = this.getRampSurfaceY(r, cx, cz);
      // Only treat as floor if player's feet aren't far beneath the ramp slab
      if (y >= surfY - r.thickness - 0.35 && y <= surfY + 0.45) {
        if (!best || surfY > best.y) {
          const slopeX = r.axis === 'x' ? (r.yAtMax - r.yAtMin) / Math.max(0.001, r.maxX - r.minX) : 0;
          const slopeZ = r.axis === 'z' ? (r.yAtMax - r.yAtMin) / Math.max(0.001, r.maxZ - r.minZ) : 0;
          best = {
            y: surfY,
            isLaunchPad: Boolean(r.isLaunchPad),
            slopeX,
            slopeZ,
            ramp: r,
          };
        }
      }
    }
    return best;
  }

  /**
   * Checks whether an axis-aligned player bounding box overlaps any solid collider.
   */
  public overlapsAnyBox(x: number, y: number, z: number, radius: number, height: number): boolean {
    const pMinX = x - radius + EPS;
    const pMaxX = x + radius - EPS;
    const pMinY = y + EPS;
    const pMaxY = y + height - EPS;
    const pMinZ = z - radius + EPS;
    const pMaxZ = z + radius - EPS;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        pMaxX > b.minX &&
        pMinX < b.maxX &&
        pMaxY > b.minY &&
        pMinY < b.maxY &&
        pMaxZ > b.minZ &&
        pMinZ < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks whether the player can safely expand vertically from currentHeight to targetHeight.
   */
  public hasHeadroom(x: number, y: number, z: number, radius: number, currentHeight: number, targetHeight: number): boolean {
    const pMinX = x - radius + 0.02;
    const pMaxX = x + radius - 0.02;
    const pMinY = y + currentHeight - 0.02;
    const pMaxY = y + targetHeight - 0.01;
    const pMinZ = z - radius + 0.02;
    const pMaxZ = z + radius - 0.02;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        pMaxX > b.minX &&
        pMinX < b.maxX &&
        pMaxY > b.minY &&
        pMinY < b.maxY &&
        pMaxZ > b.minZ &&
        pMinZ < b.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Resolves horizontal collision along X and Z independently (with gentle step-up tolerance for small lips).
   */
  public moveAndCollide(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    height: number,
    dt: number,
    wasGrounded: boolean
  ): {
    grounded: boolean;
    hitCeiling: boolean;
    onLaunchPad: boolean;
    groundY: number;
  } {
    const stepUpMax = 0.22;

    // 1. Move X
    pos.x += vel.x * dt;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (pos.y + height <= b.minY + EPS || pos.y >= b.maxY - EPS) continue;
      if (pos.z + radius <= b.minZ + EPS || pos.z - radius >= b.maxZ - EPS) continue;
      if (pos.x + radius > b.minX && pos.x - radius < b.maxX) {
        // Check small step-up if feet are nearly at top of box
        const stepDiff = b.maxY - pos.y;
        if (wasGrounded && stepDiff > 0 && stepDiff <= stepUpMax && !this.overlapsAnyBox(pos.x, b.maxY + EPS, pos.z, radius, height)) {
          pos.y = b.maxY;
          continue;
        }
        if (vel.x > 0) {
          pos.x = b.minX - radius;
          vel.x = 0;
        } else if (vel.x < 0) {
          pos.x = b.maxX + radius;
          vel.x = 0;
        } else {
          // Resolve by minimum penetration
          const penLeft = pos.x + radius - b.minX;
          const penRight = b.maxX - (pos.x - radius);
          if (penLeft < penRight) {
            pos.x = b.minX - radius;
          } else {
            pos.x = b.maxX + radius;
          }
        }
      }
    }

    // 2. Move Z
    pos.z += vel.z * dt;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (pos.y + height <= b.minY + EPS || pos.y >= b.maxY - EPS) continue;
      if (pos.x + radius <= b.minX + EPS || pos.x - radius >= b.maxX - EPS) continue;
      if (pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
        const stepDiff = b.maxY - pos.y;
        if (wasGrounded && stepDiff > 0 && stepDiff <= stepUpMax && !this.overlapsAnyBox(pos.x, b.maxY + EPS, pos.z, radius, height)) {
          pos.y = b.maxY;
          continue;
        }
        if (vel.z > 0) {
          pos.z = b.minZ - radius;
          vel.z = 0;
        } else if (vel.z < 0) {
          pos.z = b.maxZ + radius;
          vel.z = 0;
        } else {
          const penFront = pos.z + radius - b.minZ;
          const penBack = b.maxZ - (pos.z - radius);
          if (penFront < penBack) {
            pos.z = b.minZ - radius;
          } else {
            pos.z = b.maxZ + radius;
          }
        }
      }
    }

    // 3. Move Y
    const prevY = pos.y;
    pos.y += vel.y * dt;

    let grounded = false;
    let hitCeiling = false;
    let onLaunchPad = false;
    let groundY = -Infinity;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (pos.x + radius <= b.minX + EPS || pos.x - radius >= b.maxX - EPS) continue;
      if (pos.z + radius <= b.minZ + EPS || pos.z - radius >= b.maxZ - EPS) continue;

      if (pos.y + height > b.minY && pos.y < b.maxY) {
        if (vel.y <= 0 && prevY >= b.maxY - 0.18) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
          if (b.maxY > groundY) groundY = b.maxY;
          if (b.isLaunchPad) onLaunchPad = true;
        } else if (vel.y > 0 && prevY + height <= b.minY + 0.18) {
          pos.y = b.minY - height;
          vel.y = 0;
          hitCeiling = true;
        } else {
          // Fallback minimum vertical push
          const penBottom = b.maxY - pos.y;
          const penTop = pos.y + height - b.minY;
          if (penBottom <= penTop) {
            pos.y = b.maxY;
            if (vel.y < 0) vel.y = 0;
            grounded = true;
            if (b.maxY > groundY) groundY = b.maxY;
            if (b.isLaunchPad) onLaunchPad = true;
          } else {
            pos.y = b.minY - height;
            if (vel.y > 0) vel.y = 0;
            hitCeiling = true;
          }
        }
      }
    }

    // 4. Ramps (smooth continuous slope surfaces)
    const rampHit = this.sampleRampUnderPlayer(pos.x, pos.y, pos.z, radius);
    if (rampHit) {
      const snapDownTolerance = wasGrounded && vel.y <= 0.1 ? 0.34 : 0.04;
      if (pos.y <= rampHit.y + snapDownTolerance && prevY >= rampHit.y - 0.45 && vel.y <= 1.2) {
        if (pos.y < rampHit.y || (wasGrounded && vel.y <= 0.1)) {
          pos.y = rampHit.y;
          if (vel.y < 0) vel.y = 0;
          grounded = true;
          if (rampHit.y > groundY) groundY = rampHit.y;
          if (rampHit.isLaunchPad) onLaunchPad = true;
        }
      }
    }

    // 5. Micro ground probe when walking flat so ground state never flickers
    if (!grounded && vel.y <= 0.05 && vel.y >= -0.25) {
      const probeY = pos.y - 0.04;
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (pos.x + radius <= b.minX + EPS || pos.x - radius >= b.maxX - EPS) continue;
        if (pos.z + radius <= b.minZ + EPS || pos.z - radius >= b.maxZ - EPS) continue;
        if (probeY <= b.maxY && pos.y >= b.maxY - 0.06) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
          groundY = b.maxY;
          if (b.isLaunchPad) onLaunchPad = true;
          break;
        }
      }
    }

    return { grounded, hitCeiling, onLaunchPad, groundY };
  }

  /**
   * Finds a runnable vertical surface adjacent to the player's left or right side.
   */
  public findWallRunSurface(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    forwardDir: THREE.Vector3,
    lastWallId: string | null
  ): WallRunHit | null {
    const fwd = new THREE.Vector3(forwardDir.x, 0, forwardDir.z);
    if (fwd.lengthSq() < 0.001) return null;
    fwd.normalize();

    // Right vector in Three.js (Y up): forward x up
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();
    const maxDist = radius + 0.65;
    const midY = pos.y + height * 0.55;

    let bestHit: WallRunHit | null = null;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.isWallRun) continue;
      if (lastWallId && b.id === lastWallId) continue;

      // Vertical overlap check
      if (midY < b.minY + 0.25 || midY > b.maxY - 0.25) continue;

      // Closest point on box XZ to player XZ
      const cx = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
      const cz = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dist = Math.hypot(dx, dz);

      if (dist > maxDist) continue;

      // Determine wall outward normal
      const normal = new THREE.Vector3();
      if (b.wallNormalX || b.wallNormalZ) {
        normal.set(b.wallNormalX ?? 0, 0, b.wallNormalZ ?? 0).normalize();
        // Verify player is on the runnable front side of the wall
        const sideCheck = (pos.x - (b.minX + b.maxX) * 0.5) * normal.x + (pos.z - (b.minZ + b.maxZ) * 0.5) * normal.z;
        if (sideCheck < 0) continue;
      } else if (dist > 0.001) {
        if (Math.abs(dx) >= Math.abs(dz)) {
          normal.set(Math.sign(dx), 0, 0);
        } else {
          normal.set(0, 0, Math.sign(dz));
        }
      } else {
        continue;
      }

      // Wall must be predominantly beside the player (not head-on)
      const fwdDotNormal = fwd.dot(normal);
      if (Math.abs(fwdDotNormal) > 0.72) continue;

      // Compute forward tangent along the wall
      const tangent = fwd.clone().addScaledVector(normal, -fwdDotNormal);
      if (tangent.lengthSq() < 0.05) continue;
      tangent.normalize();

      // Determine whether the wall is on the player's left or right
      // Wall normal points FROM wall TO player, so if normal aligns with `right`, the wall is on the player's LEFT.
      const side: 'left' | 'right' = normal.dot(right) > 0 ? 'left' : 'right';

      if (!bestHit || dist < bestHit.distance) {
        bestHit = {
          wallId: b.id,
          side,
          normal,
          tangent,
          distance: dist,
          contactPoint: new THREE.Vector3(cx, midY, cz),
          collider: b,
        };
      }
    }

    return bestHit;
  }

  /**
   * Detects a vaultable obstacle directly ahead of the player with clear space over/past it.
   */
  public findVaultTarget(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    forwardDir: THREE.Vector3
  ): VaultCandidate | null {
    const fwd = new THREE.Vector3(forwardDir.x, 0, forwardDir.z);
    if (fwd.lengthSq() < 0.001) return null;
    fwd.normalize();

    const probeDistances = [0.65, 1.1, 1.55];
    let matched: BoxCollider | null = null;

    for (const d of probeDistances) {
      const px = pos.x + fwd.x * d;
      const pz = pos.z + fwd.z * d;

      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!b.isVaultable) continue;
        if (px < b.minX - radius * 0.6 || px > b.maxX + radius * 0.6) continue;
        if (pz < b.minZ - radius * 0.6 || pz > b.maxZ + radius * 0.6) continue;

        const obstacleHeight = b.maxY - pos.y;
        // Must be waist/chest height (not floor and not tall wall)
        if (obstacleHeight < 0.45 || obstacleHeight > 1.55) continue;

        matched = b;
        break;
      }
      if (matched) break;
    }

    if (!matched) return null;

    // Determine obstacle thickness along forward axis so we never vault through thick walls
    const thicknessX = matched.maxX - matched.minX;
    const thicknessZ = matched.maxZ - matched.minZ;
    const approxDepth = Math.abs(fwd.x) * thicknessX + Math.abs(fwd.z) * thicknessZ;
    if (approxDepth > 2.4) return null;

    // Compute clear landing point just past the far edge of the obstacle
    const landDist = approxDepth + radius * 2.1 + 0.55;
    const targetX = pos.x + fwd.x * landDist;
    const targetZ = pos.z + fwd.z * landDist;

    // Find floor height at target (fallback to current pos.y if jumping off)
    let landingY = pos.y;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b === matched) continue;
      if (targetX >= b.minX - 0.1 && targetX <= b.maxX + 0.1 && targetZ >= b.minZ - 0.1 && targetZ <= b.maxZ + 0.1) {
        if (b.maxY <= matched.maxY + 0.1 && b.maxY >= pos.y - 1.5 && b.maxY > landingY - 0.05) {
          landingY = b.maxY;
        }
      }
    }

    // Ensure apex space above the obstacle is clear so we don't vault into a low ceiling
    const apexX = pos.x + fwd.x * (landDist * 0.5);
    const apexZ = pos.z + fwd.z * (landDist * 0.5);
    const apexY = matched.maxY + 0.18;
    if (this.overlapsAnyBox(apexX, apexY, apexZ, radius * 0.85, Math.min(height, 1.35))) {
      return null;
    }

    // Ensure landing spot doesn't clip inside a wall
    if (this.overlapsAnyBox(targetX, landingY + 0.08, targetZ, radius * 0.85, height * 0.85)) {
      // Fall back to landing on top of the obstacle itself if clear
      if (!this.overlapsAnyBox(apexX, matched.maxY + 0.05, apexZ, radius * 0.85, height * 0.9)) {
        return {
          collider: matched,
          targetPos: new THREE.Vector3(apexX, matched.maxY + 0.02, apexZ),
          apexY: matched.maxY + 0.25,
          forward: fwd,
        };
      }
      return null;
    }

    return {
      collider: matched,
      targetPos: new THREE.Vector3(targetX, Math.max(landingY, pos.y), targetZ),
      apexY,
      forward: fwd,
    };
  }

  /**
   * Detects a reachable rooftop/platform ledge when the player is airborne near its top edge.
   */
  public findLedgeTarget(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    forwardDir: THREE.Vector3
  ): LedgeCandidate | null {
    const fwd = new THREE.Vector3(forwardDir.x, 0, forwardDir.z);
    if (fwd.lengthSq() < 0.001) return null;
    fwd.normalize();

    const probeDist = radius + 0.55;
    const probeX = pos.x + fwd.x * probeDist;
    const probeZ = pos.z + fwd.z * probeDist;

    let best: LedgeCandidate | null = null;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.isClimbable || b.isVaultable) continue;
      if (probeX < b.minX || probeX > b.maxX || probeZ < b.minZ || probeZ > b.maxZ) continue;

      // Player's feet should be below the ledge top, while hands/eyes are near the lip
      const dy = b.maxY - pos.y;
      if (dy < 0.45 || dy > height + 0.65) continue;

      // Place target cleanly inside the ledge surface
      const targetX = THREE.MathUtils.clamp(pos.x + fwd.x * (radius + 0.68), b.minX + radius + 0.05, b.maxX - radius - 0.05);
      const targetZ = THREE.MathUtils.clamp(pos.z + fwd.z * (radius + 0.68), b.minZ + radius + 0.05, b.maxZ - radius - 0.05);
      const targetY = b.maxY + 0.02;

      // Verify standing headroom at target so mantle never clips into a wall or duct
      if (this.overlapsAnyBox(targetX, targetY + 0.04, targetZ, radius * 0.9, height * 0.92)) {
        continue;
      }

      if (!best || b.maxY > best.ledgeY) {
        best = {
          collider: b,
          targetPos: new THREE.Vector3(targetX, targetY, targetZ),
          ledgeY: b.maxY,
          forward: fwd,
        };
      }
    }

    return best;
  }
}
