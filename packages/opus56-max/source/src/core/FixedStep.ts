/**
 * Cuts frames of any length into simulation ticks of one fixed length, so that
 * movement is the same at 30, 60 or 240 frames per second.
 */
export class FixedStep {
  private readonly length: number;
  private remainder = 0;

  constructor(length: number) {
    this.length = length;
  }

  /**
   * Runs `tick` as many times as fit into the time that has passed.
   * @returns how far the frame reaches into the next tick, 0..1
   */
  advance(elapsed: number, tick: () => void): number {
    this.remainder += elapsed;
    while (this.remainder >= this.length) {
      this.remainder -= this.length;
      tick();
    }
    return this.remainder / this.length;
  }

  /** Forgets time that has not been simulated yet. Safe to call from a tick. */
  reset(): void {
    this.remainder = 0;
  }
}
