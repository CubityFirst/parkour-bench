/**
 * PlayerController - the movement state machine.
 *
 * States: ground -> air -> slide -> crouch -> wallrun -> vault -> mantle
 *
 * The controller owns the movement *rules* (acceleration, friction, gravity,
 * jump forgiveness, wall-run limits...) while PlayerPhysics owns collision.
 * Every state change emits an event so the camera, audio and HUD can react
 * without knowing anything about the simulation.
 */

import { CROUCH_HEIGHT, STAND_HEIGHT } from './PlayerPhysics.ts';
import type { PlayerPhysics, PhysicsStepResult, Vec3 } from './PlayerPhysics.ts';
import { ParkourSystem } from './ParkourSystem.ts';
import type { MantlePlan, VaultPlan, WallInfo } from './ParkourSystem.ts';
import type { InputState } from '../game/Input.ts';

export type MoveState = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle';
export type JumpKind = 'ground' | 'slide' | 'wall';

export const MOVE = {
  WALK_SPEED: 5.2,
  SPRINT_SPEED: 9.6,
  GROUND_ACCEL: 60,
  GROUND_DECEL: 12,
  LATERAL_FRICTION: 16,
  OVERSPEED_DRAG: 2.5,
  AIR_ACCEL: 30,
  AIR_WISH_SPEED: 3.6,
  AIR_STEER: 1.3,
  GRAVITY: 24,
  FALL_GRAVITY: 28,
  SHORT_HOP_GRAVITY: 52,
  JUMP_SPEED: 8.2,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.15,
  SLIDE_BOOST: 1.8,
  SLIDE_LANDING_BOOST: 0.9,
  SLIDE_MAX_SPEED: 12.2,
  SLIDE_MIN_START_SPEED: 2.0,
  SLIDE_END_SPEED: 2.6,
  SLIDE_FRICTION: 2.4,
  SLIDE_FRICTION_RAMP: 1.7,
  SLIDE_STEER: 1.2,
  CROUCH_SPEED: 3.0,
  WALLRUN_MIN_SPEED: 5.5,
  WALLRUN_SPEED: 8.8,
  WALLRUN_ACCEL: 14,
  WALLRUN_MAX_SPEED: 11.5,
  WALLRUN_DURATION: 1.6,
  WALLRUN_FLOAT_TIME: 0.35,
  WALLRUN_JUMP_UP: 7.6,
  WALLRUN_JUMP_AWAY: 5.5,
  WALLRUN_STICK: 1.5,
  WALLRUN_REATTACH_DELAY: 0.15,
  VAULT_MIN_SPEED: 5.5,
  MANTLE_COOLDOWN: 0.4,
} as const;

export interface PlayerEvents {
  jumped: JumpKind | null;
  landed: number;
  slideStart: boolean;
  slideEnd: boolean;
  wallrunStart: -1 | 1 | 0;
  wallrunEnd: boolean;
  vaultStart: boolean;
  mantleStart: boolean;
  stepped: number;
  hitCeiling: boolean;
  respawned: boolean;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

function emptyEvents(): PlayerEvents {
  return {
    jumped: null,
    landed: 0,
    slideStart: false,
    slideEnd: false,
    wallrunStart: 0,
    wallrunEnd: false,
    vaultStart: false,
    mantleStart: false,
    stepped: 0,
    hitCeiling: false,
    respawned: false,
  };
}

function smooth(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;

  state: MoveState = 'ground';
  events: PlayerEvents = emptyEvents();

  /** Position at the start of the current step, for render interpolation. */
  readonly prevPos: Vec3 = { x: 0, y: 0, z: 0 };

  // Timers and flags
  coyote = 0;
  jumpBuffer = 0;
  private justJumped = false;
  private jumpKind: JumpKind | null = null;
  private timeSinceJump = 99;
  private slideTime = 0;
  private wallRunTime = 0;
  private wallLock = false;
  wallSide: -1 | 1 = 1;
  private lastWallSide: -1 | 1 = 1;
  private wallReattach = 0;
  private mantleCooldown = 0;

  // Active move plans
  private vault: VaultPlan | null = null;
  private vaultT = 0;
  private vaultSpeed = 0;
  private mantle: MantlePlan | null = null;
  private mantleT = 0;
  wall: WallInfo | null = null;

  constructor(physics: PlayerPhysics) {
    this.physics = physics;
    this.parkour = new ParkourSystem(physics);
  }

  get pos(): Vec3 {
    return this.physics.pos;
  }

  get vel(): Vec3 {
    return this.physics.vel;
  }

  get speed(): number {
    const v = this.vel;
    return Math.hypot(v.x, v.z);
  }

  get sprinting(): boolean {
    return this.state === 'ground' && this.speed > MOVE.WALK_SPEED + 0.5;
  }

  /** Places the player at a spawn point and clears all movement state. */
  respawn(spawn: SpawnPoint): void {
    const p = this.pos;
    p.x = spawn.x;
    p.y = spawn.y + 0.02;
    p.z = spawn.z;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
    this.physics.height = STAND_HEIGHT;
    this.physics.grounded = false;
    this.physics.ground = null;
    this.state = 'ground';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.justJumped = false;
    this.jumpKind = null;
    this.timeSinceJump = 99;
    this.slideTime = 0;
    this.wallRunTime = 0;
    this.wallLock = false;
    this.wallReattach = 0;
    this.mantleCooldown = 0;
    this.vault = null;
    this.mantle = null;
    this.wall = null;
    this.prevPos.x = p.x;
    this.prevPos.y = p.y;
    this.prevPos.z = p.z;
    this.events.respawned = true;
  }

  /** Advances the simulation by one fixed step. */
  step(input: InputState, dt: number): void {
    const p = this.pos;
    this.prevPos.x = p.x;
    this.prevPos.y = p.y;
    this.prevPos.z = p.z;
    this.events = emptyEvents();

    if (input.jumpPressed) this.jumpBuffer = MOVE.JUMP_BUFFER;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.timeSinceJump += dt;
    this.wallReattach = Math.max(0, this.wallReattach - dt);
    this.mantleCooldown = Math.max(0, this.mantleCooldown - dt);

    switch (this.state) {
      case 'ground':
        this.groundMove(input, dt);
        break;
      case 'air':
        this.airMove(input, dt);
        break;
      case 'slide':
        this.slideMove(input, dt);
        break;
      case 'crouch':
        this.crouchMove(input, dt);
        break;
      case 'wallrun':
        this.wallRunMove(input, dt);
        break;
      case 'vault':
        this.vaultMove(dt);
        break;
      case 'mantle':
        this.mantleMove(dt);
        break;
    }

    if (this.state !== 'vault' && this.state !== 'mantle') {
      const res = this.physics.move(dt, this.justJumped);
      this.afterMove(res, input);
    }
    this.justJumped = false;
  }

  // ---------------------------------------------------------------- helpers

  private wishDir(input: InputState): { x: number; z: number } | null {
    const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f === 0 && s === 0) return null;
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    const x = -sin * f + cos * s;
    const z = -cos * f - sin * s;
    const len = Math.hypot(x, z) || 1;
    return { x: x / len, z: z / len };
  }

  private lookDir(yaw: number): { x: number; z: number } {
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }

  private canStand(): boolean {
    return this.physics.overlapAt(this.pos.x, this.pos.y, this.pos.z, STAND_HEIGHT) === null;
  }

  private standUp(): boolean {
    if (!this.canStand()) return false;
    this.physics.height = STAND_HEIGHT;
    return true;
  }

  private doJump(speed: number, kind: JumpKind): void {
    this.vel.y = speed;
    this.justJumped = true;
    this.jumpKind = kind;
    this.timeSinceJump = 0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.state = 'air';
    this.events.jumped = kind;
  }

  private enterSlide(landing: boolean): void {
    const v = this.vel;
    const sp = Math.hypot(v.x, v.z);
    if (sp > 0.01) {
      const boost = landing ? MOVE.SLIDE_LANDING_BOOST : MOVE.SLIDE_BOOST;
      const target = Math.min(MOVE.SLIDE_MAX_SPEED, sp + boost);
      v.x *= target / sp;
      v.z *= target / sp;
    }
    this.physics.height = CROUCH_HEIGHT;
    this.state = 'slide';
    this.slideTime = 0;
    this.events.slideStart = true;
  }

  private endSlide(): void {
    this.events.slideEnd = true;
    if (this.standUp()) {
      this.state = this.physics.grounded ? 'ground' : 'air';
    } else {
      this.state = this.physics.grounded ? 'crouch' : 'air';
    }
  }

  // ---------------------------------------------------------------- states

  private groundMove(input: InputState, dt: number): void {
    const v = this.vel;
    const wish = this.wishDir(input);
    const sprinting = input.sprint && !input.back;
    const target = sprinting ? MOVE.SPRINT_SPEED : MOVE.WALK_SPEED;

    if (wish) {
      const prevSpeed = Math.hypot(v.x, v.z);
      const along = v.x * wish.x + v.z * wish.z;
      const add = Math.min(Math.max(0, target - along), MOVE.GROUND_ACCEL * dt);
      v.x += wish.x * add;
      v.z += wish.z * add;

      // Bleed off velocity perpendicular to the wish direction (smooth turning).
      const along2 = v.x * wish.x + v.z * wish.z;
      const lx = v.x - wish.x * along2;
      const lz = v.z - wish.z * along2;
      const lat = Math.hypot(lx, lz);
      if (lat > 1e-4) {
        const newLat = Math.max(0, lat - MOVE.LATERAL_FRICTION * dt);
        v.x -= (lx / lat) * (lat - newLat);
        v.z -= (lz / lat) * (lat - newLat);
      }

      // Turning sharply must never create speed: cap at max(target, previous speed).
      // Momentum above the target (e.g. after a slide) decays slowly instead of being cut.
      const sp = Math.hypot(v.x, v.z);
      const cap = Math.max(target, prevSpeed);
      const newSp = sp > target ? Math.max(target, Math.min(cap, sp) - MOVE.OVERSPEED_DRAG * dt) : Math.min(cap, sp);
      if (sp > 1e-6 && Math.abs(newSp - sp) > 1e-9) {
        v.x *= newSp / sp;
        v.z *= newSp / sp;
      }
    } else {
      const sp = Math.hypot(v.x, v.z);
      const newSp = sp * Math.exp(-MOVE.GROUND_DECEL * dt);
      if (newSp < 0.05) {
        v.x = 0;
        v.z = 0;
      } else {
        v.x *= newSp / sp;
        v.z *= newSp / sp;
      }
    }

    if (this.jumpBuffer > 0 && (this.physics.grounded || this.coyote > 0)) {
      this.doJump(MOVE.JUMP_SPEED, 'ground');
      return;
    }

    if (input.slidePressed) {
      if (this.speed >= MOVE.SLIDE_MIN_START_SPEED) {
        this.enterSlide(false);
      } else {
        this.physics.height = CROUCH_HEIGHT;
        this.state = 'crouch';
      }
      return;
    }

    // Vaulting is handled in afterMove once the exact position is known.
    v.y = -3; // sticky gravity keeps the solver in contact with the floor
  }

  private airMove(input: InputState, dt: number): void {
    const v = this.vel;
    const wish = this.wishDir(input);
    if (wish) {
      const along = v.x * wish.x + v.z * wish.z;
      const add = Math.min(Math.max(0, MOVE.AIR_WISH_SPEED - along), MOVE.AIR_ACCEL * dt);
      v.x += wish.x * add;
      v.z += wish.z * add;

      // Limited steering: rotate the existing momentum toward the wish direction.
      const sp = Math.hypot(v.x, v.z);
      if (sp > 0.5) {
        const curX = v.x / sp;
        const curZ = v.z / sp;
        const cross = curX * wish.z - curZ * wish.x;
        const dot = Math.min(1, Math.max(-1, curX * wish.x + curZ * wish.z));
        const angle = Math.atan2(cross, dot);
        if (Math.abs(angle) > 1e-4 && Math.abs(angle) < Math.PI * 0.55) {
          const turn = Math.sign(angle) * Math.min(Math.abs(angle), MOVE.AIR_STEER * dt);
          const c = Math.cos(turn);
          const s = Math.sin(turn);
          const nx = curX * c - curZ * s;
          const nz = curX * s + curZ * c;
          v.x = nx * sp;
          v.z = nz * sp;
        }
      }
    }

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.doJump(MOVE.JUMP_SPEED, 'ground');
      return;
    }

    const rising = v.y > 0;
    const held = input.jumpHeld && this.jumpKind === 'ground';
    const g = rising ? (held ? MOVE.GRAVITY : MOVE.SHORT_HOP_GRAVITY) : MOVE.FALL_GRAVITY;
    v.y -= g * dt;

    // Stand back up mid-air as soon as there is headroom (e.g. after a slide jump under a duct).
    if (this.physics.height < STAND_HEIGHT && this.canStand()) this.physics.height = STAND_HEIGHT;

    // Wall-run attachment
    if (this.physics.height >= STAND_HEIGHT && this.timeSinceJump > 0.08 && this.wallReattach <= 0) {
      const sp = this.speed;
      if (sp >= MOVE.WALLRUN_MIN_SPEED && v.y > -9) {
        const right = this.parkour.findWall(1, input.yaw);
        const left = this.parkour.findWall(-1, input.yaw);
        const pick = (w: WallInfo | null, side: -1 | 1): boolean => {
          if (!w) return false;
          if (this.wallLock && side === this.lastWallSide) return false;
          this.startWallRun(w, side);
          return true;
        };
        // Prefer the side the player is actually drifting toward, then whichever wall is closer.
        const rx = Math.cos(input.yaw);
        const rz = -Math.sin(input.yaw);
        const drift = v.x * rx + v.z * rz;
        if (drift > 0.5 ? pick(right, 1) || pick(left, -1) : pick(left, -1) || pick(right, 1)) return;
      }
    }
  }

  private slideMove(input: InputState, dt: number): void {
    const v = this.vel;
    this.slideTime += dt;
    let sp = Math.hypot(v.x, v.z);

    // Slide friction grows the longer the slide lasts.
    const decel = MOVE.SLIDE_FRICTION + MOVE.SLIDE_FRICTION_RAMP * this.slideTime;
    const newSp = Math.max(0, sp - decel * dt);
    if (sp > 1e-4) {
      v.x *= newSp / sp;
      v.z *= newSp / sp;
    }
    sp = newSp;

    // Gentle steering while sliding.
    const wish = this.wishDir(input);
    if (wish && sp > 0.5) {
      const curX = v.x / sp;
      const curZ = v.z / sp;
      const cross = curX * wish.z - curZ * wish.x;
      const dot = Math.min(1, Math.max(-1, curX * wish.x + curZ * wish.z));
      const angle = Math.atan2(cross, dot);
      if (Math.abs(angle) < Math.PI * 0.5) {
        const turn = Math.sign(angle) * Math.min(Math.abs(angle), MOVE.SLIDE_STEER * dt);
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        v.x = (curX * c - curZ * s) * sp;
        v.z = (curX * s + curZ * c) * sp;
      }
    }

    if (this.jumpBuffer > 0 && this.physics.grounded) {
      this.standUp();
      this.events.slideEnd = true;
      this.doJump(MOVE.JUMP_SPEED * 0.97, 'slide');
      return;
    }
    if (!input.slideHeld || sp < MOVE.SLIDE_END_SPEED) {
      this.endSlide();
      return;
    }
    v.y = this.physics.grounded ? -3 : v.y - MOVE.GRAVITY * dt;
  }

  private crouchMove(input: InputState, dt: number): void {
    const v = this.vel;
    if (!input.slideHeld && this.standUp()) {
      this.state = this.physics.grounded ? 'ground' : 'air';
      return;
    }
    const wish = this.wishDir(input);
    const sp = Math.hypot(v.x, v.z);
    if (wish) {
      const along = v.x * wish.x + v.z * wish.z;
      const add = Math.min(Math.max(0, MOVE.CROUCH_SPEED - along), MOVE.GROUND_ACCEL * dt);
      v.x += wish.x * add;
      v.z += wish.z * add;
      const newSp = Math.hypot(v.x, v.z);
      if (newSp > MOVE.CROUCH_SPEED && newSp > 1e-4) {
        const k = Math.max(MOVE.CROUCH_SPEED, newSp - MOVE.OVERSPEED_DRAG * 2 * dt) / newSp;
        v.x *= k;
        v.z *= k;
      }
    } else if (sp > 1e-4) {
      const newSp = sp * Math.exp(-MOVE.GROUND_DECEL * dt);
      v.x *= newSp / sp;
      v.z *= newSp / sp;
    }
    if (this.jumpBuffer > 0 && this.physics.grounded && this.standUp()) {
      this.doJump(MOVE.JUMP_SPEED, 'ground');
      return;
    }
    if (sp >= 5 && input.slidePressed) {
      this.enterSlide(false);
      return;
    }
    v.y = -3;
  }

  private startWallRun(wall: WallInfo, side: -1 | 1): void {
    this.state = 'wallrun';
    this.wall = wall;
    this.wallSide = side;
    this.wallRunTime = 0;
    // Wall contact absorbs the vertical momentum of the jump (or fall) that led
    // here and gives a small upward pop so every wall run starts level.
    this.vel.y = Math.min(Math.max(this.vel.y, 0.8), 2.0);
    this.events.wallrunStart = side;
  }

  private detachWall(push: number): void {
    const w = this.wall;
    if (w) {
      this.vel.x += w.nx * push;
      this.vel.z += w.nz * push;
    }
    this.state = 'air';
    this.wall = null;
    this.wallLock = true;
    this.lastWallSide = this.wallSide;
    this.wallReattach = MOVE.WALLRUN_REATTACH_DELAY;
    this.events.wallrunEnd = true;
  }

  private wallRunMove(input: InputState, dt: number): void {
    const v = this.vel;
    this.wallRunTime += dt;

    const wall = this.parkour.findWall(this.wallSide, input.yaw);
    if (!wall) {
      this.detachWall(0.6);
      return;
    }
    this.wall = wall;

    if (this.jumpBuffer > 0) {
      const tx = v.x - wall.nx * (v.x * wall.nx + v.z * wall.nz);
      const tz = v.z - wall.nz * (v.x * wall.nx + v.z * wall.nz);
      const len = Math.hypot(tx, tz) || 1;
      const sp = Math.hypot(v.x, v.z);
      v.x = (tx / len) * sp + wall.nx * MOVE.WALLRUN_JUMP_AWAY;
      v.z = (tz / len) * sp + wall.nz * MOVE.WALLRUN_JUMP_AWAY;
      v.y = MOVE.WALLRUN_JUMP_UP;
      this.justJumped = true;
      this.jumpKind = 'wall';
      this.timeSinceJump = 0;
      this.jumpBuffer = 0;
      this.state = 'air';
      this.wall = null;
      this.wallLock = true;
      this.lastWallSide = this.wallSide;
      this.wallReattach = MOVE.WALLRUN_REATTACH_DELAY;
      this.events.jumped = 'wall';
      this.events.wallrunEnd = true;
      return;
    }

    // Velocity along the wall tangent.
    let tx = v.x - wall.nx * (v.x * wall.nx + v.z * wall.nz);
    let tz = v.z - wall.nz * (v.x * wall.nx + v.z * wall.nz);
    let len = Math.hypot(tx, tz);
    if (len < 0.2) {
      const look = this.lookDir(input.yaw);
      tx = look.x - wall.nx * (look.x * wall.nx + look.z * wall.nz);
      tz = look.z - wall.nz * (look.x * wall.nx + look.z * wall.nz);
      len = Math.hypot(tx, tz) || 1;
    }
    tx /= len;
    tz /= len;
    let sp = Math.max(0, v.x * tx + v.z * tz);

    const target = input.back ? MOVE.WALK_SPEED : MOVE.WALLRUN_SPEED;
    if (sp < target) sp = Math.min(target, sp + MOVE.WALLRUN_ACCEL * dt);
    else if (sp > MOVE.WALLRUN_MAX_SPEED) sp = Math.max(MOVE.WALLRUN_MAX_SPEED, sp - 4 * dt);

    v.x = tx * sp - wall.nx * MOVE.WALLRUN_STICK;
    v.z = tz * sp - wall.nz * MOVE.WALLRUN_STICK;

    const t = this.wallRunTime;
    const g = t < MOVE.WALLRUN_FLOAT_TIME ? 1.5 : Math.min(20, 1.5 + (t - MOVE.WALLRUN_FLOAT_TIME) * 14);
    v.y -= g * dt;

    if (t > MOVE.WALLRUN_DURATION) {
      this.detachWall(1.5);
      return;
    }
    if (sp < MOVE.WALLRUN_MIN_SPEED - 1) {
      this.detachWall(0.4);
    }
  }

  private startVault(plan: VaultPlan): void {
    this.state = 'vault';
    this.vault = plan;
    this.vaultT = 0;
    this.vaultSpeed = Math.max(this.speed, MOVE.VAULT_MIN_SPEED);
    this.physics.height = CROUCH_HEIGHT;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
    this.events.vaultStart = true;
  }

  private vaultMove(dt: number): void {
    const plan = this.vault;
    if (!plan) {
      this.state = 'air';
      return;
    }
    this.vaultT += dt;
    const k = Math.min(1, this.vaultT / plan.duration);
    const p = this.pos;
    if (k < 0.45) {
      // Rise to the obstacle top while closing in on its near edge.
      const s = smooth(k / 0.45);
      p.x = plan.start.x + (plan.mid.x - plan.start.x) * s;
      p.y = plan.start.y + (plan.mid.y - plan.start.y) * s;
      p.z = plan.start.z + (plan.mid.z - plan.start.z) * s;
    } else {
      // Travel across and settle down on the far side.
      const s = smooth((k - 0.45) / 0.55);
      p.x = plan.mid.x + (plan.end.x - plan.mid.x) * s;
      p.y = plan.mid.y + (plan.end.y - plan.mid.y) * s;
      p.z = plan.mid.z + (plan.end.z - plan.mid.z) * s;
    }
    if (k >= 1) {
      p.x = plan.end.x;
      p.y = plan.end.y;
      p.z = plan.end.z;
      this.vel.x = plan.dirX * this.vaultSpeed;
      this.vel.z = plan.dirZ * this.vaultSpeed;
      this.vel.y = 0;
      this.vault = null;
      this.physics.grounded = false;
      this.state = 'air';
      if (!this.standUp()) this.physics.height = CROUCH_HEIGHT;
    }
  }

  private startMantle(plan: MantlePlan): void {
    this.state = 'mantle';
    this.mantle = plan;
    this.mantleT = 0;
    this.physics.height = CROUCH_HEIGHT;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
    this.events.mantleStart = true;
  }

  private mantleMove(dt: number): void {
    const plan = this.mantle;
    if (!plan) {
      this.state = 'air';
      return;
    }
    this.mantleT += dt;
    const k = Math.min(1, this.mantleT / plan.duration);
    const p = this.pos;
    if (k < 0.55) {
      // Pull up to the ledge while staying at its face.
      const s = smooth(k / 0.55);
      p.y = plan.start.y + (plan.top - plan.start.y) * s;
    } else {
      // Move onto the roof.
      const s = smooth((k - 0.55) / 0.45);
      p.x = plan.start.x + (plan.end.x - plan.start.x) * s;
      p.z = plan.start.z + (plan.end.z - plan.start.z) * s;
      p.y = plan.top;
    }
    if (k >= 1) {
      p.x = plan.end.x;
      p.y = plan.end.y;
      p.z = plan.end.z;
      this.vel.x = -plan.nx * 3.5;
      this.vel.z = -plan.nz * 3.5;
      this.vel.y = 0;
      this.mantle = null;
      this.mantleCooldown = MOVE.MANTLE_COOLDOWN;
      this.physics.grounded = false;
      this.state = 'ground';
      if (!this.standUp()) this.physics.height = CROUCH_HEIGHT;
    }
  }

  // ---------------------------------------------------------------- post-move

  private afterMove(res: PhysicsStepResult, input: InputState): void {
    if (res.stepped) this.events.stepped = res.stepHeight;
    if (res.hitCeiling) this.events.hitCeiling = true;

    if (res.landed) {
      this.onLanded(res, input);
    } else if (!res.grounded) {
      if (this.state === 'ground' || this.state === 'crouch') {
        this.state = 'air';
        this.coyote = MOVE.COYOTE_TIME;
      } else if (this.state === 'slide') {
        this.state = 'air';
        this.coyote = MOVE.COYOTE_TIME;
        this.events.slideEnd = true;
      }
    } else if (this.state === 'slide' && !input.slideHeld) {
      this.endSlide();
    }

    // Footsteps are produced by the camera so they line up with the head bob.

    // Vaulting (grounded or airborne) - uses the exact post-move position.
    if (input.vaultPressed && (this.state === 'ground' || this.state === 'air' || this.state === 'slide' || this.state === 'crouch')) {
      const look = this.lookDir(input.yaw);
      if (input.forward || this.speed > 2) {
        const plan = this.parkour.planVault(look.x, look.z);
        if (plan) {
          this.startVault(plan);
          return;
        }
      }
    }

    if (this.state !== 'air') return;

    // Ledge recovery: we hit a wall while airborne whose top is within reach.
    if (res.wallHit && this.mantleCooldown <= 0 && this.timeSinceJump > 0.1) {
      const toward = -(this.vel.x * res.wallHit.nx + this.vel.z * res.wallHit.nz);
      const look = this.lookDir(input.yaw);
      const facing = -(look.x * res.wallHit.nx + look.z * res.wallHit.nz);
      if ((input.forward && facing > 0.3) || toward > 1.0) {
        const plan = this.parkour.planMantle(res.wallHit);
        if (plan) {
          this.startMantle(plan);
          return;
        }
      }
    }
  }

  private onLanded(res: PhysicsStepResult, input: InputState): void {
    const v = this.vel;
    this.events.landed = res.landSpeed;
    this.coyote = 0;
    this.wallLock = false;
    this.jumpKind = null;

    // Controlled friction: hard landings cost a little momentum.
    if (res.landSpeed > 7) {
      const k = res.landSpeed > 13 ? 0.82 : 0.9;
      v.x *= k;
      v.z *= k;
    }

    const sp = Math.hypot(v.x, v.z);
    if (input.slideHeld && sp >= 4.5) {
      this.enterSlide(true);
      return;
    }
    if (this.physics.height < STAND_HEIGHT && !this.standUp()) {
      this.state = 'crouch';
      return;
    }
    this.state = 'ground';
    if (!input.forward && !input.back && !input.left && !input.right && sp > 1e-4) {
      // No input on landing: bleed speed so the player comes to rest.
      v.x *= 0.94;
      v.z *= 0.94;
    }
  }
}
