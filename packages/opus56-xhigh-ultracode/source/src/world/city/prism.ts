import * as THREE from 'three';
import type { Point } from './geometry2d';

/**
 * Upright prisms over any convex plan: octagons, cylinders, tapered shafts, sloped crowns.
 * Rings run counter-clockwise seen from above (the order corners() returns). UVs are in metres.
 */
export interface WallOptions {
  /** Ring at the top if the shape tapers; same number of points. */
  top?: readonly Point[];
  /** Top height per point, for sloped crowns. Overrides y1. */
  topAt?: (p: Point) => number;
  /** Rounded shading across the edges, for cylinders. */
  smooth?: boolean;
  uvShift?: number;
  /** 0..1 darkening of the foot. */
  ao?: number;
}

export function wallGeometry(ring: readonly Point[], y0: number, y1: number, options: WallOptions = {}): THREE.BufferGeometry {
  const { top = ring, topAt, smooth = false, uvShift = 0, ao = 0 } = options;
  const count = ring.length;
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const color: number[] = [];
  const index: number[] = [];

  const faceNormals = ring.map((a, i) => {
    const b = ring[(i + 1) % count];
    const topA = top[i];
    const height = y1 - y0 || 1;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = -(b.z - a.z) / length;
    const nz = (b.x - a.x) / length;
    // Inward lean of the wall per metre of height.
    const lean = ((a.x - topA.x) * nx + (a.z - topA.z) * nz) / height;
    return new THREE.Vector3(nx, lean, nz).normalize();
  });

  let u = uvShift;
  for (let i = 0; i < count; i++) {
    const k = (i + 1) % count;
    const length = Math.hypot(ring[k].x - ring[i].x, ring[k].z - ring[i].z);
    const base = position.length / 3;
    const yA = topAt ? topAt(top[i]) : y1;
    const yB = topAt ? topAt(top[k]) : y1;
    position.push(ring[i].x, y0, ring[i].z, ring[k].x, y0, ring[k].z, top[k].x, yB, top[k].z, top[i].x, yA, top[i].z);
    uv.push(u, y0, u + length, y0, u + length, yB, u, yA);
    const own = faceNormals[i];
    const nA = smooth ? own.clone().add(faceNormals[(i + count - 1) % count]).normalize() : own;
    const nB = smooth ? own.clone().add(faceNormals[k]).normalize() : own;
    for (const n of [nA, nB, nB, nA]) normal.push(n.x, n.y, n.z);
    const foot = 1 - ao;
    color.push(foot, foot, foot, foot, foot, foot, 1, 1, 1, 1, 1, 1);
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    u += length;
  }
  return bufferGeometry(position, normal, uv, color, index);
}

/** Flat (or sloped) lid over a convex ring, UVs in world metres. */
export function capGeometry(ring: readonly Point[], y: number | ((p: Point) => number)): THREE.BufferGeometry {
  const flat = typeof y === 'number';
  const heightAt = flat ? () => y : y;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const p of ring) {
    position.push(p.x, heightAt(p), p.z);
    uv.push(p.x, -p.z);
  }
  for (let i = 1; i + 1 < ring.length; i++) index.push(0, i, i + 1);
  const [a, b, c] = [ring[0], ring[1], ring[2]].map((p) => new THREE.Vector3(p.x, heightAt(p), p.z));
  const n = flat ? new THREE.Vector3(0, 1, 0) : b.sub(a).cross(c.sub(a)).normalize();
  const normal = ring.flatMap(() => [n.x, n.y, n.z]);
  return bufferGeometry(position, normal, uv, ring.flatMap(() => [1, 1, 1]), index);
}

/** Horizontal strip between an outer and an inner ring, e.g. the coping of a parapet. */
export function rimGeometry(outer: readonly Point[], inner: readonly Point[], y: number): THREE.BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  outer.forEach((a, i) => {
    const k = (i + 1) % outer.length;
    const base = position.length / 3;
    for (const p of [a, outer[k], inner[k], inner[i]]) position.push(p.x, y, p.z);
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const vertices = position.length / 3;
  const fill = (values: number[]): number[] => Array.from({ length: vertices }, () => values).flat();
  return bufferGeometry(position, fill([0, 1, 0]), fill([0, 0]), fill([1, 1, 1]), index);
}

/** Regular polygon, or an ellipse with enough sides. */
export function regularRing(center: Point, radiusX: number, radiusZ: number, sides: number, yaw = 0): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle = Math.PI / 2 - ((i + 0.5) / sides) * Math.PI * 2;
    const lx = Math.cos(angle) * radiusX;
    const lz = Math.sin(angle) * radiusZ;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return { x: center.x + lx * cos + lz * sin, z: center.z - lx * sin + lz * cos };
  });
}

/** Moves a ring towards (scale < 1) or away from a centre. */
export function scaleRing(ring: readonly Point[], center: Point, scale: number): Point[] {
  return ring.map((p) => ({ x: center.x + (p.x - center.x) * scale, z: center.z + (p.z - center.z) * scale }));
}

/** Cuts the corners of a ring, `cut` metres along each edge. */
export function chamferRing(ring: readonly Point[], cut: number): Point[] {
  return ring.flatMap((p, i) => {
    const before = ring[(i + ring.length - 1) % ring.length];
    const after = ring[(i + 1) % ring.length];
    return [towards(p, before, cut), towards(p, after, cut)];
  });
}

function towards(from: Point, to: Point, distance: number): Point {
  const t = distance / Math.hypot(to.x - from.x, to.z - from.z);
  return { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
}

export function bufferGeometry(
  position: number[],
  normal: number[],
  uv: number[],
  color: number[],
  index: number[],
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}
