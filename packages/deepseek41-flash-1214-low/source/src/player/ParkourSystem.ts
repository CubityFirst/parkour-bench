import * as THREE from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import { PLAYER_RADIUS } from './PlayerPhysics';

export const STAND_HEIGHT = 1.82;
export const SLIDE_HEIGHT = 0.95;
export const STAND_EYE_HEIGHT = 1.64;
export const SLIDE_EYE_HEIGHT = 0.86;

export const WALL_REACH = 0.86;

export interface VaultPlan {
  targetId: number;
  barrierTop: number;
  start: THREE.Vector3;
  landing: THREE.Vector3;
  /** Extra height added to the linear start→landing line so the feet clear the barrier. */
  arcHeight: number;
  direction: THREE.Vector3;
  exitVelocity: THREE.Vector3;
  duration: number;
}

export interface MantlePlan {
  targetId: number;
  start: THREE.Vector3;
  landing: THREE.Vector3;
  /** Horizontal unit vector pointing from the ledge into the rooftop. */
  inward: THREE.Vector3;
  exitVelocity: THREE.Vector3;
  duration: number;
}

export interface WallCandidate {
  collider: Collider;
  /** Unit normal pointing from the wall face toward the player. */
  normal: THREE.Vector3;
  /** +1 when the wall is on the player's right, -1 when it is on the left. */
  side: 1 | -1;
  /** Position the player is snapped to while attached. */
  snapX: number | null;
  snapZ: number | null;
}

export interface VaultProbe {
  plan: VaultPlan;
}

const _nearest = new THREE.Vector3();

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pure geometric detection for parkour moves. Nothing here mutates the player;
 * PlayerController decides when to act on a plan or a wall candidate.
 */
export class ParkourSystem {
  constructor(private readonly world: CollisionWorld) {}

  // ---------------------------------------------------------------------------
  // Vaulting
  // ---------------------------------------------------------------------------

  findVaultPlan(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    horizontalSpeed: number,
    height: number,
  ): VaultPlan | null {
    const dirX = forward.x;
    const dirZ = forward.z;
    let best: VaultPlan | null = null;
    let bestEnter = Infinity;

    for (const c of this.world.colliders) {
      if (!c.vaultable) continue;

      const topDelta = c.max.y - position.y;
      if (topDelta < 0.32 || topDelta > 1.55) continue;
      if (c.min.y > position.y + height - 0.12) continue;

      // 2D ray vs. AABB (XZ) to find where the crosshair ray enters/exits the obstacle.
      let tEnter = -Infinity;
      let tExit = Infinity;
      let miss = false;

      for (let axis = 0; axis < 2; axis++) {
        const origin = axis === 0 ? position.x : position.z;
        const dir = axis === 0 ? dirX : dirZ;
        const min = axis === 0 ? c.min.x : c.min.z;
        const max = axis === 0 ? c.max.x : c.max.z;

        if (Math.abs(dir) < 1e-5) {
          if (origin < min || origin > max) {
            miss = true;
            break;
          }
          continue;
        }
        let t1 = (min - origin) / dir;
        let t2 = (max - origin) / dir;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tEnter = Math.max(tEnter, t1);
        tExit = Math.min(tExit, t2);
        if (tEnter > tExit) {
          miss = true;
          break;
        }
      }
      if (miss || tExit < 0) continue;

      // The obstacle must be directly in front and within reach.
      if (tEnter < -0.12 || tEnter > PLAYER_RADIUS + 1.25) continue;

      const landingDistance = tExit + PLAYER_RADIUS + 0.34;
      const landX = position.x + dirX * landingDistance;
      const landZ = position.z + dirZ * landingDistance;

      // Find the floor on the far side. If there is no floor, this would be a
      // vault into the void — reject it.
      const support = this.world.findSupport(
        landX,
        landZ,
        PLAYER_RADIUS,
        position.y - 1.1,
        Math.min(c.max.y, position.y + 0.55),
      );
      if (!support) continue;
      const landY = support.y;

      // The full standing body must fit at the landing point, and the obstacle
      // top must be low enough to swing over rather than through a wall.
      if (!this.world.isFree(landX, landY + 0.025, landZ, PLAYER_RADIUS, STAND_HEIGHT)) continue;
      if (c.max.y - landY > 1.65) continue;

      // Extra arc so the interpolated feet clear the barrier with margin.
      const baselineMid = (position.y + landY) * 0.5;
      const arcHeight = Math.max(0.24, c.max.y + 0.16 - baselineMid);

      const exitSpeed = clamp(Math.max(horizontalSpeed, 6.9), 6.9, 13.2);
      const forward3 = new THREE.Vector3(dirX, 0, dirZ);

      if (tEnter < bestEnter) {
        bestEnter = tEnter;
        best = {
          targetId: c.id,
          barrierTop: c.max.y,
          start: position.clone(),
          landing: new THREE.Vector3(landX, landY, landZ),
          arcHeight,
          direction: forward3.clone(),
          exitVelocity: forward3.clone().multiplyScalar(exitSpeed),
          duration: clamp(0.34 + (tExit - tEnter) * 0.08, 0.36, 0.48),
        };
      }
    }

    return best;
  }

  /** Cheap probe for showing the contextual "E — VAULT" hint. */
  probeVault(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    horizontalSpeed: number,
    height: number,
  ): VaultProbe | null {
    const plan = this.findVaultPlan(position, forward, horizontalSpeed, height);
    return plan ? { plan } : null;
  }

  // ---------------------------------------------------------------------------
  // Ledge recovery / mantling
  // ---------------------------------------------------------------------------

  findMantlePlan(position: THREE.Vector3, velocity: THREE.Vector3, forward: THREE.Vector3): MantlePlan | null {
    let best: MantlePlan | null = null;
    let bestDistance = Infinity;

    const horizontalSpeed = Math.hypot(velocity.x, velocity.z);
    const vx = horizontalSpeed > 0.01 ? velocity.x / horizontalSpeed : 0;
    const vz = horizontalSpeed > 0.01 ? velocity.z / horizontalSpeed : 0;

    for (const c of this.world.colliders) {
      if (!c.mantle) continue;

      const topDelta = c.max.y - position.y;
      if (topDelta < 0.34 || topDelta > 1.28) continue;

      // Closest point on the collider footprint to the player's center.
      const qx = clamp(position.x, c.min.x, c.max.x);
      const qz = clamp(position.z, c.min.z, c.max.z);
      const dx = qx - position.x;
      const dz = qz - position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.02 || dist > PLAYER_RADIUS + 0.62) continue;

      const nx = dx / dist;
      const nz = dz / dist;

      // Only grab a ledge we are facing or moving into.
      const facing = forward.x * nx + forward.z * nz;
      const movingInto = horizontalSpeed > 1.2 ? vx * nx + vz * nz : 0;
      if (Math.max(facing, movingInto) < 0.4) continue;

      let landX: number;
      let landZ: number;
      let inwardX = 0;
      let inwardZ = 0;

      if (Math.abs(dx) >= Math.abs(dz)) {
        inwardX = Math.sign(dx) || 1;
        landX = inwardX > 0 ? c.min.x + PLAYER_RADIUS + 0.44 : c.max.x - PLAYER_RADIUS - 0.44;
        landZ = clamp(position.z, c.min.z + PLAYER_RADIUS + 0.12, c.max.z - PLAYER_RADIUS - 0.12);
      } else {
        inwardZ = Math.sign(dz) || 1;
        landZ = inwardZ > 0 ? c.min.z + PLAYER_RADIUS + 0.44 : c.max.z - PLAYER_RADIUS - 0.44;
        landX = clamp(position.x, c.min.x + PLAYER_RADIUS + 0.12, c.max.x - PLAYER_RADIUS - 0.12);
      }

      // Landing must sit comfortably on top of the collider, not in a thin
      // barrier whose top is too narrow for the body.
      const edge = 0.1;
      if (
        landX < c.min.x + PLAYER_RADIUS + edge ||
        landX > c.max.x - PLAYER_RADIUS - edge ||
        landZ < c.min.z + PLAYER_RADIUS + edge ||
        landZ > c.max.z - PLAYER_RADIUS - edge
      ) {
        continue;
      }

      if (!this.world.isFree(landX, c.max.y + 0.025, landZ, PLAYER_RADIUS, STAND_HEIGHT)) continue;

      // Carry part of the approach speed over the ledge.
      const exitSpeed = clamp(Math.max(horizontalSpeed * 0.78, 3.6), 3.6, 8.6);
      const exitDir =
        horizontalSpeed > 0.4
          ? new THREE.Vector3(vx, 0, vz)
          : new THREE.Vector3(inwardX, 0, inwardZ);
      const inwardDot = exitDir.x * inwardX + exitDir.z * inwardZ;
      if (inwardDot < 0.1) exitDir.set(inwardX, 0, inwardZ);
      exitDir.normalize();

      if (dist < bestDistance) {
        bestDistance = dist;
        best = {
          targetId: c.id,
          start: position.clone(),
          landing: new THREE.Vector3(landX, c.max.y, landZ),
          inward: new THREE.Vector3(inwardX, 0, inwardZ),
          exitVelocity: exitDir.multiplyScalar(exitSpeed),
          duration: 0.46,
        };
        _nearest.set(nx, 0, nz);
      }
    }

    return best;
  }

  // ---------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------

  findWallCandidate(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    yaw: number,
    height: number,
    onlyId: number | null = null,
  ): WallCandidate | null {
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed < 5.0) return null;

    // Camera-right vector for classifying left/right walls relative to the view.
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    let best: WallCandidate | null = null;
    let bestGap = Infinity;
    let bestTangentSpeed = 0;

    for (const c of this.world.colliders) {
      if (!c.wallRun) continue;
      if (onlyId !== null && c.id !== onlyId) continue;

      // The wall needs to overlap the player's body vertically.
      if (c.max.y < position.y + 0.85) continue;
      if (c.min.y > position.y + height - 0.3) continue;

      const r = PLAYER_RADIUS;
      const px = position.x;
      const pz = position.z;
      const zOverlap = pz + r > c.min.z + 0.05 && pz - r < c.max.z - 0.05;
      const xOverlap = px + r > c.min.x + 0.05 && px - r < c.max.x - 0.05;

      // Four possible faces. Each face knows where it is, which direction its
      // normal faces and how far the player currently is from it.
      const faces: Array<{
        gap: number;
        nx: number;
        nz: number;
        axis: 0 | 1;
        snap: number;
        valid: boolean;
      }> = [
        {
          gap: c.min.x - (px + r),
          nx: -1,
          nz: 0,
          axis: 0,
          snap: c.min.x - r - 0.035,
          valid: zOverlap && px <= c.min.x,
        },
        {
          gap: px - r - c.max.x,
          nx: 1,
          nz: 0,
          axis: 0,
          snap: c.max.x + r + 0.035,
          valid: zOverlap && px >= c.max.x,
        },
        {
          gap: c.min.z - (pz + r),
          nx: 0,
          nz: -1,
          axis: 1,
          snap: c.min.z - r - 0.035,
          valid: xOverlap && pz <= c.min.z,
        },
        {
          gap: pz - r - c.max.z,
          nx: 0,
          nz: 1,
          axis: 1,
          snap: c.max.z + r + 0.035,
          valid: xOverlap && pz >= c.max.z,
        },
      ];

      for (const face of faces) {
        if (!face.valid) continue;
        if (face.gap < -0.08 || face.gap > WALL_REACH) continue;

        // Wall must be meaningfully on the player's left or right.
        const sideDot = face.nx * rightX + face.nz * rightZ;
        if (Math.abs(sideDot) < 0.42) continue;

        // Project velocity onto the wall plane: we must be moving fast along it.
        const normalSpeed = velocity.x * face.nx + velocity.z * face.nz;
        if (normalSpeed > 1.6) continue; // actively pulling away from the wall
        const tangentX = velocity.x - face.nx * normalSpeed;
        const tangentZ = velocity.z - face.nz * normalSpeed;
        const tangentSpeed = Math.hypot(tangentX, tangentZ);
        if (tangentSpeed < 4.2) continue;

        if (face.gap < bestGap) {
          bestGap = face.gap;
          bestTangentSpeed = tangentSpeed;
          best = {
            collider: c,
            normal: new THREE.Vector3(face.nx, 0, face.nz),
            side: sideDot < 0 ? 1 : -1,
            snapX: face.axis === 0 ? face.snap : null,
            snapZ: face.axis === 1 ? face.snap : null,
          };
        }
      }
    }

    // A candidate that only marginally beats another is not worth switching for.
    if (best && bestTangentSpeed < 4.2) best = null;
    return best;
  }
}
