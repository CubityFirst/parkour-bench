const SCALES = [1, 0.85, 0.72, 0.6];
/** Frames slower than this count as struggling (about 48 fps). */
const SLOW_FRAME = 1 / 48;
const SLOW_SECONDS = 2;
const TRIAL_FRAMES = 60;
/** A lower resolution must make frames at least this much shorter to be kept. */
const WORTHWHILE = 0.9;

/**
 * Lowers the render resolution when frames keep arriving late. Each step is a
 * trial: if it does not help, the display or the browser is what limits the
 * frame rate, so the step is undone and no more are taken.
 */
export class AdaptiveResolution {
  private step = 0;
  private slowTime = 0;
  private average = 1 / 60;
  private before = 0;
  private trialFrames = 0;
  private settled = false;

  get scale(): number {
    return SCALES[this.step];
  }

  reset(): void {
    this.step = 0;
    this.slowTime = 0;
    this.average = 1 / 60;
    this.trialFrames = 0;
    this.settled = false;
  }

  /** Feed every frame time. Returns true when `scale` changed. */
  update(frameTime: number): boolean {
    if (this.settled) return false;
    // A single long hitch says nothing about the resolution.
    const dt = Math.min(frameTime, 0.1);
    this.average += (dt - this.average) * 0.05;

    if (this.trialFrames > 0) {
      if (--this.trialFrames > 0) return false;
      if (this.average < this.before * WORTHWHILE) return false;
      this.step--;
      this.settled = true;
      return true;
    }
    this.slowTime = Math.max(0, this.slowTime + (dt > SLOW_FRAME ? dt : -dt * 2));
    if (this.slowTime < SLOW_SECONDS || this.step === SCALES.length - 1) return false;
    this.slowTime = 0;
    this.before = this.average;
    this.trialFrames = TRIAL_FRAMES;
    this.step++;
    return true;
  }
}
