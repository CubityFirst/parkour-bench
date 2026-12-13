import * as THREE from 'three';
import { CAM, FIXED_DT, MAX_STEPS_PER_FRAME, PHYS } from '../core/constants';
import { clamp, clamp01, degToRad, invLerp, lerp, smoothstep } from '../core/mathUtils';
import type { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem, type WallDetect } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import type { PlayerBody } from './PlayerBody';
import type { AudioManager } from '../audio/AudioManager';
import type { InputState } from '../game/Input';

export enum MoveState {
  Grounded,
  Airborne,
  Sliding,
  WallRunLeft,
  WallRunRight,
  Vaulting,
  Mantling,
}

const COYOTE = PHYS.coyoteTimeMs / 1000;
const JUMP_BUFFER = PHYS.jumpBufferMs / 1000;
const SLIDE_MAX = PHYS.slideMaxDurationMs / 1000;
const WALLRUN_MAX = PHYS.wallRunDurationMs / 1000;
const WALL_COOLDOWN = PHYS.wallReStickCooldownMs / 1000;
const VAULT_DUR = PHYS.vaultDurationMs / 1000;
const MANTLE_DUR = PHYS.mantleDurationMs / 1000;
const PARALLEL_SIN = Math.sin(degToRad(PHYS.wallRunParallelDeg));

/**
 * The player state machine + fixed-timestep movement pipeline. Owns physics,
 * parkour detection, the camera and the body; the render frame interpolates
 * between the last two fixed steps for smoothness.
 */
export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  state: MoveState = MoveState.Grounded;

  // timers (seconds)
  private coyote = 0;
  private jumpBuffer = 0;
  private slideT = 0;
  private wallRunT = 0;
  private wallCooldown = 0;
  private scriptT = 0;

  private jumping = false;
  private grounded = true;
  private wallSide = 0;
  private wallNX = 0;
  private wallNZ = 0;
  private lastWallNX = 0;
  private lastWallNZ = 0;
  private wallJumpChain = 0;
  private launchHorizSpeed = 0;
  private horizSpeed = 0;

  private pendingSlide = false;
  private pendingVault = false;

  private readonly scriptStart = new THREE.Vector3();
  private readonly scriptTarget = new THREE.Vector3();
  private scriptDirX = 0;
  private scriptDirZ = 1;
  private scriptSpeed = 0;

  private readonly prevPos = new THREE.Vector3();
  private prevHeight: number = PHYS.standHeight;
  private acc = 0;
  private distAccum = 0;
  private impactVy = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly body: PlayerBody,
    private readonly audio: AudioManager,
    private readonly fpsCam: FirstPersonCamera,
  ) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
  }

  get camera(): THREE.PerspectiveCamera {
    return this.fpsCam.camera;
  }
  get speed(): number {
    return this.horizSpeed;
  }
  get moveState(): MoveState {
    return this.state;
  }
  get isSliding(): boolean {
    return this.state === MoveState.Sliding;
  }
  get isWallRunning(): boolean {
    return this.state === MoveState.WallRunLeft || this.state === MoveState.WallRunRight;
  }
  get position(): THREE.Vector3 {
    return this.physics.pos;
  }

  /** Full reset to a checkpoint: zeroes velocity and every movement timer. */
  teleportTo(x: number, y: number, z: number, yawDeg: number): void {
    this.physics.reset(x, y, z);
    this.state = MoveState.Grounded;
    this.coyote = COYOTE;
    this.jumpBuffer = 0;
    this.slideT = this.wallRunT = this.wallCooldown = this.scriptT = 0;
    this.jumping = false;
    this.grounded = true;
    this.wallSide = this.wallNX = this.wallNZ = 0;
    this.lastWallNX = this.lastWallNZ = 0;
    this.wallJumpChain = 0;
    this.launchHorizSpeed = 0;
    this.horizSpeed = 0;
    this.pendingSlide = this.pendingVault = false;
    this.acc = 0;
    this.distAccum = 0;
    this.prevPos.copy(this.physics.pos);
    this.prevHeight = this.physics.height;
    this.fpsCam.reset(yawDeg);
  }

  /** Advance one render frame: process input, run fixed steps, drive camera/body/audio. */
  update(frameDt: number, input: InputState): void {
    this.fpsCam.addMouse(input.mouseDX, input.mouseDY);

    if (input.jumpPressed) this.jumpBuffer = JUMP_BUFFER;
    if (input.slidePressed) this.pendingSlide = true;
    if (input.vaultPressed) this.pendingVault = true;

    this.acc += Math.min(frameDt, 0.1);
    let steps = 0;
    while (this.acc >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      this.prevPos.copy(this.physics.pos);
      this.prevHeight = this.physics.height;
      this.fixedStep(FIXED_DT, input);
      this.acc -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) this.acc = 0;

    this.pendingSlide = false;
    this.pendingVault = false;

    // Interpolate render transform between the last two fixed steps.
    const alpha = this.acc / FIXED_DT;
    const cx = lerp(this.prevPos.x, this.physics.pos.x, alpha);
    const cy = lerp(this.prevPos.y, this.physics.pos.y, alpha);
    const cz = lerp(this.prevPos.z, this.physics.pos.z, alpha);
    const feetY = cy - this.physics.height / 2;

    const moving = (input.forward !== 0 || input.strafe !== 0) && this.grounded;
    this.fpsCam.update(frameDt, {
      feetX: cx,
      feetY,
      feetZ: cz,
      speed: this.horizSpeed,
      moving,
      grounded: this.grounded,
      sliding: this.state === MoveState.Sliding,
      wallSide: this.wallSide,
      strafe: input.strafe,
    });

    this.body.update(frameDt, {
      speed: this.horizSpeed,
      grounded: this.grounded,
      sliding: this.state === MoveState.Sliding,
      wallSide: this.wallSide,
      vaulting: this.state === MoveState.Vaulting,
      vaultT: clamp01(this.scriptT / VAULT_DUR),
    });

    this.updateAudio(frameDt, moving);
  }

  private fixedStep(dt: number, input: InputState): void {
    const wasGrounded = this.grounded;

    // 1. timers
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (this.state === MoveState.Sliding) this.slideT += dt;
    if (this.isWallRunning) this.wallRunT += dt;

    // 2. kinematic short-circuit (vault/mantle)
    if (this.state === MoveState.Vaulting || this.state === MoveState.Mantling) {
      this.updateScripted(dt);
      this.horizSpeed = Math.hypot(this.physics.vel.x, this.physics.vel.z);
      return;
    }

    // 3. intent
    const ix = input.strafe;
    const iz = input.forward;
    let wishX = this.fpsCam.rightX * ix + this.fpsCam.forwardX * iz;
    let wishZ = this.fpsCam.rightZ * ix + this.fpsCam.forwardZ * iz;
    const wl = Math.hypot(wishX, wishZ);
    if (wl > 1e-5) {
      wishX /= wl;
      wishZ /= wl;
    }
    const hasInput = ix !== 0 || iz !== 0;
    const wishSpeed = hasInput ? (input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed) : 0;

    const vel = this.physics.vel;
    this.horizSpeed = Math.hypot(vel.x, vel.z);

    // Direction used for vault/mantle probes (where you're going).
    let moveX = this.fpsCam.forwardX;
    let moveZ = this.fpsCam.forwardZ;
    if (this.horizSpeed > 0.5) {
      moveX = vel.x / this.horizSpeed;
      moveZ = vel.z / this.horizSpeed;
    } else if (wl > 1e-5) {
      moveX = wishX;
      moveZ = wishZ;
    }

    // 4. transitions (priority order) — may enter a scripted (vault/mantle) state
    this.handleTransitions(input, wishX, wishZ, wishSpeed, moveX, moveZ);
    const afterTransition = this.state as MoveState;
    if (afterTransition === MoveState.Vaulting || afterTransition === MoveState.Mantling) {
      this.updateScripted(dt);
      this.horizSpeed = Math.hypot(vel.x, vel.z);
      return;
    }

    // 5. horizontal velocity by state
    this.applyHorizontal(dt, input, wishX, wishZ, wishSpeed);

    // 6. vertical velocity
    this.applyVertical(dt, input);
    this.impactVy = vel.y < 0 ? -vel.y : 0;

    // 7-9. integrate + collide
    this.physics.integrate(dt, wasGrounded);

    // 9b. post-collision state resolution
    this.resolveStateAfterIntegrate();
    this.horizSpeed = Math.hypot(vel.x, vel.z);
  }

  private handleTransitions(
    input: InputState,
    wishX: number,
    wishZ: number,
    wishSpeed: number,
    moveX: number,
    moveZ: number,
  ): void {
    const vel = this.physics.vel;

    // A. wall-jump
    if (this.isWallRunning && this.jumpBuffer > 0) {
      const idx = Math.min(this.wallJumpChain, PHYS.wallJumpUpByChain.length - 1);
      vel.y = PHYS.wallJumpUpByChain[idx];
      vel.x += this.wallNX * PHYS.wallJumpOutSpeed;
      vel.z += this.wallNZ * PHYS.wallJumpOutSpeed;
      this.lastWallNX = this.wallNX;
      this.lastWallNZ = this.wallNZ;
      this.wallCooldown = WALL_COOLDOWN;
      this.wallJumpChain++;
      this.jumping = true;
      this.jumpBuffer = 0;
      this.wallSide = 0;
      this.state = MoveState.Airborne;
      this.launchHorizSpeed = Math.hypot(vel.x, vel.z);
      this.audio.walljump();
      return;
    }

    // B. ground / slide jump (coyote + buffer)
    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0) && !this.isWallRunning) {
      vel.y = PHYS.jumpVelocity;
      const cap = this.state === MoveState.Sliding ? PHYS.slideBoostSpeed : PHYS.sprintSpeed;
      const s = Math.hypot(vel.x, vel.z);
      if (s > cap) {
        const k = cap / s;
        vel.x *= k;
        vel.z *= k;
      }
      this.launchHorizSpeed = Math.min(Math.hypot(vel.x, vel.z), cap);
      this.jumping = true;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.grounded = false;
      this.restoreStandHeightIfClear();
      this.state = MoveState.Airborne;
      this.audio.jump();
      return;
    }

    // C. slide-enter
    if (
      this.state === MoveState.Grounded &&
      this.pendingSlide &&
      this.grounded &&
      this.horizSpeed >= PHYS.slideMinSpeed
    ) {
      const s = this.horizSpeed;
      const boosted = Math.min(s + PHYS.slideEntryBoost, PHYS.slideBoostSpeed);
      const k = s > 1e-4 ? boosted / s : 0;
      if (k > 0) {
        vel.x *= k;
        vel.z *= k;
      }
      this.physics.setHeightKeepFeet(PHYS.slideHeight);
      this.state = MoveState.Sliding;
      this.slideT = 0;
      this.audio.slideStart();
      return;
    }

    // D. slide-exit (with forced-crouch when no headroom)
    if (this.state === MoveState.Sliding) {
      const wantEnd =
        this.slideT >= SLIDE_MAX || this.horizSpeed < PHYS.slideMinSpeed || !input.slideHeld;
      if (wantEnd && this.canStandHere()) {
        this.physics.setHeightKeepFeet(PHYS.standHeight);
        this.state = MoveState.Grounded;
        this.audio.slideStop();
      }
      return;
    }

    // E. vault (manual E or auto while sprinting)
    if (
      this.state === MoveState.Grounded &&
      this.grounded &&
      this.horizSpeed >= PHYS.walkSpeed &&
      (this.pendingVault || (input.sprint && this.horizSpeed >= PHYS.sprintSpeed * 0.8))
    ) {
      const det = this.parkour.detectVault(this.physics, moveX, moveZ);
      if (det) {
        this.startVault(det.exitX, det.exitZ, det.topY);
        return;
      }
    }

    // F. wall-run enter
    if (
      this.state === MoveState.Airborne &&
      this.horizSpeed >= PHYS.wallRunMinSpeed &&
      this.wallJumpChain < PHYS.wallJumpChainMax
    ) {
      const w = this.parkour.detectWall(this.physics, this.fpsCam.rightX, this.fpsCam.rightZ);
      if (w && this.wallParallelOk(w) && !this.sameWallOnCooldown(w)) {
        this.enterWallRun(w);
        return;
      }
    }

    // G. mantle (ledge recovery / near-miss catch)
    if (this.state === MoveState.Airborne && vel.y < 3) {
      const dynamic = this.horizSpeed > PHYS.walkSpeed;
      const det = this.parkour.detectMantle(this.physics, moveX, moveZ, dynamic);
      if (det) {
        this.startMantle(det.landX, det.landZ, det.topY);
      }
    }
  }

  private applyHorizontal(
    dt: number,
    input: InputState,
    wishX: number,
    wishZ: number,
    wishSpeed: number,
  ): void {
    const vel = this.physics.vel;
    switch (this.state) {
      case MoveState.Grounded: {
        this.accelerate(wishX, wishZ, wishSpeed, PHYS.groundAccel, dt);
        this.groundFriction(wishSpeed, dt);
        break;
      }
      case MoveState.Airborne: {
        this.accelerate(wishX, wishZ, wishSpeed, PHYS.airAccel, dt);
        const cap = Math.max(this.launchHorizSpeed, PHYS.airSpeedCap);
        const s = Math.hypot(vel.x, vel.z);
        if (s > cap) {
          const k = cap / s;
          vel.x *= k;
          vel.z *= k;
        }
        break;
      }
      case MoveState.Sliding: {
        const s = Math.hypot(vel.x, vel.z);
        if (s > 0) {
          const newS = Math.max(0, s - PHYS.slideFriction * dt);
          const k = newS / s;
          vel.x *= k;
          vel.z *= k;
        }
        if (wishSpeed > 0 && s > 0.05) this.steerHeading(wishX, wishZ, 4, dt);
        break;
      }
      case MoveState.WallRunLeft:
      case MoveState.WallRunRight: {
        const tx = -this.wallNZ;
        const tz = this.wallNX;
        const tdot = vel.x * tx + vel.z * tz;
        const dir = tdot >= 0 ? 1 : -1;
        const tSpeed = Math.abs(tdot);
        vel.x = tx * dir * tSpeed - this.wallNX * PHYS.wallStickSpeed;
        vel.z = tz * dir * tSpeed - this.wallNZ * PHYS.wallStickSpeed;
        break;
      }
    }
  }

  private applyVertical(dt: number, input: InputState): void {
    const vel = this.physics.vel;
    // variable-jump cut
    if (this.jumping && vel.y > PHYS.minJumpVelocity && !input.jumpHeld) {
      vel.y = PHYS.minJumpVelocity;
    }
    if (this.state === MoveState.Grounded || (this.state === MoveState.Sliding && this.grounded)) {
      if (vel.y < 0) vel.y = -2; // gentle stick over steps
    } else if (this.isWallRunning) {
      vel.y -= PHYS.gravity * PHYS.wallRunGravityScale * dt;
    } else {
      vel.y -= PHYS.gravity * dt;
    }
    if (vel.y < -PHYS.maxFallSpeed) vel.y = -PHYS.maxFallSpeed;
    if (vel.y <= 0) this.jumping = false;
  }

  private resolveStateAfterIntegrate(): void {
    const p = this.physics;
    switch (this.state) {
      case MoveState.Airborne: {
        if (p.grounded) this.land();
        break;
      }
      case MoveState.Grounded: {
        if (!p.grounded) {
          this.state = MoveState.Airborne; // step-off; coyote already running
        } else {
          this.coyote = COYOTE;
          this.grounded = true;
        }
        break;
      }
      case MoveState.Sliding: {
        this.grounded = p.grounded;
        break;
      }
      case MoveState.WallRunLeft:
      case MoveState.WallRunRight: {
        if (p.grounded) {
          this.endWallRunToGround();
          break;
        }
        const w = this.parkour.detectWall(this.physics, this.fpsCam.rightX, this.fpsCam.rightZ);
        const sameSide = w && w.side === this.wallSide;
        if (this.wallRunT >= WALLRUN_MAX || this.horizSpeed < PHYS.wallRunMinSpeed || !sameSide) {
          this.detachWallRun();
        } else {
          this.wallNX = w!.nx;
          this.wallNZ = w!.nz;
        }
        break;
      }
    }
    this.grounded =
      this.state === MoveState.Grounded ||
      (this.state === MoveState.Sliding && p.grounded);
  }

  // ---- helpers ---------------------------------------------------------------

  private accelerate(
    wishX: number,
    wishZ: number,
    wishSpeed: number,
    accel: number,
    dt: number,
  ): void {
    if (wishSpeed <= 0) return;
    const vel = this.physics.vel;
    const cur = vel.x * wishX + vel.z * wishZ;
    const add = wishSpeed - cur;
    if (add <= 0) return;
    const a = Math.min(accel * dt, add);
    vel.x += wishX * a;
    vel.z += wishZ * a;
  }

  private groundFriction(wishSpeed: number, dt: number): void {
    const vel = this.physics.vel;
    const s = Math.hypot(vel.x, vel.z);
    if (s <= wishSpeed || s < 1e-5) return; // only bleed overspeed / idle
    const control = Math.max(s, PHYS.stopSpeed);
    let newS = s - control * PHYS.groundFriction * dt;
    if (newS < wishSpeed) newS = wishSpeed;
    if (newS < 0) newS = 0;
    const k = newS / s;
    vel.x *= k;
    vel.z *= k;
  }

  private steerHeading(wishX: number, wishZ: number, maxRate: number, dt: number): void {
    const vel = this.physics.vel;
    const s = Math.hypot(vel.x, vel.z);
    if (s < 1e-4) return;
    const curA = Math.atan2(vel.z, vel.x);
    const tgtA = Math.atan2(wishZ, wishX);
    let d = tgtA - curA;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const step = clamp(d, -maxRate * dt, maxRate * dt);
    const a = curA + step;
    vel.x = Math.cos(a) * s;
    vel.z = Math.sin(a) * s;
  }

  private wallParallelOk(w: WallDetect): boolean {
    const vel = this.physics.vel;
    const s = Math.hypot(vel.x, vel.z);
    if (s < 1e-4) return false;
    const into = Math.abs((vel.x * w.nx + vel.z * w.nz) / s);
    return into <= PARALLEL_SIN;
  }

  private sameWallOnCooldown(w: WallDetect): boolean {
    if (this.wallCooldown <= 0) return false;
    return w.nx * this.lastWallNX + w.nz * this.lastWallNZ > 0.9;
  }

  private enterWallRun(w: WallDetect): void {
    const vel = this.physics.vel;
    this.state = w.side > 0 ? MoveState.WallRunRight : MoveState.WallRunLeft;
    this.wallSide = w.side;
    this.wallNX = w.nx;
    this.wallNZ = w.nz;
    const tx = -w.nz;
    const tz = w.nx;
    const tdot = vel.x * tx + vel.z * tz;
    const dir = tdot >= 0 ? 1 : -1;
    const hs = Math.hypot(vel.x, vel.z);
    vel.x = tx * dir * hs;
    vel.z = tz * dir * hs;
    vel.y = clamp(vel.y, PHYS.wallRunEntryVyMin, PHYS.wallRunEntryVyMax);
    this.wallRunT = 0;
    this.audio.wallrun();
  }

  private detachWallRun(): void {
    this.lastWallNX = this.wallNX;
    this.lastWallNZ = this.wallNZ;
    this.wallCooldown = WALL_COOLDOWN;
    this.wallSide = 0;
    this.state = MoveState.Airborne;
    this.launchHorizSpeed = Math.max(this.launchHorizSpeed, this.horizSpeed);
  }

  private endWallRunToGround(): void {
    this.wallSide = 0;
    this.wallJumpChain = 0;
    this.land();
  }

  private land(): void {
    this.state = MoveState.Grounded;
    this.grounded = true;
    this.jumping = false;
    this.wallJumpChain = 0;
    this.coyote = COYOTE;
    const intensity = clamp01(this.impactVy / 18);
    if (intensity > 0.05) {
      this.fpsCam.triggerLanding(intensity);
      this.audio.land(intensity);
    }
    this.impactVy = 0;
  }

  private canStandHere(): boolean {
    const feet = this.physics.feetY;
    return this.world.columnClear(
      this.physics.pos.x,
      this.physics.pos.z,
      feet + PHYS.slideHeight,
      feet + PHYS.standHeight,
      this.physics.radius * 0.9,
    );
  }

  private restoreStandHeightIfClear(): void {
    if (this.physics.height >= PHYS.standHeight - 1e-3) return;
    if (this.canStandHere()) this.physics.setHeightKeepFeet(PHYS.standHeight);
  }

  private startVault(exitX: number, exitZ: number, topY: number): void {
    this.scriptStart.copy(this.physics.pos);
    const feet = this.physics.feetY;
    const land = Math.max(topY, feet); // land on/above obstacle top
    this.scriptTarget.set(exitX, land + PHYS.standHeight / 2, exitZ);
    const dx = exitX - this.physics.pos.x;
    const dz = exitZ - this.physics.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    this.scriptDirX = dx / d;
    this.scriptDirZ = dz / d;
    this.scriptSpeed = Math.max(this.horizSpeed, PHYS.walkSpeed);
    this.physics.setHeightKeepFeet(PHYS.standHeight);
    this.state = MoveState.Vaulting;
    this.scriptT = 0;
    this.audio.vault();
  }

  private startMantle(landX: number, landZ: number, topY: number): void {
    this.scriptStart.copy(this.physics.pos);
    this.scriptTarget.set(landX, topY + PHYS.standHeight / 2, landZ);
    const dx = landX - this.physics.pos.x;
    const dz = landZ - this.physics.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    this.scriptDirX = dx / d;
    this.scriptDirZ = dz / d;
    this.scriptSpeed = this.horizSpeed;
    this.physics.setHeightKeepFeet(PHYS.standHeight);
    this.state = MoveState.Mantling;
    this.scriptT = 0;
  }

  private updateScripted(dt: number): void {
    this.scriptT += dt;
    const isVault = this.state === MoveState.Vaulting;
    const dur = isVault ? VAULT_DUR : MANTLE_DUR;
    const t = clamp01(this.scriptT / dur);
    const p = this.physics.pos;
    if (isVault) {
      p.x = lerp(this.scriptStart.x, this.scriptTarget.x, t);
      p.z = lerp(this.scriptStart.z, this.scriptTarget.z, t);
      p.y = lerp(this.scriptStart.y, this.scriptTarget.y, t) + Math.sin(t * Math.PI) * 0.22;
    } else {
      p.x = lerp(this.scriptStart.x, this.scriptTarget.x, smoothstep(0.25, 1, t));
      p.z = lerp(this.scriptStart.z, this.scriptTarget.z, smoothstep(0.25, 1, t));
      p.y = lerp(this.scriptStart.y, this.scriptTarget.y, smoothstep(0, 0.85, t));
    }
    this.physics.vel.set(0, 0, 0);
    if (t >= 1) {
      const exitSpeed = isVault
        ? Math.min(this.scriptSpeed, PHYS.sprintSpeed)
        : this.scriptSpeed * PHYS.mantleExitSpeedFactor;
      this.physics.vel.x = this.scriptDirX * exitSpeed;
      this.physics.vel.z = this.scriptDirZ * exitSpeed;
      this.physics.vel.y = 0;
      this.state = MoveState.Grounded;
      this.grounded = true;
      this.wallJumpChain = 0;
      this.coyote = COYOTE;
    }
  }

  private updateAudio(frameDt: number, moving: boolean): void {
    if (moving && this.state !== MoveState.Sliding && this.horizSpeed > 0.5) {
      this.distAccum += this.horizSpeed * frameDt;
      if (this.distAccum >= 2.3) {
        this.distAccum = 0;
        this.audio.footstep(clamp01(invLerp(PHYS.walkSpeed, PHYS.sprintSpeed, this.horizSpeed)));
      }
    }
    const wind =
      this.state === MoveState.Airborne || this.horizSpeed > PHYS.walkSpeed
        ? clamp01(invLerp(PHYS.walkSpeed, PHYS.sprintSpeed + 1, this.horizSpeed))
        : 0;
    this.audio.setWind(wind);
  }
}
