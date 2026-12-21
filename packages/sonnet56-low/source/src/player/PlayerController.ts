/** Turns input into movement. Runs on a fixed timestep and reports events for feedback. */
import type { LevelData } from '../world/Level.ts';
import { ParkourSystem } from './ParkourSystem.ts';
import {
  CROUCH_SPEED, GRAVITY, JUMP_SPEED, PlayerPhysics, SLIDE_HEIGHT,
  SPRINT_SPEED, STAND_HEIGHT, WALK_SPEED,
} from './PlayerPhysics.ts';

export interface InputState {
  forward: boolean; back: boolean; left: boolean; right: boolean;
  sprint: boolean; jump: boolean; slide: boolean;
  /** Edge-triggered; cleared by the controller once consumed. */
  jumpPressed: boolean; slidePressed: boolean; interactPressed: boolean;
}

export const emptyInput = (): InputState => ({
  forward: false, back: false, left: false, right: false, sprint: false, jump: false, slide: false,
  jumpPressed: false, slidePressed: false, interactPressed: false,
});

export type PlayerEvent = 'jump' | 'land' | 'slide' | 'vault' | 'mantle' | 'wallrun' | 'zip';

const COYOTE = 0.12;
const BUFFER = 0.13;

export class PlayerController {
  body: PlayerPhysics;
  parkour: ParkourSystem;
  sliding = false;
  /** Downward speed of the most recent landing. */
  impact = 0;
  events: PlayerEvent[] = [];
  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private slideTime = 0;
  private jumping = false;
  private airTime = 0;

  constructor(level: LevelData) {
    this.body = new PlayerPhysics(level.world);
    this.parkour = new ParkourSystem(this.body, level.zipline);
  }

  reset(x: number, y: number, z: number): void {
    this.body.teleport(x, y, z);
    this.parkour.reset();
    this.sliding = false;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.slideTime = this.airTime = 0;
    this.jumping = false;
    this.events = [];
  }

  step(dt: number, input: InputState, yaw: number): void {
    const p = this.body, park = this.parkour;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = -fz, rz = fx;

    if (input.jumpPressed) this.jumpBuffer = BUFFER;
    if (input.slidePressed) this.slideBuffer = 0.3;
    const interact = input.interactPressed;
    input.jumpPressed = input.slidePressed = input.interactPressed = false;

    if (park.traverse) {
      park.stepTraverse(dt);
      this.coyote = COYOTE;
      this.tickBuffers(dt);
      return;
    }
    if (park.zip !== null) {
      park.stepZip(dt, this.jumpBuffer > 0 && park.zip > 0.08);
      this.jumpBuffer = 0;
      return;
    }
    if (park.tryZip(dt)) { this.sliding = false; this.events.push('zip'); return; }

    let ix = 0, iz = 0;
    if (input.forward) { ix += fx; iz += fz; }
    if (input.back) { ix -= fx; iz -= fz; }
    if (input.right) { ix += rx; iz += rz; }
    if (input.left) { ix -= rx; iz -= rz; }
    const len = Math.hypot(ix, iz);
    if (len > 0) { ix /= len; iz /= len; }

    if (park.wall) {
      if (this.jumpBuffer > 0) {
        park.wallJump(fx, fz);
        this.jumpBuffer = 0;
        this.jumping = false;
        this.events.push('jump');
      } else if (park.stepWallRun(dt, input.forward)) {
        this.move(dt);
        this.tickBuffers(dt);
        return;
      }
    }

    if (p.grounded) this.coyote = COYOTE;

    if (interact && p.grounded && park.tryVault(fx, fz)) {
      this.sliding = false;
      this.events.push('vault');
      return;
    }

    // Slide: a buffered press while grounded and moving.
    if (this.slideBuffer > 0 && p.grounded && !this.sliding && p.speed > 4.5) {
      this.sliding = true;
      this.slideTime = 0;
      this.slideBuffer = 0;
      const boost = Math.max(p.speed, Math.min(11, p.speed + 1.6)) / p.speed;
      p.vx *= boost; p.vz *= boost;
      p.height = SLIDE_HEIGHT;
      this.events.push('slide');
    }
    if (this.sliding) {
      this.slideTime += dt;
      const done = p.speed < 4 || this.slideTime > 1.3 || (!input.slide && this.slideTime > 0.55) || this.airTime > 0.25;
      if (done && p.canStand()) this.sliding = false;
    }
    const low = this.sliding || (input.slide && p.grounded) || !p.canStand();
    p.height = low ? SLIDE_HEIGHT : STAND_HEIGHT;

    if (p.grounded) {
      if (this.sliding && p.speed > CROUCH_SPEED) {
        const next = Math.max(CROUCH_SPEED, p.speed - 3.8 * dt);
        p.vx *= next / p.speed; p.vz *= next / p.speed;
      } else {
        const max = low ? CROUCH_SPEED : input.sprint ? SPRINT_SPEED : WALK_SPEED;
        const speed = p.speed;
        if (len > 0 && speed > max + 0.1) {
          // Momentum above top speed bleeds off gently while still steering.
          const next = speed - 5 * dt;
          let dx = p.vx / speed + ix * 8 * dt, dz = p.vz / speed + iz * 8 * dt;
          const n = Math.hypot(dx, dz) || 1;
          dx /= n; dz /= n;
          p.vx = dx * next; p.vz = dz * next;
        } else {
          this.approach(ix * max, iz * max, (len > 0 ? 42 : 32) * dt);
        }
      }
    } else if (len > 0) {
      // Limited air control that never adds speed beyond what was carried.
      const cap = Math.max(p.speed, WALK_SPEED);
      p.vx += ix * 13 * dt; p.vz += iz * 13 * dt;
      const speed = p.speed;
      if (speed > cap) { p.vx *= cap / speed; p.vz *= cap / speed; }
    }

    if (this.jumpBuffer > 0 && this.coyote > 0 && p.canStand()) {
      p.height = STAND_HEIGHT;
      p.vy = JUMP_SPEED;
      p.grounded = false;
      this.sliding = false;
      this.jumping = true;
      this.jumpBuffer = this.coyote = 0;
      this.events.push('jump');
    }

    // Releasing jump early cuts the rise short.
    const g = this.jumping && !input.jump && p.vy > 0 ? GRAVITY * 2.2 : GRAVITY;
    p.vy = Math.max(-40, p.vy - g * dt);

    this.move(dt);

    if (!p.grounded) {
      const pushing = input.forward;
      if (pushing && p.vy < 4 && park.tryMantle(fx, fz)) {
        this.sliding = false;
        this.events.push('mantle');
      } else if (pushing && !low && this.airTime > 0.06 && park.tryWallRun(fx, fz)) {
        this.jumping = false;
        this.events.push('wallrun');
      }
    }
    this.tickBuffers(dt);
  }

  private move(dt: number): void {
    const p = this.body;
    const falling = -p.vy;
    const wasGrounded = p.grounded;
    p.integrate(dt);
    if (p.grounded) {
      if (!wasGrounded && this.airTime > 0.15) {
        this.impact = falling;
        this.events.push('land');
        // Hard landings scrub a little speed.
        if (falling > 16) { p.vx *= 0.8; p.vz *= 0.8; }
      }
      this.airTime = 0;
      this.jumping = false;
      this.parkour.onGrounded();
    } else {
      this.airTime += dt;
    }
  }

  private approach(tx: number, tz: number, amount: number): void {
    const p = this.body;
    const dx = tx - p.vx, dz = tz - p.vz;
    const d = Math.hypot(dx, dz);
    if (d <= amount) { p.vx = tx; p.vz = tz; }
    else { p.vx += (dx / d) * amount; p.vz += (dz / d) * amount; }
  }

  private tickBuffers(dt: number): void {
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
  }
}
