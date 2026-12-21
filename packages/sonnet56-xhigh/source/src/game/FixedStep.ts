import { FIXED_DT, MAX_STEPS_PER_FRAME } from '../config.ts';

/** Turns variable frame times into a whole number of identical physics steps. */
export class FixedStep {
  private accumulator = 0;

  /** How far rendering sits between the previous and current physics state. */
  get alpha(): number {
    return Math.min(1, this.accumulator / FIXED_DT);
  }

  advance(frameSeconds: number, step: (dt: number) => void): number {
    this.accumulator += Math.max(0, frameSeconds);
    let steps = 0;
    while (this.accumulator >= FIXED_DT - 1e-9 && steps < MAX_STEPS_PER_FRAME) {
      step(FIXED_DT);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    // A long stall (tab switch, debugger) is dropped, never replayed in a burst.
    if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0;
    return steps;
  }

  reset(): void {
    this.accumulator = 0;
  }
}
