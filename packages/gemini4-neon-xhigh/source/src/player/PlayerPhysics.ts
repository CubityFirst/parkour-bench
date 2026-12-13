import * as THREE from 'three';
import {
  PLAYER_RADIUS,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
} from '../world/CollisionWorld';

export const PHYSICS = {
  FIXED_DT: 1 / 120,
  GRAVITY: 26.0,
  LOW_JUMP_GRAVITY_MULT: 1.85,
  FALL_GRAVITY_MULT: 1.08,

  WALK_SPEED: 6.4,
  SPRINT_SPEED: 10.8,
  MAX_FLOW_SPEED: 12.6,
  SPRINT_RAMP_RATE: 8.5, // smooth athletic acceleration to full sprint

  GROUND_ACCEL: 46.0,
  GROUND_DECEL: 38.0,
  AIR_ACCEL: 15.5,
  AIR_DRAG: 0.25,

  JUMP_VELOCITY: 9.4,
  SLIDE_JUMP_BOOST_FORWARD: 0.7,
  COYOTE_TIME: 0.14,
  JUMP_BUFFER_TIME: 0.14,

  SLIDE_MIN_ENTRY_SPEED: 4.8,
  SLIDE_BOOST: 1.45,
  SLIDE_BOOST_COOLDOWN: 0.75,
  SLIDE_FRICTION: 5.0,
  SLIDE_MIN_EXIT_SPEED: 3.1,
  SLIDE_STEER_ACCEL: 6.5,

  WALLRUN_MIN_SPEED: 4.5,
  WALLRUN_TARGET_SPEED: 11.4,
  WALLRUN_GRAVITY: 5.4,
  WALLRUN_INITIAL_VY: 2.35,
  WALLRUN_MAX_DURATION: 1.48,
  WALLRUN_COOLDOWN: 0.52,
  WALLJUMP_NORMAL_SPEED: 7.4,
  WALLJUMP_FORWARD_SPEED: 10.8,
  WALLJUMP_UP_SPEED: 9.0,

  VAULT_DURATION: 0.31,
  VAULT_MIN_EXIT_SPEED: 9.8,
  VAULT_BUFFER_TIME: 0.14,

  MANTLE_DURATION: 0.34,
  MANTLE_EXIT_SPEED: 4.8,

  EYE_STAND: 1.62,
  EYE_SLIDE: 0.70,
  RADIUS: PLAYER_RADIUS,
  STAND_HEIGHT: PLAYER_STAND_HEIGHT,
  SLIDE_HEIGHT: PLAYER_SLIDE_HEIGHT,
} as const;

export interface InputMoveState {
  forward: number; // -1..1
  right: number;   // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  slideHeld: boolean;
  slideJustPressed: boolean;
  vaultJustPressed: boolean;
}

/**
 * Core kinematic helpers for responsive, momentum-preserving ground & air movement.
 */
export class PlayerPhysics {
  public readonly position = new THREE.Vector3(0, 45, 0);
  public readonly velocity = new THREE.Vector3(0, 0, 0);

  public grounded = false;
  public currentHeight: number = PHYSICS.STAND_HEIGHT;
  public currentEyeHeight: number = PHYSICS.EYE_STAND;

  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public sprintBlend = 0; // 0..1 smooth sprint top-speed ramp
  public landingSoftTimer = 0;

  public reset(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.currentHeight = PHYSICS.STAND_HEIGHT;
    this.currentEyeHeight = PHYSICS.EYE_STAND;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.sprintBlend = 0;
    this.landingSoftTimer = 0;
  }

  public getHorizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  /**
   * Computes normalized desired movement vector in XZ plane from player yaw.
   */
  public computeWishDir(yaw: number, forward: number, right: number): { x: number; z: number; mag: number } {
    // Camera faces (-sin(yaw), 0, -cos(yaw)); right is (cos(yaw), 0, -sin(yaw))
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);

    const fx = -sinY;
    const fz = -cosY;
    const rx = cosY;
    const rz = -sinY;

    const wx = fx * forward + rx * right;
    const wz = fz * forward + rz * right;
    const len = Math.hypot(wx, wz);

    if (len < 1e-4) {
      return { x: 0, z: 0, mag: 0 };
    }
    return { x: wx / len, z: wz / len, mag: Math.min(1, len) };
  }

  /**
   * Applies athletic ground acceleration/deceleration while preserving bonus flow momentum briefly.
   */
  public applyGroundMovement(
    wishX: number,
    wishZ: number,
    wishMag: number,
    isSprinting: boolean,
    dt: number
  ): void {
    if (isSprinting && wishMag > 0.1) {
      this.sprintBlend = Math.min(1, this.sprintBlend + dt * 1.45);
    } else {
      this.sprintBlend = Math.max(0, this.sprintBlend - dt * 3.5);
    }

    const baseTargetSpeed =
      PHYSICS.WALK_SPEED + (PHYSICS.SPRINT_SPEED - PHYSICS.WALK_SPEED) * this.sprintBlend;
    const currentSpeed = this.getHorizontalSpeed();

    if (wishMag < 0.05) {
      // Crisp athletic stop
      const drop = PHYSICS.GROUND_DECEL * dt;
      const nextSpeed = Math.max(0, currentSpeed - drop);
      if (currentSpeed > 1e-4) {
        const scale = nextSpeed / currentSpeed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      } else {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
      return;
    }

    // Preserve extra flow momentum (from vaults, wall-jumps, ramps, ziplines) while steering smoothly
    const effectiveMax = Math.max(baseTargetSpeed, Math.min(currentSpeed, PHYSICS.MAX_FLOW_SPEED));
    const targetVx = wishX * effectiveMax;
    const targetVz = wishZ * effectiveMax;

    const accel = currentSpeed > baseTargetSpeed + 0.2 ? PHYSICS.GROUND_ACCEL * 0.55 : PHYSICS.GROUND_ACCEL;
    const diffX = targetVx - this.velocity.x;
    const diffZ = targetVz - this.velocity.z;
    const diffLen = Math.hypot(diffX, diffZ);

    if (diffLen > 1e-4) {
      const step = Math.min(diffLen, accel * dt);
      this.velocity.x += (diffX / diffLen) * step;
      this.velocity.z += (diffZ / diffLen) * step;
    }

    // Gently bleed excess flow speed back toward sprint speed over time on flat ground
    const newSpeed = this.getHorizontalSpeed();
    if (newSpeed > baseTargetSpeed + 0.15) {
      const bleed = Math.max(baseTargetSpeed, newSpeed - 2.6 * dt);
      const scale = bleed / newSpeed;
      this.velocity.x *= scale;
      this.velocity.z *= scale;
    }
  }

  /**
   * Preserves launch momentum in mid-air while offering restrained, responsive air steering.
   */
  public applyAirMovement(wishX: number, wishZ: number, wishMag: number, dt: number): void {
    const currentSpeed = this.getHorizontalSpeed();

    if (wishMag > 0.05) {
      const desiredCap = Math.max(PHYSICS.WALK_SPEED * 1.15, Math.min(currentSpeed, PHYSICS.MAX_FLOW_SPEED));
      const addX = wishX * PHYSICS.AIR_ACCEL * dt;
      const addZ = wishZ * PHYSICS.AIR_ACCEL * dt;

      const nextVx = this.velocity.x + addX;
      const nextVz = this.velocity.z + addZ;
      const nextSpeed = Math.hypot(nextVx, nextVz);

      if (nextSpeed <= desiredCap) {
        this.velocity.x = nextVx;
        this.velocity.z = nextVz;
      } else if (nextSpeed > 1e-4) {
        // Redirect momentum without granting infinite air-strafe speed gains
        const clamped = Math.max(currentSpeed, PHYSICS.WALK_SPEED * 1.15);
        const cap = Math.min(clamped, PHYSICS.MAX_FLOW_SPEED);
        this.velocity.x = (nextVx / nextSpeed) * cap;
        this.velocity.z = (nextVz / nextSpeed) * cap;
      }
    } else if (currentSpeed > 0.1) {
      const drag = Math.max(0, 1 - PHYSICS.AIR_DRAG * dt);
      this.velocity.x *= drag;
      this.velocity.z *= drag;
    }
  }

  /**
   * Applies athletic gravity with responsive variable jump height when Space is released early.
   */
  public applyGravity(jumpHeld: boolean, dt: number): void {
    let mult = 1.0;
    if (this.velocity.y > 2.8 && !jumpHeld) {
      mult = PHYSICS.LOW_JUMP_GRAVITY_MULT;
    } else if (this.velocity.y < 0) {
      mult = PHYSICS.FALL_GRAVITY_MULT;
    }
    this.velocity.y -= PHYSICS.GRAVITY * mult * dt;
    if (this.velocity.y < -42) {
      this.velocity.y = -42;
    }
  }
}
