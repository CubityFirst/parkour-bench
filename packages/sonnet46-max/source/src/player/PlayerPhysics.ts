import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { InputState } from './PlayerController';
import { FirstPersonCamera } from './FirstPersonCamera';
import { AudioManager } from '../audio/AudioManager';

export type MoveState = 'grounded' | 'airborne' | 'sliding' | 'wallrun' | 'vaulting' | 'mantling';

const GRAVITY = -22;
const WALK_SPEED = 5;
const SPRINT_SPEED = 10;
const JUMP_FORCE = 7.5;
const AIR_CONTROL = 0.3;
const GROUND_FRICTION = 0.85;
const SLIDE_FRICTION = 0.97;
const SLIDE_BOOST = 1.4;
const WALL_RUN_GRAVITY = 0;   // zero gravity while on wall (player stays at height)
const WALL_RUN_MAX_TIME = 2.0;
const COYOTE_TIME = 0.12;
const HALF_W = 0.3;
const STAND_H = 0.9;  // half-height standing
const SLIDE_H = 0.4;  // half-height sliding
const MANTLE_REACH = 0.8;

export class PlayerPhysics {
  pos: THREE.Vector3 = new THREE.Vector3(0, 2, 0);
  vel: THREE.Vector3 = new THREE.Vector3();
  moveState: MoveState = 'airborne';
  eyeHeight = 1.6;

  private onGround = false;
  private coyoteTimer = 0;
  private wallRunTimer = 0;
  private wallDir: THREE.Vector3 | null = null;
  private slideTimer = 0;
  private vaultTimer = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();
  private mantleTimer = 0;
  private mantleEnd = new THREE.Vector3();
  private currentHalfH = STAND_H;
  private prevVelY = 0;
  private wallRunSide = 0;

  constructor(
    private collision: CollisionWorld,
    private audio: AudioManager
  ) {}

  respawn(spawnPos: THREE.Vector3) {
    this.pos.copy(spawnPos);
    this.vel.set(0, 0, 0);
    this.moveState = 'airborne';
    this.onGround = false;
    this.coyoteTimer = 0;
    this.wallRunTimer = 0;
    this.wallDir = null;
    this.slideTimer = 0;
    this.vaultTimer = 0;
    this.mantleTimer = 0;
    this.currentHalfH = STAND_H;
    this.wallRunSide = 0;
  }

  get speed2D() {
    return Math.sqrt(this.vel.x * this.vel.x + this.vel.z * this.vel.z);
  }

  update(
    input: InputState,
    cam: FirstPersonCamera,
    dt: number
  ): { landed: boolean; hardLand: boolean } {
    let landed = false;
    let hardLand = false;

    // ── Vaulting ──────────────────────────────────────────────────────────
    if (this.moveState === 'vaulting') {
      this.vaultTimer += dt * 3.5;
      if (this.vaultTimer >= 1) {
        this.vaultTimer = 1;
        this.pos.copy(this.vaultEnd);
        this.vel.set(this.vel.x, 0, this.vel.z);
        this.moveState = 'airborne';
      } else {
        this.pos.lerpVectors(this.vaultStart, this.vaultEnd, this.easeInOut(this.vaultTimer));
      }
      return { landed, hardLand };
    }

    // ── Mantling ──────────────────────────────────────────────────────────
    if (this.moveState === 'mantling') {
      this.mantleTimer += dt * 4;
      if (this.mantleTimer >= 1) {
        this.pos.copy(this.mantleEnd);
        this.vel.set(0, 0, 0);
        this.moveState = 'grounded';
        this.onGround = true;
      } else {
        this.pos.lerpVectors(this.pos, this.mantleEnd, 0.2);
      }
      return { landed, hardLand };
    }

    const wasOnGround = this.onGround;
    this.prevVelY = this.vel.y;

    // ── Desired move direction ────────────────────────────────────────────
    const fwd = cam.getForwardDir();
    const right = cam.getRightDir();
    const moveDir = new THREE.Vector3();
    if (input.forward)  moveDir.addScaledVector(fwd, 1);
    if (input.backward) moveDir.addScaledVector(fwd, -1);
    if (input.right)    moveDir.addScaledVector(right, 1);
    if (input.left)     moveDir.addScaledVector(right, -1);
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    const targetSpeed = input.sprint ? SPRINT_SPEED : WALK_SPEED;

    // ── Sliding ───────────────────────────────────────────────────────────
    if (this.moveState === 'sliding') {
      this.slideTimer += dt;
      this.vel.x *= SLIDE_FRICTION;
      this.vel.z *= SLIDE_FRICTION;
      this.currentHalfH = THREE.MathUtils.lerp(this.currentHalfH, SLIDE_H, 0.25);
      this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, 0.6, 0.2);

      if (this.speed2D < 2 || !input.slide || !this.onGround) {
        const floorAbove = this.collision.floorBelow(this.pos.x, this.pos.z, this.pos.y + 2.5);
        const headroom = floorAbove ? floorAbove - this.pos.y : 10;
        if (headroom > 1.6 || !input.slide) {
          this.moveState = this.onGround ? 'grounded' : 'airborne';
        }
      }
      if (input.jumpJustPressed && this.onGround) {
        input.jumpJustPressed = false;
        this.vel.y = JUMP_FORCE * 0.9;
        this.moveState = 'airborne';
        this.audio.jump();
      }
    }
    // ── Wall running ──────────────────────────────────────────────────────
    else if (this.moveState === 'wallrun') {
      this.wallRunTimer += dt;
      this.vel.y = THREE.MathUtils.lerp(this.vel.y, WALL_RUN_GRAVITY, 0.08);

      // Compute axis along the wall (perpendicular to wall normal, horizontal)
      const wd = this.wallDir ?? new THREE.Vector3(1, 0, 0);
      // Along-wall direction: rotate normal 90° around Y
      const along = new THREE.Vector3(-wd.z, 0, wd.x);
      // Pick direction the player is moving (use camera forward if strafing)
      const camFwd = cam.getForwardDir();
      const dot = camFwd.dot(along);
      const wallSpeed = SPRINT_SPEED * 0.9;
      const dir = Math.sign(dot !== 0 ? dot : 1);
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, along.x * wallSpeed * dir, 0.18);
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, along.z * wallSpeed * dir, 0.18);

      cam.setWallRun(this.wallRunSide);

      const wallEndReached = this.wallRunTimer > WALL_RUN_MAX_TIME || this.onGround;
      if (wallEndReached) {
        this.moveState = 'airborne';
        this.wallRunTimer = 0;
        this.wallDir = null;
        cam.setWallRun(0);
      }
      if (input.jumpJustPressed) {
        input.jumpJustPressed = false;
        const awayDir = this.wallDir ? this.wallDir.clone() : new THREE.Vector3();
        this.vel.x = awayDir.x * 5 + camFwd.x * 4;
        this.vel.z = awayDir.z * 5 + camFwd.z * 4;
        this.vel.y = JUMP_FORCE * 0.95;
        this.moveState = 'airborne';
        this.wallRunTimer = 0;
        this.wallDir = null;
        cam.setWallRun(0);
        this.audio.jump();
      }
    }
    // ── Grounded ──────────────────────────────────────────────────────────
    else if (this.onGround || this.coyoteTimer > 0) {
      this.moveState = 'grounded';
      this.currentHalfH = THREE.MathUtils.lerp(this.currentHalfH, STAND_H, 0.2);
      this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, 1.6, 0.15);

      // Start slide
      if (input.slide && this.speed2D > 4) {
        this.moveState = 'sliding';
        this.slideTimer = 0;
        const boostDir = new THREE.Vector3(this.vel.x, 0, this.vel.z).normalize();
        this.vel.x += boostDir.x * SLIDE_BOOST;
        this.vel.z += boostDir.z * SLIDE_BOOST;
        this.audio.slide();
      } else {
        // Accelerate
        this.vel.x = THREE.MathUtils.lerp(this.vel.x, moveDir.x * targetSpeed, 0.25);
        this.vel.z = THREE.MathUtils.lerp(this.vel.z, moveDir.z * targetSpeed, 0.25);
      }

      if (input.jumpJustPressed) {
        input.jumpJustPressed = false;
        this.vel.y = JUMP_FORCE;
        this.coyoteTimer = 0;
        this.onGround = false;
        this.moveState = 'airborne';
        this.audio.jump();
      }
    }
    // ── Airborne ──────────────────────────────────────────────────────────
    else {
      this.moveState = 'airborne';
      this.currentHalfH = THREE.MathUtils.lerp(this.currentHalfH, STAND_H, 0.1);
      this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, 1.6, 0.08);

      this.vel.x += moveDir.x * targetSpeed * AIR_CONTROL * dt * 10;
      this.vel.z += moveDir.z * targetSpeed * AIR_CONTROL * dt * 10;
      const hsp = Math.sqrt(this.vel.x * this.vel.x + this.vel.z * this.vel.z);
      const maxAir = Math.max(this.speed2D, targetSpeed);
      if (hsp > maxAir) {
        this.vel.x = (this.vel.x / hsp) * maxAir;
        this.vel.z = (this.vel.z / hsp) * maxAir;
      }
    }

    // ── Gravity ───────────────────────────────────────────────────────────
    if (this.moveState !== 'wallrun') {
      this.vel.y += GRAVITY * dt;
    }
    this.vel.y = Math.max(this.vel.y, -40);

    // ── Collision ─────────────────────────────────────────────────────────
    const result = this.collision.resolveAABB(this.pos, this.vel, HALF_W, this.currentHalfH, dt);
    this.pos.copy(result.pos);
    this.vel.copy(result.vel);

    // ── Ground detection ──────────────────────────────────────────────────
    this.onGround = result.onGround;
    if (this.onGround) {
      if (!wasOnGround && this.prevVelY < -1) {
        landed = true;
        hardLand = this.prevVelY < -8;
        cam.triggerLand(hardLand);
      }
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // ── Wall-run detection ───────────────────────────────────────────────
    const msAfter = this.moveState as MoveState;
    if (!this.onGround && msAfter !== 'wallrun' && msAfter !== 'vaulting' && msAfter !== 'mantling' && this.speed2D > 4 && this.wallRunTimer === 0) {
      const nearby = this.collision.findNearbyWall(this.pos, HALF_W, this.currentHalfH);
      if (nearby) {
        this.moveState = 'wallrun';
        this.wallDir = nearby.normal;
        this.wallRunSide = nearby.side;
        this.vel.y = Math.max(this.vel.y, 1.0); // small upward boost
        this.audio.wallRun();
      }
    }
    if (this.onGround) {
      this.wallRunTimer = 0;
    }

    // ── Vault check ───────────────────────────────────────────────────────
    const ms = this.moveState as MoveState;
    if (input.vault && ms !== 'vaulting' && ms !== 'mantling') {
      const vTarget = this.collision.findVaultable(this.pos, fwd, HALF_W);
      if (vTarget) {
        this.vaultStart.copy(this.pos);
        this.vaultEnd.set(
          this.pos.x + fwd.x * 1.4,
          vTarget.max.y,
          this.pos.z + fwd.z * 1.4
        );
        this.vaultTimer = 0;
        this.moveState = 'vaulting';
        this.vel.set(0, 0, 0);
        cam.triggerVault();
        this.audio.jump();
      }
    }

    // ── Footstep audio ───────────────────────────────────────────────────
    this.audio.updateFootsteps(dt, this.onGround, this.speed2D);
    if (this.speed2D > 7) this.audio.wind(this.speed2D);

    // ── Strafing value for camera roll ────────────────────────────────────
    const strafeDot = this.vel.dot(cam.getRightDir());
    cam.update(this.pos, this.eyeHeight, dt, this.speed2D, this.onGround, strafeDot, false);

    return { landed, hardLand };
  }

  private easeInOut(t: number) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  isFalling(): boolean {
    return !this.onGround && this.pos.y < -15;
  }
}
