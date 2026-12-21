import { Vector3 } from 'three';
import {
  approach,
  clamp,
  easeInOut,
  easeInSine,
  easeOutSine,
  inverseLerp,
  lerp,
  saturate,
  smoothstep,
} from '../core/math.ts';
import type { Collider, CollisionWorld, Surface } from '../world/CollisionWorld.ts';
import { ParkourSystem, type Zipline } from './ParkourSystem.ts';
import { PlayerPhysics } from './PlayerPhysics.ts';
import {
  AIR,
  BODY,
  JUMP,
  LANDING,
  MANTLE,
  MOMENTUM,
  RUN,
  SLIDE,
  VAULT,
  WALL_RUN,
  ZIPLINE,
} from './tuning.ts';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

/** One tick of player intent. "Pressed" flags are true only on the tick a key goes down. */
export interface PlayerInput {
  /** -1 left .. 1 right. */
  strafe: number;
  /** -1 back .. 1 forward. */
  forward: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  /** View direction, in radians around the vertical axis. */
  yaw: number;
}

/** Things that happened, for sound, camera and hints to react to. */
export type PlayerEvent =
  | 'step'
  | 'jump'
  | 'land'
  | 'slide'
  | 'slideEnd'
  | 'vault'
  | 'mantle'
  | 'wallRun'
  | 'wallJump'
  | 'zipline'
  | 'ziplineEnd'
  | 'bump';

export type PlayerEventListener = (event: PlayerEvent, strength: number) => void;

const STEP_LENGTH_WALK = 1.35;
const STEP_LENGTH_SPRINT = 2.15;

/**
 * Turns intent into movement. The controller is a small state machine: every
 * tick exactly one of the update* methods runs, and each may hand over to
 * another state. Physical motion is delegated to PlayerPhysics and all
 * searching to ParkourSystem.
 */
export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;

  state: MoveState = 'ground';
  /** Seconds spent in the current state. */
  stateTime = 0;
  crouched = false;
  sprinting = false;
  /** 0..1, grows while the player keeps moving fast and chains moves. */
  momentum = 0;
  /** Counts footsteps; the fraction is the phase within one step. */
  stride = 0;
  airTime = 0;
  /** Downward speed of the most recent landing. */
  lastImpact = 0;
  /** Surface under the feet or beside the shoulder, for footstep sounds. */
  surface: Surface = 'concrete';

  // Details of the current move, read by the camera and the visible body.
  /** +1 while the wall is on the right, -1 on the left. */
  wallSide = 1;
  readonly wallNormal = new Vector3();
  readonly wallAlong = new Vector3();
  /** 0..1 through a vault or mantle. */
  moveProgress = 0;
  moveDuration = 0;
  readonly handhold = new Vector3();
  readonly moveDirection = new Vector3();
  zipline: Zipline | null = null;
  ziplineSpeed = 0;

  onEvent: PlayerEventListener = () => {};

  private readonly facing = new Vector3(0, 0, -1);
  private readonly wish = new Vector3();
  private wishing = false;

  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private coyote = 0;
  private jumpRising = false;
  private jumpCut = false;
  private slideCooldown = 0;
  private wallCooldown = 0;
  private wallCoyote = 0;
  private wallChain = 0;
  private lastWall: Collider | null = null;
  private zipCooldown = 0;
  private ziplineTravelled = 0;
  private readonly ziplineOffset = new Vector3();
  private readonly ziplineDirection = new Vector3();
  /** Fastest recent planar speed, so a climb can give momentum back. */
  private approachSpeed = 0;

  // A vault or mantle in progress follows a fixed path between two points.
  private readonly pathStart = new Vector3();
  private readonly pathEnd = new Vector3();
  private pathTop = 0;
  private pathMiddle = 0.5;
  private exitSpeed = 0;
  private endsOnGround = true;

  constructor(world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, ziplines);
  }

  /** Puts the player at a spawn point with all movement state cleared. */
  respawn(position: Vector3): void {
    this.body.teleport(position.x, position.y, position.z);
    this.body.grounded = true;
    this.state = 'ground';
    this.stateTime = 0;
    this.crouched = false;
    this.sprinting = false;
    this.momentum = 0;
    this.stride = 0;
    this.airTime = 0;
    this.lastImpact = 0;
    this.moveProgress = 0;
    this.zipline = null;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.coyote = 0;
    this.jumpRising = false;
    this.jumpCut = false;
    this.slideCooldown = 0;
    this.wallCooldown = 0;
    this.wallCoyote = 0;
    this.wallChain = 0;
    this.lastWall = null;
    this.zipCooldown = 0;
    this.approachSpeed = 0;
  }

  /** Current top sprint speed, including the momentum bonus. */
  get topSpeed(): number {
    return RUN.sprintSpeed + RUN.momentumBonus * this.momentum;
  }

  update(dt: number, input: PlayerInput): void {
    this.readIntent(dt, input);
    this.stateTime += dt;
    // Moves that follow a path skip the physics, which would leave this stale.
    this.body.stepDelta = 0;

    switch (this.state) {
      case 'vault':
      case 'mantle':
        this.updatePath(dt, input);
        break;
      case 'zipline':
        this.updateZipline(dt);
        break;
      case 'wallrun':
        this.updateWallRun(dt, input);
        break;
      case 'slide':
        this.updateSlide(dt, input);
        break;
      default:
        this.updateLocomotion(dt, input);
    }

    this.updateMomentum(dt);
    this.updateStride(dt);
  }

  // ---------------------------------------------------------------- intent

  private readIntent(dt: number, input: PlayerInput): void {
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    this.facing.set(-sin, 0, -cos);
    this.wish.set(
      -sin * input.forward + cos * input.strafe,
      0,
      -cos * input.forward - sin * input.strafe,
    );
    this.wishing = this.wish.lengthSq() > 0.001;
    if (this.wishing) this.wish.normalize();

    // Buffers remember a key for a moment, so pressing slightly early works.
    this.jumpBuffer = input.jumpPressed ? JUMP.bufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = input.slidePressed ? SLIDE.bufferTime : Math.max(0, this.slideBuffer - dt);
    this.vaultBuffer = input.vaultPressed ? VAULT.bufferTime : Math.max(0, this.vaultBuffer - dt);

    this.coyote = Math.max(0, this.coyote - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    // Decays over roughly a quarter second: long enough to outlive an impact.
    this.approachSpeed = Math.max(this.body.planarSpeed, this.approachSpeed - 24 * dt);
  }

  private enter(state: MoveState): void {
    this.state = state;
    this.stateTime = 0;
  }

  private gainMomentum(share = 1): void {
    this.momentum = saturate(this.momentum + MOMENTUM.perMove * share);
  }

  // ------------------------------------------------- running and jumping

  private updateLocomotion(dt: number, input: PlayerInput): void {
    const { body } = this;

    if (this.vaultBuffer > 0 && this.tryVault()) return;
    if (this.tryZipline(dt)) return;
    if (!body.grounded) {
      if (this.tryMantle()) return;
      if (this.tryWallRun(input)) return;
    } else {
      if (this.vaultBuffer > 0 && this.tryMantle()) return;
      if (this.slideBuffer > 0 && this.startSlide()) {
        this.updateSlide(dt, input);
        return;
      }
    }

    if (this.jumpBuffer > 0) {
      if (body.grounded && this.jumpWouldClip() && this.tryVault()) return;
      if (body.grounded || this.coyote > 0) this.jump();
      else if (this.wallCoyote > 0) this.wallJump();
    }

    this.updateCrouch(input);
    if (body.grounded) this.accelerateOnGround(dt, input);
    else this.accelerateInAir(dt);
    this.moveBody(dt, input);
  }

  /** Applies gravity, moves the body, and reacts to landing or leaving a floor. */
  private moveBody(dt: number, input: PlayerInput): void {
    const { body } = this;
    const wasGrounded = body.grounded;
    const slope = body.slopeSpeed;

    if (!wasGrounded) {
      this.airTime += dt;
      this.applyGravity(dt, input);
    }
    body.move(dt);
    this.reactToWalls();

    if (body.landed) {
      this.land(input);
    } else if (wasGrounded && !body.grounded) {
      this.coyote = JUMP.coyoteTime;
      this.airTime = 0;
      // Running off the top of a ramp carries some of the climb into the air.
      body.velocity.y = clamp(slope * JUMP.rampLift, 0, JUMP.maxRampLift);
    }
    if (body.grounded && body.ground) this.surface = body.ground.surface;
    if (this.state === 'ground' || this.state === 'air') {
      this.state = body.grounded ? 'ground' : 'air';
    }
  }

  private accelerateOnGround(dt: number, input: PlayerInput): void {
    const { velocity } = this.body;
    let speed = this.body.planarSpeed;
    this.sprinting = input.sprint && input.forward > 0 && !this.crouched;

    if (!this.wishing) {
      this.setPlanarSpeed(Math.max(0, speed - RUN.braking * dt));
      return;
    }

    const top = this.crouched
      ? RUN.crouchSpeed
      : this.sprinting
        ? this.topSpeed
        : RUN.walkSpeed;

    if (speed < 0.4) {
      const nudge = speed + RUN.acceleration * dt;
      velocity.x = this.wish.x * nudge;
      velocity.z = this.wish.z * nudge;
      return;
    }

    let dirX = velocity.x / speed;
    let dirZ = velocity.z / speed;
    const alignment = dirX * this.wish.x + dirZ * this.wish.z;

    if (alignment < -0.25) {
      // Pulling back: brake hard first, then set off in the new direction.
      speed = Math.max(0, speed - RUN.reversing * dt);
    } else {
      // Rotate the velocity instead of rebuilding it: turning keeps momentum.
      const angle = Math.atan2(
        dirZ * this.wish.x - dirX * this.wish.z,
        alignment,
      );
      const rate = lerp(RUN.turnRateSlow, RUN.turnRateFast, saturate(speed / RUN.sprintSpeed));
      const turn = clamp(angle, -rate * dt, rate * dt);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const turnedX = dirX * cos + dirZ * sin;
      dirZ = -dirX * sin + dirZ * cos;
      dirX = turnedX;

      if (speed <= top) {
        // Only a sharp corner costs anything while speed is still building.
        const push = lerp(RUN.acceleration, RUN.accelerationAtTop, saturate(speed / top));
        speed = Math.min(top, speed + push * saturate(alignment + 0.35) * dt);
      } else {
        const drag = this.sprinting ? RUN.overspeedDrag : RUN.braking * 0.5;
        speed = Math.max(top, speed - drag * dt);
      }
    }
    velocity.x = dirX * speed;
    velocity.z = dirZ * speed;
  }

  private accelerateInAir(dt: number): void {
    if (!this.wishing) return;
    const { velocity } = this.body;
    const speed = this.body.planarSpeed;
    const limit = Math.max(speed, AIR.driftSpeed);
    const against = velocity.x * this.wish.x + velocity.z * this.wish.z < -0.1;
    const push = (against ? AIR.braking : AIR.steering) * dt;
    velocity.x += this.wish.x * push;
    velocity.z += this.wish.z * push;
    // Steering bends the path but never adds speed beyond the take-off speed.
    if (this.body.planarSpeed > limit) this.setPlanarSpeed(limit);
  }

  private setPlanarSpeed(speed: number): void {
    const { velocity } = this.body;
    const current = this.body.planarSpeed;
    const scale = current > 1e-4 ? speed / current : 0;
    velocity.x *= scale;
    velocity.z *= scale;
  }

  private applyGravity(dt: number, input: PlayerInput): void {
    const { velocity } = this.body;
    if (this.jumpRising && !input.jumpHeld) this.jumpCut = true;
    if (velocity.y <= 0) this.jumpRising = false;

    let gravity: number = JUMP.gravityFalling;
    if (velocity.y > 0) {
      gravity = this.jumpRising && this.jumpCut ? JUMP.gravityReleased : JUMP.gravityRising;
    }
    velocity.y = Math.max(velocity.y - gravity * dt, -JUMP.terminalSpeed);
  }

  private jump(): void {
    const { body } = this;
    if (!body.hasRoomFor(BODY.standHeight * 0.75)) return;
    const lift = body.grounded ? clamp(body.slopeSpeed * JUMP.rampLift, 0, JUMP.maxRampLift) : 0;
    body.velocity.y = JUMP.speed + lift;
    body.grounded = false;
    body.slopeSpeed = 0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.airTime = 0;
    this.jumpRising = true;
    this.jumpCut = false;
    this.enter('air');
    this.onEvent('jump', saturate(body.planarSpeed / RUN.sprintSpeed));
  }

  private land(input: PlayerInput): void {
    const { body } = this;
    this.lastImpact = body.impactSpeed;
    this.airTime = 0;
    this.wallChain = 0;
    this.lastWall = null;
    this.jumpRising = false;

    const intoSlide = this.slideBuffer > 0 || input.slideHeld;
    if (body.impactSpeed > LANDING.hardSpeed && !intoSlide) {
      const severity = inverseLerp(LANDING.hardSpeed, LANDING.hardSpeed + 9, body.impactSpeed);
      this.setPlanarSpeed(body.planarSpeed * lerp(0.8, LANDING.hardestKeep, severity));
      this.momentum *= 0.5;
    }
    this.onEvent('land', saturate(body.impactSpeed / 22));
    if (intoSlide) this.startSlide();
  }

  private reactToWalls(): void {
    const { body } = this;
    const { blockedSpeed, blockedNormal } = body;
    if (blockedSpeed < 3.5) return;
    // Meeting a ledge the hands can reach is the start of a climb, not a crash.
    const reachable =
      !body.grounded &&
      this.parkour.findLedge(body, -blockedNormal.x, -blockedNormal.z, MANTLE.minHeight);
    if (reachable) return;
    this.momentum *= 0.4;
    this.onEvent('bump', saturate(blockedSpeed / 10));
  }

  private updateCrouch(input: PlayerInput): void {
    const { body } = this;
    const wantsLow = input.slideHeld && body.grounded;
    if (wantsLow) this.crouched = true;
    else if (this.crouched && body.hasRoomFor(BODY.standHeight)) this.crouched = false;
    body.height = this.crouched ? BODY.crouchHeight : BODY.standHeight;
  }

  // --------------------------------------------------------------- sliding

  private startSlide(): boolean {
    const { body } = this;
    const speed = body.planarSpeed;
    if (!body.grounded || speed < SLIDE.minEntrySpeed) return false;
    if (this.slideCooldown <= 0) {
      this.setPlanarSpeed(Math.max(speed, Math.min(speed + SLIDE.boost, SLIDE.maxBoostedSpeed)));
    }
    this.slideCooldown = SLIDE.boostCooldown;
    this.slideBuffer = 0;
    this.crouched = true;
    body.height = BODY.crouchHeight;
    this.enter('slide');
    this.gainMomentum(0.6);
    this.onEvent('slide', saturate(speed / RUN.sprintSpeed));
    return true;
  }

  private updateSlide(dt: number, input: PlayerInput): void {
    const { body } = this;
    const canStand = body.hasRoomFor(BODY.standHeight);

    if (this.jumpBuffer > 0 && canStand) {
      this.leaveSlide(false);
      this.jump();
      this.moveBody(dt, input);
      return;
    }
    if (this.vaultBuffer > 0 && canStand && this.tryVault()) return;

    const { velocity } = body;
    let speed = body.planarSpeed;
    if (speed > 0.1 && this.wishing) {
      // Leaning: the slide can be bent, but not whipped around.
      const angle = Math.atan2(
        velocity.z * this.wish.x - velocity.x * this.wish.z,
        velocity.x * this.wish.x + velocity.z * this.wish.z,
      );
      const turn = clamp(angle, -SLIDE.turnRate * dt, SLIDE.turnRate * dt);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const turnedX = velocity.x * cos + velocity.z * sin;
      velocity.z = -velocity.x * sin + velocity.z * cos;
      velocity.x = turnedX;
    }
    const friction = lerp(
      SLIDE.frictionEarly,
      SLIDE.frictionLate,
      smoothstep(SLIDE.carryTime * 0.6, SLIDE.carryTime * 1.6, this.stateTime),
    );
    // Slopes pull a slide along or hold it back.
    speed = Math.max(0, speed - (friction + body.slopeSpeed * 1.4) * dt);
    this.setPlanarSpeed(speed);

    const released = !input.slideHeld && this.stateTime > SLIDE.minTime;
    if (canStand && (released || speed < SLIDE.exitSpeed)) {
      this.leaveSlide(input.slideHeld);
    } else if (!canStand && speed < SLIDE.crawlSpeed) {
      // Out of speed below a low ceiling: crawl on in the wished direction.
      const heading = this.wishing ? this.wish : this.facing;
      const crawl = this.wishing ? SLIDE.crawlSpeed : approach(speed, 0, 6 * dt);
      velocity.x = heading.x * crawl;
      velocity.z = heading.z * crawl;
    }

    this.moveBody(dt, input);
    if (!body.grounded && this.state === 'slide') this.leaveSlide(false);
  }

  private leaveSlide(stayLow: boolean): void {
    const { body } = this;
    this.crouched = stayLow || !body.hasRoomFor(BODY.standHeight);
    body.height = this.crouched ? BODY.crouchHeight : BODY.standHeight;
    this.enter(body.grounded ? 'ground' : 'air');
    this.onEvent('slideEnd', 0);
  }

  // ---------------------------------------------------------- wall running

  private tryWallRun(input: PlayerInput): boolean {
    const { body, parkour } = this;
    const { velocity } = body;
    const speed = body.planarSpeed;
    if (input.forward <= 0 || speed < WALL_RUN.minSpeed) return false;
    if (this.airTime < WALL_RUN.minAirTime || this.wallCooldown > 0) return false;
    if (this.wallChain >= WALL_RUN.maxChain) return false;
    if (!parkour.findWall(body, velocity.x / speed, velocity.z / speed, null)) return false;

    const { wall } = parkour;
    // One run per wall until the feet touch a floor: no climbing forever.
    if (wall.collider === this.lastWall) return false;
    const alongSpeed = velocity.x * wall.along.x + velocity.z * wall.along.z;
    if (alongSpeed < WALL_RUN.minSpeed) return false;
    // Jumping past a wall should not catch it; steering into it should.
    const intoSpeed = -(velocity.x * wall.normal.x + velocity.z * wall.normal.z);
    const lookingInto = -this.wish.dot(wall.normal);
    if (wall.gap > 0.12 && intoSpeed < 0.7 && lookingInto < 0.12) return false;
    if (this.facing.dot(wall.along) < 0.2) return false;

    this.lastWall = wall.collider;
    this.wallChain++;
    this.wallSide = wall.side;
    this.wallNormal.copy(wall.normal);
    this.wallAlong.copy(wall.along);
    this.surface = wall.collider?.surface ?? 'concrete';
    this.crouched = false;
    body.height = BODY.standHeight;

    const runSpeed = Math.max(alongSpeed, Math.min(speed, WALL_RUN.runSpeed));
    velocity.set(
      wall.along.x * runSpeed,
      clamp(velocity.y * 0.3 + WALL_RUN.entryLift, 0.8, 3.4),
      wall.along.z * runSpeed,
    );
    this.enter('wallrun');
    this.gainMomentum();
    this.onEvent('wallRun', saturate(runSpeed / RUN.sprintSpeed));
    return true;
  }

  private updateWallRun(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;
    const { velocity } = body;

    if (this.jumpBuffer > 0) {
      this.wallJump();
      this.moveBody(dt, input);
      return;
    }

    const onWall = parkour.findWall(body, this.wallAlong.x, this.wallAlong.z, this.wallNormal);
    const finished =
      !onWall ||
      this.stateTime > WALL_RUN.maxTime ||
      input.forward <= 0 ||
      this.slideBuffer > 0 ||
      velocity.dot(this.wallAlong) < WALL_RUN.minSpeed * 0.7;
    if (finished) {
      this.leaveWall();
      this.moveBody(dt, input);
      return;
    }

    let alongSpeed = velocity.dot(this.wallAlong);
    alongSpeed =
      alongSpeed < WALL_RUN.runSpeed
        ? approach(alongSpeed, WALL_RUN.runSpeed, 7 * dt)
        : approach(alongSpeed, WALL_RUN.runSpeed, 1.2 * dt);
    const gravity = lerp(
      WALL_RUN.gravityEarly,
      WALL_RUN.gravityLate,
      smoothstep(WALL_RUN.fadeStart, WALL_RUN.maxTime, this.stateTime),
    );
    // Close the remaining gap to the wall softly, then hold just off it.
    const pull = clamp(parkour.wall.gap - 0.03, -1, 1) * 11;
    velocity.set(
      this.wallAlong.x * alongSpeed - this.wallNormal.x * pull,
      velocity.y - gravity * dt,
      this.wallAlong.z * alongSpeed - this.wallNormal.z * pull,
    );

    this.airTime += dt;
    body.move(dt);
    if (body.landed) {
      this.land(input);
      if (this.state === 'wallrun') this.enter('ground');
    }
  }

  private leaveWall(): void {
    const { velocity } = this.body;
    // A nudge outwards keeps the shoulder from scraping along the wall.
    const along = velocity.dot(this.wallAlong);
    velocity.x = this.wallAlong.x * along + this.wallNormal.x * 0.9;
    velocity.z = this.wallAlong.z * along + this.wallNormal.z * 0.9;
    this.wallCoyote = WALL_RUN.coyoteTime;
    this.wallCooldown = 0.2;
    this.jumpRising = false;
    this.enter('air');
  }

  private wallJump(): void {
    const { body } = this;
    const { velocity } = body;
    const along = Math.max(velocity.dot(this.wallAlong), WALL_RUN.minSpeed);
    let leapX = this.wallAlong.x * along + this.wallNormal.x * WALL_RUN.jumpOut;
    let leapZ = this.wallAlong.z * along + this.wallNormal.z * WALL_RUN.jumpOut;

    // Looking away from the wall aims the leap; looking into it does not.
    const away = this.facing.dot(this.wallNormal);
    if (away > 0) {
      const reach = Math.hypot(leapX, leapZ);
      const aim = Math.min(0.6, away * 1.4);
      leapX = lerp(leapX, this.facing.x * reach, aim);
      leapZ = lerp(leapZ, this.facing.z * reach, aim);
    }
    velocity.set(leapX, WALL_RUN.jumpUp, leapZ);

    body.grounded = false;
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.wallCooldown = 0.18;
    this.airTime = 0;
    // The full leap is always given: cutting it short would only be a trap.
    this.jumpRising = false;
    this.enter('air');
    this.gainMomentum(0.5);
    this.onEvent('wallJump', 1);
  }

  // ----------------------------------------------------- vaults and ledges

  /** True when a jump from here would run into the obstacle ahead. */
  private jumpWouldClip(): boolean {
    const speed = this.body.planarSpeed;
    if (speed < 3 || !this.findVaultAhead()) return false;
    const { vault } = this.parkour;
    const time = Math.max(0, vault.near - BODY.radius) / speed;
    const risen = JUMP.speed * time - 0.5 * JUMP.gravityRising * time * time;
    return risen + BODY.airStepHeight < vault.top - this.body.position.y;
  }

  private findVaultAhead(): boolean {
    const { body } = this;
    const speed = body.planarSpeed;
    let dirX = this.facing.x;
    let dirZ = this.facing.z;
    if (speed > 2) {
      dirX = body.velocity.x / speed;
      dirZ = body.velocity.z / speed;
      if (dirX * this.facing.x + dirZ * this.facing.z < 0.4) return false;
    }
    return this.parkour.findVault(body, dirX, dirZ, speed);
  }

  private tryVault(): boolean {
    if (!this.findVaultAhead()) return false;
    const { body } = this;
    const { vault } = this.parkour;
    const speed = Math.max(body.planarSpeed, VAULT.minSpeed);

    this.pathStart.copy(body.position);
    this.pathEnd.copy(vault.end);
    this.pathTop = vault.top + 0.06;
    this.pathMiddle = vault.middle / vault.length;
    this.moveDuration = vault.length / speed;
    this.exitSpeed = Math.min(speed + VAULT.exitBoost, Math.max(speed, this.topSpeed));
    this.endsOnGround = vault.endsOnGround;
    this.handhold.copy(vault.hand);
    this.moveDirection.copy(vault.direction);
    this.moveProgress = 0;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.crouched = false;
    body.height = BODY.standHeight;
    this.enter('vault');
    this.gainMomentum();
    this.onEvent('vault', saturate(speed / RUN.sprintSpeed));
    return true;
  }

  private tryMantle(): boolean {
    const { body } = this;
    const { velocity, position } = body;
    // Pressed against the wall already: grab at once instead of hanging there.
    if (velocity.y > (body.blockedSpeed > 1 ? 6.5 : 3.2)) return false;
    const pushing = this.wishing || this.approachSpeed > 3;
    if (!pushing) return false;
    const heading = this.wishing ? this.wish : this.facing;
    if (!this.parkour.findLedge(body, heading.x, heading.z, MANTLE.minHeight)) return false;

    const { ledge } = this.parkour;
    // Still rising and about to clear the edge anyway: leave the jump alone.
    const apex = position.y + (Math.max(0, velocity.y) ** 2) / (2 * JUMP.gravityRising);
    if (velocity.y > 0.5 && apex + BODY.airStepHeight >= ledge.top) return false;

    const climb = ledge.top - position.y;
    this.pathStart.copy(position);
    this.pathEnd.copy(ledge.end);
    this.pathTop = ledge.top;
    this.moveDuration = MANTLE.baseTime + MANTLE.timePerMetre * climb;
    this.exitSpeed = Math.max(MANTLE.minExitSpeed, this.approachSpeed * MANTLE.keepSpeed);
    this.endsOnGround = true;
    this.handhold.copy(ledge.edge);
    this.moveDirection.copy(ledge.normal).negate();
    this.moveProgress = 0;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    velocity.set(0, 0, 0);
    this.enter('mantle');
    this.gainMomentum(0.6);
    this.onEvent('mantle', saturate(climb / MANTLE.maxHeight));
    return true;
  }

  /** Follows the path of a vault or mantle that has already been checked. */
  private updatePath(dt: number, input: PlayerInput): void {
    const { body, pathStart, pathEnd } = this;
    const previous = body.position;
    this.moveProgress = Math.min(1, this.moveProgress + dt / this.moveDuration);
    const t = this.moveProgress;

    let across: number;
    let y: number;
    if (this.state === 'vault') {
      // Constant ground speed; only the height follows an arc.
      across = t;
      y =
        t < this.pathMiddle
          ? lerp(pathStart.y, this.pathTop, easeOutSine(t / this.pathMiddle))
          : lerp(this.pathTop, pathEnd.y, easeInSine((t - this.pathMiddle) / (1 - this.pathMiddle)));
    } else {
      // Pull up first, then swing over the edge.
      across = easeInOut(inverseLerp(0.4, 1, t));
      y = lerp(pathStart.y, this.pathTop, easeOutSine(Math.min(1, t / 0.74)));
    }
    const x = lerp(pathStart.x, pathEnd.x, across);
    const z = lerp(pathStart.z, pathEnd.z, across);
    body.velocity.set((x - previous.x) / dt, (y - previous.y) / dt, (z - previous.z) / dt);
    body.position.set(x, y, z);

    if (t < 1) return;
    const keep = this.state === 'vault' || (this.wishing && input.forward >= 0);
    const speed = keep ? this.exitSpeed : 1;
    body.velocity.set(this.moveDirection.x * speed, 0, this.moveDirection.z * speed);
    body.grounded = this.endsOnGround;
    body.slopeSpeed = 0;
    if (!this.endsOnGround) body.velocity.y = -1.5;
    this.airTime = 0;
    this.wallChain = 0;
    this.lastWall = null;
    this.crouched = !body.hasRoomFor(BODY.standHeight);
    body.height = this.crouched ? BODY.crouchHeight : BODY.standHeight;
    this.enter(this.endsOnGround ? 'ground' : 'air');
  }

  // --------------------------------------------------------------- zipline

  private tryZipline(dt: number): boolean {
    const { body, parkour } = this;
    if (this.zipCooldown > 0) return false;
    if (body.grounded && this.vaultBuffer <= 0) return false;
    // From the ground the player reaches up further, because E was deliberate.
    if (!parkour.findZipline(body, body.grounded ? 1.1 : 0.55)) return false;
    const { line, travelled } = parkour.zip;
    if (!line) return false;

    this.zipline = line;
    this.ziplineTravelled = travelled;
    this.ziplineDirection.subVectors(line.end, line.start).normalize();
    const along = body.velocity.dot(this.ziplineDirection);
    this.ziplineSpeed = clamp(along, ZIPLINE.minSpeed, ZIPLINE.maxSpeed);
    this.ziplineOffset
      .copy(this.ziplineDirection)
      .multiplyScalar(travelled)
      .add(line.start)
      .negate()
      .add(body.position);
    this.ziplineOffset.y += ZIPLINE.hangHeight;
    body.grounded = false;
    this.crouched = false;
    body.height = BODY.standHeight;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.enter('zipline');
    this.gainMomentum();
    this.onEvent('zipline', 1);
    this.updateZipline(dt);
    return true;
  }

  private updateZipline(dt: number): void {
    const { body, zipline } = this;
    if (!zipline) return;
    const direction = this.ziplineDirection;
    const length = zipline.start.distanceTo(zipline.end);

    this.ziplineSpeed = Math.min(
      ZIPLINE.maxSpeed,
      this.ziplineSpeed + ZIPLINE.acceleration * dt,
    );
    this.ziplineTravelled += this.ziplineSpeed * dt;
    // The body swings in under the cable instead of snapping to it.
    this.ziplineOffset.multiplyScalar(Math.exp(-9 * dt));

    const { position, velocity } = body;
    position
      .copy(direction)
      .multiplyScalar(this.ziplineTravelled)
      .add(zipline.start)
      .add(this.ziplineOffset);
    position.y -= ZIPLINE.hangHeight;
    velocity.copy(direction).multiplyScalar(this.ziplineSpeed);
    this.airTime += dt;

    if (this.jumpBuffer > 0) this.leaveZipline(ZIPLINE.jumpUp);
    else if (this.slideBuffer > 0 || this.ziplineTravelled > length - 1.4) this.leaveZipline(0);
  }

  private leaveZipline(upSpeed: number): void {
    const { velocity } = this.body;
    const planar = Math.hypot(this.ziplineDirection.x, this.ziplineDirection.z);
    const speed = Math.min(this.ziplineSpeed, 13.5);
    velocity.set(
      (this.ziplineDirection.x / planar) * speed,
      upSpeed > 0 ? upSpeed : -1,
      (this.ziplineDirection.z / planar) * speed,
    );
    this.zipline = null;
    this.zipCooldown = ZIPLINE.cooldown;
    this.jumpBuffer = 0;
    this.airTime = 0;
    this.jumpRising = false;
    this.enter('air');
    this.onEvent('ziplineEnd', 1);
  }

  // ------------------------------------------------- momentum and stride

  private updateMomentum(dt: number): void {
    const speed = this.body.planarSpeed;
    if (this.state === 'mantle') return;
    if (speed >= MOMENTUM.keepSpeed) {
      this.momentum = saturate(this.momentum + MOMENTUM.perSecond * dt);
    } else {
      const slowness = 1 - speed / MOMENTUM.keepSpeed;
      this.momentum = Math.max(0, this.momentum - MOMENTUM.decay * slowness * dt);
    }
  }

  private updateStride(dt: number): void {
    const { body } = this;
    const onFeet = (this.state === 'ground' && body.grounded) || this.state === 'wallrun';
    if (!onFeet) return;
    const speed = this.state === 'wallrun' ? RUN.sprintSpeed : body.planarSpeed;
    if (speed < 0.6) return;
    const length = lerp(
      STEP_LENGTH_WALK,
      STEP_LENGTH_SPRINT,
      inverseLerp(RUN.walkSpeed * 0.7, RUN.sprintSpeed, speed),
    );
    const before = Math.floor(this.stride);
    this.stride += (speed * dt) / length;
    if (Math.floor(this.stride) !== before) {
      this.onEvent('step', saturate(speed / RUN.sprintSpeed));
    }
  }
}
