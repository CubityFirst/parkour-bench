import * as THREE from 'three';
import { CollisionWorld, MoveResult } from '../world/CollisionWorld';

export class PlayerPhysics {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  grounded = false;
  hitCeiling = false;
  currentHeight = 1.8;
  lastImpactSpeed = 0;

  readonly HALF_WIDTH = 0.3;
  readonly STAND_HEIGHT = 1.8;
  readonly SLIDE_HEIGHT = 0.9;
  readonly GRAVITY = 20;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpBuffered = false;

  applyGravity(dt: number, mult = 1) {
    this.velocity.y -= this.GRAVITY * mult * dt;
  }

  applyMovement(desiredHorizontal: THREE.Vector3, accel: number, dt: number) {
    const currentH = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);
    const diff = desiredHorizontal.clone().sub(currentH);
    const maxChange = accel * dt;
    if (diff.length() > maxChange) {
      diff.normalize().multiplyScalar(maxChange);
    }
    this.velocity.x += diff.x;
    this.velocity.z += diff.z;
  }

  applyFriction(friction: number, dt: number) {
    const speed = this.getHorizontalSpeed();
    if (speed > 0.1) {
      const newSpeed = Math.max(0, speed - friction * dt);
      const factor = newSpeed / speed;
      this.velocity.x *= factor;
      this.velocity.z *= factor;
    } else {
      this.velocity.x = 0;
      this.velocity.z = 0;
    }
  }

  move(collision: CollisionWorld, dt: number): MoveResult {
    const preVelY = this.velocity.y;
    const wasGrounded = this.grounded;

    const result = collision.moveAndSlide(
      this.position, this.velocity, this.HALF_WIDTH, this.currentHeight, dt,
    );

    this.grounded = result.grounded;
    this.hitCeiling = result.hitCeiling;

    if (this.grounded) {
      this.coyoteTimer = 0.15;
      if (!wasGrounded) {
        this.lastImpactSpeed = preVelY;
      }
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    else this.jumpBuffered = false;

    return result;
  }

  canJump(): boolean {
    return this.grounded || this.coyoteTimer > 0;
  }

  bufferJump() {
    this.jumpBufferTimer = 0.12;
    this.jumpBuffered = true;
  }

  hasBufferedJump(): boolean {
    return this.jumpBuffered && this.jumpBufferTimer > 0;
  }

  jump(speed: number) {
    this.velocity.y = speed;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBuffered = false;
    this.jumpBufferTimer = 0;
  }

  getHorizontalSpeed(): number {
    return Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
  }

  setHeight(h: number) {
    this.currentHeight = h;
  }

  reset(pos: THREE.Vector3) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.hitCeiling = false;
    this.coyoteTimer = 0;
    this.jumpBuffered = false;
    this.jumpBufferTimer = 0;
    this.currentHeight = this.STAND_HEIGHT;
    this.lastImpactSpeed = 0;
  }
}
