/**
 * Small dependency-free math helpers shared by the simulation (which must run without a DOM or
 * Three.js, so it can be stepped headlessly) and by the presentation layer.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Axis-aligned box given by its min and max corners (metres, world space). */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export const TAU = Math.PI * 2;
export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function copyVec3(out: Vec3, v: Vec3): Vec3 {
  out.x = v.x;
  out.y = v.y;
  out.z = v.z;
  return out;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function saturate(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Inverse lerp, clamped to 0..1. */
export function unlerp(a: number, b: number, v: number): number {
  return a === b ? 0 : saturate((v - a) / (b - a));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = unlerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

/** Move `current` toward `target` by at most `maxDelta` (never overshoots). */
export function approach(current: number, target: number, maxDelta: number): number {
  const d = target - current;
  if (Math.abs(d) <= maxDelta) return target;
  return current + Math.sign(d) * maxDelta;
}

/**
 * Frame-rate independent exponential smoothing. `lambda` is the decay rate in 1/s:
 * after 1/lambda seconds about 63% of the distance to the target has been covered.
 */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a: number): number {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

/** Shortest signed angular difference `to - from`, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  return wrapAngle(to - from);
}

export function easeOutCubic(t: number): number {
  const u = 1 - saturate(t);
  return 1 - u * u * u;
}

export function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * saturate(t));
}

export function easeOutQuad(t: number): number {
  const u = 1 - saturate(t);
  return 1 - u * u;
}

export function aabb(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB {
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

/** Strict overlap test: boxes that merely touch do not overlap. */
export function aabbOverlap(a: AABB, b: AABB): boolean {
  return (
    a.minX < b.maxX && a.maxX > b.minX &&
    a.minY < b.maxY && a.maxY > b.minY &&
    a.minZ < b.maxZ && a.maxZ > b.minZ
  );
}

export function aabbContainsPoint(b: AABB, x: number, y: number, z: number): boolean {
  return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY && z >= b.minZ && z <= b.maxZ;
}

/**
 * Horizontal forward unit vector for a yaw angle. Yaw 0 looks toward -Z (north) and positive yaw
 * turns left (counter-clockwise seen from above), matching a Three.js camera rotated about +Y.
 */
export function yawForwardX(yaw: number): number {
  return -Math.sin(yaw);
}
export function yawForwardZ(yaw: number): number {
  return -Math.cos(yaw);
}
/** Horizontal right unit vector for a yaw angle. */
export function yawRightX(yaw: number): number {
  return Math.cos(yaw);
}
export function yawRightZ(yaw: number): number {
  return -Math.sin(yaw);
}

/** Yaw that looks along the horizontal direction (dx, dz). */
export function yawFromDirection(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

/** Deterministic PRNG (mulberry32). Returns a function producing floats in [0, 1). */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
