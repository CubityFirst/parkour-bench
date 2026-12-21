/**
 * Turns input intent into movement. One small state machine:
 *
 *   ground ⇄ slide ⇄ crouch
 *     ⇅
 *    air ⇄ wallrun          vault / mantle (short scripted moves)
 *
 * The controller is deterministic and free of DOM and rendering code, so the
 * tests can drive it directly.
 */

import { BODY, MANTLE, MOVE, SLIDE, VAULT, WALLRUN } from '../game/config.ts';
import { rampLift, type CollisionWorld } from '../world/CollisionWorld.ts';
import { findWall, planMantle, planVault, type MotionPlan, type WallContact } from './ParkourSystem.ts';
import { createBody, isFree, moveBody, type MoveResult, type PlayerBody } from './PlayerPhysics.ts';

export type Mode = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle';

export interface Intent {
  /** -1..1, positive is forward. */
  forward: number;
  /** -1..1, positive is right. */
  strafe: number;
  sprint: boolean;
  jump: boolean;
  jumpPressed: boolean;
  slide: boolean;
  slidePressed: boolean;
  actionPressed: boolean;
  /** Look direction in radians; 0 faces -Z, positive turns left. */
  yaw: number;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; speed: number }
  | { type: 'hardLanding'; speed: number }
  | { type: 'roll' }
  | { type: 'step'; wall: boolean; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: -1 | 1 }
  | { type: 'wallrunEnd' }
  | { type: 'walljump' }
  | { type: 'vault'; duration: number; rise: number }
  | { type: 'mantle'; duration: number; rise: number }
  | { type: 'stepUp'; height: number }
  | { type: 'stepDown'; height: number };

export interface ActiveMotion {
  plan: MotionPlan;
  time: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  entrySpeed: number;
}

export function idleIntent(yaw = 0): Intent {
  return {
    forward: 0,
    strafe: 0,
    sprint: false,
    jump: false,
    jumpPressed: false,
    slide: false,
    slidePressed: false,
    actionPressed: false,
    yaw,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class PlayerController {
  readonly body: PlayerBody = createBody();
  readonly world: CollisionWorld;
  mode: Mode = 'ground';
  modeTime = 0;
  events: PlayerEvent[] = [];
  /** +1 wall on the right, -1 on the left, 0 when not wall running. */
  wallSide: -1 | 0 | 1 = 0;
  /** Advances by one per footfall; drives footsteps and head bob together. */
  stride = 0;
  motion: ActiveMotion | null = null;

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private actionBuffer = 0;
  /** True while rising from a jump, so releasing the button cuts it short. */
  private jumpRising = false;
  private slideBoostCooldown = 0;
  private stagger = 0;
  private wall: WallContact | null = null;
  private lastWall: WallContact | null = null;
  private wallDirX = 0;
  private wallDirZ = 0;
  private wallSpeed = 0;
  private wallRelease = 0;
  private wallCoyote = 0;
  private wallDelay = 0;
  private wallChain = 0;
  /** Upward speed the current kicker ramp would add. */
  private lift = 0;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get speed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }

  respawn(x: number, y: number, z: number): void {
    Object.assign(this.body, { x, y, z, vx: 0, vy: 0, vz: 0, height: BODY.standHeight, grounded: true });
    this.mode = 'ground';
    this.modeTime = 0;
    this.events.length = 0;
    this.wallSide = 0;
    this.stride = 0;
    this.motion = null;
    this.wall = null;
    this.lastWall = null;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.actionBuffer = 0;
    this.slideBoostCooldown = this.stagger = this.wallCoyote = this.wallDelay = this.lift = 0;
    this.wallChain = 0;
    this.jumpRising = false;
  }

  /** Advance the simulation by one fixed step. */
  step(intent: Intent, dt: number): void {
    this.modeTime += dt;
    this.jumpBuffer = intent.jumpPressed ? MOVE.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = intent.slidePressed ? SLIDE.bufferTime : Math.max(0, this.slideBuffer - dt);
    this.actionBuffer = intent.actionPressed ? VAULT.bufferTime : Math.max(0, this.actionBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.wallDelay = Math.max(0, this.wallDelay - dt);
    this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    this.stagger = Math.max(0, this.stagger - dt);

    switch (this.mode) {
      case 'vault':
      case 'mantle':
        this.stepMotion(dt);
        break;
      case 'wallrun':
        this.stepWallRun(intent, dt);
        break;
      case 'slide':
        this.stepSlide(intent, dt);
        break;
      case 'air':
        this.stepAir(intent, dt);
        break;
      default:
        this.stepGround(intent, dt);
    }
    this.advanceStride(dt);
  }

  /** What the action key would do from here, for the on-screen prompt. */
  availableAction(yaw: number): 'vault' | 'climb' | null {
    if (this.mode !== 'ground' && this.mode !== 'slide') return null;
    const dx = -Math.sin(yaw);
    const dz = -Math.cos(yaw);
    if (planVault(this.world, this.body, dx, dz, this.speed)) return 'vault';
    if (planMantle(this.world, this.body, dx, dz)) return 'climb';
    return null;
  }

  private emit(event: PlayerEvent): void {
    this.events.push(event);
  }

  private setMode(mode: Mode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.modeTime = 0;
  }

  private tryStand(): boolean {
    const b = this.body;
    if (b.height >= BODY.standHeight) return true;
    if (!isFree(this.world, b.x, b.y, b.z, BODY.standHeight)) return false;
    b.height = BODY.standHeight;
    return true;
  }

  // --- ground ---------------------------------------------------------------

  private stepGround(intent: Intent, dt: number): void {
    if (this.actionBuffer > 0 && this.tryAction(intent)) return;
    if (this.jumpBuffer > 0 && this.jump()) {
      this.stepAir(intent, dt);
      return;
    }

    if (this.mode === 'ground') {
      if (this.slideBuffer > 0 && this.speed >= SLIDE.minEntrySpeed) {
        this.startSlide();
        this.stepSlide(intent, dt);
        return;
      }
      if (intent.slide && this.speed < SLIDE.minEntrySpeed) {
        this.body.height = BODY.lowHeight;
        this.setMode('crouch');
      }
    } else if (!intent.slide && this.tryStand()) {
      this.setMode('ground');
    }

    this.accelerate(intent, dt);
    this.integrate(intent, dt);
    if (!this.body.grounded) this.leaveGround();
  }

  private accelerate(intent: Intent, dt: number): void {
    const b = this.body;
    let { x: wx, z: wz, length } = wishDirection(intent);
    let speed = this.speed;

    if (length < 1e-3) {
      const next = Math.max(0, speed - MOVE.decelStop * dt);
      const scale = speed > 0 ? next / speed : 0;
      b.vx *= scale;
      b.vz *= scale;
      return;
    }

    // Pushing diagonally into a wall runs along it at full speed.
    if (this.wallAhead(Math.sign(wx), 0) && Math.abs(wz) > 0.2) {
      wx = 0;
      wz = Math.sign(wz);
    } else if (this.wallAhead(0, Math.sign(wz)) && Math.abs(wx) > 0.2) {
      wz = 0;
      wx = Math.sign(wx);
    }

    let top: number = intent.sprint && intent.forward > 0 ? MOVE.sprintSpeed : MOVE.runSpeed;
    if (intent.forward < 0) top = MOVE.runSpeed * MOVE.backpedalScale;
    if (this.mode === 'crouch') top = MOVE.crouchSpeed;
    if (this.stagger > 0) top *= 0.5;

    if (speed > 0.5) {
      const cx = b.vx / speed;
      const cz = b.vz / speed;
      const dot = cx * wx + cz * wz;
      if (dot < -0.25) {
        // Reversing: brake first, then build up the other way.
        const next = speed - MOVE.brake * dt;
        if (next > 0) {
          b.vx = cx * next;
          b.vz = cz * next;
          return;
        }
        speed = 0;
      } else {
        // Carve: rotate the momentum toward the wanted direction.
        const turn = Math.min(Math.acos(clamp(dot, -1, 1)), MOVE.turnRate * dt);
        const sin = Math.sin(turn) * (cx * wz - cz * wx >= 0 ? 1 : -1);
        const cos = Math.cos(turn);
        wx = cx * cos - cz * sin;
        wz = cx * sin + cz * cos;
        speed *= 1 - Math.max(0, 1 - dot) * 0.9 * dt;
      }
    }

    if (speed < top) {
      const accel = speed < MOVE.runSpeed ? MOVE.accelRun : MOVE.accelSprint;
      speed = Math.min(top, speed + accel * dt);
    } else {
      const bleed = this.mode === 'crouch' ? MOVE.decelStop : MOVE.decelOverspeed;
      speed = Math.max(top, speed - bleed * dt);
    }
    b.vx = wx * speed;
    b.vz = wz * speed;
  }

  /** Is the body pressed against something too tall to step over? */
  private wallAhead(sx: number, sz: number): boolean {
    if (!sx && !sz) return false;
    const b = this.body;
    const above = BODY.stepHeight + 0.01;
    return !isFree(this.world, b.x + sx * 0.03, b.y + above, b.z + sz * 0.03, b.height - above);
  }

  private jump(): boolean {
    if (!this.tryStand()) return false;
    const b = this.body;
    b.vy = MOVE.jumpSpeed + this.lift;
    this.lift = 0;
    const speed = this.speed;
    if (speed > MOVE.runSpeed) {
      const boosted = Math.max(speed, Math.min(speed + MOVE.jumpForwardBoost, MOVE.sprintSpeed + 0.6));
      b.vx *= boosted / speed;
      b.vz *= boosted / speed;
    }
    b.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpRising = true;
    this.setMode('air');
    this.emit({ type: 'jump' });
    return true;
  }

  private leaveGround(): void {
    this.coyote = MOVE.coyoteTime;
    this.setMode('air');
    this.tryStand();
  }

  // --- shared integration ----------------------------------------------------

  private integrate(intent: Intent, dt: number, gravity = true): MoveResult {
    const b = this.body;
    const wasGrounded = b.grounded;
    if (gravity) {
      let g: number = b.vy > 0 ? MOVE.gravityRise : MOVE.gravityFall;
      if (b.vy > 0 && this.jumpRising && !intent.jump) g *= MOVE.jumpCutScale;
      if (b.vy <= 0) this.jumpRising = false;
      b.vy = Math.max(-MOVE.maxFallSpeed, b.vy - g * dt);
    }
    const { vx, vz } = b;
    const result = moveBody(this.world, b, dt, this.mode !== 'air');
    if (result.stepUp > 0) this.emit({ type: 'stepUp', height: result.stepUp });
    if (result.stepDown > 0.03) this.emit({ type: 'stepDown', height: result.stepDown });

    if (result.ramp) {
      this.lift = rampLift(result.ramp, vx, vz);
    } else if (wasGrounded && !b.grounded && this.lift > 0) {
      // Ran off the lip of a kicker: keep the upward momentum.
      b.vy = Math.max(b.vy, this.lift);
      this.lift = 0;
    } else if (b.grounded) {
      this.lift = 0;
    }
    return result;
  }

  // --- air -------------------------------------------------------------------

  private stepAir(intent: Intent, dt: number): void {
    const b = this.body;
    if (this.jumpBuffer > 0) {
      if (this.coyote > 0) this.jump();
      else if (this.wallCoyote > 0 && this.lastWall) this.wallJump(intent, this.lastWall);
    }

    // Ledge recovery: pull up when facing a ledge within arm's reach.
    if (intent.forward > 0 && b.vy < MANTLE.maxRiseSpeed) {
      const plan = planMantle(this.world, b, -Math.sin(intent.yaw), -Math.cos(intent.yaw));
      if (plan) {
        this.startMotion(plan);
        return;
      }
    }
    if (this.actionBuffer > 0 && this.tryAction(intent)) return;
    if (this.tryWallRun(intent, dt)) return;

    this.airControl(intent, dt);
    if (b.height < BODY.standHeight && !intent.slide) this.tryStand();
    const result = this.integrate(intent, dt);
    if (result.landed) this.land(intent, result.landingSpeed);
  }

  /** Steering only: air control can redirect momentum but never add to it. */
  private airControl(intent: Intent, dt: number): void {
    const b = this.body;
    const wish = wishDirection(intent);
    if (wish.length < 1e-3) return;
    const cap = Math.max(this.speed, MOVE.airSpeedCap);
    b.vx += wish.x * MOVE.airAccel * dt;
    b.vz += wish.z * MOVE.airAccel * dt;
    const speed = this.speed;
    if (speed > cap) {
      b.vx *= cap / speed;
      b.vz *= cap / speed;
    }
  }

  private land(intent: Intent, speed: number): void {
    const b = this.body;
    this.wallChain = 0;
    this.lastWall = null;
    this.jumpRising = false;
    this.setMode('ground');
    this.emit({ type: 'land', speed });

    const hard = speed > MOVE.hardLandingSpeed;
    if ((intent.slide || this.slideBuffer > 0) && this.speed >= SLIDE.minEntrySpeed) {
      // Sliding out of a big drop is a roll: all momentum is kept.
      this.startSlide();
      if (hard) this.emit({ type: 'roll' });
      return;
    }
    if (hard) {
      b.vx *= MOVE.hardLandingKeep;
      b.vz *= MOVE.hardLandingKeep;
      this.stagger = MOVE.staggerTime;
      this.emit({ type: 'hardLanding', speed });
    }
    if (!this.tryStand()) this.setMode('crouch');
  }

  // --- slide -----------------------------------------------------------------

  private startSlide(): void {
    const b = this.body;
    b.height = BODY.lowHeight;
    this.slideBuffer = 0;
    const speed = this.speed;
    if (speed >= MOVE.runSpeed - 0.3 && this.slideBoostCooldown <= 0) {
      const boosted = Math.max(speed, Math.min(speed + SLIDE.boost, SLIDE.maxBoostSpeed));
      b.vx *= boosted / speed;
      b.vz *= boosted / speed;
      this.slideBoostCooldown = SLIDE.boostCooldown;
    }
    this.setMode('slide');
    this.emit({ type: 'slideStart' });
  }

  private stepSlide(intent: Intent, dt: number): void {
    const b = this.body;
    // Jumping out of a slide keeps all of its speed.
    if (this.jumpBuffer > 0 && this.tryStand()) {
      this.emit({ type: 'slideEnd' });
      this.jump();
      this.stepAir(intent, dt);
      return;
    }
    if (this.actionBuffer > 0 && this.tryAction(intent)) {
      this.emit({ type: 'slideEnd' });
      return;
    }

    let speed = this.speed;
    if (speed > 0.1) {
      // A little steering toward where the player looks.
      const cx = b.vx / speed;
      const cz = b.vz / speed;
      const fx = -Math.sin(intent.yaw);
      const fz = -Math.cos(intent.yaw);
      const angle = Math.acos(clamp(cx * fx + cz * fz, -1, 1));
      const turn = angle < 1.6 ? Math.min(angle, SLIDE.turnRate * dt) : 0;
      const sin = Math.sin(turn) * (cx * fz - cz * fx >= 0 ? 1 : -1);
      const cos = Math.cos(turn);
      speed = Math.max(0, speed - SLIDE.friction * dt);
      b.vx = (cx * cos - cz * sin) * speed;
      b.vz = (cx * sin + cz * cos) * speed;
    }

    if (speed < SLIDE.minSpeed || (!intent.slide && this.modeTime > SLIDE.minTime)) {
      if (this.tryStand()) {
        this.emit({ type: 'slideEnd' });
        this.setMode('ground');
      } else if (speed < MOVE.crouchSpeed) {
        // Stopped under something low: crawl out rather than get stuck.
        this.emit({ type: 'slideEnd' });
        this.setMode('crouch');
      }
    }

    this.integrate(intent, dt);
    if (!b.grounded) {
      if (this.mode === 'slide') this.emit({ type: 'slideEnd' });
      this.leaveGround();
    }
  }

  // --- wall running ----------------------------------------------------------

  private tryWallRun(intent: Intent, dt: number): boolean {
    const b = this.body;
    if (this.wallDelay > 0 || intent.forward <= 0 || intent.slide) return false;
    if (this.wallChain >= WALLRUN.maxChain || b.vy < -11) return false;
    const contact = findWall(this.world, b);
    if (!contact || (this.lastWall && sameFace(this.lastWall, contact))) return false;
    // Not from standing next to a wall: the runner has to be off the floor.
    if (this.world.floorBelow(b.x, b.z, BODY.radius, b.y + 0.01, WALLRUN.minGroundClearance) !== null) return false;

    const vn = b.vx * contact.nx + b.vz * contact.nz;
    const ax = b.vx - contact.nx * vn;
    const az = b.vz - contact.nz * vn;
    const along = Math.hypot(ax, az);
    if (along < WALLRUN.minSpeed || -vn > along * 1.5 || vn > 1.5) return false;
    const dirX = ax / along;
    const dirZ = az / along;
    if (-Math.sin(intent.yaw) * dirX - Math.cos(intent.yaw) * dirZ < -0.1) return false;

    this.wallSpeed = Math.min(WALLRUN.maxSpeed, Math.max(along, this.speed * 0.95, WALLRUN.floorSpeed));
    this.wall = contact;
    this.wallDirX = dirX;
    this.wallDirZ = dirZ;
    // Right of travel is (-dirZ, dirX); the wall lies opposite its normal.
    this.wallSide = dirZ * contact.nx - dirX * contact.nz > 0 ? 1 : -1;
    b.vy = clamp(b.vy * 0.25 + 1.4, 1, 2.8);
    this.jumpRising = false;
    this.wallRelease = 0;
    this.wallChain++;
    this.setMode('wallrun');
    this.emit({ type: 'wallrunStart', side: this.wallSide });
    this.stepWallRun(intent, dt);
    return true;
  }

  private stepWallRun(intent: Intent, dt: number): void {
    const b = this.body;
    const wall = this.wall!;
    if (this.jumpBuffer > 0) {
      this.wallJump(intent, wall);
      this.stepAir(intent, dt);
      return;
    }
    if (!findWall(this.world, b, wall)) {
      this.endWallRun(0); // ran out of wall
      return;
    }
    this.wallRelease = intent.forward > 0 ? 0 : this.wallRelease + dt;
    if (this.wallRelease > WALLRUN.releaseGrace || this.modeTime > WALLRUN.maxTime || intent.slidePressed) {
      this.endWallRun(2.4);
      return;
    }

    const sag = clamp((this.modeTime - WALLRUN.sagStart) / 0.45, 0, 1);
    b.vy = Math.max(-MOVE.maxFallSpeed, b.vy - lerp(WALLRUN.gravity, WALLRUN.sagGravity, sag) * dt);
    this.wallSpeed = Math.max(0, this.wallSpeed - 0.45 * dt);
    b.vx = this.wallDirX * this.wallSpeed - wall.nx * 1.5;
    b.vz = this.wallDirZ * this.wallSpeed - wall.nz * 1.5;
    const fromX = b.x;
    const fromZ = b.z;
    this.integrate(intent, dt, false);
    // The push into the wall is only for contact; drop it from the momentum.
    b.vx = this.wallDirX * this.wallSpeed;
    b.vz = this.wallDirZ * this.wallSpeed;

    if (b.grounded) {
      this.wall = null;
      this.wallSide = 0;
      this.emit({ type: 'wallrunEnd' });
      this.land(intent, 0);
      return;
    }
    const progressed = (b.x - fromX) * this.wallDirX + (b.z - fromZ) * this.wallDirZ;
    if (progressed < this.wallSpeed * dt * 0.3) this.endWallRun(2);
  }

  private endWallRun(push: number): void {
    const wall = this.wall!;
    this.body.vx += wall.nx * push;
    this.body.vz += wall.nz * push;
    this.lastWall = wall;
    this.wall = null;
    this.wallSide = 0;
    this.wallDelay = WALLRUN.reattachDelay;
    this.wallCoyote = WALLRUN.coyoteTime;
    this.setMode('air');
    this.emit({ type: 'wallrunEnd' });
  }

  private wallJump(intent: Intent, wall: WallContact): void {
    const b = this.body;
    const lookX = -Math.sin(intent.yaw);
    const lookZ = -Math.cos(intent.yaw);
    let hx = this.wallDirX * this.wallSpeed + wall.nx * WALLRUN.jumpOut;
    let hz = this.wallDirZ * this.wallSpeed + wall.nz * WALLRUN.jumpOut;
    const away = lookX * wall.nx + lookZ * wall.nz;
    if (away > 0.15) {
      // Looking away from the wall aims the jump.
      const speed = Math.hypot(hx, hz);
      const mix = Math.min(0.75, away);
      hx = lerp(hx, lookX * speed, mix);
      hz = lerp(hz, lookZ * speed, mix);
    }
    const out = hx * wall.nx + hz * wall.nz;
    const minOut = WALLRUN.jumpOut * 0.6;
    if (out < minOut) {
      hx += wall.nx * (minOut - out);
      hz += wall.nz * (minOut - out);
    }
    b.vx = hx;
    b.vz = hz;
    b.vy = WALLRUN.jumpUp;
    this.jumpRising = true;
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.lastWall = wall;
    this.wallDelay = WALLRUN.reattachDelay;
    this.wall = null;
    this.wallSide = 0;
    this.setMode('air');
    this.emit({ type: 'walljump' });
  }

  // --- vault and mantle ------------------------------------------------------

  private tryAction(intent: Intent): boolean {
    const b = this.body;
    const dx = -Math.sin(intent.yaw);
    const dz = -Math.cos(intent.yaw);
    const plan = planVault(this.world, b, dx, dz, this.speed) ?? planMantle(this.world, b, dx, dz);
    if (!plan) return false;
    this.startMotion(plan);
    return true;
  }

  private startMotion(plan: MotionPlan): void {
    const b = this.body;
    const entrySpeed = this.speed;
    this.motion = { plan, time: 0, fromX: b.x, fromY: b.y, fromZ: b.z, entrySpeed };
    this.actionBuffer = 0;
    this.jumpBuffer = 0;
    this.wallChain = 0;
    this.lastWall = null;
    this.lift = 0;
    this.jumpRising = false;
    b.height = BODY.lowHeight;
    b.grounded = false;
    b.vx = plan.dirX * entrySpeed;
    b.vz = plan.dirZ * entrySpeed;
    b.vy = 0;
    this.setMode(plan.kind);
    this.emit({ type: plan.kind, duration: plan.duration, rise: plan.rise });
  }

  private stepMotion(dt: number): void {
    const m = this.motion!;
    const b = this.body;
    const p = m.plan;
    m.time = Math.min(p.duration, m.time + dt);
    const u = m.time / p.duration;
    let h: number;
    if (p.kind === 'vault') {
      h = u;
      const bump = Math.max(0, p.apexY - (m.fromY + p.endY) / 2);
      b.y = lerp(m.fromY, p.endY, u) + bump * Math.sin(Math.PI * u);
    } else {
      // Pull up first, then carry the body over the edge.
      b.y = lerp(m.fromY, p.endY, 1 - (1 - Math.min(1, u / 0.65)) ** 2);
      const over = clamp((u - 0.45) / 0.55, 0, 1);
      h = u < 0.45 ? (0.12 * u) / 0.45 : 0.12 + 0.88 * over * over * (3 - 2 * over);
    }
    b.x = lerp(m.fromX, p.endX, h);
    b.z = lerp(m.fromZ, p.endZ, h);
    if (u >= 1) this.finishMotion(m);
  }

  private finishMotion(m: ActiveMotion): void {
    const b = this.body;
    const p = m.plan;
    const speed = Math.min(
      WALLRUN.maxSpeed,
      p.kind === 'vault'
        ? Math.max(m.entrySpeed + VAULT.exitBoost, VAULT.minExitSpeed)
        : Math.max(m.entrySpeed * MANTLE.momentumKeep, MANTLE.minExitSpeed),
    );
    b.vx = p.dirX * speed;
    b.vz = p.dirZ * speed;
    b.vy = 0;
    this.motion = null;
    b.grounded = this.world.floorBelow(b.x, b.z, BODY.radius, b.y + 0.02, 0.08) !== null;
    if (!p.crouchAtEnd) this.tryStand();
    if (b.grounded) {
      this.setMode(b.height < BODY.standHeight ? 'crouch' : 'ground');
    } else {
      this.coyote = MOVE.coyoteTime;
      this.setMode('air');
    }
  }

  // --- footsteps -------------------------------------------------------------

  private advanceStride(dt: number): void {
    const wall = this.mode === 'wallrun';
    const running = (this.mode === 'ground' || this.mode === 'crouch') && this.speed > 1;
    if (!wall && !running) return;
    const length = wall ? 1.9 : 1.15 + this.speed * 0.1;
    const before = Math.floor(this.stride);
    this.stride += (this.speed * dt) / length;
    if (Math.floor(this.stride) !== before) this.emit({ type: 'step', wall, speed: this.speed });
  }
}

function sameFace(a: WallContact, b: WallContact): boolean {
  return a.nx === b.nx && a.nz === b.nz && Math.abs(a.plane - b.plane) < 0.05;
}

/** World-space direction the player is pushing toward. */
function wishDirection(intent: Intent): { x: number; z: number; length: number } {
  const sin = Math.sin(intent.yaw);
  const cos = Math.cos(intent.yaw);
  let x = -sin * intent.forward + cos * intent.strafe;
  let z = -cos * intent.forward - sin * intent.strafe;
  const length = Math.hypot(x, z);
  if (length > 1e-3) {
    x /= length;
    z /= length;
  }
  return { x, z, length };
}
