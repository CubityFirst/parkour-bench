import * as THREE from 'three';
import { CONFIG } from '../config';

/**
 * Stateless movement-physics helpers shared by the controller and parkour
 * system. These operate on plain vectors so they are trivially unit-testable.
 */
export const PlayerPhysics = {
  /**
   * Source-style ground acceleration: accelerate the horizontal velocity
   * toward `wishDir * wishSpeed`, but only add speed up to the target along the
   * wish direction. This preserves momentum when changing direction and feels
   * athletic rather than floaty.
   */
  accelerate(
    vel: THREE.Vector3,
    wishDir: THREE.Vector3,
    wishSpeed: number,
    accel: number,
    dt: number,
  ): void {
    if (wishSpeed <= 0 || wishDir.lengthSq() < 1e-6) return;
    const currentSpeed = vel.x * wishDir.x + vel.z * wishDir.z;
    const addSpeed = wishSpeed - currentSpeed;
    if (addSpeed <= 0) return;
    let accelSpeed = accel * wishSpeed * dt;
    if (accelSpeed > addSpeed) accelSpeed = addSpeed;
    vel.x += wishDir.x * accelSpeed;
    vel.z += wishDir.z * accelSpeed;
  },

  /** Apply exponential ground friction to horizontal velocity. */
  applyFriction(vel: THREE.Vector3, friction: number, dt: number, stopSpeed = 1.5): void {
    const speed = Math.hypot(vel.x, vel.z);
    if (speed < 1e-4) {
      vel.x = 0;
      vel.z = 0;
      return;
    }
    // Control term gives a firm stop at low speed, smooth at high speed.
    const control = speed < stopSpeed ? stopSpeed : speed;
    let newSpeed = speed - control * friction * dt;
    if (newSpeed < 0) newSpeed = 0;
    const scale = newSpeed / speed;
    vel.x *= scale;
    vel.z *= scale;
  },

  /** Integrate gravity into vertical velocity. */
  applyGravity(vel: THREE.Vector3, gravity: number, dt: number): void {
    vel.y -= gravity * dt;
  },

  /** Horizontal speed magnitude. */
  horizontalSpeed(vel: THREE.Vector3): number {
    return Math.hypot(vel.x, vel.z);
  },

  /** Clamp horizontal speed to a maximum, preserving direction. */
  clampHorizontal(vel: THREE.Vector3, maxSpeed: number): void {
    const speed = Math.hypot(vel.x, vel.z);
    if (speed > maxSpeed && speed > 1e-5) {
      const scale = maxSpeed / speed;
      vel.x *= scale;
      vel.z *= scale;
    }
  },

  /** Build a world-space wish direction from input and a yaw heading. */
  wishDir(
    forward: number,
    right: number,
    yaw: number,
    out = new THREE.Vector3(),
  ): THREE.Vector3 {
    // Forward is -Z rotated by yaw; right is +X rotated by yaw.
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    // forward vector (yaw around Y): (-sin, 0, -cos)
    const fx = -sin * forward;
    const fz = -cos * forward;
    // right vector: (cos, 0, -sin)
    const rx = cos * right;
    const rz = -sin * right;
    out.set(fx + rx, 0, fz + rz);
    if (out.lengthSq() > 1e-6) out.normalize();
    return out;
  },

  get fixedDt(): number {
    return CONFIG.FIXED_DT;
  },
};
