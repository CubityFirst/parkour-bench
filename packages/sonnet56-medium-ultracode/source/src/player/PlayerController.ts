/**
 * The movement state machine. Owns PlayerState, advances it one fixed step at a
 * time from an InputFrame, and reports what happened as events. No DOM, no
 * rendering: the same code runs in the browser and in the headless route test.
 */
import type { GameEvent, InputFrame, LevelData, PlayerState } from '../types';
import type { CollisionWorld } from '../world/CollisionWorld';
import { findLedge, findVault, findWall, findZipline, onSpringboard, type WallContact } from './ParkourSystem';
import { moveBody } from './PlayerPhysics';
import { TUNE } from './tuning';

const HALF = TUNE.halfWidth;

interface Scripted {
  fromX: number; fromY: number; fromZ: number;
  toX: number; toY: number; toZ: number;
  peakY: number;
  duration: number;
  time: number;
  exitVX: number; exitVZ: number;
  low: boolean;
  /** Vaults only: fractions of the travel before and past the obstacle. */
  approach: number;
  clear: number;
}

export class PlayerController {
  readonly state: PlayerState = {
    pos: { x: 0, y: 0, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    mode: 'ground',
    height: TUNE.standHeight,
    wallSide: 0,
    moveT: 0,
    speed: 0,
    strafe: 0,
    sprinting: false,
  };

  private coyote = 0;
  private jumpBuffer = 0;
  private interactBuffer = 0;
  private slideBuffer = 0;
  private slideTime = 0;
  private slideCooldown = 0;
  private stepDistance = 0;
  private jumping = false;
  private wall: WallContact | null = null;
  private wallTime = 0;
  private wallSpeed = 0;
  private wallCoyote = 0;
  private lastWall: WallContact | null = null;
  private readonly usedWalls = new Set<string>();
  private scripted: Scripted | null = null;
  private zip: { index: number; t: number; length: number; speed: number } | null = null;
  private zipLock = 0;
  private ledgeLock = 0;
  /** Left the ground by running off an edge rather than jumping. */
  private walkedOff = false;

  constructor(
    private readonly world: CollisionWorld,
    private readonly level: LevelData,
    private readonly emit: (e: GameEvent) => void,
  ) {}

  reset(x: number, y: number, z: number, yaw: number): void {
    const s = this.state;
    s.pos.x = x;
    s.pos.y = y;
    s.pos.z = z;
    s.vel.x = s.vel.y = s.vel.z = 0;
    s.yaw = yaw;
    s.pitch = 0;
    s.mode = 'ground';
    s.height = TUNE.standHeight;
    s.wallSide = 0;
    s.moveT = 0;
    s.speed = 0;
    s.strafe = 0;
    s.sprinting = false;
    this.coyote = this.jumpBuffer = this.interactBuffer = this.slideBuffer = this.slideTime = this.slideCooldown = 0;
    this.stepDistance = this.wallTime = this.wallCoyote = this.zipLock = this.ledgeLock = 0;
    this.jumping = this.walkedOff = false;
    this.wall = this.lastWall = null;
    this.usedWalls.clear();
    this.scripted = null;
    this.zip = null;
  }

  update(dt: number, input: InputFrame): void {
    const s = this.state;
    s.strafe = input.strafe;
    this.jumpBuffer = input.jumpPressed ? TUNE.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = input.slidePressed ? 0.3 : Math.max(0, this.slideBuffer - dt);
    this.interactBuffer = input.interactPressed ? TUNE.interactBuffer : Math.max(0, this.interactBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.zipLock = Math.max(0, this.zipLock - dt);
    this.ledgeLock = Math.max(0, this.ledgeLock - dt);

    if (this.scripted) this.updateScripted(dt);
    else if (this.zip) this.updateZip(dt);
    else this.updateFree(dt, input);

    s.speed = Math.hypot(s.vel.x, s.vel.z);
  }

  // ---------------------------------------------------------------- free movement

  private updateFree(dt: number, input: InputFrame): void {
    const s = this.state;
    const fx = -Math.sin(s.yaw);
    const fz = -Math.cos(s.yaw);
    const rx = -fz;
    const rz = fx;
    let wx = fx * input.forward + rx * input.strafe;
    let wz = fz * input.forward + rz * input.strafe;
    const wishLen = Math.hypot(wx, wz);
    if (wishLen > 1e-6) {
      wx /= wishLen;
      wz /= wishLen;
    } else wx = wz = 0;
    s.sprinting = input.sprint && input.forward > 0;

    if (this.interactBuffer > 0 && s.mode !== 'air' && s.mode !== 'wall' && this.tryVault(fx, fz)) return;

    if (s.mode === 'ground') this.groundMove(dt, input, wx, wz);
    else if (s.mode === 'slide') this.slideMove(dt, input, wx, wz);
    else if (s.mode === 'wall') this.wallMove(dt, input);
    else this.airMove(dt, input, wx, wz);

    this.tryJump(fx, fz);
    this.integrate(dt, input);

    // A run that sinks just short of the next roof still catches its edge.
    if (s.mode === 'wall' && this.tryLedge(input, fx, fz)) return;

    if (s.mode === 'air') {
      if (this.interactBuffer > 0 && this.tryVault(fx, fz)) return;
      if (this.tryZip()) return;
      if (this.tryLedge(input, fx, fz)) return;
      this.tryWallStart(input);
    }
  }

  private groundMove(dt: number, input: InputFrame, wx: number, wz: number): void {
    const s = this.state;
    const v = s.vel;
    const low = s.height < TUNE.standHeight;
    const target = low ? TUNE.crouchSpeed : s.sprinting ? TUNE.sprintSpeed : TUNE.runSpeed;
    const cur = Math.hypot(v.x, v.z);

    if (wx === 0 && wz === 0) {
      moveToward(v, 0, 0, TUNE.brake * dt);
    } else if (cur > target + 0.05 && (v.x * wx + v.z * wz) / cur > 0.3) {
      // Momentum: keep the extra speed, steer it, and bleed it off slowly.
      const next = Math.max(target, cur - TUNE.overspeedDrag * dt);
      const k = Math.min(1, TUNE.turnRate * dt);
      const dx = v.x / cur + (wx - v.x / cur) * k;
      const dz = v.z / cur + (wz - v.z / cur) * k;
      const len = Math.hypot(dx, dz) || 1;
      v.x = (dx / len) * next;
      v.z = (dz / len) * next;
    } else {
      const accel = cur < TUNE.runSpeed - 0.1 || target < cur ? TUNE.accelLow : TUNE.accelHigh;
      // Turning at speed stays crisp: rotate first, then build speed.
      if (cur > 2 && (v.x * wx + v.z * wz) / cur > 0.3) {
        const k = Math.min(1, TUNE.turnRate * dt);
        const dx = v.x / cur + (wx - v.x / cur) * k;
        const dz = v.z / cur + (wz - v.z / cur) * k;
        const len = Math.hypot(dx, dz) || 1;
        const next = Math.min(target, cur + accel * dt);
        v.x = (dx / len) * next;
        v.z = (dz / len) * next;
      } else {
        moveToward(v, wx * target, wz * target, (cur < TUNE.runSpeed ? TUNE.accelLow : accel) * dt);
      }
    }

    // Start a slide (fresh press, or a press buffered during a jump).
    const moving = Math.hypot(v.x, v.z);
    if (this.slideBuffer > 0 && input.slideHeld && moving >= TUNE.slideMinSpeed) {
      this.startSlide();
    } else if (input.slideHeld) {
      s.height = TUNE.lowHeight;
    } else if (low && this.canStand()) {
      s.height = TUNE.standHeight;
    }
  }

  private startSlide(): void {
    const s = this.state;
    const v = s.vel;
    const cur = Math.hypot(v.x, v.z);
    if (this.slideCooldown === 0 && cur < TUNE.slideBoostCap) {
      const boosted = Math.min(TUNE.slideBoostCap, cur + TUNE.slideBoost);
      v.x *= boosted / cur;
      v.z *= boosted / cur;
    }
    this.slideCooldown = TUNE.slideBoostCooldown;
    this.slideBuffer = 0;
    this.slideTime = 0;
    s.mode = 'slide';
    s.height = TUNE.lowHeight;
    this.emit({ type: 'slideStart' });
  }

  private slideMove(dt: number, input: InputFrame, wx: number, wz: number): void {
    const s = this.state;
    const v = s.vel;
    this.slideTime += dt;
    const cur = Math.hypot(v.x, v.z);
    const standable = this.canStand();
    // Under an obstacle the slide never dies completely, so nobody gets stuck.
    const next = Math.max(standable ? 0 : TUNE.crouchSpeed + 1, cur - TUNE.slideFriction * dt);
    if (cur > 1e-4) {
      let dx = v.x / cur;
      let dz = v.z / cur;
      if (wx || wz) {
        const k = Math.min(1, 1.6 * dt);
        dx += (wx - dx) * k * 0.5;
        dz += (wz - dz) * k * 0.5;
      }
      const len = Math.hypot(dx, dz) || 1;
      v.x = (dx / len) * next;
      v.z = (dz / len) * next;
    } else if (!standable) {
      v.x = -Math.sin(s.yaw) * next;
      v.z = -Math.cos(s.yaw) * next;
    }

    const released = !input.slideHeld && this.slideTime >= TUNE.slideMinTime;
    if (standable && (released || next <= TUNE.slideEndSpeed)) {
      this.endSlide();
      s.mode = 'ground';
      if (!input.slideHeld) s.height = TUNE.standHeight;
    }
  }

  private endSlide(): void {
    if (this.state.mode === 'slide') this.emit({ type: 'slideEnd' });
  }

  private airMove(dt: number, input: InputFrame, wx: number, wz: number): void {
    const s = this.state;
    const v = s.vel;
    if (wx || wz) {
      const before = Math.hypot(v.x, v.z);
      v.x += wx * TUNE.airAccel * dt;
      v.z += wz * TUNE.airAccel * dt;
      const after = Math.hypot(v.x, v.z);
      const cap = Math.max(before, TUNE.runSpeed);
      if (after > cap) {
        v.x *= cap / after;
        v.z *= cap / after;
      }
    }
    let g = v.y > 0 ? TUNE.gravity : TUNE.fallGravity;
    if (this.jumping && v.y > 0 && !input.jumpHeld) g *= TUNE.jumpCut;
    v.y = Math.max(-TUNE.terminalVelocity, v.y - g * dt);
    if (s.height < TUNE.standHeight && !input.slideHeld && this.canStand()) s.height = TUNE.standHeight;
  }

  private wallMove(dt: number, input: InputFrame): void {
    const s = this.state;
    const v = s.vel;
    this.wallTime += dt;
    const contact = findWall(this.world, s.pos.x, s.pos.y, s.pos.z);
    const expired = this.wallTime >= TUNE.wallDuration;
    if (!contact || contact.key !== this.wall!.key || expired || input.forward <= 0 || input.slidePressed) {
      this.leaveWall();
      return;
    }
    // Along-wall direction, keeping the sign of travel.
    let tx = -contact.nz;
    let tz = contact.nx;
    if (v.x * tx + v.z * tz < 0) {
      tx = -tx;
      tz = -tz;
    }
    this.wallSpeed = Math.max(TUNE.wallMinSpeed, this.wallSpeed - 0.4 * dt);
    // A slight pull into the wall keeps contact.
    const pull = Math.min(6, Math.max(1.2, contact.dist * 10));
    v.x = tx * this.wallSpeed - contact.nx * pull;
    v.z = tz * this.wallSpeed - contact.nz * pull;
    // Gravity is weak at first and grows as the run tires.
    const tired = Math.max(0, this.wallTime / TUNE.wallDuration - 0.55) * 3;
    v.y -= TUNE.wallGravity * (1 + tired * 2.5) * dt;
  }

  private tryWallStart(input: InputFrame): void {
    const s = this.state;
    const v = s.vel;
    if (input.forward <= 0 || v.y > 5 || v.y < -11) return;
    const speed = Math.hypot(v.x, v.z);
    if (speed < TUNE.wallMinSpeed * 0.8) return;
    const contact = findWall(this.world, s.pos.x, s.pos.y, s.pos.z);
    if (!contact || this.usedWalls.has(contact.key)) return;
    let tx = -contact.nz;
    let tz = contact.nx;
    let along = v.x * tx + v.z * tz;
    if (along < 0) {
      tx = -tx;
      tz = -tz;
      along = -along;
    }
    if (along < TUNE.wallMinSpeed) return;
    // Not from a standstill hop next to the wall.
    if (this.world.groundBelow(s.pos.x, s.pos.y, s.pos.z, HALF, 0.35) !== null) return;

    this.wall = this.lastWall = contact;
    this.usedWalls.add(contact.key);
    this.wallTime = 0;
    this.wallSpeed = Math.min(11.5, Math.max(along, TUNE.wallRunSpeed));
    v.y = Math.max(1.2, Math.min(2.6, v.y));
    s.mode = 'wall';
    s.height = TUNE.standHeight;
    // Right of travel is (-tz, tx).
    s.wallSide = -contact.nx * -tz + -contact.nz * tx > 0 ? 1 : -1;
    this.jumping = this.walkedOff = false;
    this.emit({ type: 'wallStart', side: s.wallSide as -1 | 1 });
  }

  private leaveWall(): void {
    const s = this.state;
    s.mode = 'air';
    s.wallSide = 0;
    this.wall = null;
    this.wallCoyote = TUNE.coyoteTime;
    this.emit({ type: 'wallEnd' });
  }

  private tryJump(fx: number, fz: number): void {
    const s = this.state;
    const v = s.vel;
    if (this.jumpBuffer <= 0) return;

    if (s.mode === 'wall' || (s.mode === 'air' && this.wallCoyote > 0 && this.lastWall)) {
      const wall = this.lastWall!;
      if (s.mode === 'wall') this.leaveWall();
      // Push off, plus a little of wherever the player is looking.
      const away = fx * wall.nx + fz * wall.nz;
      v.x += wall.nx * TUNE.wallJumpOut;
      v.z += wall.nz * TUNE.wallJumpOut;
      if (away > 0.2) {
        v.x += fx * 2 * away;
        v.z += fz * 2 * away;
      }
      v.y = TUNE.wallJumpUp;
      this.wallCoyote = 0;
      this.jumpBuffer = 0;
      this.jumping = true;
      this.walkedOff = false;
      this.emit({ type: 'wallJump' });
      return;
    }

    const grounded = s.mode === 'ground' || s.mode === 'slide';
    if (!grounded && this.coyote <= 0) return;
    if (s.height < TUNE.standHeight) {
      if (!this.canStand()) return;
      s.height = TUNE.standHeight;
    }
    this.endSlide();
    const spring = onSpringboard(this.level.springboards, s.pos.x, s.pos.y, s.pos.z);
    v.y = spring ? TUNE.springVelocity : TUNE.jumpVelocity;
    if (spring) {
      const sp = Math.hypot(v.x, v.z);
      if (sp > 1) {
        const k = (sp + TUNE.springBoost) / sp;
        v.x *= k;
        v.z *= k;
      }
    }
    s.mode = 'air';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = !spring;
    this.walkedOff = false;
    this.emit({ type: spring ? 'spring' : 'jump' });
  }

  private integrate(dt: number, input: InputFrame): void {
    const s = this.state;
    const wasGrounded = (s.mode === 'ground' || s.mode === 'slide') && s.vel.y <= 0;
    if (wasGrounded) s.vel.y = 0;
    const res = moveBody(this.world, s, dt, wasGrounded);

    if (res.grounded) {
      if (s.mode === 'air' || s.mode === 'wall') {
        if (s.mode === 'wall') this.leaveWall();
        s.mode = 'ground';
        this.jumping = false;
        if (res.impact > 3) this.emit({ type: 'land', impact: res.impact });
        // Very hard landings cost speed unless rolled into a slide.
        if (res.impact > 17 && !input.slideHeld) {
          s.vel.x *= 0.45;
          s.vel.z *= 0.45;
        }
        if (input.slideHeld && Math.hypot(s.vel.x, s.vel.z) >= TUNE.slideMinSpeed) this.startSlide();
      }
      this.coyote = TUNE.coyoteTime;
      this.walkedOff = false;
      this.usedWalls.clear();
      this.lastWall = null;
      this.stepDistance += Math.hypot(s.vel.x, s.vel.z) * dt;
    } else {
      if (s.mode === 'ground' || s.mode === 'slide') {
        this.endSlide();
        s.mode = 'air';
        this.walkedOff = true;
      }
      if (s.mode === 'wall') this.stepDistance += this.wallSpeed * dt;
    }

    const speed = Math.hypot(s.vel.x, s.vel.z);
    const stride = speed > 7.5 ? 2.5 : 1.9;
    if ((s.mode === 'ground' || s.mode === 'wall') && this.stepDistance >= stride) {
      this.stepDistance = 0;
      this.emit({ type: 'step', speed });
    }
  }

  private canStand(): boolean {
    const p = this.state.pos;
    return this.world.isFree(p.x, p.y + 0.001, p.z, HALF, TUNE.standHeight);
  }

  // ---------------------------------------------------------------- vault / mantle

  private tryVault(fx: number, fz: number): boolean {
    const s = this.state;
    const speed = Math.hypot(s.vel.x, s.vel.z);
    // In the air the vault starts from the floor below, if it is close.
    let baseY = s.pos.y;
    if (s.mode === 'air') {
      const floor = this.world.groundBelow(s.pos.x, s.pos.y, s.pos.z, HALF, 0.9);
      if (floor === null) return false;
      baseY = floor;
    }
    const plan = findVault(this.world, s.pos.x, baseY, s.pos.z, fx, fz, TUNE.vaultReach + speed * 0.12);
    if (!plan) return false;
    this.endSlide();
    const exit = Math.max(speed, TUNE.runSpeed + 1);
    this.scripted = {
      fromX: s.pos.x, fromY: s.pos.y, fromZ: s.pos.z,
      toX: plan.endX, toY: plan.endY, toZ: plan.endZ,
      peakY: Math.max(plan.top + 0.08, s.pos.y),
      duration: Math.min(0.5, Math.max(0.24, plan.distance / exit)),
      time: 0,
      exitVX: fx * exit,
      exitVZ: fz * exit,
      low: false,
      approach: plan.approach / plan.distance,
      clear: plan.clear / plan.distance,
    };
    s.mode = 'vault';
    s.height = TUNE.lowHeight;
    s.moveT = 0;
    s.wallSide = 0;
    this.jumpBuffer = this.interactBuffer = 0;
    this.emit({ type: 'vault' });
    return true;
  }

  private tryLedge(input: InputFrame, fx: number, fz: number): boolean {
    const s = this.state;
    if (this.ledgeLock > 0 || input.forward <= 0 || s.vel.y > 2.5) return false;
    // Gaps must be jumped: running off an edge only grabs while Space is held.
    if (this.walkedOff && !input.jumpHeld) return false;
    const ledge = findLedge(this.world, s.pos.x, s.pos.y, s.pos.z, fx, fz);
    if (!ledge) return false;
    const speed = Math.hypot(s.vel.x, s.vel.z);
    // Shallow grabs keep more momentum than a full pull-up.
    const rise = ledge.y - s.pos.y;
    const exit = Math.max(3.5, speed * (rise < 0.9 ? 0.85 : 0.6));
    this.scripted = {
      fromX: s.pos.x, fromY: s.pos.y, fromZ: s.pos.z,
      toX: ledge.x, toY: ledge.y, toZ: ledge.z,
      peakY: ledge.y + 0.02,
      duration: TUNE.mantleTime * (0.55 + 0.45 * Math.min(1, rise / 1.6)),
      time: 0,
      exitVX: fx * exit,
      exitVZ: fz * exit,
      low: ledge.low,
      approach: 0,
      clear: 1,
    };
    s.mode = 'mantle';
    s.height = TUNE.lowHeight;
    s.moveT = 0;
    s.wallSide = 0;
    this.wall = null;
    this.emit({ type: 'mantle' });
    return true;
  }

  private updateScripted(dt: number): void {
    const s = this.state;
    const m = this.scripted!;
    m.time += dt;
    const t = Math.min(1, m.time / m.duration);
    s.moveT = t;
    const mantle = s.mode === 'mantle';
    // Mantle: up first, then across. Vault: rise short of the obstacle, skim the
    // top, and drop only once past it, so the body never passes through.
    const h = mantle ? smooth(clamp01((t - 0.6) / 0.4))
      : t < 0.3 ? m.approach * (t / 0.3) : m.approach + (1 - m.approach) * ((t - 0.3) / 0.7);
    let y: number;
    if (mantle) y = m.fromY + (m.peakY - m.fromY) * smooth(clamp01(t / 0.6));
    else if (t < 0.3) y = m.fromY + (m.peakY - m.fromY) * smooth(t / 0.3);
    else if (h <= m.clear) y = m.peakY;
    else y = m.peakY + (m.toY - m.peakY) * smooth(clamp01((h - m.clear) / (1 - m.clear)));
    const x = m.fromX + (m.toX - m.fromX) * h;
    const z = m.fromZ + (m.toZ - m.fromZ) * h;
    s.vel.x = (x - s.pos.x) / dt;
    s.vel.y = 0;
    s.vel.z = (z - s.pos.z) / dt;
    s.pos.x = x;
    s.pos.y = y;
    s.pos.z = z;
    if (t >= 1) {
      this.scripted = null;
      s.pos.y = m.toY;
      s.vel.x = m.exitVX;
      s.vel.z = m.exitVZ;
      s.moveT = 0;
      s.height = !m.low && this.canStand() ? TUNE.standHeight : TUNE.lowHeight;
      const floor = this.world.groundBelow(s.pos.x, s.pos.y, s.pos.z, HALF, 0.05);
      s.mode = floor !== null ? 'ground' : 'air';
      this.coyote = TUNE.coyoteTime;
      this.ledgeLock = 0.15;
      this.walkedOff = false;
      this.usedWalls.clear();
    }
  }

  // ---------------------------------------------------------------- zipline

  private tryZip(): boolean {
    if (this.zipLock > 0) return false;
    const s = this.state;
    const hit = findZipline(this.level.ziplines, s.pos.x, s.pos.y, s.pos.z);
    if (!hit) return false;
    const speed = Math.max(TUNE.zipMinSpeed, Math.hypot(s.vel.x, s.vel.z));
    this.zip = { index: hit.index, t: hit.t, length: hit.length, speed };
    s.mode = 'zip';
    s.height = TUNE.standHeight;
    s.wallSide = 0;
    this.emit({ type: 'zipStart' });
    return true;
  }

  private updateZip(dt: number): void {
    const s = this.state;
    const z = this.zip!;
    const { from, to } = this.level.ziplines[z.index];
    z.speed = Math.min(TUNE.zipMaxSpeed, z.speed + TUNE.zipAccel * dt);
    z.t += (z.speed * dt) / z.length;
    const t = Math.min(1, z.t);
    const tx = from[0] + (to[0] - from[0]) * t;
    const ty = from[1] + (to[1] - from[1]) * t - TUNE.zipHang;
    const tz = from[2] + (to[2] - from[2]) * t;
    // Ease the body onto the cable instead of snapping.
    const k = Math.min(1, 14 * dt);
    const nx = s.pos.x + (tx - s.pos.x) * k;
    const ny = s.pos.y + (ty - s.pos.y) * k;
    const nz = s.pos.z + (tz - s.pos.z) * k;
    const blocked = !this.world.isFree(nx, ny, nz, HALF, s.height);
    const dirX = (to[0] - from[0]) / z.length;
    const dirY = (to[1] - from[1]) / z.length;
    const dirZ = (to[2] - from[2]) / z.length;
    s.vel.x = dirX * z.speed;
    s.vel.y = dirY * z.speed;
    s.vel.z = dirZ * z.speed;
    if (!blocked) {
      s.pos.x = nx;
      s.pos.y = ny;
      s.pos.z = nz;
    }
    const jump = this.jumpBuffer > 0;
    if (z.t >= 1 || blocked || jump || this.slideBuffer > 0) {
      this.zip = null;
      this.zipLock = 0.6;
      s.mode = 'air';
      s.vel.y = jump ? 5.5 : 0;
      this.jumpBuffer = 0;
      this.slideBuffer = 0;
      this.jumping = this.walkedOff = false;
      this.usedWalls.clear();
      this.emit({ type: 'zipEnd' });
    }
  }
}

function moveToward(v: { x: number; z: number }, x: number, z: number, maxDelta: number): void {
  const dx = x - v.x;
  const dz = z - v.z;
  const d = Math.hypot(dx, dz);
  if (d <= maxDelta) {
    v.x = x;
    v.z = z;
  } else {
    v.x += (dx / d) * maxDelta;
    v.z += (dz / d) * maxDelta;
  }
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (t: number): number => t * t * (3 - 2 * t);
