import { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import { MOVEMENT } from './PlayerPhysics';

export type WallSide = 'left' | 'right';

export interface WallContact {
  collider: Collider;
  side: WallSide;
  /** X coordinate of the wall face the player runs along. */
  faceX: number;
  gap: number;
}

export interface VaultPlan {
  collider: Collider;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  apexY: number;
  distance: number;
}

export interface MantlePlan {
  collider: Collider;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  distance: number;
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export function easeOutQuad(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Finds the nearest wall-run surface beside the player's AABB. */
export function findWallRunContact(
  pos: Vector3,
  height: number,
  world: CollisionWorld,
  maxGap = MOVEMENT.wallProbe,
): WallContact | null {
  const r = MOVEMENT.radius;
  let best: WallContact | null = null;

  for (const c of world.colliders) {
    if (!c.wallRun) continue;
    // Player must overlap the wall vertically and along its length.
    if (pos.y + 0.35 < c.minY || pos.y + height - 0.25 > c.maxY) continue;
    if (pos.z + r + 0.14 <= c.minZ || pos.z - r - 0.14 >= c.maxZ) continue;

    const rightGap = c.minX - (pos.x + r);
    if (rightGap >= -0.08 && rightGap <= maxGap) {
      const gap = Math.max(0, rightGap);
      if (!best || gap < best.gap) {
        best = { collider: c, side: 'right', faceX: c.minX, gap };
      }
    }

    const leftGap = pos.x - r - c.maxX;
    if (leftGap >= -0.08 && leftGap <= maxGap) {
      const gap = Math.max(0, leftGap);
      if (!best || gap < best.gap) {
        best = { collider: c, side: 'left', faceX: c.maxX, gap };
      }
    }
  }
  return best;
}

/** Checks whether the player is still alongside a specific wall-run wall. */
export function isTouchingWallRunWall(
  wall: Collider,
  side: WallSide,
  pos: Vector3,
  height: number,
  maxGap = 0.5,
): boolean {
  const r = MOVEMENT.radius;
  if (pos.y + 0.35 < wall.minY || pos.y + height - 0.25 > wall.maxY) return false;
  if (pos.z + r + 0.14 <= wall.minZ || pos.z - r - 0.14 >= wall.maxZ) return false;
  if (side === 'right') {
    const gap = wall.minX - (pos.x + r);
    return gap >= -0.1 && gap <= maxGap;
  }
  const gap = pos.x - r - wall.maxX;
  return gap >= -0.1 && gap <= maxGap;
}

/** Point along the scripted vault arc. */
export function vaultPathPoint(plan: VaultPlan, t: number, out: Vector3): Vector3 {
  const riseEnd = 0.36;
  const fallStart = 0.66;
  const hStart = 0.14;
  const hEnd = 0.95;

  let y: number;
  if (t < riseEnd) {
    y = lerp(plan.startY, plan.apexY, easeOutQuad(t / riseEnd));
  } else if (t < fallStart) {
    y = plan.apexY;
  } else {
    y = lerp(plan.apexY, plan.targetY, easeInOutCubic((t - fallStart) / (1 - fallStart)));
  }
  const h = easeInOutCubic(clamp01((t - hStart) / (hEnd - hStart)));
  out.set(lerp(plan.startX, plan.targetX, h), y, lerp(plan.startZ, plan.targetZ, h));
  return out;
}

/** Point along the scripted ledge-mantle arc. */
export function mantlePathPoint(plan: MantlePlan, t: number, out: Vector3): Vector3 {
  const h = easeInOutCubic(clamp01((t - 0.06) / 0.94));
  const v = easeInOutCubic(clamp01((t - 0.04) / 0.72));
  out.set(
    lerp(plan.startX, plan.targetX, h),
    lerp(plan.startY, plan.targetY, v),
    lerp(plan.startZ, plan.targetZ, h),
  );
  return out;
}

/**
 * Scans for a low, vaultable obstacle in front of the player and builds a safe
 * start-to-landing plan. Obstacles taller than the vault window (walls) are rejected.
 */
export function findVaultPlan(pos: Vector3, dir: Vector3, world: CollisionWorld): VaultPlan | null {
  const r = MOVEMENT.radius;
  const hit = world.raycastXZ(
    pos.x,
    pos.z,
    dir.x,
    dir.z,
    MOVEMENT.vaultMaxForward,
    (c) => c.vaultable === true,
    r,
  );
  if (!hit) return null;

  const c = hit.collider;
  const rise = c.maxY - pos.y;
  if (rise < MOVEMENT.vaultMinHeight || rise > MOVEMENT.vaultMaxHeight) return null;

  // Horizontal entry/exit of the expanded box along the ray.
  const rayLen = Math.hypot(dir.x, dir.z);
  if (rayLen < 1e-5) return null;
  const dx = dir.x / rayLen;
  const dz = dir.z / rayLen;

  const expandedDepth = Math.max(0.1, hit.tExit - hit.tEnter);
  const physicalDepth = Math.max(0.08, expandedDepth - 2 * r);
  const targetDist = Math.max(hit.tExit + 0.38, hit.tEnter + r + physicalDepth * 0.5);

  const targetX = pos.x + dx * targetDist;
  const targetZ = pos.z + dz * targetDist;
  const targetY = pos.y;

  // Landing zone must be on the same rooftop level, outside the obstacle, and clear of walls.
  if (!world.hasSupportNear(targetX, targetZ, targetY, 0.2, 0.25)) return null;
  if (world.isBlocked(targetX, targetY + 0.03, targetZ, r * 0.96, MOVEMENT.standHeight, c.id)) return null;

  const apexY = Math.max(c.maxY + 0.26, pos.y + 0.85);
  const plan: VaultPlan = {
    collider: c,
    startX: pos.x,
    startY: pos.y,
    startZ: pos.z,
    targetX,
    targetY,
    targetZ,
    apexY,
    distance: targetDist,
  };

  // Make sure the arc clears every other solid object along the way.
  const probe = new Vector3();
  for (const t of [0.3, 0.45, 0.6, 0.75, 0.9]) {
    vaultPathPoint(plan, t, probe);
    if (world.isBlocked(probe.x, probe.y + 0.03, probe.z, r * 0.95, MOVEMENT.standHeight, c.id)) {
      return null;
    }
  }
  return plan;
}

/**
 * Scans forward for a reachable ledge just above the player's feet.
 * Used while airborne to recover onto a rooftop edge (or low structure) with a smooth mantle.
 */
export function findMantlePlan(
  pos: Vector3,
  dir: Vector3,
  world: CollisionWorld,
  maxEnter = MOVEMENT.mantleReach,
): MantlePlan | null {
  const r = MOVEMENT.radius;
  const hit = world.raycastXZ(
    pos.x,
    pos.z,
    dir.x,
    dir.z,
    maxEnter,
    (c) => {
      const rise = c.maxY - pos.y;
      return (
        rise >= MOVEMENT.mantleMinRise &&
        rise <= MOVEMENT.mantleMaxRise &&
        c.maxY - c.minY > 0.35 &&
        c.kind !== 'duct'
      );
    },
    r,
  );
  if (!hit) return null;

  const c = hit.collider;
  const rayLen = Math.hypot(dir.x, dir.z);
  if (rayLen < 1e-5) return null;
  const dx = dir.x / rayLen;
  const dz = dir.z / rayLen;

  const expandedDepth = Math.max(0.1, hit.tExit - hit.tEnter);
  const physicalDepth = Math.max(0.08, expandedDepth - 2 * r);
  // Move far enough inside the physical top surface to stand stably.
  const inset = Math.min(physicalDepth * 0.5, r + 0.3);
  const targetDist = hit.tEnter + r + inset;

  const targetX = pos.x + dx * targetDist;
  const targetZ = pos.z + dz * targetDist;
  const targetY = c.maxY + 0.02;

  // Target point and full standing body must be clear of other geometry.
  if (
    targetX < c.minX + 0.02 ||
    targetX > c.maxX - 0.02 ||
    targetZ < c.minZ + 0.02 ||
    targetZ > c.maxZ - 0.02
  ) {
    return null;
  }
  if (world.isBlocked(targetX, targetY + 0.01, targetZ, r * 0.96, MOVEMENT.standHeight)) return null;

  return {
    collider: c,
    startX: pos.x,
    startY: pos.y,
    startZ: pos.z,
    targetX,
    targetY,
    targetZ,
    distance: targetDist,
  };
}
