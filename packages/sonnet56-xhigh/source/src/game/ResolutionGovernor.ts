/**
 * Lowers render resolution when frames are slow, and puts it back if that did
 * not help: a capped frame rate (battery saver, remote desktop) is not a
 * reason to show a blurry picture.
 */
const SLOW = 1 / 45;
const FLOOR = 0.7;

export class ResolutionGovernor {
  ratio = 1;
  private average = 1 / 60;
  private slowFor = 0;
  private trial: { before: number; previous: number; age: number } | null = null;
  private givenUp = false;

  reset(): void {
    this.average = 1 / 60;
    this.slowFor = 0;
    this.trial = null;
    this.givenUp = false;
  }

  /** Feed one frame time; returns true when `ratio` should be applied. */
  sample(dt: number, current: number): boolean {
    // One-off stalls (tab switches, shader compiles) say nothing about speed.
    if (this.givenUp || dt >= 0.15) return false;
    this.average += (dt - this.average) * 0.05;

    if (this.trial) {
      this.trial.age += dt;
      if (this.trial.age < 2.5) return false;
      const { before, previous } = this.trial;
      this.trial = null;
      this.slowFor = 0;
      if (this.average < before * 0.88) return false;
      this.givenUp = true;
      this.ratio = previous;
      return true;
    }

    this.slowFor = this.average > SLOW ? this.slowFor + dt : 0;
    if (this.slowFor < 2.5 || current <= FLOOR) return false;
    this.trial = { before: this.average, previous: current, age: 0 };
    this.ratio = Math.max(FLOOR, current - 0.2);
    return true;
  }
}
