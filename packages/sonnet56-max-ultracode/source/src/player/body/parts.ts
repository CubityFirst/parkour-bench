/**
 * The shapes of the courier: graphite jacket with a thin reflective band, fingerless gloves, charcoal
 * running trousers and white sneakers on a vermilion sole. Everything is authored in bone space and
 * merged into two skinned geometries (cloth/skin and the reflective tape).
 */
import * as THREE from 'three';
import { MeshBuilder, type Ring } from './geometry.ts';

export const DIMS = {
  upperArm: 0.29,
  forearm: 0.265,
  thigh: 0.44,
  shin: 0.43,
  /** Ankle joint height above the underside of the sole. */
  ankle: 0.094,
  /** From the top of the chest down to the hip joints. */
  torso: 0.39,
  hipWidth: 0.095,
} as const;

/** Bone indices. Each arm block is: upper, forearm, hand, four fingers x two joints, thumb x two. */
export const BONES = {
  torso: 0,
  arm: [1, 14],
  leg: [27, 30],
  count: 33,
} as const;

export const ARM = { upper: 0, fore: 1, hand: 2, finger: 3, thumb: 11, thumbTip: 12 } as const;
export const LEG = { thigh: 0, shin: 1, foot: 2 } as const;

/** Knuckle positions and phalanx lengths for the right hand (the left hand mirrors X). Index finger first. */
export const FINGERS = [
  { x: 0.0295, z: 0.091, a: 0.04, b: 0.035, r: 0.0108 },
  { x: 0.0098, z: 0.094, a: 0.044, b: 0.038, r: 0.011 },
  { x: -0.01, z: 0.091, a: 0.041, b: 0.036, r: 0.0106 },
  { x: -0.0288, z: 0.085, a: 0.032, b: 0.03, r: 0.0094 },
] as const;

export const THUMB = {
  base: [0.029, -0.007, 0.024],
  direction: [0.66, -0.2, 0.72],
  back: [0.45, 0.89, 0.05],
  a: 0.04,
  b: 0.031,
} as const;

// Neutral to faintly warm darks: the sky light adds blue of its own, and graphite should stay graphite.
const C = {
  jacket: 0x656260,
  jacketPanel: 0x74716e,
  jacketDark: 0x464443,
  glove: 0x2a2726,
  glovePad: 0x43403f,
  skin: 0xc98d69,
  skinShade: 0xb47a5a,
  trouser: 0x4b4847,
  trouserPanel: 0x565352,
  trouserDark: 0x393737,
  shoe: 0xf6f4f1,
  shoeShade: 0xdfdcd8,
  shoeDark: 0x3d3b3e,
  lace: 0xb5b3b1,
  red: 0xe5341a,
  redDeep: 0xc4250f,
  bag: 0x565251,
} as const;

const ring = (z: number, rx: number, ry: number, color: number, extra: Partial<Ring> = {}): Ring => ({
  z,
  rx,
  ry,
  color,
  ...extra,
});

function upperArm(main: MeshBuilder, bone: number): void {
  main.loft(
    bone,
    [
      ring(-0.045, 0.02, 0.02, C.jacket),
      ring(-0.028, 0.042, 0.042, C.jacket),
      ring(0.0, 0.052, 0.05, C.jacket),
      ring(0.08, 0.048, 0.047, C.jacket, { wrinkle: 0.02 }),
      ring(0.17, 0.043, 0.043, C.jacket, { wrinkle: 0.035 }),
      ring(0.245, 0.0415, 0.0415, C.jacket, { wrinkle: 0.07 }),
      ring(0.29, 0.041, 0.042, C.jacket, { wrinkle: 0.04 }),
      ring(0.315, 0.027, 0.029, C.jacket),
    ],
    14,
  );
}

function forearm(main: MeshBuilder, band: MeshBuilder, bone: number): void {
  main.loft(
    bone,
    [
      ring(-0.028, 0.024, 0.025, C.jacket),
      ring(-0.012, 0.039, 0.041, C.jacket),
      ring(0.02, 0.0425, 0.043, C.jacket, { wrinkle: 0.06 }),
      ring(0.055, 0.0415, 0.041, C.jacket, { wrinkle: 0.075 }),
      ring(0.1, 0.039, 0.0372, C.jacket, { wrinkle: 0.03 }),
      ring(0.15, 0.0368, 0.0338, C.jacket),
      ring(0.198, 0.0342, 0.0298, C.jacket, { wrinkle: 0.035 }),
      ring(0.226, 0.0322, 0.027, C.jacket),
      // Elastic cuff.
      ring(0.226, 0.0356, 0.0302, C.jacketDark),
      ring(0.258, 0.0336, 0.027, C.jacketDark),
      ring(0.262, 0.028, 0.021, C.jacketDark),
    ],
    14,
  );
  // Reflective tape: one thin band around the sleeve, clear of the cuff.
  band.loft(
    bone,
    [
      ring(0.162, 0.0368, 0.0336, 0xffffff),
      ring(0.1635, 0.0382, 0.035, 0xffffff),
      ring(0.1765, 0.037, 0.0335, 0xffffff),
      ring(0.178, 0.0356, 0.032, 0xffffff),
    ],
    14,
  );
}

/** A right hand (thumb toward +X, back of the hand toward +Y, fingers along +Z). */
function hand(main: MeshBuilder, base: number, mirror: boolean): void {
  const palm = base + ARM.hand;
  // Glove cuff with a strap and a small vermilion pull tab.
  main.loft(
    palm,
    [
      ring(-0.022, 0.026, 0.019, C.glove),
      ring(-0.012, 0.0328, 0.0255, C.glove, { n: 2.4 }),
      ring(0.0, 0.0345, 0.0262, C.glove, { n: 2.6 }),
      ring(0.016, 0.0332, 0.0236, C.glove, { n: 2.8 }),
    ],
    14,
    { mirror },
  );
  main.loft(
    palm,
    [
      ring(-0.008, 0.0352, 0.0272, C.glovePad, { n: 2.6 }),
      ring(0.006, 0.0358, 0.0276, C.glovePad, { n: 2.6 }),
    ],
    14,
    { mirror },
  );
  main.box(palm, [-0.022, 0.0268, -0.001], [0.011, 0.004, 0.012], C.red, { mirror });
  // Palm: narrow at the wrist, broad and flat across the knuckles.
  main.loft(
    palm,
    [
      ring(0.008, 0.031, 0.022, C.glove, { n: 2.6 }),
      ring(0.034, 0.04, 0.022, C.glove, { n: 3 }),
      ring(0.064, 0.044, 0.019, C.glove, { n: 3.2 }),
      ring(0.087, 0.0435, 0.0155, C.glove, { n: 3.2 }),
      ring(0.097, 0.04, 0.0115, C.glove, { n: 3 }),
    ],
    16,
    { mirror },
  );
  // Padding across the knuckles.
  main.loft(
    palm,
    [
      ring(0.063, 0.026, 0.0035, C.glovePad, { cy: 0.0178, n: 3 }),
      ring(0.072, 0.036, 0.0055, C.glovePad, { cy: 0.0172, n: 3 }),
      ring(0.09, 0.035, 0.005, C.glovePad, { cy: 0.0128, n: 3 }),
      ring(0.095, 0.022, 0.003, C.glovePad, { cy: 0.0105, n: 3 }),
    ],
    12,
    { mirror },
  );
  // Fleshy heel of the thumb, under the glove.
  main.loft(
    palm,
    [
      ring(0.008, 0.012, 0.012, C.glove, { cx: 0.018, cy: -0.008 }),
      ring(0.03, 0.0185, 0.0165, C.glove, { cx: 0.028, cy: -0.008 }),
      ring(0.055, 0.012, 0.011, C.glove, { cx: 0.031, cy: -0.004 }),
    ],
    10,
    { mirror },
  );

  for (let i = 0; i < FINGERS.length; i++) {
    const f = FINGERS[i];
    const proximal = base + ARM.finger + i * 2;
    const cover = f.a * 0.52;
    main.loft(
      proximal,
      [
        ring(-0.008, f.r * 0.9, f.r * 0.85, C.glove, { n: 2.3 }),
        ring(cover, f.r * 1.04, f.r * 0.98, C.glove, { n: 2.3 }),
        ring(cover + 0.0025, f.r * 1.07, f.r * 1.0, C.glovePad, { n: 2.3 }),
        ring(cover + 0.0025, f.r * 0.9, f.r * 0.86, C.skin, { n: 2.2 }),
        ring(f.a, f.r * 0.9, f.r * 0.86, C.skin, { n: 2.2 }),
        ring(f.a + 0.005, f.r * 0.6, f.r * 0.6, C.skin),
      ],
      8,
      { mirror, capStart: false },
    );
    main.loft(
      proximal + 1,
      [
        ring(-0.005, f.r * 0.72, f.r * 0.72, C.skinShade),
        ring(0.003, f.r * 0.9, f.r * 0.84, C.skinShade, { n: 2.2 }),
        ring(f.b * 0.55, f.r * 0.8, f.r * 0.72, C.skin, { n: 2.2 }),
        ring(f.b - 0.006, f.r * 0.76, f.r * 0.66, C.skin, { n: 2.2 }),
        ring(f.b, f.r * 0.45, f.r * 0.4, C.skin),
      ],
      8,
      { mirror },
    );
  }

  // The thumb is round, so it needs no mirroring: the bones are mirrored instead.
  main.loft(
    base + ARM.thumb,
    [
      ring(-0.014, 0.0125, 0.012, C.glove),
      ring(0.008, 0.0156, 0.0146, C.glove),
      ring(0.028, 0.0132, 0.0128, C.glove),
      ring(0.03, 0.0137, 0.0132, C.glovePad),
      ring(0.03, 0.0112, 0.0108, C.skin),
      ring(THUMB.a, 0.0112, 0.0106, C.skin),
      ring(THUMB.a + 0.006, 0.007, 0.007, C.skin),
    ],
    9,
    { capStart: false },
  );
  main.loft(
    base + ARM.thumbTip,
    [
      ring(-0.005, 0.008, 0.008, C.skinShade),
      ring(0.004, 0.0112, 0.0102, C.skinShade),
      ring(0.018, 0.0102, 0.0086, C.skin),
      ring(THUMB.b - 0.005, 0.009, 0.0072, C.skin),
      ring(THUMB.b, 0.005, 0.004, C.skin),
    ],
    9,
  );
}

function thigh(main: MeshBuilder, bone: number): void {
  main.loft(
    bone,
    [
      ring(-0.045, 0.048, 0.048, C.trouser),
      ring(0.0, 0.087, 0.089, C.trouser),
      ring(0.1, 0.089, 0.091, C.trouser, { wrinkle: 0.02 }),
      ring(0.2, 0.081, 0.083, C.trouser),
      ring(0.3, 0.07, 0.073, C.trouser, { wrinkle: 0.025 }),
      ring(0.38, 0.064, 0.067, C.trouserPanel, { wrinkle: 0.06 }),
      ring(0.44, 0.061, 0.065, C.trouserPanel, { wrinkle: 0.02 }),
      ring(0.475, 0.038, 0.042, C.trouserPanel),
    ],
    14,
  );
}

function shin(main: MeshBuilder, bone: number): void {
  main.loft(
    bone,
    [
      ring(-0.035, 0.037, 0.041, C.trouserPanel),
      ring(0.0, 0.061, 0.066, C.trouserPanel),
      ring(0.055, 0.062, 0.065, C.trouserPanel, { wrinkle: 0.055 }),
      ring(0.1, 0.061, 0.064, C.trouser, { cy: -0.004, wrinkle: 0.02 }),
      ring(0.18, 0.059, 0.063, C.trouser, { cy: -0.007 }),
      ring(0.29, 0.048, 0.051, C.trouser, { cy: -0.003 }),
      ring(0.36, 0.044, 0.047, C.trouser, { wrinkle: 0.06 }),
      // Cuff gathered above the ankle.
      ring(0.375, 0.052, 0.055, C.trouserDark),
      ring(0.415, 0.048, 0.052, C.trouserDark),
      ring(0.424, 0.035, 0.038, C.trouserDark),
    ],
    14,
  );
}

const SHOE_SCALE = { x: 1.14, y: 1.1, z: 1.1 };

/** Ankle joint at the origin, toe toward +Z, sole underside at -DIMS.ankle. */
function sneaker(main: MeshBuilder, bone: number, mirror: boolean): void {
  const matrix = new THREE.Matrix4().makeScale(SHOE_SCALE.x, SHOE_SCALE.y, SHOE_SCALE.z);
  const size = { mirror, matrix };
  const bottom = -DIMS.ankle / SHOE_SCALE.y;
  const sole = (z: number, rx: number, top: number, lift: number, color: number): Ring =>
    ring(z, rx, (top - (bottom + lift)) / 2, color, { cy: (top + bottom + lift) / 2, n: 4 });
  main.loft(
    bone,
    [
      sole(-0.082, 0.03, -0.056, 0.012, C.red),
      sole(-0.068, 0.05, -0.05, 0.002, C.red),
      sole(-0.03, 0.055, -0.052, 0, C.red),
      sole(0.03, 0.05, -0.06, 0.004, C.red),
      sole(0.1, 0.058, -0.062, 0, C.red),
      sole(0.155, 0.054, -0.06, 0.001, C.red),
      sole(0.19, 0.04, -0.056, 0.008, C.red),
      sole(0.204, 0.018, -0.056, 0.016, C.red),
    ],
    16,
    size,
  );
  // Tread: a darker strip under the sole.
  main.box(bone, [0, bottom - 0.002, 0.11], [0.07, 0.006, 0.09], C.redDeep, size);
  main.box(bone, [0, bottom - 0.002, -0.04], [0.07, 0.006, 0.055], C.redDeep, size);

  const upper = (z: number, rx: number, top: number, color: number, n = 2.4): Ring => {
    const floor = -0.058;
    return ring(z, rx, (top - floor) / 2, color, { cy: (top + floor) / 2, n });
  };
  main.loft(
    bone,
    [
      upper(-0.074, 0.03, -0.006, C.shoe),
      upper(-0.06, 0.044, 0.024, C.shoe),
      upper(-0.02, 0.05, 0.022, C.shoe),
      upper(0.02, 0.0505, 0.026, C.shoe),
      upper(0.055, 0.0515, 0.006, C.shoe),
      upper(0.095, 0.053, -0.012, C.shoe),
      upper(0.135, 0.052, -0.026, C.shoe),
      upper(0.135, 0.0522, -0.0258, C.shoeShade),
      upper(0.17, 0.046, -0.033, C.shoeShade),
      upper(0.19, 0.03, -0.043, C.shoeShade),
    ],
    18,
    size,
  );
  // Padded collar around the opening.
  main.loft(
    bone,
    [
      ring(-0.056, 0.036, 0.007, C.shoeDark, { cy: 0.023 }),
      ring(-0.03, 0.047, 0.012, C.shoeDark, { cy: 0.022 }),
      ring(0.02, 0.043, 0.012, C.shoeDark, { cy: 0.022 }),
      ring(0.036, 0.028, 0.006, C.shoeDark, { cy: 0.02 }),
    ],
    12,
    size,
  );
  // Laces over the tongue.
  for (let i = 0; i < 4; i++) {
    const z = 0.048 + i * 0.022;
    const y = [0.0125, 0.0015, -0.0072, -0.016][i];
    main.box(bone, [0, y, z], [0.05, 0.006, 0.009], C.lace, size);
  }
  // Heel tab and a swept flash along the outer side.
  main.box(bone, [0, -0.013, -0.0725], [0.022, 0.026, 0.008], C.red, size);
  for (const side of [-1, 1]) {
    main.box(bone, [side * 0.0505, -0.033, 0.006], [0.004, 0.012, 0.062], C.shoeDark, size);
    main.box(bone, [side * 0.05, -0.022, -0.036], [0.004, 0.026, 0.03], C.red, size);
  }
}

/** Jacket, waist and courier gear. Origin at the top of the chest, +Y up, +Z forward, +X the runner's left. */
function torso(main: MeshBuilder): void {
  const bone = BONES.torso;
  // Lofts run along +Z; this turns them to run down the spine with the ring "height" facing forward.
  const down = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  const body = (y: number, rx: number, rz: number, color: number, extra: Partial<Ring> = {}): Ring =>
    ring(y, rx, rz, color, { n: 2.6, ...extra });
  main.loft(
    bone,
    [
      body(-0.03, 0.07, 0.045, C.jacketDark),
      body(0.0, 0.15, 0.072, C.jacket),
      body(0.055, 0.184, 0.092, C.jacket),
      body(0.13, 0.158, 0.098, C.jacket, { wrinkle: 0.025 }),
      body(0.22, 0.135, 0.087, C.jacket, { wrinkle: 0.04 }),
      body(0.29, 0.133, 0.087, C.jacket, { wrinkle: 0.05 }),
      // Hem.
      body(0.3, 0.14, 0.094, C.jacketDark),
      body(0.33, 0.138, 0.092, C.jacketDark),
      body(0.332, 0.122, 0.08, C.trouserDark),
      body(0.35, 0.125, 0.082, C.trouser),
      body(0.4, 0.14, 0.092, C.trouser),
      body(0.45, 0.1, 0.07, C.trouser),
    ],
    18,
    { matrix: down },
  );
  // Zip and a chest panel.
  main.box(bone, [0, -0.15, 0.0975], [0.006, 0.23, 0.004], C.glovePad);
  main.box(bone, [0.07, -0.1, 0.092], [0.07, 0.05, 0.006], C.jacketPanel);
  main.box(bone, [-0.07, -0.1, 0.092], [0.07, 0.05, 0.006], C.jacketPanel);

  // Vermilion sling strap from the left shoulder to the right hip.
  const from = new THREE.Vector3(0.115, -0.01, 0.08);
  const to = new THREE.Vector3(-0.125, -0.315, 0.088);
  const strap = new THREE.Matrix4();
  const along = to.clone().sub(from);
  const length = along.length();
  along.normalize();
  const out = new THREE.Vector3(0, 0, 1).addScaledVector(along, -along.z).normalize();
  const across = out.clone().cross(along);
  strap.makeBasis(across, out, along).setPosition(from);
  main.loft(
    bone,
    [
      ring(0, 0.017, 0.006, C.red, { n: 4, cy: 0.004 }),
      ring(length * 0.33, 0.018, 0.0065, C.red, { n: 4, cy: 0.022 }),
      ring(length * 0.66, 0.018, 0.0065, C.red, { n: 4, cy: 0.018 }),
      ring(length, 0.017, 0.006, C.redDeep, { n: 4, cy: 0.008 }),
    ],
    8,
    { matrix: strap },
  );
  // The parcel pouch riding on the right hip.
  const pouch = new THREE.Matrix4().makeRotationY(-0.35).setPosition(-0.142, -0.37, 0.028);
  main.loft(
    bone,
    [
      ring(-0.052, 0.028, 0.05, C.bag, { n: 4 }),
      ring(-0.035, 0.044, 0.066, C.bag, { n: 4 }),
      ring(0.035, 0.044, 0.066, C.bag, { n: 4 }),
      ring(0.052, 0.028, 0.05, C.bag, { n: 4 }),
    ],
    14,
    { matrix: pouch },
  );
  main.box(bone, [-0.188, -0.352, 0.042], [0.008, 0.042, 0.05], C.red);
}

export function buildBodyGeometry(): { main: THREE.BufferGeometry; band: THREE.BufferGeometry } {
  const main = new MeshBuilder();
  const band = new MeshBuilder();
  torso(main);
  for (let side = 0; side < 2; side++) {
    const arm = BONES.arm[side];
    const leg = BONES.leg[side];
    upperArm(main, arm + ARM.upper);
    forearm(main, band, arm + ARM.fore);
    hand(main, arm, side === 0);
    thigh(main, leg + LEG.thigh);
    shin(main, leg + LEG.shin);
    sneaker(main, leg + LEG.foot, side === 0);
  }
  return { main: main.build(), band: band.build() };
}
