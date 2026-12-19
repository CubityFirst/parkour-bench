/**
 * Detection and execution of the parkour moves: slide, wall run, vault and
 * mantle. The PlayerController decides WHEN a move may start (state machine,
 * input, events); this class answers "is it possible right here?" and carries
 * the move out on the shared PlayerPhysics body.
 *
 * Pure TypeScript (no three.js, no DOM).
 */
import type { Vec3Like } from '../core/types';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import { SKIN } from './PlayerPhysics';
import type { PlayerPhysics } from './PlayerPhysics';
import type { Tuning } from './Tuning';

// ---------------------------------------------------------------------------
// Scripted moves (vault / mantle)
// ---------------------------------------------------------------------------

type Ease = 'linear' | 'easeOut' | 'easeIn';

/** One leg of a scripted move, in (distance along the move direction, height above the start). */
interface MoveSegment {
  /** Normalized time (0..1) at which this segment ends. */
  endTime: number;
  fromAlong: number;
  fromUp: number;
  toAlong: number;
  toUp: number;
  alongEase: Ease;
  upEase: Ease;
}

/**
 * A short scripted move over (vault) or onto (mantle) geometry. The whole
 * path has been checked against the world when the move was planned, so the
 * controller can simply place the player along it.
 */
export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  /** Seconds. */
  duration: number;
  /** Height of the obstacle / ledge top above the feet at the start. */
  height: number;
  /** Collision height of the player during the move. */
  bodyHeight: number;
  startX: number;
  startY: number;
  startZ: number;
  /** Horizontal unit direction of the move. */
  dirX: number;
  dirZ: number;
  /** Horizontal speed (along dir) the player leaves the move with. */
  exitSpeed: number;
  /**
   * Height of the ground at the end of the move relative to the start (the
   * far-side floor of a vault, the top of the obstacle a vault ends on, the
   * ledge of a mantle). The camera uses it to carry the head on a low arc
   * instead of following the feet over the obstacle.
   */
  groundRise: number;
  /** A vault that ends standing ON the obstacle (false: it goes right over). Always false for a mantle. */
  onto: boolean;
  segments: MoveSegment[];
}

function applyEase(ease: Ease, t: number): number {
  if (ease === 'easeOut') return Math.sin(t * Math.PI * 0.5);
  if (ease === 'easeIn') return 1 - Math.cos(t * Math.PI * 0.5);
  return t;
}

/** Feet position of a scripted move at `progress` (0..1). */
export function sampleScriptedMove(move: ScriptedMove, progress: number, out: Vec3Like): void {
  const u = progress <= 0 ? 0 : progress >= 1 ? 1 : progress;
  const segments = move.segments;
  // Find the segment that contains `u` and the normalized time at which it starts.
  let index = 0;
  while (index < segments.length - 1 && u > segments[index]!.endTime) index++;
  const segment = segments[index]!;
  const segmentStart = index > 0 ? segments[index - 1]!.endTime : 0;
  const span = segment.endTime - segmentStart;
  const local = span > 1e-9 ? Math.min(1, Math.max(0, (u - segmentStart) / span)) : 1;
  const along = segment.fromAlong + (segment.toAlong - segment.fromAlong) * applyEase(segment.alongEase, local);
  const up = segment.fromUp + (segment.toUp - segment.fromUp) * applyEase(segment.upEase, local);
  out.x = move.startX + move.dirX * along;
  out.y = move.startY + up;
  out.z = move.startZ + move.dirZ * along;
}

// ---------------------------------------------------------------------------
// Wall run
// ---------------------------------------------------------------------------

/** A wall face found beside the player. Walls are axis aligned, so the normal is +-X or +-Z. */
export interface WallContact {
  /** True when the wall's normal is along X (the wall runs along Z). */
  normalAlongX: boolean;
  /** +1 / -1: sign of the outward normal (pointing from the wall towards the player). */
  normalSign: number;
  /** World coordinate of the wall face along the normal axis. */
  plane: number;
  /** Distance between the player box and the wall face. */
  gap: number;
}

export type WallRunStep = 'running' | 'timeout' | 'wallEnded' | 'blocked' | 'landed';

/**
 * A wall that was run on since the last landing: its facing, its plane and the
 * stretch along the wall that forms one continuous surface. Another wall in
 * the same plane further along (behind a real gap) is a different wall.
 */
interface UsedWall {
  normalAlongX: boolean;
  normalSign: number;
  plane: number;
  from: number;
  to: number;
}

/** Heights above the feet (m) where a wall face must exist to START a wall run. */
const WALL_START_PROBES = [0.3, 1.0, 1.6] as const;
/** Height above the feet where the wall must still exist to KEEP running. */
const WALL_KEEP_PROBE = 0.9;
/** Faces found by the probes must lie in one plane within this tolerance. */
const WALL_PLANE_TOLERANCE = 0.06;
/** Two wall faces closer than this (same axis and facing) count as "the same wall" for the re-attach rule. */
const SAME_WALL_TOLERANCE = 0.15;
/** Wall pieces separated by less than this along the wall belong to the same continuous wall. */
const WALL_JOIN_TOLERANCE = 0.4;
/** How far along a wall its continuous extent is searched. */
const WALL_EXTENT_SEARCH = 80;
/** A wall run needs at least this share of the horizontal speed to point along the wall (approach angle up to ~55 degrees). */
const WALL_MIN_ALONG_FRACTION = 0.57;
/**
 * The long reach (wallRunReach) is only for a runner moving almost parallel to the
 * wall: at least this share of the horizontal speed along it (within ~23 degrees).
 * Anyone coming in at a steeper angle attaches only from wallRunAngledReach, so a
 * wall ahead-and-to-the-side never pulls a runner off their line.
 */
const WALL_FAR_ALONG_FRACTION = 0.92;
/**
 * Attaching while falling no faster than this (m/s) still gets the full entry
 * lift: that covers the whole descent of a normal jump, so a wall run started
 * late in a jump carries exactly as far as one started at take-off. Only a
 * real fall keeps part of its downward speed.
 */
const WALL_ENTRY_FREE_FALL_SPEED = 10;
/** Two wall faces within this distance of each other are "equally near" for the runnable check. */
const WALL_FACE_TIE = 2e-3;
/** A predicted path (see ParkourSystem.followPath) is followed in steps of this length (s)... */
const PREDICT_STEP = 1 / 40;
/** ...until it has come down this far below the height it started from. */
const PREDICT_MAX_DROP = 4;
/** A ledge a predicted path runs into counts as within reach when its top is this far inside the mantle height. */
const PREDICT_GRAB_MARGIN = 0.3;

/** Where a predicted path leads: onto something, into a face that stops it, or (so far) nowhere. */
type PathEnd = 'support' | 'blocked' | 'free';

/** Spacing of the samples used to scan for a vault obstacle and to verify scripted paths. */
const VAULT_SCAN_STEP = 0.05;
const PATH_CHECK_STEP = 0.02;
/** The far-side floor may be this far below the feet for the vault to carry the player all the way down to it. */
const VAULT_MAX_SCRIPTED_DROP = 0.6;
/** Extra height above a ledge the mantle lifts the feet to before moving forward. */
const MANTLE_CLEARANCE = 0.04;
/**
 * A vault that leaves the player in the air behind the obstacle needs something
 * to come down on: a surface at most this far below the take-off level, within
 * VAULT_DROP_PROBE_FROM..VAULT_DROP_PROBE_TO metres past the end of the vault.
 * A parapet or railing with only the street behind it is not a vault target.
 */
const VAULT_MAX_AIR_DROP = 4;
const VAULT_DROP_PROBE_FROM = 0.3;
const VAULT_DROP_PROBE_TO = 1.3;
/** A vault that ends standing ON a deep obstacle needs something under the point this far ahead of the end pose. */
const VAULT_ONTO_RUN_OUT = 1.3;
/** Half width of the strip probed for that surface, and for the support under a "vault onto" end pose. */
const SUPPORT_PROBE_HALF_WIDTH = 0.08;
/** A ledge counts as narrow when there is no floor within this distance past the end of the mantle... */
const NARROW_LEDGE_PROBE = 0.6;
/** ...whose top is at most this far below the ledge. */
const NARROW_LEDGE_MAX_STEP_DOWN = 1.0;

export class ParkourSystem {
  // --- Slide ----------------------------------------------------------------
  /** Seconds since the current slide started. */
  slideTime = 0;
  private slideCooldownTimer = 0;
  private slideBoostTimer = 0;

  // --- Wall run -------------------------------------------------------------
  wallActive = false;
  /** Outward wall normal (unit, horizontal). */
  wallNormalX = 0;
  wallNormalZ = 0;
  /** Direction of travel along the wall (unit, horizontal). */
  wallTangentX = 0;
  wallTangentZ = 0;
  /** -1 = wall on the runner's left, +1 = on the right. */
  wallSide: -1 | 1 = 1;
  /** Seconds since the current wall run started. */
  wallTime = 0;
  /** Current speed along the wall. */
  wallSpeed = 0;
  private wallNormalAlongX = false;
  private wallPlane = 0;
  /** Counts down after leaving a wall: no new wall run and no mantle while it runs. */
  private wallCooldownTimer = 0;
  /** Wall runs since the last time the player was grounded. */
  private wallChainCount = 0;
  /** Walls used since the last time the player was grounded (they cannot be re-attached). */
  private readonly usedWalls: UsedWall[] = [];

  private readonly world: CollisionWorld;
  private readonly physics: PlayerPhysics;
  private readonly tuning: Tuning;
  private readonly scratch: Collider[] = [];
  private readonly candidates: Collider[] = [];
  private readonly samplePoint: Vec3Like = { x: 0, y: 0, z: 0 };
  /** Feet position and vertical speed of the path being predicted by followPath(). */
  private readonly predicted = { x: 0, y: 0, z: 0, velocityY: 0 };

  constructor(world: CollisionWorld, physics: PlayerPhysics, tuning: Tuning) {
    this.world = world;
    this.physics = physics;
    this.tuning = tuning;
  }

  /** Forgets everything (respawn). */
  reset(): void {
    this.slideTime = 0;
    this.slideCooldownTimer = 0;
    this.slideBoostTimer = 0;
    this.wallActive = false;
    this.wallNormalX = 0;
    this.wallNormalZ = 0;
    this.wallTangentX = 0;
    this.wallTangentZ = 0;
    this.wallSide = 1;
    this.wallTime = 0;
    this.wallSpeed = 0;
    this.wallPlane = 0;
    this.wallCooldownTimer = 0;
    this.wallChainCount = 0;
    this.usedWalls.length = 0;
  }

  /** Advances the cooldown timers. Call once per fixed step. */
  tick(dt: number): void {
    if (this.slideCooldownTimer > 0) this.slideCooldownTimer -= dt;
    if (this.slideBoostTimer > 0) this.slideBoostTimer -= dt;
    if (this.wallCooldownTimer > 0) this.wallCooldownTimer -= dt;
  }

  /** Touching the ground re-arms the wall-run rules (chain counter, used walls). */
  onGrounded(): void {
    this.wallChainCount = 0;
    this.usedWalls.length = 0;
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  canStartSlide(): boolean {
    const v = this.physics.velocity;
    return this.slideCooldownTimer <= 0 && Math.hypot(v.x, v.z) >= this.tuning.slideMinStartSpeed;
  }

  /**
   * Starts a slide: the box drops to slide height and the speed gets a small
   * boost. The boost is capped at slideMaxSpeed and is on a cooldown, so
   * slide - jump - slide chains can never build unbounded speed. A player
   * already faster than the cap is never slowed down by starting a slide.
   */
  beginSlide(): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    this.physics.height = t.slideHeight;
    this.slideTime = 0;
    const speed = Math.hypot(v.x, v.z);
    if (this.slideBoostTimer <= 0 && speed > 0 && speed < t.slideMaxSpeed) {
      const boosted = Math.min(speed + t.slideBoost, t.slideMaxSpeed);
      v.x *= boosted / speed;
      v.z *= boosted / speed;
      this.slideBoostTimer = t.slideBoostCooldown;
    }
  }

  /**
   * Slide velocity for one step: friction slows it down, and the direction can
   * be steered a little towards the wish direction (unit vector, ignored when
   * `hasInput` is false).
   */
  updateSlide(dt: number, wishX: number, wishZ: number, hasInput: boolean): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    this.slideTime += dt;
    const speed = Math.hypot(v.x, v.z);
    if (speed <= 1e-6) return;
    let dirX = v.x / speed;
    let dirZ = v.z / speed;
    if (hasInput) {
      // Signed angle from the slide direction to the wish direction.
      const cross = dirX * wishZ - dirZ * wishX;
      const dot = dirX * wishX + dirZ * wishZ;
      const angle = Math.atan2(cross, dot);
      const turn = Math.max(-t.slideSteer * dt, Math.min(t.slideSteer * dt, angle));
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const rotatedX = dirX * cos - dirZ * sin;
      const rotatedZ = dirX * sin + dirZ * cos;
      dirX = rotatedX;
      dirZ = rotatedZ;
    }
    const newSpeed = Math.max(0, speed - t.slideFriction * dt);
    v.x = dirX * newSpeed;
    v.z = dirZ * newSpeed;
  }

  /** True when the running slide is over (too slow, too long, or key released after the minimum time). */
  slideShouldEnd(slideHeld: boolean): boolean {
    const t = this.tuning;
    const v = this.physics.velocity;
    if (Math.hypot(v.x, v.z) < t.slideEndSpeed) return true;
    if (this.slideTime >= t.slideMaxTime) return true;
    return !slideHeld && this.slideTime >= t.slideMinTime;
  }

  endSlide(): void {
    this.slideCooldownTimer = this.tuning.slideCooldown;
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  /**
   * Looks for a wall the airborne player could start running on right now:
   * fast enough, moving mostly ALONG a tall wall face that is right beside the
   * box (not in front of it), high enough above the ground, and not a wall
   * already used since the last landing.
   */
  findWallToRun(): WallContact | null {
    const t = this.tuning;
    if (this.wallActive || this.wallCooldownTimer > 0 || this.wallChainCount >= t.wallRunMaxChain) return null;
    const v = this.physics.velocity;
    const speed = Math.hypot(v.x, v.z);
    if (speed < t.wallRunMinSpeed) return null;

    let best: WallContact | null = null;
    for (let axis = 0; axis < 2; axis++) {
      const normalAlongX = axis === 0;
      // Speed along the wall (its tangent is the other horizontal axis).
      const alongSpeed = Math.abs(normalAlongX ? v.z : v.x);
      if (alongSpeed < speed * WALL_MIN_ALONG_FRACTION) continue;
      const towardsNormal = normalAlongX ? v.x : v.z;
      for (let s = 0; s < 2; s++) {
        const normalSign = s === 0 ? 1 : -1;
        // Moving clearly away from that side: not a wall the player is running along.
        if (towardsNormal * normalSign > 1.5) continue;
        const reach = alongSpeed >= speed * WALL_FAR_ALONG_FRACTION ? t.wallRunReach : t.wallRunAngledReach;
        const plane = this.probeRunnableWall(normalAlongX, normalSign, reach);
        if (Number.isNaN(plane) || this.isWallUsed(normalAlongX, normalSign, plane)) continue;
        const gap = this.gapToPlane(normalAlongX, normalSign, plane);
        if (!best || gap < best.gap) best = { normalAlongX, normalSign, plane, gap };
      }
    }
    if (!best) return null;
    // Not from the ground: the feet must be clearly above any surface.
    if (this.physics.distanceToGround(t.wallRunMinGroundClearance) !== Infinity) return null;
    return best;
  }

  /**
   * Attaches to the wall: the whole horizontal speed is redirected along the
   * wall (momentum is kept) and the vertical speed becomes a small lift.
   */
  beginWallRun(contact: WallContact): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    this.wallActive = true;
    this.wallNormalAlongX = contact.normalAlongX;
    this.wallPlane = contact.plane;
    this.wallNormalX = contact.normalAlongX ? contact.normalSign : 0;
    this.wallNormalZ = contact.normalAlongX ? 0 : contact.normalSign;
    const alongVelocity = contact.normalAlongX ? v.z : v.x;
    const direction = alongVelocity >= 0 ? 1 : -1;
    this.wallTangentX = contact.normalAlongX ? 0 : direction;
    this.wallTangentZ = contact.normalAlongX ? direction : 0;
    // With yaw convention forward = (-sin, -cos) and right = (cos, -sin), the
    // right-hand side of travel direction (tx, tz) is (-tz, tx). The wall lies
    // on the side opposite to its outward normal.
    const rightX = -this.wallTangentZ;
    const rightZ = this.wallTangentX;
    this.wallSide = -(this.wallNormalX * rightX + this.wallNormalZ * rightZ) > 0 ? 1 : -1;
    this.wallSpeed = Math.hypot(v.x, v.z);
    this.wallTime = 0;
    // The standard small lift, whether the jump is still rising or already coming
    // down; only a real fall (faster than a jump ever descends) keeps part of it.
    const fallExcess = Math.min(0, v.y + WALL_ENTRY_FREE_FALL_SPEED);
    v.y = Math.max(t.wallRunEntryLift + fallExcess * 0.4, -2.5);
    v.x = this.wallTangentX * this.wallSpeed;
    v.z = this.wallTangentZ * this.wallSpeed;
    this.wallChainCount++;
    this.usedWalls.push(this.measureWall(contact));
  }

  /**
   * One step of wall running. Returns 'running' after moving the body, or the
   * reason the run is over. For 'timeout' and 'wallEnded' the body has NOT
   * been moved this step (the caller continues with normal air movement).
   */
  stepWallRun(dt: number): WallRunStep {
    const t = this.tuning;
    const physics = this.physics;
    const v = physics.velocity;
    const normalSign = this.wallNormalAlongX ? this.wallNormalX : this.wallNormalZ;

    this.wallTime += dt;
    if (this.wallTime > t.wallRunMaxTime) return 'timeout';
    const face = this.probeWallFace(this.wallNormalAlongX, normalSign, WALL_KEEP_PROBE, t.wallRunReach + 0.1);
    if (Number.isNaN(face) || Math.abs(face - this.wallPlane) > WALL_PLANE_TOLERANCE) return 'wallEnded';

    // Travel along the wall at a healthy speed: slow entries speed up, fast ones ease down.
    if (this.wallSpeed < t.wallRunSpeed) {
      this.wallSpeed = Math.min(t.wallRunSpeed, this.wallSpeed + t.wallRunAccel * dt);
    } else {
      this.wallSpeed = Math.max(t.wallRunSpeed, this.wallSpeed - t.overspeedDecay * dt);
    }
    v.x = this.wallTangentX * this.wallSpeed;
    v.z = this.wallTangentZ * this.wallSpeed;

    // Low gravity (same going up and down): slight lift, then a gentle sink.
    const gravity = t.gravity * t.wallRunGravityScale;
    const dy = physics.integrateGravity(dt, gravity, gravity);

    // Close the distance to the wall (a run may attach from over a metre away) and stay in contact with it.
    const gap = this.gapToPlane(this.wallNormalAlongX, normalSign, this.wallPlane);
    const hug = Math.max(0, Math.min(gap + 0.02, t.wallRunHugSpeed * dt));
    const dx = v.x * dt - this.wallNormalX * hug;
    const dz = v.z * dt - this.wallNormalZ * hug;
    // Step-up stays on: arriving a few centimetres below the far roof still lands on it.
    physics.cornerAssistMinHeight = Infinity;
    physics.move(dx, dy, dz, true, true);

    if (physics.hitFloor) return 'landed';
    if (physics.hitCeiling && v.y > 0) v.y = 0;
    const blockedAlong = this.wallNormalAlongX ? physics.blockedZ : physics.blockedX;
    if (blockedAlong !== 0) return 'blocked';
    return 'running';
  }

  /**
   * Leaves the wall without jumping: keeps the speed along it plus a small
   * push away. `keepSpeed` false is for a run that ended by hitting something.
   */
  endWallRun(keepSpeed = true): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    const along = keepSpeed ? this.wallSpeed : 0;
    v.x = this.wallTangentX * along + this.wallNormalX * t.wallRunDetachPush;
    v.z = this.wallTangentZ * along + this.wallNormalZ * t.wallRunDetachPush;
    this.detach();
  }

  /** Wall jump: along the wall (momentum kept) + away from it + up. */
  wallJump(): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    v.x = this.wallTangentX * this.wallSpeed + this.wallNormalX * t.wallJumpPush;
    v.z = this.wallTangentZ * this.wallSpeed + this.wallNormalZ * t.wallJumpPush;
    v.y = t.wallJumpUp;
    this.detach();
  }

  /**
   * True when a wall jump right now would throw away a crossing: the jump
   * itself leads nowhere (its arc, unsteered, meets nothing to land on, grab
   * or run along before it has dropped PREDICT_MAX_DROP), while simply staying
   * on the wall carries the runner to solid ground.
   *
   * The controller ignores a jump press for which this is true. Over a gap the
   * wall is the way across; a press in the middle of it (a late take-off press,
   * a double tap, "jump off" pressed too early) would otherwise be a fall.
   * Wherever the run does not lead to ground either, or the jump has somewhere
   * to go, the wall jump is the player's to make.
   */
  wallJumpWastesCrossing(): boolean {
    const t = this.tuning;
    const p = this.physics.position;
    const path = this.predicted;
    const lowest = p.y - PREDICT_MAX_DROP;
    const fallGravity = t.gravity * t.fallGravityScale;

    // --- The jump ----------------------------------------------------------------
    path.x = p.x;
    path.y = p.y;
    path.z = p.z;
    path.velocityY = t.wallJumpUp;
    const jumpX = this.wallTangentX * this.wallSpeed + this.wallNormalX * t.wallJumpPush;
    const jumpZ = this.wallTangentZ * this.wallSpeed + this.wallNormalZ * t.wallJumpPush;
    if (this.followPath(jumpX, jumpZ, t.gravity, fallGravity, Infinity, lowest) === 'support') return false;

    // --- Staying on the wall: the rest of the run, then the fall from its end --------
    const speed = Math.max(this.wallSpeed, t.wallRunSpeed);
    const used = this.usedWalls[this.usedWalls.length - 1];
    let runTime = t.wallRunMaxTime - this.wallTime;
    if (used) {
      const along = this.alongWall(this.wallNormalAlongX);
      const direction = this.wallNormalAlongX ? this.wallTangentZ : this.wallTangentX;
      const wallLeft = direction > 0 ? used.to - along : along - used.from;
      runTime = Math.min(runTime, Math.max(0, wallLeft) / speed);
    }
    path.x = p.x;
    path.y = p.y;
    path.z = p.z;
    path.velocityY = this.physics.velocity.y;
    const runX = this.wallTangentX * speed;
    const runZ = this.wallTangentZ * speed;
    const wallGravity = t.gravity * t.wallRunGravityScale;
    let end = this.followPath(runX, runZ, wallGravity, wallGravity, runTime, lowest);
    if (end === 'free') {
      const fallX = runX + this.wallNormalX * t.wallRunDetachPush;
      const fallZ = runZ + this.wallNormalZ * t.wallRunDetachPush;
      end = this.followPath(fallX, fallZ, t.gravity, fallGravity, Infinity, lowest);
    }
    return end === 'support';
  }

  /**
   * Moves `this.predicted` along a ballistic path (constant horizontal velocity,
   * gravity) for `seconds` or until it is below `lowest`, testing the standing
   * body against the world at every sample. 'support': it met something to land
   * on, a ledge within mantle reach, or a wall that can be run. 'blocked': it ran
   * into a face that is none of those. 'free': nothing in the way so far.
   */
  private followPath(
    velocityX: number,
    velocityZ: number,
    riseGravity: number,
    fallGravity: number,
    seconds: number,
    lowest: number,
  ): PathEnd {
    const t = this.tuning;
    const path = this.predicted;
    const r = this.physics.radius - 0.02;
    const dt = PREDICT_STEP;
    for (let time = 0; time < seconds && path.y > lowest; time += dt) {
      const gravity = path.velocityY > 0 ? riseGravity : fallGravity;
      path.x += velocityX * dt;
      path.z += velocityZ * dt;
      path.y += path.velocityY * dt - 0.5 * gravity * dt * dt;
      path.velocityY -= gravity * dt;
      const list = this.world.queryBox(
        path.x - r,
        path.y + SKIN,
        path.z - r,
        path.x + r,
        path.y + t.standHeight,
        path.z + r,
        this.scratch,
      );
      if (list.length === 0) continue;
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const top = c.maxY - path.y;
        // A floor under the feet, or a ledge the hands reach.
        if (top <= t.stepHeight || (top <= t.mantleMaxHeight - PREDICT_GRAB_MARGIN && !c.noClimb)) return 'support';
        // The next wall of a chain.
        if (top > t.mantleMaxHeight && !c.noWallRun) return 'support';
      }
      return 'blocked';
    }
    return 'free';
  }

  /**
   * Drops the wall-run state without touching the velocity (landing, respawn).
   * No re-attach delay: a landing re-arms everything, and a runner whose wall
   * run touched down on the last corner of the take-off must be able to attach
   * again the moment they run off it.
   */
  cancelWallRun(): void {
    this.wallActive = false;
    this.wallCooldownTimer = 0;
  }

  /**
   * Should an automatic mantle towards the cardinal direction (axisX, axisZ)
   * be held back? True while wall running, right after leaving that very wall,
   * and whenever the situation is really a wall run in the making: the player
   * is moving mostly ALONG a tall runnable wall on that side (for example in
   * the first centimetres of the jump, before the wall run can attach).
   */
  blocksMantleTowards(axisX: number, axisZ: number, velocityX: number, velocityZ: number): boolean {
    if (this.wallActive) return true;
    const t = this.tuning;
    // The wall on that side has its outward normal pointing back at the player.
    const normalAlongX = axisX !== 0;
    const normalSign = normalAlongX ? -axisX : -axisZ;
    if (this.wallCooldownTimer > 0 && this.wallNormalX === -axisX && this.wallNormalZ === -axisZ) return true;
    if (this.wallChainCount >= t.wallRunMaxChain) return false;
    const speed = Math.hypot(velocityX, velocityZ);
    if (speed < t.wallRunMinSpeed) return false;
    const alongSpeed = Math.abs(normalAlongX ? velocityZ : velocityX);
    if (alongSpeed < speed * WALL_MIN_ALONG_FRACTION) return false;
    const reach = alongSpeed >= speed * WALL_FAR_ALONG_FRACTION ? t.wallRunReach : t.wallRunAngledReach;
    const plane = this.probeRunnableWall(normalAlongX, normalSign, reach);
    return !Number.isNaN(plane) && !this.isWallUsed(normalAlongX, normalSign, plane);
  }

  private detach(): void {
    this.wallActive = false;
    this.wallCooldownTimer = this.tuning.wallRunReattachDelay;
  }

  /** Position of the player along a wall whose normal is on the given axis. */
  private alongWall(normalAlongX: boolean): number {
    return normalAlongX ? this.physics.position.z : this.physics.position.x;
  }

  private isWallUsed(normalAlongX: boolean, normalSign: number, plane: number): boolean {
    const along = this.alongWall(normalAlongX);
    for (const used of this.usedWalls) {
      if (used.normalAlongX !== normalAlongX || used.normalSign !== normalSign) continue;
      if (Math.abs(used.plane - plane) >= SAME_WALL_TOLERANCE) continue;
      if (along >= used.from - WALL_JOIN_TOLERANCE && along <= used.to + WALL_JOIN_TOLERANCE) return true;
    }
    return false;
  }

  /**
   * Finds how far the wall being attached to continues in both directions:
   * every runnable face in the same plane that joins up (gaps smaller than
   * WALL_JOIN_TOLERANCE) with the piece beside the player. Walls are often
   * built from several boxes, and all of them are "the same wall".
   */
  private measureWall(contact: WallContact): UsedWall {
    const p = this.physics.position;
    const along = this.alongWall(contact.normalAlongX);
    // A thin slab just behind the wall face, at body height.
    const inside = contact.plane - contact.normalSign * 0.05;
    const lo = Math.min(inside, contact.plane) - WALL_PLANE_TOLERANCE;
    const hi = Math.max(inside, contact.plane) + WALL_PLANE_TOLERANCE;
    const minY = p.y + WALL_START_PROBES[0];
    const maxY = p.y + WALL_START_PROBES[WALL_START_PROBES.length - 1]!;
    const list = contact.normalAlongX
      ? this.world.queryBox(lo, minY, along - WALL_EXTENT_SEARCH, hi, maxY, along + WALL_EXTENT_SEARCH, this.scratch)
      : this.world.queryBox(along - WALL_EXTENT_SEARCH, minY, lo, along + WALL_EXTENT_SEARCH, maxY, hi, this.scratch);
    let from = along;
    let to = along;
    // Grow the interval until no further piece joins it.
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        if (c.noWallRun) continue;
        const face = contact.normalAlongX
          ? contact.normalSign > 0
            ? c.maxX
            : c.minX
          : contact.normalSign > 0
            ? c.maxZ
            : c.minZ;
        if (Math.abs(face - contact.plane) > WALL_PLANE_TOLERANCE) continue;
        const pieceFrom = contact.normalAlongX ? c.minZ : c.minX;
        const pieceTo = contact.normalAlongX ? c.maxZ : c.maxX;
        if (pieceTo < from - WALL_JOIN_TOLERANCE || pieceFrom > to + WALL_JOIN_TOLERANCE) continue;
        if (pieceFrom < from) {
          from = pieceFrom;
          grew = true;
        }
        if (pieceTo > to) {
          to = pieceTo;
          grew = true;
        }
      }
    }
    return { normalAlongX: contact.normalAlongX, normalSign: contact.normalSign, plane: contact.plane, from, to };
  }

  /** Distance between the player's box and a wall plane on the side given by the normal. */
  private gapToPlane(normalAlongX: boolean, normalSign: number, plane: number): number {
    const p = this.physics.position;
    const center = normalAlongX ? p.x : p.z;
    const playerFace = center - normalSign * this.physics.radius;
    return (playerFace - plane) * normalSign;
  }

  /**
   * A wall is runnable when a face exists at shin, hip and head height within
   * `reach` and all three lie in one plane. Returns that plane, or NaN.
   */
  private probeRunnableWall(normalAlongX: boolean, normalSign: number, reach: number): number {
    let plane = NaN;
    for (let i = 0; i < WALL_START_PROBES.length; i++) {
      const face = this.probeWallFace(normalAlongX, normalSign, WALL_START_PROBES[i]!, reach);
      if (Number.isNaN(face)) return NaN;
      if (i === 0) plane = face;
      else if (Math.abs(face - plane) > WALL_PLANE_TOLERANCE) return NaN;
    }
    return plane;
  }

  /**
   * Looks sideways for a wall face at `relHeight` above the feet. The wall is
   * on the side opposite to the outward normal. Returns the coordinate of the
   * nearest face along the normal axis, or NaN when there is no wall within
   * `reach` (or a surface in that nearest plane is flagged noWallRun).
   */
  private probeWallFace(normalAlongX: boolean, normalSign: number, relHeight: number, reach: number): number {
    const p = this.physics.position;
    const r = this.physics.radius;
    const center = normalAlongX ? p.x : p.z;
    const tangentCenter = normalAlongX ? p.z : p.x;
    const playerFace = center - normalSign * r;
    const farEdge = playerFace - normalSign * reach;
    const nearEdge = playerFace + normalSign * SKIN * 3;
    const lo = Math.min(farEdge, nearEdge);
    const hi = Math.max(farEdge, nearEdge);
    // Narrow along the wall, so the run ends when the body's middle passes the wall's end.
    const halfWidth = r * 0.6;
    const minY = p.y + relHeight - 0.05;
    const maxY = p.y + relHeight + 0.05;
    const list = normalAlongX
      ? this.world.queryBox(lo, minY, tangentCenter - halfWidth, hi, maxY, tangentCenter + halfWidth, this.scratch)
      : this.world.queryBox(tangentCenter - halfWidth, minY, lo, tangentCenter + halfWidth, maxY, hi, this.scratch);
    let nearestDistance = Infinity;
    let nearestFace = NaN;
    // Where a runnable and a non-runnable piece share the nearest plane (the seam
    // between two stretches of one wall), the non-runnable one wins: a run starts
    // once the probe is fully beside the runnable stretch and ends as it leaves it.
    let refused = false;
    for (let i = 0; i < list.length; i++) {
      const c = list[i]!;
      const face = normalAlongX ? (normalSign > 0 ? c.maxX : c.minX) : normalSign > 0 ? c.maxZ : c.minZ;
      const distance = (playerFace - face) * normalSign;
      if (distance < -SKIN * 3) continue;
      if (distance < nearestDistance - WALL_FACE_TIE) {
        nearestDistance = distance;
        nearestFace = face;
        refused = c.noWallRun;
      } else if (distance <= nearestDistance + WALL_FACE_TIE && c.noWallRun) {
        refused = true;
      }
    }
    if (refused) return NaN;
    return nearestFace;
  }

  // ---------------------------------------------------------------------------
  // Vault
  // ---------------------------------------------------------------------------

  /**
   * Plans a vault in the horizontal unit direction (dirX, dirZ) from where the
   * player stands, or returns null when there is nothing to vault.
   *
   * The space ahead is scanned with the player's footprint. A vault needs a
   * low obstacle (top between vaultMinHeight and vaultMaxHeight above the
   * feet, nothing tall in it) starting within vaultReach. Then, in order:
   *   1. OVER: the obstacle ends within vaultMaxDepth and there is room behind
   *      it. The path hops up, crosses flat just above the top and, when a
   *      floor is close below on the far side, comes back down to it.
   *   2. ONTO: the obstacle is too deep (or its far side is blocked) but its
   *      top is standable: the path ends standing on it.
   * Every path is verified against the world along its whole length with the
   * tucked body box, and its end pose with the standing box.
   *
   * A vault never throws the player off the building: going over needs a
   * surface to come down on (see VAULT_MAX_AIR_DROP), and ending on top needs
   * the obstacle under the middle of the body. A parapet or railing at the
   * roof edge is therefore not offered.
   *
   * `extraReach` lets the caller look further ahead than vaultReach (for the
   * prompt of a runner who will be in reach in a moment); such a plan is only
   * a prediction and must not be executed.
   */
  planVault(dirX: number, dirZ: number, entrySpeed: number, extraReach = 0): ScriptedMove | null {
    const t = this.tuning;
    const p = this.physics.position;
    const r = this.physics.radius;
    const feet = p.y;
    const onTop = 2 * r + 0.1; // travel after first contact that puts the whole box over the obstacle
    const reach = t.vaultReach + extraReach;
    const maxAlong = reach + 2 * r + t.vaultMaxDepth + 0.4;

    // Everything the path could touch, fetched once.
    const endX = p.x + dirX * (maxAlong + 1.5);
    const endZ = p.z + dirZ * (maxAlong + 1.5);
    const candidates = this.world.queryBox(
      Math.min(p.x, endX) - r,
      feet - VAULT_MAX_SCRIPTED_DROP - 0.05,
      Math.min(p.z, endZ) - r,
      Math.max(p.x, endX) + r,
      feet + t.vaultMaxHeight + t.vaultClearance + t.standHeight + 0.05,
      Math.max(p.z, endZ) + r,
      this.candidates,
    );
    let anyObstacle = false;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i]!;
      if (c.maxY > feet + t.stepHeight && c.minY < feet + t.vaultMaxHeight) {
        anyObstacle = true;
        break;
      }
    }
    if (!anyObstacle) return null;

    // --- Scan ahead ---------------------------------------------------------
    let firstHit = -1; // first sample where the footprint is over the obstacle
    let clearAfter = -1; // first sample past the obstacle where the footprint is clear again
    let blocked = false; // ran into something too tall / not climbable
    let overTop = 0; // highest obstacle top (above the feet) along the whole crossing
    let ontoTop = 0; // highest obstacle top under the "standing on it" end pose
    for (let i = 1; i * VAULT_SCAN_STEP <= maxAlong + 1e-9; i++) {
      const s = i * VAULT_SCAN_STEP;
      const top = this.obstacleTopAt(candidates, p.x + dirX * s, p.z + dirZ * s, feet);
      if (firstHit < 0) {
        if (top === 0) {
          // Still clear at the last sample inside the reach: nothing to vault.
          if (s > reach + VAULT_SCAN_STEP * 0.5) return null;
          continue;
        }
        firstHit = s;
      }
      if (top === Infinity) {
        blocked = true;
        if (s <= firstHit + onTop + 1e-9) return null; // a wall, not a vaultable obstacle
        break;
      }
      if (top === 0) {
        clearAfter = s;
        break;
      }
      if (top > overTop) overTop = top;
      if (s <= firstHit + onTop + 1e-9 && top > ontoTop) ontoTop = top;
    }
    if (firstHit < 0) return null;

    const exitSpeed = Math.max(entrySpeed, t.vaultExitSpeed);
    // Last position where the footprint was still clear of the obstacle: the hop up happens before it.
    const riseEnd = Math.max(0, firstHit - VAULT_SCAN_STEP - 0.01);

    // --- 1. Over ------------------------------------------------------------
    const depth = clearAfter - firstHit - 2 * r;
    if (
      !blocked &&
      clearAfter > 0 &&
      depth <= t.vaultMaxDepth + VAULT_SCAN_STEP &&
      overTop >= t.vaultMinHeight &&
      overTop <= t.vaultMaxHeight
    ) {
      const crossHeight = overTop + t.vaultClearance;
      const crossEnd = clearAfter + 0.02;
      // Preferred: come back down to a floor that is close below on the far side.
      // The way down is stretched over some distance so it reads as a landing, not a drop.
      const descentRun = 0.45 + 0.8 * crossHeight;
      const landAlong = crossEnd + descentRun;
      const floorY = this.floorTopAt(
        candidates,
        p.x + dirX * landAlong,
        p.z + dirZ * landAlong,
        feet - VAULT_MAX_SCRIPTED_DROP,
        feet + t.stepHeight,
      );
      if (floorY !== -Infinity) {
        const withDescent = this.buildVault(dirX, dirZ, exitSpeed, overTop, riseEnd, crossHeight, crossEnd, {
          along: landAlong,
          up: floorY - feet,
        });
        if (this.isMoveClear(withDescent, candidates)) return withDescent;
      }
      // Otherwise leave the player in the air right behind the obstacle (a drop on the
      // far side), but only when there is something down there to land on.
      if (this.hasLandingBeyond(dirX, dirZ, crossEnd, feet, crossHeight)) {
        const airborneExit = this.buildVault(dirX, dirZ, exitSpeed, overTop, riseEnd, crossHeight, crossEnd, null);
        if (this.isMoveClear(airborneExit, candidates)) return airborneExit;
      }
    }

    // --- 2. Onto ------------------------------------------------------------
    if (ontoTop >= t.vaultMinHeight && ontoTop <= t.vaultMaxHeight) {
      const crossHeight = ontoTop + t.vaultClearance;
      const standAlong = firstHit + onTop;
      // The end pose must be supported by the obstacle's top under the middle of the
      // body (the edge of a thin rail or parapet under one foot is not a place to stand).
      const supportY = this.floorTopAt(
        candidates,
        p.x + dirX * standAlong,
        p.z + dirZ * standAlong,
        feet + ontoTop - 0.2,
        feet + crossHeight,
        SUPPORT_PROBE_HALF_WIDTH,
      );
      // ... and the momentum it ends with must not carry the player off the far side
      // into nothing (a vent run or kerb in front of the roof's edge).
      const runOutOk = this.hasLandingBeyond(dirX, dirZ, standAlong, feet, crossHeight, VAULT_ONTO_RUN_OUT, VAULT_ONTO_RUN_OUT);
      if (supportY !== -Infinity && runOutOk) {
        const onto = this.buildVault(dirX, dirZ, exitSpeed, ontoTop, riseEnd, crossHeight, standAlong, null, true);
        if (this.isMoveClear(onto, candidates)) return onto;
      }
    }
    return null;
  }

  /**
   * Assembles a vault path: hop up to `crossHeight` before the obstacle, cross
   * flat until `crossEnd`, optionally descend to `landing`. Durations follow
   * the travel speed so a fast approach stays fast.
   */
  private buildVault(
    dirX: number,
    dirZ: number,
    speed: number,
    obstacleHeight: number,
    riseEnd: number,
    crossHeight: number,
    crossEnd: number,
    landing: { along: number; up: number } | null,
    onto = false,
  ): ScriptedMove {
    const t = this.tuning;
    const p = this.physics.position;
    // The hop takes at least as long as rising at vaultRiseSpeed needs (a late key press right at the obstacle).
    const riseTime = Math.max(riseEnd / speed, crossHeight / t.vaultRiseSpeed);
    const crossTime = Math.max(0, crossEnd - riseEnd) / speed;
    const descentTime = landing
      ? Math.max((landing.along - crossEnd) / speed, (crossHeight - landing.up) / (t.vaultRiseSpeed * 1.25))
      : 0;
    const total = riseTime + crossTime + descentTime;
    const duration = Math.min(total, t.vaultTime);
    const segments: MoveSegment[] = [
      {
        endTime: riseTime / total,
        fromAlong: 0,
        fromUp: 0,
        toAlong: riseEnd,
        toUp: crossHeight,
        alongEase: 'linear',
        upEase: 'easeOut',
      },
      {
        endTime: (riseTime + crossTime) / total,
        fromAlong: riseEnd,
        fromUp: crossHeight,
        toAlong: crossEnd,
        toUp: crossHeight,
        alongEase: 'linear',
        upEase: 'linear',
      },
    ];
    if (landing) {
      segments.push({
        endTime: 1,
        fromAlong: crossEnd,
        fromUp: crossHeight,
        toAlong: landing.along,
        toUp: landing.up,
        alongEase: 'linear',
        upEase: 'easeIn',
      });
    } else {
      segments[1]!.endTime = 1;
    }
    return {
      kind: 'vault',
      duration,
      height: obstacleHeight,
      bodyHeight: t.slideHeight,
      startX: p.x,
      startY: p.y,
      startZ: p.z,
      dirX,
      dirZ,
      exitSpeed: speed,
      // Over with a landing: the far-side floor. Onto: the obstacle's top. Left in the
      // air behind the obstacle: the head has gone most of the way up with the body.
      groundRise: landing ? landing.up : onto ? obstacleHeight : crossHeight * 0.6,
      onto,
      segments,
    };
  }

  /**
   * Is there a surface to come down on behind a vault that ends in the air at
   * `crossEnd` along (dirX, dirZ)? Looks under a narrow strip a short way past
   * the end of the vault, from the feet's height there down to VAULT_MAX_AIR_DROP
   * below the take-off level.
   */
  private hasLandingBeyond(
    dirX: number,
    dirZ: number,
    crossEnd: number,
    feet: number,
    crossHeight: number,
    probeFrom = VAULT_DROP_PROBE_FROM,
    probeTo = VAULT_DROP_PROBE_TO,
  ): boolean {
    const p = this.physics.position;
    const fromX = p.x + dirX * (crossEnd + probeFrom);
    const fromZ = p.z + dirZ * (crossEnd + probeFrom);
    const toX = p.x + dirX * (crossEnd + probeTo);
    const toZ = p.z + dirZ * (crossEnd + probeTo);
    const w = SUPPORT_PROBE_HALF_WIDTH;
    return this.world.overlapsBox(
      Math.min(fromX, toX) - w,
      feet - VAULT_MAX_AIR_DROP,
      Math.min(fromZ, toZ) - w,
      Math.max(fromX, toX) + w,
      feet + crossHeight - SKIN,
      Math.max(fromZ, toZ) + w,
    );
  }

  /**
   * Top (above `feet`) of the highest vault obstacle under the player's
   * footprint centered at (centerX, centerZ). 0 = nothing to vault there,
   * Infinity = something that cannot be vaulted (too tall or flagged noClimb).
   */
  private obstacleTopAt(candidates: readonly Collider[], centerX: number, centerZ: number, feet: number): number {
    const t = this.tuning;
    const r = this.physics.radius - SKIN;
    let top = 0;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i]!;
      if (c.minX >= centerX + r || c.maxX <= centerX - r || c.minZ >= centerZ + r || c.maxZ <= centerZ - r) continue;
      // Low enough to walk onto: floor, not an obstacle.
      if (c.maxY <= feet + t.stepHeight) continue;
      // Starts above the vault band: a ceiling / duct overhead, judged by the path check instead.
      if (c.minY >= feet + t.vaultMaxHeight) continue;
      if (c.noClimb || c.maxY - feet > t.vaultMaxHeight + 1e-6) return Infinity;
      if (c.maxY - feet > top) top = c.maxY - feet;
    }
    return top;
  }

  /**
   * Highest surface with its top in [minY, maxY] under the footprint at (centerX, centerZ); -Infinity if none.
   * `halfWidth` narrows the footprint (default: the whole body).
   */
  private floorTopAt(
    candidates: readonly Collider[],
    centerX: number,
    centerZ: number,
    minY: number,
    maxY: number,
    halfWidth = this.physics.radius - SKIN,
  ): number {
    const r = halfWidth;
    let top = -Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i]!;
      if (c.minX >= centerX + r || c.maxX <= centerX - r || c.minZ >= centerZ + r || c.maxZ <= centerZ - r) continue;
      if (c.maxY > maxY + SKIN || c.maxY < minY) continue;
      if (c.maxY > top) top = c.maxY;
    }
    return top;
  }

  /**
   * Walks the whole path of a scripted move with the move's body box and
   * checks the end pose with the standing box. True when nothing is touched.
   */
  private isMoveClear(move: ScriptedMove, candidates: readonly Collider[]): boolean {
    const t = this.tuning;
    const point = this.samplePoint;
    let pathLength = 0;
    for (const segment of move.segments) {
      pathLength += Math.abs(segment.toAlong - segment.fromAlong) + Math.abs(segment.toUp - segment.fromUp);
    }
    // Eased segments move up to ~1.6x faster than their average, hence the denser sampling.
    const samples = Math.max(2, Math.ceil((pathLength * 1.6) / PATH_CHECK_STEP));
    for (let i = 1; i <= samples; i++) {
      sampleScriptedMove(move, i / samples, point);
      if (this.boxTouches(candidates, point.x, point.y, point.z, move.bodyHeight)) return false;
    }
    // `point` is now the end of the path: the player must be able to stand up there.
    return !this.boxTouches(candidates, point.x, point.y, point.z, t.standHeight);
  }

  private boxTouches(candidates: readonly Collider[], x: number, y: number, z: number, height: number): boolean {
    const r = this.physics.radius - SKIN;
    const minY = y + SKIN;
    const maxY = y + height - SKIN;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i]!;
      if (c.minX < x + r && c.maxX > x - r && c.minY < maxY && c.maxY > minY && c.minZ < z + r && c.maxZ > z - r) {
        return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Mantle
  // ---------------------------------------------------------------------------

  /**
   * Plans a pull-up onto a ledge in the cardinal direction (axisX, axisZ)
   * (exactly one of them is +-1), or returns null.
   *
   * Needs a wall within `reach` in that direction. The ledge is the LOWEST
   * height between mantleMinHeight and mantleMaxHeight above the feet at which
   * the standing body, lifted straight up and then pushed forward until it is
   * fully over the wall, touches nothing: so a small parapet set back from the
   * roof edge is simply climbed over, while a ceiling, an overhang or a wall
   * right behind the edge (no standing room) refuses the move.
   * The move is two phases: straight up, then forward onto the ledge.
   *
   * A NARROW ledge (a parapet or railing with no floor behind it) would leave
   * the body half over the drop and moving: there the move ends centred on
   * the ledge and, unless the player came at it at a run, at rest. With
   * `allowNarrow` false such a ledge is refused (E from the ground does not
   * offer to climb onto the rim of the roof).
   */
  planMantle(axisX: number, axisZ: number, reach: number, entrySpeed: number, allowNarrow = true): ScriptedMove | null {
    const t = this.tuning;
    const p = this.physics.position;
    const r = this.physics.radius;
    const feet = p.y;
    const side = r - SKIN;
    const bandTop = feet + t.mantleMaxHeight + 1e-6;

    // --- The wall: anything right in front of the body, within reach -----------
    let minX = p.x - side;
    let maxX = p.x + side;
    let minZ = p.z - side;
    let maxZ = p.z + side;
    if (axisX > 0) {
      minX = p.x + r - SKIN;
      maxX = p.x + r + reach;
    } else if (axisX < 0) {
      minX = p.x - r - reach;
      maxX = p.x - r + SKIN;
    } else if (axisZ > 0) {
      minZ = p.z + r - SKIN;
      maxZ = p.z + r + reach;
    } else {
      minZ = p.z - r - reach;
      maxZ = p.z - r + SKIN;
    }
    const wall = this.world.queryBox(minX, feet + SKIN, minZ, maxX, bandTop, maxZ, this.scratch);
    if (wall.length === 0) return null;
    let gap = Infinity;
    for (let i = 0; i < wall.length; i++) {
      const c = wall[i]!;
      // A face that must not be climbed cannot be climbed past either.
      if (c.noClimb && c.maxY > feet + t.mantleMinHeight) return null;
      const faceGap =
        axisX > 0 ? c.minX - (p.x + r) : axisX < 0 ? p.x - r - c.maxX : axisZ > 0 ? c.minZ - (p.z + r) : p.z - r - c.maxZ;
      if (faceGap < gap) gap = faceGap;
    }
    if (gap < 0) gap = 0;

    // --- The landing: everything under the path of the forward phase -----------
    const forward = gap + 2 * r + 0.05;
    const endX = p.x + axisX * forward;
    const endZ = p.z + axisZ * forward;
    const sweepMinX = Math.min(p.x, endX) - side;
    const sweepMaxX = Math.max(p.x, endX) + side;
    const sweepMinZ = Math.min(p.z, endZ) - side;
    const sweepMaxZ = Math.max(p.z, endZ) + side;
    const under = this.world.queryBox(sweepMinX, feet + SKIN, sweepMinZ, sweepMaxX, bandTop, sweepMaxZ, this.candidates);

    // Try the surfaces found there from the lowest up: the first one the body can
    // be lifted to and pushed over is the ledge.
    let height = -1;
    let lastTried = -Infinity;
    for (;;) {
      // Next higher surface that is in the climbable band.
      let ledgeTop = Infinity;
      let ledge: Collider | null = null;
      for (let i = 0; i < under.length; i++) {
        const c = under[i]!;
        if (c.maxY > lastTried && c.maxY < ledgeTop && c.maxY <= bandTop) {
          ledgeTop = c.maxY;
          ledge = c;
        }
      }
      if (!ledge) return null;
      lastTried = ledgeTop;
      const candidate = ledgeTop - feet;
      if (candidate < t.mantleMinHeight || ledge.noClimb) continue;
      const rise = candidate + MANTLE_CLEARANCE;
      // Phase 1 (up): the column above the body must be free up to standing height over the ledge.
      const columnBlocked = this.world.overlapsBox(
        p.x - side,
        feet + this.physics.height - SKIN,
        p.z - side,
        p.x + side,
        feet + rise + t.standHeight,
        p.z + side,
      );
      // An obstructed column stays obstructed for every higher ledge too.
      if (columnBlocked) return null;
      // Phase 2 (forward): the standing box slides onto the ledge until it is fully on it.
      const pathBlocked = this.world.overlapsBox(
        sweepMinX,
        feet + rise - MANTLE_CLEARANCE * 0.5,
        sweepMinZ,
        sweepMaxX,
        feet + rise + t.standHeight,
        sweepMaxZ,
      );
      if (!pathBlocked) {
        height = candidate;
        break;
      }
    }
    const rise = height + MANTLE_CLEARANCE;

    const heightFraction = Math.min(
      1,
      Math.max(0, (height - t.mantleMinHeight) / (t.mantleMaxHeight - t.mantleMinHeight)),
    );
    const duration = t.mantleMinTime + (t.mantleMaxTime - t.mantleMinTime) * heightFraction;
    // Saving a jump that was only slightly short costs little speed; a long pull-up costs most of it.
    let exitSpeed = Math.max(t.mantleExitSpeed, entrySpeed * (1 - 0.6 * heightFraction));

    // --- Narrow ledge: nothing to step onto behind it ------------------------------
    let forwardTravel = forward;
    const ledgeY = feet + height;
    const beyondFrom = forward + 0.02; // clear of the edge the move ends on
    const beyondTo = forward + NARROW_LEDGE_PROBE;
    const beyondMinX = axisX !== 0 ? p.x + axisX * (axisX > 0 ? beyondFrom : beyondTo) : p.x - side;
    const beyondMaxX = axisX !== 0 ? p.x + axisX * (axisX > 0 ? beyondTo : beyondFrom) : p.x + side;
    const beyondMinZ = axisZ !== 0 ? p.z + axisZ * (axisZ > 0 ? beyondFrom : beyondTo) : p.z - side;
    const beyondMaxZ = axisZ !== 0 ? p.z + axisZ * (axisZ > 0 ? beyondTo : beyondFrom) : p.z + side;
    const floorBeyond = this.world.overlapsBox(
      beyondMinX,
      ledgeY - NARROW_LEDGE_MAX_STEP_DOWN,
      beyondMinZ,
      beyondMaxX,
      ledgeY + MANTLE_CLEARANCE,
      beyondMaxZ,
    );
    if (!floorBeyond) {
      if (!allowNarrow) return null;
      // How far the ledge reaches past its near face (which is `gap` ahead of the body).
      let depth = 0;
      for (let i = 0; i < under.length; i++) {
        const c = under[i]!;
        if (Math.abs(c.maxY - ledgeY) > 1e-3) continue;
        const far =
          axisX > 0 ? c.maxX - (p.x + r) : axisX < 0 ? p.x - r - c.minX : axisZ > 0 ? c.maxZ - (p.z + r) : p.z - r - c.minZ;
        if (far - gap > depth) depth = far - gap;
      }
      // End with the middle of the body over the middle of the ledge (never further than the usual move).
      forwardTravel = Math.min(forward, gap + r + Math.max(0.05, depth) / 2);
      // Hopping onto the rim from a standstill leaves the player standing on it;
      // a runner who came at it at speed keeps going, as with any jump over the edge.
      exitSpeed = entrySpeed > t.walkSpeed ? entrySpeed * (1 - 0.6 * heightFraction) : 0;
    }
    const upShare = Math.min(0.75, Math.max(0.35, rise / (rise + forwardTravel)));
    return {
      kind: 'mantle',
      duration,
      height,
      bodyHeight: t.standHeight,
      startX: p.x,
      startY: p.y,
      startZ: p.z,
      dirX: axisX,
      dirZ: axisZ,
      exitSpeed,
      groundRise: height,
      onto: false,
      segments: [
        {
          endTime: upShare,
          fromAlong: 0,
          fromUp: 0,
          toAlong: 0,
          toUp: rise,
          alongEase: 'linear',
          upEase: 'easeOut',
        },
        {
          endTime: 1,
          fromAlong: 0,
          fromUp: rise,
          toAlong: forwardTravel,
          toUp: rise,
          alongEase: 'easeIn',
          upEase: 'linear',
        },
      ],
    };
  }
}
