import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Skeleton,
  Vector3,
} from 'three';
import { smoothstep } from '../core/math.ts';

/**
 * Shape and skeleton of the runner. The figure is modelled standing straight
 * with arms hanging down, facing -Z, feet at the origin. Every bone's own Y
 * axis points up its limb and Z points backwards, so posing is a matter of
 * giving each bone an origin and two directions.
 */

export const LIMB = {
  upperArm: 0.28,
  foreArm: 0.25,
  thigh: 0.42,
  shin: 0.4,
  /** Ankle above the sole, and toe joint ahead of the ankle. */
  ankle: 0.09,
  toe: 0.125,
} as const;

/** Joint positions in the resting figure. X is mirrored for the left side. */
export const REST = {
  hips: new Vector3(0, 0.95, 0),
  chest: new Vector3(0, 1.2, 0),
  head: new Vector3(0, 1.5, 0),
  shoulder: new Vector3(0.185, 1.41, 0),
  hip: new Vector3(0.095, 0.91, 0),
} as const;

const FINGERS = [
  { z: -0.031, top: -0.09, length: 0.072, radius: 0.0094 },
  { z: -0.0105, top: -0.094, length: 0.081, radius: 0.0097 },
  { z: 0.0105, top: -0.092, length: 0.075, radius: 0.0093 },
  { z: 0.03, top: -0.085, length: 0.059, radius: 0.0083 },
] as const;
const THUMB = { at: new Vector3(-0.011, -0.026, -0.03), along: new Vector3(-0.25, -0.74, -0.62).normalize(), length: 0.074 } as const;

export const FINGER_COUNT = FINGERS.length;
const ARM_BONES = 5 + FINGER_COUNT * 2;
const LEG_BONES = 4;

/** Bone numbers. `side` is 0 for left and 1 for right. */
export const Joint = {
  hips: 0,
  chest: 1,
  head: 2,
  upperArm: (side: number): number => 3 + side * ARM_BONES,
  foreArm: (side: number): number => 4 + side * ARM_BONES,
  hand: (side: number): number => 5 + side * ARM_BONES,
  thumb: (side: number, part: number): number => 6 + part + side * ARM_BONES,
  finger: (side: number, finger: number, part: number): number => 8 + finger * 2 + part + side * ARM_BONES,
  thigh: (side: number): number => 3 + 2 * ARM_BONES + side * LEG_BONES,
  shin: (side: number): number => 4 + 2 * ARM_BONES + side * LEG_BONES,
  foot: (side: number): number => 5 + 2 * ARM_BONES + side * LEG_BONES,
  toe: (side: number): number => 6 + 2 * ARM_BONES + side * LEG_BONES,
} as const;
const BONE_COUNT = 3 + 2 * ARM_BONES + 2 * LEG_BONES;

const sideSign = (side: number): number => (side === 0 ? -1 : 1);

/** Position of a finger joint relative to the wrist, with the hand at rest. */
export function fingerJoint(finger: number, part: number, out: Vector3): Vector3 {
  const spec = FINGERS[finger] as (typeof FINGERS)[number];
  return out.set(0, spec.top - (part === 0 ? 0 : spec.length * 0.46), spec.z);
}

export function thumbJoint(side: number, part: number, out: Vector3): Vector3 {
  out.copy(THUMB.at).addScaledVector(THUMB.along, part === 0 ? 0 : THUMB.length * 0.5);
  out.x *= sideSign(side);
  return out;
}

/** The axis a thumb bends around to close over the fingers. */
export function thumbAxis(side: number, out: Vector3): Vector3 {
  const along = THUMB.along.clone();
  const closed = new Vector3(-0.8, -0.35, 0.5).normalize();
  out.crossVectors(along, closed).normalize();
  // Mirroring a rotation axis flips the two components in the mirror plane.
  if (side === 0) out.set(out.x, -out.y, -out.z);
  return out;
}

/** Where each bone sits in the resting figure. */
function restPositions(): Vector3[] {
  const rest: Vector3[] = [];
  rest[Joint.hips] = REST.hips.clone();
  rest[Joint.chest] = REST.chest.clone();
  rest[Joint.head] = REST.head.clone();
  for (const side of [0, 1]) {
    const sign = sideSign(side);
    const shoulder = REST.shoulder.clone();
    shoulder.x *= sign;
    const elbow = shoulder.clone().setY(shoulder.y - LIMB.upperArm);
    const wrist = elbow.clone().setY(elbow.y - LIMB.foreArm);
    rest[Joint.upperArm(side)] = shoulder;
    rest[Joint.foreArm(side)] = elbow;
    rest[Joint.hand(side)] = wrist;
    for (const part of [0, 1]) {
      rest[Joint.thumb(side, part)] = thumbJoint(side, part, new Vector3()).add(wrist);
      for (let finger = 0; finger < FINGER_COUNT; finger++) {
        rest[Joint.finger(side, finger, part)] = fingerJoint(finger, part, new Vector3()).add(wrist);
      }
    }
    const hip = REST.hip.clone();
    hip.x *= sign;
    const knee = hip.clone().setY(hip.y - LIMB.thigh);
    const ankle = knee.clone().setY(knee.y - LIMB.shin);
    rest[Joint.thigh(side)] = hip;
    rest[Joint.shin(side)] = knee;
    rest[Joint.foot(side)] = ankle;
    rest[Joint.toe(side)] = new Vector3(hip.x, 0.03, -LIMB.toe);
  }
  return rest;
}

/**
 * The bones are not part of the scene: PlayerBody writes their world matrices
 * directly, which skips a whole hierarchy of matrix updates.
 */
export function createSkeleton(): Skeleton {
  const bones = Array.from({ length: BONE_COUNT }, () => {
    const bone = new Bone();
    bone.matrixAutoUpdate = false;
    bone.matrixWorldAutoUpdate = false;
    return bone;
  });
  const inverses = restPositions().map((at) => new Matrix4().makeTranslation(-at.x, -at.y, -at.z));
  return new Skeleton(bones, inverses);
}

// ------------------------------------------------------------------ shapes

const TINT = {
  jacket: 0xdce3e9,
  jacketShade: 0xb9c5cf,
  trousers: 0xd2d6d8,
  stripe: 0x77838e,
  cuff: 0xe2120c,
  glove: 0x232b33,
  skin: 0xd79a78,
  shoe: 0xe0150f,
  sole: 0xf4f6f7,
  lace: 0x2a323a,
} as const;

/** One cross-section of a limb. */
interface Ring {
  points: Vector3[];
  bone: number;
  /** Second bone and its share, for skin that bends around a joint. */
  other?: number;
  share?: number;
}

type RingColor = (ring: number, column: number) => number;

/** Rounded cross-section. `power` 2 is an ellipse, higher is boxier. */
function section(center: Vector3, u: Vector3, v: Vector3, ru: number, rv: number, sides: number, power = 2): Vector3[] {
  const points: Vector3[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const pu = Math.sign(c) * Math.abs(c) ** (2 / power) * ru;
    const pv = Math.sign(s) * Math.abs(s) ** (2 / power) * rv;
    points.push(center.clone().addScaledVector(u, pu).addScaledVector(v, pv));
  }
  return points;
}

const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);
const AXIS_Z = new Vector3(0, 0, 1);

/** Horizontal cross-section of an upright limb. */
const flatRing = (x: number, y: number, z: number, rx: number, rz: number, sides: number, power = 2): Vector3[] =>
  section(new Vector3(x, y, z), AXIS_X, AXIS_Z, rx, rz, sides, power);

class SkinBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly bones: number[] = [];
  private readonly weights: number[] = [];

  /** Skins a surface over cross-sections. Shading is smooth within one call. */
  loft(rings: readonly Ring[], color: number | RingColor, caps: { start?: boolean; end?: boolean } = { start: true, end: true }): void {
    const colorOf: RingColor = typeof color === 'number' ? () => color : color;
    const triangles: { ring: Ring; at: Vector3 }[][] = [];
    const tints: number[] = [];
    const sides = rings[0]?.points.length ?? 0;
    for (let r = 0; r < rings.length - 1; r++) {
      const a = rings[r] as Ring;
      const b = rings[r + 1] as Ring;
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const [a0, a1, b0, b1] = [a.points[i], a.points[j], b.points[i], b.points[j]] as [Vector3, Vector3, Vector3, Vector3];
        triangles.push([{ ring: a, at: a0 }, { ring: b, at: b0 }, { ring: b, at: b1 }]);
        triangles.push([{ ring: a, at: a0 }, { ring: b, at: b1 }, { ring: a, at: a1 }]);
        tints.push(colorOf(r, i), colorOf(r, i));
      }
    }
    const cap = (ring: Ring, tint: number, flip: boolean): void => {
      const middle = ring.points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(sides);
      for (let i = 0; i < sides; i++) {
        const p = ring.points[i] as Vector3;
        const q = ring.points[(i + 1) % sides] as Vector3;
        const [first, second] = flip ? [q, p] : [p, q];
        triangles.push([{ ring, at: middle }, { ring, at: first }, { ring, at: second }]);
        tints.push(tint);
      }
    };
    const last = rings.length - 1;
    if (caps.start) cap(rings[0] as Ring, colorOf(0, 0), false);
    if (caps.end) cap(rings[last] as Ring, colorOf(last - 1, 0), true);

    // Shapes are described loosely, so find out which way round they came out.
    let outward = 0;
    const faces = triangles.map(([p, q, r]) => {
      const normal = new Vector3().crossVectors(
        new Vector3().subVectors((q as { at: Vector3 }).at, (p as { at: Vector3 }).at),
        new Vector3().subVectors((r as { at: Vector3 }).at, (p as { at: Vector3 }).at),
      );
      return normal;
    });
    triangles.slice(0, (rings.length - 1) * sides * 2).forEach((triangle, i) => {
      const ring = (triangle[0] as { ring: Ring }).ring;
      const center = ring.points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(sides);
      outward += (faces[i] as Vector3).dot(new Vector3().subVectors((triangle[0] as { at: Vector3 }).at, center));
    });
    const turn = outward < 0;

    const smooth = new Map<string, Vector3>();
    const key = (p: Vector3): string => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
    triangles.forEach((triangle, i) => {
      const face = (faces[i] as Vector3).multiplyScalar(turn ? -1 : 1);
      for (const { at } of triangle) {
        const sum = smooth.get(key(at));
        if (sum) sum.add(face);
        else smooth.set(key(at), face.clone());
      }
    });
    const tint = new Color();
    triangles.forEach((triangle, i) => {
      if ((faces[i] as Vector3).lengthSq() < 1e-14) return;
      tint.set(tints[i] as number);
      for (const { ring, at } of turn ? [...triangle].reverse() : triangle) {
        const normal = (smooth.get(key(at)) as Vector3).clone().normalize();
        this.positions.push(at.x, at.y, at.z);
        this.normals.push(normal.x, normal.y, normal.z);
        this.colors.push(tint.r, tint.g, tint.b);
        const share = ring.share ?? 0;
        this.bones.push(ring.bone, ring.other ?? ring.bone, 0, 0);
        this.weights.push(1 - share, share, 0, 0);
      }
    });
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    geometry.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(this.bones), 4));
    geometry.setAttribute('skinWeight', new BufferAttribute(new Float32Array(this.weights), 4));
    return geometry;
  }
}

/** Shares a ring at height `y` between the bones above and below a joint. */
const bend = (y: number, joint: number, soft: number, upper: number, lower: number): Pick<Ring, 'bone' | 'other' | 'share'> => ({
  bone: upper,
  other: lower,
  share: 1 - smoothstep(joint - soft, joint + soft, y),
});

type LimbRing = readonly [y: number, rx: number, rz: number, z?: number];

/**
 * Skin that bends caves in on itself. Under every knee and elbow lie the
 * rounded ends of the two halves, a hair inside the skin while the limb is
 * straight, which show through where it caves in and keep the joint round.
 */
function addJoint(skin: SkinBuilder, x: number, joint: LimbRing, ends: readonly { ring: LimbRing; bone: number }[], sides: number, color: number | RingColor): void {
  const [y, rx, rz, z = 0] = joint;
  for (const { ring, bone } of ends) {
    const [farY, farRx, farRz, farZ = 0] = ring;
    const away = Math.sign(y - farY);
    const rings: Ring[] = [{ points: flatRing(x, farY, farZ, farRx * 0.985, farRz * 0.985, sides), bone }];
    for (const angle of [0, 0.3, 0.6, 0.9, 1.2, 1.45]) {
      const shrink = Math.cos(angle) * 0.985;
      rings.push({ points: flatRing(x, y + away * Math.sin(angle) * (rx + rz) * 0.5, z, rx * shrink, rz * shrink, sides), bone });
    }
    skin.loft(rings, color, { end: true });
  }
}

function addArm(skin: SkinBuilder, side: number): void {
  const sign = sideSign(side);
  const x = REST.shoulder.x * sign;
  const elbow = REST.shoulder.y - LIMB.upperArm;
  const wrist = elbow - LIMB.foreArm;
  const upper = Joint.upperArm(side);
  const fore = Joint.foreArm(side);
  const hand = Joint.hand(side);
  const sides = 18;
  const ring = (y: number, rx: number, rz: number): Ring => ({
    points: flatRing(x, y, 0, rx, rz, sides),
    ...bend(y, elbow, 0.045, upper, fore),
  });

  // Sleeve, a red cuff, and a stretch of bare forearm down to the glove.
  const sleeve: [number, number, number][] = [
    [1.455, 0.02, 0.024],
    [1.445, 0.045, 0.05],
    [1.41, 0.058, 0.062],
    [1.34, 0.056, 0.059],
    [1.25, 0.05, 0.053],
    [1.18, 0.046, 0.049],
    [elbow, 0.044, 0.047],
    [1.08, 0.045, 0.048],
    [1.03, 0.043, 0.046],
    [0.982, 0.039, 0.042],
  ];
  // The inside of the arm is cut from a darker cloth.
  const inside = (column: number): boolean => {
    const angle = ((column + 1) / sides) * Math.PI * 2;
    return Math.cos(angle) * sign < -0.75;
  };
  const cloth: RingColor = (_r, column) => (inside(column) ? TINT.jacketShade : TINT.jacket);
  skin.loft(sleeve.map(([y, rx, rz]) => ring(y, rx, rz)), cloth, { start: true });
  addJoint(
    skin,
    x,
    [elbow, 0.044, 0.047],
    [
      { ring: [elbow + 0.05, 0.046, 0.049], bone: upper },
      { ring: [elbow - 0.05, 0.045, 0.048], bone: fore },
    ],
    sides,
    cloth,
  );
  const cuff: [number, number, number][] = [
    [0.986, 0.036, 0.039],
    [0.984, 0.0415, 0.0445],
    [0.962, 0.0405, 0.0435],
    [0.96, 0.033, 0.036],
  ];
  skin.loft(cuff.map(([y, rx, rz]) => ring(y, rx, rz)), TINT.cuff, {});
  const forearm: [number, number, number][] = [
    [0.975, 0.031, 0.034],
    [0.94, 0.028, 0.032],
    [0.905, 0.024, 0.029],
    [0.88, 0.021, 0.027],
  ];
  skin.loft(
    forearm.map(([y, rx, rz]) => ({ points: flatRing(x, y, 0, rx, rz, sides), ...bend(y, wrist, 0.03, fore, hand) })),
    TINT.skin,
    {},
  );

  // Glove: strap, palm and back of the hand.
  const palmRing = (y: number, rx: number, rz: number, z = 0, power = 2.5): Ring => ({
    points: flatRing(x, wrist + y, z, rx, rz, 12, power),
    ...bend(wrist + y, wrist + 0.008, 0.016, fore, hand),
  });
  skin.loft(
    [palmRing(0.017, 0.02, 0.027), palmRing(0.016, 0.0265, 0.0325), palmRing(-0.006, 0.0255, 0.0325), palmRing(-0.007, 0.019, 0.027)].map(
      ({ points }) => ({ points, bone: hand }),
    ),
    TINT.cuff,
    {},
  );
  skin.loft(
    [
      palmRing(0.004, 0.02, 0.0275),
      palmRing(-0.022, 0.0185, 0.032, -0.001),
      palmRing(-0.05, 0.018, 0.0395, -0.001),
      palmRing(-0.078, 0.0165, 0.0425),
      palmRing(-0.093, 0.0135, 0.0415),
      palmRing(-0.1, 0.007, 0.037),
    ],
    TINT.glove,
    { end: true },
  );

  // Fingers bend once in the middle. The gloves leave their ends free.
  FINGERS.forEach((spec, finger) => {
    const near = Joint.finger(side, finger, 0);
    const far = Joint.finger(side, finger, 1);
    const top = wrist + spec.top;
    const joint = top - spec.length * 0.46;
    const at = (along: number, scale: number): Ring => {
      const y = top - spec.length * along;
      return {
        points: flatRing(x, y, spec.z, spec.radius * scale * 0.94, spec.radius * scale, 8, 2.3),
        ...bend(y, joint, 0.008, near, far),
      };
    };
    skin.loft([at(-0.16, 0.92), at(0.12, 1.04), at(0.36, 1), at(0.44, 1.02), at(0.5, 1.03)], TINT.glove, {});
    skin.loft([at(0.48, 0.9), at(0.62, 0.92), at(0.84, 0.86), at(0.95, 0.66), at(1, 0.3)], TINT.skin, { end: true });
  });

  const along = THUMB.along.clone();
  along.x *= sign;
  const base = THUMB.at.clone();
  base.x *= sign;
  base.add(new Vector3(x, wrist, 0));
  const u = new Vector3().crossVectors(along, AXIS_X).normalize();
  const v = new Vector3().crossVectors(along, u).normalize();
  const thumbRing = (t: number, radius: number): Ring => ({
    points: section(base.clone().addScaledVector(along, THUMB.length * t), u, v, radius, radius * 0.92, 8, 2.2),
    bone: Joint.thumb(side, 0),
    other: Joint.thumb(side, 1),
    share: smoothstep(0.4, 0.6, t),
  });
  skin.loft([thumbRing(-0.2, 0.0115), thumbRing(0.1, 0.0135), thumbRing(0.35, 0.0122), thumbRing(0.52, 0.0115)], TINT.glove, { start: true });
  skin.loft([thumbRing(0.5, 0.0102), thumbRing(0.7, 0.0105), thumbRing(0.92, 0.0082), thumbRing(1, 0.004)], TINT.skin, { end: true });
}

function addLeg(skin: SkinBuilder, side: number): void {
  const sign = sideSign(side);
  const x = REST.hip.x * sign;
  const knee = REST.hip.y - LIMB.thigh;
  const thigh = Joint.thigh(side);
  const shin = Joint.shin(side);
  const foot = Joint.foot(side);
  const toe = Joint.toe(side);
  const sides = 16;

  const rings: LimbRing[] = [
    [0.955, 0.06, 0.07, 0.004],
    [0.93, 0.086, 0.1, 0.004],
    [0.86, 0.089, 0.1, 0.002],
    [0.76, 0.082, 0.09, 0],
    [0.65, 0.073, 0.079, -0.002],
    [0.56, 0.067, 0.071, -0.003],
    [0.515, 0.065, 0.07, -0.005],
    [knee, 0.063, 0.069, -0.005],
    [0.465, 0.062, 0.067, -0.002],
    [0.41, 0.061, 0.066, 0.006],
    [0.33, 0.06, 0.066, 0.011],
    [0.24, 0.055, 0.06, 0.009],
    [0.16, 0.05, 0.055, 0.006],
    [0.108, 0.052, 0.058, 0.004],
    [0.106, 0.042, 0.047, 0.004],
  ];
  const outside = (column: number): boolean => Math.cos(((column + 1) / sides) * Math.PI * 2) * sign > 0.86;
  const cloth: RingColor = (_r, column) => (outside(column) ? TINT.stripe : TINT.trousers);
  skin.loft(
    rings.map(([y, rx, rz, z = 0]) => ({ points: flatRing(x, y, z, rx, rz, sides), ...bend(y, knee, 0.055, thigh, shin) })),
    cloth,
    { start: true, end: true },
  );
  addJoint(
    skin,
    x,
    [knee, 0.063, 0.069, -0.005],
    [
      { ring: [0.56, 0.067, 0.071, -0.003], bone: thigh },
      { ring: [0.42, 0.061, 0.066, 0.004], bone: shin },
    ],
    sides,
    cloth,
  );

  // Shoe, described from heel to toe.
  const slice = (z: number, half: number, low: number, high: number, power: number): Ring => ({
    points: section(new Vector3(x, (low + high) / 2, z), AXIS_X, AXIS_Y, half, (high - low) / 2, 12, power),
    bone: foot,
    other: toe,
    share: smoothstep(0.105, 0.145, -z),
  });
  skin.loft(
    [
      slice(0.08, 0.014, 0.004, 0.03, 4),
      slice(0.07, 0.029, 0, 0.031, 5),
      slice(0.04, 0.036, 0, 0.03, 5),
      slice(-0.01, 0.034, 0, 0.028, 5),
      slice(-0.06, 0.037, 0, 0.027, 5),
      slice(-0.11, 0.045, 0, 0.026, 5),
      slice(-0.15, 0.045, 0.001, 0.027, 5),
      slice(-0.18, 0.036, 0.004, 0.029, 5),
      slice(-0.198, 0.016, 0.01, 0.031, 4),
    ],
    TINT.sole,
  );
  const laces = (ring: number, column: number): boolean => ring >= 2 && ring <= 4 && column === 2;
  skin.loft(
    [
      slice(0.076, 0.016, 0.026, 0.085, 2.6),
      slice(0.062, 0.03, 0.024, 0.108, 2.6),
      slice(0.02, 0.0365, 0.024, 0.116, 2.8),
      slice(-0.025, 0.036, 0.024, 0.108, 2.7),
      slice(-0.065, 0.0365, 0.024, 0.088, 2.6),
      slice(-0.105, 0.0415, 0.022, 0.066, 2.6),
      slice(-0.145, 0.0415, 0.022, 0.053, 2.6),
      slice(-0.175, 0.033, 0.024, 0.046, 2.5),
      slice(-0.192, 0.014, 0.026, 0.04, 2.4),
    ],
    (ring, column) => (laces(ring, column) ? TINT.lace : ring === 0 ? TINT.sole : TINT.shoe),
  );
}

type TorsoRing = readonly [y: number, rx: number, rz: number, tint: number];

/** From the hips up to the chest, rounded off where the view begins. */
const TORSO: readonly TorsoRing[] = [
  [0.8, 0.05, 0.06, TINT.trousers],
  [0.85, 0.13, 0.1, TINT.trousers],
  [0.93, 0.16, 0.112, TINT.trousers],
  [0.985, 0.158, 0.11, TINT.trousers],
  [0.986, 0.168, 0.12, TINT.cuff],
  [1.003, 0.168, 0.12, TINT.jacket],
  [1.1, 0.162, 0.115, TINT.jacket],
  [1.2, 0.168, 0.117, TINT.jacket],
  [1.28, 0.17, 0.112, TINT.jacket],
  [1.33, 0.155, 0.098, TINT.jacket],
  [1.362, 0.12, 0.074, TINT.jacket],
  [1.378, 0.066, 0.042, TINT.jacket],
];

/** The rest of the way to the neck, for the shadow. */
const SHOULDERS: readonly TorsoRing[] = [
  [1.25, 0.14, 0.1, TINT.jacket],
  [1.3, 0.182, 0.118, TINT.jacket],
  [1.38, 0.178, 0.105, TINT.jacket],
  [1.43, 0.13, 0.085, TINT.jacket],
  [1.47, 0.062, 0.062, TINT.jacket],
];

function addTorso(skin: SkinBuilder, shape: readonly TorsoRing[]): void {
  const sides = 24;
  // Points sit half a step off the axes, so one column faces straight ahead.
  // It is split in three, which leaves a thin strip in the middle for a zip.
  const front = (sides * 3) / 4 - 1;
  skin.loft(
    shape.map(([y, rx, rz]) => {
      const points = flatRing(0, y, 0, rx, rz, sides, 2.4);
      const [a, b] = [points[front], points[front + 1]] as [Vector3, Vector3];
      points.splice(front + 1, 0, a.clone().lerp(b, 0.4), a.clone().lerp(b, 0.6));
      return { points, bone: Joint.hips, other: Joint.chest, share: smoothstep(0.96, 1.2, y) };
    }),
    (ring, column) => {
      const tint = (shape[ring] as TorsoRing)[3];
      return column === front + 1 && tint === TINT.jacket ? TINT.stripe : tint;
    },
  );
}

/** Limbs and lower torso: the parts a runner can see of themselves. */
export function createVisibleGeometry(): BufferGeometry {
  const skin = new SkinBuilder();
  for (const side of [0, 1]) {
    addArm(skin, side);
    addLeg(skin, side);
  }
  addTorso(skin, TORSO);
  return skin.build();
}

/** Shoulders, neck and head, which exist only to complete the shadow. */
export function createShadowGeometry(): BufferGeometry {
  const skin = new SkinBuilder();
  addTorso(skin, SHOULDERS);
  const head = (y: number, rx: number, rz: number, z = 0): Ring => ({ points: flatRing(0, y, z, rx, rz, 12), bone: Joint.head });
  skin.loft([head(1.44, 0.05, 0.055), head(1.54, 0.048, 0.056)], TINT.skin);
  skin.loft(
    [
      head(1.5, 0.03, 0.04, -0.03),
      head(1.54, 0.062, 0.078, -0.02),
      head(1.62, 0.076, 0.096),
      head(1.7, 0.078, 0.1, 0.006),
      head(1.76, 0.06, 0.08, 0.01),
      head(1.79, 0.02, 0.03, 0.01),
    ],
    TINT.skin,
  );
  // The hood, folded down behind the neck.
  skin.loft([head(1.38, 0.09, 0.05, 0.1), head(1.45, 0.11, 0.07, 0.09), head(1.5, 0.08, 0.05, 0.08)], TINT.jacket);
  return skin.build();
}
