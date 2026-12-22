/**
 * The player controller: turns input into movement.
 *
 * It runs on the fixed timestep only (see `Game.ts`), owns the movement state machine
 * (ground / air / slide / crouch / wall run / vault / mantle / zip line) and exposes the
 * handful of values the camera, HUD and audio need. It never touches Three.js, which is
 * what allows the exact same class to be driven by the headless course tests.
 */
import { TUNING as T } from './Tuning.ts';
import { clamp01, damp } from '../core/math.ts';
import { createBody, createMoveResult, moveAndCollide } from './PlayerPhysics.ts';
import type { Body, MoveOptions } from './PlayerPhysics.ts';
import { easeY, findWall, planMantle, planVault } from './ParkourSystem.ts';
import type { KinematicMove } from './ParkourSystem.ts';
import { SolidFlags } from '../world/CollisionWorld.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import { zipLength, zipPoint } from '../world/LevelTypes.ts';
import type { ZipLine } from '../world/LevelTypes.ts';

export interface PlayerInput {
  /** Strafe axis, +1 = right. */
  moveX: number;
  /** Forward axis, +1 = forward. */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  crouchHeld: boolean;
  crouchPressed: boolean;
  interactPressed: boolean;
  /** Camera yaw in radians; 0 looks down -Z, positive turns left. */
  yaw: number;
  pitch: number;
}

export function createInput(): PlayerInput {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    crouchHeld: false,
    crouchPressed: false,
    interactPressed: false,
    yaw: 0,
    pitch: 0,
  };
}

export type Surface = 'concrete' | 'metal' | 'glass';

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; speed: number; hard: boolean }
  | { type: 'footstep'; surface: Surface; wall: boolean; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: number }
  | { type: 'wallRunEnd' }
  | { type: 'wallJump' }
  | { type: 'vault'; duration: number }
  | { type: 'mantle'; rise: number; duration: number }
  | { type: 'zipStart' }
  | { type: 'zipEnd' }
  | { type: 'bonk'; speed: number };

export type MovePrompt = 'vault' | 'climb' | 'zip' | null;

export type MoveStateName = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

const R = T.radius;
const zipTmp = { x: 0, y: 0, z: 0 };

export class PlayerController {
  readonly body: Body = createBody();
  /** Position at the previous fixed step, for render interpolation. */
  prevX = 0;
  prevY = 0;
  prevZ = 0;
  prevEyeHeight: number = T.eyeStand;
  prevStepOffset = 0;

  // --- stance
  sliding = false;
  crouching = false;
  slideTime = 0;
  private slideDirX = 0;
  private slideDirZ = -1;
  private lastSlideEnd = -10;

  // --- wall run
  wallRunning = false;
  /** +1 when the wall is on the player's right, -1 on the left. */
  wallSide = 0;
  wallTime = 0;
  wallNx = 0;
  wallNz = 0;
  private wallDuration = 0;
  private wallTx = 0;
  private wallTz = 0;
  private wallSpeed = 0;
  private lastWallNx = 0;
  private lastWallNz = 0;
  private wallChain = 0;
  private wallEndTime = -10;
  private wallCoyote = 0;

  // --- scripted moves
  move: KinematicMove | null = null;
  zip: ZipLine | null = null;
  zipDist = 0;
  zipSpeed = 0;
  private zipTime = 0;
  private lastMoveEnd = -10;

  // --- timers and flags
  time = 0;
  airTime = 0;
  groundTime = 0;
  sinceLanding = 10;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private interactBuffer = 0;
  private jumpedSinceGround = false;
  private jumping = false;
  /** Recent wall contact, so input pressed into a wall steers along it. */
  private wallTouch = 0;
  private touchNx = 0;
  private touchNz = 0;

  // --- values for camera / HUD / audio
  /** Horizontal speed in m/s. */
  speed = 0;
  /** 0..1, earned by keeping speed up; raises the sprint top speed. */
  flow = 0;
  sprinting = false;
  eyeHeight: number = T.eyeStand;
  /** Visual-only vertical offset that smooths step-ups and step-downs. */
  stepOffset = 0;
  /** Visual-only offset that eases the camera onto a zip line when it is grabbed. */
  visX = 0;
  visY = 0;
  visZ = 0;
  /** Continuous step counter (integer part = steps taken, fraction = progress to the next). */
  stride = 0;
  prompt: MovePrompt = null;
  /** Distance travelled on the ground / along walls, for stats. */
  distance = 0;
  readonly events: PlayerEvent[] = [];

  private recentSpeed = 0;
  private strideDist = 0;
  private promptTimer = 0;
  private world: CollisionWorld;
  private ziplines: ZipLine[] = [];
  private readonly result = createMoveResult();
  private readonly moveOpts: MoveOptions = { allowStep: true, snapToGround: true };

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  setWorld(world: CollisionWorld, ziplines: ZipLine[]): void {
    this.world = world;
    this.ziplines = ziplines;
  }

  get state(): MoveStateName {
    if (this.move) return this.move.kind === 'vault' ? 'vault' : 'mantle';
    if (this.zip) return 'zipline';
    if (this.wallRunning) return 'wallrun';
    if (this.sliding) return 'slide';
    if (this.crouching) return 'crouch';
    return this.body.onGround ? 'ground' : 'air';
  }

  /** Place the player somewhere and clear every piece of movement state. */
  teleport(x: number, y: number, z: number): void {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.height = T.heightStand;
    b.onGround = false;
    b.ground = null;
    this.prevX = x;
    this.prevY = y;
    this.prevZ = z;
    this.sliding = false;
    this.crouching = false;
    this.slideTime = 0;
    this.wallRunning = false;
    this.wallSide = 0;
    this.wallChain = 0;
    this.lastWallNx = this.lastWallNz = 0;
    this.wallCoyote = 0;
    this.wallEndTime = -10;
    this.move = null;
    this.zip = null;
    this.airTime = 0;
    this.groundTime = 0;
    this.sinceLanding = 10;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.interactBuffer = 0;
    this.jumpedSinceGround = false;
    this.jumping = false;
    this.wallTouch = 0;
    this.speed = 0;
    this.recentSpeed = 0;
    this.flow = 0;
    this.sprinting = false;
    this.eyeHeight = T.eyeStand;
    this.prevEyeHeight = T.eyeStand;
    this.stepOffset = 0;
    this.prevStepOffset = 0;
    this.visX = this.visY = this.visZ = 0;
    this.strideDist = 0;
    this.prompt = null;
    this.events.length = 0;
  }

  // ====================================================================== fixed step

  update(input: PlayerInput, dt: number): void {
    const b = this.body;
    this.prevX = b.x;
    this.prevY = b.y;
    this.prevZ = b.z;
    this.prevEyeHeight = this.eyeHeight;
    this.prevStepOffset = this.stepOffset;
    this.time += dt;

    // Input buffers make every action forgiving by a few frames.
    this.jumpBuffer = input.jumpPressed ? T.jumpBufferTime : this.jumpBuffer - dt;
    this.slideBuffer = input.crouchPressed ? T.slideBufferTime : this.slideBuffer - dt;
    this.interactBuffer = input.interactPressed ? 0.22 : this.interactBuffer - dt;
    this.wallCoyote -= dt;
    this.sinceLanding += dt;

    if (this.move) {
      this.updateMove(dt);
      this.finishStep(input, dt);
      return;
    }
    if (this.zip) {
      this.updateZip(input, dt);
      this.finishStep(input, dt);
      return;
    }

    // Wish direction in world space from the camera yaw.
    const sinY = Math.sin(input.yaw);
    const cosY = Math.cos(input.yaw);
    let wx = -sinY * input.moveZ + cosY * input.moveX;
    let wz = -cosY * input.moveZ - sinY * input.moveX;
    let wishMag = Math.hypot(wx, wz);
    if (wishMag > 1e-4) {
      wx /= wishMag;
      wz /= wishMag;
      wishMag = Math.min(1, wishMag);
    } else {
      wishMag = 0;
    }
    const rawX = wx;
    const rawZ = wz;
    const rawMag = wishMag;

    // Pressed against a wall: steer along it instead of grinding into it. Brushing a
    // wall at a shallow angle then costs only the part of the speed that points into it.
    this.wallTouch -= dt;
    if (this.wallTouch > 0 && wishMag > 0) {
      const into = wx * this.touchNx + wz * this.touchNz;
      if (into < 0) {
        wx -= this.touchNx * into;
        wz -= this.touchNz * into;
        const m = Math.hypot(wx, wz);
        if (m > 0.05) {
          wx /= m;
          wz /= m;
          wishMag *= m;
        } else {
          wishMag = 0;
        }
      }
    }

    if (this.interactBuffer > 0 && this.tryInteract(input)) {
      this.interactBuffer = 0;
      this.finishStep(input, dt);
      return;
    }
    if (this.tryGrabZip(false)) {
      this.finishStep(input, dt);
      return;
    }

    if (!this.wallRunning) {
      this.updateStance(input, dt);
      this.updateJump();
      if (b.onGround) this.groundMove(input, wx, wz, wishMag, dt);
      else this.airMove(wx, wz, wishMag, dt);

      // Variable jump height: releasing jump while rising pulls the player down sooner.
      const cut = this.jumping && b.vy > 0 && !input.jumpHeld;
      const g = cut ? T.gravity * T.jumpCutGravity : T.gravity;
      b.vy = Math.max(-T.maxFallSpeed, b.vy - g * dt);

      this.tryStartWallRun(input);
    }

    if (this.wallRunning) {
      this.updateWallRun(input, dt);
    } else {
      const preVx = b.vx;
      const preVz = b.vz;
      this.moveOpts.allowStep = true;
      this.moveOpts.snapToGround = !this.jumping;
      moveAndCollide(b, this.world, dt, this.moveOpts, this.result);
      if (this.result.hitWall) {
        this.wallTouch = 0.05;
        this.touchNx = this.result.wallNx;
        this.touchNz = this.result.wallNz;
      }
      this.afterMove(input, rawX, rawZ, rawMag, preVx, preVz, dt);
    }
    this.finishStep(input, dt);
  }

  // =========================================================================== stance

  private canStand(): boolean {
    const b = this.body;
    return this.world.cylinderFree(b.x, b.y, b.z, R - 0.004, T.heightStand, 0.002);
  }

  private updateStance(input: PlayerInput, dt: number): void {
    const b = this.body;
    const speed = Math.hypot(b.vx, b.vz);

    if (this.sliding) {
      this.slideTime += dt;
      const released = !input.crouchHeld && this.slideTime >= T.slideMinTime;
      if ((!b.onGround && this.airTime > 0.2) || speed < T.slideEndSpeed || released) this.endSlide(input);
      return;
    }

    if (this.crouching) {
      if (!input.crouchHeld && this.canStand()) {
        this.crouching = false;
        b.height = T.heightStand;
      }
      return;
    }

    // A scripted move can leave the body tucked: stand up as soon as there is room.
    if (b.height < T.heightStand) {
      if (this.canStand()) b.height = T.heightStand;
      else this.crouching = true;
    }

    if (b.onGround) {
      if (this.slideBuffer > 0 && speed >= T.slideMinSpeed) {
        this.startSlide();
      } else if (input.crouchHeld && speed < T.slideMinSpeed) {
        this.crouching = true;
        b.height = T.heightCrouch;
      }
    }
  }

  private startSlide(): void {
    const b = this.body;
    const speed = Math.hypot(b.vx, b.vz);
    this.sliding = true;
    this.crouching = false;
    this.slideTime = 0;
    this.slideBuffer = 0;
    b.height = T.heightCrouch;
    this.slideDirX = b.vx / speed;
    this.slideDirZ = b.vz / speed;

    // A fresh slide gives a small kick of speed. The cooldown stops slide-spamming
    // from being used as a speed exploit.
    let s = speed;
    if (this.time - this.lastSlideEnd > T.slideBoostCooldown) {
      s = Math.min(speed + T.slideBoost, Math.max(speed, T.slideMaxSpeed));
      this.addFlow(T.flowMoveBonus);
    }
    b.vx = this.slideDirX * s;
    b.vz = this.slideDirZ * s;
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(input: PlayerInput): void {
    const b = this.body;
    this.sliding = false;
    this.lastSlideEnd = this.time;
    if (!input.crouchHeld && this.canStand()) {
      b.height = T.heightStand;
    } else {
      // Not enough headroom (or the key is still held): stay low and crouch-walk out.
      this.crouching = true;
    }
    this.events.push({ type: 'slideEnd' });
  }

  // ============================================================================= jump

  private updateJump(): void {
    const b = this.body;
    if (this.jumpBuffer <= 0) return;

    // Grace window to still leap off a wall just after the wall run ended.
    if (!b.onGround && this.wallCoyote > 0) {
      this.doWallJump();
      return;
    }

    const grounded = b.onGround || (this.airTime <= T.coyoteTime && !this.jumpedSinceGround);
    if (!grounded) return;
    if (b.height < T.heightStand) {
      if (!this.canStand()) return; // low ceiling: cannot jump out from under it
      b.height = T.heightStand;
    }
    if (this.sliding) {
      this.sliding = false;
      this.lastSlideEnd = this.time;
      this.events.push({ type: 'slideEnd' });
    }
    this.crouching = false;
    b.vy = T.jumpVelocity;
    b.onGround = false;
    b.ground = null;
    this.jumpedSinceGround = true;
    this.jumping = true;
    this.jumpBuffer = 0;
    this.events.push({ type: 'jump' });
  }

  // ================================================================= ground / air move

  private topSpeed(input: PlayerInput): number {
    if (this.crouching) return T.crouchSpeed;
    if (input.sprint && input.moveZ > 0.1) return T.sprintSpeed + T.flowSpeedBonus * this.flow;
    return T.walkSpeed;
  }

  private groundMove(input: PlayerInput, wx: number, wz: number, wishMag: number, dt: number): void {
    const b = this.body;
    const speed = Math.hypot(b.vx, b.vz);

    if (this.sliding) {
      // Sliding: keep the momentum, lose it slowly, steer only a little.
      const friction = T.slideFriction + T.slideFrictionGrowth * this.slideTime;
      const s = Math.max(0, speed - friction * dt);
      if (wishMag > 0.1) {
        const cross = this.slideDirX * wz - this.slideDirZ * wx;
        const dot = this.slideDirX * wx + this.slideDirZ * wz;
        if (dot > -0.2) {
          const turn = Math.max(-1, Math.min(1, Math.atan2(cross, dot) / 0.5)) * T.slideSteerRate * dt;
          const c = Math.cos(turn);
          const sn = Math.sin(turn);
          const dx = this.slideDirX * c - this.slideDirZ * sn;
          const dz = this.slideDirX * sn + this.slideDirZ * c;
          this.slideDirX = dx;
          this.slideDirZ = dz;
        }
      }
      b.vx = this.slideDirX * s;
      b.vz = this.slideDirZ * s;
      return;
    }

    // Just after touching down, grip is reduced so landings carry their speed.
    const glide = this.sinceLanding < T.landingGlideTime ? 0.3 : 1;

    if (wishMag < 0.01) {
      if (speed > 0) {
        const s = Math.max(0, speed - T.groundFriction * glide * dt);
        b.vx *= s / speed;
        b.vz *= s / speed;
      }
      return;
    }

    const top = this.topSpeed(input) * wishMag;
    const along = b.vx * wx + b.vz * wz;
    let px = b.vx - wx * along;
    let pz = b.vz - wz * along;

    // Grip: bleed off sideways drift so the velocity follows the input direction.
    const perp = Math.hypot(px, pz);
    if (perp > 0) {
      const np = Math.max(0, perp - T.groundGrip * glide * dt);
      px *= np / perp;
      pz *= np / perp;
    }

    let newAlong: number;
    if (along < top) {
      let accel: number;
      if (along < 0) {
        accel = T.groundBrake;
      } else {
        // Snappy from a standstill, progressively gentler as the sprint builds.
        const k = clamp01((along - T.walkSpeed * 0.55) / (T.walkSpeed * 0.5));
        accel = T.groundAccel + (T.sprintAccel - T.groundAccel) * (k * k * (3 - 2 * k));
      }
      newAlong = Math.min(top, along + accel * dt);
    } else {
      // Faster than the current top speed: keep the momentum, bleed it gently.
      newAlong = Math.max(top, along - T.overspeedDecel * glide * dt);
    }
    b.vx = wx * newAlong + px;
    b.vz = wz * newAlong + pz;

    // Steering redirects momentum but never creates it. Without this cap, running
    // diagonally into a wall would be faster than running straight ahead.
    const limit = Math.max(speed, top);
    const ns = Math.hypot(b.vx, b.vz);
    if (ns > limit) {
      b.vx *= limit / ns;
      b.vz *= limit / ns;
    }
  }

  private airMove(wx: number, wz: number, wishMag: number, dt: number): void {
    if (wishMag < 0.01) return; // no input: momentum is conserved
    const b = this.body;
    const speed = Math.hypot(b.vx, b.vz);
    const along = b.vx * wx + b.vz * wz;
    // Steering never adds speed beyond what the player already carries (or a small
    // minimum so a standing jump can still drift). Holding back brakes.
    const limit = Math.max(speed, T.airMinSpeed);
    const accel = along < 0 ? T.airBrake + T.airAccel * 0.3 : T.airAccel;
    let nvx = b.vx + wx * accel * dt;
    let nvz = b.vz + wz * accel * dt;
    const ns = Math.hypot(nvx, nvz);
    if (ns > limit) {
      nvx *= limit / ns;
      nvz *= limit / ns;
    }
    b.vx = nvx;
    b.vz = nvz;
  }

  private afterMove(
    input: PlayerInput,
    wx: number,
    wz: number,
    wishMag: number,
    preVx: number,
    preVz: number,
    dt: number,
  ): void {
    const b = this.body;
    const r = this.result;
    if (r.stepDelta !== 0) this.stepOffset -= r.stepDelta;

    if (this.sliding) {
      const s = Math.hypot(b.vx, b.vz);
      if (s > 0.5) {
        this.slideDirX = b.vx / s;
        this.slideDirZ = b.vz / s;
      }
    }

    if (r.wallImpact > 4.5) {
      this.events.push({ type: 'bonk', speed: r.wallImpact });
      this.flow *= 0.5;
    }

    if (b.onGround) {
      if (r.landed) this.onLanded(r.impactSpeed, input);
      this.airTime = 0;
      this.groundTime += dt;
      this.jumpedSinceGround = false;
      this.jumping = false;
      this.wallChain = 0;
      this.lastWallNx = 0;
      this.lastWallNz = 0;
      this.wallCoyote = 0;
      return;
    }

    this.airTime += dt;
    this.groundTime = 0;
    if (b.vy <= 0) this.jumping = false;

    // Ledge recovery: airborne and heading into a wall whose top is within reach.
    if (this.time - this.lastMoveEnd < T.mantleCooldown || input.moveZ < 0) return;
    const preSpeed = Math.hypot(preVx, preVz);
    let dx = 0;
    let dz = 0;
    if (wishMag > 0.1) {
      dx = wx;
      dz = wz;
    } else if (preSpeed > 3) {
      dx = preVx / preSpeed;
      dz = preVz / preSpeed;
    } else {
      return;
    }
    const entry = Math.max(preSpeed, this.recentSpeed);
    const plan = planMantle(this.world, b, dx, dz, entry, 'mantle', T.mantleMaxHeight, true);
    if (plan) this.startMove(plan);
  }

  private onLanded(impact: number, input: PlayerInput): void {
    const b = this.body;
    const hard = impact > T.hardLandingSpeed;
    if (this.airTime > 0.12 || impact > 3) this.events.push({ type: 'land', speed: impact, hard });
    this.sinceLanding = 0;
    const wantsSlide = input.crouchHeld || this.slideBuffer > 0;
    if (hard && !wantsSlide) {
      // A big drop scrubs speed unless the player slides out of the landing.
      b.vx *= T.hardLandingKeep;
      b.vz *= T.hardLandingKeep;
      this.flow *= 0.5;
    }
    if (input.crouchHeld && Math.hypot(b.vx, b.vz) >= T.slideMinSpeed) {
      this.slideBuffer = Math.max(this.slideBuffer, 0.06);
    }
  }

  // ========================================================================= wall run

  private tryStartWallRun(input: PlayerInput): boolean {
    const b = this.body;
    if (b.onGround || this.airTime < T.wallRunAirTime) return false;
    if (this.time - this.wallEndTime < T.wallRunCooldown) return false;
    if (input.moveZ <= 0.1) return false;
    if (this.wallChain >= T.wallRunMaxChain) return false;
    if (b.vy < -17) return false;

    const hs = Math.hypot(b.vx, b.vz);
    const entry = Math.max(hs, this.recentSpeed);
    if (hs < 1 || entry < T.wallRunMinSpeed) return false;

    const wall = findWall(this.world, b.x, b.y, b.z, T.wallRunReach);
    if (!wall) return false;

    // The same wall (or one facing the same way) cannot be used twice without touching
    // the ground. This is what prevents climbing forever by re-grabbing a wall.
    if (this.wallChain > 0 && this.lastWallNx * wall.nx + this.lastWallNz * wall.nz > 0.9) return false;

    const vdx = b.vx / hs;
    const vdz = b.vz / hs;
    const into = -(vdx * wall.nx + vdz * wall.nz);
    if (into > 0.83 || into < -0.4) return false; // head-on, or already leaving the wall

    let tx = -wall.nz;
    let tz = wall.nx;
    if (tx * b.vx + tz * b.vz < 0) {
      tx = -tx;
      tz = -tz;
    }
    if (tx * b.vx + tz * b.vz < T.wallRunMinSpeed * 0.75) return false;

    // The player has to be looking roughly along the wall, too.
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    if (fx * tx + fz * tz < 0.2) return false;

    this.wallRunning = true;
    this.wallTime = 0;
    this.wallNx = wall.nx;
    this.wallNz = wall.nz;
    this.wallTx = tx;
    this.wallTz = tz;
    const rightX = Math.cos(input.yaw);
    const rightZ = -Math.sin(input.yaw);
    this.wallSide = rightX * -wall.nx + rightZ * -wall.nz > 0 ? 1 : -1;
    const cap = T.sprintSpeed + T.flowSpeedBonus + 1.5;
    this.wallSpeed = Math.min(cap, Math.max(entry * 0.97, T.wallRunEntrySpeedFloor));
    this.wallDuration = T.wallRunDuration * Math.pow(T.wallRunChainFalloff, this.wallChain);
    this.wallChain++;

    // Entry gives a little lift so the run arcs up and then sinks.
    if (b.vy > T.wallRunLift) b.vy = Math.min(b.vy, T.wallRunMaxEntryRise);
    else b.vy = T.wallRunLift * (1 - 0.55 * clamp01(-b.vy / 12));

    this.jumping = false;
    this.sliding = false;
    if (b.height < T.heightStand && this.canStand()) {
      b.height = T.heightStand;
      this.crouching = false;
    }
    this.addFlow(T.flowMoveBonus);
    this.events.push({ type: 'wallRunStart', side: this.wallSide });
    return true;
  }

  private updateWallRun(input: PlayerInput, dt: number): void {
    const b = this.body;
    this.wallTime += dt;
    const k = this.wallTime / this.wallDuration;

    if (this.jumpBuffer > 0) {
      this.doWallJump();
      this.moveOpts.allowStep = true;
      this.moveOpts.snapToGround = false;
      moveAndCollide(b, this.world, dt, this.moveOpts, this.result);
      this.airTime += dt;
      return;
    }

    const wall = findWall(this.world, b.x, b.y, b.z, T.wallRunReach + 0.12, this.wallNx, this.wallNz);
    if (!wall || k >= 1 || input.moveZ <= 0 || input.crouchPressed) {
      this.endWallRun(true);
      // Fall away from the wall this very step.
      b.vy = Math.max(-T.maxFallSpeed, b.vy - T.gravity * dt);
      this.moveOpts.allowStep = true;
      this.moveOpts.snapToGround = false;
      moveAndCollide(b, this.world, dt, this.moveOpts, this.result);
      this.airTime += dt;
      return;
    }

    this.wallSpeed = Math.max(T.wallRunMinSpeed, this.wallSpeed - T.wallRunSpeedDecay * dt);
    // Run along the wall, with a gentle pull that keeps the body in contact with it.
    const stick = Math.max(-2.5, Math.min(2.5, (wall.dist - (R + 0.03)) * 14));
    b.vx = this.wallTx * this.wallSpeed - this.wallNx * stick;
    b.vz = this.wallTz * this.wallSpeed - this.wallNz * stick;
    const g = T.gravity * (T.wallRunGravityStart + (T.wallRunGravityEnd - T.wallRunGravityStart) * k * k);
    b.vy -= g * dt;

    this.moveOpts.allowStep = false;
    this.moveOpts.snapToGround = false;
    moveAndCollide(b, this.world, dt, this.moveOpts, this.result);
    this.airTime += dt;

    const r = this.result;
    if (b.onGround) {
      // Touched down on something while running the wall.
      this.endWallRun(false);
      this.onLanded(r.impactSpeed, input);
      this.airTime = 0;
      this.jumpedSinceGround = false;
      this.wallChain = 0;
      this.lastWallNx = 0;
      this.lastWallNz = 0;
      this.wallCoyote = 0;
      return;
    }
    // Blocked by something ahead (a ledge or another wall): drop out so the mantle
    // check can take over on the next step.
    if (r.hitWall && r.wallNx * this.wallTx + r.wallNz * this.wallTz < -0.5) {
      this.endWallRun(false);
      this.wallCoyote = 0;
    }
  }

  private endWallRun(pushOff: boolean): void {
    const b = this.body;
    if (!this.wallRunning) return;
    this.wallRunning = false;
    this.wallEndTime = this.time;
    this.lastWallNx = this.wallNx;
    this.lastWallNz = this.wallNz;
    if (pushOff) {
      b.vx += this.wallNx * 1.1;
      b.vz += this.wallNz * 1.1;
      this.wallCoyote = T.wallJumpCoyote;
    }
    this.events.push({ type: 'wallRunEnd' });
  }

  private doWallJump(): void {
    const b = this.body;
    const along = Math.max(this.wallSpeed, T.wallJumpAlongFloor);
    b.vx = this.wallTx * along + this.wallNx * T.wallJumpOut;
    b.vz = this.wallTz * along + this.wallNz * T.wallJumpOut;
    b.vy = T.wallJumpUp;
    if (this.wallRunning) this.endWallRun(false);
    this.wallCoyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.jumpedSinceGround = true;
    this.addFlow(T.flowMoveBonus);
    this.events.push({ type: 'wallJump' });
  }

  // ================================================================== vault / mantle

  /** E: grab a zip line, vault a low obstacle, or climb a ledge - whichever is there. */
  private tryInteract(input: PlayerInput): boolean {
    if (this.wallRunning) return false;
    if (this.tryGrabZip(true)) return true;

    const b = this.body;
    let dx = -Math.sin(input.yaw);
    let dz = -Math.cos(input.yaw);
    const hs = Math.hypot(b.vx, b.vz);
    // Prefer the direction of travel so a vault never steals momentum.
    if (hs > 3 && (b.vx * dx + b.vz * dz) / hs > 0.5) {
      dx = b.vx / hs;
      dz = b.vz / hs;
    }
    const entry = Math.max(hs, this.recentSpeed);
    const vault = planVault(this.world, b, dx, dz, entry);
    if (vault) {
      this.startMove(vault);
      return true;
    }
    const climb = planMantle(this.world, b, dx, dz, entry, b.onGround ? 'climb' : 'mantle');
    if (climb) {
      this.startMove(climb);
      return true;
    }
    return false;
  }

  private startMove(move: KinematicMove): void {
    const b = this.body;
    this.move = move;
    if (this.sliding) {
      this.sliding = false;
      this.lastSlideEnd = this.time;
      this.events.push({ type: 'slideEnd' });
    }
    this.crouching = false;
    this.wallRunning = false;
    this.jumping = false;
    b.height = T.heightCrouch; // tucked while the move plays
    b.onGround = false;
    b.ground = null;
    if (move.kind === 'vault') {
      this.addFlow(T.flowMoveBonus);
      this.events.push({ type: 'vault', duration: move.total });
    } else {
      this.events.push({ type: 'mantle', rise: move.rise, duration: move.total });
    }
  }

  private updateMove(dt: number): void {
    const b = this.body;
    const m = this.move!;
    m.t += dt;
    m.elapsed += dt;
    while (m.seg < m.dur.length && m.t >= m.dur[m.seg]) {
      m.t -= m.dur[m.seg];
      m.seg++;
    }
    if (m.seg >= m.dur.length) {
      const last = m.px.length - 1;
      b.x = m.px[last];
      b.y = m.py[last];
      b.z = m.pz[last];
      b.vx = m.exitVx;
      b.vy = m.exitVy;
      b.vz = m.exitVz;
      this.move = null;
      this.lastMoveEnd = this.time;
      this.airTime = 0.2; // no coyote jump straight out of a move
      this.jumpedSinceGround = false;
      this.sinceLanding = 0;
      if (this.canStand()) b.height = T.heightStand;
      else this.crouching = true;
      return;
    }
    const k = m.t / m.dur[m.seg];
    const ky = easeY(m.ease[m.seg], k);
    const i = m.seg;
    const nx = m.px[i] + (m.px[i + 1] - m.px[i]) * k;
    const ny = m.py[i] + (m.py[i + 1] - m.py[i]) * ky;
    const nz = m.pz[i] + (m.pz[i + 1] - m.pz[i]) * k;
    b.vx = (nx - b.x) / dt;
    b.vy = (ny - b.y) / dt;
    b.vz = (nz - b.z) / dt;
    b.x = nx;
    b.y = ny;
    b.z = nz;
  }

  // ========================================================================= zip line

  private tryGrabZip(interact: boolean): boolean {
    const b = this.body;
    if (this.ziplines.length === 0) return false;
    if (this.time - this.lastMoveEnd < 0.4) return false;
    if (!interact && b.onGround) return false;
    const hx = b.x;
    const hy = b.y + T.heightStand + 0.1;
    const hz = b.z;
    for (const line of this.ziplines) {
      const abx = line.bx - line.ax;
      const aby = line.by - line.ay;
      const abz = line.bz - line.az;
      const len2 = abx * abx + aby * aby + abz * abz;
      const u = Math.max(0, Math.min(1, ((hx - line.ax) * abx + (hy - line.ay) * aby + (hz - line.az) * abz) / len2));
      if (u > 0.55) continue; // only the upper half can be grabbed
      zipPoint(line, u, zipTmp);
      const d = Math.hypot(hx - zipTmp.x, hy - zipTmp.y, hz - zipTmp.z);
      const radius = interact ? T.zipGrabRadius : 0.85;
      if (d > radius) continue;
      if (!interact && b.vy < -14) continue;

      const len = Math.sqrt(len2);
      const hl = Math.hypot(abx, abz);
      // Snap the body under the cable, and hand the jump in position to the camera as
      // a decaying offset so the grab reads as a smooth pull rather than a teleport.
      const tx = zipTmp.x;
      const ty = zipTmp.y - T.zipHang;
      const tz = zipTmp.z;
      this.visX += b.x - tx;
      this.visY += b.y - ty;
      this.visZ += b.z - tz;
      b.x = tx;
      b.y = ty;
      b.z = tz;
      this.prevX = tx;
      this.prevY = ty;
      this.prevZ = tz;
      this.zip = line;
      this.zipDist = u * len;
      this.zipTime = 0;
      this.zipSpeed = Math.max(T.zipMinSpeed, (b.vx * abx + b.vz * abz) / hl);
      this.sliding = false;
      this.crouching = false;
      this.wallRunning = false;
      this.jumping = false;
      b.height = T.heightStand;
      b.onGround = false;
      b.ground = null;
      this.addFlow(T.flowMoveBonus);
      this.events.push({ type: 'zipStart' });
      return true;
    }
    return false;
  }

  private updateZip(input: PlayerInput, dt: number): void {
    const b = this.body;
    const line = this.zip!;
    const len = zipLength(line);
    this.zipTime += dt;
    this.zipSpeed = Math.min(T.zipMaxSpeed, this.zipSpeed + T.zipAccel * dt);
    this.zipDist += this.zipSpeed * dt;

    const release = this.zipDist >= len - 1.7;
    const letGo = this.zipTime > 0.3 && (input.jumpPressed || input.crouchPressed);

    const t = Math.min(1, this.zipDist / len);
    zipPoint(line, t, zipTmp);
    const nx = zipTmp.x;
    const ny = zipTmp.y - T.zipHang;
    const nz = zipTmp.z;
    b.vx = (nx - b.x) / dt;
    b.vy = (ny - b.y) / dt;
    b.vz = (nz - b.z) / dt;
    b.x = nx;
    b.y = ny;
    b.z = nz;

    if (release || letGo) {
      const hl = Math.hypot(line.bx - line.ax, line.bz - line.az);
      const s = release ? Math.min(this.zipSpeed, T.zipExitSpeed) : this.zipSpeed;
      b.vx = ((line.bx - line.ax) / hl) * s;
      b.vz = ((line.bz - line.az) / hl) * s;
      b.vy = Math.min(0, b.vy);
      this.zip = null;
      this.lastMoveEnd = this.time;
      this.airTime = 0.2;
      this.jumpedSinceGround = true;
      this.events.push({ type: 'zipEnd' });
    }
  }

  // ========================================================================== shared

  private addFlow(amount: number): void {
    this.flow = Math.min(1, this.flow + amount);
  }

  /** Bookkeeping shared by every state: derived values, footsteps, smoothing. */
  private finishStep(input: PlayerInput, dt: number): void {
    const b = this.body;
    this.speed = Math.hypot(b.vx, b.vz);
    this.recentSpeed = Math.max(this.speed, this.recentSpeed - 22 * dt);
    this.sprinting = b.onGround && !this.sliding && !this.crouching && this.speed > T.walkSpeed + 0.4;

    // Flow: sustained speed slowly raises the sprint top speed; stalling loses it.
    if (this.speed >= T.flowGainSpeed) this.flow = Math.min(1, this.flow + T.flowGainRate * dt);
    else if (this.speed < T.flowLossSpeed && !this.move) this.flow = Math.max(0, this.flow - T.flowLossRate * dt);

    // Eye height follows the stance smoothly.
    const low = this.sliding || this.crouching || b.height < T.heightStand;
    let eyeTarget: number = low ? T.eyeCrouch : T.eyeStand;
    if (this.move) eyeTarget = this.move.kind === 'vault' ? T.eyeCrouch + 0.3 : T.eyeCrouch + 0.42;
    this.eyeHeight = damp(this.eyeHeight, eyeTarget, this.move ? 22 : 13, dt);
    this.stepOffset = damp(this.stepOffset, 0, 17, dt);
    if (this.visX !== 0 || this.visY !== 0 || this.visZ !== 0) {
      this.visX = damp(this.visX, 0, 9, dt);
      this.visY = damp(this.visY, 0, 9, dt);
      this.visZ = damp(this.visZ, 0, 9, dt);
      if (Math.abs(this.visX) + Math.abs(this.visY) + Math.abs(this.visZ) < 1e-4) this.visX = this.visY = this.visZ = 0;
    }

    // Footsteps are driven by distance so their rhythm always matches the speed.
    const onWall = this.wallRunning;
    if ((b.onGround && !this.sliding && this.speed > 1.2) || onWall) {
      const stridLen = (0.8 + 0.105 * this.speed) * (onWall ? 0.82 : this.crouching ? 0.7 : 1);
      const step = this.speed * dt;
      this.strideDist += step;
      this.distance += step;
      if (this.strideDist >= stridLen) {
        this.strideDist -= stridLen;
        this.stride = Math.floor(this.stride) + 1;
        let surface: Surface = 'concrete';
        const flags = onWall ? 0 : (b.ground?.flags ?? 0);
        if (flags & SolidFlags.Metal) surface = 'metal';
        else if (flags & SolidFlags.Glass) surface = 'glass';
        this.events.push({ type: 'footstep', surface, wall: onWall, speed: this.speed });
      }
      this.stride = Math.floor(this.stride) + Math.min(0.999, this.strideDist / stridLen);
    }

    // Contextual prompt for the HUD, refreshed a few times per second.
    this.promptTimer -= dt;
    if (this.promptTimer <= 0) {
      this.promptTimer = 0.07;
      this.prompt = this.computePrompt(input);
    }
  }

  private computePrompt(input: PlayerInput): MovePrompt {
    if (this.move || this.zip || this.wallRunning || this.sliding) return null;
    const b = this.body;
    // Zip line within reach?
    const hy = b.y + T.heightStand + 0.1;
    for (const line of this.ziplines) {
      const abx = line.bx - line.ax;
      const aby = line.by - line.ay;
      const abz = line.bz - line.az;
      const len2 = abx * abx + aby * aby + abz * abz;
      const u = Math.max(0, Math.min(1, ((b.x - line.ax) * abx + (hy - line.ay) * aby + (b.z - line.az) * abz) / len2));
      if (u > 0.55) continue;
      zipPoint(line, u, zipTmp);
      if (Math.hypot(b.x - zipTmp.x, hy - zipTmp.y, b.z - zipTmp.z) <= T.zipGrabRadius + 1.2) return 'zip';
    }
    if (!b.onGround) return null;
    let dx = -Math.sin(input.yaw);
    let dz = -Math.cos(input.yaw);
    const hs = this.speed;
    if (hs > 3 && (b.vx * dx + b.vz * dz) / hs > 0.5) {
      dx = b.vx / hs;
      dz = b.vz / hs;
    }
    // Probe a little further ahead than the real reach so the prompt shows up in time.
    if (planVault(this.world, b, dx, dz, hs + 4)) return 'vault';
    const climb = planMantle(this.world, b, dx, dz, hs, 'climb');
    if (climb && climb.rise > 0.7) return 'climb';
    return null;
  }
}
