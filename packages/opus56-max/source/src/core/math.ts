/** Small numeric helpers shared by the simulation and the renderer. */

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (value: number, min: number, max: number): number =>
  value < min ? min : value > max ? max : value;

export const saturate = (value: number): number => clamp(value, 0, 1);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Where `value` sits between `a` and `b`, clamped to 0..1. */
export const inverseLerp = (a: number, b: number, value: number): number =>
  a === b ? 0 : saturate((value - a) / (b - a));

export const smoothstep = (a: number, b: number, value: number): number => {
  const t = inverseLerp(a, b, value);
  return t * t * (3 - 2 * t);
};

/** Moves `value` towards `target` by at most `maxDelta`. */
export const approach = (value: number, target: number, maxDelta: number): number =>
  value < target ? Math.min(value + maxDelta, target) : Math.max(value - maxDelta, target);

/** Frame-rate independent exponential smoothing. `rate` is roughly 1 / seconds. */
export const damp = (value: number, target: number, rate: number, dt: number): number =>
  target + (value - target) * Math.exp(-rate * dt);

/** Wraps an angle to the range -PI..PI. */
export const wrapAngle = (angle: number): number => {
  const wrapped = (angle + Math.PI) % TAU;
  return (wrapped < 0 ? wrapped + TAU : wrapped) - Math.PI;
};

export const easeOutSine = (t: number): number => Math.sin((t * Math.PI) / 2);
export const easeInSine = (t: number): number => 1 - Math.cos((t * Math.PI) / 2);
export const easeInOut = (t: number): number => t * t * (3 - 2 * t);

/** Deterministic random numbers, so the city is the same on every load. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A damped spring for camera reactions. Integrated in small fixed slices so it
 * stays stable and looks the same at any frame rate.
 */
export class Spring {
  value = 0;
  velocity = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  /** @param frequency oscillations per second @param ratio 1 = no overshoot */
  constructor(frequency: number, ratio: number) {
    const omega = frequency * TAU;
    this.stiffness = omega * omega;
    this.damping = 2 * ratio * omega;
  }

  update(target: number, dt: number): number {
    let remaining = Math.min(dt, 0.1);
    while (remaining > 0) {
      const slice = Math.min(remaining, 1 / 240);
      const acceleration = (target - this.value) * this.stiffness - this.velocity * this.damping;
      this.velocity += acceleration * slice;
      this.value += this.velocity * slice;
      remaining -= slice;
    }
    return this.value;
  }

  reset(value = 0): void {
    this.value = value;
    this.velocity = 0;
  }
}
