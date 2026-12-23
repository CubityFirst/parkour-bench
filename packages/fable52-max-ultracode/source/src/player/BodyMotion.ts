/**
 * What the body is doing, as numbers the arms and legs can blend with: one eased weight per
 * movement pose, the stride phase, and a spring for landings.
 *
 * Every weight chases a 0/1 target set by the movement mode, at its own rate. Poses are mixed by
 * these weights, so however quickly modes follow each other (slide, jump, wall run, wall jump,
 * land) a limb can only ever glide from where it is toward where it should be.
 */
import { TAU, damp, lerp, saturate, smoothstep, unlerp } from '../core/math';
import { DampedSpring } from './BodyMath';
import type { PlayerEvent, PlayerState } from './PlayerTypes';
import { TUNING } from './Tuning';

/** Ease rates in 1/s: how fast a pose comes in, and how fast it lets go. */
const RATE = {
  sprint: { rise: 9, fall: 9 },
  air: { rise: 13, fall: 16 },
  fall: { rise: 6, fall: 14 },
  descent: { rise: 9, fall: 10 },
  slide: { rise: 16, fall: 12 },
  crouch: { rise: 12, fall: 12 },
  wall: { rise: 18, fall: 12 },
  vault: { rise: 24, fall: 12 },
  mantle: { rise: 26, fall: 12 },
  gait: { rise: 10, fall: 10 },
} as const;

/** The arms start to pump above this speed and pump fully at the sprint speed. */
const PUMP_START_SPEED = TUNING.RUN_SPEED + 0.5;
/** Downward speeds between which a fall turns from a jump into a long drop. */
const LONG_FALL_START_SPEED = 6;
const LONG_FALL_FULL_SPEED = 14;
/** Downward speeds between which the legs come out of their tuck and reach for the ground. */
const DESCENT_START_SPEED = 1.5;
const DESCENT_FULL_SPEED = 8;
/** Once back on the ground the reach is let go at this rate (1/s), but only as the air pose fades. */
const DESCENT_RELEASE_RATE = 6;

/** How quickly the smoothed stride phase closes on the simulation's phase (1/s). */
const STRIDE_LOCK_RATE = 18;
/** Below this speed there is no meaningful direction of travel. */
const TRAVEL_MIN_SPEED = 0.5;

/** Landing spring: about half a second per swing, settling after a single overshoot. */
const LANDING_FREQUENCY = 13;
const LANDING_DAMPING = 0.55;
/** Spring kick per m/s of impact, and its limits, tuned to a dip of about 4 cm (soft) to 12 cm (hard). */
const LANDING_KICK_PER_SPEED = 0.11;
const LANDING_KICK_MIN = 0.6;
const LANDING_KICK_MAX = 3.2;
/** A landing rolled straight into a slide barely jolts the arms. */
const LANDING_SLIDE_FACTOR = 0.4;
/** Upward flick of the arms on take-off, as a spring kick. */
const JUMP_KICK = 0.45;
/**
 * The arms hold their flight pose while a landing has them pushed down by this much or more
 * (metres). The spring is read a moment ahead, so the hold is there from the instant of impact
 * and lets go just before the arms are back up.
 */
const BRACE_DIP = 0.015;
const BRACE_LOOK_AHEAD = 0.02;

function ease(current: number, target: number, rate: { rise: number; fall: number }, dt: number): number {
  return damp(current, target, target > current ? rate.rise : rate.fall, dt);
}

export class BodyMotion {
  /** Arm pump, growing from a run to a sprint. */
  sprint = 0;
  air = 0;
  /**
   * Flight pose of the arms. It comes in with `air`, but a landing holds it until the arms have
   * come back up from the impact, so the dip and the recovery are seen rather than lost in a blend.
   */
  armsAir = 0;
  /** Share of `air` that is a long fall rather than a jump. */
  fall = 0;
  /** Share of `air` spent coming down: the legs leave their tuck and reach for the ground. */
  descent = 0;
  slide = 0;
  crouch = 0;
  wallLeft = 0;
  wallRight = 0;
  vault = 0;
  mantle = 0;
  /** Stride size of the legs, 0 at rest to 1 at a sprint. */
  gait = 0;
  /** Stride phase 0..1 over two steps, advanced smoothly between simulation ticks. */
  stride = 0;
  /** Leg that leads while airborne: -1 left, +1 right. */
  airLead: -1 | 1 = 1;
  /** Unit direction of travel on the ground plane, kept while standing still. */
  travelX = 0;
  travelZ = -1;
  /** Speed the last time the player moved freely (outside a vault or mantle). */
  freeSpeed = 0;
  /** Displacement of the landing spring in metres: positive is a dip, negative a lift. */
  readonly landing = new DampedSpring(LANDING_FREQUENCY, LANDING_DAMPING);

  private wasAirborne = false;
  private snapPending = true;

  /** Forget everything; the next update starts from the pose of the state it is given. */
  reset(): void {
    this.landing.reset();
    // These two are only eased in some modes, so a snap would not reach them in the others.
    this.gait = 0;
    this.descent = 0;
    this.wasAirborne = false;
    this.snapPending = true;
  }

  onPlayerEvent(event: PlayerEvent): void {
    if (event.type === 'land') {
      const kick = Math.min(Math.max(event.impact * LANDING_KICK_PER_SPEED, LANDING_KICK_MIN), LANDING_KICK_MAX);
      this.landing.kick(event.intoSlide ? kick * LANDING_SLIDE_FACTOR : kick);
    } else if (event.type === 'jump' || event.type === 'wallJump') {
      this.landing.kick(-JUMP_KICK);
    }
  }

  update(state: Readonly<PlayerState>, dt: number): void {
    const mode = state.mode;
    const speed = state.speed;
    // After a reset the weights jump straight to their targets instead of easing from stale values.
    const step = this.snapPending ? Infinity : dt;

    const grounded = mode === 'ground';
    const airborne = mode === 'air';
    // First, so the frame of an impact already knows about it.
    this.landing.step(dt);
    const pump = grounded ? smoothstep(PUMP_START_SPEED, TUNING.SPRINT_SPEED, speed) : 0;
    const longFall = airborne ? smoothstep(LONG_FALL_START_SPEED, LONG_FALL_FULL_SPEED, -state.vel.y) : 0;

    this.sprint = ease(this.sprint, pump, RATE.sprint, step);
    this.air = ease(this.air, airborne ? 1 : 0, RATE.air, step);
    const braced = smoothstep(0, BRACE_DIP, this.landing.position + this.landing.velocity * BRACE_LOOK_AHEAD);
    this.armsAir = airborne
      ? ease(this.armsAir, 1, RATE.air, step)
      : damp(this.armsAir, 0, RATE.air.fall * (1 - braced), step);
    this.fall = ease(this.fall, longFall, RATE.fall, step);
    if (airborne) {
      const reach = smoothstep(DESCENT_START_SPEED, DESCENT_FULL_SPEED, -state.vel.y);
      this.descent = ease(this.descent, reach, RATE.descent, step);
    } else {
      // Held through the landing: letting go at once would pull the feet back up into the tuck
      // while the air pose is still fading out.
      this.descent = damp(this.descent, 0, DESCENT_RELEASE_RATE * (1 - this.air), step);
    }
    this.slide = ease(this.slide, mode === 'slide' ? 1 : 0, RATE.slide, step);
    this.crouch = ease(this.crouch, mode === 'crouch' ? 1 : 0, RATE.crouch, step);
    this.wallLeft = ease(this.wallLeft, mode === 'wallrun' && state.wallSide < 0 ? 1 : 0, RATE.wall, step);
    this.wallRight = ease(this.wallRight, mode === 'wallrun' && state.wallSide > 0 ? 1 : 0, RATE.wall, step);
    this.vault = ease(this.vault, mode === 'vault' ? 1 : 0, RATE.vault, step);
    this.mantle = ease(this.mantle, mode === 'mantle' ? 1 : 0, RATE.mantle, step);

    const striding = grounded || mode === 'crouch' || mode === 'wallrun';
    if (striding) this.gait = ease(this.gait, saturate(speed / TUNING.SPRINT_SPEED), RATE.gait, step);

    const scripted = mode === 'vault' || mode === 'mantle';
    if (!scripted) this.freeSpeed = speed;
    if (speed > TRAVEL_MIN_SPEED) {
      this.travelX = state.vel.x / speed;
      this.travelZ = state.vel.z / speed;
    }

    this.updateStride(state, striding, step);

    // The leg that was swinging forward at take-off stays in front for the whole flight.
    if (airborne && !this.wasAirborne) this.airLead = Math.cos(TAU * this.stride) >= 0 ? 1 : -1;
    this.wasAirborne = airborne;
    this.snapPending = false;
  }

  /**
   * The simulation advances the stride phase in fixed ticks, which do not line up with rendered
   * frames. Running a local phase at the same rate and steering it toward the simulation's phase
   * gives limbs that move evenly at any frame rate and can never drift out of step with the
   * footfalls.
   */
  private updateStride(state: Readonly<PlayerState>, striding: boolean, dt: number): void {
    if (dt === Infinity) {
      this.stride = state.stridePhase;
      return;
    }
    if (striding) {
      let length = lerp(
        TUNING.STRIDE_LENGTH_RUN,
        TUNING.STRIDE_LENGTH_SPRINT,
        unlerp(TUNING.RUN_SPEED, TUNING.SPRINT_SPEED, state.speed),
      );
      if (state.mode === 'crouch') length *= TUNING.STRIDE_CROUCH_FACTOR;
      this.stride += (state.speed / (2 * length)) * dt;
    }
    let error = state.stridePhase - this.stride;
    error -= Math.round(error); // shortest way round the cycle
    this.stride += error * (1 - Math.exp(-STRIDE_LOCK_RATE * dt));
    this.stride -= Math.floor(this.stride);
  }
}
