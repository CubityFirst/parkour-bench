import { CollisionWorld, Collider, MoveResult } from "../world/CollisionWorld";
import { V3, copy, v3, lenH } from "../util/vec";
import { clamp, dampScalar } from "../util/math";

/**
 * Player physics: a small AABB capsule with momentum-based movement,
 * variable-height jumping, coyote time, jump buffering, sliding and
 * auto wall-running. Distinct from the animation-level ParkourSystem
 * (vaults / mantles), which drives scripted motion when needed.
 *
 * All numbers are tuned for a snappy, athletic feel at a fixed 120 Hz step.
 */

export const GRAVITY = 24;
export const MAX_FALL_SPEED = -34;
export const WALK_SPEED = 5.2;
export const SPRINT_SPEED = 9.2;
export const GROUND_ACCEL = 46;
export const AIR_ACCEL = 17;
export const GROUND_FRICTION = 26;
export const SLIDE_EXTRA_FRICTION = 1.5; // slides keep most of their momentum
export const JUMP_SPEED = 9.3;
export const JUMP_CUT_SPEED = 4.2;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER_TIME = 0.22;

export const PLAYER_HALF_WIDTH = 0.35;
export const STAND_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 1.02;
export const EYE_STAND = 1.62;
export const EYE_SLIDE = 0.66;

export const SLIDE_MIN_SPEED = 5.6;
export const SLIDE_EXIT_SPEED = 3.4;

export const WALLRUN_MIN_SPEED = 6.2;
export const WALLRUN_MAX_TIME = 0.95;
export const WALLRUN_GRAVITY = 5.0;
export const WALLRUN_HOLD_LIFT = 9.5;
export const WALLRUN_LIFT_CAP = 2.4;
export const WALLRUN_EXIT_COOLDOWN = 0.5;
export const WALLRUNS_PER_AIRTIME = 2;
export const WALL_JUMP_UP = 10.5;
export const WALL_JUMP_OUT = 4.6;

/** What the player wants this step (world-space, computed by the controller). */
export interface ControlState {
  wishX: number;
  wishZ: number;
  sprint: boolean;
  /** Buffered jump edge; physics consumes it. */
  jump: boolean;
  jumpHeld: boolean;
  slide: boolean;
}

export type PhysEvent =
  | { type: "jump" }
  | { type: "wallJump" }
  | { type: "land"; impact: number }
  | { type: "slideStart" }
  | { type: "slideEnd" }
  | { type: "wallrunStart"; side: number }
  | { type: "wallrunEnd"; reason: "timeout" | "lost" | "jump" };

export interface WallRunState {
  normal: V3;
  collider: Collider;
  time: number;
}

export class PlayerPhysics {
  pos: V3 = v3();
  vel: V3 = v3();

  height = STAND_HEIGHT;
  onGround = false;
  sliding = false;
  /** Ceiling prevents standing up; hover near slide height. */
  standBlocked = false;

  groundedTime = 0;
  airborneTime = 0;
  /** Horizontal speed (XZ). */
  hSpeed = 0;
  /** Horizontal velocity direction from last step. */
  hDir: V3 = v3(0, 0, 1);

  wallRun: WallRunState | null = null;
  wallRunCooldown = 0;
  wallRunsThisAir = 0;

  coyote = 0;
  jumpBuffer = 0;
  /** Max horizontal speed allowed while airborne (momentum cap). */
  airMaxSpeed = WALK_SPEED;

  /** Set by ParkourSystem while a scripted vault/mantle plays. */
  scripted: "vault" | "mantle" | null = null;

  lastMove: MoveResult | null = null;
  lastLandImpact = 0;

  get eye(): number {
    const t = clamp((this.height - SLIDE_HEIGHT) / (STAND_HEIGHT - SLIDE_HEIGHT), 0, 1);
    return this.pos.y + EYE_SLIDE + (EYE_STAND - EYE_SLIDE) * t;
  }

  get wallActive(): boolean {
    return this.wallRun !== null;
  }

  half(): { hw: number; h: number } {
    return { hw: PLAYER_HALF_WIDTH, h: this.height };
  }

  boxMinMax(): { min: V3; max: V3 } {
    const { hw, h } = this.half();
    return {
      min: v3(this.pos.x - hw, this.pos.y, this.pos.z - hw),
      max: v3(this.pos.x + hw, this.pos.y + h, this.pos.z + hw),
    };
  }

  teleport(pos: V3, resetVelocity = true): void {
    this.pos = copy(pos);
    this.vel = v3();
    if (resetVelocity) {
      this.wallRun = null;
      this.wallRunCooldown = 0;
      this.wallRunsThisAir = 0;
      this.sliding = false;
      this.height = STAND_HEIGHT;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.scripted = null;
      this.onGround = false;
      this.airMaxSpeed = WALK_SPEED;
      this.lastMove = null;
    }
    this.hSpeed = 0;
  }

  /** Attempts to stand up; returns true when there is headroom. */
  private headroom(world: CollisionWorld): boolean {
    const { hw } = this.half();
    const min = v3(this.pos.x - hw, this.pos.y, this.pos.z - hw);
    const max = v3(this.pos.x + hw, this.pos.y + STAND_HEIGHT - 0.05, this.pos.z + hw);
    return !world.overlapsBox(min, max);
  }

  private doJump(): void {
    this.vel.y = JUMP_SPEED;
    if (this.sliding) {
      this.sliding = false;
      this.height = SLIDE_HEIGHT; // will rise in air
    }
    this.onGround = false;
    this.airMaxSpeed = Math.max(this.hSpeed, WALK_SPEED);
  }

  private wallJump(): void {
    const wr = this.wallRun;
    if (!wr) return;
    const n = wr.normal; // points from the wall toward the player (away = +n)
    const axis = this.wallAxis(n);
    const along = this.hDir.x * axis.x + this.hDir.z * axis.z;
    const keep = Math.max(this.hSpeed, 6.5) * 0.92;
    this.vel.x = axis.x * along * keep + n.x * WALL_JUMP_OUT;
    this.vel.z = axis.z * along * keep + n.z * WALL_JUMP_OUT;
    this.vel.y = WALL_JUMP_UP;
    this.endWallRun("jump");
    this.wallRunCooldown = 0.35;
    this.airMaxSpeed = Math.max(lenH(this.vel), SPRINT_SPEED);
  }

  private wallAxis(normal: V3): V3 {
    // horizontal direction perpendicular to the wall normal
    return { x: -normal.z, y: 0, z: normal.x };
  }

  private endWallRun(reason: "timeout" | "lost" | "jump"): void {
    this.wallRun = null;
    this.wallRunCooldown = WALLRUN_EXIT_COOLDOWN;
  }

  private tryStartWallRun(world: CollisionWorld, dir: V3): WallRunState | null {
    const bb = this.boxMinMax();
    const probeDist = 0.9;
    const hit = world.boxCast(
      bb.min,
      bb.max,
      v3(dir.x * probeDist, 0, dir.z * probeDist),
    );
    if (!hit) return null;

    const n = hit.normal;
    if (Math.abs(n.y) > 0.3) return null; // must be a vertical surface
    if (!hit.collider.wallRun) return null; // only marked (red) surfaces are runnable
    if (hit.collider.max.y < this.pos.y + 2.0) return null; // too short to run on

    const axis = this.wallAxis(n);
    const parallelism = Math.abs(dir.x * axis.x + dir.z * axis.z);
    if (parallelism < 0.62) return null; // must run *along* the wall

    const start: WallRunState = { normal: n, collider: hit.collider, time: 0 };
    this.wallRunsThisAir += 1;
    this.wallRun = start;

    // Snap onto the wall plane.
    if (Math.abs(n.x) > 0.5) {
      const face = n.x > 0 ? hit.collider.max.x : hit.collider.min.x;
      this.pos.x = face + n.x * (PLAYER_HALF_WIDTH + 0.02);
    } else {
      const face = n.z > 0 ? hit.collider.max.z : hit.collider.min.z;
      this.pos.z = face + n.z * (PLAYER_HALF_WIDTH + 0.02);
    }
    // The wall "bites": kill incoming fall speed so the run stays on the wall.
    this.vel.y = clamp(this.vel.y, -1.0, 1.8);

    // Pump speed: the wall "bites" and carries momentum.
    const sp = Math.max(this.hSpeed, 8.0);
    const alongSign = dir.x * axis.x + dir.z * axis.z >= 0 ? 1 : -1;
    this.vel.x = axis.x * sp * alongSign;
    this.vel.z = axis.z * sp * alongSign;

    return start;
  }

  /** One fixed physics step. Returns gameplay-relevant events. */
  step(dt: number, ctrl: ControlState, world: CollisionWorld): PhysEvent[] {
    const events: PhysEvent[] = [];
    const wasGrounded = this.onGround;
    const impactVy = this.vel.y;

    // --- timers --------------------------------------------------------
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = ctrl.jump ? JUMP_BUFFER_TIME : Math.max(0, this.jumpBuffer - dt);
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    // --- slide / height control ----------------------------------------
    const wantSlide = ctrl.slide && this.onGround && this.hSpeed > SLIDE_MIN_SPEED;
    if (wantSlide && !this.sliding) {
      this.sliding = true;
      events.push({ type: "slideStart" });
    }
    if (this.sliding && (!ctrl.slide || this.hSpeed < SLIDE_EXIT_SPEED)) {
      if (this.headroom(world)) {
        this.sliding = false;
        this.standBlocked = false;
        events.push({ type: "slideEnd" });
      } else {
        this.standBlocked = true;
      }
    }
    const targetHeight = this.sliding ? SLIDE_HEIGHT : STAND_HEIGHT;
    this.height = dampScalar(this.height, targetHeight, 12, dt);

    // --- horizontal movement ---------------------------------------------
    const wishLen = Math.hypot(ctrl.wishX, ctrl.wishZ);
    const wx = wishLen > 0.01 ? ctrl.wishX / wishLen : 0;
    const wz = wishLen > 0.01 ? ctrl.wishZ / wishLen : 0;
    const maxSpeed = ctrl.sprint ? SPRINT_SPEED : WALK_SPEED;

    if (this.onGround) {
      if (wishLen > 0.01) {
        // Decompose velocity along the wish direction; accelerate along it,
        // bleed the perpendicular component (smooth steering).
        const dotW = this.vel.x * wx + this.vel.z * wz;
        const alongX = wx * dotW;
        const alongZ = wz * dotW;
        const sideX = this.vel.x - alongX;
        const sideZ = this.vel.z - alongZ;
        const targetAlong = Math.min(Math.max(dotW, 0) + GROUND_ACCEL * dt, maxSpeed);
        const keep = Math.exp(-8 * dt);
        this.vel.x = wx * targetAlong + sideX * keep;
        this.vel.z = wz * targetAlong + sideZ * keep;
      } else {
        const f = dampScalar(1, 0, GROUND_FRICTION, dt);
        this.vel.x *= f;
        this.vel.z *= f;
      }
      if (this.sliding) {
        const f = Math.exp(-SLIDE_EXTRA_FRICTION * dt);
        this.vel.x *= f;
        this.vel.z *= f;
      }
      // Gentle cap when above the allowed speed (released sprint etc.).
      const spd = lenH(this.vel);
      if (spd > maxSpeed + 0.01 && !this.sliding) {
        const nl = spd + (maxSpeed - spd) * Math.min(1, 4 * dt);
        const k = nl / spd;
        this.vel.x *= k;
        this.vel.z *= k;
      }
    } else {
      // Air steering: limited acceleration, momentum preserved.
      if (wishLen > 0.01) {
        this.vel.x += wx * AIR_ACCEL * dt;
        this.vel.z += wz * AIR_ACCEL * dt;
        const spd = lenH(this.vel);
        if (spd > this.airMaxSpeed) {
          const k = this.airMaxSpeed / spd;
          this.vel.x *= k;
          this.vel.z *= k;
        }
      }
    }

    this.hSpeed = lenH(this.vel);
    const h = lenH(this.vel);
    if (h > 0.5) {
      this.hDir = v3(this.vel.x / h, 0, this.vel.z / h);
    }

    // --- vertical ----------------------------------------------------------
    if (this.wallRun && !this.scripted) {
      this.wallRun.time += dt;
      if (ctrl.jumpHeld) {
        this.vel.y = Math.min(this.vel.y + WALLRUN_HOLD_LIFT * dt, WALLRUN_LIFT_CAP);
      }
      this.vel.y -= WALLRUN_GRAVITY * dt;
    } else {
      this.vel.y = Math.max(this.vel.y - GRAVITY * dt, MAX_FALL_SPEED);
    }

    // --- jump --------------------------------------------------------------
    if (this.jumpBuffer > 0 && !this.scripted) {
      if (this.onGround || this.coyote > 0) {
        this.doJump();
        events.push({ type: "jump" });
        this.jumpBuffer = 0;
        this.coyote = 0;
      } else if (this.wallRun) {
        this.wallJump();
        events.push({ type: "wallJump" });
        this.jumpBuffer = 0;
      }
    }
    if (!ctrl.jumpHeld && this.vel.y > JUMP_CUT_SPEED && !this.wallRun) {
      this.vel.y = JUMP_CUT_SPEED;
    }

    // --- wall-run start & sustain -------------------------------------------
    if (
      !this.scripted &&
      !this.onGround &&
      !this.wallRun &&
      this.wallRunCooldown <= 0 &&
      this.hSpeed > WALLRUN_MIN_SPEED &&
      this.wallRunsThisAir < WALLRUNS_PER_AIRTIME &&
      this.vel.y < 1.6
    ) {
      const wr = this.tryStartWallRun(world, this.hDir);
      if (wr) {
        events.push({
          type: "wallrunStart",
          side: Math.sign(wr.normal.x * this.hDir.z - wr.normal.z * this.hDir.x) || 1,
        });
      }
    }

    // While wall running, lock horizontal velocity along the wall axis.
    if (this.wallRun && !this.scripted) {
      const n = this.wallRun.normal;
      const axis = this.wallAxis(n);
      const along = this.vel.x * axis.x + this.vel.z * axis.z;
      const spd = Math.abs(along);
      const sign = along >= 0 ? 1 : -1;
      this.vel.x = axis.x * spd * sign;
      this.vel.z = axis.z * spd * sign;
    }

    // --- integrate ---------------------------------------------------------
    if (this.scripted) {
      // Scripted motion (vault/mantle): no integration; ParkourSystem writes pos.
      this.lastMove = {
        pos: copy(this.pos),
        vel: copy(this.vel),
        hits: [],
        ground: this.onGround,
        ceiling: false,
      };
    } else {
      this.lastMove = world.moveBox(this.pos, this.half(), this.vel, dt);
      this.pos = this.lastMove.pos;
      this.vel = this.lastMove.vel;
    }

    // --- ground state -------------------------------------------------------
    const groundedNow = this.lastMove.ground;
    if (groundedNow) {
      if (!wasGrounded) {
        const impact = Math.max(0, -impactVy);
        if (impact > 2.5) {
          this.lastLandImpact = impact;
          events.push({ type: "land", impact });
        }
        this.airMaxSpeed = Math.max(this.hSpeed, WALK_SPEED);
      }
      this.onGround = true;
      this.groundedTime += dt;
      this.airborneTime = 0;
      this.coyote = COYOTE_TIME;
      this.wallRunsThisAir = 0;
      this.wallRunCooldown = Math.min(this.wallRunCooldown, 0.06);
      if (this.wallRun) this.endWallRun("lost");
    } else {
      if (wasGrounded) {
        this.airMaxSpeed = Math.max(this.hSpeed, WALK_SPEED);
      }
      this.onGround = false;
      this.airborneTime += dt;
      this.groundedTime = 0;
    }

    // --- wall-run contact / timeout ------------------------------------------
    if (this.wallRun && !this.scripted) {
      const n = this.wallRun.normal; // wall → player; the wall sits at pos + n*(hw+0.02)*-1
      const probe = v3(
        this.pos.x - n.x * (PLAYER_HALF_WIDTH + 0.15),
        this.pos.y + this.height * 0.5,
        this.pos.z - n.z * (PLAYER_HALF_WIDTH + 0.15),
      );
      const contact = world.probePoint(probe, 0.05);
      if (this.wallRun.time > WALLRUN_MAX_TIME) {
        this.endWallRun("timeout");
        events.push({ type: "wallrunEnd", reason: "timeout" });
      } else if (contact === null) {
        this.endWallRun("lost");
        events.push({ type: "wallrunEnd", reason: "lost" });
      }
    }

    return events;
  }
}
