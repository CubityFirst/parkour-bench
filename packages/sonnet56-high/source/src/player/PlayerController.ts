// The movement state machine. It is fed one Command per fixed physics step and knows
// nothing about the DOM or rendering, which lets the tests play the level headlessly.

import { bodyBox, type CollisionWorld } from '../world/CollisionWorld.ts';
import type { Collider, Vec3 } from '../world/types.ts';
import { MOVE } from './constants.ts';
import { PlayerBody } from './PlayerPhysics.ts';
import { findLedge, findVault, findWall, findZip, type VaultPlan, type Zipline } from './ParkourSystem.ts';

export type Mode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zip';

export interface Command {
  /** -1..1, positive is forward. */
  forward: number;
  /** -1..1, positive is right. */
  strafe: number;
  sprint: boolean;
  jump: boolean;
  jumpPressed: boolean;
  slide: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
  yaw: number;
}

export type PlayerEventType =
  | 'jump'
  | 'land'
  | 'step'
  | 'slide'
  | 'wallrun'
  | 'walljump'
  | 'vault'
  | 'mantle'
  | 'zip'
  | 'unzip'
  | 'spring';

export interface PlayerEvent {
  type: PlayerEventType;
  value?: number;
}

export const IDLE_COMMAND: Command = {
  forward: 0,
  strafe: 0,
  sprint: false,
  jump: false,
  jumpPressed: false,
  slide: false,
  slidePressed: false,
  interactPressed: false,
  yaw: 0,
};

export class PlayerController {
  readonly body = new PlayerBody();
  readonly world: CollisionWorld;
  readonly ziplines: readonly Zipline[];
  mode: Mode = 'air';
  events: PlayerEvent[] = [];

  /** -1 wall on the left, 1 wall on the right, 0 none. */
  wallSide = 0;
  /** Progress 0..1 through a vault or mantle. */
  moveProgress = 0;
  slideTime = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private interactBuffer = 0;
  private boostCooldown = 0;
  private airTime = 0;
  private canCut = false;
  private slideDir = { x: 0, z: -1 };
  private wall: Collider | null = null;
  private lastWall: Collider | null = null;
  private wallNormal = { x: 0, z: 0 };
  private wallDir = { x: 0, z: -1 };
  private wallTime = 0;
  private stride = 0;
  private maneuver = { from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, top: 0, time: 0, duration: 1, speed: 0, dx: 0, dz: -1 };
  private zip: Zipline | null = null;
  private zipDist = 0;
  private zipSpeed = 0;
  private zipCooldown = 0;

  constructor(world: CollisionWorld, ziplines: readonly Zipline[] = []) {
    this.world = world;
    this.ziplines = ziplines;
  }

  /** Put the player down at a spawn point with all movement state cleared. */
  reset(pos: Vec3): void {
    const b = this.body;
    b.pos = { ...pos };
    b.vel = { x: 0, y: 0, z: 0 };
    b.height = MOVE.standHeight;
    b.grounded = true;
    b.ground = null;
    this.mode = 'ground';
    this.events = [];
    this.coyote = this.jumpBuffer = this.slideBuffer = this.interactBuffer = 0;
    this.boostCooldown = this.airTime = this.slideTime = this.wallTime = this.stride = 0;
    this.zipCooldown = this.zipDist = this.zipSpeed = 0;
    this.moveProgress = 0;
    this.wall = this.lastWall = null;
    this.wallSide = 0;
    this.zip = null;
    this.canCut = false;
  }

  step(cmd: Command, dt: number): void {
    this.jumpBuffer = cmd.jumpPressed ? MOVE.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = cmd.slidePressed ? 0.35 : Math.max(0, this.slideBuffer - dt);
    this.interactBuffer = cmd.interactPressed ? MOVE.interactBuffer : Math.max(0, this.interactBuffer - dt);
    this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);

    switch (this.mode) {
      case 'vault':
      case 'mantle':
        this.stepManeuver(dt);
        return;
      case 'zip':
        this.stepZip(dt);
        return;
      case 'wallrun':
        this.stepWallRun(cmd, dt);
        return;
      default:
        this.stepFree(cmd, dt);
    }
  }

  // ---------------------------------------------------------------- running, air and slide

  private stepFree(cmd: Command, dt: number): void {
    const b = this.body;
    const fwd = { x: -Math.sin(cmd.yaw), z: -Math.cos(cmd.yaw) };
    const right = { x: Math.cos(cmd.yaw), z: -Math.sin(cmd.yaw) };
    let wx = fwd.x * cmd.forward + right.x * cmd.strafe;
    let wz = fwd.z * cmd.forward + right.z * cmd.strafe;
    const wishLen = Math.hypot(wx, wz);
    if (wishLen > 0) {
      wx /= wishLen;
      wz /= wishLen;
    }

    // Try to stand back up whenever we are crouched outside a slide.
    if (this.mode !== 'slide' && b.height < MOVE.standHeight && b.fits(this.world, MOVE.standHeight)) {
      b.height = MOVE.standHeight;
    }

    if (b.grounded && this.mode !== 'slide') {
      const wantsSlide = cmd.slide || this.slideBuffer > 0;
      if (wantsSlide) this.startSlide(fwd);
    }

    if (this.mode === 'slide') this.slideVelocity(cmd, wx, wz, wishLen > 0, dt);
    else if (b.grounded) this.groundVelocity(cmd, wx, wz, wishLen > 0, dt);
    else if (wishLen > 0) this.airVelocity(wx, wz, dt);

    if (this.interactBuffer > 0 && this.tryInteract(cmd, fwd)) return;

    if (this.jumpBuffer > 0 && (b.grounded || this.coyote > 0)) this.tryJump();

    if (!b.grounded) {
      const rising = b.vel.y > 0;
      const g = rising ? (this.canCut && !cmd.jump ? MOVE.cutGravity : MOVE.gravity) : MOVE.fallGravity;
      b.vel.y = Math.max(-MOVE.terminalSpeed, b.vel.y - g * dt);
    } else if (b.vel.y <= 0) {
      // A small downward speed keeps the ground probe reporting contact.
      b.vel.y = -1;
    }

    const speedBefore = b.speed;
    const result = b.move(this.world, dt);

    if (result.landed && result.impact > 2.5) this.events.push({ type: 'land', value: result.impact });

    if (b.grounded) {
      this.coyote = MOVE.coyoteTime;
      this.airTime = 0;
      this.lastWall = null;
      if (this.mode === 'air') this.mode = 'ground';
      this.footsteps(dt);
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      this.airTime += dt;
      if (this.mode === 'ground') this.mode = 'air';
      if (this.mode === 'slide') this.mode = 'air';
      this.tryAirMoves(cmd, fwd, result.blockedX || result.blockedZ ? speedBefore : b.speed);
    }
  }

  private groundVelocity(cmd: Command, wx: number, wz: number, moving: boolean, dt: number): void {
    const v = this.body.vel;
    const speed = Math.hypot(v.x, v.z);
    const crouched = this.body.height < MOVE.standHeight;
    let target: number = cmd.sprint && cmd.forward > 0 ? MOVE.sprintSpeed : MOVE.walkSpeed;
    if (cmd.forward < 0) target *= 0.8;
    if (crouched) target = MOVE.crawlSpeed;

    if (!moving) {
      const next = Math.max(0, speed - MOVE.groundDecel * dt);
      const k = speed > 0 ? next / speed : 0;
      v.x *= k;
      v.z *= k;
      return;
    }

    const aligned = speed > 0.1 ? (v.x * wx + v.z * wz) / speed : 0;
    if (speed > MOVE.walkSpeed * 0.8 && aligned > 0.3) {
      // Carrying momentum: turn the velocity towards the wish direction, then adjust speed.
      let dx = v.x / speed + (wx - v.x / speed) * Math.min(1, MOVE.turnRate * dt);
      let dz = v.z / speed + (wz - v.z / speed) * Math.min(1, MOVE.turnRate * dt);
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      let next = speed;
      if (speed < target) next = Math.min(target, speed + MOVE.groundAccel * 0.45 * dt);
      else if (speed > target) next = Math.max(target, speed - (cmd.sprint ? MOVE.momentumDrag : MOVE.groundDecel * 0.5) * dt);
      v.x = dx * next;
      v.z = dz * next;
    } else {
      const ax = wx * target - v.x;
      const az = wz * target - v.z;
      const len = Math.hypot(ax, az);
      const step = Math.min(len, MOVE.groundAccel * dt);
      if (len > 0) {
        v.x += (ax / len) * step;
        v.z += (az / len) * step;
      }
    }
  }

  /** Air control steers, but never adds speed beyond what the jump already carried. */
  private airVelocity(wx: number, wz: number, dt: number): void {
    const v = this.body.vel;
    const before = Math.hypot(v.x, v.z);
    v.x += wx * MOVE.airAccel * dt;
    v.z += wz * MOVE.airAccel * dt;
    const limit = Math.max(before, MOVE.walkSpeed);
    const after = Math.hypot(v.x, v.z);
    if (after > limit) {
      v.x *= limit / after;
      v.z *= limit / after;
    }
  }

  private startSlide(fwd: { x: number; z: number }): void {
    const b = this.body;
    const speed = b.speed;
    if (speed >= MOVE.slideMinEntry) {
      this.slideDir = { x: b.vel.x / speed, z: b.vel.z / speed };
      if (this.boostCooldown <= 0 && speed < MOVE.slideBoostCap) {
        const next = Math.min(MOVE.slideBoostCap, speed + MOVE.slideBoost);
        b.vel.x = this.slideDir.x * next;
        b.vel.z = this.slideDir.z * next;
        this.boostCooldown = MOVE.slideBoostCooldown;
      }
      this.events.push({ type: 'slide' });
    } else {
      this.slideDir = { ...fwd };
    }
    this.mode = 'slide';
    this.slideTime = 0;
    this.slideBuffer = 0;
    b.height = MOVE.slideHeight;
  }

  private slideVelocity(cmd: Command, wx: number, wz: number, moving: boolean, dt: number): void {
    const b = this.body;
    this.slideTime += dt;
    let speed = b.speed;
    const canStand = b.fits(this.world, MOVE.standHeight);

    if (speed > MOVE.crawlSpeed + 0.05) {
      // Gentle steering while sliding.
      const fx = -Math.sin(cmd.yaw);
      const fz = -Math.cos(cmd.yaw);
      let dx = b.vel.x / speed;
      let dz = b.vel.z / speed;
      if (dx * fx + dz * fz > 0.2) {
        dx += (fx - dx) * Math.min(1, 1.4 * dt);
        dz += (fz - dz) * Math.min(1, 1.4 * dt);
      }
      const len = Math.hypot(dx, dz) || 1;
      this.slideDir = { x: dx / len, z: dz / len };
      speed = Math.max(MOVE.crawlSpeed, speed - MOVE.slideFriction * dt);
      b.vel.x = this.slideDir.x * speed;
      b.vel.z = this.slideDir.z * speed;
    } else {
      // Crawling: steer freely, and never get stuck under a low ceiling.
      const dir = moving ? { x: wx, z: wz } : canStand ? { x: 0, z: 0 } : this.slideDir;
      b.vel.x = dir.x * MOVE.crawlSpeed;
      b.vel.z = dir.z * MOVE.crawlSpeed;
    }

    const worn = speed <= MOVE.crawlSpeed + 0.3 || this.slideTime > MOVE.slideMaxTime;
    const released = !cmd.slide && this.slideTime > MOVE.slideMinTime;
    // Holding the key once slowed down keeps you crouched; letting go or timing out stands up.
    const exit = released || (worn && !cmd.slide);
    if (exit && canStand) {
      b.height = MOVE.standHeight;
      this.mode = b.grounded ? 'ground' : 'air';
    }
  }

  private tryJump(): void {
    const b = this.body;
    if (!b.fits(this.world, MOVE.standHeight)) return;
    b.height = MOVE.standHeight;
    const spring = b.ground?.spring === true;
    b.vel.y = spring ? MOVE.springSpeed : MOVE.jumpSpeed;
    if (spring && b.speed > 3) {
      const k = Math.max(b.speed, MOVE.springForward) / b.speed;
      b.vel.x *= k;
      b.vel.z *= k;
    }
    b.grounded = false;
    b.ground = null;
    this.canCut = !spring;
    this.mode = 'air';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.events.push({ type: spring ? 'spring' : 'jump' });
  }

  private footsteps(dt: number): void {
    if (this.mode !== 'ground') return;
    const speed = this.body.speed;
    if (speed < 1) {
      this.stride = 1.2;
      return;
    }
    this.stride += speed * dt;
    const length = speed > 7 ? 2.35 : 1.8;
    if (this.stride >= length) {
      this.stride -= length;
      this.events.push({ type: 'step', value: speed });
    }
  }

  // ---------------------------------------------------------------- vault, mantle, zipline

  private tryInteract(cmd: Command, fwd: { x: number; z: number }): boolean {
    const b = this.body;
    if (this.zipCooldown <= 0) {
      const zip = findZip(this.ziplines, b.pos, 1.6);
      if (zip) {
        this.startZip(zip.line, zip.dist);
        return true;
      }
    }
    // Prefer where the player is looking, unless running clearly elsewhere.
    let dir = fwd;
    const speed = b.speed;
    if (speed > 3 && (b.vel.x * fwd.x + b.vel.z * fwd.z) / speed > 0.6) dir = { x: b.vel.x / speed, z: b.vel.z / speed };
    if (cmd.forward < 0) return false;
    const plan = findVault(this.world, b.pos, dir.x, dir.z, speed);
    if (!plan) return false;
    this.startManeuver(plan, dir.x, dir.z, speed);
    return true;
  }

  private tryAirMoves(cmd: Command, fwd: { x: number; z: number }, speed: number): void {
    const b = this.body;
    if (this.zipCooldown <= 0) {
      const zip = findZip(this.ziplines, b.pos, 0.95);
      if (zip) {
        this.startZip(zip.line, zip.dist);
        return;
      }
    }
    if (cmd.forward <= 0) return;

    if (b.vel.y <= 3.5) {
      const plan = findLedge(this.world, b.pos, fwd.x, fwd.z);
      if (plan) {
        this.startManeuver(plan, fwd.x, fwd.z, speed);
        return;
      }
    }

    if (this.airTime > 0.05 && b.vel.y < 6 && b.vel.y > -11 && b.speed > MOVE.wallRunMinSpeed) {
      const contact = findWall(this.world, b.pos, b.vel.x, b.vel.z, MOVE.wallReach, this.lastWall);
      if (!contact) return;
      const tx = contact.nx !== 0 ? 0 : 1;
      const tz = contact.nx !== 0 ? 1 : 0;
      const along = b.vel.x * tx + b.vel.z * tz;
      if (Math.abs(along) < MOVE.wallRunMinSpeed) return;
      const sign = Math.sign(along);
      if (fwd.x * tx * sign + fwd.z * tz * sign < 0.35) return;
      this.startWallRun(contact.wall, contact.nx, contact.nz, tx * sign, tz * sign, Math.abs(along), fwd);
    }
  }

  private startManeuver(plan: VaultPlan, dx: number, dz: number, speed: number): void {
    const b = this.body;
    const m = this.maneuver;
    m.from = { ...b.pos };
    m.to = plan.to;
    m.top = plan.top;
    m.time = 0;
    m.speed = speed;
    m.dx = dx;
    m.dz = dz;
    const dist = Math.hypot(plan.to.x - b.pos.x, plan.to.z - b.pos.z);
    m.duration =
      plan.kind === 'vault' ? Math.min(0.55, Math.max(0.28, dist / Math.max(speed, 6.5))) : MOVE.mantleTime;
    this.mode = plan.kind;
    this.moveProgress = 0;
    this.interactBuffer = 0;
    this.jumpBuffer = 0;
    this.lastWall = null;
    b.height = MOVE.slideHeight;
    b.grounded = false;
    b.ground = null;
    b.vel = { x: dx * speed, y: 0, z: dz * speed };
    this.events.push({ type: plan.kind });
  }

  private stepManeuver(dt: number): void {
    const b = this.body;
    const m = this.maneuver;
    m.time += dt;
    const t = Math.min(1, m.time / m.duration);
    this.moveProgress = t;

    if (this.mode === 'vault') {
      // Rise over the obstacle early and drop late, so the body clears the top.
      const lift = Math.min(1, Math.sin(Math.PI * t) * 1.7);
      b.pos.x = m.from.x + (m.to.x - m.from.x) * t;
      b.pos.z = m.from.z + (m.to.z - m.from.z) * t;
      b.pos.y = m.from.y + (m.to.y - m.from.y) * t + (m.top + 0.1 - m.from.y) * lift;
    } else {
      const up = smooth(Math.min(1, t / 0.65));
      const over = smooth(Math.max(0, (t - 0.35) / 0.65));
      b.pos.x = m.from.x + (m.to.x - m.from.x) * over;
      b.pos.z = m.from.z + (m.to.z - m.from.z) * over;
      b.pos.y = m.from.y + (m.to.y - m.from.y) * up;
    }

    if (t < 1) return;
    b.pos = { ...m.to };
    const exit = this.mode === 'vault' ? Math.max(m.speed, 6.5) : Math.min(7.5, Math.max(4, m.speed * 0.8));
    b.vel = { x: m.dx * exit, y: 0, z: m.dz * exit };
    this.mode = 'ground';
    const feet = bodyBox(b.pos.x, b.pos.y, b.pos.z, 0.3, 0.5);
    b.grounded = this.world.sweep(feet, 'y', -0.1).hit !== null;
    this.mode = b.grounded ? 'ground' : 'air';
    this.coyote = MOVE.coyoteTime;
    if (b.fits(this.world, MOVE.standHeight)) b.height = MOVE.standHeight;
    else this.mode = 'slide';
  }

  private startZip(line: Zipline, dist: number): void {
    const b = this.body;
    const len = length(line);
    const along = (b.vel.x * (line.b.x - line.a.x) + b.vel.y * (line.b.y - line.a.y) + b.vel.z * (line.b.z - line.a.z)) / len;
    this.zip = line;
    this.zipDist = Math.max(0, Math.min(len - 1, dist));
    this.zipSpeed = Math.max(7, along);
    this.mode = 'zip';
    this.wallSide = 0;
    this.lastWall = null;
    this.interactBuffer = 0;
    this.jumpBuffer = 0;
    b.height = MOVE.standHeight;
    b.grounded = false;
    b.ground = null;
    this.moveProgress = 0;
    this.events.push({ type: 'zip' });
  }

  private stepZip(dt: number): void {
    const b = this.body;
    const line = this.zip!;
    const len = length(line);
    const dir = { x: (line.b.x - line.a.x) / len, y: (line.b.y - line.a.y) / len, z: (line.b.z - line.a.z) / len };
    this.zipSpeed = Math.min(MOVE.zipMaxSpeed, this.zipSpeed + Math.max(2, -dir.y * MOVE.gravity * 1.6) * dt);
    this.zipDist += this.zipSpeed * dt;
    this.moveProgress = this.zipDist / len;

    // Ease from wherever the cable was caught into a clean hang beneath it.
    const target = {
      x: line.a.x + dir.x * this.zipDist,
      y: line.a.y + dir.y * this.zipDist - MOVE.zipHang,
      z: line.a.z + dir.z * this.zipDist,
    };
    const k = Math.min(1, dt * 14);
    b.pos.x += (target.x - b.pos.x) * k;
    b.pos.y += (target.y - b.pos.y) * k;
    b.pos.z += (target.z - b.pos.z) * k;
    b.vel = { x: dir.x * this.zipSpeed, y: dir.y * this.zipSpeed, z: dir.z * this.zipSpeed };

    // Letting go is only allowed late in the ride, so a double-tapped jump is not fatal.
    const jumpOff = this.jumpBuffer > 0 && this.moveProgress > 0.65;
    if (!jumpOff && this.zipDist < len - 0.6) return;

    this.zip = null;
    this.zipCooldown = 1.2;
    this.mode = 'air';
    this.airTime = 0;
    this.canCut = false;
    b.vel = { x: dir.x * this.zipSpeed * 0.75, y: jumpOff ? 5.5 : 0.5, z: dir.z * this.zipSpeed * 0.75 };
    this.jumpBuffer = 0;
    this.events.push({ type: 'unzip' });
  }

  // ---------------------------------------------------------------- wall running

  private startWallRun(
    wall: Collider,
    nx: number,
    nz: number,
    dx: number,
    dz: number,
    along: number,
    fwd: { x: number; z: number },
  ): void {
    const b = this.body;
    this.mode = 'wallrun';
    this.wall = wall;
    this.wallNormal = { x: nx, z: nz };
    this.wallDir = { x: dx, z: dz };
    this.wallTime = 0;
    this.airTime = 0;
    const speed = Math.min(MOVE.maxSpeed, Math.max(along, MOVE.wallRunSpeed));
    b.vel.x = dx * speed;
    b.vel.z = dz * speed;
    b.vel.y = Math.min(3.2, Math.max(1.8, b.vel.y * 0.4 + 2));
    const right = { x: -fwd.z, z: fwd.x };
    this.wallSide = right.x * -nx + right.z * -nz > 0 ? 1 : -1;
    this.jumpBuffer = 0;
    this.stride = 0;
    this.events.push({ type: 'wallrun', value: this.wallSide });
  }

  private stepWallRun(cmd: Command, dt: number): void {
    const b = this.body;
    this.wallTime += dt;
    const n = this.wallNormal;
    const d = this.wallDir;

    if (this.jumpBuffer > 0) {
      const fwd = { x: -Math.sin(cmd.yaw), z: -Math.cos(cmd.yaw) };
      const speed = b.speed;
      let vx = d.x * speed + n.x * MOVE.wallJumpOut;
      let vz = d.z * speed + n.z * MOVE.wallJumpOut;
      // Looking away from the wall sends the jump where you are looking.
      if (fwd.x * n.x + fwd.z * n.z > 0.35) {
        vx = fwd.x * speed + n.x * 2.5;
        vz = fwd.z * speed + n.z * 2.5;
      }
      b.vel = { x: vx, y: MOVE.wallJumpUp, z: vz };
      this.leaveWall();
      this.canCut = false;
      this.jumpBuffer = 0;
      this.events.push({ type: 'walljump' });
      return;
    }

    const contact = findWall(this.world, b.pos, d.x * 2, d.z * 2, MOVE.wallReach, null);
    const holding = cmd.forward > 0;
    if (!holding || !contact || contact.wall !== this.wall || this.wallTime > MOVE.wallRunTime) {
      b.vel.x += n.x * 1.2;
      b.vel.z += n.z * 1.2;
      this.leaveWall();
      return;
    }

    // Gravity creeps back in as the run goes on.
    const k = this.wallTime / MOVE.wallRunTime;
    b.vel.y -= (1.5 + 8 * k) * dt;
    const before = Math.abs(b.vel.x * d.x + b.vel.z * d.z);
    // Ease in towards the face; collision stops us flush against it.
    const gap = (n.x !== 0 ? (b.pos.x - contact.face) * n.x : (b.pos.z - contact.face) * n.z) - MOVE.radius;
    const pull = Math.min(MOVE.wallPull, Math.max(0, gap) / dt);
    b.vel.x = d.x * before - n.x * pull;
    b.vel.z = d.z * before - n.z * pull;
    const result = b.move(this.world, dt);
    const blocked = d.x !== 0 ? result.blockedX : result.blockedZ;
    // Only the speed along the wall carries on.
    b.vel.x = d.x * (blocked ? 0 : before);
    b.vel.z = d.z * (blocked ? 0 : before);
    if (b.grounded || blocked || before < MOVE.wallRunMinSpeed) {
      this.leaveWall();
      if (b.grounded) this.mode = 'ground';
      return;
    }

    this.stride += before * dt;
    if (this.stride > 2) {
      this.stride -= 2;
      this.events.push({ type: 'step', value: before });
    }

    // Ledges at the end of a wall can still be caught.
    const fwd = { x: -Math.sin(cmd.yaw), z: -Math.cos(cmd.yaw) };
    if (b.vel.y < 0) {
      const plan = findLedge(this.world, b.pos, fwd.x, fwd.z);
      if (plan) {
        this.leaveWall();
        this.startManeuver(plan, fwd.x, fwd.z, before);
      }
    }
  }

  /** The same wall cannot be caught again until the player lands or uses another. */
  private leaveWall(): void {
    this.lastWall = this.wall;
    this.wall = null;
    this.wallSide = 0;
    this.mode = 'air';
    this.airTime = 0;
  }
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function length(line: Zipline): number {
  return Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y, line.b.z - line.a.z);
}
