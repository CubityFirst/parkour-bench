/**
 * Parameter automation helpers. Everything here schedules on the audio clock, so levels and
 * filters move smoothly between rendered frames and keep moving if a frame is late.
 *
 * Envelopes and faders chain only `setValueAtTime` and the two "ramp to" events, whose
 * combination the Web Audio specification defines exactly. `setTargetAtTime` is kept for
 * followers, on parameters that never receive a ramp, because a ramp after it is not well defined.
 */

/** Present in Chromium and WebKit, missing in Gecko. */
type HoldableParam = AudioParam & { cancelAndHoldAtTime?: (cancelTime: number) => AudioParam };

/** -60 dB: where an exponential decay hands over to a short linear fade to exact silence. */
const DECAY_FLOOR = 0.001;
/** Length of that final fade. It is why no one-shot ends on a click. */
const RELEASE_TAIL = 0.004;
/** Time constant with which the audio thread eases a followed parameter from one frame's value to the next. */
const FRAME_EASING = 0.03;

/**
 * A struck or swelling envelope on a gain that is otherwise silent: a linear rise to `peak` over
 * `attack` seconds, then an exponential fall that reaches -60 dB after `decay` seconds and exact
 * zero just after. Returns the time of that zero.
 */
export function shapeEnvelope(param: AudioParam, time: number, peak: number, attack: number, decay: number): number {
  const top = time + attack;
  const floor = top + decay;
  const end = floor + RELEASE_TAIL;
  param.setValueAtTime(0, time);
  // An exponential ramp cannot start from or arrive at zero, so a silent part stays a flat line.
  if (peak <= 0) return end;
  param.linearRampToValueAtTime(peak, top);
  param.exponentialRampToValueAtTime(peak * DECAY_FLOOR, floor);
  param.linearRampToValueAtTime(0, end);
  return end;
}

/** Slides a frequency from one value to another along a musical (exponential) curve. */
export function glide(param: AudioParam, time: number, from: number, to: number, seconds: number): void {
  param.setValueAtTime(from, time);
  param.exponentialRampToValueAtTime(to, time + seconds);
}

/**
 * A gain that is faded between values with linear ramps and can change its mind halfway.
 * It keeps its own record of the ramp in progress, so re-anchoring a reversed fade does not
 * depend on reading the parameter back from the audio thread.
 */
export class Fader {
  private fromValue: number;
  private toValue: number;
  private fromTime = 0;
  private toTime = 0;

  constructor(private readonly param: AudioParam, initial: number) {
    this.fromValue = initial;
    this.toValue = initial;
    param.value = initial;
  }

  /** Fades to `value` over `seconds`, starting at `time`. Does nothing if already heading there. */
  fadeTo(value: number, time: number, seconds: number): void {
    if (value === this.toValue) return;
    const current = this.valueAt(time);
    const param: HoldableParam = this.param;
    // A fade may still be under way, and `time` may lie a few milliseconds ahead. The old fade has
    // to carry on up to that moment: where the browser can cut a ramp short in one step it does,
    // and elsewhere the ramp is dropped and laid again as far as `time`, which is the same line.
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(time);
    else param.cancelScheduledValues(time);
    param.linearRampToValueAtTime(current, time);
    param.linearRampToValueAtTime(value, time + seconds);
    this.fromValue = current;
    this.toValue = value;
    this.fromTime = time;
    this.toTime = time + seconds;
  }

  private valueAt(time: number): number {
    if (time >= this.toTime) return this.toValue;
    if (time <= this.fromTime) return this.fromValue;
    const progress = (time - this.fromTime) / (this.toTime - this.fromTime);
    return this.fromValue + (this.toValue - this.fromValue) * progress;
  }
}

/**
 * Carries a control value that is recomputed every rendered frame to one or more audio parameters
 * that move together. The audio thread eases toward each new value, which removes the staircase
 * of frame-rate updates, and nothing is sent while the value stands still.
 */
export class ParamFollower {
  private sent: number;
  /** Time of the last snap. Nothing may be scheduled before it, or the snap would undo it. */
  private snappedAt = 0;

  /** @param tolerance changes smaller than this are not worth an automation event */
  constructor(
    private readonly params: readonly AudioParam[],
    initial: number,
    private readonly tolerance: number,
  ) {
    this.sent = initial;
    for (const param of params) param.value = initial;
  }

  follow(value: number, time: number): void {
    if (value === this.sent) return;
    // Zero is always passed on, so a level that has faded out comes to rest at true silence.
    if (value !== 0 && Math.abs(value - this.sent) < this.tolerance) return;
    this.sent = value;
    const start = time >= this.snappedAt ? time : this.snappedAt;
    // Called every frame: the loops here are indexed, so that no iterator is made.
    for (let i = 0; i < this.params.length; i++) this.params[i]!.setTargetAtTime(value, start, FRAME_EASING);
  }

  /** Jumps to `value` with no easing, for a layer that is silent at that moment. */
  snap(value: number, time: number): void {
    this.sent = value;
    this.snappedAt = time;
    for (let i = 0; i < this.params.length; i++) {
      const param = this.params[i]!;
      param.cancelScheduledValues(time);
      param.setValueAtTime(value, time);
    }
  }
}
