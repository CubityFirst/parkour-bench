/**
 * Procedural low-poly pieces of the first-person body. Every piece is one merged,
 * vertex-coloured geometry, so each costs a single draw call and shares one material.
 *
 * Local axes: limb segments start at their joint and run along -Y with their front to -Z.
 * Hands have the wrist at the origin, fingers along -Y, palm to +Z. Shoes have the ankle
 * at the origin, toe to -Z. `side` is +1 for the right limb and -1 for the left.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const UPPER_ARM = 0.31;
export const FOREARM = 0.29;
export const THIGH = 0.45;
export const SHIN = 0.43;
/** Height of the ankle joint above the underside of the shoe. */
export const ANKLE_HEIGHT = 0.095;

const CLOTH = 0x97a3b9;
const CLOTH_SEAM = 0x6b768d;
const KNEE_PANEL = 0x48526a;
const GLOVE = 0x2b3038;
const GLOVE_PAD = 0x474f5c;
const SKIN = 0xc48768;
const VERMILION = 0xe2321f;
const VERMILION_SEAM = 0xa3210f;
const SHOE = 0x22262d;
const SHOE_PANEL = 0x3b424d;
const TRIM = 0xd5dbe3;

const UP = new THREE.Vector3(0, 1, 0);

function paint(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  const color = new THREE.Color(hex);
  const count = flat.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return flat;
}

function merge(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return merged;
}

interface Crease {
  /** Distance down the segment. */
  at: number;
  /** Added radius; negative pinches. */
  depth: number;
  width: number;
  /** How far the fold wanders up and down around the limb, so it does not read as a ring. */
  skew?: number;
  /** Angle at which a skewed fold sits lowest. */
  phase?: number;
}

/** Cloth tubes are shaded in the folds and along the front seam so they never read as plastic. */
interface Cloth {
  color: number;
  creases?: Crease[];
  /** Darken a narrow line down the front (-Z). */
  seam?: boolean;
}

const SIDES = 24;

/** A tapered capsule hanging from the origin, with optional folds in the cloth. */
function tube(
  topRadius: number,
  bottomRadius: number,
  length: number,
  { color, creases = [], seam = false }: Cloth,
): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [];
  const cap = 4;
  for (let i = 0; i < cap; i++) {
    const a = -Math.PI / 2 + (i / cap) * (Math.PI / 2);
    profile.push(new THREE.Vector2(Math.cos(a) * bottomRadius, -length + Math.sin(a) * bottomRadius * 0.75));
  }
  const rings = 36;
  for (let i = 0; i <= rings; i++) {
    const down = length * (1 - i / rings);
    profile.push(new THREE.Vector2(topRadius + (bottomRadius - topRadius) * (down / length), -down));
  }
  for (let i = 1; i <= cap; i++) {
    const a = (i / cap) * (Math.PI / 2);
    profile.push(new THREE.Vector2(Math.cos(a) * topRadius, Math.sin(a) * topRadius * 0.75));
  }

  const geometry = new THREE.LatheGeometry(profile, SIDES);
  const position = geometry.getAttribute('position');
  const shade = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const down = -position.getY(i);
    const radius = Math.hypot(x, z);
    const angle = Math.atan2(x, z);
    let fold = 0;
    for (const { at, depth, width, skew = 0, phase = 0 } of creases) {
      const centre = at + skew * Math.cos(angle - phase);
      fold += depth * Math.exp(-(((down - centre) / width) ** 2));
    }
    if (radius > 1e-5) {
      const grow = (radius + fold) / radius;
      position.setX(i, x * grow);
      position.setZ(i, z * grow);
    }
    const front = seam && Math.abs(angle) > Math.PI - 0.2 ? 0.2 : 0;
    shade[i] = 1 + Math.max(-0.22, Math.min(0.04, fold * 52)) - front;
  }
  geometry.computeVertexNormals();
  // The lathe repeats its first column; give both copies one normal so no crease shows there.
  const normal = geometry.getAttribute('normal');
  const sum = new THREE.Vector3();
  for (let i = 0; i < profile.length; i++) {
    const j = SIDES * profile.length + i;
    sum.fromBufferAttribute(normal, i).add(new THREE.Vector3().fromBufferAttribute(normal, j)).normalize();
    normal.setXYZ(i, sum.x, sum.y, sum.z);
    normal.setXYZ(j, sum.x, sum.y, sum.z);
  }

  const base = new THREE.Color(color);
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    colors.set([base.r * shade[i], base.g * shade[i], base.b * shade[i]], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  return flat;
}

/** A capsule between two points. */
function stick(from: THREE.Vector3, to: THREE.Vector3, radius: number, color: number): THREE.BufferGeometry {
  const axis = to.clone().sub(from);
  const geometry = new THREE.CapsuleGeometry(radius, axis.length(), 3, 8);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()));
  geometry.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  return paint(geometry, color);
}

function blob(
  rx: number,
  ry: number,
  rz: number,
  x: number,
  y: number,
  z: number,
  color: number,
): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 14, 10);
  geometry.scale(rx, ry, rz);
  geometry.translate(x, y, z);
  return paint(geometry, color);
}

function pad(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: number,
  tiltX = 0,
): THREE.BufferGeometry {
  const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.45);
  geometry.rotateX(tiltX);
  geometry.translate(x, y, z);
  return paint(geometry, color);
}

/** A band around a limb running along Y. */
function band(radius: number, thickness: number, y: number, color: number, tilt = 0): THREE.BufferGeometry {
  const geometry = new THREE.TorusGeometry(radius, thickness, 6, 18);
  geometry.rotateX(Math.PI / 2 + tilt);
  geometry.translate(0, y, 0);
  return paint(geometry, color);
}

export function upperArm(): THREE.BufferGeometry {
  return merge([
    tube(0.06, 0.049, UPPER_ARM, {
      color: CLOTH,
      creases: [
        { at: 0.09, depth: -0.0024, width: 0.012, skew: 0.025, phase: 1 },
        { at: 0.21, depth: 0.0024, width: 0.02, skew: 0.03, phase: 4 },
        { at: 0.25, depth: -0.0042, width: 0.012, skew: 0.018, phase: 2 },
        { at: 0.285, depth: 0.0042, width: 0.016, skew: 0.012 },
      ],
    }),
    band(0.059, 0.004, -0.055, CLOTH_SEAM),
    // Dark armband, so a straight arm doesn't read as one plain tube.
    band(0.0525, 0.009, -UPPER_ARM * 0.62, KNEE_PANEL),
    band(0.0535, 0.004, -UPPER_ARM * 0.62 + 0.022, VERMILION),
  ]);
}

export function forearm(side: number): THREE.BufferGeometry {
  const radiusAt = (down: number) => 0.051 - 0.017 * (down / FOREARM);
  const pieces = [
    tube(0.051, 0.034, FOREARM, {
      color: CLOTH,
      creases: [
        { at: 0.035, depth: 0.0042, width: 0.016, skew: 0.014 },
        { at: 0.062, depth: -0.0036, width: 0.009, skew: 0.02, phase: 2 },
        { at: 0.09, depth: 0.0024, width: 0.012, skew: 0.018, phase: 4 },
        { at: 0.112, depth: -0.0024, width: 0.008, skew: 0.014, phase: 5 },
      ],
    }),
    band(0.036, 0.007, -FOREARM + 0.025, CLOTH_SEAM),
  ];
  if (side > 0) {
    // The courier's vermilion wrap: one snug sleeve above the glove, stitched at the folds.
    const from = 0.135;
    const to = 0.245;
    const wrap = new THREE.CylinderGeometry(radiusAt(from) + 0.0025, radiusAt(to) + 0.0025, to - from, SIDES, 1, true);
    wrap.translate(0, -(from + to) / 2, 0);
    pieces.push(paint(wrap, VERMILION));
    for (const down of [from, from + 0.034, to]) {
      pieces.push(band(radiusAt(down) + 0.0022, down === from + 0.034 ? 0.0012 : 0.0022, -down, VERMILION_SEAM));
    }
  } else {
    pieces.push(band(0.036, 0.009, -FOREARM + 0.055, GLOVE));
    pieces.push(pad(0.014, 0.03, 0.034, -0.04, -FOREARM + 0.055, 0, GLOVE_PAD));
  }
  return merge(pieces);
}

/** A relaxed, slightly curled hand in a fingerless glove. */
export function hand(side: number): THREE.BufferGeometry {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x * side, y, z);
  const pieces = [
    band(0.031, 0.011, -0.004, side > 0 ? VERMILION : GLOVE_PAD),
    pad(0.084, 0.094, 0.038, 0, -0.05, 0, GLOVE),
    pad(0.062, 0.044, 0.014, 0, -0.05, -0.018, GLOVE_PAD),
    stick(v(-0.028, -0.028, 0.006), v(-0.058, -0.062, 0.018), 0.015, GLOVE),
    stick(v(-0.058, -0.062, 0.018), v(-0.066, -0.09, 0.03), 0.0115, SKIN),
  ];
  const lengths = [0.074, 0.082, 0.077, 0.062];
  lengths.forEach((length, i) => {
    const x = -0.029 + i * 0.0192;
    const base = v(x, -0.092, -0.002);
    const knuckle = base.clone().add(new THREE.Vector3(0, -0.5 * length * 0.87, 0.5 * length * 0.5));
    const tip = knuckle.clone().add(new THREE.Vector3(0, -0.38 * length * 0.26, 0.38 * length * 0.97));
    pieces.push(stick(base, knuckle, 0.0108, GLOVE));
    pieces.push(stick(knuckle, tip, 0.0094, SKIN));
    pieces.push(blob(0.009, 0.009, 0.007, x * side, -0.092, -0.017, GLOVE_PAD));
  });
  return merge(pieces);
}

export function thigh(side: number): THREE.BufferGeometry {
  return merge([
    tube(0.083, 0.058, THIGH, {
      color: CLOTH,
      seam: true,
      creases: [
        { at: 0.06, depth: -0.003, width: 0.014, skew: 0.045, phase: side * 2.4 },
        { at: 0.13, depth: -0.0024, width: 0.012, skew: 0.03, phase: side * 1.9 },
        { at: 0.3, depth: 0.0024, width: 0.022, skew: 0.02, phase: 2 },
        { at: 0.345, depth: -0.0036, width: 0.011, skew: 0.022, phase: 4 },
        { at: 0.385, depth: 0.003, width: 0.014, skew: 0.012 },
        { at: 0.42, depth: -0.003, width: 0.009, skew: 0.01, phase: 1 },
      ],
    }),
    // Stripe and strap above the knee.
    band(0.064, 0.007, -THIGH * 0.78, KNEE_PANEL),
    band(0.0655, 0.003, -THIGH * 0.78 + 0.018, VERMILION),
    // Cargo pocket on the outside, with a small vermilion tab.
    pad(0.02, 0.125, 0.072, side * 0.064, -0.235, 0, CLOTH_SEAM),
    pad(0.022, 0.022, 0.076, side * 0.066, -0.17, 0, KNEE_PANEL),
    pad(0.008, 0.034, 0.016, side * 0.077, -0.182, -0.018, VERMILION),
  ]);
}

export function shin(side: number): THREE.BufferGeometry {
  return merge([
    tube(0.059, 0.049, SHIN, {
      color: CLOTH,
      seam: true,
      creases: [
        { at: 0.16, depth: -0.0024, width: 0.012, skew: 0.03, phase: side * 2 },
        { at: 0.285, depth: 0.0024, width: 0.022, skew: 0.015, phase: 3 },
        { at: 0.33, depth: -0.0042, width: 0.011, skew: 0.018, phase: 1 },
        { at: 0.37, depth: 0.0066, width: 0.018, skew: 0.012, phase: 5 },
        { at: 0.4, depth: -0.003, width: 0.008, skew: 0.008 },
      ],
    }),
    // Padded knee: a flat panel and a strap, so a raised knee has something to read.
    pad(0.062, 0.11, 0.022, 0, -0.062, -0.051, KNEE_PANEL, 0.05),
    pad(0.066, 0.012, 0.024, 0, -0.04, -0.053, CLOTH_SEAM),
    band(0.0575, 0.004, -0.125, KNEE_PANEL),
    // High cuff that covers the ankle joint whichever way the foot points.
    paint(new THREE.CylinderGeometry(0.054, 0.056, 0.06, SIDES, 1, true).translate(0, -SHIN + 0.02, 0), SHOE_PANEL),
    band(0.055, 0.005, -SHIN + 0.05, CLOTH_SEAM),
    stick(new THREE.Vector3(side * 0.057, -0.13, 0), new THREE.Vector3(side * 0.05, -0.34, 0), 0.0035, CLOTH_SEAM),
  ]);
}

/** Outline of a sole seen from above, extruded upward from `y`. */
function sole(width: number, y: number, thickness: number, color: number): THREE.BufferGeometry {
  const w = width / 2;
  // Shape Y becomes -Z once laid flat, so the toe is at positive Y here.
  const outline = new THREE.Shape()
    .moveTo(0, -0.082)
    .bezierCurveTo(w * 0.95, -0.082, w * 0.9, -0.03, w * 0.82, 0.02)
    .bezierCurveTo(w * 0.8, 0.07, w * 1.08, 0.1, w, 0.15)
    .bezierCurveTo(w * 0.94, 0.2, w * 0.55, 0.218, 0, 0.218)
    .bezierCurveTo(-w * 0.55, 0.218, -w * 0.94, 0.2, -w, 0.15)
    .bezierCurveTo(-w * 1.08, 0.1, -w * 0.8, 0.07, -w * 0.82, 0.02)
    .bezierCurveTo(-w * 0.9, -0.03, -w * 0.95, -0.082, 0, -0.082);
  const bevel = 0.005;
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: thickness - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y + bevel, 0);
  return paint(geometry, color);
}

export function shoe(side: number): THREE.BufferGeometry {
  const floor = -ANKLE_HEIGHT;
  const pieces = [
    sole(0.124, floor, 0.032, VERMILION),
    sole(0.116, floor + 0.032, 0.008, TRIM),
    sole(0.11, floor + 0.04, 0.022, SHOE),
    blob(0.052, 0.036, 0.084, 0, floor + 0.056, -0.13, SHOE),
    blob(0.053, 0.05, 0.09, 0, floor + 0.064, -0.055, SHOE),
    blob(0.049, 0.064, 0.06, 0, floor + 0.075, 0.012, SHOE),
    blob(0.05, 0.02, 0.046, 0, floor + 0.05, -0.175, SHOE_PANEL),
    blob(0.008, 0.026, 0.07, side * 0.05, floor + 0.068, -0.05, VERMILION),
    pad(0.026, 0.045, 0.014, 0, floor + 0.09, 0.068, VERMILION),
    pad(0.05, 0.016, 0.1, 0, floor + 0.11, -0.06, SHOE_PANEL, 0.38),
    // Solid padded collar: an open ring showed a hole beside the ankle when the foot pointed.
    blob(0.056, 0.032, 0.062, 0, floor + 0.098, 0.004, SHOE_PANEL),
  ];
  for (let i = 0; i < 3; i++) {
    const z = -0.095 + i * 0.028;
    const y = floor + 0.11 + i * 0.011;
    pieces.push(stick(new THREE.Vector3(-0.022, y, z), new THREE.Vector3(0.022, y, z - 0.006), 0.0045, TRIM));
  }
  return merge(pieces);
}

/**
 * Waist and the hem of the jacket. The jacket runs up and back toward the eye, so looking
 * down it leaves the bottom of the picture instead of ending in an open waist.
 */
export function hips(): THREE.BufferGeometry {
  const length = 0.4;
  /** Lays a piece built upright along the line from the waist to the chest. */
  const lean = (geometry: THREE.BufferGeometry) => geometry.scale(1, 1, 0.6).rotateX(1.1).translate(0, 0.02, 0.012);
  const jacket = tube(0.15, 0.122, length, { color: CLOTH, seam: true, creases: [
    { at: 0.27, depth: -0.005, width: 0.014, skew: 0.02, phase: 2 },
    { at: 0.32, depth: 0.004, width: 0.016, skew: 0.015, phase: 4 },
  ] }).translate(0, length, 0);
  const belt = new THREE.CylinderGeometry(0.13, 0.13, 0.026, SIDES, 1, true).translate(0, 0.035, 0);
  return merge([
    blob(0.14, 0.085, 0.084, 0, -0.008, 0.012, CLOTH),
    lean(jacket),
    lean(paint(belt, GLOVE)),
    lean(pad(0.046, 0.026, 0.016, 0, 0.035, -0.13, VERMILION)),
  ]);
}

/** Hand trolley for the cable ride. The cable runs along Z through the origin. */
export function trolley(): THREE.BufferGeometry {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const pieces = [
    pad(0.05, 0.055, 0.15, 0, 0.005, 0, GLOVE),
    pad(0.062, 0.028, 0.1, 0, 0.008, 0, VERMILION),
    stick(v(0, -0.02, 0), v(0, -0.085, 0), 0.015, GLOVE_PAD),
    stick(v(-0.15, -0.09, 0), v(0.15, -0.09, 0), 0.013, TRIM),
  ];
  for (const x of [-0.165, 0.165]) pieces.push(blob(0.02, 0.022, 0.022, x, -0.09, 0, VERMILION));
  return merge(pieces);
}
