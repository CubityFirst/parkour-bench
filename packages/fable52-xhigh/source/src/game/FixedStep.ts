/**
 * Fixed-timestep accumulator.
 *
 * Rendering runs at whatever rate the display gives us. Physics always
 * advances in equal steps, so jumps and landings behave the same at 30, 60
 * or 240 frames per second. `alpha` is how far the current frame sits
 * between the last two physics states, for interpolation.
 */
export class FixedStepper {
  alpha = 0;
  private accumulator = 0;

  constructor(
    readonly dt: number,
    /** Upper bound on steps per frame. Past this the game slows down instead of spiralling. */
    readonly maxSteps = 12,
  ) {}

  /** Adds a frame's worth of time and returns how many fixed steps to run. */
  advance(frameSeconds: number): number {
    this.accumulator += Math.max(0, Math.min(frameSeconds, 0.25));
    let steps = Math.floor(this.accumulator / this.dt + 1e-9);
    if (steps > this.maxSteps) {
      steps = this.maxSteps;
      this.accumulator = steps * this.dt;
    }
    this.accumulator -= steps * this.dt;
    if (this.accumulator < 0) this.accumulator = 0;
    this.alpha = this.accumulator / this.dt;
    return steps;
  }

  reset(): void {
    this.accumulator = 0;
    this.alpha = 0;
  }
}
