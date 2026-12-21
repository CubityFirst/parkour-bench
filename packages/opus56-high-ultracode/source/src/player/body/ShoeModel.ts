import * as THREE from 'three';
import { smoothMax, smoothMin, taperedCapsule } from './SkinnedGeometryBuilder.ts';
import type { Field, Point, SkinnedGeometryBuilder, SkinWeights } from './SkinnedGeometryBuilder.ts';

/** A right running shoe: ankle joint at the origin, toes along -z, sole at y = -ANKLE_HEIGHT, big toe on the -x side. */
export const ANKLE_HEIGHT = 0.088;
/** Where the foot bends. */
export const BALL_Z = -0.112;

const RED = new THREE.Color(0xd3130f);
const BLACK = new THREE.Color(0x1d2025);
const MIDSOLE = new THREE.Color(0xe6e8ea);
const OUTSOLE = new THREE.Color(0x2a2e34);
const LACE = new THREE.Color(0xeceeef);

const clamp = THREE.MathUtils.clamp;
const smoothstep = THREE.MathUtils.smoothstep;

/** Footprint of the shoe seen from above, negative inside. */
function footprint(x: number, z: number): number {
  const heel = taperedCapsule(x, 0, z, [0.003, 0, 0.034], [0.004, 0, -0.045], 0.0325, 0.0305);
  const waist = taperedCapsule(x, 0, z, [0.004, 0, -0.040], [0.001, 0, -0.108], 0.0310, 0.0440);
  const toes = taperedCapsule(x, 0, z, [0.001, 0, -0.112], [-0.007, 0, -0.156], 0.0440, 0.0350);
  return smoothMin(smoothMin(heel, waist, 0.02), toes, 0.012);
}

/** Height above the ground of the shoe's underside: the toe curls up slightly. */
const toeSpring = (z: number) => (z < -0.115 ? (z + 0.115) ** 2 * 1.9 : 0);
const midsoleTop = (z: number) => -ANKLE_HEIGHT + 0.0235 + 0.0095 * smoothstep(z, -0.09, 0.02) + toeSpring(z);

function slab(x: number, y: number, z: number, bottom: number, top: number, inset: number, round: number): number {
  const sideways = footprint(x, z) + inset + round;
  const vertical = Math.max(bottom - y, y - top) + round;
  return Math.hypot(Math.max(sideways, 0), Math.max(vertical, 0)) + Math.min(Math.max(sideways, vertical), 0) - round;
}

const outsole: Field = (x, y, z) => {
  const ground = -ANKLE_HEIGHT + toeSpring(z);
  return slab(x, y, z, ground, ground + 0.010, 0.0008, 0.002);
};

const midsole: Field = (x, y, z) => {
  const ground = -ANKLE_HEIGHT + toeSpring(z);
  // A shallow groove around the middle catches the light like a moulded foam sole.
  const groove = 0.0012 * Math.exp(-(((y - ground - 0.0165) / 0.0022) ** 2));
  return slab(x, y, z, ground + 0.0075, midsoleTop(z), groove, 0.005);
};

const lastBones: { a: Point; b: Point; ra: number; rb: number }[] = [
  { a: [0.003, -0.050, 0.032], b: [0.003, -0.014, 0.026], ra: 0.0305, rb: 0.0325 },
  { a: [0.003, -0.018, 0.012], b: [0.002, -0.040, -0.052], ra: 0.0345, rb: 0.0315 },
  { a: [0.002, -0.040, -0.052], b: [-0.002, -0.057, -0.112], ra: 0.0315, rb: 0.0270 },
  { a: [-0.016, -0.060, -0.104], b: [-0.013, -0.062, -0.158], ra: 0.0285, rb: 0.0265 },
  { a: [0.019, -0.061, -0.098], b: [0.006, -0.063, -0.152], ra: 0.0275, rb: 0.0265 },
];

/** The upper without panels, clipped to the sole and open at the ankle. */
const upper: Field = (x, y, z) => {
  let shape = 1;
  for (const bone of lastBones) shape = smoothMin(shape, taperedCapsule(x, y, z, bone.a, bone.b, bone.ra, bone.rb), 0.014);
  shape = smoothMax(shape, footprint(x, z) + 0.0026, 0.006);
  shape = Math.max(shape, midsoleTop(z) - 0.004 - y);
  const collarHeight = y - (0.004 + 0.30 * Math.max(0, z) - 0.10 * Math.min(0, z + 0.02));
  return smoothMax(shape, collarHeight, 0.007);
};

const tongueRegion: Field = (x, y, z) =>
  Math.max(Math.abs(x - 0.001) - 0.0155 - 0.05 * (z + 0.10), z + 0.004, -0.106 - z, -y - 0.055);

/** Black overlays, slightly raised from the red upper. */
const panels: Field = (x, y, z) => {
  const height = y + ANKLE_HEIGHT;
  const toeCap = z + 0.146 - 0.55 * Math.max(0, height - 0.030) + 6 * x * x;
  const heelCounter = Math.max(0.026 - z + 0.35 * (height - 0.05), height - 0.074);
  // One slash on each flank, wide at the sole and tapering towards the laces.
  const slash = Math.max(Math.abs(z + 0.036 + 0.85 * (height - 0.045)) - 0.0165 + 0.22 * (height - 0.03), height - 0.080, 0.012 - Math.abs(x));
  const collar = Math.max(-0.0065 - y - 0.10 * Math.min(0, z + 0.02) + 0.25 * Math.max(0, z), -z - 0.034);
  const region = Math.min(toeCap, heelCounter, slash, collar);
  return smoothMax(upper(x, y, z) - 0.0013, region, 0.0012);
};

const tongue: Field = (x, y, z) => smoothMax(upper(x, y, z) - 0.0010, tongueRegion(x, y, z), 0.0015);

/** Top of the upper at a point, found by walking down onto the surface. */
function topOfUpper(x: number, z: number): number {
  let y = 0.03;
  for (let step = 0; step < 60; step++) {
    const distance = upper(x, y, z);
    if (distance < 0.0003) break;
    y -= Math.max(distance * 0.7, 0.0002);
  }
  return y;
}

const laces: Field = (() => {
  const strands: { a: Point; b: Point }[] = [];
  const rows = 5;
  for (let row = 0; row < rows; row++) {
    const z = -0.034 - row * 0.0145;
    const nodes: Point[] = [-0.020, -0.010, 0.001, 0.012, 0.022].map((x, i) => {
      const slant = (i - 2) * 0.0014 * (row % 2 ? 1 : -1);
      return [x, topOfUpper(x, z + slant) + 0.0014, z + slant];
    });
    for (let i = 0; i < nodes.length - 1; i++) strands.push({ a: nodes[i], b: nodes[i + 1] });
  }
  return (x, y, z) => {
    let distance = 1;
    for (const { a, b } of strands) distance = Math.min(distance, taperedCapsule(x, y, z, a, b, 0.0025, 0.0025));
    return distance;
  };
})();

export function addShoe(builder: SkinnedGeometryBuilder, skin: SkinWeights, place: THREE.Matrix4): void {
  const min: Point = [-0.054, -ANKLE_HEIGHT - 0.006, -0.200];
  const max: Point = [0.056, 0.030, 0.076];
  const shared = { min, max, skin, place };
  builder
    .addSolid({ ...shared, field: outsole, cell: 0.0066, max: [0.056, -0.055, 0.076], color: OUTSOLE })
    .addSolid({ ...shared, field: midsole, cell: 0.0056, max: [0.056, -0.040, 0.076], color: MIDSOLE })
    .addSolid({ ...shared, field: upper, cell: 0.0058, color: RED })
    .addSolid({ ...shared, field: panels, cell: 0.0036, color: BLACK, buriedIn: { field: upper, depth: 0.0008 } })
    .addSolid({ ...shared, field: tongue, cell: 0.0036, color: BLACK, buriedIn: { field: upper, depth: 0.0008 } })
    .addSolid({
      ...shared, field: laces, cell: 0.0025, min: [-0.027, -0.060, -0.102], max: [0.029, 0.010, -0.026], color: LACE,
      buriedIn: { field: upper, depth: 0.0012 },
    });
}

export function shoeSkin(footBone: number, toeBone: number): SkinWeights {
  return (_x, _y, z, weights) => {
    const toes = clamp((BALL_Z + 0.016 - z) / 0.032, 0, 1);
    weights[toeBone] = toes;
    weights[footBone] = 1 - toes;
  };
}
