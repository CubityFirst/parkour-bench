import type { Box, CollisionWorld } from '../world/CollisionWorld.ts';
import { TUNING, bodyFits } from './PlayerPhysics.ts';
import type { Body } from './PlayerPhysics.ts';

/** A wall beside the player that can be run along. Normal points from the wall to the player. */
export interface WallHit {
  box: Box;
  nx: number;
  nz: number;
  gap: number;
}

/** Is this box still a usable wall for a body at this position, on the side given by the normal? */
export function wallGap(box: Box, b: Body, nx: number, nz: number): number | null {
  const r = TUNING.radius;
  // The wall must cover the player's torso, not just be a kerb or an overhead beam.
  if (box.maxY < b.y + 1.2 || box.minY > b.y + 0.6) return null;
  let gap: number;
  if (nx !== 0) {
    if (box.minZ >= b.z + r || box.maxZ <= b.z - r) return null;
    gap = nx < 0 ? box.minX - (b.x + r) : b.x - r - box.maxX;
  } else {
    if (box.minX >= b.x + r || box.maxX <= b.x - r) return null;
    gap = nz < 0 ? box.minZ - (b.z + r) : b.z - r - box.maxZ;
  }
  if (gap < -0.05 || gap > TUNING.wallRange) return null;
  return gap;
}

/**
 * Looks for a runnable wall to the side of the player's travel direction.
 * World geometry is axis-aligned, so only the four cardinal sides need testing.
 */
export function findWall(world: CollisionWorld, b: Body, vx: number, vz: number, excludeId: number): WallHit | null {
  const speed = Math.hypot(vx, vz);
  if (speed < TUNING.wallMinSpeed) return null;
  // How parallel the motion must be to the wall (0.6 ≈ up to ~53° off the wall line).
  const alongZ = Math.abs(vz) / speed >= 0.6;
  const alongX = Math.abs(vx) / speed >= 0.6;
  let best: WallHit | null = null;
  for (const box of world.boxes) {
    if (box.id === excludeId) continue;
    if (alongZ) {
      for (const nx of [-1, 1]) {
        const gap = wallGap(box, b, nx, 0);
        if (gap !== null && (!best || gap < best.gap)) best = { box, nx, nz: 0, gap };
      }
    }
    if (alongX) {
      for (const nz of [-1, 1]) {
        const gap = wallGap(box, b, 0, nz);
        if (gap !== null && (!best || gap < best.gap)) best = { box, nx: 0, nz, gap };
      }
    }
  }
  return best;
}

export interface ClimbTarget {
  x: number;
  y: number;
  z: number;
  /** Height of the obstacle top above the player's feet. */
  rise: number;
}

/**
 * Finds a ledge or obstacle top directly in front of the player that can be vaulted / mantled.
 * Rejects anything taller than maxRise and any target without standing room,
 * so the player can never be pulled through a wall or into a ceiling.
 */
export function findClimb(
  world: CollisionWorld, b: Body, fx: number, fz: number, minRise: number, maxRise: number,
): ClimbTarget | null {
  const r = TUNING.radius;
  // Probe a short reach ahead; the nearest probe that touches something wins.
  for (const reach of [0.45, 0.9]) {
    const px = b.x + fx * reach;
    const pz = b.z + fz * reach;
    const top = world.highestTop(px - r, px + r, b.y + minRise, b.y + b.height, pz - r, pz + r);
    if (top === null) continue;
    const rise = top - b.y;
    if (rise < minRise || rise > maxRise) return null;
    const y = top + 0.02;
    // Room to rise straight up before moving over the ledge.
    if (!bodyFits(world, b.x, y, b.z, TUNING.standHeight)) return null;
    for (const dist of [0.75, 1.0, 1.25]) {
      const tx = b.x + fx * (reach + dist - 0.45);
      const tz = b.z + fz * (reach + dist - 0.45);
      if (bodyFits(world, tx, y, tz, TUNING.standHeight)) return { x: tx, y, z: tz, rise };
    }
    return null;
  }
  return null;
}
