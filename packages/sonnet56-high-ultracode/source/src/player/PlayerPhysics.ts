/**
 * Low-level movement: how velocity responds to input, and how the body box moves
 * through the collision world. No knowledge of parkour moves lives here.
 */
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Box, Solid, Vec3 } from '../world/types';
import { TUNING } from './tuning';

export function bodyBox(pos: Vec3, height: number, radius: number = TUNING.radius): Box {
  return {
    minX: pos.x - radius,
    maxX: pos.x + radius,
    minY: pos.y,
    maxY: pos.y + height,
    minZ: pos.z - radius,
    maxZ: pos.z + radius,
  };
}

export function horizontalSpeed(vel: Vec3): number {
  return Math.hypot(vel.x, vel.z);
}

export function setHorizontalSpeed(vel: Vec3, speed: number): void {
  const current = horizontalSpeed(vel);
  if (current < 1e-6) return;
  vel.x *= speed / current;
  vel.z *= speed / current;
}

/** Rotates the horizontal velocity toward a unit direction without changing its length. */
export function steerToward(vel: Vec3, dirX: number, dirZ: number, maxAngle: number): void {
  const speed = horizontalSpeed(vel);
  if (speed < 1e-6) return;
  const current = Math.atan2(vel.z, vel.x);
  const target = Math.atan2(dirZ, dirX);
  let delta = target - current;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const angle = current + Math.max(-maxAngle, Math.min(maxAngle, delta));
  vel.x = Math.cos(angle) * speed;
  vel.z = Math.sin(angle) * speed;
}

/** Ground running: momentum is kept, direction turns quickly, speed builds and bleeds gently. */
export function applyGroundMovement(
  vel: Vec3,
  wishX: number,
  wishZ: number,
  targetSpeed: number,
  dt: number,
): void {
  let speed = horizontalSpeed(vel);
  const wishing = wishX !== 0 || wishZ !== 0;

  if (!wishing) {
    const next = Math.max(0, speed - TUNING.stopDecel * dt);
    if (next === 0) {
      vel.x = 0;
      vel.z = 0;
    } else {
      setHorizontalSpeed(vel, next);
    }
    return;
  }

  const alignment = speed > 0.5 ? (vel.x * wishX + vel.z * wishZ) / speed : 1;
  if (alignment < -0.5) {
    // Reversing direction: brake first.
    vel.x += wishX * TUNING.groundAccel * dt;
    vel.z += wishZ * TUNING.groundAccel * dt;
    return;
  }

  if (speed < 0.5) {
    speed = Math.min(targetSpeed, speed + TUNING.groundAccel * dt);
    vel.x = wishX * speed;
    vel.z = wishZ * speed;
    return;
  }

  steerToward(vel, wishX, wishZ, TUNING.turnRate * dt);

  if (speed < targetSpeed) {
    const accel = speed < TUNING.runSpeed - 0.01 ? TUNING.groundAccel : TUNING.sprintAccel;
    speed = Math.min(targetSpeed, speed + accel * dt);
  } else if (speed > targetSpeed) {
    const decel = speed > TUNING.sprintSpeed + 0.05 ? TUNING.overspeedDecel : TUNING.easeDecel;
    speed = Math.max(targetSpeed, speed - decel * dt);
  }
  setHorizontalSpeed(vel, speed);
}

/** Limited air control: steer freely, but never gain more than running speed from input alone. */
export function applyAirMovement(vel: Vec3, wishX: number, wishZ: number, dt: number): void {
  if (wishX === 0 && wishZ === 0) return;
  const before = horizontalSpeed(vel);
  vel.x += wishX * TUNING.airAccel * dt;
  vel.z += wishZ * TUNING.airAccel * dt;
  const limit = Math.max(before, TUNING.runSpeed);
  if (horizontalSpeed(vel) > limit) setHorizontalSpeed(vel, limit);
}

export interface MoveResult {
  grounded: boolean;
  /** Solid that blocked horizontal motion on each axis. */
  hitX: Solid | null;
  hitZ: Solid | null;
  hitCeiling: boolean;
}

/** Tries to climb a kerb-height obstacle that just blocked horizontal motion. */
function tryStepUp(
  world: CollisionWorld,
  pos: Vec3,
  height: number,
  axis: 'x' | 'z',
  remaining: number,
  blocker: Solid,
  maxStep: number,
): boolean {
  const rise = blocker.maxY - pos.y;
  if (rise <= 0 || rise > maxStep) return false;
  const lifted = { x: pos.x, y: blocker.maxY + 0.001, z: pos.z };
  if (!world.isFree(bodyBox(lifted, height))) return false;
  const nudge = Math.sign(remaining) * Math.max(Math.abs(remaining), 0.02);
  const swept = world.sweep(bodyBox(lifted, height), axis, nudge);
  if (Math.abs(swept.moved) < 1e-3) return false;
  lifted[axis] += swept.moved;
  pos.x = lifted.x;
  pos.y = lifted.y;
  pos.z = lifted.z;
  return true;
}

/**
 * Moves the body by velocity * dt, sliding along surfaces. Velocity components that hit
 * something are zeroed.
 */
export function moveAndCollide(
  world: CollisionWorld,
  pos: Vec3,
  vel: Vec3,
  height: number,
  dt: number,
  wasGrounded: boolean,
): MoveResult {
  const result: MoveResult = { grounded: false, hitX: null, hitZ: null, hitCeiling: false };

  for (const axis of ['x', 'z'] as const) {
    const delta = vel[axis] * dt;
    if (delta === 0) continue;
    const swept = world.sweep(bodyBox(pos, height), axis, delta);
    pos[axis] += swept.moved;
    if (!swept.hit) continue;
    // Kerbs are stepped over when grounded; in the air only a shallow edge clip is forgiven.
    const maxStep = wasGrounded ? TUNING.stepHeight : vel.y <= 0.5 ? TUNING.stepHeight * 0.8 : 0;
    if (tryStepUp(world, pos, height, axis, delta - swept.moved, swept.hit, maxStep)) continue;
    if (axis === 'x') result.hitX = swept.hit;
    else result.hitZ = swept.hit;
    vel[axis] = 0;
  }

  const dy = vel.y * dt;
  if (dy !== 0) {
    const swept = world.sweep(bodyBox(pos, height), 'y', dy);
    pos.y += swept.moved;
    if (swept.hit) {
      if (dy < 0) result.grounded = true;
      else result.hitCeiling = true;
      vel.y = 0;
    }
  }

  // Stay glued to the floor over kerbs and tiny drops while running.
  if (!result.grounded && wasGrounded && vel.y <= 0) {
    const snap = world.sweep(bodyBox(pos, height), 'y', -TUNING.stepHeight);
    if (snap.hit) {
      pos.y += snap.moved;
      vel.y = 0;
      result.grounded = true;
    }
  }

  return result;
}

export function hasHeadroom(world: CollisionWorld, pos: Vec3, height: number = TUNING.standHeight): boolean {
  return world.isFree(bodyBox(pos, height));
}
