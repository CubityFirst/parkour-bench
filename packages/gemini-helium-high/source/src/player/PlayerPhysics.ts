import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export const PHYSICS = {
  fixedDt: 1 / 120,          // 120Hz internal physics for rock-solid zero-tunneling collisions
  radius: 0.42,
  standHeight: 1.80,
  standEyeHeight: 1.62,
  slideHeight: 0.85,
  slideEyeHeight: 0.68,

  gravity: 26.0,
  walkSpeed: 6.6,
  sprintSpeed: 11.2,
  groundAccel: 135.0,
  groundFriction: 8.5,
  airAccel: 22.0,
  airDrag: 0.35,

  jumpVelocity: 9.8,
  jumpCutMultiplier: 0.52,   // variable jump height when releasing Space early
  coyoteTime: 0.14,
  jumpBufferTime: 0.14,

  slideMinSpeed: 4.5,
  slideBoost: 2.3,
  slideMaxSpeed: 14.5,
  slideFriction: 3.1,
  slideMaxDuration: 1.15,

  wallRunMinSpeed: 5.0,
  wallRunDetectDist: 0.98,
  wallRunMaxDuration: 1.75,
  wallRunGravity: 2.6,
  wallRunSpeed: 11.4,
  wallJumpUp: 9.4,
  wallJumpAway: 8.6,
  wallJumpForwardBoost: 1.4,

  vaultMaxRange: 2.15,
  vaultDuration: 0.31,
  vaultMinExitSpeed: 10.6,

  mantleDuration: 0.28,
} as const;

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  vaultHeld: boolean;
}

export interface PlayerMotionState {
  position: THREE.Vector3;   // feet center position
  velocity: THREE.Vector3;
  yaw: number;               // radians, 0 = looking toward -Z
  pitch: number;             // radians, + = up, - = down
  grounded: boolean;
  wasGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  currentHeight: number;
  currentEyeHeight: number;
  lastLandingSpeed: number;  // downward speed of most recent landing frame
  stepAccumulator: number;
}

export function createInitialMotionState(spawn: THREE.Vector3, yaw = 0): PlayerMotionState {
  return {
    position: spawn.clone(),
    velocity: new THREE.Vector3(),
    yaw,
    pitch: 0,
    grounded: false,
    wasGrounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    currentHeight: PHYSICS.standHeight,
    currentEyeHeight: PHYSICS.standEyeHeight,
    lastLandingSpeed: 0,
    stepAccumulator: 0,
  };
}

/**
 * Resolves the player's vertical capsule (approximated as cylinder with radius + height)
 * against all AABBs and linear ramps in the CollisionWorld.
 * Uses sub-stepping when speed is high to guarantee zero tunneling.
 */
export function moveAndCollide(
  state: PlayerMotionState,
  world: CollisionWorld,
  dt: number,
  skipSolidId: string | null = null,
): void {
  const prevVy = state.velocity.y;
  state.wasGrounded = state.grounded;
  state.grounded = false;
  state.lastLandingSpeed = 0;

  const totalDisp = state.velocity.length() * dt;
  const subSteps = Math.max(1, Math.min(4, Math.ceil(totalDisp / 0.25)));
  const subDt = dt / subSteps;

  const r = PHYSICS.radius;
  const h = state.currentHeight;
  const stepHeight = 0.42; // automatic step-up onto tiny lips/edges/copings

  for (let s = 0; s < subSteps; s++) {
    // 1. Horizontal move (X then Z) with clean push-out
    state.position.x += state.velocity.x * subDt;
    state.position.z += state.velocity.z * subDt;

    for (let i = 0; i < world.solids.length; i++) {
      const b = world.solids[i];
      if (b.id === skipSolidId) continue;
      if (state.position.y + h <= b.min.y + 0.01) continue;
      if (state.position.y >= b.max.y - 0.01) continue;

      // Allow subtle auto-step onto low trims when moving on ground
      if (state.wasGrounded && b.max.y - state.position.y <= stepHeight && b.max.y - state.position.y > 0) {
        continue;
      }

      const closestX = Math.max(b.min.x, Math.min(state.position.x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(state.position.z, b.max.z));
      const dx = state.position.x - closestX;
      const dz = state.position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < r * r) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = r - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          state.position.x += nx * overlap;
          state.position.z += nz * overlap;
          const vn = state.velocity.x * nx + state.velocity.z * nz;
          if (vn < 0) {
            state.velocity.x -= vn * nx;
            state.velocity.z -= vn * nz;
          }
        } else {
          // Center is inside box: push out along nearest axis
          const penLeft = Math.abs(state.position.x - b.min.x);
          const penRight = Math.abs(b.max.x - state.position.x);
          const penFront = Math.abs(b.max.z - state.position.z);
          const penBack = Math.abs(state.position.z - b.min.z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) {
            state.position.x = b.min.x - r;
            if (state.velocity.x > 0) state.velocity.x = 0;
          } else if (minPen === penRight) {
            state.position.x = b.max.x + r;
            if (state.velocity.x < 0) state.velocity.x = 0;
          } else if (minPen === penBack) {
            state.position.z = b.min.z - r;
            if (state.velocity.z > 0) state.velocity.z = 0;
          } else {
            state.position.z = b.max.z + r;
            if (state.velocity.z < 0) state.velocity.z = 0;
          }
        }
      }
    }

    // 2. Vertical move + floor/ceiling resolution
    state.position.y += state.velocity.y * subDt;

    let highestFloor = -Infinity;
    for (let i = 0; i < world.solids.length; i++) {
      const b = world.solids[i];
      if (b.id === skipSolidId) continue;

      const closestX = Math.max(b.min.x, Math.min(state.position.x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(state.position.z, b.max.z));
      const dx = state.position.x - closestX;
      const dz = state.position.z - closestZ;
      if (dx * dx + dz * dz >= (r * 0.96) * (r * 0.96)) continue;

      // Landing / standing on top surface
      const feetAboveOrNearTop = state.position.y >= b.max.y - (state.wasGrounded ? 0.55 : 0.42);
      if (feetAboveOrNearTop && state.position.y <= b.max.y + 0.06 && state.velocity.y <= 0.1) {
        if (b.max.y > highestFloor) {
          highestFloor = b.max.y;
        }
      }

      // Hitting head on ceiling (e.g., under red ventilation ducts)
      if (
        state.velocity.y > 0 &&
        state.position.y + h > b.min.y &&
        state.position.y + h < b.min.y + 0.55 &&
        state.position.y < b.min.y
      ) {
        state.position.y = b.min.y - h;
        state.velocity.y = 0;
      }
    }

    // 3. Check sloped ramps
    const rampY = world.sampleRampHeight(state.position.x, state.position.z);
    if (rampY !== null) {
      const snapDown = state.wasGrounded ? 0.65 : 0.35;
      if (state.position.y <= rampY + snapDown && state.position.y >= rampY - 0.55 && state.velocity.y <= 4.0) {
        if (rampY > highestFloor) {
          highestFloor = rampY;
        }
      }
    }

    if (highestFloor > -Infinity) {
      state.position.y = highestFloor;
      state.velocity.y = 0;
      state.grounded = true;
    }
  }

  if (state.grounded && !state.wasGrounded && prevVy < -3.0) {
    state.lastLandingSpeed = Math.abs(prevVy);
  }
}

export function getHorizontalSpeed(v: THREE.Vector3): number {
  return Math.hypot(v.x, v.z);
}

export function getForwardVector(yaw: number, out = new THREE.Vector3()): THREE.Vector3 {
  out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  return out;
}

export function getRightVector(yaw: number, out = new THREE.Vector3()): THREE.Vector3 {
  out.set(Math.cos(yaw), 0, -Math.sin(yaw));
  return out;
}
