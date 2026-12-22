/** Small numeric helpers shared by the sound recipes. */

/** Clamps to 0..1. Anything that is not a number counts as 0, so bad input can only mean "quieter". */
export function clamp01(value: number): number {
  return value > 0 ? Math.min(value, 1) : 0;
}

/** 0 below `edge0`, 1 above `edge1`, with an eased transition in between. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Random factor in [1 - amount, 1 + amount]: keeps repeated sounds from being identical. */
export function vary(amount: number): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}
