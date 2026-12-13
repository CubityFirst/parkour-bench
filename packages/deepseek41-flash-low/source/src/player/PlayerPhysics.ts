import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';

/**
 * Tuning values for the movement model. Everything is in metres / seconds.
 * The numbers are chosen so a sprint jump clears ~8.5m of flat gap and a
 * wall run roughly doubles that, which is exactly what the level is built for.
 */
export const PHYS = {
  gravity: 24,
  walkSpeed: 6.4,
  sprintSpeed: 11.0,

  groundAccel: 85,
  groundFriction: 11,
  airAccel: 26,
  airFriction: 0.15,

  jumpVelocity: 9.1,
  jumpCutFactor: 0.48,
  coyoteTime: 0.13,
  jumpBufferTime: 0.15,
  landingFriction: 9,

  slideSpeedBoost: 1.1,
  slideFrictionHigh: 4.2,
  slideFrictionLow: 1.1,
  slideMinSpeed: 3.2,
  slideHeight: 0.95,
  standHeight: 1.8,

  wallRunSpeed: 11.2,
  wallRunGravity: 2.6,
  wallRunUpKick: 1.6,
  wallRunMaxTime: 1.55,
  wallRunCooldown: 0.45,
  wallJumpOut: 5.6,
  wallJumpUp: 8.4,

  stepHeight: 0.35,
  radius: 0.34,
  maxSubstep: 0.14,
};

export interface MoveResult {
  grounded: boolean;
  hitX: boolean;
  hitZ: boolean;
  ceiling: boolean;
  steppedUp: number;
  /** Downward velocity at the moment of impact (before it was zeroed). */
  impactVy: number;
}

const EMPTY: MoveResult = {
  grounded: false,
  hitX: false,
  hitZ: false,
  ceiling: false,
  steppedUp: 0,
  impactVy: 0,
};

/**
 * Swept axis-aligned movement. The body is a vertical box; each axis is resolved
 * separately inside small substeps. This is not a full capsule sweep, but it is
 * robust for the boxy architecture used here and cannot tunnel at sprint speed.
 */
export function integrate(
  world: CollisionWorld,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  radius: number,
  height: number,
  dt: number,
): MoveResult {
  const res: MoveResult = { ...EMPTY };
  const dx = vel.x * dt;
  const dy = vel.y * dt;
  const dz = vel.z * dt;
  const longest = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  const steps = Math.min(32, Math.max(1, Math.ceil(longest / PHYS.maxSubstep)));
  const sx = dx / steps;
  const sy = dy / steps;
  const sz = dz / steps;

  for (let i = 0; i < steps; i++) {
    if (sx !== 0) resolveAxis(world, pos, vel, radius, height, 'x', sx, res);
    if (sz !== 0) resolveAxis(world, pos, vel, radius, height, 'z', sz, res);
    if (sy !== 0) resolveAxis(world, pos, vel, radius, height, 'y', sy, res);
  }

  // Ground snap: keeps the player glued to roofs when running downhill / off
  // a small lip instead of entering a one-frame airborne state.
  if (vel.y <= 0.4) {
    const ground = world.groundHeight(
      pos.x - radius + 0.03,
      pos.z - radius + 0.03,
      pos.x + radius - 0.03,
      pos.z + radius - 0.03,
      pos.y + 0.05,
    );
    if (ground !== null && pos.y - ground <= 0.09) {
      pos.y = ground;
      if (vel.y < 0) vel.y = 0;
      res.grounded = true;
    }
  }

  return res;
}

function resolveAxis(
  world: CollisionWorld,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  radius: number,
  height: number,
  axis: 'x' | 'y' | 'z',
  delta: number,
  res: MoveResult,
): void {
  if (axis === 'x') pos.x += delta;
  else if (axis === 'z') pos.z += delta;
  else pos.y += delta;

  const px = pos.x;
  const py = pos.y;
  const pz = pos.z;

  const hits = world.query(
    px - radius,
    py,
    pz - radius,
    px + radius,
    py + height,
    pz + radius,
  );

  for (let i = 0; i < hits.length; i++) {
    const b = hits[i];

    if (axis === 'y') {
      if (delta < 0) {
        // landed on top of this box
        res.impactVy = Math.min(res.impactVy, vel.y);
        pos.y = b.maxY;
        if (vel.y < 0) vel.y = 0;
        res.grounded = true;
      } else {
        pos.y = b.minY - height;
        if (vel.y > 0) vel.y = 0;
        res.ceiling = true;
      }
      continue;
    }

    // Horizontal collision: try to step up small lips (kerbs, trim) first.
    const stepUp = b.maxY - pos.y;
    if (stepUp > 0.02 && stepUp <= PHYS.stepHeight) {
      const targetY = b.maxY;
      const blocked = world.overlaps(
        pos.x - radius + 0.02,
        targetY + 0.02,
        pos.z - radius + 0.02,
        pos.x + radius - 0.02,
        targetY + height - 0.02,
        pos.z + radius - 0.02,
      );
      if (!blocked) {
        pos.y = targetY;
        res.steppedUp = Math.max(res.steppedUp, stepUp);
        continue;
      }
    }

    if (axis === 'x') {
      if (delta > 0) pos.x = Math.min(pos.x, b.minX - radius - 0.001);
      else pos.x = Math.max(pos.x, b.maxX + radius + 0.001);
      if (Math.sign(vel.x) === Math.sign(delta)) vel.x = 0;
      res.hitX = true;
    } else {
      if (delta > 0) pos.z = Math.min(pos.z, b.minZ - radius - 0.001);
      else pos.z = Math.max(pos.z, b.maxZ + radius + 0.001);
      if (Math.sign(vel.z) === Math.sign(delta)) vel.z = 0;
      res.hitZ = true;
    }
  }
}

/** Classic source-style acceleration that preserves speeds above the target. */
export function accelerate(
  vel: THREE.Vector3,
  wishDirX: number,
  wishDirZ: number,
  wishSpeed: number,
  accel: number,
  dt: number,
): void {
  const current = vel.x * wishDirX + vel.z * wishDirZ;
  const add = wishSpeed - current;
  if (add <= 0) return;
  const accelAmount = Math.min(accel * dt, add);
  vel.x += wishDirX * accelAmount;
  vel.z += wishDirZ * accelAmount;
}

export function horizontalSpeed(vel: THREE.Vector3): number {
  return Math.hypot(vel.x, vel.z);
}

/** Friction that never overshoots to reverse the velocity. */
export function applyFriction(vel: THREE.Vector3, amount: number, dt: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 0.001) {
    vel.x = 0;
    vel.z = 0;
    return;
  }
  const drop = Math.max(speed, 1.0) * amount * dt;
  const newSpeed = Math.max(0, speed - drop);
  const scale = newSpeed / speed;
  vel.x *= scale;
  vel.z *= scale;
}
