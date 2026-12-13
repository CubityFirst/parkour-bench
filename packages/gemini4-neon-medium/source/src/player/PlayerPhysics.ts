import * as THREE from 'three';

export const PLAYER_CONSTANTS = {
  radius: 0.4,
  standingHeight: 1.8,
  slideHeight: 0.85,
  standingEyeHeight: 1.62,
  slideEyeHeight: 0.68,

  walkSpeed: 6.5,
  sprintSpeed: 11.5,
  maxMomentumSpeed: 14.5,

  groundAccel: 52.0,
  groundDecel: 42.0,
  airAccel: 18.0,
  airDrag: 0.35,

  gravity: 26.0,
  maxFallSpeed: 42.0,

  jumpVelocity: 9.8,
  jumpCutMultiplier: 0.52,
  coyoteTime: 0.13,
  jumpBufferTime: 0.14,

  slideMinSpeed: 5.5,
  slideBoost: 2.2,
  slideMaxInitialSpeed: 13.4,
  slideFriction: 6.8,
  slideStopSpeed: 3.4,
  slideCooldown: 0.22,

  wallRunMinSpeed: 5.0,
  wallRunSpeed: 11.4,
  wallRunGravity: 4.2,
  wallRunMaxDuration: 1.55,
  wallRunEntryUpBoost: 2.2,
  wallJumpUp: 9.4,
  wallJumpAway: 7.6,
  wallJumpForward: 10.6,
  wallRunCooldown: 0.38,

  vaultDuration: 0.27,
  vaultMinExitSpeed: 9.8,

  mantleDuration: 0.26,
} as const;

export interface InputSnapshot {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface PhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  wasGrounded: boolean;
  height: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  landingImpact: number;
  fallDistance: number;
  peakAirY: number;
}

export function createInitialPhysicsState(spawnPos: THREE.Vector3, spawnYaw: number): PhysicsState {
  return {
    position: spawnPos.clone(),
    velocity: new THREE.Vector3(),
    yaw: spawnYaw,
    pitch: 0,
    grounded: false,
    wasGrounded: false,
    height: PLAYER_CONSTANTS.standingHeight,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    landingImpact: 0,
    fallDistance: 0,
    peakAirY: spawnPos.y,
  };
}

export function getHorizontalForward(yaw: number, out = new THREE.Vector3()): THREE.Vector3 {
  out.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
  return out;
}

export function getHorizontalRight(yaw: number, out = new THREE.Vector3()): THREE.Vector3 {
  out.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
  return out;
}

export function getHorizontalSpeed(vel: THREE.Vector3): number {
  return Math.hypot(vel.x, vel.z);
}

/**
 * Applies smooth ground acceleration / deceleration while preserving momentum slightly above target speed.
 */
export function applyGroundMovement(
  vel: THREE.Vector3,
  wishDir: THREE.Vector3,
  targetSpeed: number,
  dt: number
): void {
  const wishLen = wishDir.length();
  const currentSpeed = getHorizontalSpeed(vel);

  if (wishLen > 0.01) {
    const nx = wishDir.x / wishLen;
    const nz = wishDir.z / wishLen;

    // If carrying extra momentum (e.g. after a slide-jump or wall-run), decay gently instead of hard clamping
    const effectiveMax = currentSpeed > targetSpeed
      ? Math.max(targetSpeed, currentSpeed - 5.5 * dt)
      : targetSpeed;

    const desiredX = nx * effectiveMax;
    const desiredZ = nz * effectiveMax;

    const diffX = desiredX - vel.x;
    const diffZ = desiredZ - vel.z;
    const diffLen = Math.hypot(diffX, diffZ);
    const maxChange = PLAYER_CONSTANTS.groundAccel * dt;

    if (diffLen <= maxChange) {
      vel.x = desiredX;
      vel.z = desiredZ;
    } else {
      vel.x += (diffX / diffLen) * maxChange;
      vel.z += (diffZ / diffLen) * maxChange;
    }
  } else {
    // Decelerate to stop
    const drop = PLAYER_CONSTANTS.groundDecel * dt;
    if (currentSpeed <= drop) {
      vel.x = 0;
      vel.z = 0;
    } else {
      const scale = (currentSpeed - drop) / currentSpeed;
      vel.x *= scale;
      vel.z *= scale;
    }
  }
}

/**
 * Applies responsive but controlled air steering without allowing infinite air speed gain.
 */
export function applyAirMovement(
  vel: THREE.Vector3,
  wishDir: THREE.Vector3,
  targetSpeed: number,
  dt: number
): void {
  const wishLen = wishDir.length();
  if (wishLen > 0.01) {
    const nx = wishDir.x / wishLen;
    const nz = wishDir.z / wishLen;

    const currentHoriz = getHorizontalSpeed(vel);
    const cap = Math.max(targetSpeed, currentHoriz);

    vel.x += nx * PLAYER_CONSTANTS.airAccel * dt;
    vel.z += nz * PLAYER_CONSTANTS.airAccel * dt;

    const newHoriz = getHorizontalSpeed(vel);
    if (newHoriz > cap) {
      const scale = cap / newHoriz;
      vel.x *= scale;
      vel.z *= scale;
    }
  } else {
    // Minimal air drag
    const drag = Math.max(0, 1 - PLAYER_CONSTANTS.airDrag * dt);
    vel.x *= drag;
    vel.z *= drag;
  }
}
