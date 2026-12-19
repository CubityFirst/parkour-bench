import { AABB, CollisionWorld } from '../world/CollisionWorld';
import {
  PLAYER_RADIUS,
  PLAYER_STAND_HEIGHT,
  PlayerKinematics,
  WALL_RUN_MIN_SPEED,
} from './PlayerPhysics';

export interface WallRunCandidate {
  box: AABB;
  side: -1 | 1; // -1 = left side of player, +1 = right side
  normalX: number;
  normalZ: number;
  distance: number;
}

export interface VaultTarget {
  box: AABB;
  targetX: number;
  targetY: number;
  targetZ: number;
  isMantle: boolean;
}

export interface ActiveVault {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  elapsed: number;
  duration: number;
  exitSpeed: number;
  dirX: number;
  dirZ: number;
  isMantle: boolean;
}

export class ParkourSystem {
  isSliding = false;
  slideTime = 0;
  slideDirX = 0;
  slideDirZ = -1;

  isWallRunning = false;
  wallRunSide: -1 | 1 = 1; // -1 left, +1 right
  wallRunTimer = 0;
  wallRunNormalX = 0;
  wallRunNormalZ = 0;
  lastWallBox: AABB | null = null;
  wallJumpCooldown = 0;

  activeVault: ActiveVault | null = null;
  availableVault: VaultTarget | null = null;

  reset(): void {
    this.isSliding = false;
    this.slideTime = 0;
    this.isWallRunning = false;
    this.wallRunTimer = 0;
    this.lastWallBox = null;
    this.wallJumpCooldown = 0;
    this.activeVault = null;
    this.availableVault = null;
  }

  /** Detect nearby runnable vertical surface when airborne and moving fast enough. */
  findWallRunCandidate(
    k: PlayerKinematics,
    world: CollisionWorld,
    yaw: number
  ): WallRunCandidate | null {
    if (k.grounded || this.wallJumpCooldown > 0) return null;
    const speed = Math.hypot(k.vx, k.vz);
    if (speed < WALL_RUN_MIN_SPEED) return null;

    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const maxReach = 0.78;
    let best: WallRunCandidate | null = null;

    for (let i = 0; i < world.wallRunPanels.length; i++) {
      const b = world.wallRunPanels[i];
      if (b === this.lastWallBox) continue;
      if (k.y + k.height < b.minY + 0.3 || k.y > b.maxY - 0.5) continue;

      // Closest point on wall AABB in XZ
      const cx = Math.max(b.minX, Math.min(k.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(k.z, b.maxZ));
      const dx = k.x - cx;
      const dz = k.z - cz;
      const dist = Math.hypot(dx, dz) - PLAYER_RADIUS;
      if (dist > maxReach) continue;

      // Determine outward normal
      let nx = b.normalX ?? 0;
      let nz = b.normalZ ?? 0;
      if (nx === 0 && nz === 0) {
        const len = Math.max(0.001, Math.hypot(dx, dz));
        nx = dx / len;
        nz = dz / len;
      }

      // Check player is on the runnable face side
      const faceDot = dx * nx + dz * nz;
      if (faceDot < -0.05) continue;

      // Tangent direction along wall aligned with player forward
      const alignForward = Math.abs(fwdX * nx + fwdZ * nz);
      if (alignForward > 0.72) continue; // Running straight into wall

      // Determine which side of player the wall is on
      const toWallDotRight = -nx * rightX - nz * rightZ;
      const side: -1 | 1 = toWallDotRight >= 0 ? 1 : -1;

      if (!best || dist < best.distance) {
        best = { box: b, side, normalX: nx, normalZ: nz, distance: dist };
      }
    }

    return best;
  }

  /** Detect vaultable box directly in front of player (or reachable ledge to mantle). */
  findVaultTarget(
    k: PlayerKinematics,
    world: CollisionWorld,
    yaw: number,
    allowMantle: boolean
  ): VaultTarget | null {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const probeDist = 1.9;
    let best: VaultTarget | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.kind === 'wallrun' || b.kind === 'duct') continue;

      const relTop = b.maxY - k.y;
      const isVaultBox = b.kind === 'vault';
      const isLowObstacle = relTop >= 0.45 && relTop <= 1.48;
      const isLedgeMantle = allowMantle && !k.grounded && relTop > 0.45 && relTop <= 2.15;

      if (!isVaultBox && !isLowObstacle && !isLedgeMantle) continue;
      if (isVaultBox && (relTop < 0.2 || relTop > 1.75)) continue;

      const cx = Math.max(b.minX, Math.min(k.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(k.z, b.maxZ));
      const dx = cx - k.x;
      const dz = cz - k.z;
      const dist = Math.hypot(dx, dz);
      const maxDist = isVaultBox ? 2.25 : probeDist;
      if (dist > maxDist || dist < 0.05) continue;

      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot < 0.58) continue;

      // Compute landing point past obstacle (vault) or onto edge (mantle)
      const boxDepth = Math.min(b.maxX - b.minX, b.maxZ - b.minZ);
      const shouldVaultOver = (isVaultBox || isLowObstacle) && boxDepth <= 2.3;

      let targetX: number;
      let targetZ: number;
      if (shouldVaultOver) {
        targetX = k.x + fwdX * (dist + boxDepth + PLAYER_RADIUS + 0.55);
        targetZ = k.z + fwdZ * (dist + boxDepth + PLAYER_RADIUS + 0.55);
      } else {
        targetX = cx + fwdX * 0.78;
        targetZ = cz + fwdZ * 0.78;
      }
      const targetY = b.maxY + 0.02;

      // Ensure landing spot has headroom
      if (world.overlapsSolid(targetX, targetY, targetZ, PLAYER_RADIUS * 0.85, PLAYER_STAND_HEIGHT)) {
        // Fallback: onto top of box if vaulting over was blocked
        if (shouldVaultOver) {
          targetX = cx + fwdX * 0.72;
          targetZ = cz + fwdZ * 0.72;
          if (world.overlapsSolid(targetX, targetY, targetZ, PLAYER_RADIUS * 0.85, PLAYER_STAND_HEIGHT)) {
            continue;
          }
        } else {
          continue;
        }
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = {
          box: b,
          targetX,
          targetY,
          targetZ,
          isMantle: !shouldVaultOver,
        };
      }
    }

    return best;
  }

  startVault(
    k: PlayerKinematics,
    target: VaultTarget,
    yaw: number,
    exitSpeed: number
  ): void {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    this.isSliding = false;
    this.isWallRunning = false;
    this.activeVault = {
      startX: k.x,
      startY: k.y,
      startZ: k.z,
      endX: target.targetX,
      endY: target.targetY,
      endZ: target.targetZ,
      elapsed: 0,
      duration: target.isMantle ? 0.30 : 0.27,
      exitSpeed: Math.max(exitSpeed, target.isMantle ? 7.5 : 11.8),
      dirX: fwdX,
      dirZ: fwdZ,
      isMantle: target.isMantle,
    };
  }

  updateVault(k: PlayerKinematics, dt: number): boolean {
    const v = this.activeVault;
    if (!v) return false;

    v.elapsed += dt;
    const t = Math.min(1, v.elapsed / v.duration);
    // Smooth ease-out arc
    const ease = 1 - Math.pow(1 - t, 2.6);
    const arcLift = Math.sin(t * Math.PI) * (v.isMantle ? 0.28 : 0.55);

    k.x = v.startX + (v.endX - v.startX) * ease;
    k.z = v.startZ + (v.endZ - v.startZ) * ease;
    k.y = v.startY + (v.endY - v.startY) * ease + arcLift;
    k.vx = v.dirX * v.exitSpeed;
    k.vz = v.dirZ * v.exitSpeed;
    k.vy = 0;

    if (t >= 1) {
      k.x = v.endX;
      k.y = v.endY;
      k.z = v.endZ;
      k.vy = v.isMantle ? 0 : 1.8;
      this.activeVault = null;
      return true;
    }
    return false;
  }
}
