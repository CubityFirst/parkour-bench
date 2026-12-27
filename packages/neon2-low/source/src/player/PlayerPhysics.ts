import * as THREE from 'three';
import { ColliderBox, CollisionWorld } from '../world/CollisionWorld';

export const PHYSICS = {
  RADIUS: 0.38,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.9,
  STAND_EYE: 1.62,
  SLIDE_EYE: 0.78,

  WALK_SPEED: 6.8,
  SPRINT_SPEED: 11.6,
  SLIDE_MIN_ENTRY_SPEED: 5.5,
  SLIDE_START_SPEED: 13.4,
  SLIDE_MIN_SPEED: 4.2,
  SLIDE_DECEL: 6.8,

  GROUND_ACCEL: 58.0,
  GROUND_DECEL: 38.0,
  AIR_ACCEL: 15.0,
  AIR_DRAG: 0.35,

  GRAVITY: 26.0,
  JUMP_VELOCITY: 9.8,
  COYOTE_TIME: 0.13,
  JUMP_BUFFER: 0.13,

  WALLRUN_MIN_SPEED: 5.2,
  WALLRUN_SPEED: 11.8,
  WALLRUN_MAX_TIME: 1.5,
  WALLRUN_GRAVITY: 2.2,
  WALLRUN_JUMP_UP: 9.4,
  WALLRUN_JUMP_AWAY: 7.4,

  VAULT_DURATION: 0.25,
  MANTLE_DURATION: 0.24,
  RESPAWN_Y: -22,
} as const;

export interface CollisionResult {
  grounded: boolean;
  hitCeiling: boolean;
  hitWallNormal: THREE.Vector3 | null;
  onRamp: boolean;
}

export class PlayerPhysics {
  /**
   * Resolves AABB + Ramp collisions with sub-stepping for anti-tunneling.
   * Position is at the bottom-center (feet) of the player.
   */
  public static moveAndCollide(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    dt: number,
    world: CollisionWorld
  ): CollisionResult {
    const result: CollisionResult = {
      grounded: false,
      hitCeiling: false,
      hitWallNormal: null,
      onRamp: false,
    };

    const r = PHYSICS.RADIUS;
    const totalDisp = velocity.length() * dt;
    const subSteps = Math.max(1, Math.min(6, Math.ceil(totalDisp / 0.25)));
    const subDt = dt / subSteps;

    for (let step = 0; step < subSteps; step++) {
      // 1. Move X
      position.x += velocity.x * subDt;
      for (const box of world.boxes) {
        if (this.overlapsBox(position, r, height, box)) {
          if (velocity.x > 0) {
            position.x = box.min.x - r - 0.0005;
            result.hitWallNormal = new THREE.Vector3(-1, 0, 0);
          } else if (velocity.x < 0) {
            position.x = box.max.x + r + 0.0005;
            result.hitWallNormal = new THREE.Vector3(1, 0, 0);
          }
          velocity.x = 0;
        }
      }

      // 2. Move Z
      position.z += velocity.z * subDt;
      for (const box of world.boxes) {
        if (this.overlapsBox(position, r, height, box)) {
          if (velocity.z > 0) {
            position.z = box.min.z - r - 0.0005;
            result.hitWallNormal = new THREE.Vector3(0, 0, -1);
          } else if (velocity.z < 0) {
            position.z = box.max.z + r + 0.0005;
            result.hitWallNormal = new THREE.Vector3(0, 0, 1);
          }
          velocity.z = 0;
        }
      }

      // 3. Move Y
      position.y += velocity.y * subDt;
      for (const box of world.boxes) {
        if (this.overlapsBox(position, r, height, box)) {
          if (velocity.y <= 0) {
            position.y = box.max.y;
            velocity.y = 0;
            result.grounded = true;
          } else {
            position.y = box.min.y - height - 0.0005;
            velocity.y = 0;
            result.hitCeiling = true;
          }
        }
      }

      // 4. Ramps (smooth sloped surfaces)
      for (const ramp of world.ramps) {
        if (
          position.x + r * 0.6 >= ramp.minX &&
          position.x - r * 0.6 <= ramp.maxX &&
          position.z + r * 0.6 >= ramp.minZ &&
          position.z - r * 0.6 <= ramp.maxZ
        ) {
          const rampY = world.getRampHeightAt(ramp, position.x, position.z);
          // Snap onto ramp if feet are close to or slightly below the ramp surface
          if (position.y <= rampY + 0.25 && position.y >= ramp.yLow - 0.6 && velocity.y <= 3.5) {
            position.y = rampY;
            if (velocity.y < 0) velocity.y = 0;
            result.grounded = true;
            result.onRamp = true;
          }
        }
      }
    }

    // Ground probe when standing still on a surface
    if (!result.grounded && velocity.y <= 0.05) {
      const probePos = position.clone();
      probePos.y -= 0.04;
      for (const box of world.boxes) {
        if (this.overlapsBox(probePos, r * 0.95, height, box) && position.y >= box.max.y - 0.06) {
          position.y = box.max.y;
          result.grounded = true;
          break;
        }
      }
    }

    return result;
  }

  public static overlapsBox(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    box: ColliderBox
  ): boolean {
    return (
      pos.x + radius > box.min.x &&
      pos.x - radius < box.max.x &&
      pos.y + height > box.min.y &&
      pos.y < box.max.y &&
      pos.z + radius > box.min.z &&
      pos.z - radius < box.max.z
    );
  }

  public static hasStandingHeadroom(pos: THREE.Vector3, world: CollisionWorld): boolean {
    const r = PHYSICS.RADIUS * 0.92;
    const testPos = pos.clone();
    testPos.y += 0.05;
    for (const box of world.boxes) {
      if (this.overlapsBox(testPos, r, PHYSICS.STAND_HEIGHT - 0.05, box)) {
        return false;
      }
    }
    return true;
  }
}
