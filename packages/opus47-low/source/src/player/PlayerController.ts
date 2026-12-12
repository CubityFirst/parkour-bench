import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';

export interface Input {
  forward: number; // -1..1
  right: number;   // -1..1
  jumpHeld: boolean;
  jumpPressed: boolean;
  sprint: boolean;
  slideHeld: boolean;
  vaultPressed: boolean;
}

export interface CameraFx {
  roll: number;      // radians
  bobOffset: number; // meters
  landingKick: number; // meters (negative = down)
  wallTilt: number;  // radians
  fovBoost: number;  // additive degrees
}

const STAND_HALF_H = 0.9;
const CROUCH_HALF_H = 0.55;
const RADIUS = 0.35;

export class PlayerController {
  pos = new THREE.Vector3(0, 10, 0);
  vel = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  onGround = false;
  halfHeight = STAND_HALF_H;
  half = new THREE.Vector3(RADIUS, STAND_HALF_H, RADIUS);

  // State flags
  sliding = false;
  slideTimer = 0;
  wallRun: { side: 1 | -1; normal: THREE.Vector3; timer: number } | null = null;
  jumpBuffer = 0;
  coyote = 0;
  jumpHeldTimer = 0;

  // Camera fx
  fx: CameraFx = { roll: 0, bobOffset: 0, landingKick: 0, wallTilt: 0, fovBoost: 0 };
  private bobPhase = 0;
  private lastGroundVelY = 0;
  private stepTimer = 0;

  // Tunables
  readonly moveSpeed = 7.0;
  readonly sprintSpeed = 12.0;
  readonly accelGround = 70;
  readonly accelAir = 18;
  readonly friction = 10;
  readonly gravity = -28;
  readonly jumpVel = 9.5;
  readonly jumpHoldBoost = 22; // additional accel applied while held, time-limited
  readonly maxJumpHold = 0.18;
  readonly slideSpeedBoost = 3.0;
  readonly slideFriction = 3.5;
  readonly slideMax = 1.2;
  readonly wallRunMax = 1.4;
  readonly wallRunGravity = -6;
  readonly wallRunLateral = 11;
  readonly wallJumpImpulse = 7;
  readonly wallJumpUp = 8;

  constructor(public collision: CollisionWorld, public audio: AudioManager) {}

  respawn(pos: THREE.Vector3) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.sliding = false;
    this.slideTimer = 0;
    this.wallRun = null;
    this.halfHeight = STAND_HALF_H;
    this.half.y = STAND_HALF_H;
    this.fx.landingKick = 0;
  }

  addYawPitch(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch -= dy;
    const lim = Math.PI / 2 - 0.05;
    if (this.pitch > lim) this.pitch = lim;
    if (this.pitch < -lim) this.pitch = -lim;
  }

  update(dt: number, input: Input, reducedMotion: boolean) {
    // Orientation vectors (XZ plane for movement).
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Desired horizontal direction
    const wish = new THREE.Vector3()
      .addScaledVector(forward, input.forward)
      .addScaledVector(right, input.right);
    const wishLen = wish.length();
    if (wishLen > 0) wish.multiplyScalar(1 / wishLen);

    const sprint = input.sprint && input.forward > 0.1 && !this.sliding;
    const maxSpeed = sprint ? this.sprintSpeed : this.moveSpeed;

    // --- Vault ---
    if (input.vaultPressed && this.onGround) {
      const b = this.collision.findVault(this.pos, this.half, forward);
      if (b) {
        // Move the player over the obstacle
        const top = b.max.y + this.halfHeight + 0.02;
        this.pos.y = top;
        // Push forward past the obstacle
        const depth = Math.max(b.max.z - b.min.z, b.max.x - b.min.x);
        this.pos.addScaledVector(forward, depth + 0.4);
        this.vel.x = forward.x * Math.max(this.vel.length(), this.sprintSpeed * 0.9);
        this.vel.z = forward.z * Math.max(this.vel.length(), this.sprintSpeed * 0.9);
        this.vel.y = 1.5;
        this.audio.jump();
        if (!reducedMotion) this.fx.landingKick = -0.08;
      }
    }

    // --- Slide trigger ---
    if (input.slideHeld && !this.sliding && this.onGround) {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (horizSpeed > 6) {
        this.sliding = true;
        this.slideTimer = 0;
        this.halfHeight = CROUCH_HALF_H;
        this.half.y = CROUCH_HALF_H;
        // Boost momentum slightly in facing direction
        const dir = new THREE.Vector3(this.vel.x, 0, this.vel.z).normalize();
        this.vel.x += dir.x * this.slideSpeedBoost;
        this.vel.z += dir.z * this.slideSpeedBoost;
        this.audio.slide();
      }
    }

    // --- Slide update ---
    if (this.sliding) {
      this.slideTimer += dt;
      // Friction on XZ
      const h = new THREE.Vector3(this.vel.x, 0, this.vel.z);
      const s = h.length();
      const drop = this.slideFriction * dt;
      const ns = Math.max(0, s - drop);
      if (s > 0) { h.multiplyScalar(ns / s); this.vel.x = h.x; this.vel.z = h.z; }

      const endBySpeed = ns < 3.0;
      const endByTime = this.slideTimer > this.slideMax;
      const released = !input.slideHeld;
      if (endBySpeed || endByTime || released) {
        // Try to stand up — need headroom
        const savedHalf = this.half.y;
        this.half.y = STAND_HALF_H;
        this.halfHeight = STAND_HALF_H;
        // Simple headroom test: look for an overlap now
        let blocked = false;
        for (const b of (this.collision as any).boxes) {
          if (
            this.pos.x - this.half.x < b.max.x && this.pos.x + this.half.x > b.min.x &&
            this.pos.y - this.half.y < b.max.y && this.pos.y + this.half.y > b.min.y &&
            this.pos.z - this.half.z < b.max.z && this.pos.z + this.half.z > b.min.z
          ) { blocked = true; break; }
        }
        if (blocked) { this.half.y = savedHalf; this.halfHeight = savedHalf; }
        else this.sliding = false;
      }
    }

    // --- Wall run ---
    if (!this.onGround && !this.wallRun && this.vel.lengthSq() > 25) {
      const w = this.collision.findWallRun(this.pos, this.half, forward, 0.2);
      if (w) {
        this.wallRun = { side: w.side, normal: w.normal, timer: 0 };
        this.vel.y = Math.max(this.vel.y, 1.5);
        this.audio.jump();
      }
    }
    if (this.wallRun) {
      this.wallRun.timer += dt;
      // Push laterally along the wall in player's forward dir
      const along = forward.clone();
      along.y = 0; along.normalize();
      this.vel.x = along.x * this.wallRunLateral;
      this.vel.z = along.z * this.wallRunLateral;
      // Reduced gravity
      this.vel.y += this.wallRunGravity * dt;
      // Camera tilt toward wall
      const targetTilt = this.wallRun.side * 0.25;
      this.fx.wallTilt = lerp(this.fx.wallTilt, reducedMotion ? 0 : targetTilt, 1 - Math.exp(-10 * dt));

      // Jump off wall
      if (input.jumpPressed) {
        const n = this.wallRun.normal;
        this.vel.x = n.x * this.wallJumpImpulse + along.x * 6;
        this.vel.z = n.z * this.wallJumpImpulse + along.z * 6;
        this.vel.y = this.wallJumpUp;
        this.wallRun = null;
        this.audio.jump();
      } else if (this.wallRun.timer > this.wallRunMax || this.onGround) {
        this.wallRun = null;
      } else {
        // Verify the wall is still beside us
        const still = this.collision.findWallRun(this.pos, this.half, forward, 0.35);
        if (!still) this.wallRun = null;
      }
    } else {
      this.fx.wallTilt = lerp(this.fx.wallTilt, 0, 1 - Math.exp(-10 * dt));
    }

    // --- Horizontal acceleration ---
    if (!this.wallRun) {
      const accel = this.onGround ? this.accelGround : this.accelAir;
      const currentV = new THREE.Vector3(this.vel.x, 0, this.vel.z);
      if (wishLen > 0 && !this.sliding) {
        const targetV = wish.clone().multiplyScalar(maxSpeed);
        const delta = targetV.sub(currentV);
        const deltaLen = delta.length();
        if (deltaLen > 0) {
          const addMag = Math.min(accel * dt, deltaLen);
          delta.multiplyScalar(addMag / deltaLen);
          this.vel.x += delta.x; this.vel.z += delta.z;
        }
      } else if (this.onGround && !this.sliding) {
        // Friction
        const h = new THREE.Vector3(this.vel.x, 0, this.vel.z);
        const s = h.length();
        const drop = this.friction * dt * Math.max(s, 2);
        const ns = Math.max(0, s - drop);
        if (s > 0) { h.multiplyScalar(ns / s); this.vel.x = h.x; this.vel.z = h.z; }
      }
    }

    // --- Jump ---
    if (input.jumpPressed) this.jumpBuffer = 0.12;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.onGround) this.coyote = 0.12; else this.coyote = Math.max(0, this.coyote - dt);

    if (!this.wallRun && this.jumpBuffer > 0 && this.coyote > 0) {
      this.vel.y = this.jumpVel;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpHeldTimer = 0;
      this.audio.jump();
    }

    // Variable jump height
    if (input.jumpHeld && !this.onGround && this.vel.y > 0 && this.jumpHeldTimer < this.maxJumpHold) {
      this.vel.y += this.jumpHoldBoost * dt;
      this.jumpHeldTimer += dt;
    } else {
      this.jumpHeldTimer = this.maxJumpHold;
    }

    // --- Gravity ---
    if (!this.wallRun) {
      this.vel.y += this.gravity * dt;
      if (this.vel.y < -40) this.vel.y = -40;
    }

    // --- Ledge recovery (mantle) ---
    if (!this.onGround && this.vel.y < 1 && input.forward > 0.2) {
      const top = this.collision.findLedge(this.pos, this.half, forward);
      if (top !== null) {
        this.pos.y = top + this.halfHeight + 0.02;
        this.pos.addScaledVector(forward, 0.3);
        this.vel.y = 2.5;
      }
    }

    // --- Collision resolve ---
    const prevVy = this.vel.y;
    const res = this.collision.resolve(this.pos, this.vel, this.half, dt);
    const wasGround = this.onGround;
    this.onGround = res.onGround;

    // Landing fx
    if (this.onGround && !wasGround && this.lastGroundVelY < -8) {
      if (!reducedMotion) this.fx.landingKick = Math.max(-0.25, this.lastGroundVelY * 0.015);
      this.audio.land();
    }
    this.lastGroundVelY = prevVy;

    // --- Camera FX ---
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    // bob
    if (this.onGround && horizSpeed > 0.5 && !this.sliding) {
      const bobRate = 6 + Math.min(10, horizSpeed * 0.6);
      this.bobPhase += dt * bobRate;
      const amp = reducedMotion ? 0 : 0.045 * Math.min(1, horizSpeed / this.sprintSpeed);
      this.fx.bobOffset = Math.sin(this.bobPhase) * amp;
      // footstep audio
      this.stepTimer -= dt * (horizSpeed / 3);
      if (this.stepTimer <= 0) { this.audio.footstep(); this.stepTimer = 0.45; }
    } else {
      this.fx.bobOffset = lerp(this.fx.bobOffset, 0, 1 - Math.exp(-12 * dt));
    }
    // landing kick easing back to 0
    this.fx.landingKick = lerp(this.fx.landingKick, 0, 1 - Math.exp(-8 * dt));
    // strafe roll
    const targetRoll = reducedMotion ? 0 : -input.right * 0.03;
    this.fx.roll = lerp(this.fx.roll, targetRoll, 1 - Math.exp(-10 * dt));
    // fov boost by speed
    const sNorm = Math.min(1, horizSpeed / this.sprintSpeed);
    this.fx.fovBoost = lerp(this.fx.fovBoost, sNorm * 8, 1 - Math.exp(-6 * dt));

    // Wind audio proportional to speed
    this.audio.setWind(Math.max(0, (horizSpeed - 6) / 10));
  }
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
