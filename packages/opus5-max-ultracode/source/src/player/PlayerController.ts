/**
 * ROOFTOP FLOW - the player controller.
 *
 * Owns yaw/pitch, drives one fixed physics step (stance -> parkour pre-move ->
 * locomotion -> integrate -> parkour post-move), keeps the previous snapshot so
 * the renderer can interpolate, and emits the player events the camera, body,
 * HUD and audio react to.
 *
 * Three-free, DOM-free, deterministic, allocation-free per step.
 */

import type { InputState, PlayerEvent, PlayerSnapshot } from '../core/Types.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { PlayerPhysicsState } from './PlayerPhysics.ts';
import {
  accelerateAir,
  accelerateGround,
  applyFriction,
  applyGravity,
  createPhysicsState,
  integrate,
} from './PlayerPhysics.ts';
import type { ParkourState } from './ParkourSystem.ts';
import {
  createParkourState,
  parkourColliderHeight,
  parkourPostMove,
  parkourPreMove,
} from './ParkourSystem.ts';
import { angleDelta, clamp, len2, lerp } from '../core/MathUtils.ts';
import {
  AIR_ACCEL,
  AIR_DRAG,
  BACKWARD_SPEED_FACTOR,
  EYE_HEIGHT_SLIDE,
  EYE_HEIGHT_STAND,
  GROUND_ACCEL,
  GROUND_FRICTION,
  JUMP_BUFFER_TIME,
  JUMP_COOLDOWN,
  JUMP_CUT_FACTOR,
  JUMP_SPEED,
  LANDING_FRICTION,
  LANDING_FRICTION_TIME,
  MOUSE_SENSITIVITY_BASE,
  PITCH_LIMIT,
  PLAYER_HEIGHT_SLIDE,
  PLAYER_HEIGHT_STAND,
  PLAYER_RADIUS,
  SPRINT_SPEED,
  STANCE_LERP_SPEED,
  STEP_HEIGHT,
  WALK_SPEED,
} from '../core/Constants.ts';

/** Ground distance between footsteps while walking. */
const FOOTSTEP_STRIDE = 2.1;
/** Sprinting shortens the stride. */
const FOOTSTEP_SPRINT_SCALE = 0.8;
/** Landings softer than this are not worth an event (micro-bumps, mantle exits). */
const LAND_EVENT_MIN_IMPACT = 0.5;
/**
 * A landing counts as "hard" - and gets LANDING_FRICTION - above three
 * quarters of a standing jump's touchdown speed, so hopping off a kerb stays
 * weightless while a real drop lands with weight.
 */
const HARD_LAND_IMPACT = JUMP_SPEED * 0.75;
/** Stand-up probes lift the test cylinder so the floor is not "in the way". */
const STANCE_CLEAR_LIFT = 0.06;

/** Reused wish-direction scratch. */
const wish = { x: 0, z: 0, len: 0 };

export function createSnapshot(): PlayerSnapshot {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    state: 'air',
    grounded: false,
    speed: 0,
    eyeHeight: EYE_HEIGHT_STAND,
    colliderHeight: PLAYER_HEIGHT_STAND,
    sprinting: false,
    wallSide: 0,
    wallrunTime: 0,
    slideTime: 0,
    actionProgress: 0,
    distanceTravelled: 0,
    stridePhase: 0,
    lastLandImpact: 0,
    airTime: 0,
  };
}

export class PlayerController {
  /** Live state. Treat as read-only outside the controller. */
  readonly snapshot: PlayerSnapshot;
  /** Events produced since the last drain. Game drains this every frame. */
  readonly events: PlayerEvent[];

  private world: CollisionWorld;
  private physics: PlayerPhysicsState;
  private parkour: ParkourState;
  private previous: PlayerSnapshot;

  private yaw: number;
  private pitch: number;
  private eyeHeight: number;
  private sprinting: boolean;

  private jumpBuffer: number;
  private jumpCooldown: number;
  /** True while a jump is rising and has not been cut short yet. */
  private jumpCutArmed: boolean;
  private landingTimer: number;
  private footstepDistance: number;
  /** Gait phase in radians; PI per footstep. See PlayerSnapshot.stridePhase. */
  private stridePhase: number;

  constructor(world: CollisionWorld) {
    this.world = world;
    this.physics = createPhysicsState();
    this.parkour = createParkourState();
    this.snapshot = createSnapshot();
    this.previous = createSnapshot();
    this.events = [];
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = EYE_HEIGHT_STAND;
    this.sprinting = false;
    this.jumpBuffer = 0;
    this.jumpCooldown = 0;
    this.jumpCutArmed = false;
    this.landingTimer = 0;
    this.footstepDistance = 0;
    this.stridePhase = 0;
    this.writeSnapshot();
    copySnapshot(this.snapshot, this.previous);
  }

  /** Replace the collision world (level reload). */
  setWorld(world: CollisionWorld): void {
    this.world = world;
  }

  /** Hard reset: position, yaw, zero velocity, clear all parkour state. */
  respawn(x: number, y: number, z: number, yaw: number): void {
    const s = this.physics;
    s.x = x;
    s.y = y;
    s.z = z;
    s.vx = 0;
    s.vy = 0;
    s.vz = 0;
    s.grounded = false;
    s.groundId = -1;
    s.colliderHeight = PLAYER_HEIGHT_STAND;
    s.airTime = 0;
    s.coyote = 0;
    s.lastLandImpact = 0;
    s.distanceTravelled = 0;

    this.parkour = createParkourState();
    this.yaw = wrapAngle(yaw);
    this.pitch = 0;
    this.eyeHeight = EYE_HEIGHT_STAND;
    this.sprinting = false;
    this.jumpBuffer = 0;
    this.jumpCooldown = 0;
    this.jumpCutArmed = false;
    this.landingTimer = 0;
    this.footstepDistance = 0;
    this.stridePhase = 0;

    this.writeSnapshot();
    // Both snapshots, or the camera would interpolate across the teleport.
    copySnapshot(this.snapshot, this.previous);
    this.events.push({ type: 'respawn' });
  }

  /** Mouse look. dx/dy are raw pixel deltas; sensitivity is the user multiplier. */
  applyLook(dx: number, dy: number, sensitivity: number): void {
    const k = MOUSE_SENSITIVITY_BASE * sensitivity;
    this.yaw = wrapAngle(this.yaw - dx * k);
    this.pitch = clamp(this.pitch - dy * k, -PITCH_LIMIT, PITCH_LIMIT);
  }

  /** Absolute look, used by the autopilot. */
  setLook(yaw: number, pitch: number): void {
    this.yaw = wrapAngle(yaw);
    this.pitch = clamp(pitch, -PITCH_LIMIT, PITCH_LIMIT);
  }

  /** One fixed physics step. */
  step(input: InputState, dt: number): void {
    const s = this.physics;
    const p = this.parkour;

    copySnapshot(this.snapshot, this.previous);

    const modeAtEntry = p.mode;
    const distanceAtEntry = s.distanceTravelled;
    const eventsAtEntry = this.events.length;

    // 1. Stance / eye height.
    this.resolveStance(dt);

    // Timers. The jump buffer remembers a press for JUMP_BUFFER_TIME so it can
    // fire the instant the player lands.
    if (this.jumpCooldown > 0) {
      this.jumpCooldown -= dt;
      if (this.jumpCooldown < 0) this.jumpCooldown = 0;
    }
    if (this.landingTimer > 0) {
      this.landingTimer -= dt;
      if (this.landingTimer < 0) this.landingTimer = 0;
    }
    if (input.jumpPressed) {
      this.jumpBuffer = JUMP_BUFFER_TIME;
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
      if (this.jumpBuffer < 0) this.jumpBuffer = 0;
    }

    this.sprinting =
      input.sprint && (input.forward || input.back || input.left || input.right);

    // 2. Parkour pre-move. A scripted vault/mantle moves the player itself.
    const scripted = parkourPreMove(p, s, this.world, input, this.yaw, dt, this.events);

    // If the parkour system performed the jump (slide hop or wall jump) the
    // buffered press has been spent - never let it fire twice.
    for (let i = eventsAtEntry; i < this.events.length; i++) {
      const type = this.events[i].type;
      if (type === 'jump' || type === 'walljump') {
        this.jumpBuffer = 0;
        this.jumpCooldown = JUMP_COOLDOWN;
        this.jumpCutArmed = true;
      }
    }

    if (!scripted) {
      const wasGrounded = s.grounded;

      // 3. Normal locomotion only when no parkour mode owns the velocity.
      if (p.mode === 'none') {
        this.locomote(input, dt);
        this.applyJump(input);
      }

      integrate(s, this.world, PLAYER_RADIUS, STEP_HEIGHT, dt);

      if (!wasGrounded && s.grounded) {
        this.jumpCutArmed = false;
        const impact = s.lastLandImpact;
        // A scripted move ends standing on its destination; that touchdown is
        // not a landing.
        const scriptedExit = modeAtEntry === 'vault' || modeAtEntry === 'mantle';
        if (!scriptedExit && impact >= LAND_EVENT_MIN_IMPACT) {
          this.events.push({ type: 'land', impactSpeed: impact });
          if (impact >= HARD_LAND_IMPACT) this.landingTimer = LANDING_FRICTION_TIME;
        }
      }
    }

    // 4. Parkour post-move: wall run / ledge recovery from where we ended up.
    parkourPostMove(p, s, this.world, input, this.yaw, dt, this.events);

    // 5. Footsteps + snapshot.
    this.updateFootsteps(distanceAtEntry);
    this.writeSnapshot();
  }

  /**
   * Fill `out` with the render-time snapshot interpolated between the previous
   * and current fixed steps. alpha is 0..1.
   */
  getInterpolated(alpha: number, out: PlayerSnapshot): PlayerSnapshot {
    const a = clamp(alpha, 0, 1);
    const from = this.previous;
    const to = this.snapshot;

    out.x = lerp(from.x, to.x, a);
    out.y = lerp(from.y, to.y, a);
    out.z = lerp(from.z, to.z, a);
    out.vx = lerp(from.vx, to.vx, a);
    out.vy = lerp(from.vy, to.vy, a);
    out.vz = lerp(from.vz, to.vz, a);
    // Shortest-angle so spinning past PI does not whip the camera round.
    out.yaw = from.yaw + angleDelta(from.yaw, to.yaw) * a;
    out.pitch = lerp(from.pitch, to.pitch, a);
    out.speed = lerp(from.speed, to.speed, a);
    out.eyeHeight = lerp(from.eyeHeight, to.eyeHeight, a);
    out.colliderHeight = lerp(from.colliderHeight, to.colliderHeight, a);
    out.wallrunTime = lerp(from.wallrunTime, to.wallrunTime, a);
    out.slideTime = lerp(from.slideTime, to.slideTime, a);
    out.actionProgress = lerp(from.actionProgress, to.actionProgress, a);
    out.distanceTravelled = lerp(from.distanceTravelled, to.distanceTravelled, a);
    out.stridePhase = lerp(from.stridePhase, to.stridePhase, a);
    out.airTime = lerp(from.airTime, to.airTime, a);

    // Non-interpolatable: always the current step.
    out.state = to.state;
    out.grounded = to.grounded;
    out.sprinting = to.sprinting;
    out.wallSide = to.wallSide;
    out.lastLandImpact = to.lastLandImpact;

    return out;
  }

  /* ---------------------------------------------------------------- */

  /** Grow or shrink the collider towards the stance the parkour mode wants. */
  private resolveStance(dt: number): void {
    const s = this.physics;
    const target = parkourColliderHeight(this.parkour);
    if (s.colliderHeight !== target) {
      const step = STANCE_LERP_SPEED * dt;
      if (target > s.colliderHeight) {
        const next = Math.min(target, s.colliderHeight + step);
        // Never grow into a ceiling, even if something put us under one.
        const blocked = this.world.overlaps(
          s.x,
          s.y + STANCE_CLEAR_LIFT,
          s.z,
          PLAYER_RADIUS,
          next - STANCE_CLEAR_LIFT,
        );
        if (!blocked) s.colliderHeight = next;
      } else {
        s.colliderHeight = Math.max(target, s.colliderHeight - step);
      }
    }
    // The eye rides the stance exactly, so the camera never floats.
    const t = clamp(
      (s.colliderHeight - PLAYER_HEIGHT_SLIDE) / (PLAYER_HEIGHT_STAND - PLAYER_HEIGHT_SLIDE),
      0,
      1,
    );
    this.eyeHeight = lerp(EYE_HEIGHT_SLIDE, EYE_HEIGHT_STAND, t);
  }

  /** Ground/air acceleration, friction and gravity for one step. */
  private locomote(input: InputState, dt: number): void {
    const s = this.physics;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    buildWish(input, fx, fz);

    // The cap depends on where the wish direction points relative to the face
    // direction: straight ahead gets the full cap, pure strafe and anything
    // backwards gets BACKWARD_SPEED_FACTOR of it, so nobody back-pedals at
    // sprint speed.
    const base = this.sprinting ? SPRINT_SPEED : WALK_SPEED;
    const forwardness = wish.len > 0 ? wish.x * fx + wish.z * fz : 1;
    const maxSpeed = base * lerp(BACKWARD_SPEED_FACTOR, 1, clamp(forwardness, 0, 1));

    if (s.grounded) {
      if (wish.len > 0) {
        // Quake acceleration adds *along the wish direction*, so a hard turn
        // adds almost perpendicular to the current velocity and the vector sum
        // grows. On the ground, where the accel is nearly instant, spinning
        // would manufacture unbounded speed, so the result is bounded by the
        // cap - or by the speed already carried, which is never clipped. The
        // direction change survives untouched; only the magnitude is held.
        const before = len2(s.vx, s.vz);
        accelerateGround(s, wish.x, wish.z, maxSpeed, GROUND_ACCEL, dt);
        const ceiling = before > maxSpeed ? before : maxSpeed;
        const after = len2(s.vx, s.vz);
        if (after > ceiling) {
          const k = ceiling / after;
          s.vx *= k;
          s.vz *= k;
        }
      }

      if (this.landingTimer > 0) {
        // Weight on touchdown: for LANDING_FRICTION_TIME the friction fights
        // the acceleration, which costs about a fifth of top speed and is won
        // straight back - weighty, but never a dead stop.
        applyFriction(s, LANDING_FRICTION, dt);
      } else if (wish.len === 0) {
        // Only ever on the ground, and only when not accelerating hard.
        applyFriction(s, GROUND_FRICTION, dt);
      } else if (len2(s.vx, s.vz) > maxSpeed) {
        // Carrying more speed than this direction allows (out of a slide, say):
        // bleed the excess, but never drag below the cap being held.
        applyFriction(s, GROUND_FRICTION, dt);
        const after = len2(s.vx, s.vz);
        if (after > 1e-6 && after < maxSpeed) {
          const k = maxSpeed / after;
          s.vx *= k;
          s.vz *= k;
        }
      }
    } else {
      if (wish.len > 0) accelerateAir(s, wish.x, wish.z, maxSpeed, AIR_ACCEL, dt);
      // Not ground friction: AIR_DRAG is a ~0.1 m/s^2 trim that costs well
      // under 1% of a sprint jump and keeps long jumps repeatable.
      const speed = len2(s.vx, s.vz);
      if (speed > 1e-6) {
        const k = Math.max(0, speed - AIR_DRAG * dt) / speed;
        s.vx *= k;
        s.vz *= k;
      }
    }

    applyGravity(s, 1, dt);
  }

  /** Jump with coyote time, buffering and variable height. */
  private applyJump(input: InputState): void {
    const s = this.physics;
    const canJump = (s.grounded || s.coyote > 0) && this.jumpCooldown <= 0;
    if (canJump && this.jumpBuffer > 0) {
      s.vy = JUMP_SPEED;
      s.grounded = false;
      s.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpCooldown = JUMP_COOLDOWN;
      this.jumpCutArmed = true;
      this.events.push({ type: 'jump' });
      return;
    }
    // Variable height: releasing the key while still rising clips the arc, once.
    if (this.jumpCutArmed && !input.jump && s.vy > 0) {
      s.vy *= JUMP_CUT_FACTOR;
      this.jumpCutArmed = false;
    }
  }

  private updateFootsteps(distanceAtEntry: number): void {
    const s = this.physics;
    const delta = s.distanceTravelled - distanceAtEntry;
    if (delta <= 0) return;
    if (!s.grounded || this.parkour.mode !== 'none') return;

    this.footstepDistance += delta;
    const stride = this.sprinting ? FOOTSTEP_STRIDE * FOOTSTEP_SPRINT_SCALE : FOOTSTEP_STRIDE;
    // One footstep = half a gait cycle = PI of phase. Accumulated rather than
    // derived from total distance so toggling sprint changes the *rate* and
    // never teleports the phase (which would pop the bob and the arm swing).
    this.stridePhase += (delta / stride) * Math.PI;
    while (this.footstepDistance >= stride) {
      this.footstepDistance -= stride;
      this.events.push({ type: 'footstep', sprinting: this.sprinting });
    }
  }

  private writeSnapshot(): void {
    const s = this.physics;
    const p = this.parkour;
    const snap = this.snapshot;
    snap.x = s.x;
    snap.y = s.y;
    snap.z = s.z;
    snap.vx = s.vx;
    snap.vy = s.vy;
    snap.vz = s.vz;
    snap.yaw = this.yaw;
    snap.pitch = this.pitch;
    snap.state = p.mode === 'none' ? (s.grounded ? 'ground' : 'air') : p.mode;
    snap.grounded = s.grounded;
    snap.speed = len2(s.vx, s.vz);
    snap.eyeHeight = this.eyeHeight;
    snap.colliderHeight = s.colliderHeight;
    snap.sprinting = this.sprinting;
    snap.wallSide = p.wallSide;
    snap.wallrunTime = p.wallrunTime;
    snap.slideTime = p.slideTime;
    snap.actionProgress = p.mode === 'vault' || p.mode === 'mantle' ? p.actionProgress : 0;
    snap.distanceTravelled = s.distanceTravelled;
    snap.stridePhase = this.stridePhase;
    snap.lastLandImpact = s.lastLandImpact;
    snap.airTime = s.airTime;
  }
}

/* ------------------------------------------------------------------ */

/** Unit wish direction from the movement keys, in world space. */
function buildWish(input: InputState, fx: number, fz: number): void {
  const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
  const r = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f === 0 && r === 0) {
    wish.x = 0;
    wish.z = 0;
    wish.len = 0;
    return;
  }
  // Right-hand side vector for this yaw is (-fz, fx).
  const x = fx * f - fz * r;
  const z = fz * f + fx * r;
  const len = len2(x, z);
  wish.x = x / len;
  wish.z = z / len;
  wish.len = len;
}

/** Wrap to [-PI, PI] - angleDelta from 0 is exactly that. */
function wrapAngle(a: number): number {
  return angleDelta(0, a);
}

function copySnapshot(src: PlayerSnapshot, dst: PlayerSnapshot): void {
  dst.x = src.x;
  dst.y = src.y;
  dst.z = src.z;
  dst.vx = src.vx;
  dst.vy = src.vy;
  dst.vz = src.vz;
  dst.yaw = src.yaw;
  dst.pitch = src.pitch;
  dst.state = src.state;
  dst.grounded = src.grounded;
  dst.speed = src.speed;
  dst.eyeHeight = src.eyeHeight;
  dst.colliderHeight = src.colliderHeight;
  dst.sprinting = src.sprinting;
  dst.wallSide = src.wallSide;
  dst.wallrunTime = src.wallrunTime;
  dst.slideTime = src.slideTime;
  dst.actionProgress = src.actionProgress;
  dst.distanceTravelled = src.distanceTravelled;
  dst.stridePhase = src.stridePhase;
  dst.lastLandImpact = src.lastLandImpact;
  dst.airTime = src.airTime;
}
