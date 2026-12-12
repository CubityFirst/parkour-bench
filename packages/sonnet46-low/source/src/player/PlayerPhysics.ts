import * as THREE from 'three';
import type { CollisionWorld, CollisionBox } from '../world/CollisionWorld.js';

export const GRAVITY = -25;
export const WALK_SPEED = 5;
export const SPRINT_SPEED = 9;
export const JUMP_VELOCITY = 8.2;
export const PLAYER_HW = 0.28;    // half-width and half-depth
export const PLAYER_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 0.82;
export const COYOTE_TIME = 0.14;
export const JUMP_BUFFER = 0.14;
export const ACCEL_GROUND = 50;
export const ACCEL_AIR = 15;
export const FRICTION_GROUND = 20;
export const FRICTION_AIR = 2;

export interface InputSnapshot {
  forward: number;   // -1..1
  right: number;     // -1..1
  jumpPressed: boolean;
  jumpHeld: boolean;
  sprintHeld: boolean;
  slideHeld: boolean;
  vaultPressed: boolean;
  restartPressed: boolean;
}

export class PlayerPhysics {
  position = new THREE.Vector3(0, 16, 0);
  velocity = new THREE.Vector3(0, 0, 0);

  isGrounded = false;
  isSliding = false;
  isSprinting = false;
  currentHeight = PLAYER_HEIGHT;

  coyoteTimer = 0;
  jumpBufferTimer = 0;

  // Info for camera
  landImpact = 0;   // magnitude of last landing (velocity.y at impact)
  lastY = 0;

  // Sliding
  private slideTimer = 0;
  private slideCooldown = 0;

  private _groundedLast = false;

  update(dt: number, input: InputSnapshot, world: CollisionWorld, fwd: THREE.Vector3, right: THREE.Vector3) {
    this.landImpact = 0;

    // Cooldowns
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    if (input.jumpPressed) this.jumpBufferTimer = JUMP_BUFFER;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Determine if we should start sliding
    const speedXZ = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
    const canSlide = this.isGrounded && speedXZ > 2.5 && this.slideCooldown <= 0;
    const wantsSlide = input.slideHeld;

    if (wantsSlide && canSlide && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = 0;
    }

    if (this.isSliding) {
      this.slideTimer += dt;
      // Slide ends if: speed drops, player lets go, or player can jump
      if (!wantsSlide && this.slideTimer > 0.2) {
        this.tryStopSlide(world);
      }
      if (speedXZ < 0.5) {
        this.tryStopSlide(world);
      }
    }

    // Height transition
    const targetH = this.isSliding ? SLIDE_HEIGHT : PLAYER_HEIGHT;
    if (this.currentHeight < targetH) {
      // Standing up - check headroom
      if (!this.hasHeadroom(world, targetH)) {
        this.isSliding = true; // forced to stay sliding
      } else {
        this.currentHeight = targetH;
      }
    } else {
      this.currentHeight = targetH;
    }

    // Sprint
    this.isSprinting = input.sprintHeld && !this.isSliding && this.isGrounded;

    // Gravity
    if (!this.isGrounded) {
      let grav = GRAVITY;
      this.velocity.y += grav * dt;
      // Variable jump height: reduce gravity when holding jump and rising
      if (input.jumpHeld && this.velocity.y > 0) {
        this.velocity.y += GRAVITY * 0.4 * dt; // extra upward linger (less negative = higher)
      }
    }

    // Movement in XZ
    const targetSpeed = this.isSprinting
      ? SPRINT_SPEED
      : (this.isSliding ? speedXZ : WALK_SPEED); // preserve speed while sliding

    if (!this.isSliding) {
      const wishDir = new THREE.Vector3(
        input.right * right.x + input.forward * fwd.x,
        0,
        input.right * right.z + input.forward * fwd.z
      );
      const wishLen = wishDir.length();

      if (wishLen > 0.01) {
        wishDir.normalize();
        const accel = this.isGrounded ? ACCEL_GROUND : ACCEL_AIR;
        const curSpeedInDir = this.velocity.dot(wishDir);
        const addSpeed = Math.max(0, targetSpeed - curSpeedInDir);
        const accelAmt = Math.min(addSpeed, accel * dt);
        this.velocity.addScaledVector(wishDir, accelAmt);
      } else {
        // Apply friction
        const friction = this.isGrounded ? FRICTION_GROUND : FRICTION_AIR;
        const frictionAmt = friction * dt;
        const xzLen = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
        if (xzLen > frictionAmt) {
          const scale = (xzLen - frictionAmt) / xzLen;
          this.velocity.x *= scale;
          this.velocity.z *= scale;
        } else {
          this.velocity.x = 0;
          this.velocity.z = 0;
        }
      }

      // Cap XZ speed
      const xzSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      const maxSpeed = this.isSprinting ? SPRINT_SPEED : WALK_SPEED;
      if (xzSpeed > maxSpeed * 1.3 && this.isGrounded) {
        const sc = (maxSpeed * 1.3) / xzSpeed;
        this.velocity.x *= sc;
        this.velocity.z *= sc;
      }
    } else {
      // During slide: apply friction gradually
      const slideFriction = 4;
      const len = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (len > 0.1) {
        const scale = Math.max(0, len - slideFriction * dt) / len;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    }

    // Coyote time
    if (this.isGrounded) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    // Jump
    const canJump = this.coyoteTimer > 0 || this.isGrounded;
    if (this.jumpBufferTimer > 0 && canJump) {
      this.velocity.y = JUMP_VELOCITY;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      if (this.isSliding) {
        // Slide-jump: preserve momentum
        this.isSliding = false;
        this.slideCooldown = 0.4;
      }
    }

    // Move and collide
    const wasGrounded = this.isGrounded;
    this.isGrounded = false;

    this.moveAndCollide(dt, world);

    // Landing detection
    if (!wasGrounded && this.isGrounded && this.lastY < this.position.y) {
      // We just landed - note: lastY was lower
    }
    if (!this._groundedLast && this.isGrounded) {
      this.landImpact = Math.abs(this.velocity.y);
    }
    this._groundedLast = this.isGrounded;
    this.lastY = this.position.y;

    // Kill zone
    if (this.position.y < 5) {
      this.velocity.set(0, 0, 0);
    }
  }

  private moveAndCollide(dt: number, world: CollisionWorld) {
    // X axis
    this.position.x += this.velocity.x * dt;
    const hitX = this.resolveAxis('x', world);
    if (hitX) this.velocity.x = 0;

    // Z axis
    this.position.z += this.velocity.z * dt;
    const hitZ = this.resolveAxis('z', world);
    if (hitZ) this.velocity.z = 0;

    // Y axis
    this.position.y += this.velocity.y * dt;
    const hitY = this.resolveAxis('y', world);
    if (hitY) {
      if (this.velocity.y <= 0) {
        this.isGrounded = true;
      }
      this.velocity.y = 0;
    }
  }

  private resolveAxis(axis: 'x' | 'y' | 'z', world: CollisionWorld): CollisionBox | null {
    const hw = PLAYER_HW;
    const h = this.currentHeight;
    const pMin = { x: this.position.x - hw, y: this.position.y, z: this.position.z - hw };
    const pMax = { x: this.position.x + hw, y: this.position.y + h, z: this.position.z + hw };

    for (const box of world.boxes) {
      if (box.flags.isKillZone) continue;
      if (
        pMax.x > box.min.x && pMin.x < box.max.x &&
        pMax.y > box.min.y && pMin.y < box.max.y &&
        pMax.z > box.min.z && pMin.z < box.max.z
      ) {
        if (axis === 'x') {
          if (this.velocity.x > 0) this.position.x = box.min.x - hw;
          else if (this.velocity.x < 0) this.position.x = box.max.x + hw;
          else {
            // penetration resolve
            const overlapR = pMax.x - box.min.x;
            const overlapL = box.max.x - pMin.x;
            if (overlapR < overlapL) this.position.x = box.min.x - hw;
            else this.position.x = box.max.x + hw;
          }
        } else if (axis === 'y') {
          if (this.velocity.y <= 0) {
            this.position.y = box.max.y; // land on top
          } else {
            this.position.y = box.min.y - h; // hit ceiling
          }
        } else {
          if (this.velocity.z > 0) this.position.z = box.min.z - hw;
          else if (this.velocity.z < 0) this.position.z = box.max.z + hw;
          else {
            const overlapF = pMax.z - box.min.z;
            const overlapB = box.max.z - pMin.z;
            if (overlapF < overlapB) this.position.z = box.min.z - hw;
            else this.position.z = box.max.z + hw;
          }
        }
        return box;
      }
    }
    return null;
  }

  private _world: CollisionWorld | null = null;

  setWorld(world: CollisionWorld) { this._world = world; }
  private getWorld() { return this._world; }

  private hasHeadroom(world: CollisionWorld, newHeight: number): boolean {
    const hw = PLAYER_HW;
    const pMin = { x: this.position.x - hw, y: this.position.y, z: this.position.z - hw };
    const pMax = { x: this.position.x + hw, y: this.position.y + newHeight, z: this.position.z + hw };
    for (const box of world.boxes) {
      if (box.flags.isKillZone) continue;
      if (
        pMax.x > box.min.x && pMin.x < box.max.x &&
        pMax.y > box.min.y && pMin.y < box.max.y &&
        pMax.z > box.min.z && pMin.z < box.max.z
      ) return false;
    }
    return true;
  }

  private tryStopSlide(world: CollisionWorld) {
    if (this.hasHeadroom(world, PLAYER_HEIGHT)) {
      this.isSliding = false;
      this.slideCooldown = 0.3;
    }
  }

  getSpeed() {
    return Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
  }
}
