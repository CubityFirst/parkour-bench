/* ============================================================================
   movement.ts — pure horizontal-velocity math shared by all movement modes.

   Uses the classic Quake-style accelerate/friction model, which gives crisp,
   momentum-preserving locomotion:
     - accelerate() only ever ADDS speed along the wish direction, up to the
       target speed, so existing momentum in other directions is preserved.
     - friction() bleeds speed when grounded / sliding.
   ========================================================================== */

import { Vector3 } from 'three';

const _fwd = new Vector3();
const _right = new Vector3();

/** Horizontal forward unit vector for a yaw (0 = looking toward -Z). */
export function forwardVec(yaw: number, out = _fwd): Vector3 {
  return out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
}

/** Horizontal right unit vector for a yaw. */
export function rightVec(yaw: number, out = _right): Vector3 {
  return out.set(Math.cos(yaw), 0, -Math.sin(yaw));
}

/** Desired horizontal movement direction from input, in world space. */
export function wishDir(
  forward: boolean, back: boolean, left: boolean, right: boolean,
  fwd: Vector3, rgt: Vector3, out: Vector3,
): Vector3 {
  const f = (forward ? 1 : 0) - (back ? 1 : 0);
  const s = (right ? 1 : 0) - (left ? 1 : 0);
  out.set(fwd.x * f + rgt.x * s, 0, fwd.z * f + rgt.z * s);
  const len = Math.hypot(out.x, out.z);
  if (len > 1e-6) { out.x /= len; out.z /= len; }
  else out.set(0, 0, 0);
  return out;
}

/** Quake acceleration — add speed toward `wishdir` up to `wishspeed`. */
export function accelerate(vel: Vector3, wishdir: Vector3, wishspeed: number, accel: number, dt: number): void {
  if (wishdir.x === 0 && wishdir.z === 0) return;
  const current = vel.x * wishdir.x + vel.z * wishdir.z;
  const add = wishspeed - current;
  if (add <= 0) return;
  let accelSpeed = accel * dt * wishspeed;
  if (accelSpeed > add) accelSpeed = add;
  vel.x += wishdir.x * accelSpeed;
  vel.z += wishdir.z * accelSpeed;
}

/** Quake friction — bleed horizontal speed toward zero. */
export function friction(vel: Vector3, frictionCoef: number, stopSpeed: number, dt: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 1e-4) { vel.x = 0; vel.z = 0; return; }
  const control = speed < stopSpeed ? stopSpeed : speed;
  let newSpeed = speed - control * frictionCoef * dt;
  if (newSpeed < 0) newSpeed = 0;
  const scale = newSpeed / speed;
  vel.x *= scale;
  vel.z *= scale;
}

/** Hard clamp on horizontal speed so the level stays predictable. */
export function clampHorizontal(vel: Vector3, max: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed > max) {
    const scale = max / speed;
    vel.x *= scale;
    vel.z *= scale;
  }
}

export function horizontalSpeed(vel: Vector3): number {
  return Math.hypot(vel.x, vel.z);
}
