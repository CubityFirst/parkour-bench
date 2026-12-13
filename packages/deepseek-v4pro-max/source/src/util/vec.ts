/** Minimal 3D vector helpers. Plain data objects — no three.js dependency
 *  so the physics and collision code stays testable in Node. */

export interface V3 {
  x: number;
  y: number;
  z: number;
}

export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });

export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a: V3, s: number): V3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const copy = (a: V3): V3 => ({ x: a.x, y: a.y, z: a.z });
export const set = (out: V3, x: number, y: number, z: number): V3 => {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
};

export const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export const len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
/** Horizontal length (XZ plane). */
export const lenH = (a: V3): number => Math.hypot(a.x, a.z);

export const normalized = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? scale(a, 1 / l) : v3();
};

/** Normalize the horizontal (XZ) component only. */
export const normalizedH = (a: V3): V3 => {
  const l = Math.hypot(a.x, a.z);
  return l > 1e-9 ? { x: a.x / l, y: 0, z: a.z / l } : v3();
};

/** Exponential smoothing: returns new so it can be chained. */
export const damp = (current: V3, target: V3, lambda: number, dt: number): V3 => {
  const t = 1 - Math.exp(-lambda * dt);
  return {
    x: current.x + (target.x - current.x) * t,
    y: current.y + (target.y - current.y) * t,
    z: current.z + (target.z - current.z) * t,
  };
};

export interface AABB {
  min: V3;
  max: V3;
}
