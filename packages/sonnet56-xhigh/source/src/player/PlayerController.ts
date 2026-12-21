/**
 * The movement state machine. It is advanced only by fixed timesteps and knows
 * nothing about the DOM or rendering, so it behaves the same at any frame rate
 * and can be driven headlessly by tests.
 *
 *   ground <-> slide
 *     |          |
 *    air <-> wallrun
 *     |
 *   vault / mantle / zip (scripted moves that hand momentum back afterwards)
 */
import { Vector3 } from 'three';
import { BODY, MOVE } from '../config.ts';
import type { LevelRuntime, Zipline } from '../world/Level.ts';
import { findLedge, findVault, findWalls, type WallContact } from './ParkourSystem.ts';
import { isFree, moveBody, sweepAxis, type MoveResult } from './PlayerPhysics.ts';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zip';

export interface MoveInput {
  /** -1 left .. 1 right */
  moveX: number;
  /** -1 back .. 1 forward */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
}

export function emptyInput(): MoveInput {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
  };
}

export type PlayerEventType =
  | 'jump'
  | 'ramp'
  | 'land'
  | 'hardLand'
  | 'roll'
  | 'slideStart'
  | 'slideEnd'
  | 'wallStart'
  | 'wallEnd'
  | 'wallJump'
  | 'vault'
  | 'mantle'
  | 'zipStart'
  | 'zipEnd'
  | 'step';

export interface PlayerEvent {
  type: PlayerEventType;
  strength: number;
}

interface Maneuver {
  start: Vector3;
  end: Vector3;
  top: number;
  time: number;
  duration: number;
  exitSpeed: number;
  dirX: number;
  dirZ: number;
  endHeight: number;
}

interface WallRun {
  contact: WallContact;
  time: number;
  /** -1 when the wall is on the left, 1 on the right. */
  side: number;
}

interface ZipRide {
  line: Zipline;
  dist: number;
  speed: number;
}

export class PlayerController {
  readonly pos = new Vector3();
  readonly prevPos = new Vector3();
  readonly vel = new Vector3();
  yaw = 0;
  pitch = 0;
  state: MoveState = 'ground';
  height: number = BODY.standHeight;
  /** 0..1, earned by keeping speed up. Raises the sprint cap. */
  momentum = 0;
  /** Distance covered on foot, drives footsteps, head bob and arm swing. */
  stride = 0;
  slideTime = 0;
  wall: WallRun | null = null;
  maneuver: Maneuver | null = null;
  zip: ZipRide | null = null;
  events: PlayerEvent[] = [];

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private jumpCuttable = false;
  private slideCooldown = 0;
  private wallCooldown = 0;
  private wallCoyote = 0;
  private lastWall: WallContact | null = null;
  private lastWallPlane = '';
  private wallCount = 0;
  private zipCooldown = 0;
  private readonly level: LevelRuntime;

  constructor(level: LevelRuntime) {
    this.level = level;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  /** How far through the current scripted move the player is, 0..1. */
  get maneuverProgress(): number {
    return this.maneuver ? Math.min(1, this.maneuver.time / this.maneuver.duration) : 0;
  }

  /** Places the player and clears every piece of movement state. */
  reset(position: Vector3, yaw: number): void {
    this.pos.copy(position);
    this.prevPos.copy(position);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.state = 'ground';
    this.height = BODY.standHeight;
    this.momentum = 0;
    this.stride = 0;
    this.slideTime = 0;
    this.wall = null;
    this.maneuver = null;
    this.zip = null;
    this.events.length = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.jumpCuttable = false;
    this.slideCooldown = 0;
    this.wallCooldown = 0;
    this.wallCoyote = 0;
    this.lastWall = null;
    this.lastWallPlane = '';
    this.wallCount = 0;
    this.zipCooldown = 0;
  }

  update(input: MoveInput, dt: number): void {
    this.prevPos.copy(this.pos);
    this.tickTimers(input, dt);
    switch (this.state) {
      case 'vault':
      case 'mantle':
        this.updateManeuver(dt);
        break;
      case 'zip':
        this.updateZip(input, dt);
        break;
      case 'wallrun':
        this.updateWallRun(input, dt);
        break;
      case 'slide':
        this.updateSlide(input, dt);
        break;
      case 'ground':
        this.updateGround(input, dt);
        break;
      case 'air':
        this.updateAir(input, dt);
        break;
    }
    this.updateMomentum(dt);
  }

  private tickTimers(input: MoveInput, dt: number): void {
    this.coyote = Math.max(0, this.coyote - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.jumpBuffer = input.jumpPressed ? MOVE.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = input.slidePressed ? MOVE.slideBufferTime : Math.max(0, this.slideBuffer - dt);
    this.vaultBuffer = input.interactPressed
      ? MOVE.vaultBufferTime
      : Math.max(0, this.vaultBuffer - dt);
  }

  private updateMomentum(dt: number): void {
    const speed = this.state === 'zip' ? (this.zip?.speed ?? 0) : this.horizontalSpeed;
    if (speed > MOVE.sprintSpeed * 0.92) {
      this.momentum = Math.min(1, this.momentum + dt / MOVE.momentumBuildTime);
    } else if (speed < MOVE.walkSpeed * 1.1 && this.state === 'ground') {
      this.momentum = Math.max(0, this.momentum - dt * 2.2);
    }
  }

  private emit(type: PlayerEventType, strength = 1): void {
    this.events.push({ type, strength });
  }

  /** Unit vector for the movement keys, relative to where the player looks. */
  private wishDirection(input: MoveInput): { x: number; z: number; active: boolean } {
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const x = -sin * input.moveZ + cos * input.moveX;
    const z = -cos * input.moveZ - sin * input.moveX;
    const length = Math.hypot(x, z);
    if (length < 1e-3) return { x: 0, z: 0, active: false };
    return { x: x / length, z: z / length, active: true };
  }

  private setHorizontal(dirX: number, dirZ: number, speed: number): void {
    this.vel.x = dirX * speed;
    this.vel.z = dirZ * speed;
  }

  /** Turns the velocity toward a direction without changing its length. */
  private steer(dirX: number, dirZ: number, maxAngle: number): void {
    const speed = this.horizontalSpeed;
    if (speed < 1e-4) return;
    const current = Math.atan2(this.vel.z, this.vel.x);
    let delta = Math.atan2(dirZ, dirX) - current;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const angle = current + Math.max(-maxAngle, Math.min(maxAngle, delta));
    this.setHorizontal(Math.cos(angle), Math.sin(angle), speed);
  }

  private canStand(): boolean {
    return isFree(this.level.world, this.pos.x, this.pos.y, this.pos.z, BODY.standHeight);
  }

  private tryStand(): boolean {
    if (this.height === BODY.standHeight) return true;
    if (!this.canStand()) return false;
    this.height = BODY.standHeight;
    return true;
  }

  private move(dt: number, wasGrounded: boolean): MoveResult {
    const body = { pos: this.pos, vel: this.vel, height: this.height };
    return moveBody(this.level.world, body, dt, wasGrounded);
  }

  private countStride(dt: number): void {
    const before = Math.floor(this.stride / 2.1);
    this.stride += this.horizontalSpeed * dt;
    if (Math.floor(this.stride / 2.1) !== before) this.emit('step', this.horizontalSpeed);
  }

  private onRamp(): boolean {
    return this.level.ramps.some(
      (r) =>
        this.pos.x > r.x0 &&
        this.pos.x < r.x1 &&
        this.pos.z > r.z0 &&
        this.pos.z < r.z1 &&
        Math.abs(this.pos.y - r.y) < 0.8,
    );
  }

  private jump(): void {
    const ramp = this.onRamp();
    this.vel.y = ramp ? MOVE.rampJumpVelocity : MOVE.jumpVelocity;
    this.jumpCuttable = !ramp;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.state = 'air';
    this.emit(ramp ? 'ramp' : 'jump');
  }

  // ---------------------------------------------------------------- ground

  private updateGround(input: MoveInput, dt: number): void {
    const wish = this.wishDirection(input);
    this.tryStand();
    const crouched = this.height < BODY.standHeight;
    let speed = this.horizontalSpeed;

    if (wish.active) {
      const sprinting = input.sprint && input.moveZ > 0 && !crouched;
      const cap = crouched
        ? MOVE.crouchSpeed
        : sprinting
          ? MOVE.sprintSpeed + (MOVE.momentumSpeed - MOVE.sprintSpeed) * this.momentum
          : MOVE.walkSpeed;
      const along = speed > 0.1 ? (this.vel.x * wish.x + this.vel.z * wish.z) / speed : 1;
      if (along < -0.35) {
        // Reversing: brake hard before pushing the other way.
        speed = Math.max(0, speed - MOVE.decel * 1.4 * dt);
        if (speed > 0.1) this.setHorizontal(this.vel.x / this.horizontalSpeed, this.vel.z / this.horizontalSpeed, speed);
        else this.setHorizontal(wish.x, wish.z, speed);
      } else {
        if (speed < 0.5) this.setHorizontal(wish.x, wish.z, speed);
        else this.steer(wish.x, wish.z, MOVE.turnRate * dt);
        if (speed < cap) {
          const accel = speed < MOVE.walkSpeed ? MOVE.accelStart : MOVE.accelSprint;
          speed = Math.min(cap, speed + accel * dt);
        } else {
          speed = Math.max(cap, speed - MOVE.overspeedDecay * dt);
        }
        const length = this.horizontalSpeed;
        if (length > 1e-4) this.setHorizontal(this.vel.x / length, this.vel.z / length, speed);
        else this.setHorizontal(wish.x, wish.z, speed);
      }
    } else if (speed > 0) {
      const next = Math.max(0, speed - MOVE.decel * dt);
      this.setHorizontal(this.vel.x / speed, this.vel.z / speed, next);
    }

    if (this.slideBuffer > 0 && this.horizontalSpeed >= MOVE.slideMinEntry) {
      this.startSlide();
      return;
    }
    if (input.slideHeld && this.horizontalSpeed < MOVE.slideMinEntry) {
      this.height = BODY.lowHeight;
    }
    if (this.vaultBuffer > 0 && this.tryVault(input)) return;
    if (this.tryZip(input, false)) return;

    if (this.jumpBuffer > 0 && this.tryStand()) {
      this.jump();
      this.integrateAir(input, dt);
      return;
    }

    this.vel.y = -1;
    const result = this.move(dt, true);
    this.countStride(dt);
    if (!result.onGround) this.leaveGround();
  }

  private leaveGround(): void {
    this.state = 'air';
    this.vel.y = 0;
    this.coyote = MOVE.coyoteTime;
    this.jumpCuttable = false;
  }

  // ---------------------------------------------------------------- slide

  private startSlide(): void {
    this.slideBuffer = 0;
    this.state = 'slide';
    this.height = BODY.lowHeight;
    this.slideTime = 0;
    const speed = this.horizontalSpeed;
    if (this.slideCooldown <= 0 && speed > 0) {
      const boosted = Math.max(speed, Math.min(MOVE.slideMaxSpeed, speed + MOVE.slideBoost));
      this.setHorizontal(this.vel.x / speed, this.vel.z / speed, boosted);
      this.slideCooldown = MOVE.slideBoostCooldown;
    }
    this.emit('slideStart');
  }

  private endSlide(): void {
    this.state = 'ground';
    this.tryStand();
    this.emit('slideEnd');
  }

  private updateSlide(input: MoveInput, dt: number): void {
    this.slideTime += dt;
    const wish = this.wishDirection(input);
    const covered = !this.canStand();
    let speed = this.horizontalSpeed;

    if (wish.active && speed > 0.5 && this.vel.x * wish.x + this.vel.z * wish.z > 0) {
      this.steer(wish.x, wish.z, 1.5 * dt);
    }
    const ramp = Math.min(1, Math.max(0, (this.slideTime - MOVE.slideStartGrace) / 0.9));
    const friction =
      this.slideTime < MOVE.slideStartGrace
        ? 0
        : MOVE.slideFrictionStart + (MOVE.slideFriction - MOVE.slideFrictionStart) * ramp;
    if (speed > 0) {
      const next = Math.max(0, speed - friction * dt);
      this.setHorizontal(this.vel.x / speed, this.vel.z / speed, next);
      speed = next;
    }

    if (covered) {
      // Under a duct: keep gliding, or crawl with the keys if stopped.
      const backing = wish.active && this.vel.x * wish.x + this.vel.z * wish.z < 0;
      if (speed > 0.5 && speed < MOVE.tunnelSpeed && !backing) {
        this.setHorizontal(this.vel.x / speed, this.vel.z / speed, MOVE.tunnelSpeed);
      } else if (speed <= 0.5 || backing) {
        this.setHorizontal(wish.x, wish.z, wish.active ? MOVE.crouchSpeed : 0);
      }
    } else {
      if (this.jumpBuffer > 0 && this.tryStand()) {
        this.emit('slideEnd');
        this.jump();
        this.integrateAir(input, dt);
        return;
      }
      const released = !input.slideHeld && this.slideTime > MOVE.slideMinTime;
      if (released || this.horizontalSpeed < MOVE.slideEndSpeed) {
        this.endSlide();
      }
    }

    this.vel.y = -1;
    const result = this.move(dt, true);
    if (!result.onGround) {
      if (this.state === 'slide') this.emit('slideEnd');
      this.leaveGround();
      this.tryStand();
    }
  }

  // ---------------------------------------------------------------- air

  private updateAir(input: MoveInput, dt: number): void {
    if (this.jumpBuffer > 0) {
      if (this.wallCoyote > 0 && this.lastWall) this.wallJump(this.lastWall);
      else if (this.coyote > 0 && this.tryStand()) this.jump();
    }
    this.integrateAir(input, dt);
  }

  private integrateAir(input: MoveInput, dt: number): void {
    const wish = this.wishDirection(input);
    if (wish.active) {
      const speed = this.horizontalSpeed;
      const along = this.vel.x * wish.x + this.vel.z * wish.z;
      if (speed > 1 && along < -0.25 * speed) {
        this.vel.x += wish.x * MOVE.airAccel * dt;
        this.vel.z += wish.z * MOVE.airAccel * dt;
      } else if (speed >= MOVE.airSteerCap * 0.8) {
        this.steer(wish.x, wish.z, 2.3 * dt);
      } else {
        this.vel.x += wish.x * MOVE.airAccel * dt;
        this.vel.z += wish.z * MOVE.airAccel * dt;
        const next = this.horizontalSpeed;
        const limit = Math.max(speed, MOVE.airSteerCap);
        if (next > limit) this.setHorizontal(this.vel.x / next, this.vel.z / next, limit);
      }
    }

    let gravity: number = this.vel.y > 0 ? MOVE.gravityUp : MOVE.gravityDown;
    if (this.vel.y > 0 && this.jumpCuttable && !input.jumpHeld) gravity *= MOVE.jumpCutGravity;
    this.vel.y = Math.max(-MOVE.terminalVelocity, this.vel.y - gravity * dt);

    const impact = -this.vel.y;
    const speedBefore = this.horizontalSpeed;
    const velX = this.vel.x;
    const velZ = this.vel.z;
    const result = this.move(dt, false);

    if (result.onGround) {
      this.land(input, impact);
      return;
    }
    if (this.height < BODY.standHeight) this.tryStand();
    if (this.tryZip(input, true)) return;
    if (this.tryMantle(input, speedBefore)) return;
    this.tryWallRun(input, velX, velZ);
  }

  private land(input: MoveInput, impact: number): void {
    this.state = 'ground';
    this.wallCount = 0;
    this.lastWallPlane = '';
    this.wallCoyote = 0;
    this.jumpCuttable = false;
    const wantsSlide = input.slideHeld || this.slideBuffer > 0;
    if (impact > MOVE.hardLandingSpeed) {
      if (wantsSlide) {
        this.emit('roll', impact);
      } else {
        this.vel.x *= 0.45;
        this.vel.z *= 0.45;
        this.momentum = 0;
        this.emit('hardLand', impact);
      }
    } else if (impact > 2.5) {
      this.emit('land', impact);
    }
    if (wantsSlide && this.horizontalSpeed >= MOVE.slideMinEntry) this.startSlide();
  }

  // ---------------------------------------------------------------- wall run

  private tryWallRun(input: MoveInput, velX: number, velZ: number): void {
    if (input.moveZ <= 0 || this.wallCooldown > 0 || this.vel.y > 6) return;
    if (this.wallCount >= MOVE.wallMaxPerAirtime) return;
    const speed = Math.hypot(velX, velZ);
    if (speed < MOVE.wallMinSpeed) return;
    // Not while the feet are practically on the floor.
    if (!isFree(this.level.world, this.pos.x, this.pos.y - 0.3, this.pos.z, 0.3)) return;

    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    for (const contact of findWalls(this.level.world, this.pos, this.height)) {
      if (contact.plane === this.lastWallPlane) continue;
      const into = velX * contact.nx + velZ * contact.nz;
      const tx = velX - contact.nx * into;
      const tz = velZ - contact.nz * into;
      const tangent = Math.hypot(tx, tz);
      // Must be travelling along the wall and looking roughly the same way.
      if (tangent < MOVE.wallMinSpeed * 0.85 || into > 1.5) continue;
      if ((tx * lookX + tz * lookZ) / tangent < 0.25) continue;

      const dirX = tx / tangent;
      const dirZ = tz / tangent;
      const side = -contact.nx * -dirZ + -contact.nz * dirX >= 0 ? 1 : -1;
      this.state = 'wallrun';
      this.wall = { contact, time: 0, side };
      this.wallCount++;
      this.lastWall = contact;
      this.lastWallPlane = contact.plane;
      this.setHorizontal(dirX, dirZ, Math.max(speed, MOVE.wallRunSpeed));
      this.vel.y = this.vel.y > -10 ? Math.max(this.vel.y * 0.3, MOVE.wallStartLift) : 0;
      this.emit('wallStart');
      return;
    }
  }

  /** Draws the body onto the wall over a few steps so the view never snaps. */
  private hugWall(contact: WallContact, dt: number): void {
    if (contact.dist <= 0) return;
    const axis = contact.nx !== 0 ? 'x' : 'z';
    const sign = contact.nx !== 0 ? -contact.nx : -contact.nz;
    sweepAxis(this.level.world, this.pos, this.height, axis, sign * Math.min(contact.dist, MOVE.wallPull * dt));
  }

  private endWallRun(): void {
    this.state = 'air';
    this.wall = null;
    this.wallCoyote = MOVE.wallCoyoteTime;
    this.jumpCuttable = false;
    this.emit('wallEnd');
  }

  private wallJump(contact: WallContact): void {
    let x = this.vel.x + contact.nx * MOVE.wallJumpOut;
    let z = this.vel.z + contact.nz * MOVE.wallJumpOut;
    const speed = Math.hypot(x, z);
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    if (speed > 0 && lookX * contact.nx + lookZ * contact.nz > 0.2) {
      // Looking away from the wall aims the jump.
      const bx = (x / speed) * 0.35 + lookX * 0.65;
      const bz = (z / speed) * 0.35 + lookZ * 0.65;
      const length = Math.hypot(bx, bz) || 1;
      x = (bx / length) * speed;
      z = (bz / length) * speed;
    }
    this.vel.set(x, MOVE.wallJumpUp, z);
    this.state = 'air';
    this.wall = null;
    this.wallCoyote = 0;
    this.wallCooldown = MOVE.wallCooldown;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.jumpCuttable = false;
    this.emit('wallJump');
  }

  private updateWallRun(input: MoveInput, dt: number): void {
    const run = this.wall!;
    run.time += dt;
    if (this.jumpBuffer > 0) {
      this.wallJump(run.contact);
      this.integrateAir(input, dt);
      return;
    }
    const contact = findWalls(this.level.world, this.pos, this.height).find(
      (c) => c.nx === run.contact.nx && c.nz === run.contact.nz,
    );
    const speed = this.horizontalSpeed;
    if (!contact || input.moveZ <= 0 || input.slidePressed || run.time > MOVE.wallMaxTime || speed < 2) {
      this.endWallRun();
      this.integrateAir(input, dt);
      return;
    }
    run.contact = contact;
    this.lastWall = contact;
    this.hugWall(contact, dt);

    const t = run.time / MOVE.wallMaxTime;
    const gravity =
      MOVE.wallGravityStart + (MOVE.wallGravityEnd - MOVE.wallGravityStart) * t * t;
    this.vel.y -= gravity * dt;
    const result = this.move(dt, false);
    this.countStride(dt * 1.35);

    if (result.onGround) {
      this.wall = null;
      this.emit('wallEnd');
      this.land(input, 0);
      return;
    }
    if (this.tryMantle(input, speed)) {
      this.wall = null;
      return;
    }
    if (result.blockedX || result.blockedZ) this.endWallRun();
  }

  // ---------------------------------------------------------------- vault and mantle

  private tryVault(input: MoveInput): boolean {
    const speed = this.horizontalSpeed;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    let dirX = lookX;
    let dirZ = lookZ;
    if (speed > 2 && (this.vel.x * lookX + this.vel.z * lookZ) / speed > 0.7) {
      dirX = this.vel.x / speed;
      dirZ = this.vel.z / speed;
    } else if (input.moveZ < 0) {
      return false;
    }
    const plan = findVault(this.level.world, this.pos, dirX, dirZ, speed);
    if (!plan) return false;

    const distance = Math.hypot(plan.end.x - this.pos.x, plan.end.z - this.pos.z);
    const exitSpeed = Math.max(speed, 6.2);
    this.startManeuver('vault', {
      end: plan.end,
      top: plan.top,
      duration: plan.climbOn ? 0.36 : Math.min(0.42, Math.max(0.22, distance / exitSpeed)),
      exitSpeed: plan.climbOn ? Math.max(speed * 0.8, 4) : exitSpeed,
      dirX,
      dirZ,
      endHeight: BODY.standHeight,
    });
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.emit('vault');
    return true;
  }

  private tryMantle(input: MoveInput, entrySpeed: number): boolean {
    if (input.moveZ <= 0 || this.vel.y > 3.5) return false;
    let dirX = -Math.sin(this.yaw);
    let dirZ = -Math.cos(this.yaw);
    if (this.state === 'wallrun') {
      const speed = this.horizontalSpeed;
      if (speed > 1) {
        dirX = this.vel.x / speed;
        dirZ = this.vel.z / speed;
      }
    }
    const plan = findLedge(this.level.world, this.pos, dirX, dirZ);
    if (!plan) return false;
    const rise = plan.top - this.pos.y;
    this.startManeuver('mantle', {
      end: plan.end,
      top: plan.top,
      duration: 0.2 + rise * 0.13,
      exitSpeed: Math.max(4, Math.min(entrySpeed, MOVE.sprintSpeed) * 0.72),
      dirX,
      dirZ,
      endHeight: plan.height,
    });
    this.emit('mantle', rise);
    return true;
  }

  private startManeuver(
    state: 'vault' | 'mantle',
    plan: Omit<Maneuver, 'start' | 'time'>,
  ): void {
    this.state = state;
    this.maneuver = { ...plan, start: this.pos.clone(), time: 0 };
    this.height = BODY.lowHeight;
    this.vel.set(plan.dirX * plan.exitSpeed, 0, plan.dirZ * plan.exitSpeed);
  }

  private updateManeuver(dt: number): void {
    const move = this.maneuver!;
    move.time += dt;
    const t = Math.min(1, move.time / move.duration);
    const { start, end, top } = move;
    const climbing = this.state === 'mantle' || end.y > start.y + 0.2;

    if (climbing) {
      // Rise first, then carry over the edge.
      const up = smooth(Math.min(1, t / 0.72));
      const forward = smooth(Math.max(0, (t - 0.3) / 0.7));
      this.pos.set(
        start.x + (end.x - start.x) * forward,
        start.y + (end.y - start.y) * up,
        start.z + (end.z - start.z) * forward,
      );
    } else {
      const arc = Math.pow(Math.sin(Math.PI * t), 0.55);
      const base = start.y + (end.y - start.y) * t;
      this.pos.set(
        start.x + (end.x - start.x) * t,
        base + Math.max(0, top + 0.08 - base) * arc,
        start.z + (end.z - start.z) * t,
      );
    }

    if (t < 1) return;
    this.pos.copy(end);
    this.maneuver = null;
    this.height = move.endHeight;
    this.wallCount = 0;
    this.lastWallPlane = '';
    this.vel.set(move.dirX * move.exitSpeed, 0, move.dirZ * move.exitSpeed);
    const grounded = !isFree(this.level.world, this.pos.x, this.pos.y - 0.06, this.pos.z, 0.05);
    if (grounded) {
      this.state = move.endHeight < BODY.standHeight ? 'slide' : 'ground';
      if (this.state === 'slide') this.slideTime = 0;
    } else {
      this.leaveGround();
    }
    this.tryStand();
  }

  // ---------------------------------------------------------------- zipline

  private tryZip(input: MoveInput, airborne: boolean): boolean {
    if (this.zipCooldown > 0) return false;
    if (!airborne && this.vaultBuffer <= 0) return false;
    for (const line of this.level.ziplines) {
      const hx = this.pos.x - line.start.x;
      const hy = this.pos.y + MOVE.zipHang - line.start.y;
      const hz = this.pos.z - line.start.z;
      const along = hx * line.dir.x + hy * line.dir.y + hz * line.dir.z;
      if (along < -1.2 || along > Math.min(14, line.length - 3)) continue;
      const d = Math.max(0, along);
      const off = Math.hypot(hx - line.dir.x * d, hy - line.dir.y * d, hz - line.dir.z * d);
      if (off > (input.interactPressed || this.vaultBuffer > 0 ? 2.4 : 1.8)) continue;
      // Only catch it when heading down the line.
      const lookX = -Math.sin(this.yaw);
      const lookZ = -Math.cos(this.yaw);
      if (lookX * line.dir.x + lookZ * line.dir.z < 0.3) continue;

      this.zip = {
        line,
        dist: d,
        speed: Math.min(MOVE.zipMaxSpeed, Math.max(MOVE.zipMinSpeed, this.horizontalSpeed)),
      };
      this.state = 'zip';
      this.height = BODY.standHeight;
      this.vaultBuffer = 0;
      this.jumpBuffer = 0;
      this.placeOnZip();
      this.emit('zipStart');
      return true;
    }
    return false;
  }

  private placeOnZip(): void {
    const { line, dist } = this.zip!;
    const tx = line.start.x + line.dir.x * dist;
    const ty = line.start.y + line.dir.y * dist - MOVE.zipHang;
    const tz = line.start.z + line.dir.z * dist;
    // Ease onto the cable so grabbing it never snaps the camera.
    this.pos.x += (tx - this.pos.x) * 0.2;
    this.pos.y += (ty - this.pos.y) * 0.2;
    this.pos.z += (tz - this.pos.z) * 0.2;
  }

  private updateZip(input: MoveInput, dt: number): void {
    const ride = this.zip!;
    const { line } = ride;
    ride.speed = Math.min(MOVE.zipMaxSpeed, ride.speed + MOVE.zipAccel * dt);
    ride.dist += ride.speed * dt;
    this.vel.copy(line.dir).multiplyScalar(ride.speed);
    this.placeOnZip();

    const jumped = input.jumpPressed;
    const dropped = input.slidePressed;
    if (!jumped && !dropped && ride.dist < line.length) return;

    const keep = jumped ? 0.85 : 0.7;
    this.vel.set(line.dir.x * ride.speed * keep, jumped ? 5 : 0, line.dir.z * ride.speed * keep);
    this.zip = null;
    this.state = 'air';
    this.zipCooldown = 1;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = dropped ? 0 : this.slideBuffer;
    this.jumpCuttable = false;
    this.wallCount = 0;
    this.lastWallPlane = '';
    this.emit('zipEnd');
  }
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
