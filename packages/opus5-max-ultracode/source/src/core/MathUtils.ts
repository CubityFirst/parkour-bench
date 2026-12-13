/**
 * ROOFTOP FLOW - deterministic scalar maths helpers.
 *
 * Three-free and DOM-free by contract (SPEC 0.6): this module is imported by the
 * physics modules, which run headlessly under Node's type-stripping, so it stays
 * plain TypeScript with no runtime imports. `Math.random()` is banned in the
 * simulation; `makeRng()` is the only sanctioned source of randomness.
 */

/** One full turn, cached for the angle wrap. */
const TAU = Math.PI * 2;

/** Clamp `v` into [lo, hi]. */
export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Linear interpolation. `t` is deliberately not clamped, so this extrapolates too. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Frame-rate independent exponential smoothing: moves `a` towards `b`.
 *
 * The naive `a += (b - a) * k` depends on the step size. Integrating
 * `da/dt = rate * (b - a)` over `dt` instead gives
 *
 *     a' = b + (a - b) * e^(-rate * dt)
 *
 * so two 1/120 s steps land exactly where one 1/60 s step does. `rate` is the
 * reciprocal of the time constant: the remaining gap shrinks by 1/e every
 * `1 / rate` seconds.
 */
export function damp(a: number, b: number, rate: number, dt: number): number {
  if (rate <= 0 || dt <= 0) return a;
  return b + (a - b) * Math.exp(-rate * dt);
}

/**
 * Hermite ease between two edges, clamped to [0, 1]. A reversed pair
 * (`edge1 < edge0`) yields a falling ramp, and a degenerate pair yields a step.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (span === 0) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / span, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Shortest signed angular difference b-a, wrapped to [-PI, PI]. */
export function angleDelta(a: number, b: number): number {
  // `%` keeps the sign of the dividend, so the remainder starts in (-TAU, TAU)
  // and a single correction is enough to land in [-PI, PI].
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return d;
}

/** Horizontal length. */
export function len2(x: number, z: number): number {
  return Math.sqrt(x * x + z * z);
}

/**
 * Deterministic PRNG (mulberry32): 32 bits of state, a ~2^32 period and output
 * uniform in [0, 1). Every "random" decision in the game (city layout, footstep
 * pitch jitter, cloud placement) draws from one of these, so a given seed always
 * replays identically - screenshots and the headless route test stay stable.
 *
 * Usage: `const rng = makeRng(1337); const v = rng();`
 */
export function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return function rng(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
