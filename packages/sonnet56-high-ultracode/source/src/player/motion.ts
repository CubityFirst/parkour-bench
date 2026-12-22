/** Small frame-rate independent animation primitives shared by the camera and the body. */

/** Exponential approach: the same result for one step of `dt` as for many smaller ones. */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

export function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

export function smoothstep(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Critically damped spring resting at zero, integrated exactly so any `dt` is stable. */
export class Spring {
  value = 0;
  private velocity = 0;

  constructor(private readonly omega: number) {}

  /** Gives an impulse that, from rest, swings out to `peak` and settles back. */
  kick(peak: number): void {
    this.velocity += peak * this.omega * Math.E;
  }

  step(dt: number): void {
    const decay = Math.exp(-this.omega * dt);
    const drive = this.velocity + this.omega * this.value;
    this.value = (this.value + drive * dt) * decay;
    this.velocity = (this.velocity - drive * this.omega * dt) * decay;
  }

  reset(): void {
    this.value = 0;
    this.velocity = 0;
  }
}

/**
 * Distance-based gait clock: `phase` counts footfalls, so a whole number is a foot strike.
 * Stride lengths match the footstep events of the controller, which keep it in step with audio.
 */
export class StrideClock {
  phase = 0;
  private correction = 0;

  advance(speed: number, dt: number): void {
    const stride = speed > 8 ? 2.5 : 2.0;
    const fix = this.correction * (1 - Math.exp(-8 * dt));
    this.correction -= fix;
    // Modulo two keeps the left/right alternation while the number stays small.
    this.phase = (this.phase + (speed * dt) / stride + fix + 2) % 2;
  }

  /** Call on a footstep event. */
  footfall(): void {
    this.correction = Math.round(this.phase) - this.phase;
  }

  reset(): void {
    this.phase = 0;
    this.correction = 0;
  }
}
