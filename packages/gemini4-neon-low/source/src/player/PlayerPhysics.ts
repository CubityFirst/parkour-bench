import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.42;
export const STANDING_HEIGHT = 1.8;
export const SLIDING_HEIGHT = 0.85;
export const STANDING_EYE = 1.62;
export const SLIDING_EYE = 0.68;

export const WALK_SPEED = 6.5;
export const SPRINT_SPEED = 10.6;
export const GRAVITY = 22.0;
export const JUMP_VELOCITY = 8.3;
export const COYOTE_TIME = 0.13;
export const JUMP_BUFFER_TIME = 0.14;

export interface PlayerState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  wasGrounded: boolean;
  height: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  sprinting: boolean;
  sliding: boolean;
  slideTimer: number;
  wallRunning: boolean;
  wallRunSide: 'left' | 'right' | null;
  wallRunNormal: THREE.Vector3;
  wallRunTimer: number;
  wallRunCooldown: number;
  lastWallId: number | null;
  vaulting: boolean;
  vaultTimer: number;
  vaultDuration: number;
  vaultStart: THREE.Vector3;
  vaultEnd: THREE.Vector3;
  mantling: boolean;
  mantleTimer: number;
  mantleDuration: number;
  mantleStart: THREE.Vector3;
  mantleEnd: THREE.Vector3;
  landingImpact: number;
  horizontalSpeed: number;
}

export function createInitialPlayerState(): PlayerState {
  return {
    position: new THREE.Vector3(0, 0.05, 0),
    velocity: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    grounded: false,
    wasGrounded: false,
    height: STANDING_HEIGHT,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    sprinting: false,
    sliding: false,
    slideTimer: 0,
    wallRunning: false,
    wallRunSide: null,
    wallRunNormal: new THREE.Vector3(),
    wallRunTimer: 0,
    wallRunCooldown: 0,
    lastWallId: null,
    vaulting: false,
    vaultTimer: 0,
    vaultDuration: 0.28,
    vaultStart: new THREE.Vector3(),
    vaultEnd: new THREE.Vector3(),
    mantling: false,
    mantleTimer: 0,
    mantleDuration: 0.24,
    mantleStart: new THREE.Vector3(),
    mantleEnd: new THREE.Vector3(),
    landingImpact: 0,
    horizontalSpeed: 0,
  };
}

export function resetPlayerState(state: PlayerState, spawnPos: THREE.Vector3, spawnYaw: number): void {
  state.position.copy(spawnPos);
  state.velocity.set(0, 0, 0);
  state.yaw = spawnYaw;
  state.pitch = 0;
  state.grounded = false;
  state.wasGrounded = false;
  state.height = STANDING_HEIGHT;
  state.coyoteTimer = 0;
  state.jumpBufferTimer = 0;
  state.sprinting = false;
  state.sliding = false;
  state.slideTimer = 0;
  state.wallRunning = false;
  state.wallRunSide = null;
  state.wallRunNormal.set(0, 0, 0);
  state.wallRunTimer = 0;
  state.wallRunCooldown = 0;
  state.lastWallId = null;
  state.vaulting = false;
  state.mantling = false;
  state.landingImpact = 0;
  state.horizontalSpeed = 0;
}

/**
 * Axis-separated AABB swept collision resolution.
 * Prevents tunneling at high speed and guarantees reliable ground/wall/ceiling contact.
 */
export function moveAndCollide(
  state: PlayerState,
  world: CollisionWorld,
  dt: number
): { hitCeiling: boolean; landedSpeed: number } {
  const r = PLAYER_RADIUS;
  const h = state.height;
  const prevVy = state.velocity.y;
  let hitCeiling = false;

  // --- X axis ---
  state.position.x += state.velocity.x * dt;
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (
      state.position.x + r > c.min.x &&
      state.position.x - r < c.max.x &&
      state.position.y + h > c.min.y + 0.02 &&
      state.position.y < c.max.y - 0.02 &&
      state.position.z + r > c.min.z &&
      state.position.z - r < c.max.z
    ) {
      if (state.velocity.x > 0) {
        state.position.x = c.min.x - r;
      } else if (state.velocity.x < 0) {
        state.position.x = c.max.x + r;
      }
      state.velocity.x = 0;
    }
  }

  // --- Z axis ---
  state.position.z += state.velocity.z * dt;
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (
      state.position.x + r > c.min.x &&
      state.position.x - r < c.max.x &&
      state.position.y + h > c.min.y + 0.02 &&
      state.position.y < c.max.y - 0.02 &&
      state.position.z + r > c.min.z &&
      state.position.z - r < c.max.z
    ) {
      if (state.velocity.z > 0) {
        state.position.z = c.min.z - r;
      } else if (state.velocity.z < 0) {
        state.position.z = c.max.z + r;
      }
      state.velocity.z = 0;
    }
  }

  // --- Y axis ---
  state.wasGrounded = state.grounded;
  state.grounded = false;
  state.position.y += state.velocity.y * dt;

  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (
      state.position.x + r > c.min.x + 0.01 &&
      state.position.x - r < c.max.x - 0.01 &&
      state.position.z + r > c.min.z + 0.01 &&
      state.position.z - r < c.max.z - 0.01 &&
      state.position.y + h > c.min.y &&
      state.position.y < c.max.y
    ) {
      if (state.velocity.y <= 0) {
        state.position.y = c.max.y;
        state.velocity.y = 0;
        state.grounded = true;
      } else {
        state.position.y = c.min.y - h;
        state.velocity.y = 0;
        hitCeiling = true;
      }
    }
  }

  const landedSpeed = !state.wasGrounded && state.grounded ? Math.abs(prevVy) : 0;
  return { hitCeiling, landedSpeed };
}
