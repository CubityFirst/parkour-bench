import { STEP } from '../player/PlayerPhysics'

export class FixedClock {
  private remainder = 0

  reset() { this.remainder = 0 }

  advance(seconds: number, step: (dt: number) => void) {
    // Avoid a backlog of simulation steps when a tab is suspended.
    this.remainder += Math.min(Math.max(0, seconds), 0.25)
    while (this.remainder + 1e-10 >= STEP) {
      this.remainder -= STEP
      step(STEP)
    }
    return Math.max(0, this.remainder / STEP)
  }
}
