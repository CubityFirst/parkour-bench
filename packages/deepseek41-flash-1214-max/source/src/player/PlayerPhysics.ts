import type { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';

/** All tuning values for the movement system in metres / seconds. */
export const MOVEMENT = {
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,

  walkSpeed: 5.6,
  sprintSpeed: 10.8,
  groundAccel: 58,
  groundFriction: 8.5,
  stopSpeed: 2.4,
  airAccel: 22,
  airWishSpeed: 5.2,
  maxHorizontalSpeed: 14.5,

  gravity: 26,
  jumpSpeed: 8.6,
  jumpBufferTime: 0.13,
  coyoteTime: 0.12,
  jumpCutMultiplier: 0.52,
  jumpCutMinSpeed: 2.2,

  slideStartMinSpeed: 4.0,
  slideBoost: 0.55,
  slideBoostCap: 12.4,
  slideFriction: 4.2,
  slideSteer: 3.0,
  slideDuration: 0.85,
  slideEndSpeed: 3.7,
  slideBufferTime: 0.16,
  slideCrawlSpeed: 4.6,

  wallProbe: 0.55,
  wallRunMinSpeed: 4.2,
  wallRunMinForward: 3.6,
  wallRunMinCarry: 8.8,
  wallRunMaxSpeed: 12.2,
  wallRunAccel: 1.0,
  wallRunMaxTime: 1.9,
  wallRunGravity: 2.4,
  wallRunStartVy: 2.2,
  wallRunCooldown: 0.3,
  wallJumpUp: 7.4,
  wallJumpAway: 5.0,

  vaultMaxForward: 1.65,
  vaultMinHeight: 0.45,
  vaultMaxHeight: 1.32,

  mantleReach: 0.9,
  mantleMinRise: 0.12,
  mantleMaxRise: 1.32,
  mantleCooldown: 0.25,
} as const;

export const COLLISION_EPS = 0.001;

export interface MoveResult {
  landed: boolean;
  landingSpeed: number;
  groundCollider: Collider | null;
  hitWall: boolean;
  hitCeiling: boolean;
  hitZ: boolean;
}

/**
 * Axis-separated AABB movement with sub-stepping so fast motion never tunnels through
 * thin obstacles (a 1/120 s step at top speed moves under 0.13 m, well below any collider).
 */
export function resolveMovement(
  pos: Vector3,
  vel: Vector3,
  height: number,
  dt: number,
  world: CollisionWorld,
): MoveResult {
  const result: MoveResult = {
    landed: false,
    landingSpeed: 0,
    groundCollider: null,
    hitWall: false,
    hitCeiling: false,
    hitZ: false,
  };

  const r = MOVEMENT.radius;
  const maxStep = Math.max(Math.abs(vel.x), Math.abs(vel.y), Math.abs(vel.z)) * dt;
  const steps = Math.max(1, Math.ceil(maxStep / 0.16));
  const subDt = dt / steps;
  const colliders = world.colliders;

  for (let step = 0; step < steps; step++) {
    // --- X axis ---
    if (vel.x !== 0) {
      pos.x += vel.x * subDt;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (
          pos.x - r < c.maxX &&
          pos.x + r > c.minX &&
          pos.y < c.maxY &&
          pos.y + height > c.minY &&
          pos.z - r < c.maxZ &&
          pos.z + r > c.minZ
        ) {
          if (vel.x > 0) pos.x = c.minX - r - COLLISION_EPS;
          else pos.x = c.maxX + r + COLLISION_EPS;
          vel.x = 0;
          result.hitWall = true;
        }
      }
    }

    // --- Z axis ---
    if (vel.z !== 0) {
      pos.z += vel.z * subDt;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (
          pos.x - r < c.maxX &&
          pos.x + r > c.minX &&
          pos.y < c.maxY &&
          pos.y + height > c.minY &&
          pos.z - r < c.maxZ &&
          pos.z + r > c.minZ
        ) {
          if (vel.z > 0) pos.z = c.minZ - r - COLLISION_EPS;
          else pos.z = c.maxZ + r + COLLISION_EPS;
          vel.z = 0;
          result.hitZ = true;
        }
      }
    }

    // --- Y axis ---
    if (vel.y !== 0) {
      pos.y += vel.y * subDt;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (
          pos.x - r < c.maxX &&
          pos.x + r > c.minX &&
          pos.y < c.maxY &&
          pos.y + height > c.minY &&
          pos.z - r < c.maxZ &&
          pos.z + r > c.minZ
        ) {
          if (vel.y <= 0) {
            pos.y = c.maxY + COLLISION_EPS;
            result.landed = true;
            result.landingSpeed = Math.max(result.landingSpeed, -vel.y);
            result.groundCollider = c;
          } else {
            pos.y = c.minY - height - COLLISION_EPS;
            result.hitCeiling = true;
          }
          vel.y = 0;
        }
      }
    }
  }

  return result;
}
