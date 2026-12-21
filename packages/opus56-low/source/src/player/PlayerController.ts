import type { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import { type PlayerInput, PlayerState, TUNING } from './PlayerState';

/** Turns input into motion: running, jumping, sliding, and handing over to ParkourSystem. */
export class PlayerController {
  readonly state = new PlayerState();
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;

  private coyote = 0;
  private jumpBuffer = 0;
  private vaultBuffer = 0;
  private airTime = 0;
  private slideTime = 0;
  private slideBoostCooldown = 0;
  /** Set once a slide starts; the key must be released (or the player airborne) to slide again. */
  private slideLatched = false;
  private jumpCuttable = false;
  private stride = 0;
  /** Horizontal speed of the last moments, so a wall hit doesn't erase a mantle's momentum. */
  private recentSpeed = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world, this.state);
    this.parkour = new ParkourSystem(this.state, this.physics);
  }

  respawn(pos: Vector3): void {
    const s = this.state;
    s.pos.copy(pos);
    s.prevPos.copy(pos);
    s.vel.set(0, 0, 0);
    s.height = TUNING.standHeight;
    s.mode = 'ground';
    s.grounded = true;
    s.actionProgress = 0;
    s.stepSnap = 0;
    s.events.length = 0;
    this.physics.rampLift = 0;
    this.parkour.reset();
    this.coyote = this.jumpBuffer = this.vaultBuffer = this.airTime = 0;
    this.slideTime = this.slideBoostCooldown = this.stride = this.recentSpeed = 0;
    this.slideLatched = this.jumpCuttable = false;
  }

  step(input: PlayerInput, dt: number): void {
    const s = this.state;
    s.prevPos.copy(s.pos);
    this.physics.refresh();
    this.parkour.tick(dt);
    this.jumpBuffer = input.jumpPressed ? TUNING.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.vaultBuffer = input.vaultPressed ? 0.32 : Math.max(0, this.vaultBuffer - dt);
    this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    this.recentSpeed = Math.max(s.speed, this.recentSpeed - 14 * dt);
    if (!input.slideHeld) this.slideLatched = false;

    const jumpNow = this.jumpBuffer > 0;
    if (this.parkour.update(input, jumpNow, dt)) {
      // Whatever consumed the jump left the wall or the cable.
      if (jumpNow && s.mode === 'air') this.jumpBuffer = 0;
      this.airTime = 0;
      this.jumpCuttable = false;
      if (s.mode === 'wall') this.countSteps(dt, 1.7);
      return;
    }

    if (this.parkour.tryCable(this.vaultBuffer > 0) || (this.vaultBuffer > 0 && this.parkour.tryVault(input.yaw))) {
      this.vaultBuffer = 0;
      return;
    }
    if (s.grounded) this.stepGround(input, dt);
    else this.stepAir(input, dt);
  }

  private stepGround(input: PlayerInput, dt: number): void {
    const s = this.state;
    this.airTime = 0;
    this.coyote = TUNING.coyoteTime;
    const headroom = this.physics.canStand();

    if (this.jumpBuffer > 0 && headroom) {
      this.jump();
      this.finishMove(input, dt);
      return;
    }

    const wantsSlide = input.slideHeld || input.slidePressed;
    if (s.mode !== 'slide' && wantsSlide && !this.slideLatched && s.speed > 4.6) this.startSlide();

    if (s.mode === 'slide') {
      this.slide(input, headroom, dt);
    } else {
      s.mode = 'ground';
      s.height = !headroom || (wantsSlide && s.speed <= 4.6) ? TUNING.lowHeight : TUNING.standHeight;
      const low = s.height < TUNING.standHeight;
      this.run(input, low ? TUNING.crouchSpeed : input.sprint && input.forward > 0 ? TUNING.sprintSpeed : TUNING.walkSpeed, dt);
      this.countSteps(dt, low ? 1.3 : 1.35 + s.speed * 0.1);
    }
    s.vel.y = 0;
    this.finishMove(input, dt);
  }

  private jump(): void {
    const s = this.state;
    s.vel.y = TUNING.jumpSpeed + this.physics.rampLift * 0.45;
    s.grounded = false;
    s.mode = 'air';
    s.height = TUNING.standHeight;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.jumpCuttable = true;
    this.slideLatched = false;
    this.physics.rampLift = 0;
    s.events.push({ type: 'jump' });
  }

  private startSlide(): void {
    const s = this.state;
    s.mode = 'slide';
    s.height = TUNING.lowHeight;
    this.slideLatched = true;
    this.slideTime = 0;
    if (this.slideBoostCooldown <= 0) {
      const speed = s.speed;
      const boosted = Math.max(speed, Math.min(speed + TUNING.slideBoost, TUNING.slideMaxBoost));
      s.vel.x *= boosted / speed;
      s.vel.z *= boosted / speed;
    }
    this.slideBoostCooldown = 1.1;
    s.events.push({ type: 'slide' });
  }

  private slide(input: PlayerInput, headroom: boolean, dt: number): void {
    const s = this.state;
    this.slideTime += dt;
    const speed = s.speed;
    if (speed > 0.01) {
      // Under a low ceiling the slide coasts, so it can never stop where standing is impossible.
      const floor = headroom ? 0 : Math.min(speed, 4.8);
      const next = Math.max(floor, speed - TUNING.slideFriction * dt);
      s.vel.x *= next / speed;
      s.vel.z *= next / speed;
      const wish = this.wish(input);
      if (wish) this.turn(wish.x, wish.z, 1.3 * dt);
    }
    const released = !input.slideHeld && this.slideTime > 0.22;
    if (s.speed < TUNING.slideMinSpeed || (released && headroom)) {
      s.mode = 'ground';
      s.height = headroom && !input.slideHeld ? TUNING.standHeight : TUNING.lowHeight;
    }
  }

  private run(input: PlayerInput, maxSpeed: number, dt: number): void {
    const s = this.state;
    const wish = this.wish(input);
    const speed = s.speed;
    if (!wish) {
      const next = Math.max(0, speed - (18 + speed * 3) * dt);
      const k = speed > 0 ? next / speed : 0;
      s.vel.x *= k;
      s.vel.z *= k;
      return;
    }
    const dot = speed > 0.1 ? (s.vel.x * wish.x + s.vel.z * wish.z) / speed : 1;
    if (speed > 1 && dot > -0.2) {
      // Carve: rotate the velocity toward the wish and lose only a little speed doing it.
      this.turn(wish.x, wish.z, 11 * dt);
      const lossy = 1 - (1 - dot) * 1.6 * dt;
      s.vel.x *= lossy;
      s.vel.z *= lossy;
      const now = s.speed;
      let next: number;
      if (now > maxSpeed) {
        // Momentum above the running cap (slides, cables) bleeds off slowly when sprinting.
        next = Math.max(maxSpeed, now - (input.sprint ? 3 : 16) * dt);
      } else {
        // Snappy start, then a longer pull to top speed.
        const accel = now < TUNING.walkSpeed ? 42 : 13;
        next = Math.min(maxSpeed, now + accel * dt);
      }
      s.vel.x *= next / now;
      s.vel.z *= next / now;
    } else {
      // Standing start or reversal.
      const ax = wish.x * maxSpeed - s.vel.x;
      const az = wish.z * maxSpeed - s.vel.z;
      const len = Math.hypot(ax, az);
      const k = len > 0 ? Math.min(1, (50 * dt) / len) : 0;
      s.vel.x += ax * k;
      s.vel.z += az * k;
    }
  }

  private stepAir(input: PlayerInput, dt: number): void {
    const s = this.state;
    s.mode = 'air';
    this.airTime += dt;
    this.coyote = Math.max(0, this.coyote - dt);
    if (s.height < TUNING.standHeight && this.physics.canStand()) s.height = TUNING.standHeight;

    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && this.physics.canStand()) this.jump();
      else if (this.parkour.tryLateWallJump()) {
        this.jumpBuffer = 0;
        this.jumpCuttable = false;
      }
    }

    // Releasing the button early trims the rise.
    if (this.jumpCuttable && !input.jumpHeld && s.vel.y > 3.2) {
      s.vel.y = Math.max(3.2, s.vel.y - 70 * dt);
    }
    const g = s.vel.y > 0 ? TUNING.gravityUp : TUNING.gravityDown;
    s.vel.y = Math.max(-TUNING.maxFall, s.vel.y - g * dt);

    const wish = this.wish(input);
    if (wish) {
      // Air control steers, but never adds speed beyond what the player took off with.
      const cap = Math.max(s.speed, TUNING.walkSpeed * 0.9);
      s.vel.x += wish.x * TUNING.airAccel * dt;
      s.vel.z += wish.z * TUNING.airAccel * dt;
      const now = s.speed;
      if (now > cap) {
        s.vel.x *= cap / now;
        s.vel.z *= cap / now;
      }
    }

    if (this.parkour.tryMantle(input, this.recentSpeed)) return;
    this.parkour.slipCorner();
    if (this.airTime > 0.09 && this.parkour.tryWallRun(input)) return;
    this.finishMove(input, dt);
  }

  /** Integrates the step, then handles take-off and landing transitions. */
  private finishMove(input: PlayerInput, dt: number): void {
    const s = this.state;
    const wasGrounded = s.grounded;
    const fall = -s.vel.y;
    this.physics.move(dt);
    if (s.grounded) {
      this.parkour.touchGround();
      if (!wasGrounded) {
        s.mode = 'ground';
        this.jumpCuttable = false;
        s.events.push({ type: 'land', impact: Math.max(0, fall) });
        // Heavy drops cost speed unless the player lands into a slide.
        if (fall > 15.5 && !input.slideHeld) {
          s.vel.x *= 0.78;
          s.vel.z *= 0.78;
        }
      }
    } else if (wasGrounded) {
      s.mode = 'air';
      this.slideLatched = false;
    }
  }

  private countSteps(dt: number, strideLength: number): void {
    const s = this.state;
    this.stride += s.speed * dt;
    if (this.stride >= strideLength) {
      this.stride = 0;
      if (s.speed > 1) s.events.push({ type: 'step', speed: s.speed });
    }
  }

  private wish(input: PlayerInput): { x: number; z: number } | null {
    const len = Math.hypot(input.forward, input.strafe);
    if (len < 0.01) return null;
    const f = input.forward / Math.max(1, len);
    const r = input.strafe / Math.max(1, len);
    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
    return { x: -sin * f + cos * r, z: -cos * f - sin * r };
  }

  /** Rotates horizontal velocity toward a unit direction by at most `maxAngle` radians. */
  private turn(x: number, z: number, maxAngle: number): void {
    const v = this.state.vel;
    const angle = Math.atan2(v.x * z - v.z * x, v.x * x + v.z * z);
    const a = Math.max(-maxAngle, Math.min(maxAngle, angle));
    const cos = Math.cos(a), sin = Math.sin(a);
    const vx = v.x * cos - v.z * sin;
    v.z = v.x * sin + v.z * cos;
    v.x = vx;
  }
}
