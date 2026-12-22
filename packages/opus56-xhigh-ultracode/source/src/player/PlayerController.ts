import type { CollisionWorld } from '../world/CollisionWorld';
import type { SurfaceKind, Vec3, Zipline } from '../world/types';
import { approach, clamp, lerp, remap01, saturate, smoothstep, wrapAngle } from '../util/math';
import type { MoveInput } from './MoveInput';
import {
  mantlePose,
  ParkourSystem,
  vaultPose,
  type LedgePlan,
  type Obstacle,
  type VaultPlan,
  type ZipContact,
} from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import { TUNING } from './tuning';

export type PlayerStateName = 'ground' | 'air' | 'slide' | 'wallRun' | 'vault' | 'mantle' | 'zip';

/**
 * Things that happen to the runner. Camera, body, audio and HUD all react to the same events.
 * Every ...Start is followed by exactly one ...End, also when the runner is put back to a checkpoint.
 */
export type PlayerEvent =
  | { type: 'jump'; fromSlide: boolean }
  /** Walked up (+) or down (-) a small step; the camera eases the height change. */
  | { type: 'step'; height: number }
  | { type: 'land'; impact: number; surface: SurfaceKind }
  | { type: 'footstep'; foot: 0 | 1; speed: number; surface: SurfaceKind; wall: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: 1 | -1 }
  | { type: 'wallRunEnd' }
  | { type: 'wallJump'; side: 1 | -1 }
  | { type: 'vault'; duration: number }
  | { type: 'mantle'; duration: number; quick: boolean }
  | { type: 'zipStart' }
  | { type: 'zipEnd' };

const BODY = TUNING.body;

/** Distance covered by one step at a given speed; also drives head bob and arm swing. */
export function strideLength(speed: number): number {
  return 0.75 + speed * 0.19;
}

/**
 * The runner. A small state machine on top of PlayerPhysics, advanced in fixed steps.
 *
 *   ground <-> air        running, jumping, falling (with coyote time and jump buffering)
 *   slide                 low, fast, gradually slowing; doubles as crouch when there is no headroom
 *   wallRun               along a wall with reduced gravity, for a limited time per wall
 *   vault / mantle / zip  short guided moves along a path that was checked beforehand
 */
export class PlayerController {
  readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;

  state: PlayerStateName = 'ground';
  /** Seconds since the current state began. */
  stateTime = 0;
  /** Feet position at the previous step, for render interpolation. */
  readonly previousPosition: Vec3 = { x: 0, y: 0, z: 0 };

  /** +1 while running on a wall to the right, -1 on the left, 0 otherwise. */
  wallSide: 0 | 1 | -1 = 0;
  wallNormalX = 0;
  wallNormalZ = 0;
  /** 0..1 progress of the current vault, mantle or zip ride. */
  moveProgress = 0;
  /** Direction the body travels in (unit, horizontal). Stays valid while standing still. */
  headingX = 0;
  headingZ = -1;
  /** Step cycle in steps; the integer part flips the foot. */
  stridePhase = 0;
  sprinting = false;
  crouched = false;
  /** Wish direction from the last step, in view space (for camera roll). */
  strafeInput = 0;

  /** Called for every PlayerEvent. */
  onEvent: (event: PlayerEvent) => void = () => {};

  private coyote = 0;
  private jumpBuffer = 0;
  private crouchBuffer = 0;
  private interactBuffer = 0;
  /** Only a ground jump can be cut short by releasing the key early. */
  private jumpCuttable = false;
  private jumpCut = false;
  private airTime = 0;
  /** In the air on purpose. Someone who merely ran off an edge does not reach for high ledges. */
  private reaching = false;
  /** Slide key pressed since leaving the ground: the player is preparing to land in a slide. */
  private wantsLanding = false;
  private slideCooldown = 0;
  /** Fastest recent horizontal speed; survives the frame in which a wall stops the body. */
  private recentSpeed = 0;

  private wallChain = 0;
  private wallTimeLimit = 0;
  private wallGravity = 0;
  private wallCoyote = 0;
  private lastWallX = 0;
  private lastWallZ = 0;
  private lastWallOffset = 0;
  private hasLastWall = false;
  private wallRegrab = 0;

  private vaultPlan: VaultPlan | null = null;
  private ledgePlan: LedgePlan | null = null;
  /** Rising speed when a mantle began, so the way up continues the jump. */
  private mantleLift = 0;
  private guidedSpeed = 0;
  private guidedDuration = 0;

  private zip: ZipContact | null = null;
  private readonly zipOffset: Vec3 = { x: 0, y: 0, z: 0 };
  private zipSettle = 0;
  private zipCooldown = 0;

  constructor(world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, ziplines);
  }

  get position(): Vec3 {
    return this.physics.position;
  }

  get velocity(): Vec3 {
    return this.physics.velocity;
  }

  get speed(): number {
    return this.physics.horizontalSpeed;
  }

  get grounded(): boolean {
    return this.state === 'ground' || this.state === 'slide';
  }

  /** Puts the runner somewhere with all movement state cleared. */
  respawn(at: Vec3, yaw: number): void {
    this.physics.teleport(at.x, at.y, at.z);
    Object.assign(this.previousPosition, this.physics.position);
    this.setState('ground');
    this.physics.grounded = true;
    this.wallSide = 0;
    this.moveProgress = 0;
    this.headingX = -Math.sin(yaw);
    this.headingZ = -Math.cos(yaw);
    this.stridePhase = 0;
    this.sprinting = this.crouched = false;
    this.strafeInput = 0;
    this.coyote = this.jumpBuffer = this.crouchBuffer = this.interactBuffer = 0;
    this.clearJumpCut();
    this.airTime = this.slideCooldown = this.recentSpeed = 0;
    this.wantsLanding = this.reaching = false;
    this.wallChain = 0;
    this.wallCoyote = this.wallRegrab = 0;
    this.hasLastWall = false;
    this.vaultPlan = null;
    this.ledgePlan = null;
    this.zip = null;
    this.zipCooldown = 0;
  }

  /** What the runner would have to do to get past the thing right in front of him, if there is one. */
  obstacleAhead(): Obstacle | null {
    if (!this.physics.grounded) return null;
    return this.parkour.obstacleAhead(this.position, this.headingX, this.headingZ);
  }

  /** Advances the simulation by one fixed step. */
  step(dt: number, input: MoveInput): void {
    Object.assign(this.previousPosition, this.physics.position);
    this.stateTime += dt;
    this.updateTimers(dt, input);
    this.strafeInput = input.strafe;

    switch (this.state) {
      case 'ground':
        this.stepGround(dt, input);
        break;
      case 'air':
        this.stepAir(dt, input);
        break;
      case 'slide':
        this.stepSlide(dt, input);
        break;
      case 'wallRun':
        this.stepWallRun(dt, input);
        break;
      case 'vault':
        this.stepVault(dt);
        break;
      case 'mantle':
        this.stepMantle(dt, input);
        break;
      case 'zip':
        this.stepZip(dt);
        break;
    }

    if (Math.abs(this.physics.stepOffset) > 0.01) {
      this.onEvent({ type: 'step', height: this.physics.stepOffset });
      this.physics.stepOffset = 0;
    }

    const speed = this.speed;
    this.recentSpeed = Math.max(speed, this.recentSpeed - 26 * dt);
    if (speed > 0.6) {
      this.headingX = this.velocity.x / speed;
      this.headingZ = this.velocity.z / speed;
    }
  }

  private updateTimers(dt: number, input: MoveInput): void {
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.wallRegrab = Math.max(0, this.wallRegrab - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    // A jump pressed during a vault or mantle waits for the end of the move.
    const guided = this.state === 'vault' || this.state === 'mantle';
    if (input.jumpPressed) this.jumpBuffer = TUNING.jump.bufferTime;
    else if (!guided) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.crouchBuffer = input.crouchPressed ? TUNING.slide.bufferTime : Math.max(0, this.crouchBuffer - dt);
    this.interactBuffer = input.interactPressed
      ? TUNING.vault.bufferTime
      : Math.max(0, this.interactBuffer - dt);
  }

  private setState(state: PlayerStateName): void {
    const left = this.state;
    this.state = state;
    this.stateTime = 0;
    if (left === state) return;
    if (left === 'slide') this.onEvent({ type: 'slideEnd' });
    else if (left === 'wallRun') this.onEvent({ type: 'wallRunEnd' });
    else if (left === 'zip') this.onEvent({ type: 'zipEnd' });
  }

  // ------------------------------------------------------------------ ground

  private stepGround(dt: number, input: MoveInput): void {
    const body = this.physics;
    if (this.tryZip(input) || this.tryVault(input)) return;

    // Slide: a fresh key press, or the key still held from the air when landing.
    const wantsSlide = this.crouchBuffer > 0 || (input.crouchHeld && this.stateTime < 0.06);
    if (!this.crouched && wantsSlide && this.speed >= TUNING.slide.minEntrySpeed) {
      this.startSlide();
      this.stepSlide(dt, input);
      return;
    }

    this.updateCrouch(input.crouchHeld);
    this.accelerateOnGround(dt, input);
    this.slipPastCorners(dt, input, BODY.stepHeight);
    if (this.tryGroundJump()) {
      body.move(dt, false);
      this.setState('air');
      return;
    }

    body.move(dt, true);
    this.advanceStride(dt);
    if (!body.grounded) this.walkOffEdge();
    else if (body.hitWall) this.tryStumble(input);
  }

  private updateCrouch(wanted: boolean): void {
    const body = this.physics;
    if (wanted) this.crouched = true;
    else if (this.crouched && body.hasHeadroom()) this.crouched = false;
    body.height = this.crouched ? BODY.slideHeight : BODY.standHeight;
  }

  private accelerateOnGround(dt: number, input: MoveInput): void {
    const cfg = TUNING.ground;
    const body = this.physics;
    const v = this.velocity;
    const speed = this.speed;
    const wish = wishDirection(input);
    this.sprinting = input.sprint && input.forward > 0 && !this.crouched;

    if (wish.length === 0) {
      const next = Math.max(0, speed - cfg.stopFriction * dt);
      const k = speed > 0 ? next / speed : 0;
      v.x *= k;
      v.z *= k;
      return;
    }

    let target: number = this.crouched ? cfg.crouchSpeed : this.sprinting ? cfg.sprintSpeed : cfg.runSpeed;
    if (input.forward < 0) target *= cfg.backFactor;
    else if (input.forward === 0) target *= cfg.strafeFactor;

    // Brushing along a wall is free, but pushing straight into it must not turn into sliding sideways.
    const into = body.hitWall ? -(wish.x * body.wallNormalX + wish.z * body.wallNormalZ) : 0;
    const scraping = into > cfg.scrapeFree;
    if (into > 0) {
      const along = Math.sqrt(Math.max(0, 1 - into * into));
      if (scraping) target *= lerp(1, along, smoothstep(into, cfg.scrapeFree, 1));
      if (along > 0.01) {
        wish.x = (wish.x + body.wallNormalX * into) / along;
        wish.z = (wish.z + body.wallNormalZ * into) / along;
      }
    }

    const dot = speed > 0.01 ? (v.x * wish.x + v.z * wish.z) / speed : 1;
    if (dot < -0.15) {
      // Reversing: brake hard first, then accelerate the other way.
      const k = Math.max(0, speed - cfg.brake * dt) / speed;
      v.x = v.x * k + wish.x * cfg.accelLow * 0.5 * dt;
      v.z = v.z * k + wish.z * cfg.accelLow * 0.5 * dt;
      return;
    }

    let next: number;
    if (speed < target) {
      const accel = lerp(cfg.accelLow, cfg.accelHigh, smoothstep(speed, cfg.accelKnee - 1.6, cfg.accelKnee));
      next = Math.min(target, speed + accel * dt);
    } else {
      // Keep momentum above the running speed for a while, but drop quickly if sprint was released.
      const friction = this.sprinting && !scraping ? cfg.overspeedFriction : cfg.overspeedFriction * 4;
      next = Math.max(target, speed - friction * dt);
    }

    // Turn the velocity towards the wish direction instead of adding vectors: speed survives corners.
    const from = speed > 0.3 ? Math.atan2(v.x, v.z) : Math.atan2(wish.x, wish.z);
    const delta = wrapAngle(Math.atan2(wish.x, wish.z) - from);
    const rate = lerp(cfg.turnRateLow, cfg.turnRateHigh, remap01(speed, 3, cfg.sprintSpeed));
    const angle = from + clamp(delta, -rate * dt, rate * dt);
    // Sharp corners cost a little speed.
    if (speed > cfg.accelKnee) next -= Math.max(0, Math.abs(delta) - 0.5) * 9 * dt;
    v.x = Math.sin(angle) * next;
    v.z = Math.cos(angle) * next;
    if (into > 0) {
      // Keep leaning on the wall, so the contact is still known in the next step.
      v.x -= body.wallNormalX * 0.3;
      v.z -= body.wallNormalZ * 0.3;
    }
  }

  /**
   * Runners cannot see how wide they are. Instead of stopping dead when a shoulder catches a corner by a
   * hand's breadth, the body moves aside while speed and direction stay as they are.
   */
  private slipPastCorners(dt: number, input: MoveInput, clearance: number): void {
    const cfg = TUNING.slip;
    const { hitWall, wallNormalX, wallNormalZ } = this.physics;
    let { x, z } = this.velocity;
    if (hitWall) {
      // Leaning on a wall is no reason to move away from it: only look along it.
      const into = Math.min(0, x * wallNormalX + z * wallNormalZ);
      x -= wallNormalX * into;
      z -= wallNormalZ * into;
    }
    const speed = Math.hypot(x, z);
    if (speed < cfg.minSpeed || input.forward <= 0) return;
    const dirX = x / speed;
    const dirZ = z / speed;
    const shift = this.parkour.findSlip(this.position, dirX, dirZ, speed * cfg.lookAhead, clearance);
    if (shift === 0) return;
    const amount = clamp(shift, -cfg.speed * dt, cfg.speed * dt);
    this.position.x -= dirZ * amount;
    this.position.z += dirX * amount;
  }

  private tryGroundJump(fromSlide = false): boolean {
    if (this.jumpBuffer <= 0) return false;
    // Without headroom the press stays buffered until the runner is clear of the obstacle.
    if (!this.physics.hasHeadroom()) {
      this.jumpBuffer = Math.max(this.jumpBuffer, 0.05);
      return false;
    }
    this.launch(fromSlide);
    return true;
  }

  private launch(fromSlide: boolean): void {
    const body = this.physics;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.jumpCut = false;
    this.jumpCuttable = true;
    this.airTime = 0;
    this.wantsLanding = false;
    this.reaching = true;
    this.crouched = false;
    body.height = BODY.standHeight;
    // groundRise still holds the slope of the ramp during coyote time.
    body.velocity.y = TUNING.jump.speed + Math.max(0, body.groundRise) * TUNING.jump.rampCarry;
    this.onEvent({ type: 'jump', fromSlide });
  }

  private clearJumpCut(): void {
    this.jumpCut = this.jumpCuttable = false;
  }

  private walkOffEdge(): void {
    const body = this.physics;
    this.coyote = TUNING.jump.coyoteTime;
    this.airTime = 0;
    this.wantsLanding = this.reaching = false;
    this.clearJumpCut();
    // Running off the high end of a ramp keeps the upward motion.
    if (body.groundRise > 0) body.velocity.y = Math.max(body.velocity.y, body.groundRise);
    this.setState('air');
  }

  private advanceStride(dt: number, wall = false): void {
    const speed = this.speed;
    if (speed < 0.5) return;
    const before = Math.floor(this.stridePhase);
    this.stridePhase += (speed * dt) / strideLength(speed);
    const after = Math.floor(this.stridePhase);
    if (after !== before && !this.crouched) {
      this.onEvent({
        type: 'footstep',
        foot: (after & 1) as 0 | 1,
        speed,
        surface: wall ? 'concrete' : this.physics.groundSurface,
        wall,
      });
    }
  }

  // --------------------------------------------------------------------- air

  private stepAir(dt: number, input: MoveInput): void {
    const body = this.physics;
    const v = this.velocity;
    this.airTime += dt;
    if (input.crouchPressed) this.wantsLanding = true;
    else if (!input.crouchHeld) this.wantsLanding = false;
    // Too late for the jump, but the hands still go up.
    if (input.jumpPressed) this.reaching = true;

    if (this.crouched && body.hasHeadroom()) this.crouched = false;
    body.height = this.crouched ? BODY.slideHeight : BODY.standHeight;

    // Coyote time: the jump still counts just after leaving the edge.
    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && body.hasHeadroom()) this.launch(false);
      else if (this.wallCoyote > 0) this.wallJump(input, this.lastWallX, this.lastWallZ, this.wallSideMemory);
    }

    if (this.tryZip(input) || this.tryVault(input) || this.tryMantle(input) || this.tryWallRun(dt, input)) return;

    this.steerInAir(dt, input);
    // Ledges within reach are climbed, so only taller things are worth avoiding.
    this.slipPastCorners(dt, input, this.ledgeLimit);

    if (this.jumpCuttable && !input.jumpHeld) this.jumpCut = true;
    let gravity: number = TUNING.air.gravityDown;
    if (v.y > 0) gravity = this.jumpCut ? TUNING.air.jumpCutGravity : TUNING.air.gravityUp;
    v.y = Math.max(-TUNING.air.terminalSpeed, v.y - gravity * dt);

    body.move(dt, false);
    if (body.grounded) this.land(input);
  }

  private steerInAir(dt: number, input: MoveInput): void {
    const cfg = TUNING.air;
    const v = this.velocity;
    const wish = wishDirection(input);
    if (wish.length === 0) return;
    const before = this.speed;
    v.x += wish.x * cfg.steerAccel * dt;
    v.z += wish.z * cfg.steerAccel * dt;
    // Steering redirects a jump but never makes it faster than it already was.
    const limit = Math.max(before, cfg.steerSpeedCap);
    const after = this.speed;
    if (after > limit) {
      v.x *= limit / after;
      v.z *= limit / after;
    }
  }

  private land(input: MoveInput): void {
    const body = this.physics;
    const impact = body.landingSpeed;
    this.onEvent({ type: 'land', impact, surface: body.groundSurface });
    this.refreshAirMoves();

    const sliding = (input.crouchHeld || this.crouchBuffer > 0) && this.speed >= TUNING.slide.minEntrySpeed;
    if (sliding) {
      this.startSlide();
      return;
    }
    // Hard landings scrub speed; sliding out of the landing (above) avoids that.
    const scrub = remap01(impact, TUNING.land.softImpact, TUNING.land.hardImpact) * TUNING.land.maxScrub;
    body.velocity.x *= 1 - scrub;
    body.velocity.z *= 1 - scrub;
    this.setState('ground');
  }

  /** Touching solid ground makes every wall available again. */
  private refreshAirMoves(): void {
    this.wallChain = 0;
    this.hasLastWall = false;
    this.wallCoyote = 0;
  }

  // ------------------------------------------------------------------- slide

  private startSlide(): void {
    const cfg = TUNING.slide;
    const v = this.velocity;
    const speed = this.speed;
    if (this.slideCooldown <= 0 && speed > 0) {
      const boosted = Math.max(speed, Math.min(speed + cfg.boost, cfg.boostCap));
      v.x *= boosted / speed;
      v.z *= boosted / speed;
    }
    this.slideCooldown = cfg.boostCooldown;
    this.crouchBuffer = 0;
    this.crouched = true;
    this.sprinting = false;
    this.physics.height = BODY.slideHeight;
    this.setState('slide');
    this.onEvent({ type: 'slideStart' });
  }

  private stepSlide(dt: number, input: MoveInput): void {
    const cfg = TUNING.slide;
    const body = this.physics;
    const v = this.velocity;

    if (this.tryGroundJump(true)) {
      body.move(dt, false);
      this.setState('air');
      return;
    }

    const headroom = body.hasHeadroom();
    if (headroom && this.tryVault(input)) return;
    const speed = this.speed;
    const friction = lerp(cfg.frictionStart, cfg.frictionEnd, saturate(this.stateTime / cfg.frictionRamp));
    // Slopes help or hinder the slide.
    const slopePush = speed > 0.1 ? (-(body.groundSlopeX * v.x + body.groundSlopeZ * v.z) / speed) * 16 : 0;
    let next = Math.max(0, speed - (friction - slopePush) * dt);
    if (!headroom) next = Math.max(next, Math.min(cfg.tunnelSpeed, speed + 20 * dt));

    // Limited steering: the slide can be aimed, not turned on the spot.
    const wish = wishDirection(input);
    let angle = speed > 0.1 ? Math.atan2(v.x, v.z) : Math.atan2(this.headingX, this.headingZ);
    if (wish.length > 0) {
      const delta = wrapAngle(Math.atan2(wish.x, wish.z) - angle);
      if (Math.abs(delta) < 2.2) angle += clamp(delta, -cfg.steerRate * dt, cfg.steerRate * dt);
    }
    v.x = Math.sin(angle) * next;
    v.z = Math.cos(angle) * next;

    body.move(dt, true);

    if (!body.grounded) {
      this.walkOffEdge();
      return;
    }

    const released = !input.crouchHeld && this.stateTime >= cfg.minDuration;
    const tooSlow = this.speed < cfg.endSpeed;
    const blocked = body.hitWall && this.speed < 1.2;
    if ((released && headroom && body.hasHeadroom()) || (tooSlow && body.hasHeadroom()) || blocked) {
      // Still holding the key keeps the runner crouched; otherwise stand up as soon as there is room.
      this.setState('ground');
      this.stateTime = 1;
      this.updateCrouch(input.crouchHeld);
    }
  }

  // ---------------------------------------------------------------- wall run

  private wallSideMemory: 1 | -1 = 1;

  private tryWallRun(dt: number, input: MoveInput): boolean {
    const cfg = TUNING.wallRun;
    const v = this.velocity;
    const speed = this.speed;
    const wish = wishDirection(input);
    // Holding the slide key from a slide jump is fine; pressing it in the air means "I want to land".
    if (this.airTime < cfg.minAirTime || input.forward < 0 || wish.length === 0 || this.wantsLanding) return false;
    if (speed < cfg.minSpeed || this.wallRegrab > 0 || this.wallChain >= cfg.maxChain) return false;
    if (v.y < -cfg.maxFall) return false;

    const wall = this.parkour.findWall(this.position, v.x / speed, v.z / speed);
    if (!wall) return false;
    const into = -(v.x * wall.nx + v.z * wall.nz) / speed;
    if (into > cfg.maxApproach) return false;
    // Merely passing by? Then the wall has to be closer than when the player steers towards it.
    const steering = -(wish.x * wall.nx + wish.z * wall.nz);
    const { guide } = wall.collider;
    if (!guide && into < 0.03 && steering < 0.03 && wall.distance > cfg.reachParallel) return false;
    if (this.isLastWall(wall.nx, wall.nz)) return false;

    // The runner has to look roughly along the wall. This also keeps him from being carried off course
    // by a wall that lies across the route.
    let tx = -wall.nz;
    let tz = wall.nx;
    if (tx * v.x + tz * v.z < 0) {
      tx = -tx;
      tz = -tz;
    }
    const lookX = -Math.sin(input.yaw);
    const lookZ = -Math.cos(input.yaw);
    if (lookX * tx + lookZ * tz < cfg.minLookAlong) return false;
    if (wall.distance > cfg.reachToward) {
      // Steering away from the panel says no to it.
      if (steering > -0.2) this.driftTowards(wall.nx, wall.nz, dt);
      return false;
    }

    // Commit.
    this.wallNormalX = wall.nx;
    this.wallNormalZ = wall.nz;
    // Right of the travel direction is (-tz, tx): the wall is on the right if its normal points left.
    this.wallSide = -tz * wall.nx + tx * wall.nz < 0 ? 1 : -1;
    this.wallSideMemory = this.wallSide;
    const chain = this.wallChain++;
    this.wallTimeLimit = cfg.maxDuration * Math.pow(cfg.chainDurationFactor, chain);
    const lift = cfg.entryLift * Math.pow(cfg.chainLiftFactor, chain);
    // Rising jumps are caught early, falling ones are cushioned rather than cancelled.
    if (v.y > lift) v.y = lift + (v.y - lift) * 0.35;
    else v.y = lift + Math.min(0, v.y + cfg.caughtFall) * 0.55;
    this.wallGravity = cfg.gravity;
    // Glancing contact should not cost momentum: keep the full speed, redirected along the wall.
    const along = Math.max(tx * v.x + tz * v.z, speed * 0.94);
    v.x = tx * along;
    v.z = tz * along;
    this.crouched = false;
    this.reaching = true;
    this.clearJumpCut();
    this.setState('wallRun');
    this.onEvent({ type: 'wallRunStart', side: this.wallSide });
    return true;
  }

  /** Bends the path of a runner who flies past a panel towards it. The speed stays the same. */
  private driftTowards(nx: number, nz: number, dt: number): void {
    const { guideSpeed, guideAccel, guideSlope } = TUNING.wallRun;
    const v = this.velocity;
    const { speed } = this;
    const closing = -(v.x * nx + v.z * nz);
    // Any steeper and the runner would hit the panel instead of catching it.
    const push = Math.min(guideAccel * dt, Math.min(guideSpeed, guideSlope * speed) - closing);
    if (push <= 0) return;
    const x = v.x - nx * push;
    const z = v.z - nz * push;
    const keep = speed / Math.hypot(x, z);
    v.x = x * keep;
    v.z = z * keep;
  }

  /** True for the wall plane that was used last, which needs a landing (or another wall) in between. */
  private isLastWall(nx: number, nz: number): boolean {
    if (!this.hasLastWall) return false;
    if (nx * this.lastWallX + nz * this.lastWallZ < 0.97) return false;
    const offset = this.position.x * nx + this.position.z * nz;
    return Math.abs(offset - this.lastWallOffset) < 2.5;
  }

  private rememberWall(): void {
    this.hasLastWall = true;
    this.lastWallX = this.wallNormalX;
    this.lastWallZ = this.wallNormalZ;
    this.lastWallOffset = this.position.x * this.wallNormalX + this.position.z * this.wallNormalZ;
  }

  private stepWallRun(dt: number, input: MoveInput): void {
    const cfg = TUNING.wallRun;
    const body = this.physics;
    const v = this.velocity;
    this.airTime += dt;

    if (this.jumpBuffer > 0) {
      this.rememberWall();
      this.wallJump(input, this.wallNormalX, this.wallNormalZ, this.wallSide as 1 | -1);
      this.endWallRun();
      body.move(dt, false);
      return;
    }

    const wall = this.parkour.followWall(this.position, this.wallNormalX, this.wallNormalZ);
    const tired = this.stateTime >= this.wallTimeLimit;
    const letGo = input.crouchPressed || input.forward < 0;
    if (!wall || tired || letGo) {
      this.rememberWall();
      this.wallCoyote = letGo ? 0 : cfg.coyoteTime;
      if (letGo) {
        v.x += this.wallNormalX * 1.2;
        v.z += this.wallNormalZ * 1.2;
      }
      this.endWallRun();
      return;
    }

    if (wall.nx * this.wallNormalX + wall.nz * this.wallNormalZ < 0.9999) {
      // Slightly bent wall: follow it.
      this.wallNormalX = wall.nx;
      this.wallNormalZ = wall.nz;
    }
    let tx = -this.wallNormalZ;
    let tz = this.wallNormalX;
    if (tx * v.x + tz * v.z < 0) {
      tx = -tx;
      tz = -tz;
    }
    const along = approach(tx * v.x + tz * v.z, cfg.speed, (this.speed > cfg.speed ? 1.5 : cfg.accel) * dt);
    // Hold the body at a constant small distance from the surface.
    const gap = wall.distance - (BODY.radius + 0.06);
    const pull = clamp(gap * 14, -3, 5);
    v.x = tx * along - this.wallNormalX * pull;
    v.z = tz * along - this.wallNormalZ * pull;
    // Grip fades towards the end of the run, so the player feels when it is time to jump.
    const fade = smoothstep(this.stateTime / this.wallTimeLimit, 0.6, 1);
    v.y -= this.wallGravity * (1 + fade * 1.6) * dt;

    body.move(dt, false);
    this.advanceStride(dt, true);
    if (body.grounded) {
      this.endWallRun();
      this.land(input);
      return;
    }
    // Ran into something at the end of the wall.
    if (body.hitWall && this.speed < cfg.minSpeed * 0.7) {
      this.rememberWall();
      this.wallCoyote = cfg.coyoteTime;
      this.endWallRun();
    }
  }

  private endWallRun(): void {
    this.wallSide = 0;
    this.wallRegrab = TUNING.wallRun.regrabDelay;
    this.clearJumpCut();
    this.setState('air');
  }

  private wallJump(input: MoveInput, nx: number, nz: number, side: 1 | -1): void {
    const cfg = TUNING.wallRun;
    const v = this.velocity;
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.reaching = true;
    this.clearJumpCut();

    // Momentum along the wall plus a push off it...
    const intoWall = Math.min(0, v.x * nx + v.z * nz);
    let jx = v.x - nx * intoWall + nx * cfg.jumpAway;
    let jz = v.z - nz * intoWall + nz * cfg.jumpAway;
    const speed = Math.min(Math.hypot(jx, jz), Math.max(this.speed, TUNING.ground.sprintSpeed + 1.2));
    // ...bent towards the look direction if the runner looks away from the wall.
    const lookX = -Math.sin(input.yaw);
    const lookZ = -Math.cos(input.yaw);
    const away = lookX * nx + lookZ * nz;
    const blend = cfg.jumpLookBlend * smoothstep(away, 0, 0.45);
    const inv = 1 / Math.hypot(jx, jz);
    jx = lerp(jx * inv, lookX, blend);
    jz = lerp(jz * inv, lookZ, blend);
    const len = Math.hypot(jx, jz) || 1;
    v.x = (jx / len) * speed;
    v.z = (jz / len) * speed;
    v.y = cfg.jumpUp * Math.pow(cfg.chainJumpFactor, Math.max(0, this.wallChain - 2));
    this.onEvent({ type: 'wallJump', side });
  }

  // ------------------------------------------------------------------- vault

  private tryVault(input: MoveInput): boolean {
    if (this.interactBuffer <= 0 && !input.interactHeld) return false;
    if (input.forward <= 0) return false;
    const wish = wishDirection(input);
    const speed = this.speed;
    // Use the running direction if there is one, otherwise where the player is heading.
    const moving = speed > 2.5 && (this.velocity.x * wish.x + this.velocity.z * wish.z) / speed > 0.6;
    const dirX = moving ? this.velocity.x / speed : wish.x;
    const dirZ = moving ? this.velocity.z / speed : wish.z;
    // Speed lost by bumping into the obstacle a moment ago is given back.
    const exitSpeed = Math.max(speed, this.recentSpeed * 0.95, TUNING.vault.minSpeed);
    const plan = this.parkour.findVault(this.position, dirX, dirZ, speed, exitSpeed);
    if (!plan) return false;
    this.startVault(plan);
    return true;
  }

  /**
   * Nobody stops dead at something knee-high: the runner scrambles over it and loses speed. The way
   * leads square over the thing that was touched, so a run at an angle cannot end beyond a parapet.
   */
  private tryStumble(input: MoveInput): void {
    if (input.forward <= 0 || this.crouched) return;
    const { maxHeight, maxDrop, keep, minSpeed } = TUNING.stumble;
    const { position } = this;
    const dirX = -this.physics.wallNormalX;
    const dirZ = -this.physics.wallNormalZ;
    const wish = wishDirection(input);
    if (wish.x * dirX + wish.z * dirZ < TUNING.vault.minFacing) return;
    const speed = Math.max(minSpeed, this.recentSpeed * keep);
    // Planned as if from a standstill: only what is within arm's reach counts.
    const plan = this.parkour.findVault(position, dirX, dirZ, 0, speed);
    if (!plan || plan.topY - position.y > maxHeight) return;
    const exit = { x: position.x + dirX * plan.length, y: plan.endY, z: position.z + dirZ * plan.length };
    if (this.parkour.hasLanding(exit, maxDrop)) this.startVault(plan);
  }

  private startVault(plan: VaultPlan): void {
    this.interactBuffer = 0;
    this.vaultPlan = plan;
    this.crouched = false;
    this.moveProgress = 0;
    this.physics.height = BODY.slideHeight;
    this.setState('vault');
    this.refreshAirMoves();
    this.onEvent({ type: 'vault', duration: plan.duration });
  }

  private stepVault(dt: number): void {
    const plan = this.vaultPlan!;
    const pose = vaultPose(plan, this.stateTime);
    this.moveBodyTo(
      dt,
      plan.start.x + plan.dirX * pose.distance - plan.dirZ * pose.side,
      pose.y,
      plan.start.z + plan.dirZ * pose.distance + plan.dirX * pose.side,
    );
    this.moveProgress = pose.distance / plan.length;
    if (this.stateTime < plan.duration) return;

    // Carry the speed out of a clean vault, with a small reward.
    const boost = plan.speed >= TUNING.vault.minSpeed ? TUNING.vault.exitBoost : 0;
    const exit = Math.max(plan.speed, Math.min(plan.speed + boost, TUNING.ground.sprintSpeed + 0.8));
    const { velocity } = this;
    velocity.x = plan.dirX * exit;
    velocity.z = plan.dirZ * exit;
    velocity.y = plan.onto ? 0 : -2.8;
    this.vaultPlan = null;
    this.finishGuidedMove(plan.onto);
  }

  /** Moves the body along a planned path. The velocity follows, so camera and sound see real speeds. */
  private moveBodyTo(dt: number, x: number, y: number, z: number): void {
    const { position, velocity } = this;
    velocity.x = (x - position.x) / dt;
    velocity.y = (y - position.y) / dt;
    velocity.z = (z - position.z) / dt;
    position.x = x;
    position.y = y;
    position.z = z;
  }

  /** Common end of vault and mantle: stand up if possible, otherwise stay low. */
  private finishGuidedMove(onGround: boolean): void {
    const body = this.physics;
    this.crouched = !body.hasHeadroom();
    body.height = this.crouched ? BODY.slideHeight : BODY.standHeight;
    body.grounded = onGround;
    body.groundRise = 0;
    this.airTime = 0;
    this.wantsLanding = this.reaching = false;
    this.clearJumpCut();
    this.coyote = TUNING.jump.coyoteTime;
    this.setState(onGround ? 'ground' : 'air');
    if (onGround) this.stateTime = 1;
  }

  // ------------------------------------------------------------------ mantle

  /** Highest ledge the runner currently reaches for, above the feet. */
  private get ledgeLimit(): number {
    return this.reaching ? TUNING.mantle.maxRise : TUNING.mantle.maxRiseUnjumped;
  }

  private tryMantle(input: MoveInput): boolean {
    const cfg = TUNING.mantle;
    const v = this.velocity;
    if (input.forward < 0 || this.airTime < cfg.minAirTime || v.y < -cfg.maxFall) return false;
    const wish = wishDirection(input);
    const speed = this.speed;
    let dirX = wish.x;
    let dirZ = wish.z;
    if (wish.length === 0) {
      // Fingers off the keys in mid-jump still means "I want to get there".
      if (speed < cfg.minDriftSpeed) return false;
      dirX = v.x / speed;
      dirZ = v.z / speed;
    }
    const plan = this.parkour.findLedge(this.position, dirX, dirZ, this.physics.height, this.ledgeLimit);
    if (!plan || this.jumpClears(plan)) return false;

    const quick = plan.rise <= cfg.quickRise;
    this.ledgePlan = plan;
    this.guidedSpeed = this.recentSpeed;
    this.guidedDuration = quick
      ? cfg.quickDuration
      : lerp(cfg.quickDuration, cfg.fullDuration, remap01(plan.rise, cfg.quickRise, cfg.maxRise));
    this.mantleLift = Math.max(0, v.y);
    this.moveProgress = 0;
    this.crouched = false;
    // The jump key has done its job; only a press during the climb asks for another jump.
    this.jumpBuffer = 0;
    this.physics.height = BODY.slideHeight;
    this.setState('mantle');
    this.refreshAirMoves();
    this.onEvent({ type: 'mantle', duration: this.guidedDuration, quick });
    return true;
  }

  /** True if a rising jump gets over the edge by itself, before the body runs into the wall below it. */
  private jumpClears(ledge: LedgePlan): boolean {
    const v = this.velocity;
    if (v.y <= 0) return false;
    const gravity = this.jumpCut ? TUNING.air.jumpCutGravity : TUNING.air.gravityUp;
    const needed = ledge.rise - BODY.airStepHeight * 0.8;
    if ((v.y * v.y) / (2 * gravity) < needed) return false;
    const closing = Math.max(1, v.x * ledge.dirX + v.z * ledge.dirZ);
    const time = ledge.gap / closing;
    return v.y * time - 0.5 * gravity * time * time >= needed;
  }

  private stepMantle(dt: number, input: MoveInput): void {
    const plan = this.ledgePlan!;
    const { start, dirX, dirZ } = plan;
    const t = saturate(this.stateTime / this.guidedDuration);
    this.moveProgress = t;
    const pose = mantlePose(plan, t, this.mantleLift * this.guidedDuration);
    this.moveBodyTo(dt, start.x + dirX * pose.distance, start.y + pose.height, start.z + dirZ * pose.distance);
    if (t < 1) return;

    const cfg = TUNING.mantle;
    const keep = plan.rise <= cfg.quickRise ? cfg.quickKeep : cfg.fullKeep;
    const wish = wishDirection(input);
    const exit = input.forward > 0 ? Math.max(cfg.minExitSpeed, this.guidedSpeed * keep) : 1;
    const { velocity } = this;
    velocity.x = (wish.length > 0 ? wish.x : dirX) * exit;
    velocity.y = 0;
    velocity.z = (wish.length > 0 ? wish.z : dirZ) * exit;
    this.ledgePlan = null;
    this.finishGuidedMove(true);
  }

  // --------------------------------------------------------------------- zip

  private tryZip(input: MoveInput): boolean {
    if (this.zipCooldown > 0) return false;
    // On the ground the cable needs a deliberate E; in the air it is grabbed automatically.
    if (this.physics.grounded && this.interactBuffer <= 0) return false;
    const contact = this.parkour.findZipline(this.position);
    if (!contact) return false;
    const { line, length, along } = contact;
    const dx = (line.to.x - line.from.x) / length;
    const dy = (line.to.y - line.from.y) / length;
    const dz = (line.to.z - line.from.z) / length;
    const v = this.velocity;
    // Facing backwards along the cable? Then the player probably does not want to ride it.
    if (-Math.sin(input.yaw) * dx - Math.cos(input.yaw) * dz < 0) return false;

    this.zip = contact;
    this.guidedSpeed = Math.max(TUNING.zip.minSpeed, Math.max(this.recentSpeed * 0.9, v.x * dx + v.z * dz));
    this.zipOffset.x = this.position.x - (line.from.x + dx * along);
    this.zipOffset.y = this.position.y + TUNING.zip.hang - (line.from.y + dy * along);
    this.zipOffset.z = this.position.z - (line.from.z + dz * along);
    this.zipSettle = 0.24 + 0.07 * Math.hypot(this.zipOffset.x, this.zipOffset.y, this.zipOffset.z);
    this.interactBuffer = 0;
    this.crouched = false;
    this.physics.height = BODY.standHeight;
    this.physics.grounded = false;
    this.moveProgress = along / length;
    this.setState('zip');
    this.refreshAirMoves();
    this.onEvent({ type: 'zipStart' });
    return true;
  }

  private stepZip(dt: number): void {
    const contact = this.zip!;
    const { line, length } = contact;
    const dx = (line.to.x - line.from.x) / length;
    const dy = (line.to.y - line.from.y) / length;
    const dz = (line.to.z - line.from.z) / length;
    const cfg = TUNING.zip;
    const { position, velocity } = this;

    this.guidedSpeed = Math.min(cfg.maxSpeed, this.guidedSpeed + cfg.accel * dt);
    contact.along += this.guidedSpeed * dt;
    // The swing onto the cable is eased out over the first moments.
    const settle = 1 - smoothstep(this.stateTime, 0, this.zipSettle);
    const along = Math.min(contact.along, length);
    position.x = line.from.x + dx * along + this.zipOffset.x * settle;
    position.y = line.from.y + dy * along + this.zipOffset.y * settle - cfg.hang;
    position.z = line.from.z + dz * along + this.zipOffset.z * settle;
    velocity.x = dx * this.guidedSpeed;
    velocity.y = dy * this.guidedSpeed;
    velocity.z = dz * this.guidedSpeed;
    this.moveProgress = along / length;

    // Letting go over the street would never be what the player wants.
    const jumped =
      this.jumpBuffer > 0 && this.stateTime > cfg.holdTime && this.parkour.hasLanding(position, cfg.maxDrop);
    if (!jumped && contact.along < length - 1.4) return;

    velocity.x *= cfg.exitKeep;
    velocity.z *= cfg.exitKeep;
    velocity.y = jumped ? 4.5 : -1;
    this.jumpBuffer = 0;
    this.zip = null;
    this.zipCooldown = TUNING.zip.regrabDelay;
    this.airTime = 0;
    this.wantsLanding = false;
    this.reaching = true;
    this.clearJumpCut();
    this.coyote = 0;
    this.setState('air');
  }
}

const wishResult = { x: 0, z: 0, length: 0 };

/** Input rotated into the world. The returned object is shared. */
function wishDirection(input: MoveInput): { x: number; z: number; length: number } {
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  const x = input.strafe * cos - input.forward * sin;
  const z = -input.strafe * sin - input.forward * cos;
  const length = Math.hypot(x, z);
  wishResult.x = length > 0 ? x / length : 0;
  wishResult.z = length > 0 ? z / length : 0;
  wishResult.length = length;
  return wishResult;
}
