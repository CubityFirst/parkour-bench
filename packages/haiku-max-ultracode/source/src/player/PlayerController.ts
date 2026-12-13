import {
  CROUCH_HEIGHT,
  EYE_RATIO,
  STAND_HEIGHT,
  createBody,
  hasHeadroom,
  isGrounded,
  moveBody,
  type BodyState,
} from './PlayerPhysics.js';
import {
  MANTLE_DURATION,
  WALL_CONTINUE_MIN_SPEED,
  findLedge,
  findVault,
  findWall,
  mantlePoseAt,
  poseToWorld,
  travelDirection,
  vaultPoseAt,
  wallNormal,
  wallTangent,
  type LedgePlan,
  type TravelDirection,
  type VaultPlan,
  type WallPlan,
} from './ParkourSystem.js';
import type { CollisionWorld, Solid } from '../world/CollisionWorld.js';
import type { CheckpointSpec } from '../world/LevelLayout.js';

// ---- tuning -----------------------------------------------------------------------------
// All values are metres or seconds (or metres per second and per second squared).

export const GRAVITY = 26;
export const TERMINAL_VELOCITY = -42;
export const JUMP_VELOCITY = 8.0;
export const JUMP_HOLD_TIME = 0.18;
export const JUMP_HOLD_GRAVITY_SCALE = 0.6;
export const JUMP_CUT_SCALE = 0.6;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;
export const WALK_SPEED = 6.4;
export const SPRINT_SPEED = 9.8;
export const GROUND_ACCEL = 46;
export const GROUND_FRICTION = 10;
export const TURN_FRICTION = 16;
export const OVERSPEED_DECAY = 3.0;
export const AIR_ACCEL = 5.5;
export const AIR_WISH_CAP = 7.2;
export const AIR_DRAG = 0.04;
export const SLIDE_MIN_SPEED = 5.2;
export const SLIDE_MAX_TIME = 1.6;
export const SLIDE_FRICTION = 0.55;
export const SLIDE_END_SPEED = 2.2;
export const WALL_MAX_TIME = 1.6;
export const WALL_GLIDE_VY = -0.35;
export const WALL_GLIDE_RATE = 12;
export const WALL_TANGENT_DECEL = 0.4;
export const WALL_PUSH = 1.6;
export const WALL_JUMP_PUSH = 6.5;
export const WALL_JUMP_UP = 7.6;
export const WALL_COOLDOWN = 0.15;
export const WALL_START_MAX_FALL = -14;
export const LANDING_STUMBLE_SPEED = 12;
/** Footstep stride in metres, walking and sprinting. */
const STRIDE_WALK = 2.0;
const STRIDE_SPRINT = 2.6;

export type MovementState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Edge and level inputs for one physics tick. */
export interface PlayerInput {
  /** W = +1, S = -1. */
  forward: number;
  /** D = +1, A = -1. */
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'slide' }
  | { type: 'slideEnd' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'wallRun' }
  | { type: 'wallJump' }
  | { type: 'footstep'; sprinting: boolean }
  | { type: 'respawn' };

export const NO_INPUT: PlayerInput = {
  forward: 0,
  strafe: 0,
  sprint: false,
  jumpHeld: false,
  jumpPressed: false,
  slidePressed: false,
  vaultPressed: false,
};

/**
 * Fixed-step player controller. It owns the movement state machine and emits events for the
 * camera, audio and HUD. It has no dependency on three.js or the DOM.
 */
export class PlayerController {
  readonly body: BodyState;
  /** Feet position at the start of the last tick, for render interpolation. */
  prevX = 0;
  prevY = 0;
  prevZ = 0;
  /** View yaw in radians. The game updates it from the mouse. Forward is (-sin yaw, 0, -cos yaw). */
  yaw = -Math.PI / 2;

  state: MovementState = 'ground';
  grounded = false;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumping = false;
  private jumpHoldTime = 0;
  private jumpCut = false;
  private slideTime = 0;
  private wallPlan: WallPlan | null = null;
  private wallLock: Solid | null = null;
  private wallTimer = 0;
  private wallCooldown = 0;
  private vaultPlan: VaultPlan | null = null;
  private vaultTime = 0;
  private mantlePlan: LedgePlan | null = null;
  private mantleTime = 0;
  private kinematicEntrySpeed = 0;
  private stepDistance = 0;
  private events: PlayerEvent[] = [];
  private lastCheckpoint: CheckpointSpec | null = null;

  constructor(private readonly world: CollisionWorld, spawn: { x: number; y: number; z: number; yaw: number }) {
    this.body = createBody(spawn.x, spawn.y, spawn.z);
    this.yaw = spawn.yaw;
    this.prevX = spawn.x;
    this.prevY = spawn.y;
    this.prevZ = spawn.z;
    this.grounded = isGrounded(this.body, world);
  }

  // ---- public queries ---------------------------------------------------------------

  get horizontalSpeed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }

  get eyeHeight(): number {
    return this.body.height * EYE_RATIO;
  }

  get wallNormalX(): number {
    return this.state === 'wallrun' && this.wallPlan ? wallNormal(this.wallPlan)[0] : 0;
  }

  get wallNormalZ(): number {
    return this.state === 'wallrun' && this.wallPlan ? wallNormal(this.wallPlan)[1] : 0;
  }

  /** Progress of the current vault or mantle, 0 to 1, or -1 when not in one. */
  get kinematicProgress(): number {
    if (this.state === 'vault' && this.vaultPlan) return Math.min(1, this.vaultTime / this.vaultPlan.durationSeconds);
    if (this.state === 'mantle') return Math.min(1, this.mantleTime / MANTLE_DURATION);
    return -1;
  }

  get checkpoint(): CheckpointSpec | null {
    return this.lastCheckpoint;
  }

  /** Forward and right unit vectors for the current view yaw. */
  forwardVector(): { x: number; z: number } {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }

  rightVector(): { x: number; z: number } {
    return { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
  }

  drainEvents(): PlayerEvent[] {
    if (this.events.length === 0) return this.events;
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---- lifecycle --------------------------------------------------------------------

  /** Moves the player to a checkpoint and clears all movement state. */
  respawn(checkpoint: CheckpointSpec | null, fallback: { x: number; y: number; z: number; yaw: number }): void {
    const spawn = checkpoint ? checkpoint.spawn : fallback;
    if (checkpoint) this.lastCheckpoint = checkpoint;
    const b = this.body;
    b.x = spawn.x;
    b.y = spawn.y;
    b.z = spawn.z;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.height = STAND_HEIGHT;
    this.yaw = spawn.yaw;
    this.state = 'ground';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.jumpCut = false;
    this.slideTime = 0;
    this.wallPlan = null;
    this.wallLock = null;
    this.wallTimer = 0;
    this.wallCooldown = 0;
    this.vaultPlan = null;
    this.mantlePlan = null;
    this.stepDistance = 0;
    this.grounded = isGrounded(b, this.world);
    this.prevX = b.x;
    this.prevY = b.y;
    this.prevZ = b.z;
    this.events.push({ type: 'respawn' });
  }

  // ---- fixed step -------------------------------------------------------------------

  tick(dt: number, input: PlayerInput): void {
    const b = this.body;
    this.prevX = b.x;
    this.prevY = b.y;
    this.prevZ = b.z;

    if (this.state === 'vault' || this.state === 'mantle') {
      this.advanceKinematic(dt);
      return;
    }

    this.jumpBuffer = input.jumpPressed ? JUMP_BUFFER_TIME : Math.max(0, this.jumpBuffer - dt);
    this.coyote = this.grounded ? COYOTE_TIME : Math.max(0, this.coyote - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);

    // Ground and air transitions based on contact at the end of the previous tick.
    if (this.grounded) {
      if (this.state === 'air' || this.state === 'wallrun') {
        this.state = 'ground';
        this.wallLock = null;
        this.wallPlan = null;
      }
    } else if (this.state === 'ground') {
      this.state = 'air';
    } else if (this.state === 'slide') {
      this.state = 'air';
      this.events.push({ type: 'slideEnd' });
    }

    const speed = this.horizontalSpeed;
    const wish = this.wishDirection(input);

    if (input.vaultPressed && this.tryVaultOrLedge(speed)) {
      this.advanceKinematic(dt);
      return;
    }

    if (!this.grounded && this.state !== 'wallrun' && b.vy < 6) {
      const plan = findLedge(this.world, b, this.moveDirection());
      if (plan) {
        this.beginMantle(plan);
        this.advanceKinematic(dt);
        return;
      }
    }

    if (this.jumpBuffer > 0) {
      if (this.state === 'wallrun') {
        this.wallJump();
      } else if (this.grounded || this.coyote > 0) {
        this.jump();
      }
    }

    if (input.slidePressed && this.state === 'ground' && this.grounded && speed >= SLIDE_MIN_SPEED) {
      this.beginSlide();
    }

    // Variable jump height: releasing the button early cuts the ascent once.
    if (this.jumping) {
      this.jumpHoldTime += dt;
      if (b.vy <= 0) this.jumping = false;
      if (!input.jumpHeld && b.vy > 0 && !this.jumpCut) {
        b.vy *= JUMP_CUT_SCALE;
        this.jumpCut = true;
      }
    }

    if (this.state === 'air' || this.state === 'wallrun') this.updateWallContact();

    switch (this.state) {
      case 'ground':
        this.groundMove(dt, wish, input.sprint);
        break;
      case 'slide':
        this.slideMove(dt);
        break;
      case 'air':
        this.airMove(dt, wish, input.jumpHeld);
        break;
      case 'wallrun':
        this.wallMove(dt);
        break;
      default:
        break;
    }

    const vyBefore = b.vy;
    moveBody(b, this.world, b.vx * dt, b.vy * dt, b.vz * dt);

    const wasGrounded = this.grounded;
    this.grounded = isGrounded(b, this.world);
    if (this.grounded && !wasGrounded) {
      const impact = Math.max(0, -vyBefore);
      this.events.push({ type: 'land', impact });
      this.jumping = false;
      if (impact > LANDING_STUMBLE_SPEED) {
        b.vx *= 0.9;
        b.vz *= 0.9;
      }
    }

    this.updateHeight(dt);
    this.updateFootsteps(dt);
  }

  // ---- movement helpers -------------------------------------------------------------

  private wishDirection(input: PlayerInput): { x: number; z: number } | null {
    const f = this.forwardVector();
    const r = this.rightVector();
    let x = f.x * input.forward + r.x * input.strafe;
    let z = f.z * input.forward + r.z * input.strafe;
    const len = Math.hypot(x, z);
    if (len < 0.01) return null;
    x /= Math.max(1, len);
    z /= Math.max(1, len);
    return { x, z };
  }

  private moveDirection(): TravelDirection {
    return travelDirection(this.body.vx, this.body.vz, this.yaw);
  }

  private jump(): void {
    const b = this.body;
    b.vy = JUMP_VELOCITY;
    this.jumping = true;
    this.jumpHoldTime = 0;
    this.jumpCut = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.grounded = false;
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.state = 'air';
    this.events.push({ type: 'jump' });
  }

  private beginSlide(): void {
    const b = this.body;
    this.state = 'slide';
    this.slideTime = 0;
    b.height = CROUCH_HEIGHT;
    this.events.push({ type: 'slide' });
  }

  private groundMove(dt: number, wish: { x: number; z: number } | null, sprint: boolean): void {
    const b = this.body;
    const target = sprint ? SPRINT_SPEED : WALK_SPEED;
    if (wish) {
      accelerate(b, wish.x, wish.z, target, GROUND_ACCEL, dt);
      // Remove sideways velocity so the player can turn without carrying the old direction.
      const along = b.vx * wish.x + b.vz * wish.z;
      const lateralX = b.vx - wish.x * along;
      const lateralZ = b.vz - wish.z * along;
      const k = Math.min(1, TURN_FRICTION * dt);
      b.vx -= lateralX * k;
      b.vz -= lateralZ * k;
      const speed = this.horizontalSpeed;
      if (speed > target) {
        const newSpeed = Math.max(target, speed - OVERSPEED_DECAY * dt);
        const scale = newSpeed / speed;
        b.vx *= scale;
        b.vz *= scale;
      }
    } else {
      const f = Math.exp(-GROUND_FRICTION * dt);
      b.vx *= f;
      b.vz *= f;
    }
    b.vy = Math.max(TERMINAL_VELOCITY, b.vy - GRAVITY * dt);
  }

  private slideMove(dt: number): void {
    const b = this.body;
    this.slideTime += dt;
    const f = Math.exp(-SLIDE_FRICTION * dt);
    b.vx *= f;
    b.vz *= f;
    b.vy = Math.max(TERMINAL_VELOCITY, b.vy - GRAVITY * dt);
    const standable = hasHeadroom(b, this.world, STAND_HEIGHT);
    let speed = this.horizontalSpeed;
    if (!standable && speed < SLIDE_END_SPEED && speed > 0.01) {
      // Never stall underneath a low beam: keep a minimum push until the body clears it.
      const scale = SLIDE_END_SPEED / speed;
      b.vx *= scale;
      b.vz *= scale;
      speed = SLIDE_END_SPEED;
    }
    if (standable && (speed < SLIDE_END_SPEED || this.slideTime >= SLIDE_MAX_TIME)) {
      this.state = 'ground';
      this.events.push({ type: 'slideEnd' });
    }
  }

  private airMove(dt: number, wish: { x: number; z: number } | null, jumpHeld: boolean): void {
    const b = this.body;
    if (wish) accelerate(b, wish.x, wish.z, AIR_WISH_CAP, AIR_ACCEL, dt);
    const drag = Math.exp(-AIR_DRAG * dt);
    b.vx *= drag;
    b.vz *= drag;
    let gravity = GRAVITY;
    if (this.jumping && jumpHeld && b.vy > 0 && this.jumpHoldTime < JUMP_HOLD_TIME) gravity *= JUMP_HOLD_GRAVITY_SCALE;
    b.vy = Math.max(TERMINAL_VELOCITY, b.vy - gravity * dt);
  }

  private wallMove(dt: number): void {
    const b = this.body;
    const plan = this.wallPlan;
    if (!plan) return;
    const [nx, nz] = wallNormal(plan);
    const [tx, tz] = wallTangent(plan);
    let along = b.vx * tx + b.vz * tz;
    along = Math.max(WALL_CONTINUE_MIN_SPEED, along - WALL_TANGENT_DECEL * dt);
    // A small push into the wall keeps contact, and the solver removes it again every tick.
    b.vx = tx * along - nx * WALL_PUSH;
    b.vz = tz * along - nz * WALL_PUSH;
    const k = 1 - Math.exp(-WALL_GLIDE_RATE * dt);
    b.vy += (WALL_GLIDE_VY - b.vy) * k;
    this.wallTimer -= dt;
  }

  /** Starts, continues or ends a wall run based on what is beside the body right now. */
  private updateWallContact(): void {
    const b = this.body;
    if (this.state === 'wallrun') {
      const plan = findWall(this.world, b, b.vx, b.vz, this.wallLock);
      if (!plan || this.wallTimer <= 0) {
        this.endWallRun();
        return;
      }
      this.wallPlan = plan;
      return;
    }
    if (this.wallCooldown > 0 || b.vy < WALL_START_MAX_FALL) return;
    const plan = findWall(this.world, b, b.vx, b.vz, null);
    if (!plan || plan.wall === this.wallLock) return;
    this.wallPlan = plan;
    this.wallLock = plan.wall;
    this.wallTimer = WALL_MAX_TIME;
    this.state = 'wallrun';
    this.jumping = false;
    this.events.push({ type: 'wallRun' });
  }

  private endWallRun(): void {
    this.state = 'air';
    this.wallPlan = null;
    this.wallCooldown = WALL_COOLDOWN;
  }

  private wallJump(): void {
    const b = this.body;
    const plan = this.wallPlan;
    if (plan) {
      const [nx, nz] = wallNormal(plan);
      const [tx, tz] = wallTangent(plan);
      const along = b.vx * tx + b.vz * tz;
      b.vx = nx * WALL_JUMP_PUSH + tx * along * 0.9;
      b.vz = nz * WALL_JUMP_PUSH + tz * along * 0.9;
    }
    b.vy = WALL_JUMP_UP;
    this.jumping = true;
    this.jumpHoldTime = 0;
    this.jumpCut = false;
    this.jumpBuffer = 0;
    this.grounded = false;
    this.endWallRun();
    this.wallCooldown = 0.25;
    this.events.push({ type: 'wallJump' });
  }

  private tryVaultOrLedge(speed: number): boolean {
    const dir = this.moveDirection();
    const vault = findVault(this.world, this.body, dir, speed);
    if (vault) {
      this.beginVault(vault);
      return true;
    }
    const ledge = findLedge(this.world, this.body, dir);
    if (ledge) {
      this.beginMantle(ledge);
      return true;
    }
    return false;
  }

  private beginVault(plan: VaultPlan): void {
    this.vaultPlan = plan;
    this.vaultTime = 0;
    this.kinematicEntrySpeed = this.horizontalSpeed;
    this.state = 'vault';
    this.wallPlan = null;
    this.jumping = false;
    this.events.push({ type: 'vault' });
  }

  private beginMantle(plan: LedgePlan): void {
    this.mantlePlan = plan;
    this.mantleTime = 0;
    this.kinematicEntrySpeed = this.horizontalSpeed;
    this.state = 'mantle';
    this.wallPlan = null;
    this.jumping = false;
    this.events.push({ type: 'mantle' });
  }

  /** Advances a vault or mantle along its validated path, then hands control back on landing. */
  private advanceKinematic(dt: number): void {
    const b = this.body;
    if (this.state === 'vault' && this.vaultPlan) {
      const plan = this.vaultPlan;
      this.vaultTime += dt;
      const t = Math.min(1, this.vaultTime / plan.durationSeconds);
      const w = poseToWorld(plan.axis, vaultPoseAt(plan, t));
      this.placeKinematic(w.x, w.y, w.z, dt);
      if (t >= 1) {
        const exit = Math.max(WALK_SPEED, this.kinematicEntrySpeed * 0.94);
        this.finishKinematic(plan.axis, plan.sign, exit);
      }
      return;
    }
    if (this.state === 'mantle' && this.mantlePlan) {
      const plan = this.mantlePlan;
      this.mantleTime += dt;
      const t = Math.min(1, this.mantleTime / MANTLE_DURATION);
      const w = poseToWorld(plan.axis, mantlePoseAt(plan, t));
      this.placeKinematic(w.x, w.y, w.z, dt);
      if (t >= 1) {
        const exit = this.kinematicEntrySpeed * 0.5;
        this.finishKinematic(plan.axis, plan.sign, exit);
      }
      return;
    }
    // Defensive: a kinematic state without a plan falls back to the ground.
    b.vy = 0;
    this.state = 'ground';
  }

  private placeKinematic(x: number, y: number, z: number, dt: number): void {
    const b = this.body;
    const inv = dt > 0 ? 1 / dt : 0;
    b.vx = (x - b.x) * inv;
    b.vy = (y - b.y) * inv;
    b.vz = (z - b.z) * inv;
    b.x = x;
    b.y = y;
    b.z = z;
    b.height = STAND_HEIGHT;
  }

  private finishKinematic(axis: 'x' | 'z', sign: 1 | -1, exitSpeed: number): void {
    const b = this.body;
    this.state = 'ground';
    this.vaultPlan = null;
    this.mantlePlan = null;
    this.grounded = true;
    this.coyote = COYOTE_TIME;
    this.wallLock = null;
    b.vx = axis === 'x' ? sign * exitSpeed : 0;
    b.vz = axis === 'z' ? sign * exitSpeed : 0;
    b.vy = 0;
    this.events.push({ type: 'land', impact: 0 });
  }

  private updateHeight(dt: number): void {
    const b = this.body;
    const desired = this.state === 'slide' ? CROUCH_HEIGHT : STAND_HEIGHT;
    if (b.height > desired) {
      b.height = desired;
    } else if (b.height < desired) {
      const grown = Math.min(desired, b.height + 4.5 * dt);
      if (hasHeadroom(b, this.world, grown)) b.height = grown;
    }
  }

  private updateFootsteps(dt: number): void {
    if (!this.grounded || (this.state !== 'ground' && this.state !== 'slide')) {
      this.stepDistance = 0;
      return;
    }
    const speed = this.horizontalSpeed;
    if (speed < 1.5 || this.state === 'slide') return;
    const sprinting = speed > WALK_SPEED + 0.8;
    this.stepDistance += speed * dt;
    const stride = sprinting ? STRIDE_SPRINT : STRIDE_WALK;
    if (this.stepDistance >= stride) {
      this.stepDistance -= stride;
      this.events.push({ type: 'footstep', sprinting });
    }
  }
}

/** Adds speed along the wish direction up to `wishSpeed`, never removing existing momentum. */
function accelerate(b: BodyState, wx: number, wz: number, wishSpeed: number, rate: number, dt: number): void {
  const current = b.vx * wx + b.vz * wz;
  const add = wishSpeed - current;
  if (add <= 0) return;
  const step = Math.min(add, rate * dt);
  b.vx += wx * step;
  b.vz += wz * step;
}
