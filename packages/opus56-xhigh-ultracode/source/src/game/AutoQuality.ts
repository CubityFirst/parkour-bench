import type { Quality } from '../render/Stage';

/** Frames that take longer than this on average (47 per second) are too slow. */
const TOO_SLOW = 1 / 47;
/** Seconds of slow frames before anything changes. */
const PATIENCE = 2.5;
/** Building new render targets takes a few long frames; they say nothing about the new quality. */
const SETTLE = 0.6;
const SMOOTHING = 0.35;
/** A longer pause between two frames is a hidden tab or a stalled system, not a slow GPU. */
const LONGEST_FRAME = 0.25;
/** Lower quality has to shorten the frames at least by this factor to be worth it. */
const WORTHWHILE = 0.88;
/** Seconds of fast frames that prove that lowering the quality was right. */
const PROOF = 2;

/**
 * Picks the quality in "auto" mode: starts high and steps down while the frames are too slow. If even
 * the lowest quality makes no difference, the picture is not what limits the frame rate (a battery
 * saver, a 30 Hz screen, a busy processor), and the player gets the good picture back for good. Once a
 * lower quality has run fast, it stays: a slow stretch later on comes from another part of the course.
 */
export class AutoQuality {
  private average = 1 / 60;
  private slowTime = 0;
  private settle = SETTLE;
  /** Average frame at the quality it started with. */
  private initial = 0;
  private settled = false;
  private fastTime = 0;
  private helped = false;

  reset(): void {
    this.average = 1 / 60;
    this.slowTime = 0;
    this.settle = SETTLE;
    this.initial = 0;
    this.settled = false;
    this.fastTime = 0;
    this.helped = false;
  }

  /** Call once per rendered frame. Returns the quality to switch to, or null to leave it. */
  update(frameTime: number, current: Quality): Quality | null {
    if (this.settled) return null;
    const dt = Math.min(frameTime, LONGEST_FRAME);
    if (this.settle > 0) {
      this.settle -= dt;
      return null;
    }
    this.average += (dt - this.average) * (1 - Math.exp(-dt / SMOOTHING));
    const slow = this.average > TOO_SLOW;
    this.slowTime = slow ? this.slowTime + dt : 0;
    this.fastTime = slow ? 0 : this.fastTime + dt;
    if (current !== 'high' && this.fastTime > PROOF) this.helped = true;
    if (this.slowTime < PATIENCE) return null;

    const measured = this.average;
    this.average = 1 / 60;
    this.slowTime = this.fastTime = 0;
    this.settle = SETTLE;
    if (current === 'high') {
      this.initial = measured;
      return 'medium';
    }
    if (current === 'medium') return 'low';
    this.settled = true;
    return !this.helped && measured > this.initial * WORTHWHILE ? 'high' : null;
  }
}
