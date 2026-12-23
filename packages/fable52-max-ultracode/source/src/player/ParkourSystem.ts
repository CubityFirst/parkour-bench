/**
 * The parkour moves: slide, wall run, vault and mantle. Each has a detection half (is the move
 * possible right now, and what exactly would it be) and an execution half (advance it one tick).
 *
 * The controller owns the mode state machine, timers and events; this module owns the geometry
 * and the motion of the moves themselves. Nothing here allocates per tick: plans live in fields.
 */
import {
  DEG2RAD,
  angleDelta,
  approach,
  clamp,
  easeOutQuad,
  lerp,
  vec3,
  yawForwardX,
  yawForwardZ,
  yawFromDirection,
  yawRightX,
  yawRightZ,
} from '../core/math';
import type { Vec3 } from '../core/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Solid } from '../world/LevelTypes';
import { AXIS_X, AXIS_Y, AXIS_Z, STEP_MARGIN, WALL_SKIN } from './PlayerPhysics';
import type { Axis, MoveReport, PlayerPhysics } from './PlayerPhysics';
import type { InputFrame, InteractHint, PlayerState } from './PlayerTypes';
import type { Tuning } from './Tuning';

/** Heights above the feet at which a wall must be present for a wall run (shin, hip, chest). */
const WALL_TORSO_HEIGHTS = [0.4, 0.9, 1.4] as const;
/** The wall scan pads its query box by this, so solids that only touch a sample line are found. */
const WALL_QUERY_MARGIN = 1e-3;
/**
 * Two faces (same axis and facing) are the same wall plane when they are no further apart than
 * the lip a wall run follows (CORNER_SLIP) plus this margin.
 */
const WALL_PLANE_MARGIN = 0.02;
/** Strafe input counts as "away from the wall" when it points along the wall normal this much. */
const WALL_STRAFE_AWAY_DOT = 0.5;
/**
 * Slack for timers that add up tick lengths, so a duration that is a whole number of ticks lasts
 * exactly that many however the additions round.
 */
const TIME_EPSILON = 1e-9;

/** Step of the march that measures an obstacle along the vault direction. */
const MARCH_STEP = 0.05;
/** Solids rising less than this above the feet are floor detail, not obstacles. */
const OBSTACLE_BAND_FLOOR = 0.05;
/** Nominal distance between vault path samples (the shaped parts stretch it by up to 1.5). */
const PATH_SPACING = 0.1;
const PATH_MAX_SAMPLES = 128;
const SHAPE_LINE = 0;
const SHAPE_RISE = 1;
const SHAPE_DESCENT = 2;
/** Landing distances tried behind a vaulted obstacle, as fractions of VAULT_LANDING_RUN. */
const LANDING_RUN_FACTORS = [1, 0.6, 0.3, 0] as const;
/** Two directions closer together than this (the cosine of 2.5 degrees) are one direction to E. */
const SAME_DIRECTION_DOT = 0.999;
/** Tops and faces closer than this are the same surface. */
const SURFACE_TOLERANCE = 1e-3;

export class ParkourSystem {
  /** Solid of the wall being run (or last run): its surface drives the footstep sound. */
  wallSolid: Solid | null = null;

  private readonly world: CollisionWorld;
  private readonly physics: PlayerPhysics;
  private readonly tuning: Tuning;
  private readonly halfWidth: number;
  private readonly maxEntrySin: number;
  private readonly maxAwaySin: number;
  /** The fastest wall jump a run-up can set up: off a wall met at the highest speed the ground gives. */
  private readonly maxWallJumpSpeed: number;
  private readonly found: Solid[] = [];

  // ---- wall run: result of the most recent `scanWall`, and its working data per torso height
  private faceCoord = 0;
  private faceSolid: Solid | null = null;
  private readonly sampleGap = new Float64Array(WALL_TORSO_HEIGHTS.length);
  private readonly sampleCoord = new Float64Array(WALL_TORSO_HEIGHTS.length);
  private readonly sampleSolid: Array<Solid | null> = [null, null, null];
  // ---- wall run: candidate found by `findWallRun`
  private candidateAxis: Axis = AXIS_X;
  private candidateToward = 1;
  private candidateCoord = 0;
  private candidateSolid: Solid | null = null;
  // ---- wall run: the wall being run (kept after it ends for the wall-coyote jump)
  private wallAxis: Axis = AXIS_X;
  /** +1 / -1: direction along `wallAxis` from the player toward the wall. */
  private wallToward = 1;
  private wallCoord = 0;
  private tangentX = 0;
  private tangentZ = 0;
  private wallSpeed = 0;
  private wallTime = 0;
  private wallDuration = 0;
  private forwardReleasedTime = 0;
  private strafeAwayTime = 0;
  // ---- wall run: memory since the last ground contact
  private wallRunsSinceGround = 0;
  private lastPlaneValid = false;
  private lastPlaneAxis: Axis = AXIS_X;
  private lastPlaneToward = 1;
  /** Range of face coordinates the last run touched (it widens when the run crosses a lip). */
  private lastPlaneLow = 0;
  private lastPlaneHigh = 0;

  // ---- scripted moves
  private readonly scratch: Vec3 = vec3();
  private readonly minAimDot: number;
  /** Seconds since the current vault / mantle started. */
  private moveTime = 0;
  // ---- vault path: samples of (distance along the direction, feet height, length so far)
  private readonly pathS = new Float64Array(PATH_MAX_SAMPLES);
  private readonly pathY = new Float64Array(PATH_MAX_SAMPLES);
  private readonly pathLength = new Float64Array(PATH_MAX_SAMPLES);
  private pathCount = 0;
  private pathCursor = 0;
  /** From this sample on there is headroom to stand. */
  private pathStandIndex = 0;
  private pathStartX = 0;
  private pathStartZ = 0;
  private pathDirX = 0;
  private pathDirZ = 0;
  private vaultHeight = 0;
  private vaultEntrySpeed = 0;
  // ---- mantle plan: coordinates along `ledgeAxis` are hull-centre positions
  private ledgeAxis: Axis = AXIS_X;
  private ledgeToward = 1;
  private ledgeStart = 0;
  /** Hull centre when touching the face. */
  private ledgeContact = 0;
  /** Hull centre when standing on the ledge. */
  private ledgeTarget = 0;
  private ledgeStartY = 0;
  private ledgeY = 0;
  /** Distance between the hull and the face when the mantle was planned. */
  private ledgeGap = 0;
  private ledgeHullHeight = 0;
  /** Seconds the planned mantle takes from the face onto the ledge. */
  private ledgeOverTime = 0;
  private ledgeSolid: Solid | null = null;
  private mantleRiseTime = 0;
  private mantleExitSpeed = 0;

  constructor(world: CollisionWorld, physics: PlayerPhysics, tuning: Tuning) {
    this.world = world;
    this.physics = physics;
    this.tuning = tuning;
    this.halfWidth = tuning.HULL_HALF_WIDTH;
    this.maxEntrySin = Math.sin(tuning.WALLRUN_MAX_ENTRY_ANGLE_DEG * DEG2RAD);
    this.maxAwaySin = Math.sin(tuning.WALLRUN_MAX_AWAY_ANGLE_DEG * DEG2RAD);
    this.maxWallJumpSpeed = Math.hypot(
      Math.max(tuning.SPRINT_SPEED + tuning.FLOW_BONUS_SPEED, tuning.SLIDE_BOOST_MAX_SPEED),
      tuning.WALLJUMP_PUSH,
    );
    this.minAimDot = Math.cos(tuning.MANTLE_AIM_ANGLE_DEG * DEG2RAD);
  }

  /** Forgets everything (respawn). */
  reset(): void {
    this.wallSolid = null;
    this.candidateSolid = null;
    this.faceSolid = null;
    this.sampleSolid.fill(null);
    this.ledgeSolid = null;
    this.moveTime = 0;
    this.wallSpeed = 0;
    this.wallTime = 0;
    this.clearWallMemory();
  }

  // ------------------------------------------------------------------ slide

  /**
   * Drops into a slide: low hull and, when `boostReady`, the entry boost. The boost adds
   * SLIDE_BOOST but never lifts the speed above SLIDE_BOOST_MAX_SPEED, and a hull already faster
   * than that gets nothing, so chained slides cannot build speed.
   */
  beginSlide(state: PlayerState, boostReady: boolean): void {
    const t = this.tuning;
    state.hullHeight = t.HULL_HEIGHT_LOW;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    if (!boostReady || speed <= 0 || speed >= t.SLIDE_BOOST_MAX_SPEED) return;
    const scale = Math.min(speed + t.SLIDE_BOOST, t.SLIDE_BOOST_MAX_SPEED) / speed;
    state.vel.x *= scale;
    state.vel.z *= scale;
  }

  /**
   * One tick of slide velocity: friction, and steering. The slide direction is the velocity
   * direction; it may only turn toward where the player looks at SLIDE_STEER_RATE, so a slide is
   * a commitment that can be bent, not redirected.
   */
  updateSlideVelocity(state: PlayerState, dt: number): void {
    const t = this.tuning;
    const vel = state.vel;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed <= 0) return;
    const newSpeed = Math.max(0, speed - t.SLIDE_FRICTION * dt);
    const heading = yawFromDirection(vel.x, vel.z);
    const maxTurn = t.SLIDE_STEER_RATE * dt;
    const steered = heading + clamp(angleDelta(heading, state.yaw), -maxTurn, maxTurn);
    vel.x = yawForwardX(steered) * newSpeed;
    vel.z = yawForwardZ(steered) * newSpeed;
  }

  // ------------------------------------------------------------------ wall run

  /** Ground contact: the next wall run starts a fresh chain and may use any wall again. */
  clearWallMemory(): void {
    this.wallRunsSinceGround = 0;
    this.lastPlaneValid = false;
  }

  /**
   * Looks for a wall the airborne player can start running on. All of this must hold: forward is
   * held, the body is upright and has been in the air for a moment, it is not falling too fast,
   * it moves along the wall at running pace, heading neither into it too steeply nor away from it
   * by more than a few degrees, the wall is beside the hull and can be run on at shin, hip and
   * chest height, it goes on like that a little way ahead, it is not the wall plane used last, the
   * chain since the last ground contact is not used up, and the floor is not about to end the run
   * at once. On success the wall is kept for `beginWallRun`.
   *
   * "Beside the hull" has two distances. Within WALLRUN_CLOSE_DIST a wall is caught wherever it
   * stands. Up to WALLRUN_DETECT_DIST it is caught only over a drop, where missing it is a fall,
   * and only if it goes on for a few metres: on a roof a jump along a wall stays a jump, and a
   * wall that ends at once does not take the height of the jump for nothing.
   */
  findWallRun(state: PlayerState, forwardHeld: boolean, dt: number): boolean {
    const t = this.tuning;
    if (!forwardHeld || this.wallRunsSinceGround >= t.WALLRUN_CHAIN_MAX) return false;
    // Upright only: the wall is read at shin, hip and chest height of a standing body.
    if (state.hullHeight < t.HULL_HEIGHT) return false;
    if (state.airTime < t.WALLRUN_MIN_AIR_TIME || state.vel.y < -t.WALLRUN_MAX_FALL_SPEED) return false;
    const vx = state.vel.x;
    const vz = state.vel.z;
    const speed = Math.hypot(vx, vz);
    if (speed < t.WALLRUN_MIN_SPEED) return false;

    // Walls are axis-aligned, so there are four directions a wall can be in.
    let bestGap = Infinity;
    /** 1 over a drop, 0 over a floor; worked out once, when a wall beyond the close distance asks. */
    let overDrop = -1;
    for (let i = 0; i < 4; i++) {
      const axis: Axis = i < 2 ? AXIS_X : AXIS_Z;
      const toward = i % 2 === 0 ? 1 : -1;
      const intoWall = (axis === AXIS_X ? vx : vz) * toward;
      const along = axis === AXIS_X ? vz : vx;
      if (Math.abs(along) < t.WALLRUN_MIN_SPEED) continue;
      // Heading, as an angle to the wall: not into it more steeply than the entry angle, and not
      // away from it more steeply than the away angle. Both limits scale with the speed: a view a
      // few degrees off the wall is the same mistake at any pace.
      if (intoWall > speed * this.maxEntrySin || intoWall < -speed * this.maxAwaySin) continue;

      const gap = this.scanWall(state, axis, toward, 0);
      if (gap < 0 || gap >= bestGap) continue;
      const coord = this.faceCoord;
      const solid = this.faceSolid;
      if (this.isLastWallPlane(axis, toward, coord)) continue; // touch the ground first
      // The wall has to go on: a run that ends on the tick it starts is no run, only its rewards.
      const ahead = Math.max(Math.max(Math.abs(along), t.WALLRUN_MIN_KEEP_SPEED) * dt, t.WALLRUN_MIN_WALL_AHEAD);
      if (!this.wallGoesOn(state, axis, toward, along < 0 ? -ahead : ahead, coord)) continue;
      // The long reach is for the take-off that would otherwise be a fall: beyond the close
      // distance a wall is caught only with no floor under the feet, and only if it goes on for
      // a run worth the height of the jump it replaces.
      if (gap > t.WALLRUN_CLOSE_DIST) {
        if (overDrop < 0) overDrop = this.physics.groundBelow(state.pos, state.hullHeight, t.WALLRUN_FAR_DROP) ? 0 : 1;
        if (overDrop === 0) continue;
        const far = t.WALLRUN_FAR_WALL_AHEAD;
        if (far > ahead && !this.wallGoesOn(state, axis, toward, along < 0 ? -far : far, coord)) continue;
      }
      bestGap = gap;
      this.candidateAxis = axis;
      this.candidateToward = toward;
      this.candidateCoord = coord;
      this.candidateSolid = solid;
    }
    if (bestGap === Infinity) return false;

    // About to land: a wall run that would be cut short by the floor only steals the landing.
    if (state.vel.y < 0 && this.physics.groundBelow(state.pos, state.hullHeight, t.WALLRUN_LAND_CLEARANCE)) {
      return false;
    }
    return true;
  }

  /** Attaches to the wall found by `findWallRun`. */
  beginWallRun(state: PlayerState): void {
    const t = this.tuning;
    const vel = state.vel;
    this.wallAxis = this.candidateAxis;
    this.wallToward = this.candidateToward;
    this.wallCoord = this.candidateCoord;
    this.wallSolid = this.candidateSolid;
    const alongX = this.wallAxis === AXIS_X;
    // Travel direction: the wall tangent closest to the incoming velocity.
    const along = alongX ? vel.z : vel.x;
    const direction = along >= 0 ? 1 : -1;
    this.tangentX = alongX ? 0 : direction;
    this.tangentZ = alongX ? direction : 0;
    // The wall never slows a faster player down abruptly, and gives a slow one a usable speed.
    this.wallSpeed = Math.max(Math.abs(along), t.WALLRUN_MIN_KEEP_SPEED);
    this.wallTime = 0;
    this.wallDuration = t.WALLRUN_MAX_TIME * Math.pow(t.WALLRUN_CHAIN_TIME_FACTOR, this.wallRunsSinceGround);
    this.forwardReleasedTime = 0;
    this.strafeAwayTime = 0;

    this.wallRunsSinceGround++;
    this.lastPlaneValid = true;
    this.lastPlaneAxis = this.wallAxis;
    this.lastPlaneToward = this.wallToward;
    this.lastPlaneLow = this.wallCoord;
    this.lastPlaneHigh = this.wallCoord;

    vel.x = this.tangentX * this.wallSpeed;
    vel.z = this.tangentZ * this.wallSpeed;
    vel.y = clamp(vel.y, t.WALLRUN_ENTRY_VY_MIN, t.WALLRUN_ENTRY_VY_MAX);

    // The wall is to the right of the travel direction when "toward the wall" points along the
    // tangent's right-hand vector (-tz, tx).
    const towardX = alongX ? this.wallToward : 0;
    const towardZ = alongX ? 0 : this.wallToward;
    state.wallSide = towardX * -this.tangentZ + towardZ * this.tangentX > 0 ? 1 : -1;
    state.wallNormalX = -towardX;
    state.wallNormalZ = -towardZ;
  }

  /**
   * The start of a wall-run tick: has the player let go of the wall, or has the run used up its
   * time? Returns the reason, or null if the run goes on (`updateWallRun` then moves the hull).
   * The hull is not moved here: a run that ends this way carries on as a fall within the same
   * tick. A timeout comes with a small push off the wall.
   */
  wallRunRelease(state: PlayerState, input: InputFrame, dt: number): 'released' | 'timeout' | null {
    const t = this.tuning;

    // Letting go: forward released, or strafing away from the wall. Both need a moment of intent
    // so a finger slipping for a frame does not drop the player off the wall.
    this.forwardReleasedTime = input.moveZ > 0 ? 0 : this.forwardReleasedTime + dt;
    const strafeAlongNormal =
      input.moveX * (yawRightX(state.yaw) * state.wallNormalX + yawRightZ(state.yaw) * state.wallNormalZ);
    this.strafeAwayTime = strafeAlongNormal > WALL_STRAFE_AWAY_DOT ? this.strafeAwayTime + dt : 0;
    if (this.forwardReleasedTime > t.WALLRUN_RELEASE_TIME || this.strafeAwayTime > t.WALLRUN_STRAFE_OFF_TIME) {
      return 'released';
    }
    // Out of time as soon as one more tick on the wall would overrun the duration.
    if (this.wallTime + dt > this.wallDuration + TIME_EPSILON) {
      state.vel.x += state.wallNormalX * t.WALLRUN_TIMEOUT_PUSH;
      state.vel.z += state.wallNormalZ * t.WALLRUN_TIMEOUT_PUSH;
      return 'timeout';
    }
    return null;
  }

  /**
   * Moves the hull along the wall for one tick. Returns the reason the run ended this tick, or
   * null while it goes on. On return `state.vel` is the velocity to carry into whatever comes
   * next, and the physics report describes the contacts of this tick (ground on 'landed', wall
   * on 'blocked').
   */
  updateWallRun(state: PlayerState, dt: number): 'landed' | 'blocked' | 'wallEnd' | 'slow' | null {
    const t = this.tuning;
    const physics = this.physics;
    const vel = state.vel;
    this.wallTime += dt;

    // Speed along the wall eases toward the wall-run speed; extra speed brought in bleeds slowly.
    const targetSpeed = t.WALLRUN_SPEED + 0.5 * state.flow * t.FLOW_BONUS_SPEED;
    this.wallSpeed =
      this.wallSpeed < targetSpeed
        ? Math.min(this.wallSpeed + t.WALLRUN_ACCEL * dt, targetSpeed)
        : Math.max(this.wallSpeed - t.OVERSPEED_DECAY * dt, targetSpeed);
    // Vertical: a shallow rise that turns into a sink, roughly height-neutral over a full run.
    const progress = this.wallTime / this.wallDuration;
    const targetVy = lerp(t.WALLRUN_VY_START, t.WALLRUN_VY_END, Math.pow(progress, 1.5));
    vel.y = approach(vel.y, targetVy, t.WALLRUN_VY_RATE * dt);

    // Close the gap to the wall, then run along it. The horizontal move still pops onto an edge
    // met ahead (air step), so a run can end by stepping onto the platform it leads to.
    physics.sweep(state.pos, state.hullHeight, this.wallAxis, this.wallToward * t.WALLRUN_STICK_SPEED * dt);
    vel.x = this.tangentX * this.wallSpeed;
    vel.z = this.tangentZ * this.wallSpeed;
    const report: MoveReport = physics.moveHorizontal(state, dt, false);
    const blocked = report.wallX !== 0 || report.wallZ !== 0;
    physics.moveVertical(state, vel.y * dt);
    if (report.ground) return 'landed';
    if (blocked) return 'blocked';

    // The wall as it is beside the body now. A lip (cladding that starts or ends) is followed;
    // a face further off than that is another wall, and this run is over.
    if (this.scanWall(state, this.wallAxis, this.wallToward, 0) < 0) return 'wallEnd';
    if (Math.abs(this.faceCoord - this.wallCoord) > t.CORNER_SLIP) return 'wallEnd';
    this.wallCoord = this.faceCoord;
    this.wallSolid = this.faceSolid;
    if (this.wallCoord < this.lastPlaneLow) this.lastPlaneLow = this.wallCoord;
    if (this.wallCoord > this.lastPlaneHigh) this.lastPlaneHigh = this.wallCoord;
    // With the current tuning the wall keeps every player well above this; the rule is what
    // ends the run if the keep speed is ever tuned down to a crawl.
    if (this.wallSpeed < t.WALLRUN_END_SPEED) return 'slow';
    return null;
  }

  /**
   * Jump off the wall last run (also used during the wall-coyote window). Up, along the wall with
   * at least the wall-run keep speed, and pushed away from it. The push adds speed only up to the
   * fastest wall jump a run-up can set up: a kick turns the body, it is not an engine, so kick
   * after kick does not build speed. A player looking further away from the wall than the default
   * direction gets the jump turned toward the look direction, same speed, but never closer to the
   * wall than the default.
   */
  wallJump(state: PlayerState): void {
    const t = this.tuning;
    const vel = state.vel;
    const normalX = this.wallAxis === AXIS_X ? -this.wallToward : 0;
    const normalZ = this.wallAxis === AXIS_X ? 0 : -this.wallToward;
    const along = Math.max(vel.x * this.tangentX + vel.z * this.tangentZ, t.WALLRUN_MIN_KEEP_SPEED);
    const speed = Math.max(along, Math.min(Math.hypot(along, t.WALLJUMP_PUSH), this.maxWallJumpSpeed));

    // Angles are measured from the travel direction, positive away from the wall.
    const defaultAngle = Math.atan2(t.WALLJUMP_PUSH, along);
    const lookX = yawForwardX(state.yaw);
    const lookZ = yawForwardZ(state.yaw);
    const lookAngle = Math.atan2(lookX * normalX + lookZ * normalZ, lookX * this.tangentX + lookZ * this.tangentZ);
    const angle = lookAngle > defaultAngle ? Math.min(lookAngle, Math.PI - defaultAngle) : defaultAngle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    vel.x = (this.tangentX * cos + normalX * sin) * speed;
    vel.z = (this.tangentZ * cos + normalZ * sin) * speed;
    vel.y = t.WALLJUMP_UP;
  }

  /**
   * Reads the wall beside the hull centre in one direction. At shin, hip and chest height it
   * takes the first face beyond the hull side; together they are a wall to run on when every one
   * of them belongs to a wall-run solid and none lies more than a lip (CORNER_SLIP) behind the
   * nearest. Reading the surface height by height, instead of asking for one big solid, is what
   * makes walls built from stacked or adjacent boxes work, with or without cladding on them.
   *
   * Returns the gap between the hull side and the nearest of the three faces, or -1 when there is
   * no such wall within the detection distance. The nearest face is left in `faceCoord`, and the
   * solid under the foot (the shin sample) in `faceSolid`. `lateralShift` moves the reading along
   * the wall, to ask how it goes on ahead of the body.
   */
  private scanWall(state: PlayerState, axis: Axis, toward: number, lateralShift: number): number {
    const t = this.tuning;
    const pos = state.pos;
    const alongX = axis === AXIS_X;
    const side = (alongX ? pos.x : pos.z) + toward * this.halfWidth;
    const far = side + toward * (t.WALLRUN_DETECT_DIST + t.CORNER_SLIP);
    const lateral = (alongX ? pos.z : pos.x) + lateralShift;
    const lo = Math.min(side, far) - WALL_QUERY_MARGIN;
    const hi = Math.max(side, far) + WALL_QUERY_MARGIN;
    const sampleCount = WALL_TORSO_HEIGHTS.length;
    const minY = pos.y + WALL_TORSO_HEIGHTS[0] - WALL_QUERY_MARGIN;
    const maxY = pos.y + WALL_TORSO_HEIGHTS[sampleCount - 1] + WALL_QUERY_MARGIN;
    const found = this.found;
    const count = alongX
      ? this.world.collectBounds(lo, minY, lateral - WALL_QUERY_MARGIN, hi, maxY, lateral + WALL_QUERY_MARGIN, found)
      : this.world.collectBounds(lateral - WALL_QUERY_MARGIN, minY, lo, lateral + WALL_QUERY_MARGIN, maxY, hi, found);

    const gaps = this.sampleGap;
    const coords = this.sampleCoord;
    const samples = this.sampleSolid;
    gaps.fill(Infinity);
    samples.fill(null);
    for (let k = 0; k < count; k++) {
      const solid = found[k];
      // Only what is beside the hull centre counts (faces included, so seams have no hole).
      if (lateral < (alongX ? solid.minZ : solid.minX) || lateral > (alongX ? solid.maxZ : solid.maxX)) continue;
      const face = nearFace(solid, alongX, toward);
      const gap = Math.max(0, (face - side) * toward);
      for (let i = 0; i < sampleCount; i++) {
        const y = pos.y + WALL_TORSO_HEIGHTS[i];
        if (y < solid.minY || y > solid.maxY) continue;
        const current = samples[i];
        if (!current || gap < gaps[i] - SURFACE_TOLERANCE) {
          gaps[i] = gap;
          coords[i] = face;
          samples[i] = solid;
        } else if (gap < gaps[i] + SURFACE_TOLERANCE && solid.wallRun && !current.wallRun) {
          samples[i] = solid; // flush solids share the face: one that can be run on is enough
        }
      }
    }

    let nearest = 0;
    for (let i = 1; i < sampleCount; i++) {
      if (gaps[i] < gaps[nearest]) nearest = i;
    }
    const nearestGap = gaps[nearest];
    if (nearestGap > t.WALLRUN_DETECT_DIST) return -1;
    for (let i = 0; i < sampleCount; i++) {
      const sample = samples[i];
      if (!sample || !sample.wallRun || gaps[i] - nearestGap > t.CORNER_SLIP) return -1;
    }
    this.faceCoord = coords[nearest];
    this.faceSolid = samples[0];
    return nearestGap;
  }

  /** True if the wall whose face is at `coord` is still there, on the same face, `shift` further along it. */
  private wallGoesOn(state: PlayerState, axis: Axis, toward: number, shift: number, coord: number): boolean {
    if (this.scanWall(state, axis, toward, shift) < 0) return false;
    return Math.abs(this.faceCoord - coord) <= this.tuning.CORNER_SLIP;
  }

  /** True if a face lies on the wall plane of the previous wall run since the last ground contact. */
  private isLastWallPlane(axis: Axis, toward: number, coord: number): boolean {
    const tolerance = this.tuning.CORNER_SLIP + WALL_PLANE_MARGIN;
    return (
      this.lastPlaneValid &&
      this.lastPlaneAxis === axis &&
      this.lastPlaneToward === toward &&
      coord > this.lastPlaneLow - tolerance &&
      coord < this.lastPlaneHigh + tolerance
    );
  }

  // ------------------------------------------------------------------ E: vault or climb

  /**
   * Works out what pressing E would do right now and prepares that move: a vault over the
   * obstacle ahead, a climb onto it, or nothing. E acts along the travel direction; a player who
   * is nearly standing still aims with the camera instead. A body held against an obstacle slides
   * along it, so when the travel direction offers nothing the movement keys are asked, and then
   * the view.
   *
   * Heights are measured from `baseY`: the feet, or the floor a jump has just started from.
   * `maxClimb` is the highest ledge above it that E climbs.
   */
  planInteract(state: PlayerState, wishX: number, wishZ: number, baseY: number, maxClimb: number): InteractHint {
    const vel = state.vel;
    const speed = Math.hypot(vel.x, vel.z);
    const lookX = yawForwardX(state.yaw);
    const lookZ = yawForwardZ(state.yaw);
    if (speed < this.tuning.INTERACT_LOOK_SPEED) return this.planInteractAlong(state, lookX, lookZ, speed, baseY, maxClimb);

    const travelX = vel.x / speed;
    const travelZ = vel.z / speed;
    let hint = this.planInteractAlong(state, travelX, travelZ, speed, baseY, maxClimb);
    // The other directions count with the speed the body has along them.
    const wishDiffers = (wishX !== 0 || wishZ !== 0) && wishX * travelX + wishZ * travelZ < SAME_DIRECTION_DOT;
    if (hint === 'none' && wishDiffers) {
      hint = this.planInteractAlong(state, wishX, wishZ, Math.max(0, vel.x * wishX + vel.z * wishZ), baseY, maxClimb);
    }
    const lookDiffers =
      lookX * travelX + lookZ * travelZ < SAME_DIRECTION_DOT && lookX * wishX + lookZ * wishZ < SAME_DIRECTION_DOT;
    if (hint === 'none' && lookDiffers) {
      hint = this.planInteractAlong(state, lookX, lookZ, Math.max(0, vel.x * lookX + vel.z * lookZ), baseY, maxClimb);
    }
    return hint;
  }

  /** What E would do along one direction, with the speed the body has in it. */
  private planInteractAlong(
    state: PlayerState,
    dirX: number,
    dirZ: number,
    speed: number,
    baseY: number,
    maxClimb: number,
  ): InteractHint {
    const t = this.tuning;
    if (this.planVault(state, dirX, dirZ, speed, baseY)) return 'vault';
    // Climbing is for what cannot simply be walked up: a kerb needs no key.
    const reach = t.VAULT_REACH_BASE + t.VAULT_REACH_PER_SPEED * speed;
    const minHeight = Math.max(t.MANTLE_MIN_HEIGHT, t.STEP_HEIGHT + STEP_MARGIN);
    const maxHeight = maxClimb - (state.pos.y - baseY);
    return this.planLedgeToward(state, dirX, dirZ, dirX, dirZ, reach, minHeight, maxHeight) ? 'climb' : 'none';
  }

  /**
   * Plans a vault along (dirX, dirZ): finds the obstacle, measures it, lays out the arc over it
   * and checks that the whole arc is free. What can be vaulted is measured from `baseY` (the feet,
   * or the floor a jump has just started from). Returns false if there is nothing to vault.
   */
  private planVault(state: PlayerState, dirX: number, dirZ: number, speed: number, baseY: number): boolean {
    const t = this.tuning;
    const pos = state.pos;
    const hw = this.halfWidth;
    const feetY = pos.y;
    const reach = t.VAULT_REACH_BASE + t.VAULT_REACH_PER_SPEED * speed;
    const bandMin = feetY + OBSTACLE_BAND_FLOOR;
    const lowestTop = feetY + t.VAULT_MIN_HEIGHT;
    const highestTop = baseY + t.VAULT_MAX_HEIGHT;

    // March the hull footprint along the path and read the height of whatever is under it.
    // `contact` is the first distance at which the footprint is over the obstacle, `far` the
    // first distance at which it has come off the other side.
    let contact = -1;
    let far = -1;
    let top = -Infinity;
    for (let s = MARCH_STEP; ; s += MARCH_STEP) {
      const cx = pos.x + dirX * s;
      const cz = pos.z + dirZ * s;
      const count = this.world.collectBounds(cx - hw, bandMin, cz - hw, cx + hw, highestTop, cz + hw, this.found);
      let sampleTop = -Infinity;
      for (let i = 0; i < count; i++) {
        const solid = this.found[i];
        if (solid.maxY < lowestTop) continue; // low enough to be stepped over
        if (solid.maxY > highestTop || !solid.climbable) return false; // a wall, or not to be touched
        if (solid.maxY > sampleTop) sampleTop = solid.maxY;
      }
      if (contact < 0) {
        if (sampleTop > -Infinity) {
          contact = s;
          top = sampleTop;
        } else if (s >= reach) {
          return false;
        }
        continue;
      }
      if (sampleTop > top) top = sampleTop;
      if (sampleTop <= top - t.VAULT_MIN_DROP_BEHIND) {
        far = s;
        break;
      }
      // The footprint stays over an obstacle for its depth plus one hull width.
      if (s - contact - 2 * hw > t.VAULT_MAX_DEPTH) return false;
    }

    // Lay out the arc: up to just above the top before the hull reaches the obstacle, straight
    // across, and down behind it.
    this.pathStartX = pos.x;
    this.pathStartZ = pos.z;
    this.pathDirX = dirX;
    this.pathDirZ = dirZ;
    this.pathCount = 0;
    const crossY = top + t.VAULT_CLEARANCE;
    const riseEnd = Math.max(0, contact - MARCH_STEP);
    if (!this.addPathPoint(0, feetY)) return false;
    if (!this.addPathSegment(0, feetY, riseEnd, crossY, SHAPE_RISE)) return false;
    if (!this.addPathSegment(riseEnd, crossY, far, crossY, SHAPE_LINE)) return false;
    const low = t.HULL_HEIGHT_LOW;
    if (!this.isPathFree(0, this.pathCount - 1, low)) return false;

    // The landing: as far behind the obstacle as there is room for, down to whatever floor is
    // there, or to the height the obstacle was measured from when there is none (a railing above
    // a drop).
    const descentStart = this.pathCount - 1;
    const probe = this.scratch;
    let landed = false;
    for (let attempt = 0; attempt < LANDING_RUN_FACTORS.length && !landed; attempt++) {
      const end = far + Math.max(MARCH_STEP, t.VAULT_LANDING_RUN * LANDING_RUN_FACTORS[attempt]);
      probe.x = pos.x + dirX * end;
      probe.y = crossY;
      probe.z = pos.z + dirZ * end;
      this.physics.probe(probe, low, AXIS_Y, baseY - crossY);
      const floor = this.physics.blocker;
      const endY = floor ? floor.maxY : baseY;
      this.pathCount = descentStart + 1;
      landed =
        endY <= crossY &&
        this.addPathSegment(far, crossY, end, endY, SHAPE_DESCENT) &&
        this.isPathFree(descentStart, this.pathCount - 1, low) &&
        this.physics.isHullFree(probe.x, endY, probe.z, t.HULL_HEIGHT);
    }
    if (!landed) return false;

    // Stand up again as early in the descent as there is headroom, so the view does not stay low
    // for longer than the obstacle demands.
    const last = this.pathCount - 1;
    this.pathStandIndex = last;
    while (this.pathStandIndex > descentStart && this.isPathFree(this.pathStandIndex - 1, this.pathStandIndex, t.HULL_HEIGHT)) {
      this.pathStandIndex--;
    }

    this.vaultHeight = top - feetY;
    this.vaultEntrySpeed = speed;
    return true;
  }

  /** Appends one sample to the vault path. Returns false when the path buffer is full. */
  private addPathPoint(s: number, y: number): boolean {
    const index = this.pathCount;
    if (index >= PATH_MAX_SAMPLES) return false;
    this.pathS[index] = s;
    this.pathY[index] = y;
    this.pathLength[index] =
      index === 0 ? 0 : this.pathLength[index - 1] + Math.hypot(s - this.pathS[index - 1], y - this.pathY[index - 1]);
    this.pathCount = index + 1;
    return true;
  }

  /**
   * Appends samples from (s0, y0), exclusive, to (s1, y1), inclusive, no further apart than
   * PATH_SPACING * 1.5. The rise is front-loaded and the descent back-loaded, which rounds the
   * trapezoid into an arc that stays clear of the obstacle's top corners.
   */
  private addPathSegment(s0: number, y0: number, s1: number, y1: number, shape: number): boolean {
    const count = Math.max(1, Math.ceil(Math.hypot(s1 - s0, y1 - y0) / PATH_SPACING));
    for (let k = 1; k <= count; k++) {
      const u = k / count;
      let v = u;
      if (shape === SHAPE_RISE) v = u * (1.5 - 0.5 * u);
      else if (shape === SHAPE_DESCENT) v = u * (0.5 + 0.5 * u);
      // The last sample is the end point itself: a landing has to sit exactly on its floor.
      const added = k === count ? this.addPathPoint(s1, y1) : this.addPathPoint(lerp(s0, s1, u), lerp(y0, y1, v));
      if (!added) return false;
    }
    return true;
  }

  /**
   * True if a hull of the given height can follow the vault path from sample `from` to sample
   * `to`. Each pair of neighbouring samples is tested as one box enclosing both hull positions,
   * so nothing can hide between samples.
   */
  private isPathFree(from: number, to: number, hullHeight: number): boolean {
    const hw = this.halfWidth;
    for (let i = from; i < to; i++) {
      const ax = this.pathStartX + this.pathDirX * this.pathS[i];
      const az = this.pathStartZ + this.pathDirZ * this.pathS[i];
      const bx = this.pathStartX + this.pathDirX * this.pathS[i + 1];
      const bz = this.pathStartZ + this.pathDirZ * this.pathS[i + 1];
      const ay = this.pathY[i];
      const by = this.pathY[i + 1];
      const free = this.world.isBoundsFree(
        Math.min(ax, bx) - hw,
        Math.min(ay, by),
        Math.min(az, bz) - hw,
        Math.max(ax, bx) + hw,
        Math.max(ay, by) + hullHeight,
        Math.max(az, bz) + hw,
      );
      if (!free) return false;
    }
    return true;
  }

  /** Starts the vault planned by the last `planInteract`. */
  beginVault(state: PlayerState): void {
    const t = this.tuning;
    const length = this.pathLength[this.pathCount - 1];
    this.moveTime = 0;
    this.pathCursor = 0;
    state.hullHeight = t.HULL_HEIGHT_LOW;
    state.moveProgress = 0;
    state.moveHeight = this.vaultHeight;
    // The body keeps its pace along the arc; a slow or standing start still gets a brisk vault.
    state.moveDuration = clamp(
      length / Math.max(this.vaultEntrySpeed, t.VAULT_EXIT_MIN_SPEED),
      t.VAULT_MIN_TIME,
      t.VAULT_MAX_TIME,
    );
  }

  /** Advances the vault by one tick. Returns true on the tick it completes. */
  updateVault(state: PlayerState, dt: number): boolean {
    const t = this.tuning;
    const pos = state.pos;
    const vel = state.vel;
    const last = this.pathCount - 1;
    this.moveTime += dt;
    const progress = Math.min(1, this.moveTime / state.moveDuration);
    state.moveProgress = progress;

    if (progress >= 1) {
      // Land exactly on the validated end point and hand over to normal movement with the
      // momentum the player came in with.
      pos.x = this.pathStartX + this.pathDirX * this.pathS[last];
      pos.y = this.pathY[last];
      pos.z = this.pathStartZ + this.pathDirZ * this.pathS[last];
      state.hullHeight = t.HULL_HEIGHT;
      const exitSpeed = Math.max(this.vaultEntrySpeed, t.VAULT_EXIT_MIN_SPEED);
      vel.x = this.pathDirX * exitSpeed;
      vel.y = -t.VAULT_EXIT_FALL_SPEED;
      vel.z = this.pathDirZ * exitSpeed;
      return true;
    }

    const travelled = progress * this.pathLength[last];
    while (this.pathCursor < last - 1 && this.pathLength[this.pathCursor + 1] < travelled) this.pathCursor++;
    const i = this.pathCursor;
    const span = this.pathLength[i + 1] - this.pathLength[i];
    const u = span > 0 ? (travelled - this.pathLength[i]) / span : 1;
    const s = lerp(this.pathS[i], this.pathS[i + 1], u);
    const x = this.pathStartX + this.pathDirX * s;
    const y = lerp(this.pathY[i], this.pathY[i + 1], u);
    const z = this.pathStartZ + this.pathDirZ * s;
    vel.x = (x - pos.x) / dt;
    vel.y = (y - pos.y) / dt;
    vel.z = (z - pos.z) / dt;
    pos.x = x;
    pos.y = y;
    pos.z = z;
    if (i >= this.pathStandIndex) state.hullHeight = t.HULL_HEIGHT;
    return false;
  }

  // ------------------------------------------------------------------ mantle: ledge grab and climb

  /**
   * Automatic ledge grab for an airborne player pushing toward a ledge. Returns true if a mantle
   * is possible and worthwhile right now; it is then ready for `beginMantle`. `stepsUp` says that
   * the hull move of this tick steps onto what a body just above a floor can still walk up (the
   * free flight does, a wall run does not).
   */
  planAutoMantle(state: PlayerState, wishX: number, wishZ: number, jumpHeld: boolean, stepsUp: boolean): boolean {
    const lookX = yawForwardX(state.yaw);
    const lookZ = yawForwardZ(state.yaw);
    const t = this.tuning;
    if (!this.planLedgeToward(state, wishX, wishZ, lookX, lookZ, t.MANTLE_REACH, t.MANTLE_MIN_HEIGHT, t.MANTLE_MAX_HEIGHT)) {
      return false;
    }
    // Hands are for what the legs cannot do. With room on top for the body as it is, a body just
    // off the floor (leaving it in a jump, or about to land on it) leaves alone what can be walked
    // up from that floor: the hull move takes it in its stride, at full pace.
    const fitsOnTop = this.ledgeHullHeight >= state.hullHeight;
    if (stepsUp && fitsOnTop && this.ledgeY <= this.physics.walkableTop(state.pos, state.hullHeight)) return false;
    return !this.jumpWillClearLedge(state, jumpHeld);
  }

  /**
   * Tries the (at most two) axis-aligned face directions that both given directions point into,
   * the better aligned one first. `reach` is measured along the aim direction, so a face met at
   * an angle has to be correspondingly closer; `minHeight` and `maxHeight` above the feet bound
   * the ledges that count.
   */
  private planLedgeToward(
    state: PlayerState,
    aimX: number,
    aimZ: number,
    lookX: number,
    lookZ: number,
    reach: number,
    minHeight: number,
    maxHeight: number,
  ): boolean {
    const xFirst = Math.abs(aimX) >= Math.abs(aimZ);
    for (let attempt = 0; attempt < 2; attempt++) {
      const alongX = (attempt === 0) === xFirst;
      const aim = alongX ? aimX : aimZ;
      const look = alongX ? lookX : lookZ;
      const toward = aim > 0 ? 1 : -1;
      if (aim * toward < this.minAimDot || look * toward < this.minAimDot) continue;
      if (this.planLedge(state, alongX ? AXIS_X : AXIS_Z, toward, reach * aim * toward, minHeight, maxHeight)) return true;
    }
    return false;
  }

  /**
   * Plans a mantle onto the ledge in front of the body in one axis direction: finds the face,
   * the lowest surface above it the hull can stand on, and checks the way up and over.
   */
  private planLedge(state: PlayerState, axis: Axis, toward: number, reach: number, minHeight: number, maxHeight: number): boolean {
    const t = this.tuning;
    const physics = this.physics;
    const pos = state.pos;
    const hw = this.halfWidth;
    const alongX = axis === AXIS_X;
    const feetY = pos.y;
    const lowestTop = feetY + minHeight;
    const highestTop = feetY + maxHeight;
    const centre = alongX ? pos.x : pos.z;
    const lateral = alongX ? pos.z : pos.x;
    const front = centre + toward * hw;

    // The face: the nearest solid ahead of the body anywhere between the lowest and the highest
    // height that can be grabbed (arms reach above a hull that would pass underneath).
    const probe = this.scratch;
    probe.x = pos.x;
    probe.y = lowestTop;
    probe.z = pos.z;
    physics.probe(probe, Math.max(feetY + state.hullHeight, highestTop) - lowestTop, axis, toward * reach);
    const blocker = physics.blocker;
    if (!blocker) return false;
    // The body goes up where it is stopped. Usually that is the face of the ledge itself, but it
    // may be something thinner in front of it (a pipe, a panel) with the edge a little behind.
    const contactFace = nearFace(blocker, alongX, toward);
    let face = contactFace;

    let ledgeY = 0;
    let target = 0;
    let ledgeSolid: Solid | null = null;
    for (let pass = 0; pass < 2; pass++) {
      // Where the hull would stand: fully past the edge, so it is supported across its width.
      target = face + toward * (hw + t.MANTLE_LEDGE_INSET);
      const targetX = alongX ? target : lateral;
      const targetZ = alongX ? lateral : target;
      const found = this.found;
      const count = this.world.collectBounds(
        targetX - hw,
        lowestTop - SURFACE_TOLERANCE,
        targetZ - hw,
        targetX + hw,
        highestTop,
        targetZ + hw,
        found,
      );
      // The ledge is the lowest top there with room for at least the low hull on it.
      ledgeY = -Infinity;
      for (;;) {
        let next = Infinity;
        for (let i = 0; i < count; i++) {
          const y = found[i].maxY;
          if (y > ledgeY && y < next && y >= lowestTop && y <= highestTop) next = y;
        }
        if (next === Infinity) return false;
        ledgeY = next;
        if (physics.isHullFree(targetX, ledgeY, targetZ, t.HULL_HEIGHT_LOW)) break;
      }
      // The solid owning the edge is the one that surface starts with, seen from the player.
      let edgeDistance = Infinity;
      for (let i = 0; i < count; i++) {
        const solid = found[i];
        if (solid.maxY !== ledgeY) continue;
        const distance = (nearFace(solid, alongX, toward) - face) * toward;
        if (distance < edgeDistance - SURFACE_TOLERANCE) {
          edgeDistance = distance;
          ledgeSolid = solid;
        } else if (distance < edgeDistance + SURFACE_TOLERANCE && solid.climbable) {
          ledgeSolid = solid; // flush neighbours share the edge: one grabbable solid is enough
        }
      }
      if (!ledgeSolid || !ledgeSolid.climbable) return false;
      if (edgeDistance <= SURFACE_TOLERANCE) break;
      // The edge lies behind what was met first: stand past the edge, not past that.
      if (pass === 1) return false;
      face += toward * edgeDistance;
      if ((face - front) * toward > reach) return false;
    }

    const gap = Math.max(0, (contactFace - front) * toward);
    let contact = gap > WALL_SKIN ? contactFace - toward * (hw + WALL_SKIN) : centre;
    let overTime: number = t.MANTLE_OVER_TIME;
    let hullHeight = this.ledgePathHull(alongX, lateral, centre, contact, target, feetY, ledgeY);
    if (hullHeight === 0 && gap > WALL_SKIN) {
      // Something low along the foot of the face (a kerb, a skirting) stops the feet before the
      // hands are there. Within arm's reach of the face the body goes up where it is stopped and
      // over from there, which takes that much longer; anything deeper is walked onto first.
      const stopped = centre + physics.probe(pos, state.hullHeight, axis, toward * gap);
      const depth = (contact - stopped) * toward;
      if (depth > 2 * hw + SURFACE_TOLERANCE) return false;
      contact = stopped;
      overTime *= 1 + depth / (2 * hw + t.MANTLE_LEDGE_INSET);
      hullHeight = this.ledgePathHull(alongX, lateral, centre, contact, target, feetY, ledgeY);
    }
    if (hullHeight === 0) return false;

    this.ledgeAxis = axis;
    this.ledgeToward = toward;
    this.ledgeStart = centre;
    this.ledgeContact = contact;
    this.ledgeTarget = target;
    this.ledgeStartY = feetY;
    this.ledgeY = ledgeY;
    this.ledgeGap = gap;
    this.ledgeHullHeight = hullHeight;
    this.ledgeOverTime = overTime;
    this.ledgeSolid = ledgeSolid;
    return true;
  }

  /**
   * The tallest hull (standing, else low) that can follow the mantle path, or 0 if neither can.
   */
  private ledgePathHull(
    alongX: boolean,
    lateral: number,
    centre: number,
    contact: number,
    target: number,
    feetY: number,
    ledgeY: number,
  ): number {
    const t = this.tuning;
    if (this.isLedgePathFree(alongX, lateral, centre, contact, target, feetY, ledgeY, t.HULL_HEIGHT)) return t.HULL_HEIGHT;
    if (this.isLedgePathFree(alongX, lateral, centre, contact, target, feetY, ledgeY, t.HULL_HEIGHT_LOW)) return t.HULL_HEIGHT_LOW;
    return 0;
  }

  /**
   * True if a hull of the given height can go from where it is to the face while rising to the
   * ledge height, and from there straight onto the ledge. Both legs are axis-aligned, so each
   * sweeps exactly one box.
   */
  private isLedgePathFree(
    alongX: boolean,
    lateral: number,
    centre: number,
    contact: number,
    target: number,
    feetY: number,
    ledgeY: number,
    hullHeight: number,
  ): boolean {
    const hw = this.halfWidth;
    const riseMin = Math.min(centre, contact) - hw;
    const riseMax = Math.max(centre, contact) + hw;
    const overMin = Math.min(contact, target) - hw;
    const overMax = Math.max(contact, target) + hw;
    const top = ledgeY + hullHeight;
    if (alongX) {
      return (
        this.world.isBoundsFree(riseMin, feetY, lateral - hw, riseMax, top, lateral + hw) &&
        this.world.isBoundsFree(overMin, ledgeY, lateral - hw, overMax, top, lateral + hw)
      );
    }
    return (
      this.world.isBoundsFree(lateral - hw, feetY, riseMin, lateral + hw, top, riseMax) &&
      this.world.isBoundsFree(lateral - hw, ledgeY, overMin, lateral + hw, top, overMax)
    );
  }

  /**
   * A rising jump that is going to put the feet above the planned ledge by itself should not be
   * interrupted. With the face still ahead, "by itself" means: by the time the hull gets there
   * (an edge missed by less than the air step is stepped onto). Otherwise the body would hit the
   * face first, and grabbing the ledge now is what keeps the player moving.
   */
  private jumpWillClearLedge(state: PlayerState, jumpHeld: boolean): boolean {
    const t = this.tuning;
    const vy = state.vel.y;
    if (vy <= 0) return false;
    const gravity = jumpHeld ? t.GRAVITY_RISE : t.GRAVITY_FALL;
    const timeToApex = vy / gravity;
    const apexY = state.pos.y + 0.5 * vy * timeToApex;
    if (apexY < this.ledgeY) return false;
    const approachSpeed = (this.ledgeAxis === AXIS_X ? state.vel.x : state.vel.z) * this.ledgeToward;
    if (this.ledgeGap <= WALL_SKIN || approachSpeed <= 0) return true; // nothing to run into
    const arrival = this.ledgeGap / approachSpeed;
    const fallTime = arrival - timeToApex;
    const arrivalY =
      fallTime <= 0
        ? state.pos.y + vy * arrival - 0.5 * gravity * arrival * arrival
        : apexY - 0.5 * t.GRAVITY_FALL * fallTime * fallTime;
    return arrivalY >= this.ledgeY - t.AIR_STEP_HEIGHT;
  }

  /** Solid whose top the planned (or just finished) mantle ends on. */
  get mantleLedge(): Solid | null {
    return this.ledgeSolid;
  }

  /** Starts the mantle planned by the last `planAutoMantle` / `planInteract`. */
  beginMantle(state: PlayerState): void {
    const t = this.tuning;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    const rise = this.ledgeY - this.ledgeStartY;
    // Up at the rise speed, but no faster toward the face than the player was already going.
    const riseTime = Math.max(rise / t.MANTLE_RISE_SPEED, this.ledgeGap / Math.max(speed, t.VAULT_EXIT_MIN_SPEED));
    const duration = clamp(riseTime + this.ledgeOverTime, t.MANTLE_MIN_TIME, t.MANTLE_MAX_TIME);
    this.moveTime = 0;
    this.mantleRiseTime = duration - this.ledgeOverTime;
    this.mantleExitSpeed = Math.min(t.RUN_SPEED, 2 + 0.6 * speed);
    state.hullHeight = this.ledgeHullHeight;
    state.moveProgress = 0;
    state.moveDuration = duration;
    state.moveHeight = rise;
  }

  /**
   * Advances the mantle by one tick: first up the face (closing any gap to it on the way), then
   * straight over the edge. Returns true on the tick it completes, standing on the ledge.
   */
  updateMantle(state: PlayerState, dt: number): boolean {
    const pos = state.pos;
    const vel = state.vel;
    const alongX = this.ledgeAxis === AXIS_X;
    this.moveTime += dt;
    const duration = state.moveDuration;
    const done = this.moveTime >= duration;
    state.moveProgress = done ? 1 : this.moveTime / duration;

    let coord = this.ledgeTarget;
    let y = this.ledgeY;
    if (!done && this.moveTime < this.mantleRiseTime) {
      const u = this.moveTime / this.mantleRiseTime;
      coord = lerp(this.ledgeStart, this.ledgeContact, u);
      y = lerp(this.ledgeStartY, this.ledgeY, easeOutQuad(u)); // a strong pull that settles at the top
    } else if (!done) {
      const u = (this.moveTime - this.mantleRiseTime) / (duration - this.mantleRiseTime);
      coord = lerp(this.ledgeContact, this.ledgeTarget, u * (0.5 + 0.5 * u)); // pushing off: speeds up
    }

    const previous = alongX ? pos.x : pos.z;
    const speed = done ? this.ledgeToward * this.mantleExitSpeed : (coord - previous) / dt;
    vel.x = alongX ? speed : 0;
    vel.y = done ? 0 : (y - pos.y) / dt;
    vel.z = alongX ? 0 : speed;
    if (alongX) pos.x = coord;
    else pos.z = coord;
    pos.y = y;
    return done;
  }
}

/** Coordinate of the face of `solid` that a mover travelling in direction `toward` meets first. */
function nearFace(solid: Solid, alongX: boolean, toward: number): number {
  if (alongX) return toward > 0 ? solid.minX : solid.maxX;
  return toward > 0 ? solid.minZ : solid.maxZ;
}
