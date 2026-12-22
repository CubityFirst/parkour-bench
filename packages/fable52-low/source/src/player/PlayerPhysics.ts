/**
 * Player movement simulation. Runs at a fixed timestep and has no dependency on
 * rendering, input devices or the DOM. Position (x, y, z) is the centre of the feet.
 */
import type { Box, CollisionWorld } from '../world/CollisionWorld.ts';
import { overlaps } from '../world/CollisionWorld.ts';
import { findWall, tryMantle, tryVault } from './ParkourSystem.ts';
import { TUNING as T } from './Tuning.ts';

export interface StepInput {
  /** -1..1, forward is positive. */
  forward: number;
  /** -1..1, right is positive. */
  strafe: number;
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** True only on the step where the key went down. */
  jumpPressed: boolean;
  crouchHeld: boolean;
  vaultPressed: boolean;
}

/** A short scripted move (vault / mantle) along a quadratic curve a -> b -> c. */
export interface Maneuver {
  kind: 'vault' | 'mantle';
  t: number;
  dur: number;
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
  cx: number; cy: number; cz: number;
  exitVx: number;
  exitVz: number;
}

export interface WallRun {
  nx: number;
  nz: number;
  /** Travel direction along the wall. */
  tx: number;
  tz: number;
  id: number;
  t: number;
  speed: number;
  /** +1 when the wall is on the player's right, -1 on the left. */
  side: number;
}

export type PhysEventType = 'jump' | 'land' | 'slide' | 'wallrun' | 'walljump' | 'vault' | 'mantle';
export interface PhysEvent {
  type: PhysEventType;
  value: number;
}

export class PlayerPhysics {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  height: number = T.standHeight;
  grounded = false;
  crouched = false;
  sliding = false;
  wallRun: WallRun | null = null;
  maneuver: Maneuver | null = null;
  /** Events since the consumer last cleared the list (audio / camera feedback). */
  events: PhysEvent[] = [];

  private world: CollisionWorld;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumping = false;
  private airTime = 0;
  private slideTime = 0;
  private slideCooldown = 0;
  private wallCooldown = 0;
  /** Last wall that was run on; it cannot be grabbed again until the player lands. */
  private lastWallId = -1;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  respawn(x: number, y: number, z: number): void {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.height = T.standHeight;
    this.grounded = false;
    this.crouched = false;
    this.sliding = false;
    this.wallRun = null;
    this.maneuver = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.airTime = 0;
    this.slideCooldown = 0;
    this.wallCooldown = 0;
    this.lastWallId = -1;
    this.events.length = 0;
  }

  step(inp: StepInput, dt: number): void {
    if (this.maneuver) {
      this.stepManeuver(dt);
      return;
    }

    const fx = -Math.sin(inp.yaw);
    const fz = -Math.cos(inp.yaw);
    const rx = -fz;
    const rz = fx;
    let wx = fx * inp.forward + rx * inp.strafe;
    let wz = fz * inp.forward + rz * inp.strafe;
    const wl = Math.hypot(wx, wz);
    if (wl > 1e-5) { wx /= wl; wz /= wl; }
    const hasWish = wl > 1e-5;

    // --- timers ---
    this.jumpBuffer = inp.jumpPressed ? T.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    if (this.grounded) {
      this.coyote = T.coyoteTime;
      this.airTime = 0;
      this.lastWallId = -1;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      this.airTime += dt;
    }
    this.slideCooldown -= dt;
    this.wallCooldown -= dt;

    // --- vault (explicit key) ---
    if (inp.vaultPressed && !this.wallRun) {
      const m = tryVault(this, this.world, fx, fz);
      if (m) {
        this.beginManeuver(m);
        return;
      }
    }

    this.updateCrouch(inp);

    // --- horizontal velocity ---
    if (this.wallRun) {
      this.stepWallRun(inp, dt);
    } else if (this.sliding) {
      this.stepSlide(wx, wz, dt);
    } else if (this.grounded) {
      this.stepGround(inp, wx, wz, hasWish, dt);
    } else {
      this.stepAir(wx, wz, hasWish, dt);
    }

    // --- jump ---
    if (this.jumpBuffer > 0) {
      if (this.wallRun) {
        const w = this.wallRun;
        this.vx = w.tx * w.speed + w.nx * T.wallJumpPush;
        this.vz = w.tz * w.speed + w.nz * T.wallJumpPush;
        this.vy = T.wallJumpUp;
        this.endWallRun();
        this.jumping = true;
        this.jumpBuffer = 0;
        this.events.push({ type: 'walljump', value: 1 });
      } else if ((this.grounded || this.coyote > 0) && (!this.crouched || this.canStand())) {
        // Jumping out of a slide keeps the slide's momentum.
        this.sliding = false;
        this.crouched = false;
        this.height = T.standHeight;
        this.vy = T.jumpVelocity;
        this.grounded = false;
        this.coyote = 0;
        this.jumping = true;
        this.jumpBuffer = 0;
        this.events.push({ type: 'jump', value: 1 });
      }
    }

    // --- gravity ---
    if (!this.wallRun) {
      let g = T.gravity;
      if (this.jumping && this.vy > 0 && !inp.jumpHeld) g *= T.lowJumpGravity;
      this.vy -= g * dt;
      if (this.vy < -55) this.vy = -55;
    }
    if (this.vy <= 0) this.jumping = false;

    // --- integrate + collide ---
    const speedBefore = this.horizontalSpeed;
    const wasGrounded = this.grounded;
    const hit = this.moveAndCollide(dt);

    // --- post-move parkour checks ---
    if (!this.grounded && !wasGrounded && !this.wallRun) {
      // Ledge recovery: flew into a face whose top is within reach while pushing toward it.
      if (hit && inp.forward > 0 && -(hit.nx * fx + hit.nz * fz) > 0.4) {
        const m = tryMantle(this, this.world, hit.nx, hit.nz, hit.box.maxY, speedBefore);
        if (m) {
          this.beginManeuver(m);
          return;
        }
      }
      this.tryStartWallRun(inp);
    }
  }

  // ------------------------------------------------------------------ movement modes

  private stepGround(inp: StepInput, wx: number, wz: number, hasWish: boolean, dt: number): void {
    const cap = this.crouched ? T.crouchSpeed : inp.sprint && inp.forward > 0 ? T.sprintSpeed : T.walkSpeed;
    const speed = this.horizontalSpeed;
    if (hasWish) {
      if (speed > cap + 0.3) {
        // Carrying extra momentum (slide, wall jump, vault): steer, and bleed speed off gently.
        const target = Math.max(cap, speed - T.overspeedDecel * dt);
        let nx = this.vx + wx * T.groundAccel * 0.5 * dt;
        let nz = this.vz + wz * T.groundAccel * 0.5 * dt;
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl; nz /= nl;
        this.vx = nx * target;
        this.vz = nz * target;
      } else {
        const dx = wx * cap - this.vx;
        const dz = wz * cap - this.vz;
        const dl = Math.hypot(dx, dz);
        if (dl > 1e-6) {
          const k = Math.min(1, (T.groundAccel * dt) / dl);
          this.vx += dx * k;
          this.vz += dz * k;
        }
      }
    } else if (speed > 0) {
      const k = Math.max(0, speed - T.groundDecel * dt) / speed;
      this.vx *= k;
      this.vz *= k;
    }
  }

  private stepAir(wx: number, wz: number, hasWish: boolean, dt: number): void {
    if (!hasWish) return;
    // Limited air control: steering never raises speed past what the jump started with.
    const before = this.horizontalSpeed;
    const limit = Math.max(before, T.airSteerSpeed);
    let nx = this.vx + wx * T.airAccel * dt;
    let nz = this.vz + wz * T.airAccel * dt;
    const nl = Math.hypot(nx, nz);
    if (nl > limit) { nx *= limit / nl; nz *= limit / nl; }
    this.vx = nx;
    this.vz = nz;
  }

  private stepSlide(wx: number, wz: number, dt: number): void {
    this.slideTime += dt;
    const speed = this.horizontalSpeed;
    if (speed < 1e-4) { this.sliding = false; return; }
    const next = Math.max(0, speed - (this.grounded ? T.slideFriction : 0) * dt);
    // A little steering so slides can be lined up with the next obstacle.
    let nx = this.vx + wx * 3 * dt;
    let nz = this.vz + wz * 3 * dt;
    const nl = Math.hypot(nx, nz) || 1;
    nx /= nl; nz /= nl;
    this.vx = nx * next;
    this.vz = nz * next;
  }

  private updateCrouch(inp: StepInput): void {
    if (this.sliding) {
      const speed = this.horizontalSpeed;
      if (!this.grounded && this.airTime > 0.25) this.sliding = false;
      else if (speed < T.slideEndSpeed) this.sliding = false;
      else if (!inp.crouchHeld && this.slideTime > 0.3 && this.canStand()) this.sliding = false;
    }
    if (!this.sliding && !this.wallRun) {
      if (inp.crouchHeld && this.grounded) {
        if (!this.crouched && this.horizontalSpeed > T.slideMinStartSpeed && this.slideCooldown <= 0) {
          this.startSlide();
        }
        this.crouched = true;
      } else if (this.crouched && this.canStand()) {
        // Stays crouched under low ceilings so a finished slide can never get the player stuck.
        this.crouched = false;
      }
    }
    this.height = this.crouched ? T.crouchHeight : T.standHeight;
  }

  private startSlide(): void {
    this.sliding = true;
    this.crouched = true;
    this.slideTime = 0;
    this.slideCooldown = T.slideCooldown;
    const speed = this.horizontalSpeed;
    if (speed < T.slideMaxSpeed) {
      const k = Math.min(speed + T.slideBoost, T.slideMaxSpeed) / speed;
      this.vx *= k;
      this.vz *= k;
    }
    this.events.push({ type: 'slide', value: speed });
  }

  private canStand(): boolean {
    const r = T.radius;
    return this.world.isFree(
      this.x - r, this.y + T.crouchHeight - 0.05, this.z - r,
      this.x + r, this.y + T.standHeight, this.z + r,
    );
  }

  // ------------------------------------------------------------------ wall running

  private tryStartWallRun(inp: StepInput): void {
    if (this.airTime < 0.08 || this.wallCooldown > 0 || inp.forward <= 0 || this.crouched) return;
    const speed = this.horizontalSpeed;
    if (speed < T.wallRunMinSpeed) return;
    const dx = this.vx / speed;
    const dz = this.vz / speed;
    const wall = findWall(this, this.world, dx, dz, this.lastWallId);
    if (!wall) return;
    // Direction along the wall that matches the current motion.
    let tx = -wall.nz;
    let tz = wall.nx;
    let along = this.vx * tx + this.vz * tz;
    if (along < 0) { tx = -tx; tz = -tz; along = -along; }
    if (along < T.wallRunMinSpeed - 0.5) return;
    const side = -(wall.nx * -tz + wall.nz * tx) > 0 ? 1 : -1;
    this.wallRun = {
      nx: wall.nx, nz: wall.nz, tx, tz, id: wall.id, t: 0,
      speed: Math.max(along, T.wallRunSpeed), side,
    };
    this.vy = Math.min(Math.max(this.vy, 1.0), 3.8);
    this.jumping = false;
    this.events.push({ type: 'wallrun', value: side });
  }

  private stepWallRun(inp: StepInput, dt: number): void {
    const w = this.wallRun!;
    w.t += dt;
    const still = findWall(this, this.world, w.tx, w.tz, -1, w.id);
    if (!still || w.t > T.wallRunMaxTime || inp.forward <= 0 || this.grounded) {
      this.endWallRun();
      return;
    }
    if (w.t > 0.9) w.speed = Math.max(6, w.speed - 2.5 * dt);
    // Keep pressing lightly into the wall so contact is never lost.
    this.vx = w.tx * w.speed - w.nx * 1.5;
    this.vz = w.tz * w.speed - w.nz * 1.5;
    this.vy -= (w.t > 1.0 ? T.wallRunLateGravity : T.wallRunGravity) * dt;
    if (this.vy < -4.5) this.vy = -4.5;
  }

  private endWallRun(): void {
    if (!this.wallRun) return;
    this.lastWallId = this.wallRun.id;
    this.wallCooldown = 0.2;
    this.wallRun = null;
  }

  // ------------------------------------------------------------------ scripted moves

  private beginManeuver(m: Maneuver): void {
    this.maneuver = m;
    this.wallRun = null;
    this.sliding = false;
    this.grounded = false;
    this.jumping = false;
    this.jumpBuffer = 0;
    this.vx = this.vy = this.vz = 0;
    this.events.push({ type: m.kind, value: 1 });
  }

  private stepManeuver(dt: number): void {
    const m = this.maneuver!;
    m.t += dt;
    let u = Math.min(1, m.t / m.dur);
    if (m.kind === 'mantle') u = u * u * (3 - 2 * u);
    const a = (1 - u) * (1 - u);
    const b = 2 * u * (1 - u);
    const c = u * u;
    this.x = a * m.ax + b * m.bx + c * m.cx;
    this.y = a * m.ay + b * m.by + c * m.cy;
    this.z = a * m.az + b * m.bz + c * m.cz;
    if (m.t >= m.dur) {
      this.maneuver = null;
      this.vx = m.exitVx;
      this.vz = m.exitVz;
      this.vy = 0;
      this.crouched = !this.canStand();
      this.height = this.crouched ? T.crouchHeight : T.standHeight;
      this.airTime = 0;
      this.coyote = 0;
    }
  }

  // ------------------------------------------------------------------ collision

  /**
   * Moves one axis at a time and pushes the player out of anything it entered.
   * At 120 Hz the fastest move is ~0.45 m per step, far thinner than any collider,
   * so no swept tests are needed. Returns the last wall face that was hit, if any.
   */
  private moveAndCollide(dt: number): { nx: number; nz: number; box: Box } | null {
    const r = T.radius;
    const world = this.world;
    let hit: { nx: number; nz: number; box: Box } | null = null;

    // X axis
    if (this.vx !== 0) {
      this.x += this.vx * dt;
      const list = world.query(this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r);
      for (const b of list) {
        if (!overlaps(b, this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r)) continue;
        if (this.tryStepUp(b)) continue;
        const n = this.vx > 0 ? -1 : 1;
        this.x = n < 0 ? b.minX - r : b.maxX + r;
        hit = { nx: n, nz: 0, box: b };
      }
      if (hit && hit.nx !== 0) this.vx = 0;
    }

    // Z axis
    if (this.vz !== 0) {
      let hitZ = false;
      this.z += this.vz * dt;
      const list = world.query(this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r);
      for (const b of list) {
        if (!overlaps(b, this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r)) continue;
        if (this.tryStepUp(b)) continue;
        const n = this.vz > 0 ? -1 : 1;
        this.z = n < 0 ? b.minZ - r : b.maxZ + r;
        hit = { nx: 0, nz: n, box: b };
        hitZ = true;
      }
      if (hitZ) this.vz = 0;
    }

    // Y axis
    const wasGrounded = this.grounded;
    const fallSpeed = -this.vy;
    this.y += this.vy * dt;
    this.grounded = false;
    const list = world.query(this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r);
    for (const b of list) {
      if (!overlaps(b, this.x - r, this.y, this.z - r, this.x + r, this.y + this.height, this.z + r)) continue;
      if (this.vy <= 0) {
        this.y = b.maxY;
        this.grounded = true;
      } else {
        this.y = b.minY - this.height;
        this.vy = 0;
      }
    }
    if (this.grounded) {
      this.vy = 0;
      if (!wasGrounded && this.airTime > 0.05) {
        this.events.push({ type: 'land', value: fallSpeed });
      }
      if (this.wallRun) this.endWallRun();
    }
    return hit;
  }

  /** Walk up small lips instead of stopping dead on them. */
  private tryStepUp(b: Box): boolean {
    if (!this.grounded) return false;
    const rise = b.maxY - this.y;
    if (rise <= 0 || rise > T.stepHeight) return false;
    const r = T.radius;
    if (!this.world.isFree(this.x - r, b.maxY, this.z - r, this.x + r, b.maxY + this.height, this.z + r)) return false;
    this.y = b.maxY;
    return true;
  }
}
