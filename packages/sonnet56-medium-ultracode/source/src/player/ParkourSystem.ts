/**
 * Detection for the context moves: wall runs, ledge grabs, vaults and cables.
 * These are pure queries against the world; PlayerController owns the state.
 */
import type { Springboard, Zipline } from '../types';
import type { CollisionWorld, Solid } from '../world/CollisionWorld';
import { TUNE } from './tuning';

const HALF = TUNE.halfWidth;

export interface WallContact {
  /** Outward normal of the face (points from the wall to the player). */
  nx: number;
  nz: number;
  /** Gap between the body and the face. */
  dist: number;
  /** Identifies the face, so one face cannot be run twice without landing. */
  key: string;
}

const DIRS: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Finds a runnable face touching (or nearly touching) the player's sides. */
export function findWall(world: CollisionWorld, x: number, y: number, z: number): WallContact | null {
  const r = TUNE.wallReach;
  let best: WallContact | null = null;
  let bestDist = Infinity;
  for (const [dx, dz] of DIRS) {
    // (dx,dz) points towards the wall.
    const hits = world.query(
      x - HALF + Math.min(0, dx * r), y + 0.5, z - HALF + Math.min(0, dz * r),
      x + HALF + Math.max(0, dx * r), y + 1.3, z + HALF + Math.max(0, dz * r),
    );
    for (const s of hits) {
      if (!s.wallRun) continue;
      // Thin end caps of a panel are not walls.
      if ((dx !== 0 ? s.maxZ - s.minZ : s.maxX - s.minX) < 2) continue;
      const plane = dx > 0 ? s.minX : dx < 0 ? s.maxX : dz > 0 ? s.minZ : s.maxZ;
      const dist = dx !== 0 ? (plane - x) * dx - HALF : (plane - z) * dz - HALF;
      if (dist < -0.02 || dist >= bestDist) continue;
      bestDist = dist;
      best = { nx: -dx, nz: -dz, dist: Math.max(0, dist), key: `${dx},${dz},${plane.toFixed(2)}` };
    }
  }
  return best;
}

export interface Ledge {
  /** Where the feet end up. */
  x: number;
  y: number;
  z: number;
  /** True if only a crouched body fits there. */
  low: boolean;
}

/**
 * A roof edge or platform top in front of the player, between a small step and
 * arm's reach above the feet, with room to stand (or crouch) on it.
 */
export function findLedge(
  world: CollisionWorld,
  x: number, y: number, z: number,
  dx: number, dz: number,
): Ledge | null {
  for (let reach = 0.15; reach <= 0.6; reach += 0.15) {
    const px = x + dx * reach;
    const pz = z + dz * reach;
    const hits = world.query(px - HALF, y + 0.05, pz - HALF, px + HALF, y + TUNE.ledgeReach, pz + HALF);
    if (!hits.length) continue;
    let top = -Infinity;
    for (const s of hits) top = Math.max(top, s.maxY);
    if (top - y > TUNE.ledgeReach || top <= y + 0.05) return null;
    // Land a bit past the edge.
    const tx = x + dx * (reach + 0.45);
    const tz = z + dz * (reach + 0.45);
    // The body must be able to rise straight up and then move across.
    if (!world.isFree(x, y + 0.001, z, HALF, top - y + TUNE.lowHeight)) return null;
    if (world.isFree(tx, top + 0.001, tz, HALF, TUNE.standHeight)) return { x: tx, y: top, z: tz, low: false };
    if (world.isFree(tx, top + 0.001, tz, HALF, TUNE.lowHeight)) return { x: tx, y: top, z: tz, low: true };
    return null;
  }
  return null;
}

export interface VaultPlan {
  endX: number;
  endY: number;
  endZ: number;
  /** Height of the obstacle top. */
  top: number;
  /** Forward travel before the body meets the obstacle, and after which it is past it. */
  approach: number;
  clear: number;
  distance: number;
}

/**
 * Looks for a low obstacle ahead. Walks a probe forward to find its near face,
 * then keeps walking over the top until there is room to come down behind it.
 * Returns null for anything tall (walls) or with no room on the far side.
 */
export function findVault(
  world: CollisionWorld,
  x: number, y: number, z: number,
  dx: number, dz: number,
  reach: number,
): VaultPlan | null {
  const step = 0.1;
  const probeY = y + TUNE.stepHeight + 0.02;
  let near = -1;
  let top = -Infinity;
  for (let d = step; d <= reach; d += step) {
    const hits = world.query(
      x + dx * d - HALF, probeY, z + dz * d - HALF,
      x + dx * d + HALF, y + TUNE.standHeight, z + dz * d + HALF,
    );
    if (!hits.length) continue;
    for (const s of hits as Solid[]) top = Math.max(top, s.maxY);
    near = d;
    break;
  }
  if (near < 0 || top - y > TUNE.vaultMaxHeight) return null;

  const over = top + 0.03;
  // Nothing overhead where the body rises.
  if (!world.isFree(x, y + 0.01, z, HALF, over - y + TUNE.lowHeight)) return null;
  for (let d = step; d <= near; d += step) {
    if (!world.isFree(x + dx * d, over, z + dz * d, HALF, TUNE.lowHeight)) return null;
  }
  for (let d = near + step; d <= near + TUNE.vaultMaxDepth; d += step) {
    const px = x + dx * d;
    const pz = z + dz * d;
    if (!world.isFree(px, over, pz, HALF, TUNE.lowHeight)) return null;
    if (world.isFree(px, y + 0.01, pz, HALF, TUNE.standHeight) && d > near + 0.5) {
      // A little clearance so the exit does not scrape the obstacle.
      for (const e of [d + 0.6, d + 0.25]) {
        // Only vault onto something: a rail on a roof edge must not throw the player off.
        const floor = world.groundBelow(x + dx * e, y + 0.01, z + dz * e, 0.05, 4);
        if (floor !== null && world.isFree(x + dx * e, y + 0.01, z + dz * e, HALF, TUNE.standHeight)) {
          return { endX: x + dx * e, endY: y, endZ: z + dz * e, top, approach: Math.max(0, near - step), clear: d, distance: e };
        }
      }
    }
  }
  return null;
}

export function onSpringboard(list: readonly Springboard[], x: number, y: number, z: number): boolean {
  return list.some(
    (s) => x >= s.min[0] && x <= s.max[0] && y >= s.min[1] - 0.1 && y <= s.max[1] && z >= s.min[2] && z <= s.max[2],
  );
}

export interface ZipHit {
  index: number;
  /** Parameter along the cable, 0..1. */
  t: number;
  length: number;
}

/** A cable within reach of the raised hands. */
export function findZipline(list: readonly Zipline[], x: number, y: number, z: number): ZipHit | null {
  const hx = x;
  const hy = y + TUNE.zipHang - 0.1;
  const hz = z;
  for (let i = 0; i < list.length; i++) {
    const { from, to } = list[i];
    const ax = to[0] - from[0];
    const ay = to[1] - from[1];
    const az = to[2] - from[2];
    const lenSq = ax * ax + ay * ay + az * az;
    let t = ((hx - from[0]) * ax + (hy - from[1]) * ay + (hz - from[2]) * az) / lenSq;
    if (t < -0.02 || t > 0.85) continue;
    t = Math.max(0, t);
    const d = Math.hypot(from[0] + ax * t - hx, from[1] + ay * t - hy, from[2] + az * t - hz);
    if (d <= TUNE.zipCatchRadius) return { index: i, t, length: Math.sqrt(lenSq) };
  }
  return null;
}
