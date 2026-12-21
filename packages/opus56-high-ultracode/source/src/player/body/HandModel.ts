import * as THREE from 'three';
import { SkinnedGeometryBuilder, smoothMax, smoothMin, taperedCapsule } from './SkinnedGeometryBuilder.ts';
import type { Field, Point, SkinWeights } from './SkinnedGeometryBuilder.ts';

/**
 * A right hand in its rest pose: wrist at the origin, fingers along -z, palm
 * facing down (-y), so the thumb is on the -x side. The left hand is the same
 * model inside a mirrored group.
 */

export const FINGER_COUNT = 5;
export const PHALANX_COUNT = 3;

export interface FingerRest {
  /** Joints from the knuckle outwards; the last point is the centre of the fingertip. */
  joints: readonly THREE.Vector3[];
  radii: readonly number[];
  /** Direction the nail faces. */
  dorsal: THREE.Vector3;
}

function straightFinger(knuckle: Point, splay: number, lengths: Point, radii: readonly number[]): FingerRest {
  const direction = new THREE.Vector3(-Math.sin(splay), 0, -Math.cos(splay));
  const joints = [new THREE.Vector3(...knuckle)];
  for (const length of lengths) joints.push(joints[joints.length - 1].clone().addScaledVector(direction, length));
  return { joints, radii, dorsal: new THREE.Vector3(0, 1, 0) };
}

/** Thumb first, then index to little finger. The thumb's first bone is its metacarpal. */
export const FINGERS: readonly FingerRest[] = [
  {
    joints: [
      new THREE.Vector3(-0.017, -0.010, -0.018), new THREE.Vector3(-0.047, -0.017, -0.053),
      new THREE.Vector3(-0.0625, -0.0205, -0.082), new THREE.Vector3(-0.0705, -0.0225, -0.1015),
    ],
    radii: [0.0140, 0.0116, 0.0102, 0.0084],
    dorsal: new THREE.Vector3(-0.62, 0.78, 0),
  },
  straightFinger([-0.0265, 0.0015, -0.087], 0.10, [0.041, 0.025, 0.0175], [0.0106, 0.0090, 0.0081, 0.0068]),
  straightFinger([-0.0050, 0.0040, -0.091], 0.02, [0.045, 0.029, 0.0185], [0.0108, 0.0092, 0.0083, 0.0069]),
  straightFinger([0.0155, 0.0022, -0.086], -0.07, [0.042, 0.027, 0.0180], [0.0102, 0.0087, 0.0079, 0.0066]),
  straightFinger([0.0335, -0.0030, -0.076], -0.17, [0.033, 0.020, 0.0160], [0.0091, 0.0077, 0.0070, 0.0059]),
];

const SKIN = new THREE.Color(0xd9a384);
const SKIN_FLUSHED = new THREE.Color(0xc98670);
const NAIL = new THREE.Color(0xe9c4b1);
const GLOVE = new THREE.Color(0x23272d);
const GLOVE_PALM = new THREE.Color(0x3b4149);
const GLOVE_RED = new THREE.Color(0xc91511);

const point = (v: THREE.Vector3): Point => [v.x, v.y, v.z];

interface FingerFrame {
  bones: { a: Point; b: Point; ra: number; rb: number }[];
  /** Unit direction of the first glove-covered phalanx and where the fabric stops along it. */
  cutOrigin: Point;
  cutDirection: Point;
}

const FINGER_FRAMES: FingerFrame[] = FINGERS.map((finger, index) => {
  const bones = Array.from({ length: PHALANX_COUNT }, (_, k) => ({
    a: point(finger.joints[k]), b: point(finger.joints[k + 1]), ra: finger.radii[k], rb: finger.radii[k + 1],
  }));
  const gloved = index === 0 ? 1 : 0;
  const start = finger.joints[gloved];
  const direction = finger.joints[gloved + 1].clone().sub(start);
  return {
    bones,
    cutOrigin: point(start.clone().addScaledVector(direction, index === 0 ? 0.62 : 0.74)),
    cutDirection: point(direction.normalize()),
  };
});

function fingerField(index: number, x: number, y: number, z: number): number {
  const [first, second, third] = FINGER_FRAMES[index].bones;
  let distance = taperedCapsule(x, y, z, first.a, first.b, first.ra, first.rb);
  distance = smoothMin(distance, taperedCapsule(x, y, z, second.a, second.b, second.ra, second.rb), 0.002);
  return smoothMin(distance, taperedCapsule(x, y, z, third.a, third.b, third.ra, third.rb), 0.002);
}

/** Positive beyond the end of the glove finger. */
function beyondGlove(index: number, x: number, y: number, z: number): number {
  const { cutOrigin: o, cutDirection: d } = FINGER_FRAMES[index];
  return (x - o[0]) * d[0] + (y - o[1]) * d[1] + (z - o[2]) * d[2];
}

const METACARPALS: { a: Point; b: Point; ra: number; rb: number }[] = [
  { a: [-0.0130, 0, -0.004], b: [-0.0265, 0.0010, -0.085], ra: 0.0165, rb: 0.0122 },
  { a: [-0.0040, 0.0015, 0], b: [-0.0050, 0.0035, -0.089], ra: 0.0175, rb: 0.0126 },
  { a: [0.0060, 0.0010, 0], b: [0.0155, 0.0015, -0.084], ra: 0.0170, rb: 0.0120 },
  { a: [0.0130, -0.0010, -0.004], b: [0.0335, -0.0035, -0.074], ra: 0.0155, rb: 0.0108 },
];

function palmField(x: number, y: number, z: number): number {
  let distance = 1;
  for (const bone of METACARPALS) {
    distance = smoothMin(distance, taperedCapsule(x, y, z, bone.a, bone.b, bone.ra, bone.rb), 0.009);
  }
  const heel = taperedCapsule(x, y, z, [0.017, -0.010, -0.014], [0.029, -0.011, -0.054], 0.0135, 0.0105);
  const thumbWeb = taperedCapsule(x, y, z, [-0.030, -0.009, -0.038], [-0.027, -0.005, -0.066], 0.0085, 0.0080);
  distance = smoothMin(distance, heel, 0.012);
  distance = smoothMin(distance, thumbWeb, 0.012);
  const wrist = Math.min(
    taperedCapsule(x, y, z, [-0.0070, 0, 0], [-0.0080, 0, 0.075], 0.0205, 0.0225),
    taperedCapsule(x, y, z, [0.0070, 0, 0], [0.0080, 0, 0.075], 0.0205, 0.0225),
  );
  return smoothMin(distance, wrist, 0.012);
}

/** The whole gloved part: palm, wrist and the covered finger stubs. */
const gloveField: Field = (x, y, z) => {
  const thickness = 0.0013;
  let fingers = 1;
  for (let index = 1; index < FINGER_COUNT; index++) {
    const stub = smoothMax(fingerField(index, x, y, z) - thickness, beyondGlove(index, x, y, z), 0.0028);
    fingers = smoothMin(fingers, stub, 0.0022);
  }
  const thumb = smoothMax(fingerField(0, x, y, z) - thickness, beyondGlove(0, x, y, z), 0.0028);
  const palm = palmField(x, y, z) - thickness * 0.7;
  return smoothMin(smoothMin(palm, fingers, 0.007), thumb, 0.012);
};

const smoothstep = THREE.MathUtils.smoothstep;

/**
 * Bone weights for a hand point. `handBone` moves the palm, `cuffBone` the
 * forearm end inside the sleeve, `firstFingerBone` is the thumb metacarpal.
 */
export function handSkin(handBone: number, cuffBone: number, firstFingerBone: number): SkinWeights {
  const distances = new Float32Array(FINGER_COUNT);
  return (x, y, z, weights) => {
    let nearest = 1;
    for (let index = 0; index < FINGER_COUNT; index++) distances[index] = fingerField(index, x, y, z);
    for (let index = 1; index < FINGER_COUNT; index++) nearest = Math.min(nearest, distances[index]);
    const thumbShare = smoothstep(Math.min(nearest, palmField(x, y, z)) - distances[0], -0.007, 0.006);

    let shareTotal = 0;
    for (let index = 1; index < FINGER_COUNT; index++) shareTotal += Math.max(0, 1 - (distances[index] - nearest) / 0.0035);
    for (let index = 0; index < FINGER_COUNT; index++) {
      const share = index === 0
        ? thumbShare
        : ((1 - thumbShare) * Math.max(0, 1 - (distances[index] - nearest) / 0.0035)) / shareTotal;
      if (share <= 0) continue;
      const { joints } = FINGERS[index];
      let remaining = share;
      for (let k = PHALANX_COUNT - 1; k >= 0; k--) {
        const a = joints[k];
        const b = joints[k + 1];
        const length = a.distanceTo(b);
        const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y) + (z - a.z) * (b.z - a.z)) / length;
        const reach = k === 0 ? 0.010 : 0.0055;
        const beyondJoint = index === 0 && k === 0 ? 1 : smoothstep(along, -reach, reach);
        weights[firstFingerBone + index * PHALANX_COUNT + k] += remaining * beyondJoint;
        remaining *= 1 - beyondJoint;
      }
      weights[handBone] += remaining;
    }

    const forearm = smoothstep(z, -0.012, 0.022);
    if (forearm > 0) {
      for (let bone = 0; bone < weights.length; bone++) weights[bone] *= 1 - forearm;
      weights[cuffBone] += forearm;
    }
  };
}

export function addGlove(builder: SkinnedGeometryBuilder, skin: SkinWeights, place: THREE.Matrix4): void {
  builder.addSolid({
    field: gloveField, min: [-0.078, -0.036, -0.142], max: [0.056, 0.028, 0.055], cell: 0.0031, skin, place,
    color: (_x, y, z, target) => {
      const onPalm = smoothstep(-y, 0.004, 0.010) * smoothstep(-z, 0.006, 0.014);
      target.copy(GLOVE).lerp(GLOVE_PALM, onPalm);
    },
  });

  // Red back panel: a tapering blaze from the strap to the knuckles, split by a dark centre line.
  const panel: Field = (x, y, z) => {
    const along = -(z + 0.022) / 0.052;
    const halfWidth = 0.0085 + 0.0125 * along;
    const centre = -0.001 + 0.004 * along;
    const sideways = Math.abs(x - centre);
    const outline = Math.max(sideways - halfWidth, -z - 0.074 + sideways * 0.35, z + 0.022 - sideways * 0.35, 0.0016 - sideways, -y);
    return smoothMax(gloveField(x, y, z) - 0.0013, outline, 0.0012);
  };
  builder.addSolid({
    field: panel, min: [-0.030, 0, -0.080], max: [0.034, 0.028, -0.012], cell: 0.0021, skin, place, color: GLOVE_RED,
    buriedIn: { field: gloveField, depth: 0.0012 },
  });

  const strap: Field = (x, y, z) => smoothMax(gloveField(x, y, z) - 0.0019, Math.abs(z - 0.0005) - 0.0078, 0.0026);
  builder.addSolid({
    field: strap, min: [-0.046, -0.036, -0.012], max: [0.040, 0.028, 0.014], cell: 0.0024, skin, place, color: GLOVE_RED,
    buriedIn: { field: gloveField, depth: 0.0012 },
  });
}

export function addBareFingers(builder: SkinnedGeometryBuilder, skin: SkinWeights, place: THREE.Matrix4): void {
  for (let index = 0; index < FINGER_COUNT; index++) {
    const { joints, radii, dorsal } = FINGERS[index];
    const tip = joints[PHALANX_COUNT];
    const firstBare = joints[index === 0 ? 1 : 0];
    const bare: Field = (x, y, z) => Math.max(fingerField(index, x, y, z), -beyondGlove(index, x, y, z) - 0.007);
    const margin = 0.016;
    builder.addSolid({
      field: bare, cell: 0.0027, skin, place,
      min: [Math.min(tip.x, firstBare.x) - margin, Math.min(tip.y, firstBare.y) - margin, tip.z - margin],
      max: [Math.max(tip.x, firstBare.x) + margin, Math.max(tip.y, firstBare.y) + margin, firstBare.z],
      color: (x, y, z, target) => {
        const toTip = Math.hypot(x - tip.x, y - tip.y, z - tip.z);
        const joint = joints[2];
        const toJoint = Math.hypot(x - joint.x, y - joint.y, z - joint.z);
        const flush = 0.75 * (1 - smoothstep(toTip, 0.004, 0.018)) + 0.4 * (1 - smoothstep(toJoint, 0.006, 0.012));
        target.copy(SKIN).lerp(SKIN_FLUSHED, flush);
      },
    });

    const forward = tip.clone().sub(joints[2]).normalize();
    const up = dorsal.clone().addScaledVector(forward, -dorsal.dot(forward)).normalize();
    const side = new THREE.Vector3().crossVectors(up, forward);
    const radius = radii[PHALANX_COUNT];
    const nailCentre = tip.clone().addScaledVector(up, radius * 0.9).addScaledVector(forward, radius * 0.02);
    const offset = new THREE.Vector3();
    const nail: Field = (x, y, z) => {
      offset.set(x, y, z).sub(nailCentre);
      const outline = (Math.hypot(offset.dot(side) / (radius * 0.72), offset.dot(forward) / (radius * 0.92)) - 1) * radius * 0.7;
      return smoothMax(fingerField(index, x, y, z) - 0.0006, Math.max(outline, -offset.dot(up) - radius * 0.6), 0.0008);
    };
    const reach = radius * 1.5;
    builder.addSolid({
      field: nail, cell: 0.0014, skin, place, color: NAIL,
      min: [nailCentre.x - reach, nailCentre.y - reach, nailCentre.z - reach],
      max: [nailCentre.x + reach, nailCentre.y + reach, nailCentre.z + reach],
      buriedIn: { field: bare, depth: 0.0006 },
    });
  }
}
