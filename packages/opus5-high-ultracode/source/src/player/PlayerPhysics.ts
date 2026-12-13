/**
 * ROOFTOP FLOW - low level player physics.
 *
 * This file is the numeric core of the movement system: acceleration, friction,
 * gravity, and pushing the player's AABB through the `CollisionWorld`. It holds
 * no state machines (those live in `ParkourSystem`) and imports no three.js, so
 * the exact same maths can be run head-less by `tests/physics-sim.mjs`.
 *
 * Conventions:
 *  - `position` is the FEET position (centre of the bottom face of the box).
 *  - "horizontal" always means the XZ plane; Y is up.
 *  - every function here is frame-rate independent for a FIXED dt.
 */

import { Vec3 } from '../core/Vec3.ts';
import type { Collider, CollisionWorld, MoveResult } from '../world/CollisionWorld.ts';
import type { PlayerState } from './PlayerState.ts';
import {
  GRAVITY_FALL,
  GRAVITY_RISE_HELD,
  GRAVITY_RISE_RELEASED,
  MAX_FALL_SPEED,
  PLAYER_RADIUS,
  WALK_SPEED,
} from '../core/Constants.ts';

/** Speeds below this are treated as a dead stop. */
export const SPEED_EPS = 1e-4;

/** Horizontal speed removed by a wall impact that is loud enough to "bonk". */
export const BONK_ABSORB_SPEED = 4.0;

/** Scratch delta reused by `integrate` (single player, so a module scratch is safe). */
const scratchDelta = new Vec3();

/* ------------------------------------------------------------------ basics */

/** Overwrites the horizontal part of `v` with `dir * speed` (dir must be unit). */
export function setHorizontal(v: Vec3, dirX: number, dirZ: number, speed: number): void {
  v.x = dirX * speed;
  v.z = dirZ * speed;
}

/**
 * Moves the horizontal part of `v` towards `(targetX, targetZ)` by at most
 * `maxDelta` m/s. Because this walks along the straight line between the two
 * velocities, turning never *adds* speed: the chord of a circle always stays
 * inside it, so steering at constant target magnitude is speed neutral.
 */
export function moveTowardsXZ(v: Vec3, targetX: number, targetZ: number, maxDelta: number): void {
  const dx = targetX - v.x;
  const dz = targetZ - v.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d <= maxDelta || d < 1e-9) {
    v.x = targetX;
    v.z = targetZ;
    return;
  }
  const s = maxDelta / d;
  v.x += dx * s;
  v.z += dz * s;
}

/**
 * Linear horizontal deceleration (m/s^2). `GROUND_FRICTION` and
 * `LANDING_FRICTION_BONUS` are additive decelerations, so a plain linear model
 * is the correct reading of those constants: sprint speed bleeds off in a bit
 * under a second, which keeps the player athletic without feeling icy.
 */
export function applyFriction(v: Vec3, decel: number, dt: number): void {
  const speed = v.horizontalLength();
  if (speed <= SPEED_EPS) {
    v.x = 0;
    v.z = 0;
    return;
  }
  const next = Math.max(0, speed - decel * dt);
  const s = next / speed;
  v.x *= s;
  v.z *= s;
}

/**
 * Ground acceleration towards `wishDir * targetSpeed`.
 *
 * When the player is already travelling faster than their target speed (out of
 * a slide, a vault or a wall jump) we aim at `wishDir * currentSpeed` instead of
 * dragging them back down: acceleration must never destroy momentum, friction
 * is the only thing allowed to bleed overspeed.
 */
export function accelerateGround(
  v: Vec3,
  wishX: number,
  wishZ: number,
  targetSpeed: number,
  accel: number,
  dt: number,
): void {
  const speed = v.horizontalLength();
  const aim = Math.max(targetSpeed, speed);
  moveTowardsXZ(v, wishX * aim, wishZ * aim, accel * dt);
}

/**
 * Air steering.
 *
 * Momentum is preserved, never farmed. Only the component of the velocity that
 * already points along the wish direction is topped up towards `targetSpeed`
 * (the classic projection model), so holding forward through a jump leaves the
 * arc completely untouched and a wall jump keeps its outward push. Strafing in
 * the air therefore *rotates* the existing momentum instead of adding to it:
 * if the step would end faster than it started, the speed is rescaled back down
 * to the take-off speed (or to `WALK_SPEED`, so a standing jump is still
 * steerable).
 */
export function accelerateAir(
  v: Vec3,
  wishX: number,
  wishZ: number,
  targetSpeed: number,
  accel: number,
  dt: number,
): void {
  const before = v.horizontalLength();
  const along = v.x * wishX + v.z * wishZ;
  const add = targetSpeed - along;
  if (add > 0) {
    const a = Math.min(accel * dt, add);
    v.x += wishX * a;
    v.z += wishZ * a;
  }
  const after = v.horizontalLength();
  const cap = Math.max(before, WALK_SPEED);
  if (after > cap + 1e-9 && after > SPEED_EPS) {
    const s = cap / after;
    v.x *= s;
    v.z *= s;
  }
}

/** Picks the gravity for the current vertical state (variable jump height). */
export function gravityFor(vy: number, jumpHeld: boolean): number {
  if (vy > 0) return jumpHeld ? GRAVITY_RISE_HELD : GRAVITY_RISE_RELEASED;
  return GRAVITY_FALL;
}

/** Applies gravity and clamps the terminal velocity. */
export function applyGravity(v: Vec3, gravity: number, dt: number): void {
  v.y -= gravity * dt;
  if (v.y < -MAX_FALL_SPEED) v.y = -MAX_FALL_SPEED;
}

/* -------------------------------------------------------------- integration */

/**
 * Advances the player by `velocity * dt`, resolving against the world.
 * `state.position` is mutated in place; the caller is responsible for killing
 * the velocity components that were absorbed (see `cancelWallVelocity`).
 */
export function integrate(
  world: CollisionWorld,
  state: PlayerState,
  dt: number,
  allowStepUp: boolean,
): MoveResult {
  scratchDelta.set(state.velocity.x * dt, state.velocity.y * dt, state.velocity.z * dt);
  return world.moveBox(
    state.position,
    PLAYER_RADIUS,
    state.height,
    scratchDelta,
    state.grounded,
    allowStepUp,
  );
}

/**
 * Removes the velocity that is pushing into the walls we touched this step so
 * the player slides along them instead of grinding to a halt.
 * Returns how much horizontal speed was absorbed (used for the bonk event).
 */
export function cancelWallVelocity(v: Vec3, result: MoveResult): number {
  let absorbed = 0;
  for (let i = 0; i < result.walls.length; i++) {
    const w = result.walls[i];
    // The contact normal points away from the wall, towards the player, so a
    // negative dot product means we are still driving into the surface.
    const into = v.x * w.nx + v.z * w.nz;
    if (into < 0) {
      v.x -= w.nx * into;
      v.z -= w.nz * into;
      absorbed -= into;
    }
  }
  return absorbed;
}

/* ---------------------------------------------------------------- geometry */

/**
 * Thickness of a collider along a horizontal unit direction, measured from a
 * ray that starts at `(ox, oz)`.
 *
 * This is the standard slab test restricted to XZ: the ray enters the box at
 * `tEnter` and leaves it at `tExit`, and because the direction is unit length
 * those parameters are already metres. Returns `Infinity` when the ray misses,
 * which naturally fails every "is this shallow enough to vault?" test.
 */
export function depthAlongDir(
  c: Collider,
  ox: number,
  oz: number,
  dx: number,
  dz: number,
): number {
  let tEnter = -Infinity;
  let tExit = Infinity;

  for (let axis = 0; axis < 2; axis++) {
    const o = axis === 0 ? ox : oz;
    const d = axis === 0 ? dx : dz;
    const lo = axis === 0 ? c.minX : c.minZ;
    const hi = axis === 0 ? c.maxX : c.maxZ;
    if (Math.abs(d) < 1e-9) {
      // Parallel to this slab: either we are inside it forever or we never hit.
      if (o < lo || o > hi) return Infinity;
      continue;
    }
    let t1 = (lo - o) / d;
    let t2 = (hi - o) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tEnter) tEnter = t1;
    if (t2 < tExit) tExit = t2;
  }

  if (!Number.isFinite(tExit) || tExit < tEnter) return Infinity;
  return Math.max(0, tExit - Math.max(tEnter, 0));
}

/* ----------------------------------------------------------------- landings */

/** Downward speed that counts as a "hard" landing (extra friction + loud thud). */
export const HARD_LANDING_SPEED = 9.0;
/** Below this impact speed the camera does not react at all. */
const LAND_IMPACT_FLOOR = 5.0;
/** Impact speed that produces a full strength (1.0) landing. */
const LAND_IMPACT_CEIL = 24.0;

/** Normalises a landing speed to the 0..1 range the camera/HUD expect. */
export function landImpactFromSpeed(fallSpeed: number): number {
  const t = (fallSpeed - LAND_IMPACT_FLOOR) / (LAND_IMPACT_CEIL - LAND_IMPACT_FLOOR);
  return t < 0 ? 0 : t > 1 ? 1 : t;
}
