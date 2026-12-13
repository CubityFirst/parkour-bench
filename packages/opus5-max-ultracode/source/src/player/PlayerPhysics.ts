/**
 * ROOFTOP FLOW - raw player kinematics.
 *
 * Owns the player's position/velocity plus the base locomotion primitives:
 * Quake-style acceleration, friction, gravity and collision integration.
 * It knows nothing about parkour rules, input, rendering or the DOM, and it
 * allocates nothing per step.
 *
 * Unit convention for the friction coefficients in Constants.ts: they are
 * decelerations in m/s^2 at sprint speed (GROUND_FRICTION 42 stops a sprint in
 * a quarter second, SLIDE_FRICTION 7 bleeds a 14 m/s slide down to
 * SLIDE_END_SPEED in ~1.4 s, which is exactly SLIDE_MAX_TIME). Below sprint
 * speed the drop scales with speed, with a floor - see `applyFriction`.
 */

import type { CollisionResult } from '../core/Types.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import { clamp, len2 } from '../core/MathUtils.ts';
import {
  AIR_MAX_WISH_SPEED,
  COYOTE_TIME,
  GRAVITY,
  MAX_FALL_SPEED,
  PLAYER_HEIGHT_STAND,
  SPRINT_SPEED,
} from '../core/Constants.ts';

export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  groundId: number;
  colliderHeight: number;
  airTime: number;
  coyote: number;
  lastLandImpact: number;
  distanceTravelled: number;
}

/**
 * Below this fraction of SPRINT_SPEED the friction drop stops shrinking with
 * speed. This is the classic "stop speed" floor: without it the tail of a
 * speed-proportional drop makes the player creep for ever instead of planting
 * their feet.
 */
const FRICTION_SPEED_FLOOR = 0.3;
/** Anything slower than this after a friction step is snapped to rest. */
const FRICTION_STOP_SPEED = 0.35;

/** Reused collision output - rule 7: nothing is allocated inside a step. */
const moveResult: CollisionResult = {
  x: 0,
  y: 0,
  z: 0,
  grounded: false,
  ceiling: false,
  wall: false,
  groundId: -1,
};

export function createPhysicsState(): PlayerPhysicsState {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: false,
    groundId: -1,
    colliderHeight: PLAYER_HEIGHT_STAND,
    airTime: 0,
    coyote: 0,
    lastLandImpact: 0,
    distanceTravelled: 0,
  };
}

/** Quake-style ground acceleration towards a unit wish direction. */
export function accelerateGround(
  s: PlayerPhysicsState,
  wx: number,
  wz: number,
  maxSpeed: number,
  accel: number,
  dt: number,
): void {
  if (maxSpeed <= 0) return;
  // Project the current velocity onto the wish direction. Only the shortfall
  // along *that axis* may be added, which is what makes the response instant
  // at low speed, smooth as it approaches the cap, and lets a hard turn
  // redirect momentum without first having to decelerate.
  const projection = s.vx * wx + s.vz * wz;
  const addSpeed = maxSpeed - projection;
  if (addSpeed <= 0) return;
  let accelSpeed = accel * dt * maxSpeed;
  if (accelSpeed > addSpeed) accelSpeed = addSpeed;
  s.vx += accelSpeed * wx;
  s.vz += accelSpeed * wz;
}

/** Quake-style air acceleration with a projected wish-speed cap. */
export function accelerateAir(
  s: PlayerPhysicsState,
  wx: number,
  wz: number,
  wishSpeed: number,
  accel: number,
  dt: number,
): void {
  // Identical to the ground case, except the wish speed is clamped before the
  // projection: you may steer freely in the air but you can never gain more
  // than AIR_MAX_WISH_SPEED along the direction you ask for, so air control
  // cannot inflate a jump past what the level was designed around.
  const cap = wishSpeed > AIR_MAX_WISH_SPEED ? AIR_MAX_WISH_SPEED : wishSpeed;
  if (cap <= 0) return;
  const projection = s.vx * wx + s.vz * wz;
  const addSpeed = cap - projection;
  if (addSpeed <= 0) return;
  let accelSpeed = accel * dt * cap;
  if (accelSpeed > addSpeed) accelSpeed = addSpeed;
  s.vx += accelSpeed * wx;
  s.vz += accelSpeed * wz;
}

/**
 * Speed-proportional horizontal drop with a stop-speed floor.
 *
 * `friction` is the deceleration applied at (or above) SPRINT_SPEED; slower
 * movement is bled proportionally but never below FRICTION_SPEED_FLOOR of it,
 * and the last sliver of speed is snapped away so the player stops crisply
 * instead of drifting.
 */
export function applyFriction(s: PlayerPhysicsState, friction: number, dt: number): void {
  const speed = len2(s.vx, s.vz);
  if (speed <= FRICTION_STOP_SPEED) {
    s.vx = 0;
    s.vz = 0;
    return;
  }
  const drop = friction * clamp(speed / SPRINT_SPEED, FRICTION_SPEED_FLOOR, 1) * dt;
  let next = speed - drop;
  if (next < FRICTION_STOP_SPEED) next = 0;
  const scale = next / speed;
  s.vx *= scale;
  s.vz *= scale;
}

export function applyGravity(s: PlayerPhysicsState, scale: number, dt: number): void {
  s.vy -= GRAVITY * scale * dt;
  if (s.vy < -MAX_FALL_SPEED) s.vy = -MAX_FALL_SPEED;
}

/**
 * Integrate position with collision. Updates grounded/airTime/coyote/
 * lastLandImpact/distanceTravelled. `stepHeight` is 0 while airborne.
 */
export function integrate(
  s: PlayerPhysicsState,
  world: CollisionWorld,
  radius: number,
  stepHeight: number,
  dt: number,
): void {
  const x0 = s.x;
  const z0 = s.z;
  const wasGrounded = s.grounded;
  const vyBefore = s.vy;

  const dx = s.vx * dt;
  const dy = s.vy * dt;
  const dz = s.vz * dt;

  // Step-up is only ever allowed from a grounded start, never in mid-air.
  const step = wasGrounded ? stepHeight : 0;
  const r = world.move(
    x0,
    s.y,
    z0,
    dx,
    dy,
    dz,
    radius,
    s.colliderHeight,
    step,
    wasGrounded,
    moveResult,
  );

  s.x = r.x;
  s.y = r.y;
  s.z = r.z;
  s.groundId = r.groundId;

  if (r.wall) {
    // The world resolves walls by depenetration, which leaves the velocity
    // still pointing into them. Re-derive the horizontal velocity from the
    // direction the move actually achieved, so running at a wall bleeds the
    // into-wall component and keeps only the slide along it. Projecting (as
    // opposed to dividing the displacement by dt) can never add energy.
    const ax = s.x - x0;
    const az = s.z - z0;
    const achieved = len2(ax, az);
    const requested = len2(dx, dz);
    if (achieved < requested - 1e-6) {
      if (achieved > 1e-6) {
        const inv = 1 / achieved;
        const nx = ax * inv;
        const nz = az * inv;
        const along = s.vx * nx + s.vz * nz;
        if (along > 0) {
          s.vx = nx * along;
          s.vz = nz * along;
        } else {
          s.vx = 0;
          s.vz = 0;
        }
      } else {
        s.vx = 0;
        s.vz = 0;
      }
    }
  }

  if (r.ceiling && s.vy > 0) s.vy = 0;

  if (r.grounded) {
    if (s.vy < 0) s.vy = 0;
    // Impact speed is the downward speed we arrived with, before the stop.
    if (!wasGrounded) s.lastLandImpact = vyBefore < 0 ? -vyBefore : 0;
    s.airTime = 0;
    // Coyote is topped up while standing and spent by whoever jumps, so it
    // only ever counts down after leaving the ground *without* jumping.
    s.coyote = COYOTE_TIME;
    // Footstep / head-bob phase only advances on the ground.
    s.distanceTravelled += len2(s.x - x0, s.z - z0);
  } else {
    s.airTime += dt;
    if (s.coyote > 0) {
      s.coyote -= dt;
      if (s.coyote < 0) s.coyote = 0;
    }
  }

  s.grounded = r.grounded;
}
