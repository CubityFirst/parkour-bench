/**
 * Geometry questions behind the parkour moves: is there a wall to run, an obstacle to vault,
 * a ledge to climb, a cable to grab? Everything here only reads the world; the controller
 * decides what to do with the answers.
 */
import { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld.ts';
import type { ZiplineDef } from '../world/types.ts';
import { clamp } from '../core/math.ts';
import {
  CROUCH_HEIGHT,
  MANTLE_REACH,
  RADIUS,
  STAND_HEIGHT,
  STEP_HEIGHT,
  VAULT_MAX_DEPTH,
  VAULT_MAX_HEIGHT,
  VAULT_REACH,
  WALL_PROBE,
  ZIP_CAPTURE,
  ZIP_HANG,
} from './constants.ts';
import type { PlayerState, ScriptedMove } from './types.ts';

const hits: Collider[] = [];

// -----------------------------------------------------------------------------------------
// Wall running
// -----------------------------------------------------------------------------------------

export interface WallContact {
  /** Unit normal pointing from the wall toward the player. */
  nx: number;
  nz: number;
  /** Identifies the wall plane, so the same face cannot be chained without touching ground. */
  key: number;
}

const FACES: readonly { nx: number; nz: number }[] = [
  { nx: 1, nz: 0 },
  { nx: -1, nz: 0 },
  { nx: 0, nz: 1 },
  { nx: 0, nz: -1 },
];

/** The runnable wall touching the given side of the body, if any. */
export function probeWall(p: PlayerState, world: CollisionWorld, nx: number, nz: number): WallContact | null {
  // Shift the body footprint toward the wall and look at torso height.
  const ox = -nx * WALL_PROBE;
  const oz = -nz * WALL_PROBE;
  world.query(
    p.pos.x - RADIUS + Math.min(0, ox),
    p.pos.y + 0.35,
    p.pos.z - RADIUS + Math.min(0, oz),
    p.pos.x + RADIUS + Math.max(0, ox),
    p.pos.y + 1.45,
    p.pos.z + RADIUS + Math.max(0, oz),
    hits,
  );
  for (const c of hits) {
    if (!c.runnable) continue;
    if (c.y1 < p.pos.y + 1.0 || c.y0 > p.pos.y + 0.6) continue;
    let face: number;
    let gap: number;
    if (nx === 1) {
      face = c.x1;
      gap = p.pos.x - RADIUS - c.x1;
    } else if (nx === -1) {
      face = c.x0;
      gap = c.x0 - (p.pos.x + RADIUS);
    } else if (nz === 1) {
      face = c.z1;
      gap = p.pos.z - RADIUS - c.z1;
    } else {
      face = c.z0;
      gap = c.z0 - (p.pos.z + RADIUS);
    }
    if (gap < -0.02 || gap > WALL_PROBE) continue;
    const faceIndex = nx === 1 ? 0 : nx === -1 ? 1 : nz === 1 ? 2 : 3;
    return { nx, nz, key: (Math.round(face * 4) + 100000) * 4 + faceIndex };
  }
  return null;
}

/**
 * A runnable wall beside the player that they are moving along (not straight into) and that
 * is not dead ahead of their view.
 */
export function findWall(p: PlayerState, world: CollisionWorld): WallContact | null {
  const speed = Math.hypot(p.vel.x, p.vel.z);
  if (speed < 0.1) return null;
  const rightX = Math.cos(p.yaw);
  const rightZ = -Math.sin(p.yaw);
  for (const f of FACES) {
    const side = -(rightX * f.nx + rightZ * f.nz);
    if (Math.abs(side) < 0.35) continue;
    const along = Math.abs(p.vel.x * -f.nz + p.vel.z * f.nx) / speed;
    if (along < 0.5) continue;
    const contact = probeWall(p, world, f.nx, f.nz);
    if (contact) return contact;
  }
  return null;
}

// -----------------------------------------------------------------------------------------
// Vault
// -----------------------------------------------------------------------------------------

/**
 * Plan a vault over a low obstacle straight ahead. Returns null for walls, for obstacles
 * that are too tall or too deep, and whenever any part of the path is not clear.
 */
export function findVault(p: PlayerState, world: CollisionWorld): ScriptedMove | null {
  const fx = -Math.sin(p.yaw);
  const fz = -Math.cos(p.yaw);
  const feet = p.pos.y;
  const x = (d: number): number => p.pos.x + fx * d;
  const z = (d: number): number => p.pos.z + fz * d;

  let hitDistance = -1;
  let top = 0;
  for (let d = 0.05; d <= VAULT_REACH; d += 0.1) {
    world.query(
      x(d) - RADIUS,
      feet + STEP_HEIGHT * 0.9,
      z(d) - RADIUS,
      x(d) + RADIUS,
      feet + VAULT_MAX_HEIGHT + 0.05,
      z(d) + RADIUS,
      hits,
    );
    if (!hits.length) continue;
    top = 0;
    for (const c of hits) {
      if (c.y1 > feet + VAULT_MAX_HEIGHT) return null;
      top = Math.max(top, c.y1);
    }
    hitDistance = d;
    break;
  }
  if (hitDistance < 0 || top - feet < STEP_HEIGHT) return null;

  const limit = hitDistance + VAULT_MAX_DEPTH + RADIUS * 2 + 0.4;
  let landing = -1;
  for (let d = hitDistance; d <= limit; d += 0.1) {
    // Nothing may hang over the obstacle where the body passes.
    if (world.bodyBlocked(x(d), top + 0.02, z(d), RADIUS, CROUCH_HEIGHT)) return null;
    if (!world.bodyBlocked(x(d), feet + 0.02, z(d), RADIUS, STAND_HEIGHT)) {
      landing = d;
      break;
    }
  }
  if (landing < 0) return null;
  if (!world.bodyBlocked(x(landing + 0.3), feet + 0.02, z(landing + 0.3), RADIUS, STAND_HEIGHT)) landing += 0.3;

  const ground = world.groundBelow(x(landing), z(landing), feet + 0.05, RADIUS, 3);
  const landY = ground !== null && ground > feet - 0.6 ? ground : feet;

  const speed = Math.hypot(p.vel.x, p.vel.z);
  const exit = Math.max(speed, 6);
  return {
    elapsed: 0,
    duration: clamp(landing / Math.max(speed, 6.5), 0.26, 0.5),
    from: p.pos.clone(),
    to: new Vector3(x(landing), landY, z(landing)),
    apexY: top + 0.12,
    exitVelocity: new Vector3(fx * exit, 0, fz * exit),
  };
}

// -----------------------------------------------------------------------------------------
// Ledge recovery
// -----------------------------------------------------------------------------------------

/** Plan a climb onto a ledge whose top is above the feet and no higher than `maxHeight`. */
export function findMantle(p: PlayerState, world: CollisionWorld, maxHeight: number): ScriptedMove | null {
  const fx = -Math.sin(p.yaw);
  const fz = -Math.cos(p.yaw);
  const straight = climbAlong(p, world, maxHeight, fx, fz);
  if (straight) return straight;

  // Glancing toward the wall being run points the view into it, which must not lose the
  // ledge ahead: try again without whatever points into something unclimbable alongside.
  const { pos } = p;
  const beside = (dx: number, dz: number): boolean =>
    world
      .query(pos.x - RADIUS + dx, pos.y + 0.2, pos.z - RADIUS + dz, pos.x + RADIUS + dx, pos.y + 1.4, pos.z + RADIUS + dz, hits)
      .some((c) => c.noGrab || c.y1 > pos.y + maxHeight);
  // As far sideways as the climb would carry the body.
  const reach = (part: number): number => Math.sign(part) * Math.max(0.02, Math.abs(part) * (MANTLE_REACH + RADIUS + 0.2));
  const x = fx && beside(reach(fx), 0) ? 0 : fx;
  const z = fz && beside(0, reach(fz)) ? 0 : fz;
  const length = Math.hypot(x, z);
  // Nothing alongside, or facing mostly into it: that is not asking to climb past.
  if ((x === fx && z === fz) || length < 0.5) return null;
  return climbAlong(p, world, maxHeight, x / length, z / length);
}

/** The climb in one horizontal direction, if there is a ledge there and the way up is clear. */
function climbAlong(p: PlayerState, world: CollisionWorld, maxHeight: number, fx: number, fz: number): ScriptedMove | null {
  const feet = p.pos.y;

  for (let d = 0.1; d <= MANTLE_REACH + 1e-6; d += 0.15) {
    const qx = p.pos.x + fx * d;
    const qz = p.pos.z + fz * d;
    world.query(qx - RADIUS, feet + 0.2, qz - RADIUS, qx + RADIUS, feet + maxHeight + 0.01, qz + RADIUS, hits);
    if (!hits.length) continue;

    let top = -Infinity;
    for (const c of hits) {
      if (c.noGrab || c.y1 > feet + maxHeight) return null;
      top = Math.max(top, c.y1);
    }
    // Where the feet end up: fully past the edge.
    const reach = d + RADIUS + 0.2;
    const tx = p.pos.x + fx * reach;
    const tz = p.pos.z + fz * reach;
    if (world.bodyBlocked(tx, top + 0.01, tz, RADIUS, CROUCH_HEIGHT)) return null;
    if (world.groundBelow(tx, tz, top + 0.02, RADIUS, 0.1) === null) return null;
    // The column above the player must be free to rise through.
    if (world.bodyBlocked(p.pos.x, feet, p.pos.z, RADIUS * 0.9, top + CROUCH_HEIGHT - feet)) return null;

    const speed = Math.hypot(p.vel.x, p.vel.z);
    const exit = clamp(speed * 0.8, 4, 8);
    return {
      elapsed: 0,
      duration: 0.24 + 0.13 * Math.max(0, top - feet),
      from: p.pos.clone(),
      to: new Vector3(tx, top + 0.002, tz),
      apexY: top,
      exitVelocity: new Vector3(fx * exit, 0, fz * exit),
    };
  }
  return null;
}

// -----------------------------------------------------------------------------------------
// Zipline
// -----------------------------------------------------------------------------------------

const segment = new Vector3();
const offset = new Vector3();

export function zipLength(z: ZiplineDef): number {
  return Math.hypot(z.b[0] - z.a[0], z.b[1] - z.a[1], z.b[2] - z.a[2]);
}

export function zipPoint(z: ZiplineDef, distance: number, out: Vector3): Vector3 {
  const t = clamp(distance / zipLength(z), 0, 1);
  return out.set(z.a[0] + (z.b[0] - z.a[0]) * t, z.a[1] + (z.b[1] - z.a[1]) * t, z.a[2] + (z.b[2] - z.a[2]) * t);
}

export function zipDirection(z: ZiplineDef, out: Vector3): Vector3 {
  return out.set(z.b[0] - z.a[0], z.b[1] - z.a[1], z.b[2] - z.a[2]).normalize();
}

/** The cable within reach of the hands, and how far along it the grab happens. */
export function findZipline(p: PlayerState, ziplines: readonly ZiplineDef[]): { index: number; distance: number } | null {
  for (let index = 0; index < ziplines.length; index++) {
    const z = ziplines[index];
    const length = zipLength(z);
    zipDirection(z, segment);
    offset.set(p.pos.x - z.a[0], p.pos.y + ZIP_HANG - z.a[1], p.pos.z - z.a[2]);
    const distance = clamp(offset.dot(segment), 0, length);
    if (distance > length - 4) continue;
    offset.addScaledVector(segment, -distance);
    if (Math.hypot(offset.x, offset.z) <= ZIP_CAPTURE && Math.abs(offset.y) <= ZIP_CAPTURE) {
      return { index, distance };
    }
  }
  return null;
}
