/** Small numeric helpers shared by the whole game. */

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Inverse lerp, clamped to 0..1. */
export const unlerp = (a: number, b: number, v: number): number => (a === b ? 0 : clamp01((v - a) / (b - a)));

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = unlerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
};

/**
 * Frame-rate independent exponential smoothing: moves `current` toward `target`
 * with the given `lambda` (higher = snappier; 10 ~ 0.1 s time constant).
 */
export const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** Move `value` toward `target` by at most `maxDelta`. */
export const approach = (value: number, target: number, maxDelta: number): number => {
  if (value < target) return Math.min(value + maxDelta, target);
  return Math.max(value - maxDelta, target);
};

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
export const easeInOutCubic = (t: number): number => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

/** Wrap an angle to (-PI, PI]. */
export const wrapAngle = (a: number): number => {
  const twoPi = Math.PI * 2;
  let r = (a + Math.PI) % twoPi;
  if (r < 0) r += twoPi;
  return r - Math.PI;
};

/** Shortest signed angular difference b - a. */
export const angleDelta = (a: number, b: number): number => wrapAngle(b - a);

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

/** Deterministic PRNG (mulberry32) so the generated city is identical every run. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Format seconds as M:SS.mmm (e.g. 1:23.456). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '-:--.---';
  const totalMs = Math.round(seconds * 1000);
  const m = Math.floor(totalMs / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}
