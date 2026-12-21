/**
 * The player's body and its collision response: swept movement, step-up,
 * ground snapping and ramp support. Knows nothing about input or parkour.
 */

import { BODY } from '../game/config.ts';
import type { AABB, CollisionWorld, Ramp, Solid } from '../world/CollisionWorld.ts';

export interface PlayerBody {
  /** Feet position (centre of the footprint). */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  height: number;
  grounded: boolean;
}

export interface MoveResult {
  hitX: boolean;
  hitZ: boolean;
  hitCeiling: boolean;
  /** True on the step where the body went from airborne to grounded. */
  landed: boolean;
  landingSpeed: number;
  /** Height gained by walking up a small ledge (the camera smooths this). */
  stepUp: number;
  stepDown: number;
  ramp: Ramp | null;
}

export function createBody(x = 0, y = 0, z = 0): PlayerBody {
  return { x, y, z, vx: 0, vy: 0, vz: 0, height: BODY.standHeight, grounded: true };
}

export function boxAt(x: number, y: number, z: number, height: number): AABB {
  const r = BODY.radius;
  return { minX: x - r, maxX: x + r, minY: y, maxY: y + height, minZ: z - r, maxZ: z + r };
}

export function isFree(
  world: CollisionWorld,
  x: number,
  y: number,
  z: number,
  height: number,
  ignore: Solid | null = null,
): boolean {
  return world.overlap(boxAt(x, y, z, height), ignore) === null;
}

/** Try to walk `delta` along a horizontal axis, stepping up small ledges. */
function moveHorizontal(
  world: CollisionWorld,
  body: PlayerBody,
  axis: 0 | 2,
  delta: number,
  allowStep: boolean,
  result: MoveResult,
): boolean {
  if (delta === 0) return false;
  const { moved, hit } = world.sweep(boxAt(body.x, body.y, body.z, body.height), axis, delta);
  if (hit && allowStep) {
    const rise = hit.maxY - body.y;
    if (rise > 0 && rise <= BODY.stepHeight) {
      const nx = axis === 0 ? body.x + delta : body.x;
      const nz = axis === 2 ? body.z + delta : body.z;
      if (isFree(world, body.x, hit.maxY, body.z, body.height) && isFree(world, nx, hit.maxY, nz, body.height)) {
        body.x = nx;
        body.y = hit.maxY;
        body.z = nz;
        result.stepUp += rise;
        return false;
      }
    }
  }
  if (axis === 0) body.x += moved;
  else body.z += moved;
  return hit !== null;
}

/** Advance the body by its velocity for one fixed step. */
export function moveBody(world: CollisionWorld, body: PlayerBody, dt: number, snapToGround: boolean): MoveResult {
  const result: MoveResult = {
    hitX: false,
    hitZ: false,
    hitCeiling: false,
    landed: false,
    landingSpeed: 0,
    stepUp: 0,
    stepDown: 0,
    ramp: null,
  };
  const wasGrounded = body.grounded;
  const allowStep = wasGrounded || body.vy <= 1;

  result.hitX = moveHorizontal(world, body, 0, body.vx * dt, allowStep, result);
  if (result.hitX) body.vx = 0;
  result.hitZ = moveHorizontal(world, body, 2, body.vz * dt, allowStep, result);
  if (result.hitZ) body.vz = 0;

  const dy = body.vy * dt;
  const fallSpeed = -body.vy;
  const vertical = world.sweep(boxAt(body.x, body.y, body.z, body.height), 1, dy);
  body.y += vertical.moved;
  body.grounded = false;
  if (vertical.hit) {
    if (dy < 0) body.grounded = true;
    else result.hitCeiling = true;
    body.vy = 0;
  }
  if (result.stepUp > 0 && body.vy <= 0) body.grounded = true;

  const ramp = world.rampAt(body.x, body.z);
  if (ramp && body.vy <= 0.5) {
    const above = body.y - ramp.y;
    if (above <= (wasGrounded ? 0.35 : 0.02) && above >= -0.6 && isFree(world, body.x, ramp.y, body.z, body.height)) {
      body.y = ramp.y;
      body.grounded = true;
      body.vy = 0;
      result.ramp = ramp.ramp;
    }
  }

  // Stay glued to the floor when walking down a small step or ramp.
  if (!body.grounded && wasGrounded && snapToGround && body.vy <= 0) {
    const down = world.sweep(boxAt(body.x, body.y, body.z, body.height), 1, -0.3);
    if (down.hit) {
      body.y += down.moved;
      body.grounded = true;
      body.vy = 0;
      result.stepDown = -down.moved;
    }
  }

  if (body.grounded && !wasGrounded) {
    result.landed = true;
    result.landingSpeed = Math.max(0, fallSpeed);
  }
  depenetrate(world, body);
  return result;
}

/**
 * Safety net: if the body ever ends up inside a solid (for instance after a
 * scripted move), push it out along the shallowest axis.
 */
export function depenetrate(world: CollisionWorld, body: PlayerBody): void {
  for (let i = 0; i < 3; i++) {
    const box = boxAt(body.x, body.y, body.z, body.height);
    const s = world.overlap(box);
    if (!s) return;
    const push = [
      { d: s.maxY - box.minY, x: 0, y: s.maxY - box.minY, z: 0 },
      { d: box.maxX - s.minX, x: -(box.maxX - s.minX), y: 0, z: 0 },
      { d: s.maxX - box.minX, x: s.maxX - box.minX, y: 0, z: 0 },
      { d: box.maxZ - s.minZ, x: 0, y: 0, z: -(box.maxZ - s.minZ) },
      { d: s.maxZ - box.minZ, x: 0, y: 0, z: s.maxZ - box.minZ },
    ].sort((p, q) => p.d - q.d)[0]!;
    body.x += push.x;
    body.y += push.y;
    body.z += push.z;
  }
}
