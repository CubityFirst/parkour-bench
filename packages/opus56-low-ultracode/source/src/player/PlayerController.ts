import { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { Cable } from '../world/Level.ts';
import { ParkourSystem, type WallContact } from './ParkourSystem.ts';
import { BODY, PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING, type MoveState, type PlayerEvent, type PlayerInput } from './PlayerTypes.ts';

const WALL_COYOTE = 0.16;

/**
 * Movement state machine. `step` is called at a fixed rate and is fully
 * deterministic, so a jump covers the same distance at any frame rate.
 */
export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;
  state: MoveState = 'air';
  /** Filled during `step`; the game drains it for audio and camera feedback. */
  readonly events: PlayerEvent[] = [];

  private coyote = 0;
  private jumpBuffer = 0;
  private useBuffer = 0;
  private slideBuffer = 0;
  private slideCooldown = 0;
  private airTime = 0;
  /** True while a jump may still be shortened by releasing the key. */
  private jumpRising = false;
  /** Wall just left, kept briefly so a late wall jump still counts. */
  private graceWall: WallContact | null = null;
  private graceWallTime = 0;
  /** Recent horizontal speed; survives the frame in which a wall stops us. */
  private carriedSpeed = 0;

  private readonly look = new Vector3();
  private readonly wish = new Vector3();

  constructor(world: CollisionWorld, cables: readonly Cable[]) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.body, cables);
  }

  get speed(): number {
    return Math.hypot(this.body.vel.x, this.body.vel.z);
  }

  get wallNormal(): Vector3 | null {
    return this.state === 'wallrun' ? this.parkour.wall?.normal ?? null : null;
  }

  reset(pos: Vector3): void {
    this.body.reset(pos);
    this.parkour.reset();
    this.state = 'air';
    this.events.length = 0;
    this.coyote = this.jumpBuffer = this.useBuffer = this.slideBuffer = 0;
    this.slideCooldown = this.airTime = this.graceWallTime = this.carriedSpeed = 0;
    this.jumpRising = false;
    this.graceWall = null;
  }

  step(dt: number, input: PlayerInput): void {
    this.look.set(-Math.sin(input.yaw), 0, -Math.cos(input.yaw));
    this.wish.set(
      this.look.x * input.forward - this.look.z * input.strafe, 0,
      this.look.z * input.forward + this.look.x * input.strafe,
    );
    if (this.wish.lengthSq() > 1) this.wish.normalize();

    this.jumpBuffer = input.jumpPressed ? TUNING.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.useBuffer = input.usePressed ? TUNING.useBuffer : Math.max(0, this.useBuffer - dt);
    this.slideBuffer = input.slidePressed ? 0.25 : Math.max(0, this.slideBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.graceWallTime = Math.max(0, this.graceWallTime - dt);
    this.carriedSpeed = Math.max(this.speed, this.carriedSpeed - 25 * dt);
    this.parkour.tick(dt);

    switch (this.state) {
      case 'vault':
      case 'mantle': this.stepScripted(dt); break;
      case 'cable': this.stepCable(dt); break;
      case 'wallrun': this.stepWallRun(dt, input); break;
      default: this.stepFree(dt, input);
    }
  }

  // ------------------------------------------------------------ special moves

  private stepScripted(dt: number): void {
    // A jump pressed during the move fires as soon as it ends.
    if (this.jumpBuffer > 0) this.jumpBuffer = TUNING.jumpBuffer;
    if (!this.parkour.stepScripted(dt)) return;
    this.state = 'air';
    this.airTime = 0;
    // Allows an immediate jump out of a vault, like a normal roof edge.
    this.coyote = TUNING.coyoteTime;
    this.body.tryStand();
  }

  private stepCable(dt: number): void {
    if (this.jumpBuffer > 0 && this.parkour.canReleaseCable) {
      this.jumpBuffer = 0;
      this.parkour.releaseCable(4.5);
      this.events.push({ type: 'jump', kind: 'cable' });
      this.enterAir();
      return;
    }
    if (!this.parkour.stepCable(dt)) this.enterAir();
  }

  private stepWallRun(dt: number, input: PlayerInput): void {
    const wall = this.parkour.wall;
    if (wall && this.jumpBuffer > 0) {
      this.doWallJump(wall);
      return;
    }
    if (this.parkour.stepWallRun(dt, input)) return;
    this.graceWall = wall;
    this.graceWallTime = WALL_COYOTE;
    this.enterAir();
    if (this.body.grounded) this.onLanded(input);
  }

  private doWallJump(wall: WallContact): void {
    this.jumpBuffer = 0;
    this.graceWall = null;
    this.parkour.wallJump(wall);
    this.events.push({ type: 'jump', kind: 'wall' });
    this.enterAir();
  }

  private enterAir(): void {
    this.state = 'air';
    this.airTime = 0;
    this.coyote = 0;
    this.jumpRising = false;
  }

  // ----------------------------------------------------- ground, slide and air

  private stepFree(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;

    if (parkour.tryCable()) {
      this.state = 'cable';
      this.events.push({ type: 'cable' });
      return;
    }
    if (this.useBuffer > 0 && this.look.dot(this.wish) >= 0 && parkour.tryVault(this.look, Math.max(this.speed, this.carriedSpeed))) {
      this.useBuffer = 0;
      this.state = 'vault';
      this.events.push({ type: 'vault' });
      return;
    }

    if (body.grounded) {
      this.coyote = TUNING.coyoteTime;
      this.airTime = 0;
      this.updateSlide(input);
      if (this.state === 'slide') this.accelerateSlide(dt);
      else this.accelerateGround(dt, input);
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      this.airTime += dt;
      if (this.state !== 'air') this.state = 'air';
      if (body.height < BODY.standHeight && !input.slideHeld) body.tryStand();
      this.accelerateAir(dt);
      if (this.trySpecialAirMove(input)) return;
    }

    if (this.jumpBuffer > 0) this.tryJump();
    if (this.jumpRising) {
      if (body.vel.y <= TUNING.jumpCutSpeed) this.jumpRising = false;
      else if (!input.jumpHeld) {
        body.vel.y = TUNING.jumpCutSpeed;
        this.jumpRising = false;
      }
    }

    const wasGrounded = body.grounded;
    body.vel.y -= TUNING.gravity * dt;
    body.move(dt);
    if (body.grounded && !wasGrounded) this.onLanded(input);
    if (!body.grounded && wasGrounded && this.state !== 'air') this.state = 'air';
    if (body.grounded && this.state === 'air') this.state = 'ground';
  }

  private trySpecialAirMove(input: PlayerInput): boolean {
    if (this.graceWall && this.graceWallTime > 0 && this.jumpBuffer > 0) {
      this.doWallJump(this.graceWall);
      return true;
    }
    if (input.forward > 0 && this.parkour.tryMantle(this.look, this.carriedSpeed)) {
      this.state = 'mantle';
      this.events.push({ type: 'mantle' });
      return true;
    }
    // A short delay stops a hop beside a wall from sticking instantly.
    if (this.airTime > 0.1 && this.parkour.tryWallRun(input, this.look, this.wish)) {
      this.body.tryStand();
      this.state = 'wallrun';
      this.events.push({ type: 'wallrun' });
      return true;
    }
    return false;
  }

  private tryJump(): void {
    const { body } = this;
    if (!body.grounded && this.coyote <= 0) return;
    if (!body.tryStand()) return; // no headroom: keep sliding or crawling
    const launch = body.ground?.launch ?? 1;
    body.vel.y = TUNING.jumpSpeed * launch;
    body.grounded = false;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.state = 'air';
    this.airTime = 0;
    // A springboard always gives its full height; normal jumps are variable.
    this.jumpRising = launch === 1;
    this.events.push({ type: 'jump', kind: launch > 1 ? 'board' : 'normal' });
  }

  private onLanded(input: PlayerInput): void {
    const { body } = this;
    const impact = body.impact;
    body.impact = 0;
    this.parkour.touchGround();
    this.graceWall = null;
    this.state = 'ground';
    // A slide key held since mid-air still starts a slide on touchdown.
    if (input.slideHeld) this.slideBuffer = 0.25;
    // Heavy landings cost speed unless they are absorbed by a slide.
    if (impact > 13 && !input.slideHeld) {
      const keep = Math.max(0.65, 1 - (impact - 13) * 0.05);
      body.vel.x *= keep;
      body.vel.z *= keep;
    }
    if (impact > 2.5) this.events.push({ type: 'land', impact });
  }

  private updateSlide(input: PlayerInput): void {
    const { body } = this;
    const wants = input.slideHeld || this.slideBuffer > 0;
    if (this.state === 'slide') {
      if (this.speed < TUNING.slideStopSpeed || (!wants && this.hasHeadroom())) {
        // Without headroom the body stays low and crawls until it is clear.
        this.state = 'ground';
        if (!input.slideHeld) body.tryStand();
      }
      return;
    }
    if (this.slideBuffer > 0 && this.speed > TUNING.slideMinSpeed) {
      this.slideBuffer = 0.25; // a tap still gives a short slide
      this.state = 'slide';
      body.crouch();
      if (this.slideCooldown <= 0 && this.speed < TUNING.slideMaxSpeed) {
        const k = Math.min(TUNING.slideMaxSpeed, this.speed + TUNING.slideBoost) / this.speed;
        body.vel.x *= k;
        body.vel.z *= k;
      }
      this.slideCooldown = 1.2;
      this.events.push({ type: 'slide' });
    } else if (input.slideHeld) {
      body.crouch();
    } else {
      body.tryStand();
    }
  }

  private hasHeadroom(): boolean {
    const { pos } = this.body;
    return this.body.fits(pos.x, pos.y, pos.z, BODY.standHeight);
  }

  private accelerateSlide(dt: number): void {
    const v = this.body.vel;
    const speed = this.speed;
    if (speed < 1e-3) return;
    const next = Math.max(0, speed - TUNING.slideFriction * dt);
    // Light steering: turn the velocity towards the look direction only.
    const turn = Math.min(1, 1.8 * dt);
    let dx = v.x / speed;
    let dz = v.z / speed;
    if (this.wish.lengthSq() > 0 && dx * this.wish.x + dz * this.wish.z > 0) {
      dx += (this.wish.x - dx) * turn;
      dz += (this.wish.z - dz) * turn;
      const l = Math.hypot(dx, dz);
      dx /= l; dz /= l;
    }
    v.x = dx * next;
    v.z = dz * next;
  }

  private accelerateGround(dt: number, input: PlayerInput): void {
    const v = this.body.vel;
    const { wish } = this;
    const speed = this.speed;
    const crouched = this.body.height < BODY.standHeight;
    if (wish.lengthSq() < 0.01) {
      const next = Math.max(0, speed - (10 + speed * 5) * dt);
      const k = speed > 1e-4 ? next / speed : 0;
      v.x *= k; v.z *= k;
      return;
    }
    const sprinting = input.sprint && input.forward > 0;
    const max = crouched ? TUNING.crouchSpeed : sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
    let along = v.x * wish.x + v.z * wish.z;
    const drift = Math.exp(-9 * dt);
    const px = (v.x - wish.x * along) * drift;
    const pz = (v.z - wish.z * along) * drift;
    const turning = along > 0;
    if (along < max) {
      // Snappy off the line, tapering into top speed.
      const accel = along < 0 ? 60 : 34 * (1 - along / max) + 7;
      along = Math.min(max, along + accel * dt);
    } else {
      along = Math.max(max, along - (crouched ? 14 : 4) * dt); // bleed bonus speed slowly
    }
    v.x = wish.x * along + px;
    v.z = wish.z * along + pz;
    // Carving through a corner keeps most of the speed.
    const now = Math.hypot(v.x, v.z);
    if (turning && now < speed && speed <= max && now > 1e-3) {
      const k = (now + (speed - now) * 0.75) / now;
      v.x *= k; v.z *= k;
    }
  }

  private accelerateAir(dt: number): void {
    const v = this.body.vel;
    if (this.wish.lengthSq() < 0.01) return;
    const before = this.speed;
    v.x += this.wish.x * TUNING.airAccel * dt;
    v.z += this.wish.z * TUNING.airAccel * dt;
    // Air control may steer or brake but never adds speed beyond a jog.
    const cap = Math.max(before, TUNING.walkSpeed);
    const after = this.speed;
    if (after > cap) { v.x *= cap / after; v.z *= cap / after; }
  }
}
