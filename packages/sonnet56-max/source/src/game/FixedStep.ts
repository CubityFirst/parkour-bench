import { FIXED_DT } from './config.ts';

/** Feeds variable render frame times to a fixed-rate simulation. */
export class FixedStep {
  private pending = 0;
  private readonly maxSteps: number;

  constructor(maxSteps = 12) {
    this.maxSteps = maxSteps;
  }

  /**
   * Run every whole step covered by this frame and return how far into the next
   * one we are (0..1), for render interpolation. A long stall is capped rather
   * than replayed, so a background tab cannot fling the player around.
   */
  advance(frameSeconds: number, step: () => void): number {
    this.pending += Math.min(Math.max(frameSeconds, 0), FIXED_DT * this.maxSteps);
    while (this.pending >= FIXED_DT) {
      step();
      this.pending -= FIXED_DT;
    }
    return this.pending / FIXED_DT;
  }

  reset(): void {
    this.pending = 0;
  }
}
