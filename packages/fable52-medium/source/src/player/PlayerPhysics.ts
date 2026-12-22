import type { CollisionWorld } from '../world/CollisionWorld.ts';

/** All movement values in metres / seconds. The level is designed around these numbers. */
export const TUNING = {
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,

  walkSpeed: 6.0,
  sprintSpeed: 9.6,
  groundAccel: 34,
  groundFriction: 38,
  /** How quickly speed above the run cap bleeds off on the ground (momentum conservation). */
  overspeedDecay: 4.5,

  airAccel: 16,
  airMaxSpeed: 6.0,
  gravity: 26,
  fallGravityMul: 1.15,
  terminalSpeed: 55,
  jumpSpeed: 8.6,
  jumpCutMul: 0.45,
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,

  slideEnterSpeed: 4.5,
  slideBoost: 1.8,
  slideMaxSpeed: 12.5,
  slideFriction: 4.5,
  slideMinSpeed: 3.2,
  crouchSpeed: 3.0,

  wallMinSpeed: 5.0,
  wallSpeed: 9.4,
  wallMaxTime: 1.9,
  wallGravity: 5.0,
  wallRange: 0.75,
  wallJumpOut: 5.5,
  wallJumpUp: 8.0,
  wallCooldown: 0.3,

  vaultMaxHeight: 1.3,
  mantleMaxHeight: 2.1,
};

export interface Body {
  x: number;
  /** Feet height. */
  y: number;
  z: number;
  height: number;
}

export interface MoveResult {
  hitX: number;
  hitY: number;
  hitZ: number;
}

const EPS = 0.001;
/** Largest distance moved per collision sub-step; keeps fast movement from tunnelling. */
const MAX_SUBSTEP = 0.2;

/**
 * Moves the body by the given delta, resolving collisions one axis at a time.
 * Returns the sign of the direction blocked on each axis (0 = free).
 */
export function moveAndCollide(world: CollisionWorld, b: Body, dx: number, dy: number, dz: number): MoveResult {
  const res: MoveResult = { hitX: 0, hitY: 0, hitZ: 0 };
  const r = TUNING.radius;
  const boxes = world.boxes;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / MAX_SUBSTEP));
  const sx = dx / n;
  const sy = dy / n;
  const sz = dz / n;

  for (let step = 0; step < n; step++) {
    if (sx !== 0 && res.hitX === 0) {
      b.x += sx;
      for (let i = 0; i < boxes.length; i++) {
        const o = boxes[i];
        if (b.x - r < o.maxX && b.x + r > o.minX && b.y < o.maxY && b.y + b.height > o.minY && b.z - r < o.maxZ && b.z + r > o.minZ) {
          if (sx > 0) { b.x = o.minX - r - EPS; res.hitX = 1; } else { b.x = o.maxX + r + EPS; res.hitX = -1; }
        }
      }
    }
    if (sz !== 0 && res.hitZ === 0) {
      b.z += sz;
      for (let i = 0; i < boxes.length; i++) {
        const o = boxes[i];
        if (b.x - r < o.maxX && b.x + r > o.minX && b.y < o.maxY && b.y + b.height > o.minY && b.z - r < o.maxZ && b.z + r > o.minZ) {
          if (sz > 0) { b.z = o.minZ - r - EPS; res.hitZ = 1; } else { b.z = o.maxZ + r + EPS; res.hitZ = -1; }
        }
      }
    }
    if (sy !== 0 && res.hitY === 0) {
      b.y += sy;
      for (let i = 0; i < boxes.length; i++) {
        const o = boxes[i];
        if (b.x - r < o.maxX && b.x + r > o.minX && b.y < o.maxY && b.y + b.height > o.minY && b.z - r < o.maxZ && b.z + r > o.minZ) {
          if (sy > 0) { b.y = o.minY - b.height - EPS; res.hitY = 1; } else { b.y = o.maxY + EPS; res.hitY = -1; }
        }
      }
    }
  }
  return res;
}

/** Is there room for a body of the given height with its feet at (x, y, z)? */
export function bodyFits(world: CollisionWorld, x: number, y: number, z: number, height: number): boolean {
  const r = TUNING.radius;
  return world.isFree(x - r, x + r, y, y + height, z - r, z + r);
}
