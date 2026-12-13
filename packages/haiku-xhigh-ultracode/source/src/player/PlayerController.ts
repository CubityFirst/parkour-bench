import type { InputSample, Vec3 } from '../types';
import type { CollisionWorld } from '../world/CollisionWorld';
import {
  AIR_STEER_ACCEL,
  AIR_WISH_SPEED,
  CLIMB_DURATION,
  COYOTE_TIME,
  CROUCH_LERP_SPEED,
  GRAVITY,
  GROUND_ACCEL,
  GROUND_FRICTION,
  JUMP_BUFFER_TIME,
  JUMP_CUT_FACTOR,
  JUMP_VELOCITY,
  MOMENTUM_DECEL,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
  SLIDE_BOOST_SPEED,
  SLIDE_END_SPEED,
  SLIDE_FRICTION,
  SLIDE_MIN_START_SPEED,
  SPRINT_SPEED,
  WALK_SPEED,
  WALL_JUMP_OUT,
  WALL_JUMP_UP,
  WALL_MIN_SPEED,
  WALL_RUN_SPEED,
  WALL_RUN_TIME,
  WALL_VERTICAL_LIMIT,
} from '../config';
import type { Aabb } from '../world/CollisionWorld';
import { Body, PlayerPhysics, createBody } from './PlayerPhysics';
import { ClimbCandidate, ClimbKind, ParkourSystem, WallContact } from './ParkourSystem';

/** Discrete things that happened during the last physics steps; drained by the game each frame. */
export interface MoveEvents {
  jumped: boolean;
  wallJumped: boolean;
  /** Downward speed at touchdown, 0 when no landing happened. */
  landingFallSpeed: number;
  slideStarted: boolean;
  slideEnded: boolean;
  wallRunStarted: boolean;
  climbStarted: ClimbKind | null;
}

interface WallRunState {
  active: boolean;
  boxId: number;
  normal: Vec3;
  tangentSign: number;
  speed: number;
  timer: number;
  side: number; // +1 wall on the player's right, -1 on the left
  usedBoxId: number; // a wall cannot be run twice until the player touches the ground
  cooldown: number;
}

interface ClimbState {
  active: boolean;
  timer: number;
  topY: number;
  dir: Vec3;
  speed: number;
  kind: ClimbKind;
}

function newEvents(): MoveEvents {
  return {
    jumped: false,
    wallJumped: false,
    landingFallSpeed: 0,
    slideStarted: false,
    slideEnded: false,
    wallRunStarted: false,
    climbStarted: null,
  };
}

/**
 * Parkour state machine: grounded running, momentum-preserving jumps, slides,
 * wall runs, and vault/mantle climbs. All movement is decided here in fixed steps;
 * PlayerPhysics performs the collision-resolved integration.
 */
export class PlayerController {
  readonly body: Body;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;

  /** Position at the start of the latest physics step, for render interpolation. */
  readonly prevPos: Vec3;

  sliding = false;
  sprinting = false;
  /** Distance accumulated while grounded, for head bob. */
  stride = 0;

  private yaw = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCutArmed = false;
  private peakFall = 0;
  private wasGrounded = false;
  private wall: WallRunState = {
    active: false, boxId: -1, normal: { x: 0, y: 0, z: 0 }, tangentSign: 1,
    speed: 0, timer: 0, side: 0, usedBoxId: -1, cooldown: 0,
  };
  private climb: ClimbState = {
    active: false, timer: 0, topY: 0, dir: { x: 0, y: 0, z: 0 }, speed: 0, kind: 'vault',
  };
  private events: MoveEvents = newEvents();

  constructor(world: CollisionWorld, spawn: Vec3) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
    this.body = createBody(spawn, PLAYER_STAND_HEIGHT);
    this.prevPos = { ...spawn };
  }

  get isGrounded(): boolean {
    return this.body.grounded;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.body.vel.x, this.body.vel.z);
  }

  /** -1..1 wall side while wall running (0 when not wall running). */
  get wallSide(): number {
    return this.wall.active ? this.wall.side : 0;
  }

  get isWallRunning(): boolean {
    return this.wall.active;
  }

  get isClimbing(): boolean {
    return this.climb.active;
  }

  /** 0..1 progress of the active climb, 0 when not climbing. */
  get climbProgress(): number {
    if (!this.climb.active) return 0;
    return 1 - this.climb.timer / CLIMB_DURATION;
  }

  get climbKind(): ClimbKind | null {
    return this.climb.active ? this.climb.kind : null;
  }

  /** Puts the player at a respawn point with all momentum and move states reset. */
  respawn(pos: Vec3): void {
    const b = this.body;
    b.pos.x = pos.x;
    b.pos.y = pos.y;
    b.pos.z = pos.z;
    b.vel.x = b.vel.y = b.vel.z = 0;
    b.height = PLAYER_STAND_HEIGHT;
    b.grounded = false;
    b.ground = null;
    this.prevPos.x = pos.x;
    this.prevPos.y = pos.y;
    this.prevPos.z = pos.z;
    this.sliding = false;
    this.sprinting = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutArmed = false;
    this.peakFall = 0;
    this.wasGrounded = false;
    this.wall.active = false;
    this.wall.usedBoxId = -1;
    this.wall.cooldown = 0;
    this.climb.active = false;
  }

  /** Returns the events accumulated since the last call and clears them. */
  drainEvents(): MoveEvents {
    const e = this.events;
    this.events = newEvents();
    return e;
  }

  /**
   * One fixed physics step. `yaw` is the camera heading; movement is relative to it.
   */
  update(dt: number, input: InputSample, yaw: number): void {
    const b = this.body;
    this.prevPos.x = b.pos.x;
    this.prevPos.y = b.pos.y;
    this.prevPos.z = b.pos.z;

    // Timers from the previous state.
    this.coyote = b.grounded ? COYOTE_TIME : Math.max(0, this.coyote - dt);
    this.jumpBuffer = input.jumpPressed ? JUMP_BUFFER_TIME : Math.max(0, this.jumpBuffer - dt);
    this.wall.cooldown = Math.max(0, this.wall.cooldown - dt);

    // Wish direction in the horizontal plane, relative to the camera.
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const wx = fwdX * input.forward + rightX * input.strafe;
    const wz = fwdZ * input.forward + rightZ * input.strafe;
    const wl = Math.hypot(wx, wz);
    const wishMag = Math.min(1, wl);
    const wishX = wl > 1e-4 ? wx / wl : 0;
    const wishZ = wl > 1e-4 ? wz / wl : 0;
    const hasWish = wishMag > 0.01;

    this.yaw = yaw;
    const hSpeed = this.horizontalSpeed;
    const moveDir: Vec3 = hSpeed > 1
      ? { x: b.vel.x / hSpeed, y: 0, z: b.vel.z / hSpeed }
      : { x: fwdX, y: 0, z: fwdZ };

    // 1. Climb assist (vault with E, or auto-grab a ledge just above the feet while airborne).
    if (this.climb.active) {
      this.advanceClimb(dt);
    } else {
      this.tryStartClimb(input, moveDir);
    }

    if (!this.climb.active) {
      // 2. Slide state.
      this.updateSlide(input);

      // 3. Wall run start / wall jump.
      const aabb = this.physics.boxFor(b);
      if (this.wall.active && input.jumpPressed) {
        this.wallJump();
      } else if (!this.wall.active && !b.grounded) {
        this.tryStartWall(aabb, hSpeed);
      }

      // 4. Jump (ground, coyote time, or jump out of a slide).
      if (!this.wall.active && this.jumpBuffer > 0 && (b.grounded || this.coyote > 0)) {
        this.doJump();
      }
    }

    // 5. Horizontal velocity for this step.
    this.applyHorizontal(dt, wishX, wishZ, wishMag, hasWish, input);

    // 6. Wall run keeps the body from falling faster than the wall allows.
    if (this.wall.active) {
      b.vel.y = Math.max(b.vel.y, WALL_VERTICAL_LIMIT);
    }

    // 7. Variable jump height: releasing jump while rising cuts the ascent.
    if (this.jumpCutArmed) {
      if (!input.jumpHeld && b.vel.y > 0) {
        b.vel.y *= JUMP_CUT_FACTOR;
        this.jumpCutArmed = false;
      } else if (b.vel.y <= 0) {
        this.jumpCutArmed = false;
      }
    }

    // 8. Integrate with collision.
    const gravityScale = this.climb.active ? 0 : this.wall.active ? 0.22 : 1;
    this.physics.step(b, dt, gravityScale);

    // 9. Post-step bookkeeping.
    this.afterStep(dt);
    this.updateHeight(dt);

    this.sprinting = b.grounded && !this.sliding && input.sprintHeld && input.forward > 0 && this.horizontalSpeed > WALK_SPEED + 0.5;
    if (b.grounded) this.stride += this.horizontalSpeed * dt;
  }

  // ---------------------------------------------------------------------------
  // Climb assist (vault / mantle)
  // ---------------------------------------------------------------------------

  private tryStartClimb(input: InputSample, moveDir: Vec3): void {
    const b = this.body;
    const airborne = !b.grounded;
    if (!input.vaultPressed && !airborne) return;

    const aabb = this.physics.boxFor(b);
    const candidate: ClimbCandidate | null = this.parkour.findClimb(aabb, moveDir, airborne, b.vel.y, input.vaultPressed);
    if (!candidate) return;

    const feet = b.pos.y;
    const requiredVy = Math.sqrt(2 * GRAVITY * Math.max(0.05, candidate.topY - feet + 0.25));
    b.vel.y = Math.max(b.vel.y, requiredVy);
    b.grounded = false;
    this.jumpCutArmed = false;
    this.wall.active = false;
    this.sliding = false;

    const speed = Math.max(this.horizontalSpeed, 6.5);
    this.climb = {
      active: true,
      timer: CLIMB_DURATION,
      topY: candidate.topY,
      dir: { ...moveDir },
      speed,
      kind: candidate.kind,
    };
    this.events.climbStarted = candidate.kind;
  }

  private advanceClimb(dt: number): void {
    const c = this.climb;
    const b = this.body;
    c.timer -= dt;
    const feet = b.pos.y;
    if (feet >= c.topY - 0.02 || c.timer <= 0) {
      c.active = false;
      // Keep the forward momentum, but do not carry an upward overshoot.
      b.vel.y = Math.min(b.vel.y, 1.5);
      return;
    }
    const requiredVy = Math.sqrt(2 * GRAVITY * Math.max(0.05, c.topY - feet + 0.25));
    b.vel.y = Math.max(b.vel.y, requiredVy);
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  private updateSlide(input: InputSample): void {
    const b = this.body;
    if (!this.sliding) {
      if (b.grounded && input.slidePressed && this.horizontalSpeed >= SLIDE_MIN_START_SPEED) {
        this.sliding = true;
        const hs = this.horizontalSpeed;
        if (hs < SLIDE_BOOST_SPEED) {
          const scale = SLIDE_BOOST_SPEED / hs;
          b.vel.x *= scale;
          b.vel.z *= scale;
        }
        this.events.slideStarted = true;
      }
      return;
    }

    if (!b.grounded || this.horizontalSpeed < SLIDE_END_SPEED) {
      this.sliding = false;
      this.events.slideEnded = true;
    }
  }

  // ---------------------------------------------------------------------------
  // Jumping
  // ---------------------------------------------------------------------------

  private doJump(): void {
    const b = this.body;
    b.vel.y = JUMP_VELOCITY;
    b.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutArmed = true;
    this.sliding = false;
    this.events.jumped = true;
  }

  private wallJump(): void {
    const b = this.body;
    const n = this.wall.normal;
    b.vel.x = n.x * WALL_JUMP_OUT;
    b.vel.z = n.z * WALL_JUMP_OUT;
    b.vel.y = WALL_JUMP_UP;
    this.wall.active = false;
    this.wall.cooldown = 0.25;
    this.jumpBuffer = 0;
    this.jumpCutArmed = true;
    this.events.wallJumped = true;
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  private tryStartWall(aabb: Aabb, hSpeed: number): void {
    if (hSpeed < WALL_MIN_SPEED || this.wall.cooldown > 0) return;
    const contact: WallContact | null = this.parkour.findWall(aabb);
    if (!contact || contact.box.id === this.wall.usedBoxId) return;

    const b = this.body;
    const n = contact.normal;
    // Direction along the wall: cross(up, normal), oriented with the current motion.
    const tx = n.z;
    const tz = -n.x;
    const sign = tx * b.vel.x + tz * b.vel.z >= 0 ? 1 : -1;
    // The normal points from the wall to the player, so a wall on the player's right has a
    // normal pointing left (negative dot with the camera's right vector).
    const rightDot = n.x * Math.cos(this.yaw) + n.z * -Math.sin(this.yaw);

    this.wall = {
      active: true,
      boxId: contact.box.id,
      normal: { ...n },
      tangentSign: sign,
      speed: Math.max(hSpeed, WALL_RUN_SPEED),
      timer: WALL_RUN_TIME,
      side: rightDot < 0 ? 1 : -1,
      usedBoxId: contact.box.id,
      cooldown: 0,
    };
    b.vel.y = Math.max(b.vel.y, WALL_VERTICAL_LIMIT);
    this.jumpCutArmed = false;
    this.events.wallRunStarted = true;
  }

  // ---------------------------------------------------------------------------
  // Horizontal motion
  // ---------------------------------------------------------------------------

  private applyHorizontal(dt: number, wishX: number, wishZ: number, wishMag: number, hasWish: boolean, input: InputSample): void {
    const b = this.body;

    if (this.climb.active) {
      b.vel.x = this.climb.dir.x * this.climb.speed;
      b.vel.z = this.climb.dir.z * this.climb.speed;
      return;
    }

    if (this.wall.active) {
      const n = this.wall.normal;
      const tx = n.z * this.wall.tangentSign;
      const tz = -n.x * this.wall.tangentSign;
      this.wall.speed = Math.max(WALL_RUN_SPEED * 0.8, this.wall.speed - 0.6 * dt);
      b.vel.x = tx * this.wall.speed;
      b.vel.z = tz * this.wall.speed;
      return;
    }

    const speed = this.horizontalSpeed;

    if (this.sliding) {
      // Slides keep their direction and bleed speed through friction only.
      if (speed > 0) {
        const newSpeed = Math.max(0, speed - SLIDE_FRICTION * dt);
        const s = newSpeed / speed;
        b.vel.x *= s;
        b.vel.z *= s;
      }
      return;
    }

    if (b.grounded) {
      const maxSpeed = input.sprintHeld && input.forward > 0 ? SPRINT_SPEED : WALK_SPEED;
      if (hasWish) {
        const targetX = wishX * wishMag * maxSpeed;
        const targetZ = wishZ * wishMag * maxSpeed;
        // Above the wish speed (after a slide or sprint) momentum bleeds off slowly.
        const rate = speed > maxSpeed + 0.05 ? MOMENTUM_DECEL : GROUND_ACCEL;
        const maxDelta = rate * dt;
        const dx = targetX - b.vel.x;
        const dz = targetZ - b.vel.z;
        const dl = Math.hypot(dx, dz);
        if (dl <= maxDelta) {
          b.vel.x = targetX;
          b.vel.z = targetZ;
        } else {
          b.vel.x += (dx / dl) * maxDelta;
          b.vel.z += (dz / dl) * maxDelta;
        }
      } else {
        const newSpeed = Math.max(0, speed - GROUND_FRICTION * dt);
        const s = speed > 0 ? newSpeed / speed : 0;
        b.vel.x *= s;
        b.vel.z *= s;
      }
      return;
    }

    // Airborne: limited steering that never removes speed.
    if (hasWish) {
      const along = b.vel.x * wishX + b.vel.z * wishZ;
      const add = AIR_WISH_SPEED - along;
      if (add > 0) {
        const accel = Math.min(add, AIR_STEER_ACCEL * dt * wishMag);
        b.vel.x += wishX * accel;
        b.vel.z += wishZ * accel;
        const newSpeed = this.horizontalSpeed;
        if (newSpeed > speed && newSpeed > 0) {
          const s = speed / newSpeed;
          b.vel.x *= s;
          b.vel.z *= s;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // After the physics step
  // ---------------------------------------------------------------------------

  private afterStep(dt: number): void {
    const b = this.body;
    const grounded = b.grounded;

    if (grounded && !this.wasGrounded) {
      if (this.peakFall > 0) this.events.landingFallSpeed = this.peakFall;
      this.peakFall = 0;
      this.wall.usedBoxId = -1;
    }
    if (!grounded) {
      this.peakFall = Math.max(this.peakFall, -b.vel.y);
    }
    this.wasGrounded = grounded;

    if (this.sliding && !grounded) {
      this.sliding = false;
      this.events.slideEnded = true;
    }

    if (this.wall.active) {
      this.wall.timer -= dt;
      const contact = this.parkour.findWall(this.physics.boxFor(b));
      const n = this.wall.normal;
      const stillTouching = contact !== null && contact.normal.x === n.x && contact.normal.z === n.z;
      if (grounded || this.wall.timer <= 0 || !stillTouching) {
        this.wall.active = false;
        this.wall.cooldown = 0.3;
      }
    }
  }

  /**
   * Smoothly changes the collider height. Lowering is always allowed; standing
   * back up only happens when the space above is clear, so the player never
   * stands into a low obstacle and stays crouched until there is headroom.
   */
  private updateHeight(dt: number): void {
    const b = this.body;
    const target = this.sliding ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT;
    const k = Math.min(1, CROUCH_LERP_SPEED * dt);
    const candidate = b.height + (target - b.height) * k;
    if (candidate <= b.height) {
      b.height = candidate;
    } else if (this.physics.canOccupy(b, candidate)) {
      b.height = candidate;
    }
  }
}
