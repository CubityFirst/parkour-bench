/** Small motion helpers that give the same result at any frame rate. */

/** Exponential approach towards a target. */
export function approach(from: number, to: number, rate: number, dt: number): number {
  return to + (from - to) * Math.exp(-rate * dt);
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

export function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Eased 0..1 ramp between two edges. */
export function smoothstep(low: number, high: number, value: number): number {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Damped spring advanced with its closed-form solution, so one long frame and
 * many short ones land on exactly the same curve and it can never blow up.
 */
export class Spring {
  velocity = 0;
  private readonly decay: number;
  private readonly wave: number;

  /**
   * @param frequency Undamped angular frequency, radians per second.
   * @param damping Fraction of critical damping, 0..1. At 1 it never overshoots.
   */
  constructor(public value: number, private readonly frequency: number, damping: number) {
    this.decay = frequency * damping;
    this.wave = frequency * Math.sqrt(Math.max(0, 1 - damping * damping));
  }

  reset(value: number): void {
    this.value = value;
    this.velocity = 0;
  }

  step(target: number, dt: number): void {
    const { decay, wave, frequency, velocity } = this;
    const offset = this.value - target;
    const fade = Math.exp(-decay * dt);
    const cos = Math.cos(wave * dt);
    // sin(wave * dt) / wave tends to dt as the spring becomes critically damped.
    const sin = wave > 1e-6 ? Math.sin(wave * dt) / wave : dt;
    this.value = target + fade * (offset * cos + (velocity + decay * offset) * sin);
    this.velocity = fade * (velocity * cos - (frequency * frequency * offset + decay * velocity) * sin);
  }
}
