// Geometry queries for the parkour moves: what can be vaulted, mantled, wall-run or
// grabbed from where the player is. Pure functions; the controller decides what to do.

import { bodyBox, type CollisionWorld } from '../world/CollisionWorld.ts';
import type { Collider, Vec3 } from '../world/types.ts';
import { MOVE } from './constants.ts';

export interface Zipline {
  a: Vec3;
  b: Vec3;
}

export interface VaultPlan {
  kind: 'vault' | 'mantle';
  to: Vec3;
  /** Height of the obstacle being crossed or climbed. */
  top: number;
}

export interface WallContact {
  wall: Collider;
  /** Outward wall normal (axis aligned). */
  nx: number;
  nz: number;
  /** Coordinate of the face along the normal axis. */
  face: number;
}

/**
 * Entry and exit distance of a horizontal ray against a collider grown by the player
 * radius, i.e. where the player's body starts and stops overlapping it.
 */
function raySpan(c: Collider, x: number, z: number, dx: number, dz: number): [number, number] | null {
  const r = MOVE.radius - 0.02;
  let tMin = -Infinity;
  let tMax = Infinity;
  for (const [o, d, lo, hi] of [
    [x, dx, c.minX - r, c.maxX + r],
    [z, dz, c.minZ - r, c.maxZ + r],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (o <= lo || o >= hi) return null;
      continue;
    }
    const t1 = (lo - o) / d;
    const t2 = (hi - o) / d;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  }
  return tMin <= tMax && tMax > 0 ? [tMin, tMax] : null;
}

/** Nearest collider ahead that overlaps the vertical band [low, high] above the feet. */
function firstAhead(
  world: CollisionWorld,
  pos: Vec3,
  dx: number,
  dz: number,
  reach: number,
  low: number,
  high: number,
): { c: Collider; near: number; far: number } | null {
  const probe = bodyBox(pos.x + (dx * reach) / 2, pos.y + low, pos.z + (dz * reach) / 2, reach / 2 + MOVE.radius, high - low);
  let best: { c: Collider; near: number; far: number } | null = null;
  for (const c of world.query(probe)) {
    if (c.maxY <= pos.y + low || c.minY >= pos.y + high) continue;
    const span = raySpan(c, pos.x, pos.z, dx, dz);
    if (!span || span[0] > reach || span[0] < -0.25) continue;
    if (!best || span[0] < best.near) best = { c, near: span[0], far: span[1] };
  }
  return best;
}

/** A vault over a low obstacle directly ahead, or a climb onto it if it is too deep. */
export function findVault(world: CollisionWorld, pos: Vec3, dx: number, dz: number, speed: number): VaultPlan | null {
  const reach = MOVE.vaultReach + speed * 0.08;
  const found = firstAhead(world, pos, dx, dz, reach, 0.42, 1.75);
  if (!found || found.c.noVault) return null;
  const rise = found.c.maxY - pos.y;
  if (rise < 0.42 || rise > MOVE.vaultMaxHeight) return null;
  const top = found.c.maxY;

  if (found.far - found.near <= MOVE.vaultMaxDepth) {
    const t = found.far + 0.2;
    const to = { x: pos.x + dx * t, y: pos.y, z: pos.z + dz * t };
    const mid = (found.near + found.far) / 2;
    const overClear = !world.overlaps(bodyBox(pos.x + dx * mid, top + 0.02, pos.z + dz * mid, MOVE.radius - 0.02, MOVE.slideHeight));
    const landClear = !world.overlaps(bodyBox(to.x, to.y + 0.02, to.z, MOVE.radius - 0.02, MOVE.standHeight - 0.02));
    if (overClear && landClear) return { kind: 'vault', to, top };
  }
  if (found.c.noMantle) return null;
  const t = Math.max(found.near, 0) + MOVE.radius + 0.25;
  const to = { x: pos.x + dx * t, y: top, z: pos.z + dz * t };
  if (world.overlaps(bodyBox(to.x, top + 0.02, to.z, MOVE.radius - 0.02, MOVE.slideHeight))) return null;
  return { kind: 'mantle', to, top };
}

/** A ledge within arm's reach while airborne. */
export function findLedge(world: CollisionWorld, pos: Vec3, dx: number, dz: number): VaultPlan | null {
  const found = firstAhead(world, pos, dx, dz, MOVE.mantleReach, 0.25, MOVE.mantleMaxRise);
  if (!found || found.c.noMantle || found.c.runnable) return null;
  const top = found.c.maxY;
  const rise = top - pos.y;
  if (rise < 0.3 || rise > MOVE.mantleMaxRise) return null;
  const t = Math.max(found.near, 0) + MOVE.radius + 0.2;
  const to = { x: pos.x + dx * t, y: top, z: pos.z + dz * t };
  // Room to rise where we are, and room to stand (or at least crouch) on top.
  if (world.overlaps(bodyBox(pos.x, pos.y + 0.02, pos.z, MOVE.radius - 0.03, rise + 0.9))) return null;
  if (world.overlaps(bodyBox(to.x, top + 0.02, to.z, MOVE.radius - 0.02, MOVE.slideHeight))) return null;
  return { kind: 'mantle', to, top };
}

/** A runnable wall beside the player. */
export function findWall(
  world: CollisionWorld,
  pos: Vec3,
  vx: number,
  vz: number,
  reach: number,
  skip: Collider | null,
): WallContact | null {
  const probe = bodyBox(pos.x, pos.y + 0.2, pos.z, MOVE.radius + reach, 1.4);
  let best: WallContact | null = null;
  let bestGap = Infinity;
  for (const c of world.query(probe)) {
    if (!c.runnable || c === skip) continue;
    if (c.maxY < pos.y + 0.9 || c.minY > pos.y + 1.0) continue;
    const alongX = c.maxX - c.minX >= c.maxZ - c.minZ;
    let nx = 0;
    let nz = 0;
    let face: number;
    let gap: number;
    if (alongX) {
      if (pos.x < c.minX - 0.1 || pos.x > c.maxX + 0.1) continue;
      nz = pos.z > (c.minZ + c.maxZ) / 2 ? 1 : -1;
      face = nz > 0 ? c.maxZ : c.minZ;
      gap = (pos.z - face) * nz - MOVE.radius;
    } else {
      if (pos.z < c.minZ - 0.1 || pos.z > c.maxZ + 0.1) continue;
      nx = pos.x > (c.minX + c.maxX) / 2 ? 1 : -1;
      face = nx > 0 ? c.maxX : c.minX;
      gap = (pos.x - face) * nx - MOVE.radius;
    }
    if (gap < -0.05 || gap > reach) continue;
    // Moving hard away from the wall means the player does not want it.
    if (vx * nx + vz * nz > 3) continue;
    if (gap < bestGap) {
      bestGap = gap;
      best = { wall: c, nx, nz, face };
    }
  }
  return best;
}

/** Closest point on a zipline to the player's reach (a segment from chest to raised hands). */
export function findZip(lines: readonly Zipline[], pos: Vec3, radius: number): { line: Zipline; dist: number } | null {
  for (const line of lines) {
    const ex = line.b.x - line.a.x;
    const ey = line.b.y - line.a.y;
    const ez = line.b.z - line.a.z;
    const lenSq = ex * ex + ey * ey + ez * ez;
    const hand = pos.y + 1.7;
    // Project the hand position onto the cable.
    let t = ((pos.x - line.a.x) * ex + (hand - line.a.y) * ey + (pos.z - line.a.z) * ez) / lenSq;
    t = Math.min(0.9, Math.max(0, t));
    const cx = line.a.x + ex * t;
    const cy = line.a.y + ey * t;
    const cz = line.a.z + ez * t;
    const horizontal = Math.hypot(pos.x - cx, pos.z - cz);
    const vertical = Math.max(0, pos.y + 1.0 - cy, cy - (pos.y + 2.3));
    if (Math.hypot(horizontal, vertical) <= radius) return { line, dist: t * Math.sqrt(lenSq) };
  }
  return null;
}
