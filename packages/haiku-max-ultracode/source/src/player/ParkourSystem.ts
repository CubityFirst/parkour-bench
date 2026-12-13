import { BODY_HALF_WIDTH, boundsOf, STAND_HEIGHT, type BodyState } from './PlayerPhysics.js';
import type { CollisionWorld, Solid } from '../world/CollisionWorld.js';

/**
 * Detection and path planning for vaults, ledge mantles and wall runs.
 * Everything is axis-aligned: the level is built from boxes, so each action works on one of the
 * four horizontal directions. Every planned path is validated against the world before use.
 */

export type Axis = 'x' | 'z';

export interface TravelDirection {
  axis: Axis;
  sign: 1 | -1;
}

/** A position expressed along the travel axis, across it, and in height. */
export interface Pose {
  along: number;
  lateral: number;
  y: number;
}

export const VAULT_MIN_HEIGHT = 0.45;
export const VAULT_MAX_HEIGHT = 1.25;
export const LEDGE_MIN_HEIGHT = 0.35;
export const LEDGE_MAX_HEIGHT = 1.95;
export const WALL_MIN_SPEED = 6.0;
export const WALL_CONTINUE_MIN_SPEED = 2.5;

const VAULT_REACH = 0.9;
const VAULT_MAX_DEPTH = 2.2;
const LEDGE_REACH = 0.5;
const VAULT_LANDING_OFFSET = 0.45;
const LEDGE_INSET = 0.2;

export interface VaultPlan {
  obstacle: Solid;
  axis: Axis;
  sign: 1 | -1;
  start: Pose;
  /** Height the body travels at while crossing the obstacle. */
  crossY: number;
  landAlong: number;
  landY: number;
  durationSeconds: number;
}

export interface LedgePlan {
  ledge: Solid;
  axis: Axis;
  sign: 1 | -1;
  start: Pose;
  touchAlong: number;
  targetAlong: number;
  targetLateral: number;
  targetY: number;
}

export interface WallPlan {
  wall: Solid;
  /** Axis perpendicular to the wall face. */
  axis: Axis;
  /** Side of the body the wall is on (+1 = greater coordinate along `axis`). */
  sign: 1 | -1;
  /** The axis the wall runs along (the other horizontal axis). */
  tangentAxis: Axis;
  tangentSign: 1 | -1;
}

export const MANTLE_DURATION = 0.42;

// ---- axis helpers -------------------------------------------------------------------

function alongOf(body: BodyState, axis: Axis): number {
  return axis === 'x' ? body.x : body.z;
}

function lateralOf(body: BodyState, axis: Axis): number {
  return axis === 'x' ? body.z : body.x;
}

function minOn(s: Solid, axis: Axis): number {
  return axis === 'x' ? s.minX : s.minZ;
}

function maxOn(s: Solid, axis: Axis): number {
  return axis === 'x' ? s.maxX : s.maxZ;
}

function minLat(s: Solid, axis: Axis): number {
  return axis === 'x' ? s.minZ : s.minX;
}

function maxLat(s: Solid, axis: Axis): number {
  return axis === 'x' ? s.maxZ : s.maxX;
}

/** Converts an axis-space pose into world feet coordinates. */
export function poseToWorld(axis: Axis, pose: Pose): { x: number; y: number; z: number } {
  return axis === 'x'
    ? { x: pose.along, y: pose.y, z: pose.lateral }
    : { x: pose.lateral, y: pose.y, z: pose.along };
}

function queryBand(world: CollisionWorld, axis: Axis, aLo: number, aHi: number, lLo: number, lHi: number, yLo: number, yHi: number): Solid[] {
  const list = axis === 'x' ? world.query(aLo, yLo, lLo, aHi, yHi, lHi) : world.query(lLo, yLo, aLo, lHi, yHi, aHi);
  return list.slice();
}

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Picks the dominant horizontal direction: the velocity when moving, otherwise the view yaw. */
export function travelDirection(vx: number, vz: number, yaw: number): TravelDirection {
  const speed = Math.hypot(vx, vz);
  let dx = -Math.sin(yaw);
  let dz = -Math.cos(yaw);
  if (speed > 1) {
    dx = vx;
    dz = vz;
  }
  if (Math.abs(dx) >= Math.abs(dz)) return { axis: 'x', sign: dx >= 0 ? 1 : -1 };
  return { axis: 'z', sign: dz >= 0 ? 1 : -1 };
}

// ---- vaults -------------------------------------------------------------------------

/** Position of a vault plan at normalised time t in [0, 1]: rise, cross at height, then drop. */
export function vaultPoseAt(plan: VaultPlan, t: number): Pose {
  const riseEnd = 0.3;
  const crossEnd = 0.78;
  const along = plan.start.along;
  const landAlong = plan.landAlong;
  if (t <= riseEnd) {
    const s = smooth(t / riseEnd);
    return { along, lateral: plan.start.lateral, y: plan.start.y + (plan.crossY - plan.start.y) * s };
  }
  if (t <= crossEnd) {
    const s = smooth((t - riseEnd) / (crossEnd - riseEnd));
    return { along: along + (landAlong - along) * s, lateral: plan.start.lateral, y: plan.crossY };
  }
  const s = smooth((t - crossEnd) / (1 - crossEnd));
  return { along: landAlong, lateral: plan.start.lateral, y: plan.crossY + (plan.landY - plan.crossY) * s };
}

/**
 * Finds a low obstacle directly ahead that can be vaulted, with clear landing space beyond it.
 * Returns null when the vault is not possible from the current position.
 */
export function findVault(world: CollisionWorld, body: BodyState, dir: TravelDirection, speed: number): VaultPlan | null {
  const { axis, sign } = dir;
  const feet = body.y;
  const along = alongOf(body, axis);
  const lateral = lateralOf(body, axis);
  const front = along + sign * BODY_HALF_WIDTH;
  const aLo = sign > 0 ? front - 0.05 : front - VAULT_REACH;
  const aHi = sign > 0 ? front + VAULT_REACH : front + 0.05;
  const candidates = queryBand(
    world,
    axis,
    aLo,
    aHi,
    lateral - BODY_HALF_WIDTH,
    lateral + BODY_HALF_WIDTH,
    feet + VAULT_MIN_HEIGHT,
    feet + VAULT_MAX_HEIGHT,
  );

  let best: Solid | null = null;
  let bestGap = Infinity;
  for (const s of candidates) {
    if (s.kind !== 'obstacle') continue;
    if (s.minY > feet + 0.35) continue;
    const gap = sign > 0 ? minOn(s, axis) - front : front - maxOn(s, axis);
    if (gap < -0.1 || gap > VAULT_REACH) continue;
    if (maxOn(s, axis) - minOn(s, axis) > VAULT_MAX_DEPTH) continue;
    if (gap < bestGap) {
      bestGap = gap;
      best = s;
    }
  }
  if (!best) return null;

  const farFace = sign > 0 ? maxOn(best, axis) : minOn(best, axis);
  const landAlong = farFace + sign * (BODY_HALF_WIDTH + VAULT_LANDING_OFFSET);
  // The landing must be solid ground at a similar height, supported across the body's width.
  const probes = [-0.2, 0, 0.2];
  let landY: number | null = null;
  for (const offset of probes) {
    const lat = lateral + offset;
    const p = axis === 'x' ? { x: landAlong, z: lat } : { x: lat, z: landAlong };
    const top = world.supportTopAt(p.x, p.z, feet, 1.2, 2.2);
    if (top === null) return null;
    if (landY === null) landY = top;
    else if (Math.abs(top - landY) > 0.1) return null;
  }
  if (landY === null) return null;
  if (landY > best.maxY + 0.2 || landY < feet - 1.6) return null;

  const crossY = Math.max(feet, best.maxY + 0.15, landY + 0.1);
  const distance = Math.abs(landAlong - along);
  const durationSeconds = Math.min(0.62, Math.max(0.34, distance / Math.max(speed, 4)));
  const plan: VaultPlan = {
    obstacle: best,
    axis,
    sign,
    start: { along, lateral, y: feet },
    crossY,
    landAlong,
    landY,
    durationSeconds,
  };

  // Validate the whole arc against every solid. Touching the start and landing supports is fine.
  for (let i = 0; i <= 20; i++) {
    const pose = vaultPoseAt(plan, i / 20);
    const w = poseToWorld(axis, pose);
    if (world.isBlocked(boundsOf({ x: w.x, y: w.y, z: w.z, vx: 0, vy: 0, vz: 0, height: STAND_HEIGHT }))) return null;
  }
  return plan;
}

// ---- ledge mantles -------------------------------------------------------------------

/** Position of a mantle at normalised time t: climb straight up at the lip, then step onto the top. */
export function mantlePoseAt(plan: LedgePlan, t: number): Pose {
  const riseEnd = 0.45;
  if (t <= riseEnd) {
    const s = smooth(t / riseEnd);
    return {
      along: plan.start.along + (plan.touchAlong - plan.start.along) * s,
      lateral: plan.start.lateral + (plan.targetLateral - plan.start.lateral) * s,
      y: plan.start.y + (plan.targetY + 0.02 - plan.start.y) * s,
    };
  }
  const s = smooth((t - riseEnd) / (1 - riseEnd));
  return {
    along: plan.touchAlong + (plan.targetAlong - plan.touchAlong) * s,
    lateral: plan.targetLateral,
    y: plan.targetY + 0.02 - 0.02 * s,
  };
}

/** Finds a rooftop lip directly ahead that the player can reach and pull up onto. */
export function findLedge(world: CollisionWorld, body: BodyState, dir: TravelDirection): LedgePlan | null {
  const { axis, sign } = dir;
  const feet = body.y;
  const along = alongOf(body, axis);
  const lateral = lateralOf(body, axis);
  const front = along + sign * BODY_HALF_WIDTH;
  const aLo = sign > 0 ? front - 0.1 : front - LEDGE_REACH;
  const aHi = sign > 0 ? front + LEDGE_REACH : front + 0.1;
  const candidates = queryBand(
    world,
    axis,
    aLo,
    aHi,
    lateral - BODY_HALF_WIDTH,
    lateral + BODY_HALF_WIDTH,
    feet + LEDGE_MIN_HEIGHT,
    feet + LEDGE_MAX_HEIGHT,
  );

  let best: Solid | null = null;
  let bestGap = Infinity;
  for (const s of candidates) {
    if (s.kind !== 'roof') continue;
    const top = s.maxY;
    if (top - feet < LEDGE_MIN_HEIGHT || top - feet > LEDGE_MAX_HEIGHT) continue;
    const gap = sign > 0 ? minOn(s, axis) - front : front - maxOn(s, axis);
    if (gap < -0.1 || gap > LEDGE_REACH) continue;
    if (gap < bestGap) {
      bestGap = gap;
      best = s;
    }
  }
  if (!best) return null;

  const nearFace = sign > 0 ? minOn(best, axis) : maxOn(best, axis);
  const touchAlong = nearFace - sign * BODY_HALF_WIDTH;
  const targetAlong = nearFace + sign * (BODY_HALF_WIDTH + LEDGE_INSET);
  const targetLateral = Math.min(maxLat(best, axis) - BODY_HALF_WIDTH, Math.max(minLat(best, axis) + BODY_HALF_WIDTH, lateral));
  const plan: LedgePlan = {
    ledge: best,
    axis,
    sign,
    start: { along, lateral, y: feet },
    touchAlong,
    targetAlong,
    targetLateral,
    targetY: best.maxY,
  };

  // Validate the climb and the step onto the top.
  for (let i = 0; i <= 20; i++) {
    const pose = mantlePoseAt(plan, i / 20);
    const w = poseToWorld(axis, pose);
    if (world.isBlocked(boundsOf({ x: w.x, y: w.y, z: w.z, vx: 0, vy: 0, vz: 0, height: STAND_HEIGHT }), [best])) return null;
  }
  return plan;
}

// ---- wall runs -----------------------------------------------------------------------

/**
 * Finds a tall vertical face directly beside the body that runs in the direction of travel.
 * When `locked` is given (an ongoing run), only that solid is accepted and the run-length
 * requirement is relaxed so the run can carry on to the end of the wall.
 */
export function findWall(
  world: CollisionWorld,
  body: BodyState,
  vx: number,
  vz: number,
  locked: Solid | null,
): WallPlan | null {
  let best: WallPlan | null = null;
  let bestSpeed = 0;
  const minTangent = locked ? WALL_CONTINUE_MIN_SPEED : WALL_MIN_SPEED;
  for (const axis of ['x', 'z'] as const) {
    const tangent: Axis = axis === 'x' ? 'z' : 'x';
    const vAlong = axis === 'x' ? vx : vz;
    const vTangent = axis === 'x' ? vz : vx;
    const tangentSpeed = Math.abs(vTangent);
    if (tangentSpeed < minTangent) continue;
    const tangentSign: 1 | -1 = vTangent >= 0 ? 1 : -1;
    for (const sign of [1, -1] as const) {
      const along = alongOf(body, axis);
      const lateral = lateralOf(body, axis);
      const face = along + sign * BODY_HALF_WIDTH;
      const aLo = sign > 0 ? face - 0.02 : face - 0.22;
      const aHi = sign > 0 ? face + 0.22 : face + 0.02;
      const candidates = queryBand(
        world,
        axis,
        aLo,
        aHi,
        lateral - BODY_HALF_WIDTH,
        lateral + BODY_HALF_WIDTH,
        body.y + 0.2,
        body.y + 1.2,
      );
      for (const s of candidates) {
        if (locked && s !== locked) continue;
        if (s.kind !== 'wall' && s.kind !== 'roof') continue;
        // The face must be tall enough to cover the body's chest and head.
        if (s.minY > body.y + 0.6 || s.maxY < body.y + 1.4) continue;
        // Moving into the wall quickly is a crash, not a run.
        if (sign * vAlong > 2.0) continue;
        if (!locked) {
          const ahead = tangentSign > 0 ? maxLat(s, axis) - lateral : lateral - minLat(s, axis);
          if (ahead < 1.8) continue;
        }
        if (tangentSpeed > bestSpeed) {
          bestSpeed = tangentSpeed;
          best = { wall: s, axis, sign, tangentAxis: tangent, tangentSign };
        }
      }
    }
  }
  return best;
}

/** Unit normal (pointing from the wall toward the body) for a wall plan, as [nx, nz]. */
export function wallNormal(plan: WallPlan): [number, number] {
  return plan.axis === 'x' ? [-plan.sign, 0] : [0, -plan.sign];
}

/** Unit tangent in the direction of travel along the wall, as [tx, tz]. */
export function wallTangent(plan: WallPlan): [number, number] {
  return plan.tangentAxis === 'x' ? [plan.tangentSign, 0] : [0, plan.tangentSign];
}
