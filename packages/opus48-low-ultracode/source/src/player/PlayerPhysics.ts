import * as THREE from 'three';

/** Tuned movement constants. All units are metres / seconds. */
export const PHYS = {
  gravity: 26,
  radius: 0.34,

  standHeight: 1.85,
  slideHeight: 1.0,
  standEye: 1.62,
  slideEye: 0.78,

  walkSpeed: 6.2,
  sprintSpeed: 10.6,
  groundAccel: 70,
  airAccel: 16,
  friction: 11,
  airDrag: 0.2,

  jumpSpeed: 9.2,
  jumpCut: 0.45, // velocity multiplier when jump released early (variable height)
  coyoteTime: 0.12,
  jumpBuffer: 0.12,

  slideBoost: 3.0, // added speed on slide entry
  slideFriction: 2.4,
  slideMinSpeed: 4.0, // below this, slide ends
  slideMaxTime: 1.3,

  wallRunGravity: 6.5,
  wallRunSpeed: 10.8,
  wallRunMaxTime: 1.35,
  wallRunStick: 2.6, // inward force keeping player on the wall
  wallJumpUp: 8.4,
  wallJumpOut: 7.2,
  wallRunMinSpeed: 5.5,

  mantleTime: 0.26,
  vaultTime: 0.3,
};

/** Quake-style ground acceleration toward a wish direction, clamped. */
export function accelerate(
  vel: THREE.Vector3,
  wishDir: THREE.Vector3,
  wishSpeed: number,
  accel: number,
  dt: number
) {
  const current = vel.x * wishDir.x + vel.z * wishDir.z;
  const add = wishSpeed - current;
  if (add <= 0) return;
  let accelSpeed = accel * wishSpeed * dt;
  if (accelSpeed > add) accelSpeed = add;
  vel.x += wishDir.x * accelSpeed;
  vel.z += wishDir.z * accelSpeed;
}

/** Exponential friction on the horizontal plane. */
export function applyFriction(vel: THREE.Vector3, friction: number, dt: number) {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 0.01) {
    vel.x = 0;
    vel.z = 0;
    return;
  }
  const drop = speed * friction * dt;
  const newSpeed = Math.max(0, speed - drop);
  const scale = newSpeed / speed;
  vel.x *= scale;
  vel.z *= scale;
}

export function horizontalSpeed(vel: THREE.Vector3): number {
  return Math.hypot(vel.x, vel.z);
}
