import { Vector3 } from 'three';
import { BODY } from '../config.ts';
import { CollisionWorld, EPS, type Solid } from '../world/CollisionWorld.ts';

/** The player's collision volume: a box standing on `pos` (the feet). */
export interface PhysicsBody {
  pos: Vector3;
  vel: Vector3;
  height: number;
}

export interface MoveResult {
  onGround: boolean;
  hitCeiling: boolean;
  blockedX: boolean;
  blockedZ: boolean;
  /** Height climbed (positive) or dropped (negative) by step handling. */
  stepped: number;
}

const HW = BODY.halfWidth;
const scratch: Solid[] = [];

export function isFree(world: CollisionWorld, x: number, y: number, z: number, height: number): boolean {
  return world.query(x - HW, y, z - HW, x + HW, y + height, z + HW, scratch).length === 0;
}

/**
 * Moves along one axis, stopping flush against the first surface in the way.
 * Because the whole swept volume is tested, no speed can tunnel through.
 * Returns the distance actually travelled.
 */
export function sweepAxis(
  world: CollisionWorld,
  pos: Vector3,
  height: number,
  axis: 'x' | 'y' | 'z',
  delta: number,
): number {
  if (delta === 0) return 0;
  let minX = pos.x - HW;
  let maxX = pos.x + HW;
  let minY = pos.y;
  let maxY = pos.y + height;
  let minZ = pos.z - HW;
  let maxZ = pos.z + HW;
  if (axis === 'x') {
    if (delta > 0) maxX += delta;
    else minX += delta;
  } else if (axis === 'y') {
    if (delta > 0) maxY += delta;
    else minY += delta;
  } else if (delta > 0) maxZ += delta;
  else minZ += delta;

  let allowed = delta;
  for (const s of world.query(minX, minY, minZ, maxX, maxY, maxZ, scratch)) {
    let gap: number;
    if (axis === 'x') gap = delta > 0 ? s.minX - (pos.x + HW) : s.maxX - (pos.x - HW);
    else if (axis === 'y') gap = delta > 0 ? s.minY - (pos.y + height) : s.maxY - pos.y;
    else gap = delta > 0 ? s.minZ - (pos.z + HW) : s.maxZ - (pos.z - HW);

    // A surface already behind the leading face is ignored, never snapped back to.
    if (delta > 0) {
      if (gap >= -EPS * 4 && gap < allowed) allowed = Math.max(gap, 0);
    } else if (gap <= EPS * 4 && gap > allowed) {
      allowed = Math.min(gap, 0);
    }
  }
  pos[axis] += allowed;
  return allowed;
}

/**
 * Integrates one physics step. When grounded, low lips are stepped over and
 * small drops are followed so running stays smooth.
 */
export function moveBody(
  world: CollisionWorld,
  body: PhysicsBody,
  dt: number,
  wasGrounded: boolean,
): MoveResult {
  const { pos, vel, height } = body;
  const result: MoveResult = {
    onGround: false,
    hitCeiling: false,
    blockedX: false,
    blockedZ: false,
    stepped: 0,
  };

  const dx = vel.x * dt;
  const dz = vel.z * dt;
  const startX = pos.x;
  const startY = pos.y;
  const startZ = pos.z;

  const movedX = sweepAxis(world, pos, height, 'x', dx);
  const movedZ = sweepAxis(world, pos, height, 'z', dz);
  result.blockedX = Math.abs(movedX - dx) > EPS;
  result.blockedZ = Math.abs(movedZ - dz) > EPS;

  // Lips are stepped over while running. In the air a smaller allowance stops a
  // toe clipped on an edge from killing all momentum.
  if ((result.blockedX || result.blockedZ) && (vel.y <= 0 ? true : !wasGrounded)) {
    const flatX = pos.x;
    const flatZ = pos.z;
    pos.set(startX, startY, startZ);
    const allowance = wasGrounded ? BODY.stepHeight : BODY.airStepHeight;
    const lift = sweepAxis(world, pos, height, 'y', allowance);
    const upX = sweepAxis(world, pos, height, 'x', dx);
    const upZ = sweepAxis(world, pos, height, 'z', dz);
    sweepAxis(world, pos, height, 'y', -lift - 0.001);
    const gained = Math.hypot(upX, upZ) - Math.hypot(movedX, movedZ);
    if (gained > EPS && pos.y > startY + EPS) {
      result.stepped = pos.y - startY;
      result.blockedX = Math.abs(upX - dx) > EPS;
      result.blockedZ = Math.abs(upZ - dz) > EPS;
    } else {
      pos.set(flatX, startY, flatZ);
    }
  }

  const dy = vel.y * dt;
  const movedY = sweepAxis(world, pos, height, 'y', dy);
  if (Math.abs(movedY - dy) > EPS * 0.5) {
    if (dy < 0) result.onGround = true;
    else result.hitCeiling = true;
  }

  if (!result.onGround && wasGrounded && vel.y <= 0) {
    // Follow small steps down instead of becoming airborne.
    const beforeSnap = pos.y;
    const drop = sweepAxis(world, pos, height, 'y', -BODY.stepHeight);
    if (drop > -BODY.stepHeight + EPS) {
      result.onGround = true;
      result.stepped += pos.y - beforeSnap;
    } else {
      pos.y = beforeSnap;
    }
  }

  if (result.blockedX) vel.x = 0;
  if (result.blockedZ) vel.z = 0;
  if (result.onGround || result.hitCeiling) vel.y = 0;
  return result;
}
