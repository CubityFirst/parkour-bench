/**
 * First-person camera: turns the simulated player state into a comfortable, expressive view
 * (interpolated position, head bob, speed FOV, strafe roll, wall-run tilt, landing dip,
 * slide lean, vault / mantle motion).
 *
 * Mouse look is applied 1:1 - only the cosmetic offsets layered on top of it are animated,
 * and every one of them is a closed-form spring or an exponential filter, so the camera
 * behaves identically at 30, 60 or 240 frames per second.
 */
import { MathUtils, PerspectiveCamera } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import { PLAYER } from './PlayerConfig';
import type { PlayerEvent, PlayerState } from './PlayerTypes';

const DEG = MathUtils.DEG2RAD;

// --- lens ---
const BASE_FOV = 74; // vertical, degrees
const NEAR_PLANE = 0.08;
const FAR_PLANE = 2600;
const SPEED_FOV = 11; // extra degrees at FULL_EFFECT_SPEED
const FULL_EFFECT_SPEED = 10.5; // m/s at which the speed effects are fully engaged
const SPEED_RESPONSE = 6.5; // spring frequency of the speed factor (settles in roughly 0.7 s)
const REDUCED_FOV_SCALE = 0.25;
const SLIDE_FOV_KICK = 3.2; // degrees, peak of the short burst when a slide starts
const WALL_RUN_FOV_KICK = 2.6;
const FOV_KICK_RESPONSE = 10; // peaks after 0.1 s, gone after about 0.6 s
const FOV_EPSILON = 0.01; // projection matrices are only rebuilt for changes larger than this

// --- head height ---
// The simulation lowers and raises the eye with a first-order filter, which sets off at its
// full speed (a third of the way into a slide within one frame), and moves it in whole steps
// on stairs. The view follows the same path through a spring instead, so it eases in.
const HEAD_EASE_RESPONSE = 40; // critically damped: adds about 0.07 s to a slide's descent
const HEAD_EASE_LOOK_AHEAD = 0.25; // seconds of travel searched for something overhead
const HEAD_EASE_MIN_LAG = 0.002; // metres: below this the view is where the simulation put it
const FALL_TOLERANCE = 1e-4; // metres per frame: feet sinking faster than this are falling
/** Free space the simulation keeps above its own eye (PlayerController's eye margin). */
const SIMULATED_EYE_CLEARANCE = 0.1;
// The near plane's corners stay inside this box around the eye at any aspect ratio, field
// of view, pitch and roll the game can produce.
const LENS_RADIUS = 0.22;
const LENS_HEIGHT = 0.12;
const AXIS_REST_SPEED = 1e-3; // m/s: slower than this along an axis counts as not moving along it

// --- head bob (locked to the stride phase, so it lands with the footstep sounds) ---
const BOB_SPRINT_HEIGHT = 0.025; // metres of vertical travel either side of rest at sprint speed
const BOB_MAX_SCALE = 1.15; // flow speed may exceed sprint speed slightly
const BOB_SWAY_RATIO = 0.4; // lateral sway relative to the vertical amplitude
const BOB_PHASE_LAG = 0.3; // the head bottoms out just after the foot strikes, not on it
const BOB_FADE_IN = 9; // exponential rates (1/s)
const BOB_FADE_OUT = 24; // leaves quickly in the air, in a slide and on a wall

// --- roll ---
const STRAFE_ROLL = 1.6 * DEG;
const STRAFE_ROLL_RESPONSE = 11;
const WALL_TILT = 9 * DEG;
const WALL_TILT_IN_RESPONSE = 32; // critically damped: 95 % there after about 0.15 s
const WALL_TILT_OUT_RESPONSE = 19; // ... and back out after about 0.25 s

// --- slide ---
const SLIDE_LEAN_BACK = 2 * DEG;
const SLIDE_ROLL = 1.2 * DEG;
const SLIDE_LEAN_RESPONSE = 14;

// --- jump and landing ---
const TAKEOFF_DIP = 0.035; // metres the view lags behind the body as the jump starts
const TAKEOFF_RESPONSE = 15;
const TAKEOFF_DAMPING = 0.42; // under-damped on purpose: the dip is followed by a small rise
const WALL_JUMP_SCALE = 0.6;
const LANDING_MAX_DIP = 0.16; // metres
const LANDING_MAX_PITCH = 2.5 * DEG;
const LANDING_RESPONSE = 18; // critically damped: bottoms out after 0.06 s, settled by 0.35 s
const LANDING_MIN_IMPACT = 3; // m/s: gentler touchdowns are not felt at all
const LANDING_FULL_IMPACT = 16;
const LANDING_CURVE = 1.4; // keeps ordinary jump landings light and drops heavy

// --- vault and mantle ---
const VAULT_PITCH_DIP = 4.5 * DEG;
const VAULT_ROLL = 2.2 * DEG;
const MANTLE_PITCH_DIP = 7 * DEG;
const MANTLE_PEAK_SKEW = 0.55; // below 1: the view drops to the ledge early, then levels out
const ACTION_RESPONSE = 28; // exponential rate that rounds off the start and end of an action

// --- bump ---
const BUMP_ROLL = 0.5 * DEG;
const BUMP_SIDE_SHIFT = 0.012; // metres
const BUMP_RESPONSE = 38;
const BUMP_DAMPING = 0.3; // a couple of quick, fading wobbles
const BUMP_FULL_SPEED_LOSS = 6; // m/s lost that produces the full shake
const BUMP_MIN_STRENGTH = 0.3;

const PITCH_LIMIT = Math.PI / 2 - 0.01; // offsets must never push the view past vertical

/** The simulation takes no strides below this speed (PlayerController's stride threshold). */
const STRIDE_MIN_SPEED = 0.8;

/**
 * Damped spring advanced with its exact closed-form solution rather than by numeric
 * integration: the result does not depend on the frame rate and it cannot blow up on a
 * long frame. Shared with the first-person body so arms and camera ease the same way.
 */
export class DampedSpring {
  value = 0;
  private velocity = 0;
  /** Impulse waiting for the next step, and how long before the end of that step it strikes (see `kick`). */
  private pendingImpulse = 0;
  private pendingLead = 0;
  /** Velocity impulse that makes a resting spring peak at exactly 1. */
  private readonly impulsePerUnitPeak: number;

  /**
   * @param frequency natural frequency in rad/s: higher is snappier
   * @param damping   1 = critically damped (fastest approach without overshoot); below 1 it rings
   */
  constructor(
    private readonly frequency: number,
    private readonly damping = 1,
  ) {
    if (damping >= 1) {
      // x(t) = v0 * t * exp(-w t) peaks at t = 1 / w with the value v0 / (e * w).
      this.impulsePerUnitPeak = Math.E * frequency;
    } else {
      // x(t) = (v0 / wd) * exp(-a t) * sin(wd t) first peaks at t = atan2(wd, a) / wd.
      const decayRate = damping * frequency;
      const ringFrequency = frequency * Math.sqrt(1 - damping * damping);
      const peakTime = Math.atan2(ringFrequency, decayRate) / ringFrequency;
      this.impulsePerUnitPeak =
        ringFrequency / (Math.exp(-decayRate * peakTime) * Math.sin(ringFrequency * peakTime));
    }
  }

  /** Advances by `dt` toward `target`. `frequency` may be overridden for asymmetric in / out timing. */
  step(dt: number, target = 0, frequency = this.frequency): number {
    if (this.pendingImpulse === 0) {
      this.advance(dt, target, frequency);
    } else {
      const lead = Math.min(this.pendingLead, dt);
      this.advance(dt - lead, target, frequency);
      this.velocity += this.pendingImpulse;
      this.pendingImpulse = 0;
      this.pendingLead = 0;
      this.advance(lead, target, frequency);
    }
    return this.value;
  }

  private advance(dt: number, target: number, frequency: number): void {
    const offset = this.value - target;
    if (this.damping >= 1) {
      const decay = Math.exp(-frequency * dt);
      const drift = this.velocity + frequency * offset;
      this.value = target + (offset + drift * dt) * decay;
      this.velocity = (this.velocity - drift * frequency * dt) * decay;
    } else {
      const decayRate = this.damping * frequency;
      const ringFrequency = frequency * Math.sqrt(1 - this.damping * this.damping);
      const decay = Math.exp(-decayRate * dt);
      const cos = Math.cos(ringFrequency * dt);
      const sin = Math.sin(ringFrequency * dt);
      const swing = (this.velocity + decayRate * offset) / ringFrequency;
      this.value = target + decay * (offset * cos + swing * sin);
      this.velocity = decay * (this.velocity * cos - (decayRate * swing + offset * ringFrequency) * sin);
    }
  }

  /**
   * Knocks the spring so that, starting from rest, it swings out to `peak` and comes back.
   * The knock strikes inside the next step, `lead` seconds before that step ends: 0 puts it
   * at the very end, so the step that follows is the first to show any of it.
   */
  kick(peak: number, lead = 0): void {
    this.pendingImpulse += peak * this.impulsePerUnitPeak;
    this.pendingLead = Math.max(this.pendingLead, lead);
  }

  /** Moves the spring by `offset` and leaves its velocity alone: what was moving keeps moving. */
  shift(offset: number): void {
    this.value += offset;
  }

  /**
   * Puts the spring at `value` because something else decided where it had to be. It goes
   * on from there at `velocity` if that is faster than it was moving on its own.
   */
  overrule(value: number, velocity: number): void {
    this.value = value;
    if (Math.abs(velocity) > Math.abs(this.velocity)) this.velocity = velocity;
  }

  reset(): void {
    this.value = 0;
    this.velocity = 0;
    this.pendingImpulse = 0;
    this.pendingLead = 0;
  }
}

/** A knock for one of the view's springs, raised by a tick the picture has not shown yet. */
interface QueuedKick {
  spring: DampedSpring;
  peak: number;
  /** Whole ticks simulated after the one that raised it. */
  ticksSince: number;
  /** How far through its own tick (0..1) the picture has to be for the knock to land. */
  strikesAt: number;
  /** Landings only: the speed in m/s the fall ended at, from which `strikesAt` is worked out. */
  fallSpeed: number;
}

// Where in its tick the picture shows what a knock answers to.
const TICK_START = 0; // a jump or a slide: the whole tick already moves the new way
const TICK_END = 1; // hitting a wall: the picture gets there as the tick ends

/**
 * How far through its last tick (0..1) a fall that ended at `fallSpeed` m/s reached the
 * ground. `state` must still hold that tick.
 */
function touchdownShare(state: PlayerState, fallSpeed: number): number {
  const fallen = state.prevPosition.y - state.position.y;
  return MathUtils.clamp(fallen / (fallSpeed * PLAYER.fixedDt), TICK_START, TICK_END);
}

/** A landing dip sets in at the moment of the touchdown, not at either end of its tick. */
function timeLanding(kick: QueuedKick, state: PlayerState): void {
  if (kick.fallSpeed > 0) kick.strikesAt = touchdownShare(state, kick.fallSpeed);
}

/**
 * The stride phase at the moment a frame shows. The simulation advances `stridePhase` once
 * per tick; read as it is, everything that follows the stride (head bob, arm pump, legs)
 * stands still for a frame whenever a frame holds no tick, which is every sixth frame at
 * 144 Hz. This steps back along the stride by the part of the latest tick that is not on
 * screen yet, exactly as the position is interpolated.
 */
export function renderedStridePhase(state: PlayerState, alpha: number): number {
  const striding =
    ((state.mode === 'ground' && state.grounded) || state.mode === 'wallrun') && state.speed >= STRIDE_MIN_SPEED;
  if (!striding) return state.stridePhase;
  const strideLength = PLAYER.strideBase + PLAYER.stridePerSpeed * state.speed;
  const advancePerTick = (Math.PI * state.speed * PLAYER.fixedDt) / strideLength;
  return state.stridePhase - (1 - alpha) * advancePerTick;
}

/**
 * Seconds until the span `min`..`max`, moving at `velocity`, starts to overlap `from`..`to`:
 * negative when it already has. Run backwards (velocity reversed, result negated) it gives
 * the moment the overlap ends.
 */
function overlapStart(min: number, max: number, velocity: number, from: number, to: number): number {
  if (velocity > AXIS_REST_SPEED) return (from - max) / velocity;
  if (velocity < -AXIS_REST_SPEED) return (to - min) / velocity;
  // Not moving along this axis: the spans overlap for good or never will.
  return max > from && min < to ? -Infinity : Infinity;
}

/**
 * Which side of the VIEW the wall being run on is, from -1 (left) to +1 (right).
 *
 * `state.wallSide` is relative to the direction of travel, but the player is free to look
 * around during a wall run, so view effects measure the wall normal against the camera's
 * right axis instead. The result matches `wallSide` when looking along the wall, fades to
 * zero when the wall is straight ahead or behind (a sideways lean would be meaningless
 * there) and flips correctly when the player looks back over their shoulder.
 */
export function wallSideInView(state: PlayerState, yaw: number): number {
  const normal = state.wallNormal;
  const length = Math.hypot(normal.x, normal.z);
  if (length < 1e-4) return state.wallSide;
  // The normal points from the wall toward the player, so the wall lies on the opposite
  // side: project it on the camera's right axis (cos yaw, 0, -sin yaw) and negate.
  return -(normal.x * Math.cos(yaw) - normal.z * Math.sin(yaw)) / length;
}

export class FirstPersonCamera {
  readonly camera: PerspectiveCamera;

  private reduceMotion = false;

  private readonly speedSpring = new DampedSpring(SPEED_RESPONSE);
  private readonly fovKick = new DampedSpring(FOV_KICK_RESPONSE);
  private readonly strafeRoll = new DampedSpring(STRAFE_ROLL_RESPONSE);
  private readonly wallTilt = new DampedSpring(WALL_TILT_IN_RESPONSE);
  private readonly slideLean = new DampedSpring(SLIDE_LEAN_RESPONSE);
  private readonly takeoff = new DampedSpring(TAKEOFF_RESPONSE, TAKEOFF_DAMPING);
  private readonly landing = new DampedSpring(LANDING_RESPONSE);
  private readonly bump = new DampedSpring(BUMP_RESPONSE, BUMP_DAMPING);
  /** How far the view currently sits above (+) or below (-) the simulated eye; eases to zero. */
  private readonly headLag = new DampedSpring(HEAD_EASE_RESPONSE);

  private bobAmplitude = 0;
  private actionPitch = 0;
  private actionRoll = 0;
  /** Alternates so consecutive bumps do not always shove the view the same way. */
  private bumpDirection = 1;

  // The previous frame as the head ease saw it. Not valid until the first frame after a reset.
  private headTracked = false;
  private lastFeetY = 0;
  private lastEyeHeight = 0;
  private wasGrounded = false;
  private wasVaulting = false;
  /** Scratch list for the colliders the head ease finds overhead. */
  private readonly overhead: Collider[] = [];
  /** Knocks from ticks that are not on screen yet (see `beginTick`). */
  private readonly queuedKicks: QueuedKick[] = [];
  /** Speed in m/s at which a fall ended in the latest tick; 0 when none did (see `touchdownOffset`). */
  private touchdownSpeed = 0;

  /**
   * @param world the level's collision world: lets the view take its time over a change
   *              of height in the open and hurry only where a ceiling is in the way
   */
  constructor(
    aspect: number,
    private readonly world: CollisionWorld,
  ) {
    this.camera = new PerspectiveCamera(BASE_FOV, aspect, NEAR_PLANE, FAR_PLANE);
    // Yaw, then pitch, then roll: roll always happens around the line of sight.
    this.camera.rotation.order = 'YXZ';
  }

  /** When true, bob / roll / tilt / shakes / impulses are removed and FOV changes strongly reduced. */
  setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Call before every simulation tick, with the state as the previous tick left it.
   *
   * A jump or a landing is reported the moment its tick is simulated, but the picture is
   * interpolated and only arrives at the end of that tick once the next one exists. Counting
   * the ticks that follow an event tells `update` when the picture really gets there: a
   * landing dip that started with the event would begin while the feet are still seen
   * falling, and one that waited for the next frame would let the view stand still first.
   */
  beginTick(state: PlayerState): void {
    const queued = this.queuedKicks;
    for (let i = 0; i < queued.length; i++) {
      const kick = queued[i];
      // The last moment `state` still holds the tick that raised it.
      if (kick.ticksSince === 0) timeLanding(kick, state);
      kick.ticksSince++;
    }
    this.touchdownSpeed = 0;
  }

  /** Feeds jump / land / slide / wall-run / bump events into the camera springs. */
  handlePlayerEvent(event: PlayerEvent): void {
    if (event.type === 'land') this.touchdownSpeed = event.impact;
    if (this.reduceMotion) return;
    switch (event.type) {
      case 'jump':
        this.queueKick(this.takeoff, -TAKEOFF_DIP * (event.kind === 'wall' ? WALL_JUMP_SCALE : 1), TICK_START);
        break;
      case 'land': {
        const range = LANDING_FULL_IMPACT - LANDING_MIN_IMPACT;
        const strength = MathUtils.clamp((event.impact - LANDING_MIN_IMPACT) / range, 0, 1) ** LANDING_CURVE;
        if (strength > 0) this.queueKick(this.landing, -LANDING_MAX_DIP * strength, TICK_END, event.impact);
        break;
      }
      case 'slideStart':
        this.queueKick(this.fovKick, SLIDE_FOV_KICK, TICK_START);
        break;
      case 'wallRunStart':
        this.queueKick(this.fovKick, WALL_RUN_FOV_KICK, TICK_START);
        break;
      case 'bump': {
        const strength = MathUtils.clamp(event.speedLost / BUMP_FULL_SPEED_LOSS, BUMP_MIN_STRENGTH, 1);
        this.queueKick(this.bump, strength * this.bumpDirection, TICK_END);
        this.bumpDirection = -this.bumpDirection;
        break;
      }
      default:
        break;
    }
  }

  private queueKick(spring: DampedSpring, peak: number, strikesAt: number, fallSpeed = 0): void {
    this.queuedKicks.push({ spring, peak, ticksSince: 0, strikesAt, fallSpeed });
  }

  /** Hands every knock the picture has now reached to its spring, timed to the moment it got there. */
  private releaseKicks(state: PlayerState, alpha: number): void {
    const queued = this.queuedKicks;
    let kept = 0;
    for (let i = 0; i < queued.length; i++) {
      const kick = queued[i];
      if (kick.ticksSince === 0) timeLanding(kick, state);
      // The picture sits `alpha` of the way from the previous tick to the latest one.
      const shownFor = (kick.ticksSince - kick.strikesAt + alpha) * PLAYER.fixedDt;
      if (shownFor >= 0) kick.spring.kick(kick.peak, shownFor);
      else queued[kept++] = kick;
    }
    queued.length = kept;
  }

  /**
   * Called once per rendered frame.
   * @param dt     real frame time in seconds
   * @param alpha  0..1 interpolation between the previous and the current fixed tick
   */
  update(dt: number, state: PlayerState, yaw: number, pitch: number, alpha: number): void {
    const { mode } = state;
    // Camera-space right axis in the world (see the yaw convention in PlayerTypes).
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    this.releaseKicks(state, alpha);

    // --- speed: 0 at run speed and below, 1 with every speed effect fully engaged ---
    const speedTarget = MathUtils.clamp(
      (state.speed - PLAYER.runSpeed) / (FULL_EFFECT_SPEED - PLAYER.runSpeed),
      0,
      1,
    );
    const speedFactor = MathUtils.clamp(this.speedSpring.step(dt, speedTarget), 0, 1);
    this.fovKick.step(dt);

    // --- head bob ---
    const striding = mode === 'ground' && state.grounded;
    const bobTarget = striding
      ? BOB_SPRINT_HEIGHT * Math.min(state.speed / PLAYER.sprintSpeed, BOB_MAX_SCALE)
      : 0;
    this.bobAmplitude = MathUtils.damp(
      this.bobAmplitude,
      bobTarget,
      bobTarget > this.bobAmplitude ? BOB_FADE_IN : BOB_FADE_OUT,
      dt,
    );
    // The stride phase advances by PI per footstep: the head drops once per step (2x phase)
    // and sways toward the supporting foot once per two steps (1x phase).
    const bobPhase = renderedStridePhase(state, alpha) - BOB_PHASE_LAG;
    const bobHeight = -Math.cos(2 * bobPhase) * this.bobAmplitude;
    const bobSway = Math.sin(bobPhase) * this.bobAmplitude * BOB_SWAY_RATIO;

    // --- roll ---
    // Positive roll (rotation.z) turns the camera counter-clockwise as seen from behind it:
    // the runner's head leans LEFT, so on screen the horizon rises on the left and sinks on
    // the right. Negative roll is the mirror image: the head leans right, the horizon rises
    // on the right.
    const lateralSpeed = state.velocity.x * rightX + state.velocity.z * rightZ;
    const strafing = mode === 'ground' || mode === 'air';
    // Lean INTO the strafe: moving right needs negative roll.
    const strafeTarget = strafing
      ? -MathUtils.clamp(lateralSpeed / PLAYER.runSpeed, -1, 1) * STRAFE_ROLL
      : 0;
    this.strafeRoll.step(dt, strafeTarget);

    // The view leans TOWARD the wall. With the wall on the right (wallSide = +1) the roll is
    // negative: the head tips right into the wall, the horizon climbs on the wall side and
    // drops away on the open side, and the wall itself appears to lean in over the runner.
    const wallSide = mode === 'wallrun' ? wallSideInView(state, yaw) : 0;
    this.wallTilt.step(
      dt,
      -wallSide * WALL_TILT,
      mode === 'wallrun' ? WALL_TILT_IN_RESPONSE : WALL_TILT_OUT_RESPONSE,
    );

    // --- slide: lean back and roll slightly onto one hip ---
    this.slideLean.step(dt, mode === 'slide' ? 1 : 0);

    // --- vault / mantle: procedural motion keyed to the action progress ---
    let actionPitchTarget = 0;
    let actionRollTarget = 0;
    if (mode === 'vault') {
      // Dip toward the obstacle and lean onto the supporting arm, level again on the far side.
      const arc = Math.sin(Math.PI * MathUtils.clamp(state.actionProgress, 0, 1));
      actionPitchTarget = -VAULT_PITCH_DIP * arc;
      actionRollTarget = VAULT_ROLL * arc;
    } else if (mode === 'mantle') {
      // Look down at the ledge while pulling up, then level out as the feet arrive.
      const progress = MathUtils.clamp(state.actionProgress, 0, 1);
      actionPitchTarget = -MANTLE_PITCH_DIP * Math.sin(Math.PI * progress ** MANTLE_PEAK_SKEW);
    }
    this.actionPitch = MathUtils.damp(this.actionPitch, actionPitchTarget, ACTION_RESPONSE, dt);
    this.actionRoll = MathUtils.damp(this.actionRoll, actionRollTarget, ACTION_RESPONSE, dt);

    // --- impulses ---
    this.takeoff.step(dt);
    // Two landings in quick succession must not stack beyond the hardest single landing.
    const landingDip = Math.max(this.landing.step(dt), -LANDING_MAX_DIP);
    const shake = this.bump.step(dt);

    // --- where the simulation has the feet and the eye at the moment this frame shows ---
    const from = state.prevPosition;
    const to = state.position;
    const feetX = from.x + (to.x - from.x) * alpha;
    const feetY = from.y + (to.y - from.y) * alpha + this.touchdownOffset(state, alpha);
    const feetZ = from.z + (to.z - from.z) * alpha;
    const eyeHeight = state.prevEyeHeight + (state.eyeHeight - state.prevEyeHeight) * alpha;
    const headLag = this.easeHead(dt, state, feetX, feetY, feetZ, eyeHeight);

    // --- compose ---
    // Reduce-motion keeps only what carries gameplay information: where the player is and
    // how tall they are. The head ease stays: it removes motion, it does not add any.
    const motion = this.reduceMotion ? 0 : 1;
    const heightOffset = headLag + motion * (bobHeight + this.takeoff.value + landingDip);
    const sideOffset = motion * (bobSway + shake * BUMP_SIDE_SHIFT);
    const pitchOffset =
      motion *
      ((landingDip / LANDING_MAX_DIP) * LANDING_MAX_PITCH +
        this.slideLean.value * SLIDE_LEAN_BACK +
        this.actionPitch);
    const roll =
      motion *
      (this.strafeRoll.value +
        this.wallTilt.value +
        this.slideLean.value * SLIDE_ROLL +
        this.actionRoll +
        shake * BUMP_ROLL);

    this.camera.position.set(
      feetX + rightX * sideOffset,
      feetY + eyeHeight + heightOffset,
      feetZ + rightZ * sideOffset,
    );
    this.camera.rotation.set(
      MathUtils.clamp(pitch + pitchOffset, -PITCH_LIMIT, PITCH_LIMIT),
      yaw,
      roll,
    );

    const fov =
      BASE_FOV +
      SPEED_FOV * speedFactor * (this.reduceMotion ? REDUCED_FOV_SCALE : 1) +
      motion * this.fovKick.value;
    this.applyFov(fov);
  }

  /** Clears every spring and offset (respawn, restart). */
  reset(): void {
    this.speedSpring.reset();
    this.fovKick.reset();
    this.strafeRoll.reset();
    this.wallTilt.reset();
    this.slideLean.reset();
    this.takeoff.reset();
    this.landing.reset();
    this.bump.reset();
    this.headLag.reset();
    this.queuedKicks.length = 0;
    this.touchdownSpeed = 0;
    this.headTracked = false;
    this.bobAmplitude = 0;
    this.actionPitch = 0;
    this.actionRoll = 0;
    this.bumpDirection = 1;
    this.camera.rotation.z = 0;
    this.applyFov(BASE_FOV);
  }

  /**
   * What to add to the interpolated feet height in the tick a fall ends in.
   *
   * The fall reaches the ground part of the way through that tick, but interpolation spreads
   * its short last stretch evenly over the whole tick: the feet would be seen slowing down
   * before they arrive, and the landing would start with a soft crawl. This puts them back
   * on their real path: at full speed down to the ground, then at rest.
   */
  private touchdownOffset(state: PlayerState, alpha: number): number {
    if (this.touchdownSpeed <= 0) return 0;
    const fallen = state.prevPosition.y - state.position.y;
    if (fallen <= 0) return 0;
    const share = touchdownShare(state, this.touchdownSpeed);
    return alpha < share ? -alpha * fallen * (1 / share - 1) : -(1 - alpha) * fallen;
  }

  /**
   * Advances the head ease and returns how far the view sits from the simulated eye height.
   *
   * Changes of head height the simulation makes are taken up by a spring and released with
   * a soft start, so the view sets off gently into a slide, out of one and up a flight of
   * stairs instead of at full speed. While that leaves the view higher than the simulated
   * eye, it is in space the simulation has not vouched for: the level is asked what is there.
   */
  private easeHead(dt: number, state: PlayerState, x: number, feetY: number, z: number, eyeHeight: number): number {
    const lag = this.headLag;
    const vaulting = state.mode === 'vault';
    if (this.headTracked && !vaulting && !this.wasVaulting) {
      // On the ground a change of head height is the eye at work: a step up moves feet and
      // eye in opposite directions, so only their sum means anything. In the air the feet
      // move for real and the eye alone is eased. A vault scripts feet and eye as one path,
      // and feet that come down are the end of a fall (the last tick of one is still being
      // interpolated after the touchdown): those reach the view as they are.
      if (!state.grounded) lag.shift(this.lastEyeHeight - eyeHeight);
      else if (this.wasGrounded && feetY > this.lastFeetY - FALL_TOLERANCE) {
        lag.shift(this.lastFeetY + this.lastEyeHeight - feetY - eyeHeight);
      }
    }
    this.headTracked = true;
    this.lastFeetY = feetY;
    this.lastEyeHeight = eyeHeight;
    this.wasGrounded = state.grounded;
    this.wasVaulting = vaulting;

    // Where the view was a frame ago, measured from where the simulated eye is now.
    const before = lag.value;
    lag.step(dt);
    if (before > HEAD_EASE_MIN_LAG) {
      const eyeY = feetY + eyeHeight;
      const velocityX = state.velocity.x;
      const velocityZ = state.velocity.z;
      const reachX = velocityX * HEAD_EASE_LOOK_AHEAD;
      const reachZ = velocityZ * HEAD_EASE_LOOK_AHEAD;
      const minX = x - LENS_RADIUS;
      const maxX = x + LENS_RADIUS;
      const minZ = z - LENS_RADIUS;
      const maxZ = z + LENS_RADIUS;
      // Everything the lens could meet on the way, between the space the simulation keeps
      // free above its own eye and the top of the lens where the view is now.
      const overhead = this.overhead;
      const count = this.world.collect(
        minX + Math.min(reachX, 0),
        eyeY + SIMULATED_EYE_CLEARANCE,
        minZ + Math.min(reachZ, 0),
        maxX + Math.max(reachX, 0),
        eyeY + before + LENS_HEIGHT,
        maxZ + Math.max(reachZ, 0),
        overhead,
      );
      let limit = Infinity;
      let descent = 0;
      for (let i = 0; i < count; i++) {
        const ceiling = overhead[i];
        // How far above the simulated eye the view fits under this one. Negative while
        // the simulated eye is itself still on its way down to it.
        const room = ceiling.minY - LENS_HEIGHT - eyeY;
        const arrival = Math.max(
          overlapStart(minX, maxX, velocityX, ceiling.minX, ceiling.maxX),
          overlapStart(minZ, maxZ, velocityZ, ceiling.minZ, ceiling.maxZ),
        );
        const departure = Math.min(
          -overlapStart(minX, maxX, -velocityX, ceiling.minX, ceiling.maxX),
          -overlapStart(minZ, maxZ, -velocityZ, ceiling.minZ, ceiling.maxZ),
        );
        if (arrival >= departure || departure <= 0) continue;
        // The gentlest way down that still fits on arrival is a straight line from where
        // the view was to where it has to be; this frame may not be above that line.
        // Already under the thing (a slide begun below a duct), it fits at once or the
        // frame shows the inside of the duct.
        const remaining = Math.max(arrival, 0);
        const rate = remaining > 0 ? (room - before) / (remaining + dt) : 0;
        const allowed = Math.max(remaining > 0 ? before + rate * dt : room, 0);
        if (allowed < limit) {
          limit = allowed;
          descent = rate;
        }
      }
      if (lag.value > limit) lag.overrule(limit, descent);
    }
    return lag.value;
  }

  private applyFov(fov: number): void {
    if (Math.abs(fov - this.camera.fov) <= FOV_EPSILON) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }
}
