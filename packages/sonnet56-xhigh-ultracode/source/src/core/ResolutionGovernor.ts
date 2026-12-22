/**
 * Chooses how much of the display resolution to render, from measured frame times.
 *
 * Resolution is only given up when that actually buys frame rate. A display or a battery
 * saver capped at 30 Hz would otherwise drag the picture to its floor for nothing.
 */
const WINDOW_SECONDS = 2;
const STEP = 0.17;
/** Average frame times: above SLOW gives up resolution, below FAST takes it back. */
const SLOW = 1 / 50;
const FAST = 1 / 57;

export class ResolutionGovernor {
  /** Share of the display pixel ratio to render, between `floor` and 1. */
  quality = 1;
  floor = 0.5;

  private time = 0;
  private frames = 0;
  private fastWindows = 0;
  private fastNeeded = 4;
  private raised = false;
  /** A lowering that has not yet shown it helps. */
  private trial: { quality: number; average: number; steps: number } | null = null;
  /** Frame time that lowering the resolution did not improve; 0 when there is none. */
  private stuckAt = 0;

  /** Feed one frame time in seconds. True when `quality` changed. */
  sample(seconds: number): boolean {
    this.time += seconds;
    this.frames++;
    if (this.time < WINDOW_SECONDS) return false;
    // An average, because vsync makes a slow machine alternate between fast and slow frames.
    const average = this.time / this.frames;
    this.time = this.frames = 0;

    const before = this.quality;
    this.decide(average);
    return this.quality !== before;
  }

  private decide(average: number): void {
    const justRaised = this.raised;
    this.raised = false;
    if (average < FAST) this.stuckAt = 0;

    const trial = this.trial;
    if (trial) {
      if (average <= SLOW || average < trial.average * 0.9) {
        this.trial = null;
      } else if (trial.steps < 2 && this.quality > this.floor) {
        // One step can vanish into vsync rounding, so try one more before giving up.
        trial.steps++;
        this.lower();
      } else {
        this.quality = trial.quality;
        this.stuckAt = trial.average;
        this.trial = null;
      }
      return;
    }

    this.fastWindows = average < FAST ? this.fastWindows + 1 : 0;
    if (average > SLOW) {
      if (this.quality <= this.floor || (this.stuckAt && average < this.stuckAt * 1.15)) return;
      // Raising did not work out: wait longer before the next try.
      if (justRaised) this.fastNeeded = Math.min(64, this.fastNeeded * 2);
      this.trial = { quality: this.quality, average, steps: 1 };
      this.lower();
    } else if (this.fastWindows >= this.fastNeeded && this.quality < 1) {
      this.quality = Math.min(1, this.quality + STEP);
      this.fastWindows = 0;
      this.raised = true;
    }
  }

  private lower(): void {
    this.quality = Math.max(this.floor, this.quality - STEP);
  }
}
