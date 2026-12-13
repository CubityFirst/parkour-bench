/**
 * Small allocation-free math helpers for the first-person viewmodel (PlayerBody and friends).
 */
import * as THREE from 'three';

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Hermite smoothstep between edge0 and edge1 (edge1 may be < edge0 for a falling ramp). */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent exponential approach of `current` toward `target` (rate in 1/s). */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/** Wrap an angle difference to [-PI, PI]. */
export function wrapPi(a: number): number {
  const TWO_PI = Math.PI * 2;
  let r = (a + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
}

/** `v` when finite, otherwise `fallback` (guards the pose maths against a bad upstream value). */
export function finite(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Damped spring (semi-implicit Euler, sub-stepped so a long frame cannot blow it up).
 * Default tuning: ~1.9 Hz, damping ratio ~0.7 (a little overshoot = "inertial" feel).
 */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    private readonly k = 140,
    private readonly c = 16,
  ) {}

  step(target: number, dt: number): void {
    // 1/90 s sub-steps; at most 12 of them (dt is clamped by the caller anyway).
    let remaining = dt;
    let guard = 0;
    while (remaining > 1e-6 && guard++ < 12) {
      const h = remaining > 1 / 90 ? 1 / 90 : remaining;
      this.v += (this.k * (target - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
      remaining -= h;
    }
  }

  /** Add an instantaneous velocity kick. */
  kick(v: number): void {
    this.v += v;
  }

  reset(): void {
    this.x = 0;
    this.v = 0;
  }
}

/** Scratch vectors of solveTwoBone. */
const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();

/**
 * Analytic two-bone IK.
 *  root:    start of the chain (shoulder / hip)
 *  target:  desired end (wrist / ankle). Pulled back along the root->target line when out of reach.
 *  pole:    direction hint for the middle joint (elbow / knee); need not be perpendicular or normalised
 *  outMid:  receives the middle joint (elbow / knee)
 *  outEnd:  receives the end actually reached
 */
export function solveTwoBone(
  root: THREE.Vector3,
  target: THREE.Vector3,
  pole: THREE.Vector3,
  l1: number,
  l2: number,
  outMid: THREE.Vector3,
  outEnd: THREE.Vector3,
): void {
  _dir.subVectors(target, root);
  let dist = _dir.length();
  if (dist < 1e-5) {
    _dir.set(0, 0, -1);
    dist = 1e-5;
  } else {
    _dir.multiplyScalar(1 / dist);
  }
  const maxReach = (l1 + l2) * 0.998;
  const minReach = Math.abs(l1 - l2) + 0.02;
  dist = clamp(dist, minReach, maxReach);
  outEnd.copy(root).addScaledVector(_dir, dist);

  // Distance along the root->end line of the elbow's foot point, and its offset from the line.
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));

  // Pole projected onto the plane perpendicular to the chain.
  _pole.copy(pole);
  _pole.addScaledVector(_dir, -_pole.dot(_dir));
  if (_pole.lengthSq() < 1e-8) {
    // Degenerate pole (parallel to the chain): any perpendicular will do.
    _pole.set(0, -1, 0);
    _pole.addScaledVector(_dir, -_pole.dot(_dir));
    if (_pole.lengthSq() < 1e-8) _pole.set(1, 0, 0);
  }
  _pole.normalize();
  outMid.copy(root).addScaledVector(_dir, a).addScaledVector(_pole, h);
}
