import * as THREE from 'three';
import { CollisionWorld, Box } from '../world/CollisionWorld';
import { Input } from './Input';
import { AudioManager } from '../audio/AudioManager';

export type PlayerState = 'ground' | 'air' | 'wallrun' | 'slide';

export class PlayerController {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = 0;   // around Y
  pitch = 0; // around X

  radius = 0.4;
  standHeight = 1.8;
  slideHeight = 1.0;
  eyeOffsetStand = 1.65;
  eyeOffsetSlide = 0.8;
  curHeight = 1.8;
  curEye = 1.65;

  state: PlayerState = 'air';
  grounded = false;
  coyote = 0;      // time since leaving ground
  jumpHoldTime = 0;
  jumping = false;

  // Movement tuning
  maxWalk = 5.5;
  maxSprint = 10.5;
  accelGround = 60;
  accelAir = 18;
  friction = 10;
  gravity = -28;
  jumpVel = 9.3;
  jumpSustain = 40;    // extra up accel while holding
  jumpSustainMaxT = 0.18;

  // Wall run
  wallRunTime = 0;
  wallRunMax = 1.3;
  wallSide: 'left' | 'right' | null = null;
  wallNormal = new THREE.Vector3();
  lastWallBox: Box | null = null;
  wallRunCooldown = 0;

  // Slide
  slideTime = 0;
  slideMaxT = 1.4;
  slideBoost = 3.5;

  // Vault
  vaultTime = 0;
  vaultDuration = 0.28;
  vaultFrom = new THREE.Vector3();
  vaultTo = new THREE.Vector3();

  // Camera FX
  headBobPhase = 0;
  landingKick = 0;   // extra downward camera offset
  cameraRoll = 0;    // z-roll
  wallTilt = 0;      // tilt toward wall
  fovBase = 78;
  fovBoost = 0;

  // Body (hands)
  armGroup = new THREE.Group();

  cameraMotionScale = 1;

  constructor(private world: CollisionWorld, private input: Input, private audio: AudioManager) {
    this.buildHands();
  }

  private buildHands() {
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xf0f3f6, roughness: 0.6 });
    const matGlove = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 });
    for (const sign of [-1, 1]) {
      const arm = new THREE.Group();
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.38), matSkin);
      forearm.position.set(sign * 0.18, -0.32, -0.42);
      forearm.rotation.x = -0.25;
      arm.add(forearm);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.14), matGlove);
      hand.position.set(sign * 0.18, -0.4, -0.65);
      hand.rotation.x = -0.2;
      arm.add(hand);
      arm.userData.sign = sign;
      arm.userData.base = { x: sign * 0.0, y: 0, z: 0 };
      this.armGroup.add(arm);
    }
  }

  spawn(pos: THREE.Vector3, yaw: number) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.state = 'air';
    this.wallRunTime = 0;
    this.slideTime = 0;
    this.vaultTime = 0;
    this.jumping = false;
    this.landingKick = 0;
    this.cameraRoll = 0;
    this.wallTilt = 0;
    this.curHeight = this.standHeight;
    this.curEye = this.eyeOffsetStand;
    this.fovBoost = 0;
  }

  getEyePos(out: THREE.Vector3) {
    out.copy(this.pos);
    out.y += this.curEye - this.landingKick;
  }

  forwardVec(out: THREE.Vector3) {
    out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }
  rightVec(out: THREE.Vector3) {
    out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  update(dt: number) {
    // Mouse look
    const m = this.input.consumeMouse();
    this.yaw -= m.dx;
    this.pitch -= m.dy;
    this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));

    this.input.tickBuffer(dt);
    if (this.wallRunCooldown > 0) this.wallRunCooldown -= dt;

    // If vaulting, lerp through animation
    if (this.vaultTime > 0) {
      this.vaultTime -= dt;
      const t = 1 - Math.max(0, this.vaultTime / this.vaultDuration);
      this.pos.lerpVectors(this.vaultFrom, this.vaultTo, t);
      this.vel.set(0, 0, 0);
      if (this.vaultTime <= 0) {
        this.pos.copy(this.vaultTo);
        // Keep forward momentum
        const fwd = new THREE.Vector3();
        this.forwardVec(fwd);
        this.vel.copy(fwd).multiplyScalar(this.maxSprint * 0.9);
        this.vel.y = 0;
      }
      this.applyCameraFx(dt, 0);
      return;
    }

    // Decide input
    const fwd = new THREE.Vector3(); this.forwardVec(fwd);
    const right = new THREE.Vector3(); this.rightVec(right);
    let moveInput = new THREE.Vector3();
    if (this.input.isDown('KeyW')) moveInput.add(fwd);
    if (this.input.isDown('KeyS')) moveInput.sub(fwd);
    if (this.input.isDown('KeyD')) moveInput.add(right);
    if (this.input.isDown('KeyA')) moveInput.sub(right);
    const hasInput = moveInput.lengthSq() > 0.01;
    if (hasInput) moveInput.normalize();

    const sprint = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    const wantSlide = this.input.isDown('ControlLeft') || this.input.isDown('ControlRight') || this.input.isDown('KeyC');

    // --- Slide entry / exit ---
    if (this.state === 'ground' && wantSlide && this.slideTime <= 0) {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (horizSpeed > this.maxWalk) {
        this.slideTime = this.slideMaxT;
        // boost in current horizontal direction
        const dir = new THREE.Vector3(this.vel.x, 0, this.vel.z).normalize();
        this.vel.x = dir.x * (horizSpeed + this.slideBoost);
        this.vel.z = dir.z * (horizSpeed + this.slideBoost);
        this.audio.slide();
        this.state = 'slide';
      }
    }
    if (this.state === 'slide') {
      this.slideTime -= dt;
      // Slow down due to friction
      const fr = 3.5;
      this.vel.x -= this.vel.x * fr * dt;
      this.vel.z -= this.vel.z * fr * dt;
      // Exit slide
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (this.slideTime <= 0 || (!wantSlide && horizSpeed < this.maxWalk)) {
        // Only exit if headroom
        if (this.hasHeadroom(this.standHeight)) {
          this.state = 'ground';
          this.slideTime = 0;
        } else {
          this.slideTime = Math.max(this.slideTime, 0.05);
        }
      }
    }

    // --- Jump input ---
    const wantJump = this.input.consumeJumpBuffer();

    // --- Wall run detection ---
    if (this.state === 'air' && this.wallRunCooldown <= 0) {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (horizSpeed > 4.5 && hasInput) {
        const wr = this.world.findWallRun(this.pos, fwd, this.radius);
        if (wr && wr.box !== this.lastWallBox) {
          this.state = 'wallrun';
          this.wallRunTime = this.wallRunMax;
          this.wallSide = wr.side;
          this.wallNormal.copy(wr.normal);
          this.lastWallBox = wr.box;
          this.vel.y = Math.max(this.vel.y, 1.0);
          this.audio.jump();
        }
      }
    }

    if (this.state === 'wallrun') {
      this.wallRunTime -= dt;
      // Move along the wall in the forward direction (projected tangent to wall)
      const along = new THREE.Vector3().crossVectors(this.wallNormal, new THREE.Vector3(0, 1, 0));
      // Make "along" point roughly in player's forward
      if (along.dot(fwd) < 0) along.multiplyScalar(-1);
      const target = along.multiplyScalar(this.maxSprint * 0.95);
      this.vel.x = target.x;
      this.vel.z = target.z;
      // Reduced gravity
      this.vel.y += this.gravity * 0.18 * dt;
      // Small camera tilt toward wall
      const targetTilt = this.wallSide === 'right' ? -0.22 : 0.22;
      this.wallTilt += (targetTilt - this.wallTilt) * Math.min(1, dt * 12);

      // Still check wall presence
      const wr = this.world.findWallRun(this.pos, fwd, this.radius);
      if (!wr || wr.box !== this.lastWallBox) {
        this.exitWallRun();
      }
      if (this.wallRunTime <= 0) this.exitWallRun();

      if (wantJump) {
        // Jump away from wall
        const away = this.wallNormal.clone().multiplyScalar(6);
        const up = new THREE.Vector3(0, this.jumpVel * 0.95, 0);
        this.vel.x = away.x + this.vel.x * 0.6;
        this.vel.z = away.z + this.vel.z * 0.6;
        this.vel.y = up.y;
        this.exitWallRun();
        this.jumping = true;
        this.jumpHoldTime = 0;
        this.audio.jump();
      }
    } else {
      this.wallTilt += (0 - this.wallTilt) * Math.min(1, dt * 8);
    }

    // --- Vaulting ---
    if (this.input.consumeVault() || (this.vaultTime <= 0 && wantJump && this.state === 'ground' && hasInput)) {
      const vbox = this.world.findVault(this.pos, fwd);
      if (vbox && this.vaultTime <= 0) {
        this.vaultTime = this.vaultDuration;
        this.vaultFrom.copy(this.pos);
        this.vaultTo.copy(this.pos).addScaledVector(fwd, 1.6);
        this.vaultTo.y = vbox.max.y + 0.02;
        this.audio.jump();
      }
    }

    // --- Horizontal movement (ground/air) ---
    if (this.state !== 'wallrun' && this.state !== 'slide') {
      const maxSpeed = sprint && this.state === 'ground' ? this.maxSprint : (this.state === 'ground' ? this.maxWalk : this.maxSprint);
      const accel = this.state === 'ground' ? this.accelGround : this.accelAir;
      if (hasInput) {
        this.vel.x += moveInput.x * accel * dt;
        this.vel.z += moveInput.z * accel * dt;
        // Clamp horizontal to maxSpeed when on ground; air lets momentum exceed
        if (this.state === 'ground') {
          const hs = Math.hypot(this.vel.x, this.vel.z);
          if (hs > maxSpeed) {
            const s = maxSpeed / hs;
            this.vel.x *= s;
            this.vel.z *= s;
          }
        }
      } else if (this.state === 'ground') {
        // Friction
        const fr = this.friction;
        this.vel.x -= this.vel.x * fr * dt;
        this.vel.z -= this.vel.z * fr * dt;
      }
    } else if (this.state === 'slide') {
      // Minor steering in slide
      if (hasInput) {
        this.vel.x += moveInput.x * 6 * dt;
        this.vel.z += moveInput.z * 6 * dt;
      }
    }

    // --- Jumping ---
    if (wantJump && (this.state === 'ground' || this.coyote < 0.12)) {
      // Slide jump: convert boost to forward
      this.vel.y = this.jumpVel;
      this.jumping = true;
      this.jumpHoldTime = 0;
      this.state = 'air';
      this.coyote = 1;
      if (this.slideTime > 0) this.slideTime = 0;
      this.audio.jump();
    }
    if (this.jumping && (this.input.isDown('Space')) && this.jumpHoldTime < this.jumpSustainMaxT && this.vel.y > 0) {
      this.vel.y += this.jumpSustain * dt;
      this.jumpHoldTime += dt;
    } else {
      this.jumping = false;
    }

    // --- Ledge mantle ---
    if (this.state === 'air' && this.vel.y < 1 && hasInput) {
      const ledgeY = this.world.findLedge(this.pos, fwd, this.standHeight);
      if (ledgeY !== null && ledgeY - this.pos.y > 0.6 && ledgeY - this.pos.y < this.standHeight + 0.2) {
        this.vaultTime = 0.32;
        this.vaultDuration = 0.32;
        this.vaultFrom.copy(this.pos);
        this.vaultTo.copy(this.pos).addScaledVector(fwd, 1.0);
        this.vaultTo.y = ledgeY + 0.02;
      }
    }

    // --- Apply gravity ---
    if (this.state !== 'wallrun') {
      this.vel.y += this.gravity * dt;
      if (this.vel.y < -40) this.vel.y = -40;
    }

    // --- Integrate ---
    const prevY = this.pos.y;
    const prevGrounded = this.grounded;
    this.pos.addScaledVector(this.vel, dt);

    // --- Target height (slide / stand) ---
    const targetH = (this.state === 'slide') ? this.slideHeight : this.standHeight;
    this.curHeight += (targetH - this.curHeight) * Math.min(1, dt * 14);
    const targetEye = (this.state === 'slide') ? this.eyeOffsetSlide : this.eyeOffsetStand;
    this.curEye += (targetEye - this.curEye) * Math.min(1, dt * 14);

    // --- Collision resolve ---
    const r = this.world.resolve(this.pos, this.radius, this.curHeight);
    this.pos.copy(r.pos);

    const wasAir = this.state === 'air';
    if (r.grounded) {
      if (this.state === 'air') {
        // Landing
        const impact = Math.max(0, -this.vel.y);
        this.landingKick = Math.min(0.35, impact * 0.015);
        if (impact > 3) this.audio.land(impact);
        this.state = this.slideTime > 0 ? 'slide' : 'ground';
      }
      if (this.vel.y < 0) this.vel.y = 0;
      this.coyote = 0;
      this.grounded = true;
      this.lastWallBox = null; // reset wall history
    } else {
      this.grounded = false;
      if (this.state === 'ground' || this.state === 'slide') {
        this.state = 'air';
      }
      this.coyote += dt;
    }

    if (r.hitWall && this.state !== 'wallrun') {
      // Zero velocity into wall
      if (r.wallNormal) {
        const v2 = new THREE.Vector3(this.vel.x, 0, this.vel.z);
        const into = v2.dot(r.wallNormal);
        if (into < 0) {
          this.vel.x -= r.wallNormal.x * into;
          this.vel.z -= r.wallNormal.z * into;
        }
      }
    }
    if (r.ceilingHit && this.vel.y > 0) this.vel.y = 0;

    this.applyCameraFx(dt, Math.hypot(this.vel.x, this.vel.z));

    // Landing kick easing
    this.landingKick *= Math.max(0, 1 - dt * 7);
  }

  private exitWallRun() {
    this.state = 'air';
    this.wallRunTime = 0;
    this.wallSide = null;
    this.wallRunCooldown = 0.35;
  }

  private hasHeadroom(h: number): boolean {
    // Probe current position with full height — if ceiling would hit, no room.
    const probe = this.pos.clone();
    const r = this.world.resolve(probe, this.radius, h);
    return !r.ceilingHit;
  }

  private applyCameraFx(dt: number, horizSpeed: number) {
    const speedT = Math.max(0, Math.min(1, horizSpeed / this.maxSprint));
    // FOV boost
    const targetBoost = speedT * 14 + (this.state === 'wallrun' ? 6 : 0);
    this.fovBoost += (targetBoost - this.fovBoost) * Math.min(1, dt * 6);

    // Head bob (driven by speed on ground)
    if (this.state === 'ground' && horizSpeed > 0.5) {
      this.headBobPhase += dt * (6 + speedT * 8);
    }

    // Strafe roll
    const rightVec = new THREE.Vector3(); this.rightVec(rightVec);
    const strafe = new THREE.Vector3(this.vel.x, 0, this.vel.z).dot(rightVec);
    const targetRoll = -strafe * 0.012 * this.cameraMotionScale;
    this.cameraRoll += (targetRoll - this.cameraRoll) * Math.min(1, dt * 7);

    // Hand bob
    for (const arm of this.armGroup.children) {
      const sign = arm.userData.sign as number;
      const bob = Math.sin(this.headBobPhase) * 0.04 * speedT * this.cameraMotionScale;
      arm.position.y = -bob * sign;
      arm.position.x = Math.cos(this.headBobPhase) * 0.02 * speedT * sign * this.cameraMotionScale;
    }
  }

  getHeadBobOffset(): number {
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.state !== 'ground' || speed < 0.5) return 0;
    const amt = Math.min(1, speed / this.maxSprint);
    return Math.sin(this.headBobPhase * 2) * 0.05 * amt * this.cameraMotionScale;
  }
}
