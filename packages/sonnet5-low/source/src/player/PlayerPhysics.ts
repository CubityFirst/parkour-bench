import * as THREE from 'three';
import { CollisionWorld, WorldBox } from '../world/CollisionWorld';

/**
 * Collision + integration result for a single fixed-timestep physics tick.
 */
export interface StepResult {
  grounded: boolean;
  hitCeiling: boolean;
  hitWall: boolean;
  wallNormal: THREE.Vector3 | null;
  wallBox: WorldBox | null;
  steppedOnFinish: boolean;
  steppedOnCheckpoint: WorldBox | null;
  fellIntoVoid: boolean;
}

const EPS = 0.001;

/**
 * Axis-aligned-box player collider + simple swept resolution against the
 * static CollisionWorld. Movement is resolved one axis at a time (X, then
 * Z, then Y) which is a standard, robust technique for box/box collision
 * that avoids tunneling as long as per-step displacement stays smaller
 * than the smallest world box (true here because of the fixed, small
 * timestep used by the game loop).
 */
export class PlayerPhysics {
  position = new THREE.Vector3(); // feet center
  velocity = new THREE.Vector3();
  halfWidth = 0.34;
  standHeight = 1.8;
  slideHeight = 0.95;
  currentHeight = this.standHeight;
  voidY = -40;

  getFeetAabb(height = this.currentHeight): { min: THREE.Vector3; max: THREE.Vector3 } {
    const min = new THREE.Vector3(this.position.x - this.halfWidth, this.position.y, this.position.z - this.halfWidth);
    const max = new THREE.Vector3(this.position.x + this.halfWidth, this.position.y + height, this.position.z + this.halfWidth);
    return { min, max };
  }

  /** Checks whether the collider (at current position/height) overlaps any solid box. */
  private collidesAt(pos: THREE.Vector3, height: number, world: CollisionWorld): boolean {
    const min = new THREE.Vector3(pos.x - this.halfWidth, pos.y, pos.z - this.halfWidth);
    const max = new THREE.Vector3(pos.x + this.halfWidth, pos.y + height, pos.z + this.halfWidth);
    for (const b of world.boxes) {
      if (b.tag === 'checkpoint' || b.tag === 'finish' || b.tag === 'killzone') continue;
      if (CollisionWorld.overlaps(min, max, b.min, b.max)) return true;
    }
    return false;
  }

  /** Can the collider stand up to `height` without clipping into something above? */
  canStandAt(pos: THREE.Vector3, height: number, world: CollisionWorld): boolean {
    return !this.collidesAt(pos, height, world);
  }

  step(dt: number, world: CollisionWorld): StepResult {
    const result: StepResult = {
      grounded: false,
      hitCeiling: false,
      hitWall: false,
      wallNormal: null,
      wallBox: null,
      steppedOnFinish: false,
      steppedOnCheckpoint: null,
      fellIntoVoid: false,
    };

    const solids = world.boxes.filter((b) => b.tag !== 'checkpoint' && b.tag !== 'finish' && b.tag !== 'killzone');

    // --- X axis ---
    this.position.x += this.velocity.x * dt;
    this.resolveAxis('x', solids, result);

    // --- Z axis ---
    this.position.z += this.velocity.z * dt;
    this.resolveAxis('z', solids, result);

    // --- Y axis ---
    this.position.y += this.velocity.y * dt;
    this.resolveAxis('y', solids, result);

    // Non-solid trigger volumes (finish line / checkpoints)
    const { min, max } = this.getFeetAabb();
    for (const b of world.boxes) {
      if (b.tag === 'finish' && CollisionWorld.overlaps(min, max, b.min, b.max)) {
        result.steppedOnFinish = true;
      }
      if (b.tag === 'checkpoint' && CollisionWorld.overlaps(min, max, b.min, b.max)) {
        result.steppedOnCheckpoint = b;
      }
      if (b.tag === 'killzone' && CollisionWorld.overlaps(min, max, b.min, b.max)) {
        result.fellIntoVoid = true;
      }
    }

    if (this.position.y < this.voidY) result.fellIntoVoid = true;

    return result;
  }

  private resolveAxis(axis: 'x' | 'y' | 'z', boxes: WorldBox[], result: StepResult) {
    const { min, max } = this.getFeetAabb();
    for (const b of boxes) {
      if (!CollisionWorld.overlaps(min, max, b.min, b.max)) continue;

      if (axis === 'y') {
        if (this.velocity.y <= 0) {
          // Moving down / resting -> land on top of the box
          this.position.y = b.max.y + EPS;
          this.velocity.y = 0;
          result.grounded = true;
        } else {
          // Moving up -> hit ceiling
          this.position.y = b.min.y - this.currentHeight - EPS;
          this.velocity.y = 0;
          result.hitCeiling = true;
        }
        min.y = this.position.y;
        max.y = this.position.y + this.currentHeight;
      } else if (axis === 'x') {
        const pushRight = this.position.x < (b.min.x + b.max.x) / 2;
        if (pushRight) {
          this.position.x = b.min.x - this.halfWidth - EPS;
        } else {
          this.position.x = b.max.x + this.halfWidth + EPS;
        }
        this.velocity.x = 0;
        result.hitWall = true;
        result.wallBox = b;
        result.wallNormal = new THREE.Vector3(pushRight ? -1 : 1, 0, 0);
        min.x = this.position.x - this.halfWidth;
        max.x = this.position.x + this.halfWidth;
      } else {
        const pushFwd = this.position.z < (b.min.z + b.max.z) / 2;
        if (pushFwd) {
          this.position.z = b.min.z - this.halfWidth - EPS;
        } else {
          this.position.z = b.max.z + this.halfWidth + EPS;
        }
        this.velocity.z = 0;
        result.hitWall = true;
        result.wallBox = b;
        result.wallNormal = new THREE.Vector3(0, 0, pushFwd ? -1 : 1);
        min.z = this.position.z - this.halfWidth;
        max.z = this.position.z + this.halfWidth;
      }
    }
  }
}
