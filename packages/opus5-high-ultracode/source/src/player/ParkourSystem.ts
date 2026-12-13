/**
 * ROOFTOP FLOW - parkour state machines.
 *
 * Slide / crouch, wall run, vault and mantle all live here. `PlayerController`
 * owns the `PlayerState` and calls into this class in a fixed order every
 * physics step; this class only ever mutates the parts of the state that belong
 * to the move it is driving.
 *
 * Two rules are enforced throughout:
 *  1. A scripted move (vault / mantle) is only ever started once
 *     `world.boxFits()` has confirmed the destination is free, so the player can
 *     never be deposited inside geometry.
 *  2. Leaving a wall locks that *collider* out until the feet touch the ground
 *     again (plus a short time guard). A different wall is always allowed, which
 *     is what makes zig-zag wall runs legal but infinite single-wall runs
 *     impossible.
 *
 * No three.js in here - it is pure maths over the collision world.
 */

import {
  F_NO_CLIMB,
  F_SOLID,
  F_WALLRUN,
  type Collider,
  type CollisionWorld,
  type RayHit,
} from '../world/CollisionWorld.ts';
import {
  GROUND_ACCEL,
  MANTLE_CLEARANCE,
  MANTLE_DURATION,
  MANTLE_EXIT_SPEED,
  MANTLE_MAX_HEIGHT,
  MANTLE_MIN_HEIGHT,
  MANTLE_PROBE_DIST,
  PLAYER_HEIGHT_SLIDE,
  PLAYER_HEIGHT_STAND,
  PLAYER_RADIUS,
  SLIDE_BOOST,
  SLIDE_COOLDOWN,
  SLIDE_ENTRY_SPEED,
  SLIDE_EXIT_SPEED,
  SLIDE_FRICTION,
  SLIDE_MAX_SPEED,
  SLIDE_MAX_TIME,
  SLIDE_STEER,
  VAULT_DURATION,
  VAULT_EXIT_SPEED,
  VAULT_MAX_DEPTH,
  VAULT_MAX_HEIGHT,
  VAULT_MIN_HEIGHT,
  VAULT_MIN_SPEED,
  VAULT_PROBE_DIST,
  WALLRUN_ENTRY_LIFT,
  WALLRUN_GRAVITY,
  WALLRUN_JUMP_FORWARD,
  WALLRUN_JUMP_OUT,
  WALLRUN_JUMP_UP,
  WALLRUN_MAX_ANGLE,
  WALLRUN_MAX_TIME,
  WALLRUN_MIN_SPEED,
  WALLRUN_MIN_WALL_HEIGHT,
  WALLRUN_PROBE_DIST,
  WALLRUN_SAME_WALL_LOCKOUT,
  WALLRUN_SPEED,
} from '../core/Constants.ts';
import { clamp, easeInOutSine, lerp, moveTowards, smoothstep } from '../core/MathUtils.ts';
import {
  applyFriction,
  depthAlongDir,
  moveTowardsXZ,
  setHorizontal,
  SPEED_EPS,
} from './PlayerPhysics.ts';
import {
  forwardX,
  forwardZ,
  rightX,
  rightZ,
  type PlayerState,
  type Stance,
} from './PlayerState.ts';

/** Everything the parkour system needs to know about this step's input. */
export interface MoveIntent {
  /** Unit length world-space movement wish (zero when there is no input). */
  wishX: number;
  wishZ: number;
  hasInput: boolean;
  forwardHeld: boolean;
  sprintHeld: boolean;
  slideHeld: boolean;
  jumpHeld: boolean;
  /** True while a (buffered) vault press is still live. */
  vaultRequested: boolean;
}

type StanceMode = 'none' | 'slide' | 'crouch';

interface ScriptedMove {
  kind: 'vault' | 'mantle';
  elapsed: number;
  duration: number;
  /** Start (feet). */
  sx: number;
  sy: number;
  sz: number;
  /** Verified destination (feet). */
  ex: number;
  ey: number;
  ez: number;
  /** World Y the feet must reach at the apex of a vault arc. */
  clearY: number;
  dirX: number;
  dirZ: number;
  exitSpeed: number;
}

/* --------------------------------------------------------- local constants */

/** Height above the feet that the sideways wall probe is fired from (chest). */
const WALL_PROBE_HEIGHT = PLAYER_HEIGHT_STAND * 0.6;
/** How hard the player is pulled into the wall so contact is never lost. */
const WALL_STICK_SPEED = 2.4;
/** Rate at which the wall run drives the tangent speed towards WALLRUN_SPEED. */
const WALLRUN_ACCEL = GROUND_ACCEL * 0.4;
/** A wall run needs at least this much of its speed pointing along the wall. */
const WALLRUN_MIN_TANGENT = WALLRUN_MIN_SPEED * 0.6;
/** Below this fraction of the minimum speed the wall run drops off. */
const WALLRUN_DROP_SPEED = WALLRUN_MIN_SPEED * 0.75;
/** Height above the feet the forward vault probe is fired from. */
const VAULT_PROBE_HEIGHT = 0.28;
/** Extra margin past the far face of a vaulted obstacle before we land. */
const VAULT_LANDING_MARGIN = 0.2;
/** How far the feet clear the top of a vaulted obstacle at the apex. */
const VAULT_APEX_CLEARANCE = 0.06;
/** Heights above the feet used to look for a mantle-able ledge. */
const MANTLE_PROBE_HEIGHTS = [0.15, 0.85, 1.55];
/** Inset past the ledge face where the player is placed. */
const MANTLE_LANDING_INSET = PLAYER_RADIUS + 0.16;
/** Matches CollisionWorld's own ground tolerance. */
const GROUND_SNAP_TOL = 0.06;
/** Upward speed above which a mantle is not offered (still climbing a jump). */
const MANTLE_MAX_RISE_SPEED = 1.5;

export class ParkourSystem {
  private world: CollisionWorld;

  /* --- slide / crouch ---------------------------------------------------- */
  private stanceMode: StanceMode = 'none';
  private slideCooldown = 0;

  /* --- wall run ---------------------------------------------------------- */
  private wall: Collider | null = null;
  private wallSide: -1 | 1 = 1;
  private wallNormalX = 0;
  private wallNormalZ = 0;
  private wallTangentX = 0;
  private wallTangentZ = 0;
  /** Collider the player most recently let go of. */
  private lockedWallId = -1;
  private wallLockout = 0;
  /** Cleared on wall release, set again the moment the feet touch the floor. */
  private groundedSinceWall = true;

  /* --- scripted moves ---------------------------------------------------- */
  private move: ScriptedMove | null = null;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  /* ----------------------------------------------------------- accessors */

  /**
   * Momentum the player is carrying through the active scripted move.
   *
   * `state.velocity` during a vault/mantle is the derivative of an eased path,
   * which swings between ~0 and ~1.57x the mean. That is the right thing for
   * collision bookkeeping but the wrong thing to show the player, so HUD, FOV,
   * wind and the view model read this instead.
   */
  get scriptedSpeed(): number {
    return this.move ? this.move.exitSpeed : 0;
  }

  get inScriptedMove(): boolean {
    return this.move !== null;
  }

  get wallRunning(): boolean {
    return this.wall !== null;
  }

  get sliding(): boolean {
    return this.stanceMode === 'slide';
  }

  get crouching(): boolean {
    return this.stanceMode === 'crouch';
  }

  /** True while the collision box is the short one. */
  get lowered(): boolean {
    return this.stanceMode !== 'none';
  }

  stance(): Stance {
    return this.stanceMode === 'none' ? 'stand' : 'slide';
  }

  collisionHeight(): number {
    return this.stanceMode === 'none' ? PLAYER_HEIGHT_STAND : PLAYER_HEIGHT_SLIDE;
  }

  /** Full reset - used by `PlayerController.respawn()`. */
  reset(): void {
    this.stanceMode = 'none';
    this.slideCooldown = 0;
    this.wall = null;
    this.wallSide = 1;
    this.wallNormalX = 0;
    this.wallNormalZ = 0;
    this.wallTangentX = 0;
    this.wallTangentZ = 0;
    this.lockedWallId = -1;
    this.wallLockout = 0;
    this.groundedSinceWall = true;
    this.move = null;
  }

  /** Called whenever the player is standing on something. */
  onGrounded(): void {
    this.groundedSinceWall = true;
  }

  canStandUp(state: PlayerState): boolean {
    return this.world.boxFits(
      state.position.x,
      state.position.y,
      state.position.z,
      PLAYER_RADIUS,
      PLAYER_HEIGHT_STAND,
    );
  }

  /* --------------------------------------------------------------- slide */

  /**
   * Slide / crouch state machine. Runs before the movement integration so the
   * collision height for this step is already correct.
   */
  updateSlide(state: PlayerState, intent: MoveIntent, dt: number): void {
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);

    if (this.stanceMode === 'slide') {
      state.slideTime += dt;
      const speed = state.velocity.horizontalLength();
      // A slide ends on its own timer, when it runs out of speed, when the key
      // is let go, or when the player leaves the ground entirely.
      const wantsEnd =
        state.slideTime >= SLIDE_MAX_TIME ||
        speed < SLIDE_EXIT_SPEED ||
        !intent.slideHeld ||
        (!state.grounded && state.airTime > 0.12);
      if (wantsEnd) this.endSlide(state);
      return;
    }

    if (this.stanceMode === 'crouch') {
      // Stuck (or deliberately) crouched: stand back up as soon as the key is
      // released AND there is actually room for the tall collision box.
      if (!intent.slideHeld && this.canStandUp(state)) {
        this.stanceMode = 'none';
        this.slideCooldown = Math.max(this.slideCooldown, SLIDE_COOLDOWN);
      }
      return;
    }

    if (!intent.slideHeld || !state.grounded) return;
    const speed = state.velocity.horizontalLength();
    if (speed >= SLIDE_ENTRY_SPEED && this.slideCooldown <= 0) {
      this.beginSlide(state, speed);
    } else if (speed < SLIDE_ENTRY_SPEED) {
      // Too slow to slide: duck instead so the player can still creep under
      // things (and so holding the key does not silently do nothing).
      this.stanceMode = 'crouch';
    }
  }

  private beginSlide(state: PlayerState, speed: number): void {
    const v = state.velocity;
    let dx: number;
    let dz: number;
    if (speed > SPEED_EPS) {
      dx = v.x / speed;
      dz = v.z / speed;
    } else {
      dx = forwardX(state.yaw);
      dz = forwardZ(state.yaw);
    }
    // Sliding out of a sprint is rewarded with a boost, but never past the cap.
    setHorizontal(v, dx, dz, Math.min(speed + SLIDE_BOOST, SLIDE_MAX_SPEED));
    this.stanceMode = 'slide';
    state.slideTime = 0;
    state.events.slideStart = true;
  }

  /**
   * Ends the slide. If there is no headroom the player stays low in a forced
   * crouch rather than being popped into the ceiling.
   */
  private endSlide(state: PlayerState): void {
    state.events.slideEnd = true;
    state.slideTime = 0;
    if (this.canStandUp(state)) {
      this.stanceMode = 'none';
      this.slideCooldown = SLIDE_COOLDOWN;
    } else {
      this.stanceMode = 'crouch';
    }
  }

  /**
   * Cancels the low stance for a jump. Returns false when there is no headroom,
   * in which case the jump must be refused (you cannot stand up under a duct).
   * The current speed is deliberately kept: jumping out of a slide is fast.
   */
  releaseLowStanceForJump(state: PlayerState): boolean {
    if (this.stanceMode === 'none') return true;
    if (!this.canStandUp(state)) return false;
    if (this.stanceMode === 'slide') state.events.slideEnd = true;
    this.stanceMode = 'none';
    this.slideCooldown = SLIDE_COOLDOWN;
    state.slideTime = 0;
    return true;
  }

  /** Slide physics: heavy drag, almost no steering authority. */
  driveSlide(state: PlayerState, intent: MoveIntent, dt: number): void {
    const v = state.velocity;
    applyFriction(v, SLIDE_FRICTION, dt);
    const speed = Math.min(v.horizontalLength(), SLIDE_MAX_SPEED);
    if (speed <= SPEED_EPS) return;
    if (intent.hasInput) {
      // Steering keeps the magnitude and only rotates the line of the slide.
      moveTowardsXZ(v, intent.wishX * speed, intent.wishZ * speed, SLIDE_STEER * dt);
    }
    // Re-clamp in case the boost plus a steer nudged us over the cap.
    const after = v.horizontalLength();
    if (after > SLIDE_MAX_SPEED) {
      const s = SLIDE_MAX_SPEED / after;
      v.x *= s;
      v.z *= s;
    }
  }

  /* ------------------------------------------------------------ wall run */

  /**
   * Drives an active wall run, or tries to latch onto a new wall.
   * Must be called while airborne state is still from the previous step.
   */
  updateWallRun(state: PlayerState, dt: number): void {
    this.wallLockout = Math.max(0, this.wallLockout - dt);

    if (this.wall) {
      this.continueWallRun(state, dt);
      return;
    }
    if (state.grounded || this.lowered) return;
    this.tryStartWallRun(state);
  }

  private continueWallRun(state: PlayerState, dt: number): void {
    const v = state.velocity;

    // Touching the floor always ends a wall run (and re-arms the same wall).
    if (state.grounded) {
      this.endWallRun(state);
      return;
    }

    state.wallRunTime += dt;
    if (state.wallRunTime >= WALLRUN_MAX_TIME) {
      this.endWallRun(state);
      return;
    }

    // Re-probe: the wall may have ended, or we may have slid onto the next box
    // of a wall built from several colliders (allowed, same facing only).
    const hit = this.probeWall(state, this.wallSide);
    if (
      !hit ||
      hit.nx !== this.wallNormalX ||
      hit.nz !== this.wallNormalZ ||
      hit.collider.maxY < state.position.y + WALLRUN_MIN_WALL_HEIGHT * 0.5
    ) {
      this.endWallRun(state);
      return;
    }
    this.wall = hit.collider;

    // Jumping off takes priority over everything else.
    if (state.jumpBufferTimer > 0) {
      this.wallJump(state);
      return;
    }

    // Drive the speed along the wall towards WALLRUN_SPEED.
    const tangentSpeed = v.x * this.wallTangentX + v.z * this.wallTangentZ;
    if (tangentSpeed < WALLRUN_DROP_SPEED) {
      this.endWallRun(state);
      return;
    }
    const next = moveTowards(tangentSpeed, WALLRUN_SPEED, WALLRUN_ACCEL * dt);
    setHorizontal(v, this.wallTangentX, this.wallTangentZ, next);
    // Gentle pull towards the wall so contact survives small gaps; it is
    // stripped again by `projectWallVelocity()` right after the integration.
    v.x -= this.wallNormalX * WALL_STICK_SPEED;
    v.z -= this.wallNormalZ * WALL_STICK_SPEED;

    // Strongly reduced gravity - this is what makes a wall run feel weightless.
    v.y -= WALLRUN_GRAVITY * dt;

    state.wallSide = this.wallSide;
    state.wallNormalX = this.wallNormalX;
    state.wallNormalZ = this.wallNormalZ;
  }

  /** Re-projects the velocity onto the wall after the collision pass. */
  projectWallVelocity(state: PlayerState): void {
    if (!this.wall) return;
    const v = state.velocity;
    const tangentSpeed = v.x * this.wallTangentX + v.z * this.wallTangentZ;
    setHorizontal(v, this.wallTangentX, this.wallTangentZ, Math.max(0, tangentSpeed));
  }

  private probeWall(state: PlayerState, side: -1 | 1): RayHit | null {
    const dx = rightX(state.yaw) * side;
    const dz = rightZ(state.yaw) * side;
    return this.world.raycast(
      state.position.x,
      state.position.y + WALL_PROBE_HEIGHT,
      state.position.z,
      dx,
      0,
      dz,
      WALLRUN_PROBE_DIST,
      F_SOLID | F_WALLRUN,
    );
  }

  private tryStartWallRun(state: PlayerState): boolean {
    const v = state.velocity;
    const speed = v.horizontalLength();
    if (speed < WALLRUN_MIN_SPEED) return false;

    // Prefer the side the player is actually drifting towards.
    const rx = rightX(state.yaw);
    const rz = rightZ(state.yaw);
    const lateral = v.x * rx + v.z * rz;
    const order: Array<-1 | 1> = lateral >= 0 ? [1, -1] : [-1, 1];

    for (let i = 0; i < order.length; i++) {
      const side = order[i];
      const hit = this.probeWall(state, side);
      if (!hit) continue;
      const c = hit.collider;

      // Anti-exploit: the wall we just let go of is dead until we land again.
      if (c.id === this.lockedWallId && (this.wallLockout > 0 || !this.groundedSinceWall)) {
        continue;
      }
      // The wall must be a real wall, not a knee-high lip.
      if (c.maxY < state.position.y + WALLRUN_MIN_WALL_HEIGHT) continue;
      if (hit.nx === 0 && hit.nz === 0) continue;

      // Tangent: rotate the (player facing) wall normal 90 degrees and pick the
      // sense that agrees with where the player is going.
      let tx = -hit.nz;
      let tz = hit.nx;
      const mvx = speed > SPEED_EPS ? v.x / speed : forwardX(state.yaw);
      const mvz = speed > SPEED_EPS ? v.z / speed : forwardZ(state.yaw);
      if (tx * mvx + tz * mvz < 0) {
        tx = -tx;
        tz = -tz;
      }

      // Both the travel direction and the look direction must be inside
      // WALLRUN_MAX_ANGLE of that tangent, otherwise this was a head-on bonk.
      const cosLimit = Math.cos(WALLRUN_MAX_ANGLE);
      if (tx * mvx + tz * mvz < cosLimit) continue;
      if (tx * forwardX(state.yaw) + tz * forwardZ(state.yaw) < cosLimit) continue;

      const tangentSpeed = v.x * tx + v.z * tz;
      if (tangentSpeed < WALLRUN_MIN_TANGENT) continue;

      // --- latch ---------------------------------------------------------
      this.wall = c;
      this.wallSide = side;
      this.wallNormalX = hit.nx;
      this.wallNormalZ = hit.nz;
      this.wallTangentX = tx;
      this.wallTangentZ = tz;
      if (this.lockedWallId !== c.id) this.lockedWallId = -1;

      setHorizontal(v, tx, tz, tangentSpeed);
      if (v.y < WALLRUN_ENTRY_LIFT) v.y = WALLRUN_ENTRY_LIFT;

      state.wallRunTime = 0;
      state.coyoteTimer = 0;
      state.wallSide = side;
      state.wallNormalX = hit.nx;
      state.wallNormalZ = hit.nz;
      state.events.wallRunStart = true;
      return true;
    }
    return false;
  }

  private wallJump(state: PlayerState): void {
    const v = state.velocity;
    // Keep up to WALLRUN_JUMP_FORWARD of the speed we had along the wall, and
    // push out along the wall normal so the player really leaves the surface.
    const tangentSpeed = clamp(
      v.x * this.wallTangentX + v.z * this.wallTangentZ,
      0,
      WALLRUN_JUMP_FORWARD,
    );
    v.x = this.wallNormalX * WALLRUN_JUMP_OUT + this.wallTangentX * tangentSpeed;
    v.z = this.wallNormalZ * WALLRUN_JUMP_OUT + this.wallTangentZ * tangentSpeed;
    v.y = WALLRUN_JUMP_UP;
    state.jumpBufferTimer = 0;
    state.coyoteTimer = 0;
    state.events.jumped = true;
    state.events.wallJump = true;
    this.endWallRun(state);
  }

  private endWallRun(state: PlayerState): void {
    if (this.wall) this.lockedWallId = this.wall.id;
    this.wall = null;
    this.wallLockout = WALLRUN_SAME_WALL_LOCKOUT;
    this.groundedSinceWall = false;
    state.wallSide = 0;
    state.wallNormalX = 0;
    state.wallNormalZ = 0;
    state.wallRunTime = 0;
    state.events.wallRunEnd = true;
  }

  /* --------------------------------------------------------------- vault */

  /**
   * Vault over a shallow obstacle. Triggered by the vault key, or automatically
   * when the player sprints forward into something vaultable.
   */
  tryVault(state: PlayerState, intent: MoveIntent): boolean {
    if (this.move || this.lowered) return false;
    if (!state.grounded && state.coyoteTimer <= 0) return false;

    const wants = intent.vaultRequested || (state.sprinting && intent.forwardHeld);
    if (!wants) return false;

    const v = state.velocity;
    const speed = v.horizontalLength();
    if (speed < VAULT_MIN_SPEED) return false;

    // Travel direction: where the player is actually going.
    const dx = v.x / speed;
    const dz = v.z / speed;

    const oy = state.position.y + VAULT_PROBE_HEIGHT;
    const hit = this.world.raycast(
      state.position.x,
      oy,
      state.position.z,
      dx,
      0,
      dz,
      VAULT_PROBE_DIST,
      F_SOLID,
    );
    if (!hit) return false;

    const c = hit.collider;
    if (c.flags & F_NO_CLIMB) return false;

    const topRel = c.maxY - state.position.y;
    if (topRel < VAULT_MIN_HEIGHT || topRel > VAULT_MAX_HEIGHT) return false;

    const depth = depthAlongDir(c, state.position.x, state.position.z, dx, dz);
    if (!(depth <= VAULT_MAX_DEPTH)) return false;

    // Where we come down: just past the far face of the obstacle.
    const exitDist = hit.distance + depth + PLAYER_RADIUS + VAULT_LANDING_MARGIN;
    const landX = state.position.x + dx * exitDist;
    const landZ = state.position.z + dz * exitDist;
    let landY = this.world.floorBelow(landX, c.maxY + 0.05, landZ, PLAYER_RADIUS, 2.5);
    if (landY === null) landY = state.position.y; // vaulting out over a drop
    if (landY > c.maxY + 1e-3) return false;

    // The player tucks over the top: check there is room above the obstacle...
    const midDist = hit.distance + depth * 0.5;
    if (
      !this.world.boxFits(
        state.position.x + dx * midDist,
        c.maxY + 0.04,
        state.position.z + dz * midDist,
        PLAYER_RADIUS,
        PLAYER_HEIGHT_SLIDE,
      )
    ) {
      return false;
    }
    // ...and that they can actually stand where they are going to be put.
    if (!this.world.boxFits(landX, landY, landZ, PLAYER_RADIUS, PLAYER_HEIGHT_STAND)) return false;

    this.move = {
      kind: 'vault',
      elapsed: 0,
      duration: VAULT_DURATION,
      sx: state.position.x,
      sy: state.position.y,
      sz: state.position.z,
      ex: landX,
      ey: landY,
      ez: landZ,
      clearY: c.maxY + VAULT_APEX_CLEARANCE,
      dirX: dx,
      dirZ: dz,
      exitSpeed: Math.max(VAULT_EXIT_SPEED, speed),
    };
    this.beginScripted(state, 'vault');
    state.events.vaultStart = true;
    return true;
  }

  /* -------------------------------------------------------------- mantle */

  /**
   * Ledge recovery. Offered when the player is falling (or at the top of a
   * jump) next to a ledge they can reach, and when they are stood pressing
   * forward into one.
   */
  tryMantle(state: PlayerState, intent: MoveIntent): boolean {
    if (this.move || this.lowered) return false;
    if (!intent.forwardHeld && !intent.vaultRequested) return false;
    if (state.grounded) {
      // Standing mantle: only when actually pushing into the surface.
      if (!intent.hasInput) return false;
    } else if (state.velocity.y > MANTLE_MAX_RISE_SPEED) {
      // Still shooting upwards - let the jump play out first.
      return false;
    }

    const dx = forwardX(state.yaw);
    const dz = forwardZ(state.yaw);
    // Airborne ledge recovery reaches out; a standing mantle only fires once the
    // player is practically touching the surface, so a sprint is never cut short
    // by a lip that is still a stride away (a vault handles those).
    const reach = state.grounded ? PLAYER_RADIUS + 0.14 : MANTLE_PROBE_DIST;

    for (let i = 0; i < MANTLE_PROBE_HEIGHTS.length; i++) {
      const h = MANTLE_PROBE_HEIGHTS[i];
      if (h >= PLAYER_HEIGHT_STAND) continue;
      const hit = this.world.raycast(
        state.position.x,
        state.position.y + h,
        state.position.z,
        dx,
        0,
        dz,
        reach,
        F_SOLID,
      );
      if (!hit) continue;
      const c = hit.collider;
      if (c.flags & F_NO_CLIMB) continue;

      const topRel = c.maxY - state.position.y;
      if (topRel < MANTLE_MIN_HEIGHT || topRel > MANTLE_MAX_HEIGHT) continue;

      const landX = state.position.x + dx * (hit.distance + MANTLE_LANDING_INSET);
      const landZ = state.position.z + dz * (hit.distance + MANTLE_LANDING_INSET);
      const landY = c.maxY;

      // There must be a full standing volume free on top of the ledge...
      if (!this.world.boxFits(landX, landY + 0.02, landZ, PLAYER_RADIUS, MANTLE_CLEARANCE)) {
        continue;
      }
      // ...and something solid directly under the feet once we are up there.
      const floor = this.world.floorBelow(landX, landY + 0.05, landZ, PLAYER_RADIUS, 0.3);
      if (floor === null || Math.abs(floor - landY) > 0.2) continue;

      // MANTLE_DURATION is the time for a full height climb; a shallow ledge is
      // proportionally quicker so a sprint is not stalled by a 0.5 m lip.
      const climb = clamp(topRel / MANTLE_MAX_HEIGHT, 0.45, 1);

      this.move = {
        kind: 'mantle',
        elapsed: 0,
        duration: MANTLE_DURATION * climb,
        sx: state.position.x,
        sy: state.position.y,
        sz: state.position.z,
        ex: landX,
        ey: landY,
        ez: landZ,
        clearY: landY,
        dirX: dx,
        dirZ: dz,
        exitSpeed: MANTLE_EXIT_SPEED,
      };
      this.beginScripted(state, 'mantle');
      state.events.mantleStart = true;
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------ scripted moves */

  private beginScripted(state: PlayerState, kind: 'vault' | 'mantle'): void {
    state.mode = kind;
    state.grounded = false;
    state.actionProgress = 0;
    state.airTime = 0;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    state.wallSide = 0;
    state.wallNormalX = 0;
    state.wallNormalZ = 0;
    state.wallRunTime = 0;
    this.stanceMode = 'none';
  }

  /**
   * Advances a vault/mantle. The player is placed directly on the interpolated
   * path - gravity, input and collision are all ignored for the duration, which
   * is safe because the destination was validated with `boxFits()` on entry.
   */
  updateScriptedMove(state: PlayerState, dt: number): void {
    const m = this.move;
    if (!m) return;

    m.elapsed = Math.min(m.duration, m.elapsed + dt);
    const u = m.duration > 0 ? m.elapsed / m.duration : 1;
    state.actionProgress = u;
    state.mode = m.kind;

    if (m.kind === 'vault') {
      // Smooth in/out along the ground track, plus a sine arc that puts the
      // feet exactly `clearY` high at the midpoint so we skim the obstacle.
      const e = easeInOutSine(u);
      const baseY = lerp(m.sy, m.ey, e);
      const arc = Math.max(0, m.clearY - (m.sy + m.ey) * 0.5);
      state.position.set(
        lerp(m.sx, m.ex, e),
        baseY + arc * Math.sin(Math.PI * u),
        lerp(m.sz, m.ez, e),
      );
    } else {
      // Mantle: pull up first, step forward second (the two phases overlap a
      // little so it reads as one fluid movement and never clips the wall).
      const up = smoothstep(u / 0.62);
      const fwd = smoothstep((u - 0.3) / 0.7);
      state.position.set(lerp(m.sx, m.ex, fwd), lerp(m.sy, m.ey, up), lerp(m.sz, m.ez, fwd));
    }

    // Report the real path velocity so the HUD/camera/audio stay honest.
    if (dt > 0) {
      state.velocity.set(
        (state.position.x - state.prevPosition.x) / dt,
        (state.position.y - state.prevPosition.y) / dt,
        (state.position.z - state.prevPosition.z) / dt,
      );
    }

    if (m.elapsed >= m.duration) {
      state.position.set(m.ex, m.ey, m.ez);
      state.velocity.set(m.dirX * m.exitSpeed, 0, m.dirZ * m.exitSpeed);
      // The exit point came from floorBelow()/a validated boxFits(), so the
      // feet are resting on a surface. Saying otherwise makes the next step
      // treat the 2 mm settle as a landing.
      state.grounded =
        this.world.groundUnder(state.position, PLAYER_RADIUS, GROUND_SNAP_TOL) !== null;
      state.actionProgress = 0;
      state.mode = 'air';
      this.move = null;
    }
  }
}
