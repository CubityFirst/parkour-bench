import * as THREE from 'three';
import { SkinnedGeometryBuilder, smoothMax, smoothMin, taperedCapsule } from './SkinnedGeometryBuilder.ts';
import type { Field, SkinWeights } from './SkinnedGeometryBuilder.ts';
import { TROUSERS } from './LegRig.ts';

/** Eye height above the hips for which the jacket is modelled. */
export const TORSO_EYE_HEIGHT = 0.735;

/** Where the right sleeve joins the jacket. */
export const SLEEVE_JOINT = [0.150, 0.470, 0.045] as const;

/** Seat and jacket, so looking down never reveals the open tops of the trouser legs. Hip centre at the origin. */

const JACKET = new THREE.Color(0xd9dcdf);
const TRIM = new THREE.Color(0x3a4048);

const rigid: SkinWeights = (_x, _y, _z, weights) => {
  weights[0] = 1;
};

const seat: Field = (x, y, z) => {
  const hips = taperedCapsule(x, y, z * 1.06, [-0.074, 0.0, 0.006], [0.074, 0.0, 0.006], 0.098, 0.098);
  const waist = taperedCapsule(x, y, z * 1.1, [-0.050, 0.07, 0.004], [0.050, 0.07, 0.004], 0.086, 0.086);
  return smoothMin(hips, waist, 0.05);
};

const jacketBody: Field = (x, y, z) => {
  const skirt = taperedCapsule(x, y, z * 1.02, [-0.062, 0.06, 0], [0.062, 0.06, 0], 0.112, 0.112);
  const chest = taperedCapsule(x, y, z * 1.12, [-0.064, 0.31, 0.030], [0.064, 0.31, 0.030], 0.098, 0.098);
  const shoulders = taperedCapsule(x, y, z * 1.12, [-0.105, 0.485, 0.052], [0.105, 0.485, 0.052], 0.072, 0.072);
  const folds = 0.0030 * Math.sin(y * 74 + 1.7 * Math.sin(x * 21 + 0.8)) * Math.exp(-(((y - 0.11) / 0.07) ** 2))
    + 0.0022 * Math.sin(y * 31 + x * 27);
  return smoothMin(smoothMin(skirt, chest, 0.18), shoulders, 0.16) - folds;
};

const jacket: Field = (x, y, z) => smoothMax(jacketBody(x, y, z), 0.036 - y, 0.012);
const hem: Field = (x, y, z) => smoothMax(jacketBody(x, y, z) - 0.0015, Math.abs(y - 0.040) - 0.014, 0.008);
const zip: Field = (x, y, z) => smoothMax(jacketBody(x, y, z) - 0.0016, Math.max(Math.abs(x) - 0.0045, z, 0.05 - y), 0.002);

export function createSeatGeometry(): THREE.BufferGeometry {
  return new SkinnedGeometryBuilder(1)
    .addSolid({ field: seat, min: [-0.19, -0.12, -0.12], max: [0.19, 0.21, 0.13], cell: 0.012, color: TROUSERS, skin: rigid })
    .build();
}

export function createJacketGeometry(): THREE.BufferGeometry {
  const buriedIn = { field: jacketBody, depth: 0.001 };
  return new SkinnedGeometryBuilder(1)
    .addSolid({ field: jacket, min: [-0.21, 0, -0.14], max: [0.21, 0.60, 0.15], cell: 0.0095, color: JACKET, skin: rigid })
    .addSolid({ field: hem, min: [-0.21, 0, -0.14], max: [0.21, 0.08, 0.15], cell: 0.007, color: TRIM, skin: rigid, buriedIn })
    .addSolid({ field: zip, min: [-0.016, 0.03, -0.15], max: [0.016, 0.57, 0.06], cell: 0.0035, color: TRIM, skin: rigid, buriedIn })
    .build();
}
