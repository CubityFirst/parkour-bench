import type { CollisionWorld } from '../world/CollisionWorld.ts';
import { ParkourSystem } from './ParkourSystem.ts';
import type { Zipline } from './ParkourSystem.ts';
import { PlayerPhysics } from './PlayerPhysics.ts';
import type { MoveMode, PlayerEvent, PlayerView } from './PlayerState.ts';
import { TUNING } from './Tuning.ts';

/** Input for one physics step. `*Pressed` is true only on the step after the key went down. */
export interface PlayerInput {
  /** -1..1, forward positive. */
  forward: number;
  /** -1..1, right positive. */
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  actionPressed: boolean;
  yaw: number;
  pitch: number;
}

export type ActionPrompt = 'none' | 'vault' | 'climb' | 'wall' | 'zip';

interface Pose {
  x: number;
  y: number;
  z: number;
}

/**
 * Turns input into movement. Runs at a fixed step: each step it updates the
 * timers that make controls forgiving, runs the active mode, and switches mode
 * when the world or the player asks for it.
 */
export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;
  mode: MoveMode = 'air';
  modeTime = 0;

  private readonly events: PlayerEvent[] = [];
  private readonly previous: Pose = { x: 0, y: 0, z: 0 };
  private yaw = 0;
  private pitch = 0;
  private look = { x: 0, z: -1 };

  /** Seconds since the feet were last on a floor they could jump from. */
  private airTime = 0;
  private jumpBuffer = 0;
  private actionBuffer = 0;
  private slideBuffer = 0;
  private slideBoostCooldown = 0;
  private slideDirection = { x: 0, z: -1 };
  /** True while rising from a jump whose key is still held. */
  private jumpRising = false;
  private jumped = false;
  /** Upward speed of the ramp underfoot, applied on take-off. */
  private rampRise = 0;
  /** Highest horizontal speed of the last moments, so a wall does not erase momentum. */
  private recentSpeed = 0;

  private strideDistance = 0;
  private nextStep = 0.8;
  private footSide: -1 | 1 = 1;
  private crouched = false;

  constructor(world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.body, ziplines);
  }

  /** Places the runner at rest and clears every timer and move in progress. */
  respawn(x: number, y: number, z: number, yaw: number): void {
    this.body.teleport(x, y, z);
    this.parkour.reset();
    const floor = this.body.world.groundAt(x, z, TUNING.footRadius, y - 0.5, y + 0.5);
    if (floor) {
      this.body.y = floor.y;
      this.body.grounded = true;
      this.body.ground = floor.box;
    }
    this.mode = floor ? 'ground' : 'air';
    this.modeTime = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.airTime = 0;
    this.jumpBuffer = this.actionBuffer = this.slideBuffer = this.slideBoostCooldown = 0;
    this.jumpRising = this.jumped = this.crouched = false;
    this.rampRise = this.recentSpeed = 0;
    this.strideDistance = 0;
    this.nextStep = 0.8;
    this.events.length = 0;
    this.savePose();
  }

  step(dt: number, input: PlayerInput): void {
    this.savePose();
    this.yaw = input.yaw;
    this.pitch = input.pitch;
    this.look.x = -Math.sin(input.yaw);
    this.look.z = -Math.cos(input.yaw);
    this.modeTime += dt;
    this.updateTimers(dt, input);

    switch (this.mode) {
      case 'ground': this.stepGround(dt, input); break;
      case 'air': this.stepAir(dt, input); break;
      case 'slide': this.stepSlide(dt, input); break;
      case 'wallrun': this.stepWallRun(dt, input); break;
      case 'vault':
      case 'mantle': this.stepTraversal(dt); break;
      case 'zipline': this.stepZipline(dt); break;
    }
  }

  /** Hands over everything that happened since the last call. */
  drainEvents(handle: (event: PlayerEvent) => void): void {
    for (const event of this.events) handle(event);
    this.events.length = 0;
  }

  /** Fills `view` with the state between the last two steps (alpha 0..1). */
  writeView(view: PlayerView, alpha: number): void {
    const { body, previous } = this;
    view.mode = this.mode;
    view.modeTime = this.modeTime;
    view.actionProgress = this.parkour.traversalProgress;
    view.x = previous.x + (body.x - previous.x) * alpha;
    view.y = previous.y + (body.y - previous.y) * alpha;
    view.z = previous.z + (body.z - previous.z) * alpha;
    view.vx = body.vx;
    view.vy = body.vy;
    view.vz = body.vz;
    view.speed = body.speed;
    view.strafeSpeed = -body.vx * this.look.z + body.vz * this.look.x;
    view.yaw = this.yaw;
    view.pitch = this.pitch;
    view.grounded = body.grounded;
    view.crouched = this.crouched;
    view.strideDistance = this.strideDistance;
    view.wallSide = this.parkour.wallRun?.side ?? 0;
    view.height = body.height;
  }

  /** What the action key would do right now, for the crosshair and hints. */
  availableAction(): ActionPrompt {
    if (this.mode === 'wallrun') return 'wall';
    if (this.mode !== 'ground' && this.mode !== 'air' && this.mode !== 'slide') return 'none';
    if (this.parkour.findZipline()) return 'zip';
    if (this.parkour.findVault(this.look)) return 'vault';
    if (this.mode === 'ground' && this.parkour.findMantle(this.look, 0)) return 'climb';
    return 'none';
  }

  // ------------------------------------------------------------------- modes

  private stepGround(dt: number, input: PlayerInput): void {
    const body = this.body;
    if (this.tryAction(input)) return;
    if (this.jumpBuffer > 0 && this.tryStand()) {
      this.jump('ground');
      return;
    }

    const wantsSlide = this.slideBuffer > 0 || (input.slideHeld && this.modeTime < 0.05);
    if (wantsSlide && body.speed > TUNING.slideMinSpeed) {
      this.startSlide();
      return;
    }
    if (input.slideHeld) this.crouch();
    else if (this.crouched) this.tryStand();

    this.accelerateOnGround(dt, input);
    body.vy = 0;
    this.trackRamp();
    body.move(dt);
    this.countSteps(dt, 'ground');
    if (!body.grounded) this.leaveGround();
  }

  private stepAir(dt: number, input: PlayerInput): void {
    const body = this.body;
    if (this.jumpBuffer > 0) {
      if (this.parkour.tryWallJump(this.look)) {
        this.beginJump('wall');
        return;
      }
      if (!this.jumped && this.airTime < TUNING.coyoteTime && this.tryStand()) {
        this.jump('ground');
        return;
      }
    }
    if (this.tryAction(input)) return;
    if (this.crouched && !input.slideHeld) this.tryStand();

    this.steerInAir(dt, input);
    if (!input.jumpHeld || body.vy <= 0) this.jumpRising = false;
    let gravity: number = TUNING.gravityFall;
    if (body.vy > 0) gravity = this.jumped && !this.jumpRising ? TUNING.gravityCut : TUNING.gravityRise;
    // Integrating at half steps keeps jump height independent of the step size.
    body.vy -= gravity * dt / 2;
    const landed = body.move(dt);
    if (landed) {
      this.land(input);
      return;
    }
    if (body.vy !== 0 || !body.grounded) body.vy = Math.max(-TUNING.terminalVelocity, body.vy - gravity * dt / 2);

    if (input.forward <= 0) return;
    if (this.airTime > 0.07 && this.parkour.tryWallRun(this.look)) {
      this.setMode('wallrun');
      this.jumpRising = false;
      this.crouched = false;
      body.height = TUNING.standHeight;
      this.emit({ type: 'wallrun-start', side: this.parkour.wallRun?.side ?? 1 });
      return;
    }
    if (body.vy < 5) {
      const ledge = this.parkour.findMantle(this.look, this.recentSpeed);
      if (ledge) this.beginTraversal(ledge);
    }
  }

  private stepSlide(dt: number, input: PlayerInput): void {
    const body = this.body;
    if (this.tryAction(input)) return;
    if (this.jumpBuffer > 0 && this.tryStand()) {
      this.endSlide('ground');
      this.jump('slide');
      return;
    }

    let speed = body.speed;
    const wish = this.wishDirection(input);
    if (wish) this.slideDirection = turnTowards(this.slideDirection, wish, TUNING.slideTurnRate * dt);
    speed = Math.max(0, speed - TUNING.slideFriction * dt);
    body.vx = this.slideDirection.x * speed;
    body.vz = this.slideDirection.z * speed;
    body.vy = 0;
    this.trackRamp();
    body.move(dt);
    // A glancing wall contact redirects the slide instead of grinding against it.
    if (body.speed > 0.5) {
      this.slideDirection.x = body.vx / body.speed;
      this.slideDirection.z = body.vz / body.speed;
    }

    if (!body.grounded) {
      this.endSlide('air');
      this.leaveGround();
      return;
    }
    const released = !input.slideHeld && this.modeTime > TUNING.slideMinTime;
    if (released && this.tryStand()) this.endSlide('ground');
    // Under a low ceiling this carries on as a crouch walk, so nobody gets stuck.
    else if (body.speed < TUNING.slideEndSpeed) this.endSlide('ground');
  }

  private stepWallRun(dt: number, input: PlayerInput): void {
    if (this.jumpBuffer > 0 && this.parkour.tryWallJump(this.look)) {
      this.emit({ type: 'wallrun-end' });
      this.beginJump('wall');
      return;
    }
    const running = this.parkour.updateWallRun(dt, this.look, input.forward > 0);
    this.countSteps(dt, 'wall');
    if (running) return;
    this.emit({ type: 'wallrun-end' });
    if (this.body.grounded) {
      this.land(input);
      return;
    }
    this.setMode('air');
    // The wall counts as spent: no ground-style coyote jump from here.
    this.jumped = true;
    this.airTime = TUNING.coyoteTime;
  }

  private stepTraversal(dt: number): void {
    if (this.parkour.updateTraversal(dt)) return;
    const body = this.body;
    const floor = body.world.groundAt(body.x, body.z, TUNING.footRadius, body.y - 0.3, body.y + 0.1);
    if (!floor) {
      this.setMode('air');
      this.airTime = 0;
      this.jumped = false;
      return;
    }
    body.y = floor.y;
    body.grounded = true;
    body.ground = floor.box;
    this.parkour.touchedGround();
    this.setMode('ground');
    this.airTime = 0;
    this.jumped = false;
    if (!body.hasRoom(TUNING.standHeight)) this.crouch();
  }

  private stepZipline(dt: number): void {
    // Ignore the press that may have grabbed the line in the first place.
    const letGo = this.jumpBuffer > 0 && this.modeTime > 0.35;
    if (letGo) this.parkour.releaseZipline(true);
    if (!letGo && this.parkour.updateZipline(dt)) return;
    this.jumpBuffer = 0;
    this.setMode('air');
    this.jumped = true;
    this.airTime = TUNING.coyoteTime;
    this.emit({ type: 'zipline-end' });
    if (letGo) this.emit({ type: 'jump', from: 'zipline' });
  }

  // ------------------------------------------------------------- transitions

  private setMode(mode: MoveMode): void {
    this.mode = mode;
    this.modeTime = 0;
  }

  private jump(from: 'ground' | 'slide'): void {
    this.body.vy = TUNING.jumpVelocity + this.rampRise * TUNING.rampLift;
    this.beginJump(from);
  }

  private beginJump(from: 'ground' | 'slide' | 'wall'): void {
    this.body.grounded = false;
    this.body.ground = null;
    this.setMode('air');
    this.jumped = true;
    this.jumpRising = true;
    this.jumpBuffer = 0;
    this.rampRise = 0;
    this.airTime = TUNING.coyoteTime;
    this.emit({ type: 'jump', from });
  }

  /** Ran off an edge without jumping. */
  private leaveGround(): void {
    if (this.rampRise > 0) this.body.vy = this.rampRise;
    this.rampRise = 0;
    this.setMode('air');
    this.airTime = 0;
    this.jumped = false;
  }

  private land(input: PlayerInput): void {
    const body = this.body;
    const impact = body.impact;
    this.parkour.touchedGround();
    this.setMode('ground');
    this.airTime = 0;
    this.jumped = this.jumpRising = false;
    this.nextStep = this.strideDistance + 0.5;
    this.emit({ type: 'land', impact });
    const rolling = input.slideHeld && body.speed > TUNING.slideMinSpeed;
    if (rolling) {
      this.startSlide();
    } else if (impact > TUNING.hardLanding) {
      body.vx *= TUNING.hardLandingKeep;
      body.vz *= TUNING.hardLandingKeep;
    }
  }

  private startSlide(): void {
    const body = this.body;
    const speed = body.speed;
    this.slideDirection.x = body.vx / speed;
    this.slideDirection.z = body.vz / speed;
    if (this.slideBoostCooldown <= 0) {
      const boosted = Math.max(speed, Math.min(TUNING.slideMaxBoosted, speed + TUNING.slideBoost));
      body.vx = this.slideDirection.x * boosted;
      body.vz = this.slideDirection.z * boosted;
      this.slideBoostCooldown = TUNING.slideBoostCooldown;
    }
    this.slideBuffer = 0;
    this.crouch();
    this.setMode('slide');
    this.emit({ type: 'slide-start' });
  }

  private endSlide(next: 'ground' | 'air'): void {
    this.setMode(next);
    // Skip the just-landed window that would start the slide over again.
    if (next === 'ground') this.modeTime = 0.1;
    this.nextStep = this.strideDistance + 0.4;
    this.emit({ type: 'slide-end' });
  }

  /** Handles a buffered press of the action key. Returns true if a move began. */
  private tryAction(input: PlayerInput): boolean {
    // Flying past a zipline grabs it without a key press.
    const zipline = this.actionBuffer > 0 || this.mode === 'air' ? this.parkour.findZipline() : null;
    if (zipline) {
      if (this.mode === 'slide') this.endSlide('air');
      this.parkour.startZipline(zipline);
      this.actionBuffer = this.jumpBuffer = 0;
      this.crouched = false;
      this.body.height = TUNING.standHeight;
      this.setMode('zipline');
      this.emit({ type: 'zipline-start' });
      return true;
    }
    if (this.actionBuffer <= 0) return false;
    const plan = this.parkour.findVault(this.look)
      ?? this.parkour.findMantle(this.look, Math.max(this.recentSpeed, input.forward * 4));
    if (!plan) return false;
    if (this.mode === 'slide') this.endSlide('ground');
    this.beginTraversal(plan);
    return true;
  }

  private beginTraversal(plan: Parameters<ParkourSystem['startTraversal']>[0]): void {
    this.actionBuffer = 0;
    this.crouched = false;
    this.jumpRising = false;
    this.rampRise = 0;
    this.body.height = TUNING.standHeight;
    this.parkour.startTraversal(plan);
    this.setMode(plan.kind);
    this.emit({ type: plan.kind });
  }

  private crouch(): void {
    this.crouched = true;
    this.body.height = TUNING.crouchHeight;
  }

  /** Stands up if there is headroom. Returns true when standing. */
  private tryStand(): boolean {
    if (!this.crouched) return true;
    if (!this.body.hasRoom(TUNING.standHeight)) return false;
    this.crouched = false;
    this.body.height = TUNING.standHeight;
    return true;
  }

  // -------------------------------------------------------------- locomotion

  private wishDirection(input: PlayerInput): { x: number; z: number } | null {
    const length = Math.hypot(input.forward, input.strafe);
    if (length < 0.01) return null;
    const { x, z } = this.look;
    return {
      x: (x * input.forward - z * input.strafe) / length,
      z: (z * input.forward + x * input.strafe) / length,
    };
  }

  private targetSpeed(input: PlayerInput): number {
    if (this.crouched) return TUNING.crouchSpeed;
    if (input.forward < 0) return TUNING.backwardSpeed;
    if (input.forward === 0) return TUNING.strafeSpeed;
    return input.sprint ? TUNING.sprintSpeed : TUNING.jogSpeed;
  }

  /**
   * Speed and direction are handled separately: steering turns the velocity
   * instead of pushing against it, so cornering keeps momentum.
   */
  private accelerateOnGround(dt: number, input: PlayerInput): void {
    const body = this.body;
    const wish = this.wishDirection(input);
    let speed = body.speed;
    if (!wish) {
      const slowed = Math.max(0, speed - TUNING.friction * dt);
      const scale = speed > 0 ? slowed / speed : 0;
      body.vx *= scale;
      body.vz *= scale;
      return;
    }

    let direction = speed > 0.3 ? { x: body.vx / speed, z: body.vz / speed } : wish;
    const facing = direction.x * wish.x + direction.z * wish.z;
    if (facing < -0.3) {
      // Reversing: brake first, then set off the other way.
      speed -= TUNING.friction * 1.6 * dt;
      if (speed <= 0.3) {
        speed = 0.3;
        direction = wish;
      }
    } else {
      const rate = lerp(TUNING.turnRateSlow, TUNING.turnRateFast, Math.min(1, speed / TUNING.sprintSpeed));
      direction = turnTowards(direction, wish, rate * dt);
      const target = this.targetSpeed(input);
      if (speed > target) {
        const drag = speed > TUNING.sprintSpeed || input.sprint ? TUNING.overspeedDrag : TUNING.friction * 0.5;
        speed = Math.max(target, speed - drag * dt);
      } else {
        const push = speed < TUNING.jogSpeed ? TUNING.acceleration : TUNING.sprintAcceleration;
        speed = Math.min(target, speed + push * dt);
      }
      // Hard corners cost a little speed; gentle steering is free.
      speed *= 1 - Math.max(0, 0.8 - facing) * 2.4 * dt;
    }
    body.vx = direction.x * speed;
    body.vz = direction.z * speed;
  }

  /** Steers without ever adding speed beyond what the runner took off with. */
  private steerInAir(dt: number, input: PlayerInput): void {
    const wish = this.wishDirection(input);
    if (!wish) return;
    const body = this.body;
    const limit = Math.max(TUNING.airSpeedFloor, body.speed);
    body.vx += wish.x * TUNING.airAcceleration * dt;
    body.vz += wish.z * TUNING.airAcceleration * dt;
    const speed = body.speed;
    if (speed > limit) {
      body.vx *= limit / speed;
      body.vz *= limit / speed;
    }
  }

  private trackRamp(): void {
    const { body } = this;
    this.rampRise = body.ground?.ramp && body.speed > 1
      ? Math.max(0, body.world.slopeAlong(body.ground, body.vx / body.speed, body.vz / body.speed) * body.speed)
      : 0;
  }

  private updateTimers(dt: number, input: PlayerInput): void {
    this.jumpBuffer = input.jumpPressed ? TUNING.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.actionBuffer = input.actionPressed ? TUNING.vaultBuffer : Math.max(0, this.actionBuffer - dt);
    this.slideBuffer = input.slidePressed ? TUNING.slideBuffer : Math.max(0, this.slideBuffer - dt);
    this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    if (this.mode === 'air') this.airTime += dt;
    this.recentSpeed = Math.max(this.body.speed, this.recentSpeed - 14 * dt);
    this.parkour.tick(dt);
  }

  private countSteps(dt: number, kind: 'ground' | 'wall'): void {
    const body = this.body;
    const speed = body.speed;
    this.strideDistance += speed * dt;
    if (speed < 1.2) {
      this.nextStep = this.strideDistance + 0.4;
      return;
    }
    if (this.strideDistance < this.nextStep) return;
    this.nextStep = this.strideDistance + stepLength(speed);
    this.footSide = this.footSide === 1 ? -1 : 1;
    const surface = kind === 'wall' ? 'wall' : body.ground?.surface ?? 'roof';
    this.emit({ type: 'footstep', side: this.footSide, speed, surface });
  }

  private emit(event: PlayerEvent): void {
    this.events.push(event);
  }

  private savePose(): void {
    this.previous.x = this.body.x;
    this.previous.y = this.body.y;
    this.previous.z = this.body.z;
  }
}

/** Distance between two footfalls: about 1 m at a jog, 1.9 m at a sprint. */
export function stepLength(speed: number): number {
  return lerp(0.62, 1.9, Math.min(1, speed / TUNING.sprintSpeed));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Rotates a unit vector towards another by at most `maxAngle` radians. */
function turnTowards(from: { x: number; z: number }, to: { x: number; z: number }, maxAngle: number): { x: number; z: number } {
  const angle = Math.atan2(from.x * to.z - from.z * to.x, from.x * to.x + from.z * to.z);
  const turn = Math.min(maxAngle, Math.max(-maxAngle, angle));
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: from.x * cos - from.z * sin, z: from.x * sin + from.z * cos };
}
