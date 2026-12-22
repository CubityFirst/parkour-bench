/** Boxes, beams, cylinders and prisms that are written straight into a GeometryBatch. */
import * as THREE from 'three';
import type { Vec3 } from '../../core/math.ts';
import type { GeometryBatch, Point, Uv } from './batch.ts';

export type Side = 'east' | 'west' | 'top' | 'bottom' | 'south' | 'north';

export const SIDES: readonly Side[] = ['east', 'west', 'top', 'bottom', 'south', 'north'];

/** For each side of a box: outward normal plus the "right" and "up" directions seen from outside. */
export const FRAME: Record<Side, { normal: Point; right: Point; up: Point }> = {
  south: { normal: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] },
  north: { normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
  east: { normal: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] },
  west: { normal: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0] },
  top: { normal: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1] },
  bottom: { normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1] },
};

export interface Aabb {
  min: Vec3;
  max: Vec3;
}

export const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Aabb => ({
  min: { x: x0, y: y0, z: z0 },
  max: { x: x1, y: y1, z: z1 },
});

/** Corners of one side as seen from outside: bottom-left, bottom-right, top-right, top-left. */
export function sideCorners(b: Aabb, side: Side): [Point, Point, Point, Point] {
  const { min: a, max: c } = b;
  switch (side) {
    case 'south':
      return [[a.x, a.y, c.z], [c.x, a.y, c.z], [c.x, c.y, c.z], [a.x, c.y, c.z]];
    case 'north':
      return [[c.x, a.y, a.z], [a.x, a.y, a.z], [a.x, c.y, a.z], [c.x, c.y, a.z]];
    case 'east':
      return [[c.x, a.y, c.z], [c.x, a.y, a.z], [c.x, c.y, a.z], [c.x, c.y, c.z]];
    case 'west':
      return [[a.x, a.y, a.z], [a.x, a.y, c.z], [a.x, c.y, c.z], [a.x, c.y, a.z]];
    case 'top':
      return [[a.x, c.y, c.z], [c.x, c.y, c.z], [c.x, c.y, a.z], [a.x, c.y, a.z]];
    default:
      return [[a.x, a.y, a.z], [c.x, a.y, a.z], [c.x, a.y, c.z], [a.x, a.y, c.z]];
  }
}

export interface FaceOptions {
  /** World size of one texture repeat along right/up. */
  tile?: [number, number];
  /** Added to the UVs after tiling. */
  offset?: [number, number];
  /** Darken the lowest part of a vertical face: fake contact occlusion. */
  base?: { shade: number; height: number };
  /** Uniform brightness. */
  shade?: number;
}

const dot = (p: Point, axis: Point): number => p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2];

/** One side of a box, with world-space UVs. */
export function addSide(batch: GeometryBatch, b: Aabb, side: Side, color: THREE.Color, options: FaceOptions = {}): void {
  const { normal, right, up } = FRAME[side];
  const corners = sideCorners(b, side);
  const tile = options.tile;
  const offset = options.offset ?? [0, 0];
  const uvOf = (p: Point): Uv => (tile ? [dot(p, right) / tile[0] + offset[0], dot(p, up) / tile[1] + offset[1]] : [0, 0]);
  const shade = options.shade ?? 1;
  const base = options.base;
  const vertical = side !== 'top' && side !== 'bottom';
  const height = b.max.y - b.min.y;
  if (base && vertical && height > base.height + 0.02) {
    const [bl, br, tr, tl] = corners;
    const y = b.min.y + base.height;
    const ml: Point = [bl[0], y, bl[2]];
    const mr: Point = [br[0], y, br[2]];
    batch.polygon([bl, br, mr, ml], normal, color, {
      uvs: [uvOf(bl), uvOf(br), uvOf(mr), uvOf(ml)],
      shades: [base.shade * shade, base.shade * shade, shade, shade],
    });
    batch.polygon([ml, mr, tr, tl], normal, color, {
      uvs: [uvOf(ml), uvOf(mr), uvOf(tr), uvOf(tl)],
      shades: [shade, shade, shade, shade],
    });
    return;
  }
  const s = base && vertical ? base.shade * shade : shade;
  batch.polygon(corners, normal, color, {
    uvs: corners.map(uvOf),
    shades: base && vertical ? [s, s, shade, shade] : [shade, shade, shade, shade],
  });
}

export interface BoxOptions extends FaceOptions {
  skip?: readonly Side[];
  topColor?: THREE.Color;
}

/** A whole box. The bottom is skipped unless `skip` is given explicitly without it. */
export function addBox(batch: GeometryBatch, b: Aabb, color: THREE.Color, options: BoxOptions = {}): void {
  const skip = options.skip ?? ['bottom'];
  for (const side of SIDES) {
    if (skip.includes(side)) continue;
    addSide(batch, b, side, side === 'top' && options.topColor ? options.topColor : color, options);
  }
}

/** A box along arbitrary orthonormal axes (rotated props). */
export function addOrientedBox(
  batch: GeometryBatch,
  center: THREE.Vector3,
  ax: THREE.Vector3,
  ay: THREE.Vector3,
  az: THREE.Vector3,
  half: [number, number, number],
  color: THREE.Color,
): void {
  const corner = (sx: number, sy: number, sz: number): Point => [
    center.x + ax.x * half[0] * sx + ay.x * half[1] * sy + az.x * half[2] * sz,
    center.y + ax.y * half[0] * sx + ay.y * half[1] * sy + az.y * half[2] * sz,
    center.z + ax.z * half[0] * sx + ay.z * half[1] * sy + az.z * half[2] * sz,
  ];
  const face = (axis: THREE.Vector3, sign: number, quad: [Point, Point, Point, Point]): void => {
    batch.polygon(quad, [axis.x * sign, axis.y * sign, axis.z * sign], color);
  };
  face(ax, 1, [corner(1, -1, -1), corner(1, 1, -1), corner(1, 1, 1), corner(1, -1, 1)]);
  face(ax, -1, [corner(-1, -1, -1), corner(-1, 1, -1), corner(-1, 1, 1), corner(-1, -1, 1)]);
  face(ay, 1, [corner(-1, 1, -1), corner(1, 1, -1), corner(1, 1, 1), corner(-1, 1, 1)]);
  face(ay, -1, [corner(-1, -1, -1), corner(1, -1, -1), corner(1, -1, 1), corner(-1, -1, 1)]);
  face(az, 1, [corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1)]);
  face(az, -1, [corner(-1, -1, -1), corner(1, -1, -1), corner(1, 1, -1), corner(-1, 1, -1)]);
}

const up = new THREE.Vector3(0, 1, 0);

/** A square-section beam from `from` to `to`. */
export function addBeam(batch: GeometryBatch, from: THREE.Vector3, to: THREE.Vector3, width: number, color: THREE.Color): void {
  const axis = new THREE.Vector3().subVectors(to, from);
  const length = axis.length();
  if (length < 1e-4) return;
  axis.divideScalar(length);
  const reference = Math.abs(axis.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : up;
  const side = new THREE.Vector3().crossVectors(axis, reference).normalize();
  const other = new THREE.Vector3().crossVectors(side, axis).normalize();
  const center = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  addOrientedBox(batch, center, side, other, axis, [width / 2, width / 2, length / 2], color);
}

const cylinders = new Map<string, THREE.BufferGeometry>();

const unitCylinder = (segments: number, top: number, open: boolean): THREE.BufferGeometry => {
  const key = `${segments}:${top.toFixed(3)}:${open}`;
  let geometry = cylinders.get(key);
  if (!geometry) {
    geometry = new THREE.CylinderGeometry(top, 1, 1, segments, 1, open);
    cylinders.set(key, geometry);
  }
  return geometry;
};

const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const scale = new THREE.Vector3();
const middle = new THREE.Vector3();
const direction = new THREE.Vector3();

export interface CylinderOptions {
  segments?: number;
  /** Top radius as a fraction of the bottom radius. */
  taper?: number;
  open?: boolean;
}

/** A round bar from `from` to `to`. */
export function addCylinder(
  batch: GeometryBatch,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  color: THREE.Color,
  options: CylinderOptions = {},
): void {
  direction.subVectors(to, from);
  const length = direction.length();
  if (length < 1e-4) return;
  direction.divideScalar(length);
  quaternion.setFromUnitVectors(up, direction);
  middle.addVectors(from, to).multiplyScalar(0.5);
  scale.set(radius, length, radius);
  matrix.compose(middle, quaternion, scale);
  batch.add(unitCylinder(options.segments ?? 10, options.taper ?? 1, options.open ?? false), matrix, color);
}

let torusCache: THREE.TorusGeometry | null = null;

/** Flat ring lying in the XZ plane (a fan guard rim, a flange). */
export function addRing(batch: GeometryBatch, center: THREE.Vector3, radius: number, tube: number, color: THREE.Color): void {
  torusCache ??= new THREE.TorusGeometry(1, 0.06, 5, 40);
  quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  scale.set(radius, radius, tube / 0.06);
  matrix.compose(center, quaternion, scale);
  batch.add(torusCache, matrix, color);
}

export function disposeShapeCache(): void {
  for (const geometry of cylinders.values()) geometry.dispose();
  cylinders.clear();
  torusCache?.dispose();
  torusCache = null;
}

export const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
