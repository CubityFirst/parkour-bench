import type { Vector3 } from 'three';
import { BODY, MOVE, SLIDE, VAULT, MANTLE } from '../config';
import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, type ZipLine } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import { type MoveMode, type PlayerEvent, type PlayerInput, PlayerState } from './PlayerState';

/** Metres covered by one full run cycle (two steps). */
const STRIDE_WALK = 3.0;
const STRIDE_SPRINT = 4.8;

/**
 * Turns player intent into movement, one fixed step at a time.
 * It knows nothing about rendering, sound or real input devices, which is what
 * lets the route test run the very same code without a browser.
 */
export class PlayerController {
  readonly state = new PlayerState();
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  /** Things that happened since the last drain. */
  readonly events: PlayerEvent[] = [];

  private coyote = 0;
  private jumpBuffer = 0;
  /** Seconds since the buffered press, to cap how long it can wait. */
  private jumpAge = 0;
  private vaultBuffer = 0;
  private slideBuffer = 0;
  private slideCooldown = 0;
  private rising = false;
  private slopeLift = 0;

  constructor(world: CollisionWorld, zipLines: readonly ZipLine[]) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.state, this.physics, zipLines, this.emit);
  }

  /** Puts the runner down at rest and clears every trace of the last attempt. */
  respawn(position: Vector3): void {
    const { state } = this;
    state.position.copy(position);
    state.previousPosition.copy(position);
    state.velocity.set(0, 0, 0);
    state.mode = 'ground';
    state.modeTime = 0;
    state.height = BODY.standHeight;
    state.grounded = true;
    state.groundSlope = 0;
    state.airTime = 0;
    state.wallSide = 0;
    state.actionProgress = 0;
    state.stridePhase = 0;
    state.pendingStepOffset = 0;
    this.coyote = this.jumpBuffer = this.vaultBuffer = 0;
    this.slideBuffer = this.slideCooldown = this.slopeLift = 0;
    this.rising = false;
    this.events.length = 0;
    this.parkour.reset();
  }

  step(input: PlayerInput, dt: number): void {
    const { state, parkour } = this;
    state.previousPosition.copy(state.position);
    state.modeTime += dt;

    this.updateJumpBuffer(input, dt);
    this.vaultBuffer = input.interactPressed ? VAULT.buffer : Math.max(0, this.vaultBuffer - dt);
    this.slideBuffer = input.crouchPressed ? 0.25 : Math.max(0, this.slideBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.coyote = state.grounded ? MOVE.coyoteTime : Math.max(0, this.coyote - dt);
    state.airTime = state.grounded ? 0 : state.airTime + dt;
    parkour.tick(dt);

    if (state.mode === 'vault' || state.mode === 'mantle') {
      // Coming out of a move counts as a foothold, so moves chain into jumps.
      if (!parkour.updateMove(dt)) this.coyote = MOVE.coyoteTime;
      return;
    }
    if (state.mode === 'zip') {
      const jump = this.jumpBuffer > 0 && state.modeTime > 0.25;
      if (jump) this.jumpBuffer = 0;
      parkour.updateZip(input, dt, jump);
      return;
    }

    if (this.vaultBuffer > 0) {
      if (parkour.tryZip(true) || (state.mode !== 'wallrun' && parkour.tryVault(input))) {
        this.vaultBuffer = 0;
        return;
      }
    } else if (parkour.tryZip(false)) {
      return;
    }

    if (state.mode === 'wallrun') {
      if (this.jumpBuffer > 0 && state.modeTime > 0.06) this.wallJump(input);
      else parkour.updateWallRun(input, dt);
    } else if (state.grounded) {
      this.groundStep(input, dt);
    } else {
      this.airStep(input, dt);
    }

    const impact = this.physics.move(state, dt);
    if (impact > 0) this.land(impact, input);
    this.advanceStride(dt);
  }

  /** Remembers a jump press, and holds it through moves that cannot jump yet. */
  private updateJumpBuffer(input: PlayerInput, dt: number): void {
    if (input.jumpPressed) {
      this.jumpBuffer = MOVE.jumpBuffer;
      this.jumpAge = 0;
      return;
    }
    if (this.jumpBuffer === 0) return;
    this.jumpAge += dt;
    const { state } = this;
    const { x, y, z } = state.position;
    const busy = state.mode === 'vault' || state.mode === 'mantle'
      || (state.grounded && state.height < BODY.standHeight
        && !this.physics.isFreeAt(x, y + 0.002, z, BODY.standHeight));
    if (busy && this.jumpAge < MOVE.jumpHold) return;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
  }

  // ------------------------------------------------------------------ ground

  private groundStep(input: PlayerInput, dt: number): void {
    const { state } = this;
    const wasLow = state.mode === 'slide' || state.mode === 'crouch';

    if (this.jumpBuffer > 0 && this.physics.tryStand(state)) {
      this.jump();
      return;
    }

    if (state.mode === 'slide') {
      this.slideStep(input, dt);
      return;
    }

    const wantsLow = input.crouchHeld || this.slideBuffer > 0;
    if (wantsLow && state.horizontalSpeed > SLIDE.minStartSpeed && (!wasLow || this.slideBuffer > 0)) {
      this.startSlide();
      return;
    }
    if (input.crouchHeld) {
      this.setMode('crouch');
      state.height = BODY.crouchHeight;
    } else if (this.physics.tryStand(state)) {
      this.setMode('ground');
    } else {
      this.setMode('crouch');
    }

    const maxSpeed = state.mode === 'crouch' ? MOVE.crouchSpeed : input.sprint && input.forward > 0 ? MOVE.sprintSpeed : MOVE.walkSpeed;
    this.accelerateOnGround(input, maxSpeed, dt);
  }

  private accelerateOnGround(input: PlayerInput, maxSpeed: number, dt: number): void {
    const { velocity } = this.state;
    const wish = wishDirection(input);
    const speed = Math.hypot(velocity.x, velocity.z);

    if (wish.amount === 0) {
      const next = Math.max(0, speed - MOVE.brake * dt);
      const scale = speed > 0 ? next / speed : 0;
      velocity.x *= scale;
      velocity.z *= scale;
      return;
    }

    // Split velocity into progress along the wish and drift across it. Drift is
    // damped while progress is accelerated, which reads as grip in a corner.
    let along = velocity.x * wish.x + velocity.z * wish.z;
    let driftX = velocity.x - wish.x * along;
    let driftZ = velocity.z - wish.z * along;
    const drift = Math.hypot(driftX, driftZ);
    const grip = Math.exp(-MOVE.turnGrip * dt);
    driftX *= grip;
    driftZ *= grip;

    const target = maxSpeed * wish.amount;
    if (along < 0) {
      along = Math.min(0, along + MOVE.reverseBrake * dt);
    } else if (along < target) {
      const push = MOVE.accelLow + (MOVE.accelHigh - MOVE.accelLow) * smooth01((along - 3) / 4);
      // Hand part of the scrubbed drift over, so a turn redirects speed.
      along = Math.min(target, along + push * dt + drift * (1 - grip) * 0.6);
    } else {
      const drag = this.state.mode === 'crouch' ? 14 : MOVE.overspeedDrag + (along - target) * 1.2;
      along = Math.max(target, along - drag * dt);
    }
    velocity.x = wish.x * along + driftX;
    velocity.z = wish.z * along + driftZ;
  }

  private jump(): void {
    const { state } = this;
    const from: MoveMode = state.mode;
    const lift = Math.min(4.5, Math.max(0, state.grounded ? state.groundSlope * state.horizontalSpeed : this.slopeLift));
    state.velocity.y = MOVE.jumpSpeed + lift * 0.75;
    state.grounded = false;
    state.groundSlope = 0;
    this.setMode('air');
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.rising = true;
    this.emit({ type: 'jump', from: lift > 1 ? 'ramp' : from === 'slide' ? 'slide' : 'ground' });
  }

  private land(impact: number, input: PlayerInput): void {
    const { state } = this;
    this.rising = false;
    this.slopeLift = 0;
    if (state.mode === 'wallrun') this.parkour.endWallRun();
    this.parkour.onGroundTouched();
    this.setMode(state.height === BODY.crouchHeight ? 'crouch' : 'ground');

    const slidesOut = input.crouchHeld || this.slideBuffer > 0;
    if (impact > MOVE.hardLanding && !slidesOut) {
      state.velocity.x *= MOVE.hardLandingKeep;
      state.velocity.z *= MOVE.hardLandingKeep;
    }
    this.emit({ type: 'land', impact });
    if (slidesOut && state.horizontalSpeed > SLIDE.minStartSpeed) this.startSlide();
  }

  // ------------------------------------------------------------------- slide

  private startSlide(): void {
    const { state } = this;
    const { velocity } = state;
    const speed = state.horizontalSpeed;
    if (this.slideCooldown === 0 && speed < SLIDE.boostMaxSpeed) {
      const boosted = Math.min(SLIDE.boostMaxSpeed, speed + SLIDE.boost);
      velocity.x *= boosted / speed;
      velocity.z *= boosted / speed;
    }
    this.slideCooldown = SLIDE.boostCooldown;
    this.slideBuffer = 0;
    state.height = BODY.crouchHeight;
    this.setMode('slide');
    this.emit({ type: 'slideStart' });
  }

  private slideStep(input: PlayerInput, dt: number): void {
    const { state } = this;
    const { velocity } = state;
    const speed = state.horizontalSpeed;

    // Ramps help downhill and hurt uphill.
    const friction = SLIDE.friction + SLIDE.frictionGrowth * state.modeTime + state.groundSlope * 14;
    const next = Math.max(0, speed - friction * dt);

    // Steering turns the slide without adding speed.
    const wish = wishDirection(input);
    let dirX = velocity.x / (speed || 1);
    let dirZ = velocity.z / (speed || 1);
    if (wish.amount > 0 && dirX * wish.x + dirZ * wish.z > -0.2) {
      dirX += wish.x * SLIDE.steer * dt;
      dirZ += wish.z * SLIDE.steer * dt;
      const length = Math.hypot(dirX, dirZ);
      dirX /= length;
      dirZ /= length;
    }
    velocity.x = dirX * next;
    velocity.z = dirZ * next;

    const released = !input.crouchHeld && state.modeTime > SLIDE.minTime;
    if (!released && next > SLIDE.endSpeed) return;
    if (released && !this.physics.tryStand(state) && next > SLIDE.endSpeed) return; // Still under something.
    this.emit({ type: 'slideEnd' });
    // With no headroom this becomes a crouch walk, so nobody gets stuck.
    this.setMode(state.height === BODY.standHeight ? 'ground' : 'crouch');
  }

  // --------------------------------------------------------------------- air

  private airStep(input: PlayerInput, dt: number): void {
    const { state, parkour } = this;
    const { velocity } = state;
    if (state.mode !== 'air') {
      if (state.mode === 'slide') this.emit({ type: 'slideEnd' });
      this.setMode('air');
      this.slopeLift = Math.max(0, velocity.y);
    }
    this.physics.tryStand(state);

    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && state.height === BODY.standHeight) {
        this.jump();
        return;
      }
      if (parkour.canWallJump) {
        this.wallJump(input);
        return;
      }
    }

    // Letting go of jump early cuts the climb short.
    if (this.rising && (!input.jumpHeld || velocity.y <= 0)) {
      if (velocity.y <= 2.5) this.rising = false;
      else velocity.y -= (MOVE.gravityCut - MOVE.gravityUp) * dt;
    }
    velocity.y -= (velocity.y > 0 ? MOVE.gravityUp : MOVE.gravityDown) * dt;
    velocity.y = Math.max(velocity.y, -MOVE.terminalSpeed);

    this.steerInAir(input, dt);
    if (state.height === BODY.standHeight) parkour.pullTowardsWall(input, dt);

    if (state.height === BODY.standHeight && parkour.tryWallRun(input)) {
      this.rising = false;
      return;
    }
    if (velocity.y > -MANTLE.maxFallSpeed && parkour.tryMantle(input)) this.rising = false;
  }

  /** Bends the flight path but never adds speed beyond what was carried in. */
  private steerInAir(input: PlayerInput, dt: number): void {
    const { velocity } = this.state;
    const wish = wishDirection(input);
    if (wish.amount === 0) return;
    const limit = Math.max(MOVE.airMinSpeed, Math.hypot(velocity.x, velocity.z));
    velocity.x += wish.x * MOVE.airAccel * wish.amount * dt;
    velocity.z += wish.z * MOVE.airAccel * wish.amount * dt;
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed > limit) {
      velocity.x *= limit / speed;
      velocity.z *= limit / speed;
    }
  }

  private wallJump(input: PlayerInput): void {
    this.parkour.wallJump(input);
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.rising = false;
  }

  // ----------------------------------------------------------------- helpers

  private advanceStride(dt: number): void {
    const { state } = this;
    const running = (state.mode === 'ground' && state.grounded) || state.mode === 'wallrun' || state.mode === 'crouch';
    const speed = state.horizontalSpeed;
    if (!running || speed < 0.6) return;
    const stride = STRIDE_WALK + (STRIDE_SPRINT - STRIDE_WALK) * smooth01((speed - 3) / 6);
    const before = Math.floor(state.stridePhase / Math.PI);
    state.stridePhase += (speed / stride) * Math.PI * 2 * dt;
    const after = Math.floor(state.stridePhase / Math.PI);
    if (after !== before) this.emit({ type: 'step', foot: after % 2 === 0 ? -1 : 1, speed });
  }

  private setMode(mode: MoveMode): void {
    if (this.state.mode === mode) return;
    this.state.mode = mode;
    this.state.modeTime = 0;
  }

  private readonly emit = (event: PlayerEvent): void => {
    this.events.push(event);
  };
}

function smooth01(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

const wishResult = { x: 0, z: 0, amount: 0 };

/** Movement keys rotated into the world. The result object is reused. */
function wishDirection(input: PlayerInput): { x: number; z: number; amount: number } {
  const length = Math.hypot(input.strafe, input.forward);
  if (length < 0.01) {
    wishResult.x = wishResult.z = wishResult.amount = 0;
    return wishResult;
  }
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  wishResult.x = (input.strafe * cos - input.forward * sin) / length;
  wishResult.z = (-input.strafe * sin - input.forward * cos) / length;
  wishResult.amount = Math.min(1, length);
  return wishResult;
}
