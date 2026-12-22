import { Vector3, type BufferGeometry } from 'three';
import { BONE, HANDLE_DROP, JOINT, LENGTH, SIDES } from './anatomy';
import { SkinBuilder, type LoftOptions, type Ring, type Weights } from './SkinBuilder';

const JACKET = 0xb9c3cd;
const SEAM = 0x3a4651;
const RED = 0xe3121a;
const GLOVE = 0x252d35;
const SKIN = 0xb98462;
const TROUSERS = 0xe9e6df;
const RUBBER = 0xf0f1f2;
const TREAD = 0x9aa3ab;

const WRIST = JOINT.wrist[1];
const KNUCKLES = JOINT.knuckles[1];
const FINGER_MIDDLE = JOINT.fingerMiddle[1];
const ANKLE = JOINT.ankle[1];
const SOLE = ANKLE - LENGTH.ankle;

/** The whole body from the neck down, and the handle it rides cables with, as one skinned mesh. */
export function buildBodyGeometry(): BufferGeometry {
  const skin = new SkinBuilder();
  addTorso(skin);
  addHandle(skin);
  for (const [index, side] of SIDES.entries()) {
    skin.side = side;
    addArm(skin, index);
    addFingers(skin, index);
    addThumb(skin, index);
    addLeg(skin, index);
    addShoe(skin, index);
  }
  return skin.build();
}

/** Share of the lower bone at height `y` around a joint whose cloth or skin gives over `reach` metres either way. */
function below(y: number, joint: number, reach: number): number {
  const t = Math.min(1, Math.max(0, (joint + reach - y) / (2 * reach)));
  return t * t * (3 - 2 * t);
}

function addTorso(skin: SkinBuilder): void {
  const weightsAt = (y: number): Weights => {
    const chest = 1 - below(y, 0.17, 0.13);
    return [[BONE.pelvis, 1 - chest], [BONE.chest, chest]];
  };
  // Looking straight down shows the collar from above, where the neck would be: dark, and closed.
  const neck: Ring[] = [
    { y: 0.532, rx: 0, rz: 0, z: 0.004, color: SEAM, shade: 0.3 },
    { y: 0.546, rx: 0.055, rz: 0.057, z: 0.004, shade: 0.4 },
  ];
  const rings: Ring[] = [
    { y: 0.548, rx: 0.058, rz: 0.06, z: 0.004, color: SEAM, shade: 0.8 },
    { y: 0.515, rx: 0.074, rz: 0.076, z: 0.004, color: JACKET },
    { y: 0.485, rx: 0.115, rz: 0.088, z: 0.004 },
    { y: 0.455, rx: 0.16, rz: 0.1, square: 2.4 },
    { y: 0.4, rx: 0.176, rz: 0.114, z: -0.004, square: 2.4 },
    { y: 0.33, rx: 0.17, rz: 0.121, z: -0.006, square: 2.4 },
    { y: 0.24, rx: 0.158, rz: 0.116, square: 2.4 },
    { y: 0.15, rx: 0.152, rz: 0.113, square: 2.4 },
    { y: 0.075, rx: 0.16, rz: 0.121, square: 2.4 },
    { y: 0.045, rx: 0.163, rz: 0.125, color: SEAM, square: 2.4 },
    { y: 0.022, rx: 0.162, rz: 0.124, color: TROUSERS, shade: 0.7, square: 2.4 },
    { y: -0.02, rx: 0.16, rz: 0.12, square: 2.4 },
    { y: -0.075, rx: 0.128, rz: 0.105, shade: 0.75, square: 2.4 },
    { y: -0.125, rx: 0.062, rz: 0.078, shade: 0.55 },
  ];
  const options: LoftOptions = { sides: 16, cap: true };
  skin.loft([...neck, ...rings], weightsAt, options);
  // The zip.
  skin.stripe(rings.slice(1, 10), weightsAt, options, -Math.PI / 2, 0.05, SEAM);
}

/** Shoulder to knuckles in one piece, so that nothing opens up when the wrist bends. */
function addArm(skin: SkinBuilder, index: number): void {
  const elbow = JOINT.elbow[1];
  const weightsAt = (y: number): Weights => {
    const forearm = below(y, elbow, 0.045);
    const cuff = Math.min(1, Math.max(0, (elbow - 0.03 - y) / (elbow - 0.03 - WRIST)));
    const hand = below(y, WRIST, 0.014);
    return [
      [BONE.upperArm + index, 1 - forearm],
      [BONE.forearm + index, forearm * (1 - cuff)],
      [BONE.cuff + index, forearm * cuff * (1 - hand)],
      [BONE.hand + index, hand],
    ];
  };
  const rings: Ring[] = [
    // Closed at the top, because an arm held out to the side shows the inside of the shoulder.
    { y: 0.068, rx: 0, rz: 0, color: JACKET },
    { y: 0.062, rx: 0.022, rz: 0.03 },
    { y: 0.045, rx: 0.052, rz: 0.057 },
    { y: 0.0, rx: 0.064, rz: 0.068 },
    { y: -0.07, rx: 0.06, rz: 0.063 },
    { y: -0.15, rx: 0.053, rz: 0.055 },
    { y: -0.215, rx: 0.048, rz: 0.05 },
    { y: -0.25, rx: 0.05, rz: 0.053, z: 0.002 },
    { y: elbow, rx: 0.046, rz: 0.053, z: 0.005 },
    { y: -0.318, rx: 0.05, rz: 0.053, z: 0.002 },
    { y: -0.36, rx: 0.049, rz: 0.049 },
    { y: -0.425, rx: 0.044, rz: 0.043 },
    { y: -0.472, rx: 0.039, rz: 0.037 },
    { y: -0.496, rx: 0.041, rz: 0.038 },
    { y: -0.506, rx: 0.036, rz: 0.032, color: RED },
    { y: -0.523, rx: 0.034, rz: 0.028, color: GLOVE, shade: 0.75 },
    { y: WRIST, rx: 0.0305, rz: 0.021 },
    { y: WRIST - 0.014, rx: 0.0325, rz: 0.0192, square: 2.3 },
    { y: WRIST - 0.034, rx: 0.038, rz: 0.018, z: -0.002, square: 2.7 },
    { y: WRIST - 0.062, rx: 0.042, rz: 0.0165, z: -0.002, square: 2.9 },
    { y: KNUCKLES + 0.006, rx: 0.042, rz: 0.0145, square: 2.9 },
    { y: KNUCKLES - 0.004, rx: 0.039, rz: 0.011, square: 2.9 },
  ];
  const options: LoftOptions = {
    sides: 12,
    cap: true,
    fold: (angle, y) => {
      if (y < -0.5) return 1;
      // Cloth bunches in the crook of the elbow.
      const bunch = Math.exp(-(((y - elbow) / 0.05) ** 2));
      return 1 + 0.018 * Math.sin(3 * angle + y * 55) + 0.03 * bunch * Math.sin(2 * angle - y * 120);
    },
  };
  skin.loft(rings, weightsAt, options);
  skin.stripe(rings.slice(2, 15), weightsAt, options, 0, 0.13, SEAM);
}

function addFingers(skin: SkinBuilder, index: number): void {
  // x across the knuckles from the index finger to the little one, length and thickness.
  const fingers = [[0.0305, 0.078, 0.0092], [0.0102, 0.087, 0.0095], [-0.0102, 0.081, 0.0091], [-0.0296, 0.064, 0.0081]] as const;
  for (const [i, [x, length, radius]] of fingers.entries()) {
    const base = (i < 2 ? BONE.fingers : BONE.outerFingers) + index;
    const tip = (i < 2 ? BONE.fingertips : BONE.outerFingertips) + index;
    const weightsAt = (y: number): Weights => {
      const past = below(y, FINGER_MIDDLE, 0.007);
      const free = below(y, KNUCKLES, 0.008);
      return [[BONE.hand + index, 1 - free], [base, free * (1 - past)], [tip, free * past]];
    };
    const end = KNUCKLES - length;
    skin.loft([
      { x, y: KNUCKLES + 0.012, rx: radius, rz: radius * 1.12, color: GLOVE },
      { x, y: KNUCKLES - 0.008, rx: radius * 1.06, rz: radius * 1.1 },
      { x, y: KNUCKLES - 0.024, rx: radius * 1.05, rz: radius * 1.05, color: SKIN, shade: 0.85 },
      { x, y: FINGER_MIDDLE + 0.007, rx: radius * 0.96, rz: radius * 0.98 },
      { x, y: FINGER_MIDDLE - 0.002, rx: radius, rz: radius * 1.02 },
      { x, y: FINGER_MIDDLE - 0.012, rx: radius * 0.93, rz: radius * 0.92 },
      { x, y: end + 0.012, rx: radius * 0.86, rz: radius * 0.82, z: -0.002 },
      { x, y: end + 0.003, rx: radius * 0.62, rz: radius * 0.58, z: -0.003 },
    ], weightsAt, { sides: 7, cap: true });
  }
}

/** The thumb leans out from the hand, so its rings follow the line through its joints. */
function addThumb(skin: SkinBuilder, index: number): void {
  const [ax, ay, az] = JOINT.thumb;
  const [bx, by, bz] = JOINT.thumbMiddle;
  const at = (t: number): [number, number, number] => [ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t];
  const rings = ([
    [-0.45, 0.0105, GLOVE], [0.1, 0.0158, undefined], [0.55, 0.0132, undefined], [0.86, 0.0112, SKIN],
    [1.02, 0.0112, undefined], [1.35, 0.0102, undefined], [1.62, 0.0084, undefined], [1.74, 0.005, undefined],
  ] as const).map(([t, radius, color]): Ring => {
    const [x, y, z] = at(t);
    return { x, y, z, rx: radius * 1.25, rz: radius, color };
  });
  const weightsAt = (y: number): Weights => {
    const free = below(y, ay - 0.004, 0.012);
    const past = below(y, by, 0.007);
    return [[BONE.hand + index, 1 - free], [BONE.thumb + index, free * (1 - past)], [BONE.thumbTip + index, free * past]];
  };
  skin.loft(rings, weightsAt, { sides: 7, cap: true });
}

function addLeg(skin: SkinBuilder, index: number): void {
  const knee = JOINT.knee[1];
  const weightsAt = (y: number): Weights => {
    const shin = below(y, knee, 0.06);
    // The top of the leg gives with the hips, so no gap opens in a high step.
    const hips = Math.min(0.55, Math.max(0, (y + 0.07) / 0.16));
    return [[BONE.pelvis, hips], [BONE.thigh + index, (1 - hips) * (1 - shin)], [BONE.shin + index, shin]];
  };
  const rings: Ring[] = [
    { y: 0.06, rx: 0.06, rz: 0.085, x: -0.002, color: TROUSERS, shade: 0.7 },
    { y: 0.01, rx: 0.086, rz: 0.11, shade: 0.85 },
    { y: -0.06, rx: 0.093, rz: 0.108 },
    { y: -0.16, rx: 0.088, rz: 0.1 },
    { y: -0.27, rx: 0.079, rz: 0.089 },
    { y: -0.36, rx: 0.071, rz: 0.08, z: -0.003 },
    { y: -0.41, rx: 0.069, rz: 0.078, z: -0.006 },
    { y: knee, rx: 0.067, rz: 0.077, z: -0.007 },
    { y: -0.49, rx: 0.067, rz: 0.074, z: -0.003 },
    { y: -0.56, rx: 0.069, rz: 0.075, z: 0.006 },
    { y: -0.64, rx: 0.067, rz: 0.073, z: 0.01 },
    { y: -0.72, rx: 0.061, rz: 0.066, z: 0.007 },
    { y: -0.785, rx: 0.058, rz: 0.062, z: 0.003 },
    { y: -0.815, rx: 0.061, rz: 0.065, z: 0.002 },
    { y: -0.835, rx: 0.05, rz: 0.054, z: 0.002, shade: 0.8, color: SEAM },
    { y: -0.856, rx: 0.047, rz: 0.051, z: 0.002, shade: 0.8 },
  ];
  const fold = (angle: number, y: number): number => {
    // Cloth bunches behind the knee and above the cuff.
    const bunch = Math.exp(-(((y - knee) / 0.11) ** 2)) + Math.exp(-(((y + 0.79) / 0.07) ** 2));
    return 1 + 0.012 * Math.sin(2 * angle + y * 23) + 0.026 * bunch * Math.sin(3 * angle - y * 62);
  };
  const options: LoftOptions = { sides: 14, fold };
  skin.loft(rings, weightsAt, options);
  skin.stripe(rings.slice(1, 14), weightsAt, options, 0, 0.055, TREAD);
}

/** A crossbar with two grips, slung from a sleeve that runs along the cable. */
function addHandle(skin: SkinBuilder): void {
  const weights: Weights = [[BONE.handle, 1]];
  const rod = (from: readonly [number, number, number], to: readonly [number, number, number], radius: number, color: number) =>
    skin.rod(new Vector3(...from), new Vector3(...to), radius, 10, color, weights);
  rod([-0.18, 0, 0], [0.18, 0, 0], 0.011, SEAM);
  rod([0, HANDLE_DROP, -0.075], [0, HANDLE_DROP, 0.075], 0.046, SEAM);
  for (const side of SIDES) {
    rod([side * 0.055, 0, 0], [side * 0.17, 0, 0], 0.0155, GLOVE);
    rod([side * 0.04, 0, 0], [side * 0.025, HANDLE_DROP - 0.03, 0], 0.009, SEAM);
  }
}

/** One slice across the shoe: how far along, half its width and the height of the upper above the sole. */
type Slice = readonly [z: number, half: number, top: number];

function addShoe(skin: SkinBuilder, index: number): void {
  const slices: readonly Slice[] = [
    [0.073, 0.014, 0.062], [0.064, 0.027, 0.103], [0.036, 0.036, 0.117], [0.0, 0.0385, 0.112], [-0.036, 0.0395, 0.092],
    [-0.072, 0.042, 0.073], [-0.108, 0.0455, 0.061], [-0.142, 0.0465, 0.053], [-0.17, 0.0415, 0.047], [-0.19, 0.03, 0.041], [-0.203, 0.013, 0.034],
  ];
  const weightsAt = (z: number): Weights => {
    const toes = Math.min(1, Math.max(0, (-z - LENGTH.ball + 0.022) / 0.044));
    return [[BONE.foot + index, 1 - toes], [BONE.toes + index, toes]];
  };
  /** The sole curves up a little at the toe and the heel. */
  const rocker = (z: number) => 0.016 * Math.max(0, (-z - 0.135) / 0.07) ** 2 + 0.006 * Math.max(0, (z - 0.03) / 0.045) ** 2;
  const soleTop = 0.03;

  // The upper: an arch over each slice.
  const arch = 9;
  const strip = (from: number, to: number, first: number, last: number, color: number, lift: number) => {
    let previous: number[] | null = null;
    for (const [z, half, top] of slices.slice(from, to + 1)) {
      const points: number[] = [];
      for (let i = first; i <= last; i++) {
        const angle = (i / (arch - 1)) * Math.PI;
        const height = soleTop - 0.006 + (top - soleTop + 0.006) * Math.sin(angle) ** 0.75;
        const bulge = Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.7;
        points.push(skin.point(bulge * (half - 0.002 + lift), SOLE + height + rocker(z) + lift, z, color, weightsAt(z)));
      }
      if (previous) for (let i = 0; i + 1 < points.length; i++) skin.quad(previous[i]!, points[i]!, points[i + 1]!, previous[i + 1]!);
      previous = points;
    }
  };
  strip(0, slices.length - 1, 0, arch - 1, RED, 0);
  // A dark heel counter and lacing panel laid over the red.
  strip(0, 2, 0, arch - 1, GLOVE, 0.0012);
  strip(3, 7, 3, 5, GLOVE, 0.0015);

  // Pale rubber all round, and the tread underneath.
  let previous: number[] | null = null;
  let tread: number[] | null = null;
  for (const [z, half] of slices) {
    const weights = weightsAt(z);
    const y = SOLE + rocker(z);
    const wide = half + 0.004;
    const ring = [
      skin.point(wide - 0.004, y + soleTop, z, RUBBER, weights), skin.point(wide, y + soleTop * 0.55, z, RUBBER, weights), skin.point(wide - 0.003, y, z, RUBBER, weights),
      skin.point(-wide + 0.003, y, z, RUBBER, weights), skin.point(-wide, y + soleTop * 0.55, z, RUBBER, weights), skin.point(-wide + 0.004, y + soleTop, z, RUBBER, weights),
    ];
    const under = [skin.point(wide - 0.003, y, z, TREAD, weights), skin.point(-wide + 0.003, y, z, TREAD, weights)];
    if (previous && tread) {
      for (const [a, b] of [[0, 1], [1, 2], [3, 4], [4, 5]] as const) skin.quad(previous[a]!, previous[b]!, ring[b]!, ring[a]!);
      skin.quad(tread[0]!, tread[1]!, under[1]!, under[0]!);
    } else {
      skin.quad(ring[5]!, ring[4]!, ring[1]!, ring[0]!);
      skin.quad(ring[4]!, ring[3]!, ring[2]!, ring[1]!);
    }
    previous = ring;
    tread = under;
  }
  if (previous) {
    skin.quad(previous[0]!, previous[1]!, previous[4]!, previous[5]!);
    skin.quad(previous[1]!, previous[2]!, previous[3]!, previous[4]!);
  }
}
