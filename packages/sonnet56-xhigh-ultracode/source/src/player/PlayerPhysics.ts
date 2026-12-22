import { approach, clamp } from '../core/math.ts';
import type { Collider, CollisionWorld } from '../world/CollisionWorld.ts';
import { CROUCH_HEIGHT, RADIUS, STAND_HEIGHT, STEP_HEIGHT } from './constants.ts';
import type { PlayerState } from './types.ts';

/** Largest movement resolved in one go; keeps fast falls and sprints from tunnelling. */
const MAX_SUBSTEP = 0.2;
const SKIN = 0.001;
/** Airborne near-misses this close to a lip are nudged up onto it. */
const LIP_FORGIVENESS = 0.3;

export interface MoveResult {
  hitWall: boolean;
  hitCeiling: boolean;
  landed: boolean;
  /** Downward speed at the moment of landing. */
  landingSpeed: number;
}

const hits: Collider[] = [];

/**
 * Sweep the player box through the world one axis at a time and update `onGround`.
 * Horizontal contact with a low lip steps up onto it.
 */
export function moveAndCollide(p: PlayerState, world: CollisionWorld, dt: number): MoveResult {
  const result: MoveResult = { hitWall: false, hitCeiling: false, landed: false, landingSpeed: 0 };
  const wasOnGround = p.onGround;
  const fallSpeed = Math.max(0, -p.vel.y);

  const longest = Math.max(Math.abs(p.vel.x), Math.abs(p.vel.y), Math.abs(p.vel.z)) * dt;
  const steps = Math.max(1, Math.ceil(longest / MAX_SUBSTEP));
  const h = dt / steps;

  for (let i = 0; i < steps; i++) {
    if (p.vel.y !== 0) moveVertical(p, world, p.vel.y * h, result, fallSpeed);
    if (p.vel.x !== 0) moveHorizontal(p, world, 'x', p.vel.x * h, result, wasOnGround);
    if (p.vel.z !== 0) moveHorizontal(p, world, 'z', p.vel.z * h, result, wasOnGround);
  }

  let grounded = false;
  p.groundSpring = 0;
  if (p.vel.y <= 0.01) {
    let below = groundContacts(p, world, 0.06);
    // Stay glued to the floor over small downward steps instead of hopping off them.
    if (!below.length && wasOnGround) {
      const y = world.groundBelow(p.pos.x, p.pos.z, p.pos.y, RADIUS, STEP_HEIGHT);
      if (y !== null) {
        p.pos.y = y;
        below = groundContacts(p, world, 0.06);
      }
    }
    for (const c of below) {
      grounded = true;
      if (c.spring > p.groundSpring) p.groundSpring = c.spring;
    }
  }
  if (grounded && !wasOnGround && !result.landed) {
    result.landed = true;
    result.landingSpeed = fallSpeed;
  }
  if (grounded && p.vel.y < 0) p.vel.y = 0;
  p.onGround = grounded;
  return result;
}

function groundContacts(p: PlayerState, world: CollisionWorld, depth: number): Collider[] {
  world.query(
    p.pos.x - RADIUS,
    p.pos.y - depth,
    p.pos.z - RADIUS,
    p.pos.x + RADIUS,
    p.pos.y + SKIN,
    p.pos.z + RADIUS,
    hits,
  );
  return hits.filter((c) => c.y1 <= p.pos.y + 0.01);
}

function overlapping(p: PlayerState, world: CollisionWorld): Collider[] {
  return world.query(
    p.pos.x - RADIUS,
    p.pos.y,
    p.pos.z - RADIUS,
    p.pos.x + RADIUS,
    p.pos.y + p.height,
    p.pos.z + RADIUS,
    hits,
  );
}

function moveVertical(
  p: PlayerState,
  world: CollisionWorld,
  dy: number,
  result: MoveResult,
  fallSpeed: number,
): void {
  const before = p.pos.y;
  p.pos.y += dy;
  const found = overlapping(p, world);
  if (!found.length) return;

  if (dy < 0) {
    let top = -Infinity;
    for (const c of found) top = Math.max(top, c.y1);
    p.pos.y = Math.min(before, top);
    result.landed = true;
    result.landingSpeed = fallSpeed;
  } else {
    let bottom = Infinity;
    for (const c of found) bottom = Math.min(bottom, c.y0);
    p.pos.y = Math.max(before, bottom - p.height - SKIN);
    result.hitCeiling = true;
  }
  p.vel.y = 0;
}

function moveHorizontal(
  p: PlayerState,
  world: CollisionWorld,
  axis: 'x' | 'z',
  delta: number,
  result: MoveResult,
  wasOnGround: boolean,
): void {
  const before = p.pos[axis];
  p.pos[axis] += delta;
  const found = overlapping(p, world);
  if (!found.length) return;

  // Step up onto low lips instead of stopping.
  let top = -Infinity;
  for (const c of found) top = Math.max(top, c.y1);
  const rise = top - p.pos.y;
  const reach = wasOnGround ? STEP_HEIGHT : p.vel.y <= 2 ? LIP_FORGIVENESS : 0;
  if (rise > 0 && rise <= reach && !world.bodyBlocked(p.pos.x, top + SKIN, p.pos.z, RADIUS, p.height)) {
    p.pos.y = top + SKIN;
    if (p.vel.y < 0) p.vel.y = 0;
    return;
  }

  if (delta > 0) {
    let face = Infinity;
    for (const c of found) face = Math.min(face, axis === 'x' ? c.x0 : c.z0);
    p.pos[axis] = Math.max(before, face - RADIUS - SKIN);
  } else {
    let face = -Infinity;
    for (const c of found) face = Math.max(face, axis === 'x' ? c.x1 : c.z1);
    p.pos[axis] = Math.min(before, face + RADIUS + SKIN);
  }
  p.vel[axis] = 0;
  result.hitWall = true;
}

export function canStand(p: PlayerState, world: CollisionWorld): boolean {
  return !world.bodyBlocked(p.pos.x, p.pos.y + SKIN, p.pos.z, RADIUS, STAND_HEIGHT);
}

/** Switch collision height, refusing to stand up into a ceiling. Returns true when applied. */
export function setStance(p: PlayerState, world: CollisionWorld, standing: boolean): boolean {
  if (!standing) {
    p.height = CROUCH_HEIGHT;
    return true;
  }
  if (p.height === STAND_HEIGHT) return true;
  if (!canStand(p, world)) return false;
  p.height = STAND_HEIGHT;
  return true;
}

export const horizontalSpeed = (p: PlayerState): number => Math.hypot(p.vel.x, p.vel.z);

/** Linearly move the horizontal velocity toward (tx, tz) by at most `maxDelta`. */
export function steerToward(p: PlayerState, tx: number, tz: number, maxDelta: number): void {
  const dx = tx - p.vel.x;
  const dz = tz - p.vel.z;
  const len = Math.hypot(dx, dz);
  if (len <= maxDelta) {
    p.vel.x = tx;
    p.vel.z = tz;
  } else {
    p.vel.x += (dx / len) * maxDelta;
    p.vel.z += (dz / len) * maxDelta;
  }
}

/** Rotate the horizontal velocity toward a unit direction without changing its length. */
export function turnToward(p: PlayerState, dx: number, dz: number, maxAngle: number): void {
  const speed = horizontalSpeed(p);
  if (speed < 1e-4) return;
  const current = Math.atan2(p.vel.x, p.vel.z);
  const target = Math.atan2(dx, dz);
  let diff = target - current;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const angle = current + clamp(diff, -maxAngle, maxAngle);
  p.vel.x = Math.sin(angle) * speed;
  p.vel.z = Math.cos(angle) * speed;
}

/** Scale horizontal speed down toward `target`. */
export function bleedSpeed(p: PlayerState, target: number, amount: number): void {
  const speed = horizontalSpeed(p);
  if (speed < 1e-4) return;
  const next = approach(speed, target, amount);
  p.vel.x *= next / speed;
  p.vel.z *= next / speed;
}
