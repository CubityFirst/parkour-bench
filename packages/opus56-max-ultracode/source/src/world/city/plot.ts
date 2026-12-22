/** A rectangle of ground in world metres. x grows to the east, z to the south. */
export interface Plot {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const plot = (x0: number, x1: number, z0: number, z1: number): Plot => ({ x0, x1, z0, z1 });

export const widthOf = ({ x0, x1 }: Plot): number => x1 - x0;
export const depthOf = ({ z0, z1 }: Plot): number => z1 - z0;
export const middleX = ({ x0, x1 }: Plot): number => (x0 + x1) / 2;
export const middleZ = ({ z0, z1 }: Plot): number => (z0 + z1) / 2;

/** Moves every edge inwards, or outwards when `by` is negative. */
export function inset(p: Plot, by: number, byZ = by): Plot {
  return { x0: p.x0 + by, x1: p.x1 - by, z0: p.z0 + byZ, z1: p.z1 - byZ };
}

/** A plot of the given size around a point. */
export function around(x: number, z: number, w: number, d: number): Plot {
  return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
}

/** Shortest distance between two plots on the ground, 0 if they touch or overlap. */
export function gapBetween(a: Plot, b: Plot): number {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1);
  const dz = Math.max(0, a.z0 - b.z1, b.z0 - a.z1);
  return Math.hypot(dx, dz);
}

export function overlaps(a: Plot, b: Plot, margin = 0): boolean {
  return a.x0 < b.x1 + margin && a.x1 > b.x0 - margin && a.z0 < b.z1 + margin && a.z1 > b.z0 - margin;
}
