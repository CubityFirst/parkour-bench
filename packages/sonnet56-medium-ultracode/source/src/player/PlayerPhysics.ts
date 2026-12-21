/**
 * The player's physical body: axis-separated box movement against the world.
 * Each fixed step moves at most a fraction of the body width per sub-step, so
 * geometry cannot be tunnelled through at any speed the game can produce.
 */
import type { CollisionWorld } from '../world/CollisionWorld';
import { TUNE } from './tuning';

export interface Body {
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  height: number;
}

export interface MoveResult {
  grounded: boolean;
  hitCeiling: boolean;
  hitWall: boolean;
  /** Downward speed at the moment of touching ground this step. */
  impact: number;
}

const HALF = TUNE.halfWidth;
const MAX_SUBSTEP = 0.2;

export function moveBody(world: CollisionWorld, body: Body, dt: number, wasGrounded: boolean): MoveResult {
  const result: MoveResult = { grounded: false, hitCeiling: false, hitWall: false, impact: 0 };
  const { pos, vel } = body;
  const longest = Math.max(Math.abs(vel.x), Math.abs(vel.y), Math.abs(vel.z)) * dt;
  const steps = Math.max(1, Math.ceil(longest / MAX_SUBSTEP));
  const h = dt / steps;

  for (let i = 0; i < steps; i++) {
    moveHorizontal(world, body, 'x', vel.x * h, wasGrounded || result.grounded, result);
    moveHorizontal(world, body, 'z', vel.z * h, wasGrounded || result.grounded, result);

    if (vel.y !== 0) {
      let ny = pos.y + vel.y * h;
      const hits = world.query(pos.x - HALF, ny, pos.z - HALF, pos.x + HALF, ny + body.height, pos.z + HALF);
      if (hits.length) {
        if (vel.y < 0) {
          let top = -Infinity;
          for (const s of hits) top = Math.max(top, s.maxY);
          ny = top;
          result.grounded = true;
          result.impact = Math.max(result.impact, -vel.y);
        } else {
          let bottom = Infinity;
          for (const s of hits) bottom = Math.min(bottom, s.minY);
          ny = bottom - body.height;
          result.hitCeiling = true;
        }
        vel.y = 0;
      }
      pos.y = ny;
    }
  }

  // Stick to the floor over small drops so running down a step does not launch.
  if (!result.grounded && wasGrounded && vel.y <= 0) {
    const floor = world.groundBelow(pos.x, pos.y, pos.z, HALF, TUNE.stepHeight);
    if (floor !== null && world.isFree(pos.x, floor, pos.z, HALF, body.height)) {
      pos.y = floor;
      vel.y = 0;
      result.grounded = true;
    }
  }
  if (!result.grounded && vel.y <= 0) {
    const floor = world.groundBelow(pos.x, pos.y, pos.z, HALF, 0.02);
    if (floor !== null) {
      pos.y = floor;
      vel.y = 0;
      result.grounded = true;
    }
  }
  return result;
}

function moveHorizontal(
  world: CollisionWorld,
  body: Body,
  axis: 'x' | 'z',
  delta: number,
  grounded: boolean,
  result: MoveResult,
): void {
  if (delta === 0) return;
  const { pos, vel } = body;
  const nx = axis === 'x' ? pos.x + delta : pos.x;
  const nz = axis === 'z' ? pos.z + delta : pos.z;
  const hits = world.query(nx - HALF, pos.y, nz - HALF, nx + HALF, pos.y + body.height, nz + HALF);
  if (!hits.length) {
    pos[axis] += delta;
    return;
  }

  let top = -Infinity;
  let face = delta > 0 ? Infinity : -Infinity;
  for (const s of hits) {
    top = Math.max(top, s.maxY);
    const near = delta > 0 ? (axis === 'x' ? s.minX : s.minZ) : (axis === 'x' ? s.maxX : s.maxZ);
    face = delta > 0 ? Math.min(face, near) : Math.max(face, near);
  }

  // Step up small lips (also in the air when falling, so a jump that only just
  // clips a roof edge keeps its momentum).
  const rise = top - pos.y;
  if ((grounded || vel.y <= 0) && rise > 0 && rise <= TUNE.stepHeight && world.isFree(nx, top, nz, HALF, body.height)) {
    pos.x = nx;
    pos.z = nz;
    pos.y = top;
    if (vel.y < 0) {
      vel.y = 0;
      result.grounded = true;
    }
    return;
  }

  const target = delta > 0 ? face - HALF : face + HALF;
  // Never move backwards or further than requested.
  if (delta > 0) pos[axis] = Math.max(pos[axis], Math.min(target, pos[axis] + delta));
  else pos[axis] = Math.min(pos[axis], Math.max(target, pos[axis] + delta));
  vel[axis] = 0;
  result.hitWall = true;
}
