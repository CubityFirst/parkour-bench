import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { InputState } from './PlayerController';

export type MoveState = 'grounded' | 'air' | 'sliding' | 'wallrun' | 'vaulting' | 'mantling';

export class PlayerPhysics {
  position = new THREE.Vector3(0, 2, 0);
  velocity = new THREE.Vector3();

  state: MoveState = 'air';
  wallRunSide: 'left' | 'right' | null = null;
  wallRunTimer = 0;

  private coyoteTimer = 0;
  private vaultTimer = 0;
  private vaultTarget: THREE.Vector3 | null = null;
  private vaultStart: THREE.Vector3 | null = null;
  private mantleTargetY = 0;
  private slideTimer = 0;

  // Landing velocity for camera shake
  lastLandVel = 0;
  justLanded = false;

  // Constants
  readonly GRAVITY = -22;
  readonly WALK_SPEED = 5;
  readonly SPRINT_SPEED = 9.5;
  readonly JUMP_FORCE = 7.5;
  readonly WALL_JUMP_FORCE = 7.0;
  readonly WALL_GRAVITY_MULT = 0.25;
  readonly WALL_RUN_MAX = 2.0;
  readonly HALF_W = 0.35;
  readonly STAND_H = 0.9;
  readonly SLIDE_H = 0.4;
  readonly AIR_CTRL = 0.35;
  readonly COYOTE_TIME = 0.12;
  readonly VAULT_DURATION = 0.35;
  readonly MANTLE_SPEED = 6.0;

  private collision: CollisionWorld;
  private prevGrounded = false;

  constructor(collision: CollisionWorld) {
    this.collision = collision;
  }

  get halfH(): number {
    return this.state === 'sliding' ? this.SLIDE_H : this.STAND_H;
  }

  get speed(): number {
    return new THREE.Vector2(this.velocity.x, this.velocity.z).length();
  }

  update(
    dt: number,
    input: InputState,
    forward: THREE.Vector3,
    right: THREE.Vector3,
    consumeJump: () => boolean,
    consumeVault: () => boolean,
    onJump: () => void,
    onLand: (vel: number) => void,
    onSlide: () => void,
    onWallJump: () => void
  ) {
    this.justLanded = false;

    // ---- Vaulting ----
    if (this.state === 'vaulting') {
      this.vaultTimer -= dt;
      if (this.vaultTimer <= 0 || !this.vaultTarget) {
        this.state = 'grounded';
        if (this.vaultTarget) this.position.copy(this.vaultTarget);
        this.vaultTarget = null;
        this.vaultStart = null;
      } else if (this.vaultStart && this.vaultTarget) {
        const t = 1 - this.vaultTimer / this.VAULT_DURATION;
        this.position.lerpVectors(this.vaultStart, this.vaultTarget, t);
        // Arc
        this.position.y += Math.sin(t * Math.PI) * 0.5;
      }
      return;
    }

    // ---- Mantling ----
    if (this.state === 'mantling') {
      this.position.y += this.MANTLE_SPEED * dt;
      if (this.position.y >= this.mantleTargetY) {
        this.position.y = this.mantleTargetY;
        this.state = 'grounded';
        this.velocity.y = 0;
      }
      return;
    }

    const isGrounded = this.state === 'grounded' || this.state === 'sliding';
    const sprintSpeed = input.sprint ? this.SPRINT_SPEED : this.WALK_SPEED;

    // ---- Desired horizontal movement ----
    const wishDir = new THREE.Vector3();
    if (input.forward) wishDir.addScaledVector(forward, 1);
    if (input.back) wishDir.addScaledVector(forward, -1);
    if (input.left) wishDir.addScaledVector(right, -1);
    if (input.right) wishDir.addScaledVector(right, 1);
    if (wishDir.lengthSq() > 0) wishDir.normalize();

    // ---- Coyote time ----
    if (isGrounded) {
      this.coyoteTimer = this.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // ---- Sliding ----
    if (isGrounded && input.slide && this.speed > 2) {
      if (this.state !== 'sliding') {
        this.state = 'sliding';
        this.slideTimer = 1.2;
        onSlide();
      }
    }

    if (this.state === 'sliding') {
      this.slideTimer -= dt;
      // Decelerate
      const frict = 1 - dt * 1.5;
      this.velocity.x *= frict;
      this.velocity.z *= frict;

      if (this.slideTimer <= 0 || this.speed < 1 || !input.slide) {
        // Check headroom before standing
        const headCheck = this.collision.isGrounded(
          new THREE.Vector3(this.position.x, this.position.y + 1.3, this.position.z), this.HALF_W
        );
        if (!headCheck) this.state = 'grounded';
      }

      // Can jump out of slide
      if (consumeJump() && this.coyoteTimer > 0) {
        this.velocity.y = this.JUMP_FORCE;
        this.state = 'air';
        this.coyoteTimer = 0;
        onJump();
      }

      this.applyGravity(dt);
      this.moveAndCollide(dt);
      return;
    }

    // ---- Wall running ----
    if (!isGrounded && this.state !== 'wallrun') {
      const wr = this.collision.checkWallRun(this.position, forward, this.HALF_W, this.halfH);
      if (wr.side && this.speed > 4 && this.wallRunTimer <= 0) {
        this.state = 'wallrun';
        this.wallRunSide = wr.side;
        this.wallRunTimer = 1.5;
        this.velocity.y = Math.max(this.velocity.y, 1.0);
      }
    }

    if (this.state === 'wallrun') {
      this.wallRunTimer -= dt;
      const wr = this.collision.checkWallRun(this.position, forward, this.HALF_W, this.halfH);

      if (wr.side === null || this.wallRunTimer <= 0) {
        this.state = 'air';
        this.wallRunSide = null;
      } else {
        // Reduced gravity
        this.velocity.y += this.GRAVITY * this.WALL_GRAVITY_MULT * dt;
        this.velocity.y = Math.max(this.velocity.y, -4);

        // Move along wall
        const wallFwd = new THREE.Vector3().crossVectors(wr.wallNormal, new THREE.Vector3(0, 1, 0)).normalize();
        const fwdDot = forward.dot(wallFwd);
        const wallSpeed = Math.max(this.speed, 5);
        this.velocity.x = wallFwd.x * wallSpeed * Math.sign(fwdDot);
        this.velocity.z = wallFwd.z * wallSpeed * Math.sign(fwdDot);

        // Wall jump
        if (consumeJump()) {
          const jumpDir = wr.wallNormal.clone().multiplyScalar(5);
          this.velocity.x = jumpDir.x;
          this.velocity.z = jumpDir.z;
          this.velocity.y = this.WALL_JUMP_FORCE;
          this.state = 'air';
          this.wallRunSide = null;
          this.wallRunTimer = 0.3; // cooldown
          onWallJump();
        }

        this.moveAndCollide(dt);
        return;
      }
    } else {
      this.wallRunSide = null;
    }

    // ---- Normal grounded / air movement ----
    if (isGrounded) {
      const accel = 20;
      const decel = 15;
      const target = wishDir.clone().multiplyScalar(sprintSpeed);

      this.velocity.x += (target.x - this.velocity.x) * Math.min(1, accel * dt);
      this.velocity.z += (target.z - this.velocity.z) * Math.min(1, accel * dt);

      if (wishDir.lengthSq() === 0) {
        this.velocity.x *= (1 - Math.min(1, decel * dt));
        this.velocity.z *= (1 - Math.min(1, decel * dt));
      }

      // Jump
      if (consumeJump() || (input.jumpBuffered && this.coyoteTimer > 0)) {
        this.velocity.y = this.JUMP_FORCE;
        this.state = 'air';
        this.coyoteTimer = 0;
        onJump();
      }
    } else {
      // Air control
      const airAccel = this.SPRINT_SPEED * this.AIR_CTRL;
      this.velocity.x += wishDir.x * airAccel * dt;
      this.velocity.z += wishDir.z * airAccel * dt;

      // Clamp horizontal air speed
      const hSpeed = new THREE.Vector2(this.velocity.x, this.velocity.z).length();
      if (hSpeed > this.SPRINT_SPEED * 1.2) {
        const scale = (this.SPRINT_SPEED * 1.2) / hSpeed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    }

    // ---- Vault ----
    if (isGrounded || this.coyoteTimer > 0) {
      if (consumeVault()) {
        const target = this.collision.findVaultTarget(this.position, forward, this.HALF_W);
        if (target) {
          const endPos = this.position.clone().addScaledVector(forward, 1.8);
          endPos.y = target.aabb.max.y;
          this.vaultStart = this.position.clone();
          this.vaultTarget = endPos;
          this.vaultTimer = this.VAULT_DURATION;
          this.state = 'vaulting';
          return;
        }
        // Try ledge mantle
        const ledgeY = this.collision.findLedge(this.position, forward, this.HALF_W);
        if (ledgeY !== null) {
          this.mantleTargetY = ledgeY;
          this.state = 'mantling';
          this.velocity.set(
            forward.x * 2,
            0,
            forward.z * 2
          );
          return;
        }
      }
    }

    this.applyGravity(dt);
    this.moveAndCollide(dt);
  }

  private applyGravity(dt: number) {
    if (this.state !== 'grounded' && this.state !== 'sliding') {
      this.velocity.y += this.GRAVITY * dt;
      this.velocity.y = Math.max(this.velocity.y, -30);
    }
  }

  private moveAndCollide(dt: number) {
    const delta = this.velocity.clone().multiplyScalar(dt);
    const result = this.collision.sweepAABB(this.position, this.HALF_W, this.halfH, delta);

    const wasGrounded = this.prevGrounded;
    const nowGrounded = result.grounded;
    this.prevGrounded = nowGrounded;

    if (nowGrounded) {
      if (this.state === 'air' || (!wasGrounded && nowGrounded)) {
        this.justLanded = true;
        this.lastLandVel = Math.abs(this.velocity.y);
        this.state = 'grounded';
      }
      this.velocity.y = 0;
    } else if (this.state === 'grounded') {
      this.state = 'air';
    }

    if (result.hitCeiling) {
      this.velocity.y = Math.min(0, this.velocity.y);
    }

    if (result.wallNormal && this.state !== 'wallrun') {
      // Cancel velocity into wall
      const dot = this.velocity.dot(result.wallNormal);
      if (dot < 0) {
        this.velocity.addScaledVector(result.wallNormal, -dot);
      }
    }

    this.position.copy(result.pos);
  }

  respawn(pos: THREE.Vector3, rot: number) {
    this.position.copy(pos);
    this.position.y += 0.5;
    this.velocity.set(0, 0, 0);
    this.state = 'air';
    this.wallRunSide = null;
    this.wallRunTimer = 0;
    this.coyoteTimer = 0;
  }
}
