/**
 * Parkour detection: finds runnable walls, vaultable obstacles and grabbable
 * ledges, and plans the motion for the latter two. These are pure queries over
 * the collision world; PlayerController decides when to act on them.
 */

import { BODY, MANTLE, VAULT, WALLRUN } from '../game/config.ts';
import { CollisionWorld, FLAG, type Solid } from '../world/CollisionWorld.ts';
import { isFree, type PlayerBody } from './PlayerPhysics.ts';

export interface WallContact {
  /** Unit normal pointing from the wall toward the player. */
  nx: number;
  nz: number;
  /** World coordinate of the wall face along the normal's axis. */
  plane: number;
  gap: number;
}

/** The runnable wall face closest to the body's sides, if one is in reach. */
export function findWall(world: CollisionWorld, body: PlayerBody, only?: WallContact): WallContact | null {
  const r = BODY.radius;
  const reach = WALLRUN.reach;
  let best: WallContact | null = null;
  const consider = (nx: number, nz: number, plane: number, gap: number) => {
    if (gap < -0.05 || gap > reach) return;
    if (only && (only.nx !== nx || only.nz !== nz || Math.abs(only.plane - plane) > 0.05)) return;
    if (!best || gap < best.gap) best = { nx, nz, plane, gap };
  };

  for (const s of world.query(body.x - r - reach, body.x + r + reach, body.z - r - reach, body.z + r + reach)) {
    if (s.flags & FLAG.noWallRun) continue;
    // The face has to cover the runner from shin to shoulder.
    if (s.minY > body.y + 0.35 || s.maxY < body.y + 1.4) continue;
    if (body.z > s.minZ && body.z < s.maxZ) {
      consider(-1, 0, s.minX, s.minX - (body.x + r));
      consider(1, 0, s.maxX, body.x - r - s.maxX);
    }
    if (body.x > s.minX && body.x < s.maxX) {
      consider(0, -1, s.minZ, s.minZ - (body.z + r));
      consider(0, 1, s.maxZ, body.z - r - s.maxZ);
    }
  }
  return best;
}

interface RayHit {
  enter: number;
  exit: number;
  nx: number;
  nz: number;
}

/** 2D ray against a box footprint grown by the body radius. */
function rayFootprint(x: number, z: number, dx: number, dz: number, s: Solid): RayHit | null {
  const r = BODY.radius;
  let enter = -Infinity;
  let exit = Infinity;
  let nx = 0;
  let nz = 0;
  if (Math.abs(dx) < 1e-6) {
    if (x <= s.minX - r || x >= s.maxX + r) return null;
  } else {
    const a = (s.minX - r - x) / dx;
    const b = (s.maxX + r - x) / dx;
    enter = Math.min(a, b);
    exit = Math.max(a, b);
    nx = dx > 0 ? -1 : 1;
  }
  if (Math.abs(dz) < 1e-6) {
    if (z <= s.minZ - r || z >= s.maxZ + r) return null;
  } else {
    const a = (s.minZ - r - z) / dz;
    const b = (s.maxZ + r - z) / dz;
    const near = Math.min(a, b);
    if (near > enter) {
      enter = near;
      nx = 0;
      nz = dz > 0 ? -1 : 1;
    }
    exit = Math.min(exit, Math.max(a, b));
  }
  if (enter > exit || exit < 0) return null;
  return { enter, exit, nx, nz };
}

export interface MotionPlan {
  kind: 'vault' | 'mantle';
  endX: number;
  endY: number;
  endZ: number;
  /** Height the feet must reach while crossing (vault only). */
  apexY: number;
  duration: number;
  /** Direction of travel when the move finishes. */
  dirX: number;
  dirZ: number;
  crouchAtEnd: boolean;
  /** Height difference that was climbed, used to scale sound and animation. */
  rise: number;
}

/** Is the arc from the body to the planned end point unobstructed? */
function arcIsClear(world: CollisionWorld, body: PlayerBody, plan: MotionPlan, obstacle: Solid): boolean {
  const bump = Math.max(0, plan.apexY - (body.y + plan.endY) / 2);
  for (let i = 1; i <= 8; i++) {
    const u = i / 8;
    const x = body.x + (plan.endX - body.x) * u;
    const z = body.z + (plan.endZ - body.z) * u;
    const y = body.y + (plan.endY - body.y) * u + bump * Math.sin(Math.PI * u);
    if (!isFree(world, x, y + 0.02, z, BODY.lowHeight, obstacle)) return false;
  }
  return true;
}

/**
 * Plan a vault over (or a hop onto) a waist-high obstacle straight ahead.
 * Tall walls are rejected by height, and the whole path is swept so a vault
 * can never carry the runner through geometry.
 */
export function planVault(
  world: CollisionWorld,
  body: PlayerBody,
  dx: number,
  dz: number,
  speed: number,
): MotionPlan | null {
  const reach = VAULT.reach + BODY.radius;
  let obstacle: Solid | null = null;
  let hit: RayHit | null = null;
  for (const s of world.query(body.x - reach, body.x + reach, body.z - reach, body.z + reach)) {
    if (s.flags & FLAG.noVault) continue;
    const rise = s.maxY - body.y;
    if (rise < VAULT.minHeight || rise > VAULT.maxHeight) continue;
    if (s.minY > body.y + 0.6) continue;
    const h = rayFootprint(body.x, body.z, dx, dz, s);
    if (!h || h.enter > VAULT.reach || h.enter < -0.1) continue;
    if (!hit || h.enter < hit.enter) {
      obstacle = s;
      hit = h;
    }
  }
  if (!obstacle || !hit) return null;

  const top = obstacle.maxY;
  const depth = hit.exit - hit.enter - BODY.radius * 2;
  const duration = (distance: number) => Math.min(0.46, Math.max(0.26, distance / Math.max(speed, 6.5) + 0.08));
  const base = { kind: 'vault' as const, apexY: top + 0.08, dirX: dx, dirZ: dz, rise: top - body.y };

  if (depth <= VAULT.maxDepth) {
    const t = hit.exit + 0.3;
    const x = body.x + dx * t;
    const z = body.z + dz * t;
    const floor = world.floorBelow(x, z, BODY.radius, top - 0.05, VAULT.maxDrop);
    if (floor !== null && isFree(world, x, floor, z, BODY.standHeight)) {
      const plan: MotionPlan = { ...base, endX: x, endY: floor, endZ: z, duration: duration(t), crouchAtEnd: false };
      if (arcIsClear(world, body, plan, obstacle)) return plan;
    }
  }

  // No safe far side (deep block or a drop): climb on top instead.
  const t = Math.max(0, hit.enter) + BODY.radius * 2 + 0.1;
  const x = body.x + dx * t;
  const z = body.z + dz * t;
  if (x <= obstacle.minX || x >= obstacle.maxX || z <= obstacle.minZ || z >= obstacle.maxZ) return null;
  const standing = isFree(world, x, top, z, BODY.standHeight);
  if (!standing && !isFree(world, x, top, z, BODY.lowHeight)) return null;
  const plan: MotionPlan = { ...base, endX: x, endY: top, endZ: z, duration: duration(t), crouchAtEnd: !standing };
  return arcIsClear(world, body, plan, obstacle) ? plan : null;
}

/** Plan a pull-up onto a ledge the runner is facing and can reach. */
export function planMantle(world: CollisionWorld, body: PlayerBody, dx: number, dz: number): MotionPlan | null {
  const reach = MANTLE.reach + BODY.radius * 2 + 0.2;
  let best: MotionPlan | null = null;
  let bestEnter = Infinity;

  for (const s of world.query(body.x - reach, body.x + reach, body.z - reach, body.z + reach)) {
    if (s.flags & FLAG.noMantle) continue;
    const rise = s.maxY - body.y;
    if (rise < MANTLE.minHeight || rise > MANTLE.maxHeight) continue;
    const h = rayFootprint(body.x, body.z, dx, dz, s);
    if (!h || h.enter > MANTLE.reach || h.enter < -0.25 || h.enter >= bestEnter) continue;
    // Must be looking into the face, not along it.
    if (-(dx * h.nx + dz * h.nz) < 0.5) continue;

    const r = BODY.radius;
    let x = body.x;
    let z = body.z;
    if (h.nx !== 0) {
      x = h.nx < 0 ? s.minX + r + 0.08 : s.maxX - r - 0.08;
      if (z < s.minZ - r * 0.5 || z > s.maxZ + r * 0.5) continue;
    } else {
      z = h.nz < 0 ? s.minZ + r + 0.08 : s.maxZ - r - 0.08;
      if (x < s.minX - r * 0.5 || x > s.maxX + r * 0.5) continue;
    }
    // Head must have room at the current spot, and the body on top.
    if (!isFree(world, body.x, s.maxY, body.z, BODY.lowHeight)) continue;
    const standing = isFree(world, x, s.maxY, z, BODY.standHeight);
    if (!standing && !isFree(world, x, s.maxY, z, BODY.lowHeight)) continue;

    bestEnter = h.enter;
    best = {
      kind: 'mantle',
      endX: x,
      endY: s.maxY,
      endZ: z,
      apexY: s.maxY,
      duration: 0.24 + 0.22 * Math.max(0, (rise - 0.6) / (MANTLE.maxHeight - 0.6)),
      dirX: -h.nx || 0,
      dirZ: -h.nz || 0,
      crouchAtEnd: !standing,
      rise,
    };
  }
  return best;
}
