import { Vector3 } from 'three';
import { CollisionWorld, Collider } from '../world/CollisionWorld';

/**
 * Tunable movement constants (SI-ish units: metres, seconds).
 * Centralised so the whole feel of the game can be adjusted in one place.
 * Values are chosen so the authored level's gaps are all physically clearable.
 */
export const PHYS = {
  // gravity & falling
  gravity: 26, // m/s^2, snappy (not floaty)
  maxFallSpeed: 55,
  killY: -32, // fall below this => respawn

  // ground movement
  walkSpeed: 6.4,
  sprintSpeed: 11.0,
  crouchSpeed: 3.2,
  groundAccel: 90,
  groundFriction: 10,

  // air movement
  airAccel: 32,
  airControl: 0.55, // fraction of air accel applied

  // jumping
  jumpSpeed: 8.7, // ~1.45 m rise at g=26
  jumpCut: 0.45, // velocity multiplier when jump released early (variable height)
  coyoteTime: 0.11, // grace after leaving ground
  jumpBuffer: 0.12, // grace before landing

  // dimensions
  radius: 0.34,
  standHeight: 1.82,
  slideHeight: 0.95,
  eyeStand: 1.6,
  eyeSlide: 0.72,
  stepHeight: 0.0, // no auto step-up; use jump/vault/mantle

  // sliding
  slideBoost: 2.4, // added to current speed on slide start
  slideSpeedCap: 14.5,
  slideFriction: 3.4,
  slideMinSpeed: 4.8, // drop below => stand up
  slideMaxTime: 1.4,
  slideSteer: 6, // gentle steering accel while sliding

  // wall running
  wallRunMinSpeed: 6.5,
  wallRunSpeed: 11.5, // along-wall speed we accelerate toward
  wallRunGravity: 7.5, // reduced gravity while on wall
  wallRunUpImpulse: 2.6, // small upward kick on attach
  wallRunMaxTime: 1.7,
  wallRunReach: 1.2, // how close a wall must be to attach (forgiving)
  wallRunStick: 3.0, // horizontal pull toward wall so the player hugs it
  wallJumpUp: 7.6,
  wallJumpOut: 7.2,
  wallRunCooldown: 0.28, // after detaching, can't re-attach same wall instantly

  // vault / mantle
  vaultReach: 1.35,
  vaultMaxHeight: 1.35, // obstacle top no higher than feet + this
  vaultMinHeight: 0.35,
  vaultDuration: 0.3,
  vaultExitSpeed: 8.5,
  mantleReach: 0.85,
  mantleMinHeight: 0.4, // ledge top above feet, min
  mantleMaxHeight: 1.7, // ...and max (reachable)
  mantleDuration: 0.4,
  mantleExitSpeed: 4.5,
} as const;

export interface MoveResult {
  grounded: boolean;
  ceiling: boolean;
  wallX: boolean;
  wallZ: boolean;
  wallNormal: Vector3;
  landedSpeed: number; // downward speed at the moment of landing (0 if no land)
}

const EPS = 1e-3;

// Scratch objects reused across calls (avoid per-frame allocation).
const _min = new Vector3();
const _max = new Vector3();
const _near: Collider[] = [];

function makeAABB(pos: Vector3, radius: number, height: number) {
  _min.set(pos.x - radius, pos.y, pos.z - radius);
  _max.set(pos.x + radius, pos.y + height, pos.z + radius);
}

function overlaps(min: Vector3, max: Vector3, c: Collider): boolean {
  const b = c.box;
  return (
    max.x > b.min.x && min.x < b.max.x && max.y > b.min.y && min.y < b.max.y && max.z > b.min.z && min.z < b.max.z
  );
}

/**
 * Collide-and-slide against the world. Moves `pos` (feet / bottom-centre) by the
 * displacement implied by `vel * dt`, resolving penetration per-axis and zeroing
 * the blocked velocity component so the player slides along surfaces.
 *
 * Sub-steps the motion so a fast player can never tunnel through a thin box.
 */
export function moveAndCollide(
  world: CollisionWorld,
  pos: Vector3,
  vel: Vector3,
  radius: number,
  height: number,
  dt: number,
): MoveResult {
  const result: MoveResult = {
    grounded: false,
    ceiling: false,
    wallX: false,
    wallZ: false,
    wallNormal: new Vector3(),
    landedSpeed: 0,
  };

  const disp = new Vector3(vel.x * dt, vel.y * dt, vel.z * dt);
  const minDim = Math.min(radius * 2, height);
  const dist = disp.length();
  const steps = Math.min(16, Math.max(1, Math.ceil(dist / (minDim * 0.5))));
  const inv = 1 / steps;
  const sx = disp.x * inv;
  const sy = disp.y * inv;
  const sz = disp.z * inv;

  // Broadphase pad covers the full path so we don't miss anything.
  makeAABB(pos, radius, height);
  _min.x -= Math.abs(disp.x) + radius;
  _min.y -= Math.abs(disp.y) + height;
  _min.z -= Math.abs(disp.z) + radius;
  _max.x += Math.abs(disp.x) + radius;
  _max.y += Math.abs(disp.y) + height;
  _max.z += Math.abs(disp.z) + radius;
  world.query(_min, _max, _near, 0.5);

  for (let s = 0; s < steps; s++) {
    // ---- X axis ----
    pos.x += sx;
    if (sx !== 0) {
      makeAABB(pos, radius, height);
      for (const c of _near) {
        if (!overlaps(_min, _max, c)) continue;
        if (sx > 0) pos.x = c.box.min.x - radius - EPS;
        else pos.x = c.box.max.x + radius + EPS;
        vel.x = 0;
        result.wallX = true;
        result.wallNormal.set(sx > 0 ? -1 : 1, 0, 0);
        makeAABB(pos, radius, height);
      }
    }

    // ---- Z axis ----
    pos.z += sz;
    if (sz !== 0) {
      makeAABB(pos, radius, height);
      for (const c of _near) {
        if (!overlaps(_min, _max, c)) continue;
        if (sz > 0) pos.z = c.box.min.z - radius - EPS;
        else pos.z = c.box.max.z + radius + EPS;
        vel.z = 0;
        result.wallZ = true;
        result.wallNormal.set(0, 0, sz > 0 ? -1 : 1);
        makeAABB(pos, radius, height);
      }
    }

    // ---- Y axis ----
    pos.y += sy;
    makeAABB(pos, radius, height);
    for (const c of _near) {
      if (!overlaps(_min, _max, c)) continue;
      if (sy <= 0) {
        // moving down (or resting): land on top of the box
        pos.y = c.box.max.y + EPS;
        if (vel.y < 0) {
          if (!result.grounded) result.landedSpeed = -vel.y;
          vel.y = 0;
        }
        result.grounded = true;
      } else {
        // moving up: bonk head on underside
        pos.y = c.box.min.y - height - EPS;
        if (vel.y > 0) vel.y = 0;
        result.ceiling = true;
      }
      makeAABB(pos, radius, height);
    }
  }

  return result;
}

/** True if there is solid geometry directly above the player's standing head. */
export function hasHeadroom(world: CollisionWorld, pos: Vector3, radius: number, fromHeight: number, toHeight: number): boolean {
  _min.set(pos.x - radius, pos.y + fromHeight, pos.z - radius);
  _max.set(pos.x + radius, pos.y + toHeight, pos.z + radius);
  world.query(_min, _max, _near);
  for (const c of _near) {
    if (overlaps(_min, _max, c)) return false;
  }
  return true;
}

/** Short ground probe used to stabilise "grounded" (helps coyote feel). */
export function groundProbe(world: CollisionWorld, pos: Vector3, radius: number, depth: number): boolean {
  _min.set(pos.x - radius, pos.y - depth, pos.z - radius);
  _max.set(pos.x + radius, pos.y + 0.02, pos.z + radius);
  world.query(_min, _max, _near);
  for (const c of _near) {
    if (overlaps(_min, _max, c)) return true;
  }
  return false;
}

/** Is a horizontal box (for standing clearance / mantle target) free of geometry? */
export function areaClear(world: CollisionWorld, center: Vector3, radius: number, height: number): boolean {
  _min.set(center.x - radius, center.y + EPS, center.z - radius);
  _max.set(center.x + radius, center.y + height - EPS, center.z + radius);
  world.query(_min, _max, _near);
  for (const c of _near) {
    if (overlaps(_min, _max, c)) return false;
  }
  return true;
}
