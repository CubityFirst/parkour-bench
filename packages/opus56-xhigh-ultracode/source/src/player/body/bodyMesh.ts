import * as THREE from 'three';
import { lerp, smoothstep } from '../../util/math';
import { sideSign, SIDES, type Side } from './BodyPose';
import { BONE, FINGERS, JOINTS, THUMB } from './Rig';
import { evenAngles, oval, SkinBuilder, type OvalSpec, type Ring, type Weights } from './SkinBuilder';

/** The runner's outfit. Light trousers against white roofs, dark top, red where hands and feet work. */
const LOOK = {
  trousers: 0xc3c9cf,
  ribbing: 0x8b96a1,
  stripe: 0x2c4260,
  top: 0x24374f,
  yoke: 0xc9d2da,
  skin: 0xbf835f,
  nail: 0xd9a488,
  glove: 0xc91318,
  gloveTrim: 0x7f0c11,
  glovePad: 0x2a3038,
  shoe: 0xcf1218,
  shoeWhite: 0xeef0ee,
  outsole: 0x2b323b,
  sock: 0xe4e8ea,
  lining: 0x3a424d,
  steel: 0x9aa4ad,
  graphite: 0x2a313a,
} as const;

export interface BodyGeometry {
  /** Trousers and top. */
  cloth: THREE.BufferGeometry;
  /** Skin, gloves, shoes and the zip-line trolley. */
  gear: THREE.BufferGeometry;
  /** Coarse, slightly slimmer full body including the head; only ever drawn into the shadow map. */
  shadow: THREE.BufferGeometry;
}

/** Models the runner in the rest pose of the rig. */
export function buildBodyGeometry(rest: readonly THREE.Matrix4[]): BodyGeometry {
  const cloth = new SkinBuilder();
  const gear = new SkinBuilder();
  const shadow = new SkinBuilder();
  addTorso(cloth);
  addTrolley(gear);
  addTorsoShadow(shadow);
  for (const side of SIDES) {
    addTrouserLeg(cloth, side);
    addShoe(gear, side);
    addArm(cloth, gear, side);
    addHand(gear, side, rest);
    addLimbShadows(shadow, side);
  }
  return { cloth: cloth.build(), gear: gear.build(), shadow: shadow.build() };
}

// ------------------------------------------------------------------- helpers

/** Weight of two neighbouring bones at height y: all `lower` below `from`, all `upper` above `to`. */
function blend(y: number, from: number, to: number, lower: number, upper: number): Weights {
  const w = smoothstep(y, from, to);
  if (w <= 0) return [[lower, 1]];
  if (w >= 1) return [[upper, 1]];
  return [[lower, 1 - w], [upper, w]];
}

/** Parts are modelled for the right side; this moves them to their side of the body. */
function onSide(points: THREE.Vector3[], side: Side): THREE.Vector3[] {
  if (sideSign(side) < 0) for (const p of points) p.x = -p.x;
  return points;
}

/** Circular rings along a list of points. */
function tube(points: readonly THREE.Vector3[], radii: readonly number[], segments: number, weights: (i: number) => Weights): Ring[] {
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  const direction = new THREE.Vector3().subVectors(points[points.length - 1], points[0]).normalize();
  u.crossVectors(direction, Math.abs(direction.y) > 0.9 ? v.set(0, 0, 1) : v.set(0, 1, 0)).normalize();
  v.crossVectors(direction, u);
  return points.map((p, i) => ({
    points: evenAngles(segments).map((angle) =>
      p.clone().addScaledVector(u, Math.cos(angle) * radii[i]).addScaledVector(v, Math.sin(angle) * radii[i]),
    ),
    weights: weights(i),
  }));
}

// --------------------------------------------------------------------- torso

/** [y, half width, half depth front, half depth back, z offset] */
const TORSO: readonly (readonly [number, number, number, number, number])[] = [
  [0.835, 0.045, 0.05, 0.05, 0.01],
  [0.85, 0.105, 0.09, 0.09, 0.01],
  [0.885, 0.158, 0.106, 0.118, 0.01],
  [0.93, 0.17, 0.106, 0.122, 0.01],
  [0.975, 0.158, 0.1, 0.108, 0.006],
  [1.005, 0.146, 0.097, 0.096, 0.004],
  [1.03, 0.143, 0.098, 0.094, 0.004],
  [1.033, 0.15, 0.106, 0.1, 0.004],
  [1.08, 0.141, 0.1, 0.092, 0.004],
  [1.14, 0.139, 0.1, 0.092, 0.006],
  [1.2, 0.146, 0.106, 0.098, 0.008],
  [1.26, 0.155, 0.112, 0.106, 0.01],
  [1.32, 0.163, 0.112, 0.112, 0.012],
  [1.38, 0.165, 0.1, 0.11, 0.014],
  [1.425, 0.152, 0.08, 0.098, 0.018],
  [1.46, 0.105, 0.06, 0.078, 0.022],
  [1.482, 0.066, 0.05, 0.062, 0.022],
  [1.5, 0.056, 0.048, 0.054, 0.02],
];
const WAISTBAND_ROW = 5;
const TOP_ROW = 7;
const COLLAR_ROW = 15;

function torsoWeights(y: number): Weights {
  return blend(y, 1.0, 1.3, BONE.pelvis, BONE.chest);
}

function addTorso(cloth: SkinBuilder): void {
  const angles = evenAngles(28);
  const rings = TORSO.map(([y, rx, rz, rzBack, z]): Ring => ({
    points: oval({ x: 0, y, z, rx, rz, rzBack, power: 2.35 }, angles),
    weights: torsoWeights(y),
  }));
  cloth.loft(rings, {
    color: (row) => {
      if (row < WAISTBAND_ROW) return LOOK.trousers;
      if (row < TOP_ROW) return LOOK.ribbing;
      return row < COLLAR_ROW ? LOOK.top : LOOK.yoke;
    },
    // The top overhangs the waistband; the crotch lies between the legs.
    shade: (row) => (row < 2 ? 0.6 : row === TOP_ROW - 1 ? 0.6 : 1),
    capStart: true,
    capEnd: true,
  });
}

// ------------------------------------------------------------------ trousers

/** [y, half width, half depth front, half depth back, x offset, z offset] */
const LEG: readonly (readonly [number, number, number, number, number, number])[] = [
  [0.985, 0.07, 0.085, 0.095, 0.086, 0.006],
  [0.94, 0.086, 0.1, 0.112, 0.087, 0.004],
  [0.89, 0.093, 0.105, 0.115, 0.09, 0.002],
  [0.835, 0.093, 0.106, 0.108, 0.09, 0],
  [0.77, 0.09, 0.104, 0.1, 0.09, -0.004],
  [0.7, 0.086, 0.099, 0.092, 0.09, -0.004],
  [0.635, 0.082, 0.093, 0.085, 0.089, -0.003],
  [0.58, 0.079, 0.089, 0.081, 0.088, -0.002],
  [0.54, 0.078, 0.088, 0.079, 0.088, 0],
  [0.51, 0.078, 0.089, 0.077, 0.088, 0],
  [0.48, 0.077, 0.088, 0.077, 0.088, 0.001],
  [0.45, 0.076, 0.083, 0.081, 0.088, 0.003],
  [0.41, 0.076, 0.079, 0.086, 0.088, 0.006],
  [0.355, 0.075, 0.075, 0.089, 0.088, 0.008],
  [0.295, 0.072, 0.071, 0.084, 0.088, 0.008],
  [0.24, 0.069, 0.069, 0.077, 0.088, 0.007],
  [0.2, 0.068, 0.07, 0.075, 0.088, 0.006],
  [0.17, 0.065, 0.069, 0.073, 0.088, 0.006],
  [0.148, 0.055, 0.06, 0.063, 0.088, 0.006],
  [0.142, 0.05, 0.055, 0.057, 0.088, 0.006],
  [0.112, 0.048, 0.054, 0.056, 0.088, 0.006],
  [0.106, 0.043, 0.048, 0.05, 0.088, 0.006],
];
const CUFF_ROW = 18;
/** Columns of the leg loft; two narrow ones on the outside carry the side stripe. */
const LEG_ANGLES = (() => {
  const stripe = 0.17;
  const even = evenAngles(16).filter((a) => Math.abs(a - Math.PI / 2) > 0.1);
  return [...even, Math.PI / 2 - stripe, Math.PI / 2 + stripe].sort((a, b) => a - b);
})();
const STRIPE_COLUMN = LEG_ANGLES.findIndex((a, i) => a < Math.PI / 2 && LEG_ANGLES[i + 1] > Math.PI / 2);

function legWeights(side: Side, y: number): Weights {
  if (y > 0.7) return blend(y, 0.82, 0.99, BONE.thigh(side), BONE.pelvis);
  return blend(y, 0.425, 0.56, BONE.shin(side), BONE.thigh(side));
}

/** Soft folds: bunched above the cuff, gathered behind the knee, pulled from the hip. */
function fold(y: number, angle: number): number {
  const cuff = smoothstep(y, 0.15, 0.17) * (1 - smoothstep(y, 0.2, 0.32));
  const back = 0.5 - 0.5 * Math.cos(angle);
  const knee = Math.exp(-(((y - 0.49) / 0.09) ** 2)) * back;
  const hip = smoothstep(y, 0.68, 0.86) * (1 - back);
  return (
    cuff * 0.055 * Math.sin(y * 95 + 2.2 * Math.sin(angle + 0.6)) +
    knee * 0.05 * Math.sin(y * 105 + 1.4 * Math.cos(angle)) +
    hip * 0.03 * Math.sin(y * 38 + angle * 2) +
    0.012 * Math.sin(angle * 3 + y * 17)
  );
}

function addTrouserLeg(cloth: SkinBuilder, side: Side): void {
  const rings = LEG.map(([y, rx, rz, rzBack, x, z]): Ring => {
    const points = oval({ x, y, z, rx, rz, rzBack, power: 2.15 }, LEG_ANGLES);
    points.forEach((p, i) => {
      const swell = fold(y, LEG_ANGLES[i]);
      p.x += (p.x - x) * swell;
      p.z += (p.z - z) * swell;
    });
    return { points: onSide(points, side), weights: legWeights(side, y) };
  });
  cloth.loft(rings, {
    color: (row, column) => {
      if (row >= CUFF_ROW) return LOOK.ribbing;
      return column === STRIPE_COLUMN ? LOOK.stripe : LOOK.trousers;
    },
    shade: (row, column) => {
      const y = LEG[row][0];
      if (row === CUFF_ROW) return 0.72;
      if (row === LEG.length - 1) return 0.5;
      // Folds catch less skylight in their valleys.
      return 1 + Math.min(0, fold(y, LEG_ANGLES[column])) * 5;
    },
  });
}

// --------------------------------------------------------------------- shoes

/** Along the shoe from heel to toe: [z, half width, sole bottom, sole top, upper top] */
const SHOE: readonly (readonly [number, number, number, number, number])[] = [
  [0.077, 0.014, 0.024, 0.044, 0.062],
  [0.07, 0.027, 0.013, 0.04, 0.088],
  [0.052, 0.034, 0.005, 0.037, 0.106],
  [0.028, 0.0365, 0.002, 0.035, 0.108],
  [0.0, 0.037, 0.002, 0.033, 0.106],
  [-0.026, 0.0375, 0.002, 0.031, 0.1],
  [-0.05, 0.0395, 0.002, 0.029, 0.09],
  [-0.074, 0.0425, 0.001, 0.027, 0.078],
  [-0.098, 0.0455, 0.001, 0.026, 0.067],
  [-0.12, 0.047, 0.002, 0.0255, 0.0585],
  [-0.142, 0.0455, 0.005, 0.0255, 0.052],
  [-0.162, 0.04, 0.01, 0.026, 0.0465],
  [-0.178, 0.029, 0.017, 0.028, 0.041],
  [-0.187, 0.014, 0.024, 0.03, 0.035],
];
const DOME = 13;
const SOLE_PROFILE = [
  [0.86, 0], [1.0, 0.18], [1.08, 0.55], [1.05, 1], [-1.05, 1], [-1.08, 0.55], [-1.0, 0.18], [-0.86, 0],
] as const;

function footWeights(side: Side, z: number): Weights {
  const w = smoothstep(z, -0.142, -0.098);
  if (w <= 0) return [[BONE.toes(side), 1]];
  if (w >= 1) return [[BONE.foot(side), 1]];
  return [[BONE.toes(side), 1 - w], [BONE.foot(side), w]];
}

/** The shoe curves slightly inwards towards the big toe. */
function shoeCentre(z: number): number {
  return JOINTS.hip.x - 0.007 * smoothstep(-z, 0.05, 0.17);
}

function addShoe(gear: SkinBuilder, side: Side): void {
  const soles = SHOE.map(([z, width, bottom, top]): Ring => ({
    points: onSide(SOLE_PROFILE.map(([x, t]) => new THREE.Vector3(shoeCentre(z) + x * width, lerp(bottom, top, t), z)), side),
    weights: footWeights(side, z),
  }));
  gear.loft(soles, {
    color: (_, column) => (column === 7 || column === 0 || column === 6 ? LOOK.outsole : LOOK.shoeWhite),
    capStart: true,
    capEnd: true,
  });

  const uppers = SHOE.map(([z, width, , low, high]): Ring => {
    const points = Array.from({ length: DOME }, (_, i) => {
      const angle = (i / (DOME - 1)) * Math.PI;
      const c = Math.cos(angle);
      return new THREE.Vector3(
        shoeCentre(z) + Math.sign(c) * Math.abs(c) ** 0.62 * width * 0.99,
        low - 0.004 + (high - low + 0.004) * Math.sin(angle) ** 0.8,
        z,
      );
    });
    return { points: onSide(points, side), weights: footWeights(side, z) };
  });
  gear.loft(uppers, {
    color: (row, column) => {
      const flank = column <= 3 || column >= DOME - 5;
      if (row <= 1) return LOOK.shoeWhite;
      if (row >= 10) return column <= 1 || column >= DOME - 3 ? LOOK.outsole : LOOK.shoe;
      // One slanted white bar on each flank.
      const height = Math.min(column, DOME - 2 - column);
      if (flank && row === 7 - height) return LOOK.shoeWhite;
      return LOOK.shoe;
    },
    capStart: true,
    capEnd: true,
  });

  // Padded collar and the sock inside it.
  const collar: OvalSpec[] = [
    { x: JOINTS.hip.x, y: 0.088, z: 0.012, rx: 0.036, rz: 0.05 },
    { x: JOINTS.hip.x, y: 0.112, z: 0.014, rx: 0.0385, rz: 0.051 },
    { x: JOINTS.hip.x, y: 0.12, z: 0.015, rx: 0.036, rz: 0.048 },
    { x: JOINTS.hip.x, y: 0.112, z: 0.015, rx: 0.032, rz: 0.044 },
  ];
  gear.loft(
    collar.map((spec) => ({ points: onSide(oval(spec, evenAngles(12)), side), weights: [[BONE.foot(side), 1]] })),
    { color: (row) => (row === 0 ? LOOK.shoe : LOOK.lining) },
  );
  const sock: OvalSpec[] = [0.085, 0.115, 0.145, 0.165].map((y) => ({ x: JOINTS.hip.x, y, z: 0.012, rx: 0.031, rz: 0.04 }));
  gear.loft(
    sock.map((spec) => ({
      points: onSide(oval(spec, evenAngles(10)), side),
      weights: blend(spec.y, 0.09, 0.14, BONE.foot(side), BONE.shin(side)),
    })),
    { color: () => LOOK.sock },
  );

  for (const [z, y, width] of [[-0.036, 0.1, 0.019], [-0.053, 0.0925, 0.0205], [-0.07, 0.084, 0.022], [-0.087, 0.0765, 0.0235]]) {
    const path = [-1, -0.5, 0.5, 1].map(
      (t) => new THREE.Vector3(shoeCentre(z) + t * width, y - Math.abs(t) ** 2 * 0.011, z + t * 0.004),
    );
    gear.loft(
      tube(onSide(path, side), [0.0035, 0.0045, 0.0045, 0.0035], 5, () => footWeights(side, z)),
      { color: () => LOOK.shoeWhite, capStart: true, capEnd: true },
    );
  }
}

// ---------------------------------------------------------------------- arms

/** [y, half width (across the palm axis), half depth, z offset] */
const SLEEVE: readonly (readonly [number, number, number, number])[] = [
  [1.468, 0.022, 0.028, 0.008],
  [1.458, 0.044, 0.05, 0.008],
  [1.43, 0.058, 0.062, 0.006],
  [1.39, 0.06, 0.063, 0.003],
  [1.34, 0.056, 0.059, 0.001],
  [1.295, 0.054, 0.057, 0],
  [1.262, 0.055, 0.058, 0],
  [1.258, 0.047, 0.05, 0],
];
const BARE_ARM: readonly (readonly [number, number, number, number])[] = [
  [1.3, 0.043, 0.046, 0],
  [1.25, 0.042, 0.045, 0],
  [1.2, 0.039, 0.042, 0.001],
  [1.16, 0.036, 0.04, 0.003],
  [1.13, 0.036, 0.041, 0.004],
  [1.1, 0.0375, 0.042, 0.002],
  [1.06, 0.038, 0.042, -0.001],
  [1.01, 0.034, 0.038, -0.001],
  [0.96, 0.0285, 0.032, 0],
  [0.92, 0.0235, 0.0285, 0],
  [0.888, 0.021, 0.0275, 0],
  [0.87, 0.02, 0.0275, 0],
];

function armWeights(side: Side, y: number): Weights {
  if (y > 1.25) return blend(y, 1.37, 1.475, BONE.upperArm(side), BONE.chest);
  if (y > 1.07) return blend(y, 1.085, 1.18, BONE.forearm(side), BONE.upperArm(side));
  if (y > 0.9) return blend(y, 0.9, 1.05, BONE.wrist(side), BONE.forearm(side));
  return blend(y, 0.868, 0.892, BONE.hand(side), BONE.wrist(side));
}

function armRings(table: typeof SLEEVE, side: Side, segments: number): Ring[] {
  return table.map(([y, rx, rz, z]) => ({
    points: onSide(oval({ x: JOINTS.shoulder.x, y, z, rx, rz }, evenAngles(segments)), side),
    weights: armWeights(side, y),
  }));
}

function addArm(cloth: SkinBuilder, gear: SkinBuilder, side: Side): void {
  cloth.loft(armRings(SLEEVE, side, 14), {
    color: (row) => (row === 5 ? LOOK.yoke : LOOK.top),
    capStart: true,
  });
  gear.loft(armRings(BARE_ARM, side, 12), {
    color: () => LOOK.skin,
    // Contact shadow under the sleeve.
    shade: (row) => (row < 2 ? 0.62 : 1),
  });
}

// --------------------------------------------------------------------- hands

/** Palm from the wrist down: [y, half thickness, half width, z offset, squareness] */
const PALM: readonly (readonly [number, number, number, number, number])[] = [
  [0.028, 0.0235, 0.0305, 0, 2.2],
  [0.026, 0.0255, 0.0325, 0, 2.2],
  [0.004, 0.0255, 0.0325, 0, 2.3],
  [0.001, 0.0215, 0.0295, 0, 2.3],
  [-0.018, 0.0205, 0.0345, 0, 2.5],
  [-0.042, 0.0195, 0.0395, 0, 2.7],
  [-0.066, 0.0175, 0.0415, 0, 2.7],
  [-0.082, 0.0148, 0.0405, 0, 2.6],
  [-0.093, 0.011, 0.0375, 0, 2.4],
  [-0.099, 0.006, 0.032, 0, 2.2],
];

/** The wristband sits on the forearm, so a bent wrist does not push the skin through it. */
function bandWeights(y: number, side: Side): Ring['weights'] {
  if (y > 0.02) return [[BONE.wrist(side), 1]];
  if (y > 0.002) return [[BONE.wrist(side), 0.5], [BONE.hand(side), 0.5]];
  return [[BONE.hand(side), 1]];
}

function addHand(gear: SkinBuilder, side: Side, rest: readonly THREE.Matrix4[]): void {
  const angles = evenAngles(16);
  const rings = PALM.map(([y, rx, rz, z, power]): Ring => ({
    points: onSide(oval({ x: JOINTS.shoulder.x, y: JOINTS.wrist.y + y, z, rx, rz, power }, angles), side),
    weights: bandWeights(y, side),
  }));
  gear.loft(rings, {
    color: (row, column) => {
      if (row <= 2) return LOOK.glovePad;
      const angle = angles[column] + Math.PI / 16;
      return angle > Math.PI * 1.12 && angle < Math.PI * 1.88 ? LOOK.glovePad : LOOK.glove;
    },
    shade: (row) => (row === 3 ? 0.7 : 1),
    capStart: true,
    capEnd: true,
  });
  FINGERS.forEach((_, finger) => addFinger(gear, side, finger, rest));
}

function addFinger(gear: SkinBuilder, side: Side, finger: number, rest: readonly THREE.Matrix4[]): void {
  const { lengths, radius } = FINGERS[finger];
  const isThumb = finger === THUMB;
  const bone = (joint: number): number => BONE.finger(side, finger, joint);
  const [first, second, third] = lengths;
  const knuckle1 = first;
  const knuckle2 = first + second;
  const tip = knuckle2 + third;
  // [distance from the base joint, radius factor, bones]
  const base = isThumb ? 1.42 : 1.16;
  const rows: [number, number, Weights][] = [
    [isThumb ? -0.012 : -0.014, base * 0.92, [[BONE.hand(side), 1]]],
    [0, base, [[BONE.hand(side), 0.5], [bone(0), 0.5]]],
    [first * 0.4, isThumb ? 1.32 : 1, [[bone(0), 1]]],
    [first * 0.62, isThumb ? 1.16 : 0.98, [[bone(0), 1]]],
    [first * 0.66, isThumb ? 1.06 : 0.9, [[bone(0), 1]]],
    [knuckle1 - 0.003, 0.95, [[bone(0), 0.7], [bone(1), 0.3]]],
    [knuckle1 + 0.003, 0.95, [[bone(0), 0.3], [bone(1), 0.7]]],
    [knuckle1 + second * 0.5, 0.87, [[bone(1), 1]]],
    [knuckle2 - 0.003, 0.88, [[bone(1), 0.7], [bone(2), 0.3]]],
    [knuckle2 + 0.003, 0.87, [[bone(1), 0.3], [bone(2), 0.7]]],
    [knuckle2 + third * 0.5, 0.8, [[bone(2), 1]]],
    [tip - 0.004, 0.62, [[bone(2), 1]]],
    [tip, 0.3, [[bone(2), 1]]],
  ];
  const gloveRows = 4;
  const nailRow = 10;
  const angles = evenAngles(8);
  const frame = rest[bone(0)];
  // The back of the finger: +X on the right hand, -X on the left.
  const backColumn = sideSign(side) > 0 ? 2 : 6;
  gear.loft(
    rows.map(([distance, scale, weights]) => ({
      points: oval({ x: 0, y: -distance, z: 0, rx: radius * scale, rz: radius * scale }, angles).map((p) => p.applyMatrix4(frame)),
      weights,
    })),
    {
      color: (row, column) => {
        if (row === gloveRows - 1) return LOOK.gloveTrim;
        if (row < gloveRows) return LOOK.glove;
        const onBack = column === backColumn || column === backColumn - 1;
        return row === nailRow && onBack ? LOOK.nail : LOOK.skin;
      },
      shade: (row) => (row === 4 ? 0.7 : 1),
      capEnd: true,
    },
  );
}

// ------------------------------------------------------------------- trolley

/** Hand trolley for the cable: two wheels, side plates and a bar. Local -Z is the riding direction. */
export const TROLLEY_BAR = { drop: 0.14, grip: 0.18 } as const;

function addTrolley(gear: SkinBuilder): void {
  const weights: Weights = [[BONE.trolley, 1]];
  const rod = (from: [number, number, number], to: [number, number, number], radius: number, segments: number, color: number): void => {
    const path = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    gear.loft(tube(path, [radius, radius], segments, () => weights), { color: () => color, capStart: true, capEnd: true });
  };
  const { drop } = TROLLEY_BAR;
  for (const z of [-0.05, 0.05]) {
    rod([-0.03, 0.062, z], [0.03, 0.062, z], 0.03, 12, LOOK.steel);
    rod([-0.052, 0.062, z], [0.052, 0.062, z], 0.008, 6, LOOK.graphite);
  }
  for (const x of [-0.045, 0.045]) {
    rod([x, 0.062, -0.06], [x, 0.062, 0.06], 0.011, 6, LOOK.graphite);
    rod([x, 0.066, 0], [x, -drop, 0], 0.0095, 6, LOOK.graphite);
  }
  rod([-0.225, -drop, 0], [0.225, -drop, 0], 0.0125, 8, LOOK.graphite);
  for (const sign of [-1, 1]) rod([sign * 0.222, -drop, 0], [sign * 0.24, -drop, 0], 0.017, 8, LOOK.steel);
}

// -------------------------------------------------------------- shadow proxy

/** The proxy stays inside the visible body, otherwise it would shade its own surface. */
const SHADOW_SCALE = 0.86;
const anyColor = { color: () => 0xffffff, capStart: true, capEnd: true };

function addTorsoShadow(shadow: SkinBuilder): void {
  const angles = evenAngles(10);
  const torso = TORSO.filter((_, i) => i % 3 === 1 || i === TORSO.length - 1);
  shadow.loft(
    torso.map(([y, rx, rz, rzBack, z]) => ({
      points: oval({ x: 0, y, z, rx: rx * SHADOW_SCALE, rz: rz * SHADOW_SCALE, rzBack: rzBack * SHADOW_SCALE }, angles),
      weights: torsoWeights(y),
    })),
    anyColor,
  );
  const head: Weights = [[BONE.head, 1]];
  const skull: [number, number, number, number][] = [
    [1.535, 0.045, 0.05, 0.085], [1.575, 0.062, 0.085, 0.075], [1.64, 0.074, 0.098, 0.085], [1.71, 0.075, 0.098, 0.09], [1.76, 0.058, 0.078, 0.092], [1.785, 0.025, 0.035, 0.092],
  ];
  shadow.loft(skull.map(([y, rx, rz, z]) => ({ points: oval({ x: 0, y, z, rx: rx * 1.08, rz: rz * 1.08 }, evenAngles(8)), weights: head })), anyColor);
  const neck = [1.46, 1.5, 1.56].map((y) => new THREE.Vector3(0, y, 0.035));
  shadow.loft(tube(neck, [0.075, 0.07, 0.065], 6, (i) => (i === 2 ? head : [[BONE.chest, 1]])), anyColor);
  // Hair tied up at the back.
  const hair = [[1.75, 0.16], [1.765, 0.2], [1.735, 0.245], [1.67, 0.27], [1.6, 0.275]].map(([y, z]) => new THREE.Vector3(0, y, z));
  shadow.loft(tube(hair, [0.02, 0.034, 0.036, 0.028, 0.008], 6, () => head), anyColor);
}

function addLimbShadows(shadow: SkinBuilder, side: Side): void {
  const angles = evenAngles(8);
  const every = <T>(table: readonly T[], step: number): T[] => table.filter((_, i) => i % step === 0 || i === table.length - 1);
  shadow.loft(
    every(LEG, 2).map(([y, rx, rz, rzBack, x, z]) => ({
      points: onSide(oval({ x, y, z, rx: rx * SHADOW_SCALE, rz: rz * SHADOW_SCALE, rzBack: rzBack * SHADOW_SCALE }, angles), side),
      weights: legWeights(side, y),
    })),
    anyColor,
  );
  const arm = [...SLEEVE.slice(1, 5), ...BARE_ARM.slice(2)];
  shadow.loft(
    arm.map(([y, rx, rz, z]) => ({
      points: onSide(oval({ x: JOINTS.shoulder.x, y, z, rx: rx * SHADOW_SCALE, rz: rz * SHADOW_SCALE }, evenAngles(6)), side),
      weights: armWeights(side, y),
    })),
    anyColor,
  );
  const mitten: [number, number, number][] = [[0.02, 0.018, 0.024], [-0.04, 0.016, 0.034], [-0.09, 0.016, 0.036], [-0.135, 0.014, 0.03], [-0.15, 0.008, 0.02]];
  shadow.loft(
    mitten.map(([y, rx, rz]) => ({
      points: onSide(oval({ x: JOINTS.shoulder.x, y: JOINTS.wrist.y + y, z: 0, rx, rz }, evenAngles(6)), side),
      weights: [[BONE.hand(side), 1]],
    })),
    anyColor,
  );
  shadow.loft(
    every(SHOE, 3).map(([z, width, bottom, , top]) => {
      const w = width * SHADOW_SCALE;
      const x = shoeCentre(z);
      return {
        points: onSide([[w, bottom + 0.006], [w, top * 0.8], [0, top * 0.94], [-w, top * 0.8], [-w, bottom + 0.006]].map(([dx, y]) => new THREE.Vector3(x + dx, y, z)), side),
        weights: footWeights(side, z),
      };
    }),
    anyColor,
  );
}
