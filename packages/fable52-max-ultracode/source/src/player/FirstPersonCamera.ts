/**
 * The first-person camera: where the eye is, where it looks and how wide it sees.
 *
 * Aim comes straight from the simulation, so mouse look is 1:1 and never smoothed. Everything else
 * is a stack of small offsets that makes speed, weight and contact readable: the stride, the lean
 * into a strafe or away from a wall, the give of a landing, the widening view at speed.
 *
 * What keeps the stack honest:
 *  - Every layer is a closed-form filter (exponential smoothing or an exactly integrated spring)
 *    or a pure function of simulation state. The motion is therefore the same at any frame rate,
 *    stable for any frame time, and always returns to rest: nothing can accumulate or drift.
 *  - The simulation advances in fixed ticks between frames. What it announces (events and mode
 *    changes) is placed at its own moment inside the frame instead of at the frame boundary, so a
 *    landing dip starts on the tick of the landing whether a frame spans half a tick or four.
 *  - Layers run at full strength and are multiplied by the motion setting only when the camera is
 *    posed. REDUCED is exactly 40% and OFF exactly nothing, and the setting can change at any
 *    time. The stance height, the step smoothing and the tick interpolation are functional and
 *    are never scaled.
 *  - The eye stays inside the collision hull, so it cannot see through geometry the hull is
 *    resting against: the sideways offsets are capped, and no effect lifts the eye into the top
 *    of the hull. The one time the eye is above the hull is while the hull has gone low under it
 *    and the eye is still on its way: the first moments of a slide, the tucked hull of a vault.
 *    Up there the hull vouches for nothing, so the eye is kept clear of whatever the collision
 *    world says hangs over it (see setObstacles).
 */
import * as THREE from 'three';
import { LOOK } from '../core/Palette';
import type { Settings } from '../core/Settings';
import { DEG2RAD, TAU, clamp, damp, lerp, saturate, smoothstep, unlerp, yawRightX, yawRightZ } from '../core/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Solid } from '../world/LevelTypes';
import type { MoveMode, PlayerEvent, PlayerState } from './PlayerTypes';
import { TUNING } from './Tuning';

const FIXED_DT = TUNING.FIXED_DT;
/** Frame times beyond this add nothing (every layer has long settled) and only risk overflow. */
const MAX_FRAME_TIME = 1;

/** A critically damped spring has covered 95% of a step after this many time constants. */
const SETTLE_95 = 4.744;
/** Rate of the critically damped spring that settles (to 95%) in the given time. */
function settleRate(seconds: number): number {
  return SETTLE_95 / seconds;
}

/** The most time constants `settleSpan` asks for: enough for 99.7% of the way. */
const SETTLE_SPAN_MAX = 8;

/**
 * How many time constants a critically damped spring at rest needs to cover `share` of the way to
 * its target: the inverse of 1 - (1 + x) e^-x, which has no closed form, by bisection.
 */
function settleSpan(share: number): number {
  if (share <= 0) return 0;
  let low = 0;
  let high = SETTLE_SPAN_MAX;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (1 - (1 + middle) * Math.exp(-middle) < share) low = middle;
    else high = middle;
  }
  return high;
}

// ---------------------------------------------------------------------- limits

/** The eye stays at least this far below the top of the hull. */
const HEAD_CLEARANCE = 0.1;
/** Largest horizontal distance between the eye and the centre line of the hull. */
const MAX_SIDE_OFFSET = 0.05;
/**
 * What hangs over the hull is looked for above its own footprint, less this much, so that a wall
 * the hull is touching is not taken for a ceiling.
 */
const FOOTPRINT_INSET = 0.01;
/** A solid is overhead if its underside is no lower than this far below the top of the hull. */
const OVERHEAD_TOLERANCE = 0.05;
/** The eye never comes closer to the feet than this, whatever the dips add up to. */
const MIN_EYE_HEIGHT = 0.3;
/** Aim plus effects stops short of straight up and straight down, so the view can never flip over. */
const MAX_TOTAL_PITCH = Math.PI / 2 - 0.002;
/** Upper bound of the field of view in degrees, effects included. */
const MAX_FIELD_OF_VIEW = 110;
/** The field-of-view effects are applied in steps of this size, so a settled view stops changing. */
const FOV_STEP = 1 / 1024;

// ---------------------------------------------------------------------- stance

/** Seconds the eye takes down into a slide. */
const EYE_DROP_TIME = 0.12;
const EYE_DROP_RATE = settleRate(EYE_DROP_TIME);
const EYE_RISE_RATE = settleRate(0.18);
/** A drop hurried to get under something aims this far below what it has to clear. */
const DUCK_MARGIN = 0.02;

// ---------------------------------------------------------------------- stride (head bob)

/** How far the eye sinks onto each footfall at sprint speed, in metres. */
const BOB_DIP = 0.035;
/** Share of the sprint bob at run speed. */
const BOB_RUN_SHARE = 0.02 / BOB_DIP;
/** Sideways travel toward the planted foot, once per two steps. */
const BOB_SWAY = 0.012;
const BOB_ROLL = 0.25 * DEG2RAD;
/**
 * Stride-phase lags (one step is 0.5): the body sinks lowest, and sits furthest over the planted
 * foot, at mid-stance, a moment after the footfall the simulation reports.
 */
const BOB_DIP_LAG = 0.08;
const BOB_SWAY_LAG = 0.1;
const BOB_CROUCH_SHARE = 0.6;
const BOB_WALL_SHARE = 0.5;
const BOB_FADE_IN_RATE = 9;
const BOB_FADE_OUT_RATE = 12;

// ---------------------------------------------------------------------- field of view

/** Degrees added between run speed and full-momentum speed. */
const FOV_SPEED_GAIN = 8;
const FOV_FULL_SPEED = TUNING.SPRINT_SPEED + TUNING.FLOW_BONUS_SPEED;
/** Degrees added by a fast fall, reached at FOV_FALL_FULL_SPEED. */
const FOV_FALL_GAIN = 3;
const FOV_FALL_START_SPEED = 8;
const FOV_FALL_FULL_SPEED = 20;
/** The view widens faster than it narrows (1/s). */
const FOV_WIDEN_RATE = 6;
const FOV_NARROW_RATE = 2.5;
/** Peak of the kick at the start of a slide, in degrees, reached after 1 / FOV_KICK_RATE seconds. */
const FOV_SLIDE_KICK = 2;
const FOV_KICK_RATE = 16;

// ---------------------------------------------------------------------- leans

const STRAFE_ROLL = 1.2 * DEG2RAD;
/** Sideways speed that earns the full strafe lean: a flat-out strafe. */
const STRAFE_FULL_SPEED = TUNING.RUN_SPEED * TUNING.STRAFE_FACTOR;
const STRAFE_ROLL_RATE = 9;

/** The lean of the view toward the wall being run: slight, as the brief asks. */
const WALL_TILT = 9 * DEG2RAD;
/** The tilt is full while the wall is at least this squarely beside the view (1 = exactly beside). */
const WALL_TILT_FULL_SIDE = 0.8;
const WALL_TILT_IN_RATE = settleRate(0.18);
const WALL_TILT_OUT_RATE = settleRate(0.25);
/** How far the eye moves away from the wall being run, in metres. */
const WALL_EYE_SHIFT = 0.04;
/**
 * The push of a wall jump: the tilt and the eye shift first grow at this share of themselves per
 * second, which makes both swell by about a tenth (1 degree, 4 mm) over the first 20 ms before
 * they let go. The shift stays inside MAX_SIDE_OFFSET even with the stride sway on top.
 */
const WALL_JUMP_KICK = 11.25;

const SLIDE_ROLL = 2.5 * DEG2RAD;
const SLIDE_LEAN_IN_RATE = settleRate(0.15);
const SLIDE_LEAN_OUT_RATE = settleRate(0.25);

// ---------------------------------------------------------------------- impacts

/** Damping ratio of the landing spring: one dip and a return with about 5% overshoot. */
const LAND_DAMPING = 0.7;
/**
 * Dip depth in metres at the impact speeds where a landing turns medium and hard, and at the
 * speed where it stops growing. Between them the depth follows the impact speed in straight
 * lines, so the dip never jumps at a threshold: a full jump on level ground (9 m/s, soft) gives
 * about 0.04 m, a mid medium landing 0.10 m, a solid hard one 0.18 m.
 */
const LAND_DIP_AT_MEDIUM = 0.06;
const LAND_DIP_AT_HARD = 0.14;
const LAND_DIP_MAX = 0.2;
/** Impact speed above LAND_HARD_SPEED at which the dip reaches LAND_DIP_MAX. */
const LAND_HARD_SPEED_RANGE = 6;
/** Dip depth of a solid hard landing: it gets the full recovery time. */
const LAND_DIP_HEAVY = 0.18;
/** A landing rolled out into a slide is absorbed by the slide: only this share of the dip is left. */
const LAND_INTO_SLIDE_SHARE = 0.5;
/** Pitch nod per metre of dip: three degrees for the deepest landing. */
const LAND_NOD_PER_METRE = (3 * DEG2RAD) / LAND_DIP_MAX;
/** Seconds until the eye is back at rest height: light landings recover faster than heavy ones. */
const LAND_RECOVERY_LIGHT = 0.25;
const LAND_RECOVERY_HEAVY = 0.4;
/** Dips from landings in quick succession never add up beyond this. */
const LAND_DIP_LIMIT = 0.24;

/** Peak of the lift at take-off, in metres, reached after 1 / LIFT_RATE seconds. */
const JUMP_LIFT = 0.02;
const WALL_JUMP_LIFT = 0.032;
const LIFT_RATE = 14;

/** Peak pitch recoil from running into a wall at BONK_FULL_SPEED or faster. */
const BONK_RECOIL = 2.5 * DEG2RAD;
const BONK_FULL_SPEED = 9;
const RECOIL_RATE = 20;

// ---------------------------------------------------------------------- scripted moves

/** Vault: pitch dip and roll toward the planting (left) hand at their peaks. */
const VAULT_PITCH_DIP = 6 * DEG2RAD;
const VAULT_ROLL = 4 * DEG2RAD;
/** Obstacle height and vault time that earn the full effect; lower and shorter vaults get less. */
const VAULT_FULL_HEIGHT = 1.1;
const VAULT_FULL_TIME = 0.42;
/** A vault folds the legs up under the body: the eye can come this much closer to the feet. */
const VAULT_TUCK_MAX = TUNING.EYE_HEIGHT - TUNING.EYE_HEIGHT_LOW;
/** How far the eye rises over a vault at full motion, as a share of the height the feet climb. */
const VAULT_EYE_LIFT_SHARE = 0.18;

/** Mantle: the look drops as the arms take the weight and levels out as the body comes up. */
const MANTLE_PITCH_DIP = 4 * DEG2RAD;
/** Mantle: the head shifts over one arm, then the other. */
const MANTLE_SWAY = 0.018;
const MANTLE_ROLL = 1 * DEG2RAD;
/** Climb height that earns the full effect. */
const MANTLE_FULL_HEIGHT = 1.4;
/** Largest value of sin(2 pi t) * sin(pi t), the shape of the mantle sway. */
const MANTLE_SWAY_PEAK = 0.7698;

// ---------------------------------------------------------------------- queued impulses

const IMPULSE_LAND = 0;
const IMPULSE_JUMP = 1;
const IMPULSE_WALL_JUMP = 2;
const IMPULSE_SLIDE = 3;
const IMPULSE_BONK = 4;
/** More impulses than the simulation can produce in the longest frame it will catch up on. */
const IMPULSE_CAPACITY = 16;
/** Tick stamp of an impulse that arrived before the camera had seen any simulation state. */
const UNKNOWN_TICK = -1;

/** Growth of `stepOffset` over one tick, run backward: the inverse of the simulation's decay. */
const STEP_OFFSET_UNDECAY = Math.exp(TUNING.STEP_OFFSET_DECAY * FIXED_DT);

/**
 * A damped spring integrated in closed form, so a step of any length lands exactly where many
 * small steps would: the motion does not depend on the frame rate and cannot blow up.
 *
 * It carries its own target and rate, and every field starts out as a number. Both keep the
 * engine from boxing numbers on the heap a dozen times a frame: it boxes a number handed from one
 * function to another, and one stored in a field that has ever held anything else (a field
 * declared bare and filled in by the constructor has held `undefined`).
 */
class Spring {
  value = 0;
  velocity = 0;
  /** Where the spring is heading. */
  target = 0;
  /** Undamped angular frequency in rad/s. */
  rate = 0;
  /** Damping ratio: 1 never overshoots, lower values overshoot a little. */
  private readonly damping: number = 1;

  constructor(rest: number, rate: number, damping = 1) {
    this.value = rest;
    this.target = rest;
    this.rate = rate;
    this.damping = damping;
  }

  /** Advance by `dt` seconds toward the target. */
  step(dt: number): void {
    const target = this.target;
    const rate = this.rate;
    const damping = this.damping;
    const offset = this.value - target;
    const velocity = this.velocity;
    if (damping >= 1) {
      const decay = Math.exp(-rate * dt);
      const slope = velocity + rate * offset;
      this.value = target + (offset + slope * dt) * decay;
      this.velocity = (velocity - rate * slope * dt) * decay;
      return;
    }
    const envelopeRate = damping * rate;
    const swingRate = rate * Math.sqrt(1 - damping * damping);
    const decay = Math.exp(-envelopeRate * dt);
    const cos = Math.cos(swingRate * dt);
    const sin = Math.sin(swingRate * dt);
    const quadrature = (velocity + envelopeRate * offset) / swingRate;
    this.value = target + decay * (offset * cos + quadrature * sin);
    this.velocity = decay * (velocity * cos - (envelopeRate * quadrature + swingRate * offset) * sin);
  }

  /** Put the spring at rest at `value`. */
  reset(value = 0): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }
}

/** Velocity that makes a critically damped spring at rest peak at `peak` (after 1 / rate seconds). */
function kickForPeak(peak: number, rate: number): number {
  return peak * rate * Math.E;
}

/** The same for the landing spring: velocity for a given dip depth. */
const LAND_KICK_PER_DEPTH = Math.exp((LAND_DAMPING * Math.acos(LAND_DAMPING)) / Math.sqrt(1 - LAND_DAMPING * LAND_DAMPING));
/** The landing spring first returns to rest after half a swing: its rate for a recovery time of 1 s. */
const LAND_RATE_SECONDS = Math.PI / Math.sqrt(1 - LAND_DAMPING * LAND_DAMPING);

/**
 * t^rise * (1 - t)^fall scaled to peak at 1. The peak sits at rise / (rise + fall); with both
 * exponents above 1 the curve leaves and returns to zero with no slope, so it never kinks.
 */
function bump(t: number, rise: number, fall: number): number {
  const peak = rise / (rise + fall);
  return (Math.pow(t, rise) * Math.pow(1 - t, fall)) / (Math.pow(peak, rise) * Math.pow(1 - peak, fall));
}

/** How deep the eye dips for a landing at the given impact speed, in metres. */
function landingDip(impact: number, intoSlide: boolean): number {
  const medium = TUNING.LAND_MEDIUM_SPEED;
  const hard = TUNING.LAND_HARD_SPEED;
  let depth: number;
  if (impact < medium) depth = LAND_DIP_AT_MEDIUM * saturate(impact / medium);
  else if (impact < hard) depth = lerp(LAND_DIP_AT_MEDIUM, LAND_DIP_AT_HARD, unlerp(medium, hard, impact));
  else depth = lerp(LAND_DIP_AT_HARD, LAND_DIP_MAX, unlerp(hard, hard + LAND_HARD_SPEED_RANGE, impact));
  return intoSlide ? depth * LAND_INTO_SLIDE_SHARE : depth;
}

/**
 * When a point moving at `speed` enters and when it leaves the stretch from `near` to `far`, both
 * measured from where the point is now: the two halves of a swept overlap test along one axis.
 */
function enterTime(near: number, far: number, speed: number): number {
  if (speed > 0) return near / speed;
  if (speed < 0) return far / speed;
  return near < 0 && far > 0 ? -Infinity : Infinity;
}

function exitTime(near: number, far: number, speed: number): number {
  if (speed > 0) return far / speed;
  if (speed < 0) return near / speed;
  return Infinity;
}

/**
 * True if `solid` hangs over the given footprint with its underside between `bottomY` and `topY`.
 * A solid that starts lower is beside the hull, not over it.
 *
 * The camera first asks the world's grid whether that space is free at all, which it is on nearly
 * every frame. Only when it is not does it go through the solids with this test: a plain pass
 * allocates nothing, where the grid's list query has to regrow its list on every call.
 */
function isOverhead(solid: Solid, minX: number, minZ: number, maxX: number, maxZ: number, bottomY: number, topY: number): boolean {
  return (
    solid.minY >= bottomY - OVERHEAD_TOLERANCE &&
    solid.minY < topY &&
    solid.minX < maxX &&
    solid.maxX > minX &&
    solid.minZ < maxZ &&
    solid.maxZ > minZ
  );
}

/**
 * Seconds until a square footprint of half-width `reach`, centred on (x, z) and moving at
 * (velX, velZ), is under `solid`. Zero if it already is, Infinity if it never will be.
 */
function timeUntilUnder(solid: Solid, x: number, z: number, velX: number, velZ: number, reach: number): number {
  const nearX = solid.minX - reach - x;
  const farX = solid.maxX + reach - x;
  const nearZ = solid.minZ - reach - z;
  const farZ = solid.maxZ + reach - z;
  const enter = Math.max(0, enterTime(nearX, farX, velX), enterTime(nearZ, farZ, velZ));
  const exit = Math.min(exitTime(nearX, farX, velX), exitTime(nearZ, farZ, velZ));
  return enter < exit ? enter : Infinity;
}

/**
 * The eye height the stance heads for. A vault folds the body by a curve of its own (see
 * vaultTuck) instead: the low hull it travels in would otherwise drop the eye a metre just as the
 * path lifts the feet, and the view would dip before every obstacle.
 */
function stanceTargetOf(state: Readonly<PlayerState>): number {
  return state.mode === 'vault' ? TUNING.EYE_HEIGHT : state.eyeHeightTarget;
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  // ---- the smoothed layers, at full motion strength. Each heads for a target that is read from
  // ---- the simulation state when that state takes effect (see runFrame).
  /** Eye height above the feet for the current stance. */
  private readonly stance = new Spring(TUNING.EYE_HEIGHT, EYE_RISE_RATE);
  /** Strength of the stride bob: 0 at rest and off the ground, 1 at sprint speed. */
  private bobGain = 0;
  private bobGainTarget = 0;
  /** Degrees added for speed and for falling. */
  private fovBoost = 0;
  private fovBoostTarget = 0;
  private strafeRoll = 0;
  private strafeRollTarget = 0;
  private readonly wallTilt = new Spring(0, WALL_TILT_OUT_RATE);
  /** World-space eye shift away from the wall being run. */
  private readonly wallShiftX = new Spring(0, WALL_TILT_OUT_RATE);
  private readonly wallShiftZ = new Spring(0, WALL_TILT_OUT_RATE);
  /** 0 upright .. 1 leaning into a slide. */
  private readonly slideLean = new Spring(0, SLIDE_LEAN_OUT_RATE);
  /** Vertical give of a landing in metres (negative is down); the pitch nod follows it. */
  private readonly landing = new Spring(0, LAND_RATE_SECONDS / LAND_RECOVERY_LIGHT, LAND_DAMPING);
  /** Take-off lift in metres. */
  private readonly lift = new Spring(0, LIFT_RATE);
  /** Pitch recoil from running into a wall, radians. */
  private readonly recoil = new Spring(0, RECOIL_RATE);
  /** Slide-start widening in degrees. */
  private readonly fovKick = new Spring(0, FOV_KICK_RATE);
  /**
   * How far a vault has the feet folded up under the eye, in metres. While the vault runs this is
   * read straight off the hull's path (see vaultTuck); the spring only holds what the end of a
   * vault leaves over (nothing, unless it ended on higher ground) and lets it go.
   */
  private readonly tuck = new Spring(0, EYE_RISE_RATE);

  // ---- what the camera last saw of the simulation
  /** The simulation's live state, kept so that incoming events can be stamped with their tick. */
  private tracked: Readonly<PlayerState> | null = null;
  private mode: MoveMode = 'ground';
  private modeTime = 0;
  /** Simulation tick of the state the previous frame was drawn from. */
  private seenTick = 0;
  private stridePhase = 0;
  /** Stride phase covered per tick, for showing the stride between ticks. */
  private stridePerTick = 0;
  /** Ticks of the most recent air step (the hull popped onto an edge) and landing, for the step smoothing. */
  private airStepTick = UNKNOWN_TICK;
  private landTick = UNKNOWN_TICK;
  /** Feet height where the current vault set off, and how far above it the feet climb. */
  private vaultBaseY = 0;
  private vaultClimb = 0;
  private vaultBaseKnown = false;
  /** Tick on which the last vault handed over to normal movement. */
  private vaultEndTick = UNKNOWN_TICK;

  // ---- what hangs over the hull
  private obstacles: CollisionWorld | null = null;

  // ---- impulses announced by the simulation since the last frame, oldest first
  private readonly impulseKind = new Uint8Array(IMPULSE_CAPACITY);
  private readonly impulseTick = new Int32Array(IMPULSE_CAPACITY);
  private readonly impulseAmount = new Float64Array(IMPULSE_CAPACITY);
  private impulseCount = 0;

  // ---- the pose of the current frame
  private posedEyeHeight: number = TUNING.EYE_HEIGHT;
  private posedPitchOffset = 0;

  constructor(private readonly settings: Settings) {
    this.camera = new THREE.PerspectiveCamera(settings.value.fieldOfView, 16 / 9, LOOK.cameraNear, LOOK.cameraFar);
    this.camera.rotation.order = 'YXZ';
  }

  /** Roll of the current frame in radians; positive tips the top of the view to the left. */
  get roll(): number {
    return this.camera.rotation.z;
  }

  /** Pitch that effects add to the player's aim in the current frame, radians (positive is up). */
  get pitchOffset(): number {
    return this.posedPitchOffset;
  }

  /** Height of the eye above the feet as drawn in the current frame, in metres. */
  get eyeHeight(): number {
    return this.posedEyeHeight;
  }

  setAspect(aspect: number): void {
    if (this.camera.aspect === aspect) return;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Shows the camera the collision world, so that it can tell what hangs over the hull. The hull
   * vouches for the space up to its own top only; where the eye is higher (the first moments of a
   * slide, a vault) the camera then keeps it clear of real geometry: it ducks in time for a low
   * duct and never looks into one. Without a world it has to take that space on trust.
   */
  setObstacles(world: CollisionWorld | null): void {
    this.obstacles = world;
  }

  /** Feed of things the player did, for kicks, dips and tilts. */
  onPlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'land':
        if (this.tracked) this.landTick = this.tracked.tick;
        this.queueImpulse(IMPULSE_LAND, landingDip(event.impact, event.intoSlide));
        break;
      case 'jump':
        this.queueImpulse(IMPULSE_JUMP, 0);
        break;
      case 'wallJump':
        this.queueImpulse(IMPULSE_WALL_JUMP, 0);
        break;
      case 'slideStart':
        this.queueImpulse(IMPULSE_SLIDE, 0);
        break;
      case 'bonk':
        this.queueImpulse(IMPULSE_BONK, BONK_RECOIL * saturate(event.speed / BONK_FULL_SPEED));
        break;
      case 'airStep':
        if (this.tracked) this.airStepTick = this.tracked.tick;
        break;
      case 'vault':
        // Announced after the vault's first tick: the tick before it is where the feet set off.
        if (this.tracked) {
          this.vaultBaseY = this.tracked.prevPos.y;
          this.vaultBaseKnown = true;
        }
        break;
      default:
        // Footsteps, wall-run and mantle events need no impulse: the stride, the tilt and the
        // move curves are read from the state itself, so they cannot fall out of step with it.
        break;
    }
  }

  /** Place the camera for this rendered frame; `alpha` blends the previous tick position into the current one. */
  update(state: Readonly<PlayerState>, alpha: number, dt: number): void {
    this.tracked = state;
    const frameTime = dt > 0 ? (dt < MAX_FRAME_TIME ? dt : MAX_FRAME_TIME) : 0;
    const blend = alpha > 0 ? (alpha < 1 ? alpha : 1) : 0;
    // Ticks simulated since the previous frame (none at high frame rates, several at low ones).
    const ticks = Math.max(0, state.tick - this.seenTick);
    this.seenTick = state.tick;
    this.trackStride(state, ticks);
    this.runFrame(state, blend, frameTime, ticks);
    this.pose(state, blend);
  }

  /** Forget all motion state (after a respawn or teleport). */
  reset(state: Readonly<PlayerState>): void {
    this.tracked = state;
    this.impulseCount = 0;
    this.airStepTick = UNKNOWN_TICK;
    this.landTick = UNKNOWN_TICK;
    this.seenTick = state.tick;
    this.stridePhase = state.stridePhase;
    this.stridePerTick = 0;

    this.stance.reset(stanceTargetOf(state));
    this.bobGain = 0;
    this.fovBoost = 0;
    this.strafeRoll = 0;
    this.wallTilt.reset();
    this.wallShiftX.reset();
    this.wallShiftZ.reset();
    this.slideLean.reset();
    this.landing.reset();
    this.lift.reset();
    this.recoil.reset();
    this.fovKick.reset();
    this.tuck.reset();
    this.vaultBaseKnown = false;
    this.vaultClimb = 0;
    this.vaultEndTick = UNKNOWN_TICK;
    // Nothing carries over from the mode the camera was in, not even the fact of having left it.
    this.mode = state.mode;

    this.retarget(state);
    this.pose(state, 1);
  }

  // ------------------------------------------------------------------ the frame's timeline

  private queueImpulse(kind: number, amount: number): void {
    if (this.impulseCount === IMPULSE_CAPACITY) {
      // Never reached in play (see IMPULSE_CAPACITY); if it is, the oldest impulse matters least.
      this.impulseKind.copyWithin(0, 1);
      this.impulseTick.copyWithin(0, 1);
      this.impulseAmount.copyWithin(0, 1);
      this.impulseCount--;
    }
    const slot = this.impulseCount++;
    this.impulseKind[slot] = kind;
    this.impulseTick[slot] = this.tracked ? this.tracked.tick : UNKNOWN_TICK;
    this.impulseAmount[slot] = amount;
  }

  /**
   * Advances every layer across the frame that ends at the instant being drawn. The frame is cut
   * where the simulation changed mode and where it announced an impulse, so each takes effect at
   * its own moment: on the tick it happened, not on the next frame boundary.
   */
  private runFrame(state: Readonly<PlayerState>, alpha: number, dt: number, ticks: number): void {
    // The newest tick was first drawn `alpha` of a tick ago; that is when its state took effect.
    // A new mode says exactly how many ticks before that it began. Otherwise the state moved on
    // somewhere in the ticks of this frame, and the middle of them is the unbiased guess: it gives
    // every frame rate the same delay on average. With no new tick only the aim can have changed.
    const modeChanged = state.mode !== this.mode || state.modeTime < this.modeTime;
    let stateAge = 0;
    if (modeChanged) stateAge = state.modeTime + alpha * FIXED_DT;
    else if (ticks > 0) stateAge = (alpha + (ticks - 1) / 2) * FIXED_DT;
    const retargetAt = clamp(dt - stateAge, 0, dt);

    let cursor = 0;
    let retargeted = false;
    for (let i = 0; i < this.impulseCount; i++) {
      const stamp = this.impulseTick[i];
      const tick = stamp === UNKNOWN_TICK || stamp > state.tick ? state.tick : stamp;
      const impulseAge = (state.tick - tick + alpha) * FIXED_DT;
      const at = clamp(dt - impulseAge, cursor, dt);
      if (!retargeted && retargetAt <= at) {
        this.advance(retargetAt - cursor);
        cursor = retargetAt;
        this.retarget(state);
        retargeted = true;
      }
      this.advance(at - cursor);
      cursor = at;
      this.applyImpulse(this.impulseKind[i], this.impulseAmount[i]);
    }
    this.impulseCount = 0;
    if (!retargeted) {
      this.advance(retargetAt - cursor);
      cursor = retargetAt;
      this.retarget(state);
    }
    this.advance(dt - cursor);
  }

  /** Reads from the simulation state what every smoothed layer should now be heading for. */
  private retarget(state: Readonly<PlayerState>): void {
    const mode = state.mode;
    this.trackVault(state, this.mode);
    this.mode = mode;
    this.modeTime = state.modeTime;

    const stance = this.stance;
    const stanceTarget = stanceTargetOf(state);
    if (stanceTarget !== stance.target) {
      stance.target = stanceTarget;
      stance.rate = stanceTarget < stance.value ? this.dropRate(state, stanceTarget) : EYE_RISE_RATE;
    }

    // Stride bob: grows with speed on the feet, smaller crouched or along a wall, none elsewhere.
    const speed = state.speed;
    const strideGain =
      speed <= TUNING.RUN_SPEED
        ? (BOB_RUN_SHARE * speed) / TUNING.RUN_SPEED
        : lerp(BOB_RUN_SHARE, 1, unlerp(TUNING.RUN_SPEED, TUNING.SPRINT_SPEED, speed));
    if (mode === 'ground') this.bobGainTarget = strideGain;
    else if (mode === 'crouch') this.bobGainTarget = strideGain * BOB_CROUCH_SHARE;
    else if (mode === 'wallrun') this.bobGainTarget = strideGain * BOB_WALL_SHARE;
    else this.bobGainTarget = 0;

    // Field of view: speed, plus a little for a fast fall. A vault carries the player's momentum
    // over the obstacle while its arc makes the horizontal speed dip, so the view keeps the
    // widening it came in with until the vault is done.
    if (mode !== 'vault') {
      const fallSpeed = mode === 'air' ? -state.vel.y : 0;
      this.fovBoostTarget =
        FOV_SPEED_GAIN * smoothstep(TUNING.RUN_SPEED, FOV_FULL_SPEED, speed) +
        FOV_FALL_GAIN * smoothstep(FOV_FALL_START_SPEED, FOV_FALL_FULL_SPEED, fallSpeed);
    }

    // Strafe lean: into the sideways part of the motion as the view sees it. The moves that have
    // a lean of their own (slide, wall run, vault, mantle) do without it.
    const rightX = yawRightX(state.yaw);
    const rightZ = yawRightZ(state.yaw);
    if (mode === 'ground' || mode === 'air' || mode === 'crouch') {
      const sideSpeed = state.vel.x * rightX + state.vel.z * rightZ;
      this.strafeRollTarget = -STRAFE_ROLL * clamp(sideSpeed / STRAFE_FULL_SPEED, -1, 1);
    } else {
      this.strafeRollTarget = 0;
    }

    // Wall run: lean the view toward the wall, as the brief asks, and move the eye a little off it.
    // The tilt follows where the wall is for the VIEW, so it eases off when the player looks away
    // from the line of the run and swaps side when they look back along it. Positive roll tips the
    // top of the view left, so a wall on the right takes a negative roll.
    const onWall = state.wallSide !== 0;
    if (onWall) {
      // +1 with the wall squarely on the right of the view, -1 with it on the left.
      const besideView = -(rightX * state.wallNormalX + rightZ * state.wallNormalZ);
      this.wallTilt.target = -WALL_TILT * clamp(besideView / WALL_TILT_FULL_SIDE, -1, 1);
      this.wallShiftX.target = state.wallNormalX * WALL_EYE_SHIFT;
      this.wallShiftZ.target = state.wallNormalZ * WALL_EYE_SHIFT;
    } else {
      this.wallTilt.target = 0;
      this.wallShiftX.target = 0;
      this.wallShiftZ.target = 0;
    }
    const wallRate = onWall ? WALL_TILT_IN_RATE : WALL_TILT_OUT_RATE;
    this.wallTilt.rate = wallRate;
    this.wallShiftX.rate = wallRate;
    this.wallShiftZ.rate = wallRate;

    const sliding = mode === 'slide';
    this.slideLean.target = sliding ? 1 : 0;
    this.slideLean.rate = sliding ? SLIDE_LEAN_IN_RATE : SLIDE_LEAN_OUT_RATE;
  }

  /**
   * Keeps what the tuck of a vault is measured from and, once the vault is over, hands whatever
   * tuck its end point leaves to the spring that lets it go.
   */
  private trackVault(state: Readonly<PlayerState>, previousMode: MoveMode): void {
    const tuck = this.tuck;
    if (state.mode === 'vault') {
      if (!this.vaultBaseKnown) {
        // The camera met this vault part-way, without its start event: measure from here.
        this.vaultBaseY = state.prevPos.y;
        this.vaultBaseKnown = true;
      }
      this.vaultClimb = state.moveHeight + TUNING.VAULT_CLEARANCE;
      return;
    }
    if (previousMode === 'vault') {
      // The vault ended on the tick this mode began, at the height the feet had then.
      this.vaultBaseKnown = false;
      this.vaultEndTick = state.tick - Math.round(state.modeTime / FIXED_DT);
      const endY = state.pos.y - state.vel.y * state.modeTime;
      tuck.reset(this.vaultTuck(endY - this.vaultBaseY));
    }
    // The tick that ended the vault still draws the last stretch of its path (see tuckAt); the
    // spring holds its share until that is over.
    if (state.tick !== this.vaultEndTick) tuck.target = 0;
  }

  /**
   * Rate at which the eye comes down to the low stance `target`: the usual one, or a faster one
   * when the hull is about to pass under something that the eye would still be sticking up into.
   * The drop is then timed to have the eye just low enough as the hull gets there.
   */
  private dropRate(state: Readonly<PlayerState>, target: number): number {
    const world = this.obstacles;
    if (!world) return EYE_DROP_RATE;
    const reach = TUNING.HULL_HALF_WIDTH - FOOTPRINT_INSET;
    const clearance = this.headClearance();
    const pos = state.pos;
    const vel = state.vel;
    const eye = this.stance.value;
    const hullTopY = pos.y + state.hullHeight;
    const topY = pos.y + eye + clearance;
    // Everything the hull's footprint passes under during a drop of the usual length.
    const aheadX = pos.x + vel.x * EYE_DROP_TIME;
    const aheadZ = pos.z + vel.z * EYE_DROP_TIME;
    const minX = Math.min(pos.x, aheadX) - reach;
    const maxX = Math.max(pos.x, aheadX) + reach;
    const minZ = Math.min(pos.z, aheadZ) - reach;
    const maxZ = Math.max(pos.z, aheadZ) + reach;
    if (world.isBoundsFree(minX, hullTopY, minZ, maxX, topY, maxZ)) return EYE_DROP_RATE;
    let rate = EYE_DROP_RATE;
    const solids = world.solids;
    for (let i = 0; i < solids.length; i++) {
      const solid = solids[i];
      if (!isOverhead(solid, minX, minZ, maxX, maxZ, hullTopY, topY)) continue;
      const wait = timeUntilUnder(solid, pos.x, pos.z, vel.x, vel.z, reach);
      if (wait >= EYE_DROP_TIME) continue;
      // The share of the drop that has to be behind the eye when the hull gets under this solid.
      const room = Math.max(state.hullHeight - HEAD_CLEARANCE, solid.minY - clearance - pos.y) - DUCK_MARGIN;
      const share = (eye - room) / (eye - target);
      // The drop began with the mode, and the hull on screen is up to a tick behind this state.
      const time = state.modeTime + wait + FIXED_DT;
      rate = Math.max(rate, settleSpan(share) / time);
    }
    return rate;
  }

  /** Moves every smoothed layer `dt` seconds toward its target. Exact for any `dt`, including 0. */
  private advance(dt: number): void {
    if (dt <= 0) return;
    this.stance.step(dt);
    this.bobGain = damp(
      this.bobGain,
      this.bobGainTarget,
      this.bobGainTarget > this.bobGain ? BOB_FADE_IN_RATE : BOB_FADE_OUT_RATE,
      dt,
    );
    this.fovBoost = damp(
      this.fovBoost,
      this.fovBoostTarget,
      this.fovBoostTarget > this.fovBoost ? FOV_WIDEN_RATE : FOV_NARROW_RATE,
      dt,
    );
    this.strafeRoll = damp(this.strafeRoll, this.strafeRollTarget, STRAFE_ROLL_RATE, dt);
    this.wallTilt.step(dt);
    this.wallShiftX.step(dt);
    this.wallShiftZ.step(dt);
    this.slideLean.step(dt);
    this.landing.step(dt);
    this.lift.step(dt);
    this.recoil.step(dt);
    this.fovKick.step(dt);
    this.tuck.step(dt);
  }

  /**
   * Starts the response to something the simulation announced. A kick sets a velocity, it never
   * adds to one, so repeated events cannot stack up into a bigger motion than a single one.
   */
  private applyImpulse(kind: number, amount: number): void {
    switch (kind) {
      case IMPULSE_LAND: {
        // A dip still in progress leaves less room for the next one.
        const depth = Math.min(amount, Math.max(0, LAND_DIP_LIMIT + this.landing.value));
        const weight = saturate(depth / LAND_DIP_HEAVY);
        const rate = LAND_RATE_SECONDS / lerp(LAND_RECOVERY_LIGHT, LAND_RECOVERY_HEAVY, weight);
        this.landing.rate = rate;
        this.landing.velocity = Math.min(this.landing.velocity, -depth * rate * LAND_KICK_PER_DEPTH);
        break;
      }
      case IMPULSE_JUMP:
        this.lift.velocity = Math.max(this.lift.velocity, kickForPeak(JUMP_LIFT, LIFT_RATE));
        break;
      case IMPULSE_WALL_JUMP:
        this.lift.velocity = Math.max(this.lift.velocity, kickForPeak(WALL_JUMP_LIFT, LIFT_RATE));
        // The push off the wall: the lean and the shift away from it swell for an instant, then
        // let go. Both are sized by what is still held, so a late jump made after the wall has
        // ended gets only what is left of them.
        this.wallTilt.velocity = this.wallTilt.value * WALL_JUMP_KICK;
        this.wallShiftX.velocity = this.wallShiftX.value * WALL_JUMP_KICK;
        this.wallShiftZ.velocity = this.wallShiftZ.value * WALL_JUMP_KICK;
        break;
      case IMPULSE_SLIDE:
        this.fovKick.velocity = Math.max(this.fovKick.velocity, kickForPeak(FOV_SLIDE_KICK, FOV_KICK_RATE));
        break;
      case IMPULSE_BONK:
        this.recoil.velocity = Math.max(this.recoil.velocity, kickForPeak(amount, RECOIL_RATE));
        break;
    }
  }

  // ------------------------------------------------------------------ posing

  /** Notes how fast the stride phase runs per tick, so the bob can be drawn between ticks. */
  private trackStride(state: Readonly<PlayerState>, ticks: number): void {
    if (ticks === 0) return;
    let covered = state.stridePhase - this.stridePhase;
    if (covered < 0) covered += 1; // the phase wrapped
    this.stridePerTick = covered / ticks;
    this.stridePhase = state.stridePhase;
  }

  /**
   * `state.stepOffset` as it should be drawn `alpha` of the way through the newest tick.
   *
   * The simulation moves the hull up a step in one tick and puts the same height into
   * `stepOffset` with the opposite sign, so their sum stays smooth from tick to tick. The feet
   * are drawn part-way between two ticks, though, while the state carries only the newest
   * offset: adding it as it is would drop the eye by a part of every step for one frame. So the
   * offset of the previous tick is worked back from this one (undoing one tick of its decay and
   * the instant part of the hull's vertical move), and the two are blended like the position.
   */
  private stepOffsetAt(state: Readonly<PlayerState>, alpha: number): number {
    const offset = state.stepOffset;
    if (alpha >= 1) return offset;
    const hullRise = state.pos.y - state.prevPos.y;
    let instantRise = 0;
    if (this.airStepTick === state.tick) {
      // Popped onto an edge in mid-air: the rest of the move was ordinary flight.
      instantRise = hullRise - state.vel.y * FIXED_DT;
    } else if (state.grounded && this.landTick !== state.tick) {
      // The feet stayed on the ground through the tick: any change of height was a step.
      instantRise = hullRise;
    }
    const previousOffset = (offset + instantRise) * STEP_OFFSET_UNDECAY;
    return lerp(previousOffset, offset, alpha);
  }

  /** How far the feet are folded up under the eye in the frame being drawn, in metres. */
  private tuckAt(state: Readonly<PlayerState>, feetY: number): number {
    const released = this.tuck.value;
    if (state.mode === 'vault') return Math.min(this.vaultTuck(feetY - this.vaultBaseY) + released, VAULT_TUCK_MAX);
    // The tick that ended a vault still draws the last stretch of its path.
    if (state.tick === this.vaultEndTick) return this.vaultTuck(feetY - this.vaultBaseY);
    return released;
  }

  /**
   * The tuck of a vault once the feet have climbed `rise` above where they set off.
   *
   * The hull shoots up to the top of the obstacle and drops back behind it. The body folds up
   * under the head to make room for that, so the eye takes almost none of it: it rises by a lift
   * on a curve that leaves and arrives level, which makes one smooth arc up and over and never a
   * dip. The lift is what the legs cannot fold away (obstacles taller than the tuck) or, if that
   * is more, a share of the climb that tells the player they went over something. Only what the
   * share adds is camera motion, so only that is scaled by the motion setting.
   */
  private vaultTuck(rise: number): number {
    const climb = this.vaultClimb;
    if (climb <= 0) return 0;
    const climbed = clamp(rise, 0, climb);
    const needed = Math.max(0, climb - VAULT_TUCK_MAX);
    const chosen = Math.max(0, VAULT_EYE_LIFT_SHARE * climb - needed) * this.settings.motionScale;
    return climbed - (needed + chosen) * smoothstep(0, climb, climbed);
  }

  /**
   * Room the view needs under anything overhead: at least the head clearance, and the distance
   * from the eye to a corner of the near plane, so that the view stays out of a ceiling whichever
   * way it is turned.
   */
  private headClearance(): number {
    const camera = this.camera;
    const halfHeight = Math.tan(camera.fov * 0.5 * DEG2RAD);
    const cornerReach = camera.near * Math.sqrt(1 + halfHeight * halfHeight * (1 + camera.aspect * camera.aspect));
    return Math.max(HEAD_CLEARANCE, cornerReach);
  }

  /**
   * The height nearest below `eyeY` (world space) that keeps the view clear of everything hanging
   * over the hull whose top is at `hullTopY`.
   */
  private clearOfOverhead(world: CollisionWorld, x: number, hullTopY: number, z: number, eyeY: number): number {
    const clearance = this.headClearance();
    const reach = TUNING.HULL_HALF_WIDTH - FOOTPRINT_INSET;
    const topY = eyeY + clearance;
    if (world.isBoundsFree(x - reach, hullTopY, z - reach, x + reach, topY, z + reach)) return eyeY;
    let clearY = eyeY;
    const solids = world.solids;
    for (let i = 0; i < solids.length; i++) {
      const solid = solids[i];
      if (isOverhead(solid, x - reach, z - reach, x + reach, z + reach, hullTopY, topY)) clearY = Math.min(clearY, solid.minY - clearance);
    }
    return clearY;
  }

  /** Stacks the layers on the interpolated hull and writes the camera transform and field of view. */
  private pose(state: Readonly<PlayerState>, alpha: number): void {
    const camera = this.camera;
    const scale = this.settings.motionScale;
    const rightX = yawRightX(state.yaw);
    const rightZ = yawRightZ(state.yaw);

    // --- stride: the eye sinks onto each footfall and sways toward the planted foot
    const phase = state.stridePhase - (1 - alpha) * this.stridePerTick;
    const overFoot = Math.cos(TAU * (phase - BOB_SWAY_LAG)); // +1 over the right foot, -1 over the left
    let rise = -BOB_DIP * this.bobGain * (0.5 + 0.5 * Math.cos(2 * TAU * (phase - BOB_DIP_LAG)));
    let side = BOB_SWAY * this.bobGain * overFoot;
    let roll = -BOB_ROLL * this.bobGain * overFoot;
    let pitch = 0;

    // --- scripted moves: pure functions of their progress, back at zero when the move ends
    if ((state.mode === 'vault' || state.mode === 'mantle') && state.moveDuration > 0) {
      const progress = saturate(state.moveProgress - ((1 - alpha) * FIXED_DT) / state.moveDuration);
      if (state.mode === 'vault') {
        const amount =
          saturate(state.moveHeight / VAULT_FULL_HEIGHT) * saturate(state.moveDuration / VAULT_FULL_TIME);
        pitch -= VAULT_PITCH_DIP * amount * bump(progress, 2, 4);
        roll += VAULT_ROLL * amount * bump(progress, 2, 3);
      } else {
        const amount = saturate(state.moveHeight / MANTLE_FULL_HEIGHT);
        const sway = (Math.sin(TAU * progress) * Math.sin(Math.PI * progress)) / MANTLE_SWAY_PEAK;
        pitch -= MANTLE_PITCH_DIP * amount * bump(progress, 2, 6);
        side += MANTLE_SWAY * amount * sway;
        roll -= MANTLE_ROLL * amount * sway;
      }
    }

    // --- smoothed layers
    rise += this.landing.value + this.lift.value;
    pitch += this.landing.value * LAND_NOD_PER_METRE + this.recoil.value;
    roll += this.strafeRoll + this.wallTilt.value + SLIDE_ROLL * this.slideLean.value;

    // --- where the hull is drawn
    const feetX = lerp(state.prevPos.x, state.pos.x, alpha);
    const feetY = lerp(state.prevPos.y, state.pos.y, alpha);
    const feetZ = lerp(state.prevPos.z, state.pos.z, alpha);
    const stepOffset = this.stepOffsetAt(state, alpha);

    // --- eye height: the stance, less the tuck of a vault, plus the effects as far as the hull
    // has room for them. The ceiling follows the eased stance rather than the hull's instant
    // change of height, so it never cuts into a motion; it equals the hull limit whenever the
    // stance has settled.
    const stanceHeight = this.stance.value;
    const upright = unlerp(TUNING.EYE_HEIGHT_LOW, TUNING.EYE_HEIGHT, stanceHeight);
    const ceiling = lerp(TUNING.HULL_HEIGHT_LOW, TUNING.HULL_HEIGHT, upright) - HEAD_CLEARANCE;
    const tucked = stanceHeight - this.tuckAt(state, feetY) * upright;
    let eye = clamp(tucked + rise * scale, MIN_EYE_HEIGHT, Math.max(ceiling, MIN_EYE_HEIGHT));
    // Above a hull that has gone low under it, the eye is only as free as the world says.
    const hullLimit = state.hullHeight - HEAD_CLEARANCE;
    const world = this.obstacles;
    if (world && eye > hullLimit) {
      const drawnFeetY = feetY + stepOffset;
      const clearY = this.clearOfOverhead(world, feetX, feetY + state.hullHeight, feetZ, drawnFeetY + eye);
      eye = Math.max(hullLimit, clearY - drawnFeetY);
    }

    // --- sideways: view-space sway plus the world-space shift off the wall, kept inside the hull
    let offsetX = (rightX * side + this.wallShiftX.value) * scale;
    let offsetZ = (rightZ * side + this.wallShiftZ.value) * scale;
    const sideways = Math.sqrt(offsetX * offsetX + offsetZ * offsetZ);
    if (sideways > MAX_SIDE_OFFSET) {
      offsetX *= MAX_SIDE_OFFSET / sideways;
      offsetZ *= MAX_SIDE_OFFSET / sideways;
    }

    camera.position.set(feetX + offsetX, feetY + eye + stepOffset, feetZ + offsetZ);
    const totalPitch = clamp(state.pitch + pitch * scale, -MAX_TOTAL_PITCH, MAX_TOTAL_PITCH);
    camera.rotation.set(totalPitch, state.yaw, roll * scale);
    this.posedEyeHeight = eye + stepOffset;
    this.posedPitchOffset = totalPitch - state.pitch;

    // --- field of view: only touch the projection when the value really changes
    const base = this.settings.value.fieldOfView;
    const widening = Math.round(((this.fovBoost + this.fovKick.value) * scale) / FOV_STEP) * FOV_STEP;
    const fieldOfView = Math.min(base + widening, Math.max(base, MAX_FIELD_OF_VIEW));
    if (fieldOfView !== camera.fov) {
      camera.fov = fieldOfView;
      camera.updateProjectionMatrix();
    }
  }
}
