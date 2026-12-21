/**
 * Turns LevelData into Three.js meshes. All static geometry is collected per
 * material (and per long Z chunk, so distant parts can be culled) and merged.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Decor, LevelBox, LevelData, Springboard, Vec3, Zipline } from '../types';
import { createBillboardMaterial, createLevelMaterials, VERMILION, type LevelMaterials } from './materials';

type Bucket = keyof LevelMaterials;

const CHUNK = 250;
const UP = new THREE.Vector3(0, 1, 0);

const C = {
  white: new THREE.Color(0xf1f3f5),
  offWhite: new THREE.Color(0xe6e9ec),
  trim: new THREE.Color(0xf7f8fa),
  concrete: new THREE.Color(0xa9b0b8),
  casing: new THREE.Color(0xc3c9d0),
  steel: new THREE.Color(0xaab4bf),
  dark: new THREE.Color(0x2b323b),
  black: new THREE.Color(0x14181d),
  red: VERMILION,
  redDeep: new THREE.Color(0xb81d08),
  redLight: new THREE.Color(0xff8a70),
  orange: new THREE.Color(0xff7a0c),
  glass: [0x5b95cc, 0x6aa6d4, 0x4a7fba].map((h) => new THREE.Color(h)),
  facade: [0xeef1f4, 0xd5dde6, 0xf4f4f1, 0xc3cfdd, 0xe8ecf0, 0xf0a24a].map((h) => new THREE.Color(h)),
};

/** Deterministic 0..1 value so the level looks the same every load. */
function hash(a: number, b: number, c = 0): number {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

class Batcher {
  private groups = new Map<string, { bucket: Bucket; geos: THREE.BufferGeometry[] }>();

  add(bucket: Bucket, geo: THREE.BufferGeometry, color: THREE.Color = C.white, style = 0): void {
    const n = geo.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('fstyle', new THREE.BufferAttribute(new Float32Array(n).fill(style), 1));
    if (bucket === 'flag' && !geo.getAttribute('wave')) {
      geo.setAttribute('wave', new THREE.BufferAttribute(new Float32Array(n), 1));
    }
    geo.computeBoundingBox();
    const bb = geo.boundingBox as THREE.Box3;
    const key = `${bucket}|${Math.floor((bb.min.z + bb.max.z) / 2 / CHUNK)}`;
    let group = this.groups.get(key);
    if (!group) this.groups.set(key, (group = { bucket, geos: [] }));
    group.geos.push(geo);
  }

  /** Axis-aligned box from corners. */
  box(bucket: Bucket, min: Vec3, max: Vec3, color?: THREE.Color): void {
    this.add(bucket, boxGeo(min, max), color);
  }

  /** Cylinder spanning two points. */
  rod(bucket: Bucket, from: THREE.Vector3, to: THREE.Vector3, radius: number, color?: THREE.Color, sides = 6): void {
    const dir = to.clone().sub(from);
    const len = dir.length();
    if (len < 1e-4) return;
    const geo = new THREE.CylinderGeometry(radius, radius, len, sides);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.divideScalar(len)));
    geo.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    this.add(bucket, geo, color);
  }

  build(materials: LevelMaterials, root: THREE.Group, time: { value: number }): void {
    for (const { bucket, geos } of this.groups.values()) {
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, materials[bucket]);
      mesh.name = `level-${bucket}`;
      const flat = bucket === 'decal' || bucket === 'wire' || bucket === 'glow' || bucket === 'beam' || bucket === 'flag';
      mesh.castShadow = !flat;
      mesh.receiveShadow = bucket !== 'glow' && bucket !== 'beam';
      if (bucket === 'flag') {
        // the wave shader moves vertices slightly outside the computed bounds
        merged.computeBoundingSphere();
        (merged.boundingSphere as THREE.Sphere).radius += 0.5;
        mesh.onBeforeRender = () => { time.value = performance.now() / 1000; };
      }
      mesh.matrixAutoUpdate = false;
      root.add(mesh);
    }
  }
}

function boxGeo(min: Vec3, max: Vec3): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  geo.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return geo;
}

/** BoxGeometry faces are ordered +x, -x, +y, -y, +z, -z (six indices each). */
function boxFaces(min: Vec3, max: Vec3, faces: number[]): THREE.BufferGeometry {
  const geo = boxGeo(min, max);
  const index = Array.from((geo.index as THREE.BufferAttribute).array);
  geo.setIndex(faces.flatMap((f) => index.slice(f * 6, f * 6 + 6)));
  return geo;
}

const SIDES = [0, 1, 4, 5];

/** Thin frame around a roof edge. Its top sits 5 mm below the walkable surface. */
function ledgeTrim(b: Batcher, min: Vec3, max: Vec3, out: number, drop: number, thick: number,
  bucket: Bucket, color: THREE.Color): void {
  const y1 = max[1] - drop;
  const y0 = y1 - thick;
  const i = 0.03;
  b.box(bucket, [min[0] - out, y0, min[2] - out], [max[0] + out, y1, min[2] + i], color);
  b.box(bucket, [min[0] - out, y0, max[2] - i], [max[0] + out, y1, max[2] + out], color);
  b.box(bucket, [min[0] - out, y0, min[2] + i], [min[0] + i, y1, max[2] - i], color);
  b.box(bucket, [max[0] - i, y0, min[2] + i], [max[0] + out, y1, max[2] - i], color);
}

function building(b: Batcher, box: LevelBox): void {
  const { min, max, kind } = box;
  const h = hash(min[0], min[2], max[1]);
  if (kind === 'glass') {
    b.add('glass', boxFaces(min, max, SIDES), C.glass[Math.floor(h * C.glass.length)]);
  } else {
    // mostly white / grey blocks, now and then an orange one
    const tint = h > 0.92 ? C.facade[5] : C.facade[Math.floor((h / 0.92) * 5) % 5];
    const style = Math.floor(hash(min[2], max[0]) * 3);
    b.add('facade', boxFaces(min, max, SIDES), tint, style);
  }
  b.add('roof', boxFaces(min, max, [2]), C.offWhite);
  ledgeTrim(b, min, max, 0.14, 0.005, 0.28, 'paint', C.trim);
  ledgeTrim(b, min, max, 0.02, 0.29, 0.22, 'dark', C.dark);
  if (kind === 'tower' && h > 0.6) ledgeTrim(b, min, max, 0.1, 3.4, 0.18, 'paint', C.trim);
}

/** Seams and direction arrows on the two long faces of a wall-run slab. */
function wallRunCue(b: Batcher, { min, max, kind }: LevelBox): void {
  const alongZ = max[2] - min[2] >= max[0] - min[0];
  const a = alongZ ? 2 : 0; // long axis
  const t = alongZ ? 0 : 2; // thickness axis
  const len = max[a] - min[a];
  const height = max[1] - min[1];
  const red = kind === 'red';
  /** Box on one face: s spans the long axis, y the height, proud by `d`. */
  const strip = (face: number, s0: number, s1: number, y0: number, y1: number, bucket: Bucket, color: THREE.Color) => {
    const lo: Vec3 = [0, y0, 0];
    const hi: Vec3 = [0, y1, 0];
    lo[a] = s0; hi[a] = s1;
    lo[t] = face < 0 ? min[t] - 0.012 : max[t] - 0.004;
    hi[t] = face < 0 ? min[t] + 0.004 : max[t] + 0.012;
    b.box(bucket, lo, hi, color);
  };
  const mid = min[1] + height * 0.55;
  for (const face of [-1, 1]) {
    if (!red) {
      strip(face, min[a], max[a], mid - 0.18, mid + 0.18, 'red', C.red);
      continue;
    }
    const panels = Math.max(1, Math.round(len / 2.4));
    for (let i = 1; i < panels; i++) {
      const s = min[a] + (len * i) / panels;
      strip(face, s - 0.015, s + 0.015, min[1], max[1], 'red', C.redDeep);
    }
    strip(face, min[a], max[a], max[1] - 0.12, max[1], 'paint', C.trim);
    // chevrons toward the direction of travel (-Z, or +X for crosswise walls)
    const sign = alongZ ? -1 : 1;
    const arm = 0.42;
    for (let s = min[a] + 1.6; s < max[a] - 1; s += 3.6) {
      for (const up of [-1, 1]) {
        const shape = new THREE.BoxGeometry(0.62, 0.09, 0.016);
        shape.rotateZ(Math.PI / 4 * -up);
        shape.translate(0, up * arm * 0.5, 0);
        // local +X is the pointing direction; rotate it onto the wall's axis
        if (alongZ) shape.rotateY(sign * -Math.PI / 2);
        const pos: Vec3 = [0, mid, 0];
        pos[a] = s;
        pos[t] = face < 0 ? min[t] - 0.008 : max[t] + 0.008;
        shape.translate(pos[0], pos[1], pos[2]);
        b.add('red', shape, C.redLight);
      }
    }
  }
}

function acUnit(b: Batcher, { min, max }: LevelBox): void {
  b.box('metal', min, max, C.casing);
  const sx = max[0] - min[0];
  const sy = max[1] - min[1];
  const sz = max[2] - min[2];
  const slats = Math.min(8, Math.floor((sy - 0.2) / 0.12));
  for (let i = 0; i < slats; i++) {
    const y = min[1] + 0.12 + i * ((sy - 0.24) / Math.max(1, slats));
    b.box('dark', [min[0] + 0.1, y, min[2] - 0.012], [max[0] - 0.1, y + 0.045, max[2] + 0.012], C.dark);
    b.box('dark', [min[0] - 0.012, y, min[2] + 0.1], [max[0] + 0.012, y + 0.045, max[2] - 0.1], C.dark);
  }
  const alongX = sx >= sz;
  const long = Math.max(sx, sz);
  const short = Math.min(sx, sz);
  const fans = Math.max(1, Math.min(4, Math.floor(long / Math.max(short, 0.8))));
  const r = Math.min(short * 0.38, (long / fans) * 0.4);
  for (let i = 0; i < fans; i++) {
    const s = -long / 2 + (long * (i + 0.5)) / fans;
    const x = (min[0] + max[0]) / 2 + (alongX ? s : 0);
    const z = (min[2] + max[2]) / 2 + (alongX ? 0 : s);
    const disc = new THREE.CylinderGeometry(r, r, 0.012, 16);
    disc.translate(x, max[1] + 0.006, z);
    b.add('dark', disc, C.black);
    const ring = new THREE.TorusGeometry(r, 0.03, 4, 18);
    ring.rotateX(Math.PI / 2);
    ring.translate(x, max[1] + 0.015, z);
    b.add('metal', ring, C.steel);
    for (let k = 0; k < 3; k++) {
      const bar = new THREE.BoxGeometry(r * 1.9, 0.01, 0.045);
      bar.rotateY((k * Math.PI) / 3);
      bar.translate(x, max[1] + 0.02, z);
      b.add('metal', bar, C.steel);
    }
  }
}

function duct(b: Batcher, { min, max }: LevelBox): void {
  b.box('red', min, max, C.red);
  const a = max[0] - min[0] >= max[2] - min[2] ? 0 : 2;
  const t = a === 0 ? 2 : 0;
  const len = max[a] - min[a];
  const rings = Math.max(2, Math.round(len / 1.6) + 1);
  for (let i = 0; i < rings; i++) {
    const s = min[a] + 0.05 + ((len - 0.1) * i) / (rings - 1);
    // flush underneath so slide clearance looks honest
    const lo: Vec3 = [0, min[1], 0];
    const hi: Vec3 = [0, max[1] + 0.05, 0];
    lo[a] = s - 0.05; hi[a] = s + 0.05;
    lo[t] = min[t] - 0.06; hi[t] = max[t] + 0.06;
    b.box('red', lo, hi, C.redDeep);
  }
}

/** Cap trim, panel joints and louvres so big blank slabs read as plant screens and stair cores. */
function slabDetail(b: Batcher, { min, max, kind }: LevelBox): void {
  const sx = max[0] - min[0];
  const sz = max[2] - min[2];
  const alongX = sx >= sz;
  const a = alongX ? 0 : 2; // long axis
  const t = alongX ? 2 : 0;
  const len = max[a] - min[a];
  const height = max[1] - min[1];
  if (len < 3 || height < 1.6) return;
  const y0 = Math.max(min[1], max[1] - 12); // nothing to see far down the facade
  b.box('paint', [min[0] - 0.07, max[1] - 0.16, min[2] - 0.07], [max[0] + 0.07, max[1] + 0.03, max[2] + 0.07], C.trim);
  /** Thin box proud of one long face. */
  const strip = (face: number, s0: number, s1: number, lo: number, hi: number, color: THREE.Color) => {
    const p: Vec3 = [0, lo, 0];
    const q: Vec3 = [0, hi, 0];
    p[a] = s0; q[a] = s1;
    p[t] = face < 0 ? min[t] - 0.014 : max[t] - 0.004;
    q[t] = face < 0 ? min[t] + 0.004 : max[t] + 0.014;
    b.box('paint', p, q, color);
  };
  const bays = Math.max(1, Math.round(len / 3.2));
  for (const face of [-1, 1]) {
    for (let i = 1; i < bays; i++) {
      const s = min[a] + (len * i) / bays;
      strip(face, s - 0.025, s + 0.025, y0, max[1] - 0.16, C.concrete);
    }
    if (kind === 'metal') {
      for (let i = 0; i < bays; i++) {
        const s0 = min[a] + (len * i) / bays + 0.35;
        const s1 = min[a] + (len * (i + 1)) / bays - 0.35;
        for (let y = min[1] + 0.35; y < max[1] - 0.45; y += 0.24) strip(face, s0, s1, y, y + 0.08, C.dark);
      }
    } else {
      for (let y = y0 + 2.6; y < max[1] - 0.6; y += 2.6) {
        strip(face, min[a], max[a], y, y + 0.05, C.concrete);
      }
    }
  }
}

/** Knee braces under screen ends that overhang a roof edge, so they do not hang in mid-air. */
function overhangBraces(b: Batcher, level: LevelData, { min, max }: LevelBox): void {
  if (max[1] - min[1] < 6) return;
  const roof = level.boxes.find((r) => (r.kind === 'tower' || r.kind === 'glass')
    && r.min[0] < max[0] && r.max[0] > min[0] && r.min[2] < min[2] && r.max[2] > max[2]
    && r.max[1] > min[1] && r.max[1] < max[1]);
  if (!roof) return;
  for (const [outer, edge] of [[min[0], roof.min[0]], [max[0], roof.max[0]]]) {
    if (outer === min[0] ? outer >= edge : outer <= edge) continue;
    const x = outer + Math.sign(edge - outer) * 0.25;
    for (const z of [min[2] + 0.2, max[2] - 0.2]) {
      b.rod('metal', v(x, min[1] + 0.1, z), v(edge, min[1] - 3.2, z), 0.14, C.steel, 8);
      b.box('dark', [edge - 0.2, min[1] - 3.5, z - 0.2], [edge + 0.2, min[1] - 2.9, z + 0.2], C.dark);
    }
  }
}

function levelBox(b: Batcher, box: LevelBox): void {
  const { min, max } = box;
  switch (box.kind) {
    case 'tower':
    case 'glass':
      building(b, box);
      break;
    case 'white': {
      const bigTop = (max[0] - min[0]) * (max[2] - min[2]) > 30;
      b.add('paint', boxFaces(min, max, [...SIDES, 3]), C.white);
      b.add(bigTop ? 'roof' : 'paint', boxFaces(min, max, [2]), C.white);
      slabDetail(b, box);
      break;
    }
    case 'concrete':
      b.box('paint', min, max, C.concrete);
      slabDetail(b, box);
      break;
    case 'metal':
      b.box('metal', min, max, C.steel);
      slabDetail(b, box);
      break;
    case 'red':
      b.box('red', min, max, C.red);
      break;
    case 'ac':
      acUnit(b, box);
      break;
    case 'parapet':
      b.box('paint', min, max, C.trim);
      break;
    case 'duct':
      duct(b, box);
      break;
  }
  if (box.wallRun) wallRunCue(b, box);
}

/** Highest box top below a point, used to stand posts on something. */
function floorBelow(level: LevelData, x: number, y: number, z: number, fallback: number): number {
  let best = -Infinity;
  for (const { min, max } of level.boxes) {
    if (x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2] && max[1] <= y + 0.05 && max[1] > best) {
      best = max[1];
    }
  }
  return best > y - 14 ? best : y - fallback;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Rotate a locally built geometry about Y and move it into place. */
function place(geo: THREE.BufferGeometry, pos: Vec3, rotY: number): THREE.BufferGeometry {
  geo.rotateY(rotY);
  geo.translate(pos[0], pos[1], pos[2]);
  return geo;
}

function localBox(min: Vec3, max: Vec3, pos: Vec3, rotY: number): THREE.BufferGeometry {
  return place(boxGeo(min, max), pos, rotY);
}

/** Flat polygon lying on the floor, given in local (x, z). */
function floorShape(points: [number, number][]): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  // ShapeGeometry is indexed with position/normal/uv, matching the primitives
  return geo;
}

function mast(b: Batcher, pos: Vec3, height: number): void {
  const [x, y, z] = pos;
  const r = 0.55;
  const corners: [number, number][] = [[-r, -r], [r, -r], [r, r], [-r, r]];
  b.box('red', [x - r - 0.3, y, z - r - 0.3], [x + r + 0.3, y + 0.07, z + r + 0.3], C.redDeep);
  for (const [cx, cz] of corners) {
    b.rod('red', v(x + cx, y, z + cz), v(x + cx, y + height, z + cz), 0.075, C.red, 8);
  }
  const step = 1.6;
  for (let h = step; h <= height + 0.01; h += step) {
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i];
      const [bx, bz] = corners[(i + 1) % 4];
      b.rod('red', v(x + ax, y + h, z + az), v(x + bx, y + h, z + bz), 0.045, C.red);
      // diagonal braces only above head height so the base stays open
      if (h > step) b.rod('red', v(x + ax, y + h - step, z + az), v(x + bx, y + h, z + bz), 0.028, C.red);
    }
  }
  // cabinet with louvres
  b.box('red', [x - 0.7, y + 1.3, z + r - 0.02], [x + 0.7, y + 3, z + r + 0.3], C.red);
  for (let i = 0; i < 10; i++) {
    const ly = y + 1.65 + i * 0.1;
    b.box('red', [x - 0.3, ly, z + r + 0.3], [x + 0.35, ly + 0.035, z + r + 0.315], C.redDeep);
  }
  b.box('dark', [x - 0.55, y + 2.1, z + r + 0.3], [x - 0.48, y + 2.25, z + r + 0.34], C.black);
  b.rod('red', v(x, y + height, z), v(x, y + height + 2.2, z), 0.06, C.red);
  for (let i = 0; i < 3; i++) {
    const hy = y + height + 0.3 + i * 0.6;
    b.box('red', [x - 0.3, hy, z - 0.09], [x + 0.3, hy + 0.3, z + 0.09], C.redDeep);
  }
  b.rod('dark', v(x - r, y, z + r), v(x - r, y + height, z + r + 0.02), 0.035, C.black);
}

function flag(b: Batcher, pos: Vec3, height: number, color: THREE.Color): void {
  const [x, y, z] = pos;
  b.rod('wire', v(x, y, z), v(x, y + height, z), 0.035, C.steel);
  const w = Math.min(1.6, 0.4 + height * 0.25);
  const h = w * 0.6;
  const cloth = new THREE.PlaneGeometry(w, h, 10, 3);
  cloth.translate(w / 2, 0, 0);
  const p = cloth.getAttribute('position');
  const wave = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) wave[i] = p.getX(i) / w;
  cloth.setAttribute('wave', new THREE.BufferAttribute(wave, 1));
  cloth.translate(x, y + height - h / 2 - 0.04, z);
  b.add('flag', cloth, color);
}

function waterTank(b: Batcher, pos: Vec3, radius: number, height: number): void {
  const [x, y, z] = pos;
  const legs = Math.min(1.2, height * 0.22);
  const roof = height * 0.14;
  const body = height - legs - roof;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = x + sx * radius * 0.62;
    const lz = z + sz * radius * 0.62;
    b.rod('dark', v(lx, y, lz), v(lx, y + legs, lz), 0.09, C.dark);
  }
  const tank = new THREE.CylinderGeometry(radius, radius, body, 20);
  tank.translate(x, y + legs + body / 2, z);
  b.add('paint', tank, C.offWhite);
  const cap = new THREE.ConeGeometry(radius * 1.04, roof, 20);
  cap.translate(x, y + legs + body + roof / 2, z);
  b.add('metal', cap, C.steel);
  for (const f of [0.08, 0.5, 0.92]) {
    const band = new THREE.CylinderGeometry(radius + 0.03, radius + 0.03, 0.08, 20, 1, true);
    band.translate(x, y + legs + body * f, z);
    b.add('metal', band, C.steel);
  }
}

function decor(b: Batcher, level: LevelData, d: Decor, root: THREE.Group,
  signs: Map<string, THREE.Material>): void {
  switch (d.type) {
    case 'pipe': {
      const from = v(...d.from);
      const to = v(...d.to);
      const bucket: Bucket = d.color === 'red' ? 'red' : 'metal';
      const color = d.color === 'red' ? C.red : C.steel;
      b.rod(bucket, from, to, d.radius, color, 10);
      const dir = to.clone().sub(from);
      const len = dir.length();
      dir.normalize();
      const joints = Math.max(1, Math.floor(len / 4));
      for (let i = 0; i <= joints; i++) {
        const c = from.clone().addScaledVector(dir, (len * i) / joints);
        b.rod(bucket, c.clone().addScaledVector(dir, -0.06), c.clone().addScaledVector(dir, 0.06),
          d.radius * 1.3, d.color === 'red' ? C.redDeep : C.concrete, 10);
      }
      // stand runs that hang in the air on posts and saddles
      const span = Math.max(1, Math.round(len / 6));
      for (let i = 0; i <= span; i++) {
        const c = from.clone().addScaledVector(dir, 0.4 + ((len - 0.8) * i) / span);
        const base = floorBelow(level, c.x, c.y - d.radius, c.z, 0);
        const top = c.y - d.radius * 0.8;
        if (base > top - 0.04) continue;
        b.rod('metal', v(c.x, base, c.z), v(c.x, top, c.z), 0.07, C.steel, 8);
        b.box('dark', [c.x - 0.18, base, c.z - 0.18], [c.x + 0.18, base + 0.06, c.z + 0.18], C.dark);
        b.box('dark', [c.x - d.radius, top - 0.06, c.z - 0.09], [c.x + d.radius, top + 0.06, c.z + 0.09], C.dark);
      }
      break;
    }
    case 'mast':
      mast(b, d.pos, d.height);
      break;
    case 'flag':
      flag(b, d.pos, d.height, d.color === 'red' ? C.red : C.orange);
      break;
    case 'billboard': {
      const { pos, width: w, height: h, rotY } = d;
      b.add('dark', localBox([-w / 2 - 0.12, -h / 2 - 0.12, -0.18], [w / 2 + 0.12, h / 2 + 0.12, -0.01], pos, rotY), C.dark);
      // two legs onto the roof, or one column from the street when it stands beside it
      const bottom = pos[1] - h / 2;
      const legs = [-1, 1].map((side) => {
        const off = v(side * w * 0.35, 0, -0.14).applyAxisAngle(UP, rotY);
        const x = pos[0] + off.x;
        const z = pos[2] + off.z;
        return { x, z, base: floorBelow(level, x, bottom, z, 0) };
      });
      if (legs.every((l) => l.base < bottom - 0.05)) {
        for (const l of legs) b.rod('dark', v(l.x, l.base, l.z), v(l.x, bottom, l.z), 0.09, C.dark);
      } else {
        const off = v(0, 0, -0.45).applyAxisAngle(UP, rotY);
        const x = pos[0] + off.x;
        const z = pos[2] + off.z;
        b.rod('metal', v(x, -80, z), v(x, pos[1], z), 0.3, C.casing, 12);
      }
      const key = `${d.palette}|${d.title}|${d.subtitle}|${(w / h).toFixed(2)}`;
      let mat = signs.get(key);
      if (!mat) signs.set(key, (mat = createBillboardMaterial(d.title, d.subtitle, d.palette, w / h)));
      const face = new THREE.Mesh(place(new THREE.PlaneGeometry(w, h), pos, rotY), mat);
      face.receiveShadow = true;
      face.matrixAutoUpdate = false;
      root.add(face);
      break;
    }
    case 'antenna': {
      const [x, y, z] = d.pos;
      b.rod('wire', v(x, y, z), v(x, y + d.height, z), 0.045, C.steel);
      for (let i = 0; i < 3; i++) {
        const hy = y + d.height * (0.55 + i * 0.15);
        const half = 0.5 - i * 0.12;
        b.rod('wire', v(x - half, hy, z), v(x + half, hy, z), 0.018, C.steel);
      }
      b.box('red', [x - 0.07, y + d.height, z - 0.07], [x + 0.07, y + d.height + 0.18, z + 0.07], C.red);
      break;
    }
    case 'waterTank':
      waterTank(b, d.pos, d.radius, d.height);
      break;
    case 'door': {
      // a door needs a wall behind it; one left hanging over a drop is not drawn
      const bx = d.pos[0] - Math.sin(d.rotY) * 0.15;
      const bz = d.pos[2] - Math.cos(d.rotY) * 0.15;
      const wall = level.boxes.find(({ min, max }) => bx >= min[0] && bx <= max[0] && bz >= min[2] && bz <= max[2]
        && max[1] >= d.pos[1] + 0.8);
      if (!wall) break;
      // a low wall gets a lintel block so the frame never stands proud of it
      const top = wall.max[1] - d.pos[1];
      if (top < 2.6) b.add('paint', localBox([-0.95, top, -0.5], [0.95, 2.7, -0.01], d.pos, d.rotY), C.white);
      b.add('red', localBox([-0.7, 0, 0], [-0.55, 2.3, 0.1], d.pos, d.rotY), C.red);
      b.add('red', localBox([0.55, 0, 0], [0.7, 2.3, 0.1], d.pos, d.rotY), C.red);
      b.add('red', localBox([-0.7, 2.3, 0], [0.7, 2.46, 0.1], d.pos, d.rotY), C.red);
      b.add('red', localBox([-0.55, 0, 0], [0.55, 2.3, 0.045], d.pos, d.rotY), C.redDeep);
      b.add('metal', localBox([0.28, 1.05, 0.045], [0.45, 1.1, 0.09], d.pos, d.rotY), C.steel);
      break;
    }
    case 'chevron': {
      const geo = floorShape([[0, -0.8], [0.85, 0.15], [0.85, 0.7], [0, -0.22], [-0.85, 0.7], [-0.85, 0.15]]);
      b.add('decal', place(geo, [d.pos[0], d.pos[1] + 0.012, d.pos[2]], d.rotY), C.red);
      break;
    }
    case 'paint': {
      const [x, y, z] = d.pos;
      const hw = d.width / 2;
      const hd = d.depth / 2;
      const geo = floorShape([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]);
      b.add('decal', place(geo, [x, y + 0.01, z], 0), C.red);
      break;
    }
    case 'grate': {
      const [x, y, z] = d.pos;
      const hw = d.width / 2;
      const hd = d.depth / 2;
      b.box('dark', [x - hw, y, z - hd], [x + hw, y + 0.012, z + hd], C.black);
      const nx = Math.max(2, Math.min(24, Math.round(d.width / 0.22)));
      const nz = Math.max(2, Math.min(24, Math.round(d.depth / 0.22)));
      for (let i = 0; i <= nx; i++) {
        const px = x - hw + (d.width * i) / nx;
        b.box('metal', [px - 0.022, y, z - hd], [px + 0.022, y + 0.035, z + hd], C.dark);
      }
      for (let i = 0; i <= nz; i++) {
        const pz = z - hd + (d.depth * i) / nz;
        b.box('metal', [x - hw, y, pz - 0.022], [x + hw, y + 0.032, pz + 0.022], C.dark);
      }
      break;
    }
    case 'vents': {
      const [x, y, z] = d.pos;
      for (let i = 0; i < d.count; i++) {
        const px = x + (hash(x, z, i) - 0.5) * d.spread * 2;
        const pz = z + (hash(z, i, x) - 0.5) * d.spread * 2;
        const size = 0.2 + hash(i, x, z) * 0.25;
        if (hash(i, z) < 0.5) {
          const h = 0.3 + size;
          b.rod('metal', v(px, y, pz), v(px, y + h, pz), size * 0.4, C.steel, 10);
          b.rod('metal', v(px, y + h, pz), v(px, y + h + 0.09, pz), size * 0.65, C.casing, 10);
        } else {
          b.box('paint', [px - size, y, pz - size * 0.8], [px + size, y + size * 1.3, pz + size * 0.8], C.casing);
          b.box('dark', [px - size * 0.7, y + size * 0.4, pz + size * 0.8], [px + size * 0.7, y + size, pz + size * 0.8 + 0.01], C.dark);
        }
      }
      break;
    }
    case 'railing': {
      const from = v(...d.from);
      const to = v(...d.to);
      const posts = Math.max(1, Math.ceil(from.distanceTo(to) / 1.5));
      for (let i = 0; i <= posts; i++) {
        const p = from.clone().lerp(to, i / posts);
        b.rod('metal', p, p.clone().setY(p.y + 1.05), 0.03, C.steel);
      }
      for (const h of [0.55, 1.05]) {
        b.rod('metal', from.clone().setY(from.y + h), to.clone().setY(to.y + h), 0.028, C.steel);
      }
      break;
    }
    case 'beacon': {
      const [x, y, z] = d.pos;
      const h = d.height;
      b.box('red', [x - 0.6, y, z - 0.6], [x + 0.6, y + 0.3, z + 0.6], C.redDeep);
      b.rod('red', v(x, y, z), v(x, y + h, z), 0.22, C.red, 12);
      for (const f of [0.45, 0.65, 0.85]) {
        b.rod('glow', v(x, y + h * f, z), v(x, y + h * f + 0.25, z), 0.3, C.redLight, 12);
      }
      b.rod('glow', v(x, y + h, z), v(x, y + h + 0.7, z), 0.4, C.red, 12);
      const shaft = new THREE.CylinderGeometry(1.1, 0.5, 60, 16, 1, true);
      shaft.translate(x, y + h + 30, z);
      b.add('beam', shaft);
      break;
    }
  }
}

/** Curved kicker ramp rising in the direction of travel. */
function springboard(b: Batcher, s: Springboard): void {
  const sx = s.max[0] - s.min[0];
  const sz = s.max[2] - s.min[2];
  const dx = Math.abs(Math.sin(s.rotY));
  const dz = Math.abs(Math.cos(s.rotY));
  const length = dx * sx + dz * sz;
  const width = dz * sx + dx * sz;
  const height = Math.min(0.42, length * 0.22);

  // side profile in (along, up), extruded across the width
  const profile = new THREE.Shape();
  profile.moveTo(-length / 2, 0);
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    profile.lineTo(-length / 2 + length * t, 0.015 + height * Math.pow(t, 1.7));
  }
  profile.lineTo(length / 2, 0);
  const geo = new THREE.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2); // profile +X becomes -Z (forward)
  // ExtrudeGeometry is not indexed; add a trivial index so it merges
  geo.setIndex([...Array(geo.getAttribute('position').count).keys()]);
  const pos: Vec3 = [(s.min[0] + s.max[0]) / 2, s.min[1], (s.min[2] + s.max[2]) / 2];
  b.add('red', place(geo, pos, s.rotY), C.red);
}

/** Cable hung from a crossbar at each end that the rider passes under. */
function zipline(b: Batcher, z: Zipline): void {
  const from = v(...z.from);
  const to = v(...z.to);
  const dir = to.clone().sub(from).normalize();
  const side = v(-dir.z, 0, dir.x);
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
  side.normalize();
  const start = from.clone().addScaledVector(dir, -0.9);
  const end = to.clone().addScaledVector(dir, 0.9);
  // no shadow: a line this thin only produces a crawling dotted streak
  b.rod('wire', start, end, 0.035, C.black, 8);
  // crossbar between the gantry posts (the posts are solid boxes in the level)
  for (const top of [start, end]) {
    const bar = (s: number) => top.clone().addScaledVector(side, s).setY(top.y + 0.25);
    b.rod('red', bar(-2.45), bar(2.45), 0.09, C.red, 8);
    b.rod('dark', top, top.clone().setY(top.y + 0.25), 0.05, C.black);
  }
  // red sleeve marking the catch point
  b.rod('red', from.clone().addScaledVector(dir, -0.35), from.clone().addScaledVector(dir, 0.35), 0.07, C.red, 10);
}

export function buildLevelMeshes(level: LevelData): THREE.Group {
  const root = new THREE.Group();
  root.name = `level:${level.name}`;
  const time = { value: 0 };
  const materials = createLevelMaterials(time);
  const batch = new Batcher();
  const signs = new Map<string, THREE.Material>();

  for (const box of level.boxes) {
    levelBox(batch, box);
    if (box.kind === 'metal') overhangBraces(batch, level, box);
  }
  for (const d of level.decor) decor(batch, level, d, root, signs);
  for (const s of level.springboards) springboard(batch, s);
  for (const z of level.ziplines) zipline(batch, z);
  batch.build(materials, root, time);

  // release materials whose bucket ended up empty
  const used = new Set(root.children.map((c) => (c as THREE.Mesh).material));
  for (const m of Object.values(materials)) if (!used.has(m)) m.dispose();
  return root;
}

/** Free geometries, materials and textures under `obj`, and detach it. */
export function disposeObject3D(obj: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) for (const m of [mesh.material].flat()) materials.add(m);
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
    m.dispose();
  }
  obj.removeFromParent();
}
