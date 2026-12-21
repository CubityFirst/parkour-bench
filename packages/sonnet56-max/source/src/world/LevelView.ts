/**
 * Draws the course from the level data. Collision shapes are the source of
 * truth: everything visual sits flush with them or only a few centimetres
 * proud, so what you see is what you touch.
 */

import * as THREE from 'three';
import { GeometryBatch } from '../render/GeometryBatch.ts';
import { createCourseMaterials, type CourseMaterialKey } from '../render/materials.ts';
import { PALETTE } from '../render/palette.ts';
import { depotSign, dropSign, roofNumber, wallArrows } from '../render/textures.ts';
import type { AABB } from './CollisionWorld.ts';
import type { Decor, Face, LevelData, Part } from './Level.ts';

type Batch = GeometryBatch<CourseMaterialKey>;
type DecalKey = 'red' | 'white' | 'dark';
type Vec = [number, number, number];

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): AABB => ({
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
  minZ: z0,
  maxZ: z1,
});

export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A thin slab on one vertical face of a box, `proud` metres out from it. */
function onFace(b: AABB, face: Face, y0: number, y1: number, proud: number, inset = 0): AABB {
  if (face === '+x') return box(b.maxX - 0.02, b.maxX + proud, y0, y1, b.minZ + inset, b.maxZ - inset);
  if (face === '-x') return box(b.minX - proud, b.minX + 0.02, y0, y1, b.minZ + inset, b.maxZ - inset);
  if (face === '+z') return box(b.minX + inset, b.maxX - inset, y0, y1, b.maxZ - 0.02, b.maxZ + proud);
  return box(b.minX + inset, b.maxX - inset, y0, y1, b.minZ - proud, b.minZ + 0.02);
}

const YAW: Record<Face, number> = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
const NORMAL: Record<Face, [number, number]> = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] };

interface Flag {
  geometry: THREE.PlaneGeometry;
  rest: Float32Array;
  phase: number;
}

export class LevelView {
  readonly group = new THREE.Group();
  private readonly flags: Flag[] = [];
  private readonly beacons: THREE.Sprite[] = [];
  private beam: THREE.ShaderMaterial | null = null;

  constructor(level: LevelData) {
    const batch: Batch = new GeometryBatch();
    const decals = new GeometryBatch<DecalKey>();
    const rng = random(20261221);

    for (const part of level.parts) this.part(batch, part, rng);
    for (const ramp of level.ramps) this.kicker(batch, ramp);
    for (const item of level.decor) this.decor(batch, decals, item);

    this.group.add(...batch.build(createCourseMaterials()));
    const decal = (color: number) =>
      new THREE.MeshStandardMaterial({
        color,
        vertexColors: true,
        roughness: 0.7,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    this.group.add(
      ...decals.build(
        { red: decal(PALETTE.red), white: decal(0xf4f3ef), dark: decal(PALETTE.darkMetal) },
        { cast: false, receive: true },
      ),
    );
    this.group.add(this.contactShadows(level.parts));
  }

  /** Wave the flags and pulse the beacons. */
  update(time: number): void {
    for (const flag of this.flags) {
      const position = flag.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const x = flag.rest[i * 3]!;
        const reach = x / 1.1;
        position.setZ(i, Math.sin(x * 5.2 - time * 7 + flag.phase) * 0.11 * reach);
        position.setY(i, flag.rest[i * 3 + 1]! + Math.sin(x * 3.1 - time * 5 + flag.phase) * 0.035 * reach);
      }
      position.needsUpdate = true;
    }
    const pulse = 0.55 + 0.45 * Math.sin(time * 3.4) ** 2;
    for (const beacon of this.beacons) beacon.material.opacity = pulse;
    if (this.beam) this.beam.uniforms.uTime!.value = time;
  }

  private part(batch: Batch, part: Part, rng: () => number): void {
    const b = part.box;
    switch (part.kind) {
      case 'building':
        this.building(batch, part, rng);
        break;
      case 'runWall':
        this.runWall(batch, part);
        break;
      case 'penthouse':
        batch.box('whiteProp', b, { ao: 0.5, top: false });
        batch.box('roof', b, { sides: false });
        this.ring(batch, 'whiteProp', b, b.maxY - 0.14, b.maxY + 0.08, 0.14, 1.08);
        batch.box('darkMetal', onFace(b, '+x', b.minY + 1.5, b.minY + 2.3, 0.03, 0.6));
        break;
      case 'climbBlock':
        this.climbBlock(batch, part);
        break;
      case 'acUnit':
        this.acUnit(batch, b);
        break;
      case 'stack':
        batch.box('concrete', b, { ao: 0.5, tint: 1.1 });
        for (let i = 0; i < 5; i++) {
          this.ring(batch, 'darkMetal', b, b.maxY - 0.42 - i * 0.17, b.maxY - 0.34 - i * 0.17, 0.015);
        }
        this.ring(batch, 'whiteProp', b, b.maxY - 0.1, b.maxY + 0.05, 0.1);
        break;
      case 'duct':
        this.duct(batch, part);
        break;
      case 'vault': {
        batch.box('red', b, { ao: 0.22 });
        const alongX = b.maxX - b.minX > b.maxZ - b.minZ;
        for (const face of (alongX ? ['+z', '-z'] : ['+x', '-x']) as Face[]) {
          batch.box('whiteProp', onFace(b, face, b.maxY - 0.13, b.maxY - 0.08, 0.008), { tint: 1.1 });
          batch.box('darkMetal', onFace(b, face, b.minY, b.minY + 0.09, 0.02));
        }
        break;
      }
      case 'beam': {
        const { minX, maxX, minY, maxY, minZ, maxZ } = b;
        batch.box('metal', box(minX, maxX, maxY - 0.08, maxY, minZ, maxZ), { bottom: true, tint: 1.2 });
        batch.box('darkMetal', box(minX + 0.48, maxX - 0.48, minY + 0.07, maxY - 0.08, minZ, maxZ));
        batch.box('metal', box(minX + 0.2, maxX - 0.2, minY, minY + 0.07, minZ, maxZ), { bottom: true });
        for (const x of [minX, maxX - 0.08]) batch.box('red', box(x, x + 0.08, maxY - 0.01, maxY + 0.012, minZ, maxZ));
        for (let z = minZ + 2; z < maxZ; z += 3) batch.box('metal', box(minX + 0.05, maxX - 0.05, maxY, maxY + 0.006, z, z + 0.05));
        break;
      }
      case 'railing':
        this.railing(batch, b);
        break;
      case 'tank':
        this.tank(batch, b);
        break;
      case 'mastBase':
        batch.box('concrete', b, { ao: 0.3 });
        break;
      case 'blocker':
        break;
    }
  }

  /** A band around a box, sticking out by `out`. */
  private ring(batch: Batch, key: CourseMaterialKey, b: AABB, y0: number, y1: number, out: number, tint = 1): void {
    const { minX, maxX, minZ, maxZ } = b;
    const inset = 0.16;
    const options = { tint, bottom: true };
    batch.box(key, box(minX - out, maxX + out, y0, y1, minZ - out, minZ + inset), options);
    batch.box(key, box(minX - out, maxX + out, y0, y1, maxZ - inset, maxZ + out), options);
    batch.box(key, box(minX - out, minX + inset, y0, y1, minZ + inset, maxZ - inset), options);
    batch.box(key, box(maxX - inset, maxX + out, y0, y1, minZ + inset, maxZ - inset), options);
  }

  private building(batch: Batch, part: Part, rng: () => number): void {
    const b = part.box;
    const tint = 0.96 + rng() * 0.07;
    batch.box(part.style ?? 'office', b, { tint, top: false });
    batch.box('roof', b, { sides: false, tint });
    // Coping at the roof edge, a fascia under it and ledges further down.
    this.ring(batch, 'whiteProp', b, b.maxY - 0.05, b.maxY + 0.05, 0.06, 1.12);
    this.ring(batch, 'whiteProp', b, b.maxY - 0.55, b.maxY - 0.05, 0.09, 0.9);
    for (let y = b.maxY - 11.6; y > -62; y -= 10.8) this.ring(batch, 'whiteProp', b, y, y + 0.34, 0.26, 0.96);
    for (const [x, z] of [
      [b.minX, b.minZ],
      [b.maxX, b.minZ],
      [b.minX, b.maxZ],
      [b.maxX, b.maxZ],
    ] as const) {
      batch.box('whiteProp', box(x - 0.3, x + 0.3, b.minY, b.maxY - 0.56, z - 0.3, z + 0.3), { tint: 0.97, top: false });
    }

    // Flat rooftop clutter that never affects movement: grates and hatches.
    const width = b.maxX - b.minX;
    const depth = b.maxZ - b.minZ;
    const y = b.maxY;
    for (let i = 0; i < Math.floor((width * depth) / 85); i++) {
      const w = 0.8 + rng() * 1.5;
      const d = 0.8 + rng() * 1.5;
      const x = b.minX + 1 + rng() * Math.max(0, width - 2 - w);
      const z = b.minZ + 1 + rng() * Math.max(0, depth - 2 - d);
      const roll = rng();
      if (roll < 0.45) {
        batch.box('darkMetal', box(x, x + w, y, y + 0.012, z, z + d), { tint: 1.25 });
        for (let s = 0.12; s < w - 0.08; s += 0.2) batch.box('metal', box(x + s, x + s + 0.05, y, y + 0.022, z + 0.08, z + d - 0.08));
      } else if (roll < 0.75) {
        batch.box('metal', box(x, x + w, y, y + 0.02, z, z + d), { tint: 0.9 });
        batch.box('whiteProp', box(x + 0.08, x + w - 0.08, y, y + 0.035, z + 0.08, z + d - 0.08));
      } else {
        batch.box('metal', box(x, x + w, y, y + 0.025, z, z + d));
        batch.box('glassDark', box(x + 0.1, x + w - 0.1, y, y + 0.04, z + 0.1, z + d - 0.1));
      }
    }
  }

  private runWall(batch: Batch, part: Part): void {
    const b = part.box;
    const face = part.face!;
    const deck = part.deck!;
    batch.box('white', b, { top: false });
    batch.box('roof', b, { sides: false });
    this.ring(batch, 'whiteProp', b, b.maxY - 0.1, b.maxY + 0.2, 0.12, 1.1);
    // A smooth running surface, framed top and bottom in red.
    batch.box('whiteProp', onFace(b, face, deck - 1.4, deck + 4.3, 0.012), { tint: 1.06 });
    batch.box('red', onFace(b, face, deck + 0.36, deck + 0.5, 0.035));
    batch.box('red', onFace(b, face, deck + 3.02, deck + 3.16, 0.035));
    batch.box('red', onFace(b, face, b.maxY - 0.55, b.maxY - 0.35, 0.05));
  }

  private climbBlock(batch: Batch, part: Part): void {
    const b = part.box;
    const face = part.face!;
    batch.box('whiteProp', b, { ao: 0.45, tint: 1.04 });
    const [nx, nz] = NORMAL[face];
    // Red lip: the edge to grab.
    batch.box('red', onFace(b, face, b.maxY - 0.2, b.maxY + 0.015, 0.05));
    if (nx < 0) batch.box('red', box(b.minX, b.minX + 0.45, b.maxY, b.maxY + 0.012, b.minZ, b.maxZ));
    // Upward arrows on the face below it.
    const along = nx !== 0 ? b.maxZ - b.minZ : b.maxX - b.minX;
    for (let at = 2; at < along - 1; at += 4) {
      const centre = (nx !== 0 ? b.minZ : b.minX) + at;
      const plane = nx < 0 ? b.minX - 0.012 : nx > 0 ? b.maxX + 0.012 : nz < 0 ? b.minZ - 0.012 : b.maxZ + 0.012;
      const point = (offset: number, height: number): Vec =>
        nx !== 0 ? [plane, b.minY + height, centre + offset] : [centre + offset, b.minY + height, plane];
      for (const base of [0.55, 1.05]) {
        for (const side of [-1, 1]) {
          const quad: [Vec, Vec, Vec, Vec] = [point(0, base + 0.4), point(side * 0.55, base), point(side * 0.55, base + 0.17), point(0, base + 0.57)];
          if ((side > 0) !== nx < 0) quad.reverse();
          batch.quad('red', quad, [nx, 0, nz], [1, 1, 1]);
        }
      }
    }
  }

  private acUnit(batch: Batch, b: AABB): void {
    batch.box('whiteProp', b, { ao: 0.4, tint: 0.95 });
    const width = b.maxX - b.minX;
    const depth = b.maxZ - b.minZ;
    const alongX = width >= depth;
    const long = Math.max(width, depth);
    const short = Math.min(width, depth);
    const fans = Math.max(1, Math.floor(long / 1.6));
    for (let i = 0; i < fans; i++) {
      const at = ((i + 0.5) / fans) * long;
      const x = alongX ? b.minX + at : (b.minX + b.maxX) / 2;
      const z = alongX ? (b.minZ + b.maxZ) / 2 : b.minZ + at;
      const r = Math.min(short, long / fans) * 0.36;
      const rim = new THREE.CylinderGeometry(r, r, 0.07, 18);
      rim.translate(x, b.maxY + 0.02, z);
      batch.geometry('metal', rim);
      const well = new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.02, 18);
      well.translate(x, b.maxY + 0.058, z);
      batch.geometry('darkMetal', well);
      for (const angle of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
        const dx = Math.cos(angle) * r * 0.82;
        const dz = Math.sin(angle) * r * 0.82;
        batch.tube('metal', [x - dx, b.maxY + 0.075, z - dz], [x + dx, b.maxY + 0.075, z + dz], 0.02, 5);
      }
    }
    // Intake grilles on the two long faces.
    for (const face of (alongX ? ['+z', '-z'] : ['+x', '-x']) as Face[]) {
      const height = b.maxY - b.minY;
      for (let y = b.minY + height * 0.28; y < b.maxY - height * 0.2; y += 0.14) {
        batch.box('darkMetal', onFace(b, face, y, y + 0.055, 0.012, long * 0.12), { tint: 1.2 });
      }
    }
  }

  private duct(batch: Batch, part: Part): void {
    const b = part.box;
    const alongX = b.maxX - b.minX >= b.maxZ - b.minZ;
    const start = alongX ? b.minX : b.minZ;
    const end = alongX ? b.maxX : b.maxZ;
    // A bank of round ducts side by side fills the collision box.
    const low = alongX ? b.minZ : b.minX;
    const width = (alongX ? b.maxZ : b.maxX) - low;
    const count = Math.max(1, Math.floor(width / 1.3));
    const halfHeight = (b.maxY - b.minY) / 2;
    const halfWidth = width / count / 2 - 0.02;
    const barrel = (key: CourseMaterialKey, from: number, to: number, across: number, grow: number, tint?: number) => {
      const geometry = new THREE.CylinderGeometry(1, 1, to - from, 20);
      if (alongX) {
        geometry.rotateZ(Math.PI / 2).scale(1, halfHeight + grow, halfWidth + grow);
        geometry.translate((from + to) / 2, b.minY + halfHeight, across);
      } else {
        geometry.rotateX(Math.PI / 2).scale(halfWidth + grow, halfHeight + grow, 1);
        geometry.translate(across, b.minY + halfHeight, (from + to) / 2);
      }
      batch.geometry(key, geometry, tint);
    };
    for (let i = 0; i < count; i++) {
      const across = low + (width / count) * (i + 0.5);
      barrel('duct', start, end, across, 0);
      for (let at = start + 1; at < end - 0.4; at += 2.2) barrel('red', at, at + 0.2, across, 0.045);
    }
    // The red band on the approach side says "go under".
    const face = part.face!;
    const band = onFace(b, face, b.minY - 0.015, b.minY + 0.34, 0.075);
    // Reach back far enough to meet the barrel, so no daylight shows between them.
    if (face === '+z') band.minZ = b.maxZ - 0.16;
    else if (face === '-z') band.maxZ = b.minZ + 0.16;
    else if (face === '+x') band.minX = b.maxX - 0.16;
    else band.maxX = b.minX + 0.16;
    batch.box('red', band, { bottom: true });
    for (let at = start + 0.8; at < end - 0.8; at += 2.6) {
      const [nx, nz] = NORMAL[face];
      const plane = nx < 0 ? b.minX - 0.082 : nx > 0 ? b.maxX + 0.082 : nz < 0 ? b.minZ - 0.082 : b.maxZ + 0.082;
      // Small downward arrows.
      const point = (offset: number, y: number): Vec => (nx !== 0 ? [plane, y, at + offset] : [at + offset, y, plane]);
      const quad: [Vec, Vec, Vec, Vec] = [point(-0.19, b.minY + 0.26), point(0, b.minY + 0.07), point(0.19, b.minY + 0.26), point(0, b.minY + 0.18)];
      const forward = nx !== 0 ? nx < 0 : nz > 0;
      if (!forward) quad.reverse();
      batch.quad('whiteProp', quad, [nx, 0, nz], [1.25, 1.25, 1.25]);
    }
    const floor = b.minY - 1.15;
    const cross = alongX ? [b.minZ + 0.12, b.maxZ - 0.12] : [b.minX + 0.12, b.maxX - 0.12];
    for (const at of [start + 0.14, end - 0.14]) {
      for (const c of cross) {
        const x = alongX ? at : c;
        const z = alongX ? c : at;
        batch.tube('darkMetal', [x, floor, z], [x, b.minY + 0.05, z], 0.07, 8);
      }
    }
  }

  private railing(batch: Batch, b: AABB): void {
    const alongX = b.maxX - b.minX >= b.maxZ - b.minZ;
    const start = alongX ? b.minX : b.minZ;
    const end = alongX ? b.maxX : b.maxZ;
    const mid = alongX ? (b.minZ + b.maxZ) / 2 : (b.minX + b.maxX) / 2;
    const at = (a: number, y: number): Vec => (alongX ? [a, y, mid] : [mid, y, a]);
    const posts = Math.max(1, Math.round((end - start) / 2.4));
    for (let i = 0; i <= posts; i++) {
      const a = start + ((end - start - 0.1) * i) / posts + 0.05;
      batch.tube('darkMetal', at(a, b.minY), at(a, b.maxY), 0.04, 6);
    }
    for (const height of [0.55, 0.98]) batch.tube('metal', at(start, b.minY + height), at(end, b.minY + height), 0.035, 6, 1.35);
  }

  private tank(batch: Batch, b: AABB): void {
    const x = (b.minX + b.maxX) / 2;
    const z = (b.minZ + b.maxZ) / 2;
    const r = Math.min(b.maxX - b.minX, b.maxZ - b.minZ) / 2 - 0.1;
    const height = b.maxY - b.minY;
    const legs = 0.7;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        batch.tube('darkMetal', [x + sx * r * 0.62, b.minY, z + sz * r * 0.62], [x + sx * r * 0.62, b.minY + legs, z + sz * r * 0.62], 0.09);
      }
    }
    const barrel = new THREE.CylinderGeometry(r, r, height - legs - 0.3, 24);
    barrel.translate(x, b.minY + legs + (height - legs - 0.3) / 2, z);
    batch.geometry('whiteProp', barrel, 1.05);
    const cap = new THREE.ConeGeometry(r * 1.06, 0.4, 24);
    cap.translate(x, b.maxY - 0.1, z);
    batch.geometry('metal', cap, 1.2);
    for (const y of [b.minY + legs + 0.15, b.maxY - 0.55]) {
      const hoop = new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.09, 24, 1, true);
      hoop.translate(x, y, z);
      batch.geometry('metal', hoop);
    }
    for (const side of [-0.18, 0.18]) batch.tube('darkMetal', [x + side, b.minY, z + r + 0.05], [x + side, b.maxY - 0.3, z + r + 0.05], 0.025, 5);
    for (let y = b.minY + 0.3; y < b.maxY - 0.35; y += 0.3) batch.tube('darkMetal', [x - 0.18, y, z + r + 0.05], [x + 0.18, y, z + r + 0.05], 0.018, 4);
  }

  /** A sloped red plank that adds height to a jump. */
  private kicker(batch: Batch, ramp: LevelData['ramps'][number]): void {
    const { minX, maxX, minZ, maxZ, baseY, topY, rise } = ramp;
    // Corners along the low and high ends, ordered left to right going uphill.
    const ends: Record<typeof rise, [Vec, Vec, Vec, Vec]> = {
      '-z': [[minX, baseY, maxZ], [maxX, baseY, maxZ], [maxX, topY, minZ], [minX, topY, minZ]],
      '+z': [[maxX, baseY, minZ], [minX, baseY, minZ], [minX, topY, maxZ], [maxX, topY, maxZ]],
      '+x': [[minX, baseY, maxZ], [minX, baseY, minZ], [maxX, topY, minZ], [maxX, topY, maxZ]],
      '-x': [[maxX, baseY, minZ], [maxX, baseY, maxZ], [minX, topY, maxZ], [minX, topY, minZ]],
    };
    const [lowLeft, lowRight, highRight, highLeft] = ends[rise];
    const lift = 0.014;
    const up = (p: Vec): Vec => [p[0], p[1] + lift, p[2]];
    const surface: [Vec, Vec, Vec, Vec] = [up(lowLeft), up(lowRight), up(highRight), up(highLeft)];
    const a = new THREE.Vector3(...surface[0]);
    const normal = new THREE.Vector3(...surface[1])
      .sub(a)
      .cross(new THREE.Vector3(...surface[3]).sub(a))
      .normalize();
    batch.quad('red', surface, normal.toArray() as Vec, [1.04, 1.04, 1.04]);

    // Closed sides so the wedge reads as solid.
    const floor = (p: Vec): Vec => [p[0], baseY, p[2]];
    const side = (from: Vec, to: Vec) => {
      const edge = new THREE.Vector3(to[0] - from[0], 0, to[2] - from[2]).normalize();
      const out: Vec = [edge.z, 0, -edge.x];
      batch.quad('red', [floor(from), floor(to), up(to), up(from)], out, [0.7, 0.7, 0.7]);
    };
    side(highLeft, lowLeft);
    side(lowRight, highRight);
    side(highRight, highLeft);
  }

  private decor(batch: Batch, decals: GeometryBatch<DecalKey>, item: Decor): void {
    switch (item.type) {
      case 'chevrons': {
        const fx = -Math.sin(item.yaw);
        const fz = -Math.cos(item.yaw);
        const rx = -fz;
        const rz = fx;
        for (let i = 0; i < item.count; i++) {
          const cx = item.x + fx * i * 1.35;
          const cz = item.z + fz * i * 1.35;
          const p = (forward: number, right: number): Vec => [cx + fx * forward + rx * right, item.y + 0.008, cz + fz * forward + rz * right];
          const fade = 1 - (item.count - 1 - i) * 0.1;
          const color: Vec = [fade, fade, fade];
          decals.quad('red', [p(0.55, 0), p(-0.05, -0.75), p(-0.45, -0.75), p(0.15, 0)], [0, 1, 0], color);
          decals.quad('red', [p(0.55, 0), p(0.15, 0), p(-0.45, 0.75), p(-0.05, 0.75)], [0, 1, 0], color);
        }
        break;
      }
      case 'pipe': {
        for (let i = 0; i < item.points.length; i++) {
          const point = item.points[i]!;
          const joint = new THREE.SphereGeometry(item.radius * 1.3, 10, 8);
          joint.translate(...point);
          batch.geometry('red', joint);
          const next = item.points[i + 1];
          if (next) batch.tube('red', point, next, item.radius, 10);
        }
        break;
      }
      case 'door':
        this.door(batch, item);
        break;
      case 'sign':
        this.sign(item);
        break;
      case 'number': {
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 2.6),
          new THREE.MeshStandardMaterial({
            map: roofNumber(item.text),
            transparent: true,
            depthWrite: false,
            roughness: 0.9,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3,
          }),
        );
        mesh.rotation.set(-Math.PI / 2, 0, item.yaw, 'XYZ');
        mesh.position.set(item.x, item.y + 0.01, item.z);
        mesh.receiveShadow = true;
        this.group.add(mesh);
        break;
      }
      case 'flag':
        this.flag(batch, item);
        break;
      case 'mast':
        this.mast(batch, item);
        break;
      case 'gate':
        this.gate(batch, decals, item);
        break;
      case 'vent':
        break; // steam is animated by the ambience layer
    }
  }

  private door(batch: Batch, item: Extract<Decor, { type: 'door' }>): void {
    const [nx, nz] = NORMAL[item.face];
    const slab = (half: number, y0: number, y1: number, proud: number): AABB =>
      nx !== 0
        ? box(Math.min(item.x, item.x + nx * proud), Math.max(item.x, item.x + nx * proud), y0, y1, item.z - half, item.z + half)
        : box(item.x - half, item.x + half, y0, y1, Math.min(item.z, item.z + nz * proud), Math.max(item.z, item.z + nz * proud));
    batch.box('red', slab(0.82, item.y, item.y + 2.42, 0.07), { tint: 0.8 });
    batch.box('red', slab(0.66, item.y, item.y + 2.26, 0.09), { tint: 1.05 });
    batch.box('red', slab(0.44, item.y + 1.3, item.y + 1.95, 0.105), { tint: 0.85 });
    batch.box('whiteProp', slab(0.44, item.y + 1.05, item.y + 1.11, 0.14), { tint: 1.1 });
    batch.box('whiteProp', slab(0.16, item.y + 2.58, item.y + 2.72, 0.12), { tint: 1.3 });
  }

  private sign(item: Extract<Decor, { type: 'sign' }>): void {
    const [nx, nz] = NORMAL[item.face];
    // Arrows must point north along either side of a run wall.
    const map = item.art === 'wallrun' ? wallArrows(item.face === '+x', item.width) : item.art === 'depot' ? depotSign() : dropSign();
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.65,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(item.width, item.height), material);
    mesh.position.set(item.x + nx * 0.028, item.y, item.z + nz * 0.028);
    mesh.rotation.y = YAW[item.face];
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private flag(batch: Batch, item: Extract<Decor, { type: 'flag' }>): void {
    const height = 3.4;
    batch.tube('metal', [item.x, item.y, item.z], [item.x, item.y + height, item.z], 0.035, 6, 1.3);
    const geometry = new THREE.PlaneGeometry(1.1, 0.7, 12, 3);
    geometry.translate(0.55, 0, 0);
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: PALETTE.red, emissive: 0x4a0803, roughness: 0.75, side: THREE.DoubleSide }),
    );
    mesh.position.set(item.x, item.y + height - 0.4, item.z);
    mesh.rotation.y = -0.35;
    mesh.castShadow = true;
    this.group.add(mesh);
    this.flags.push({
      geometry,
      rest: (geometry.getAttribute('position').array as Float32Array).slice(),
      phase: item.x * 1.7 + item.z,
    });
  }

  /** The red lattice masts: landmarks that can be seen from across the course. */
  private mast(batch: Batch, item: Extract<Decor, { type: 'mast' }>): void {
    const { x, y, z, height } = item;
    const base = height > 20 ? 0.75 : 0.62;
    const top = base * 0.42;
    const half = (t: number) => base + (top - base) * t;
    const segment = 2.3;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const at = (corner: number, h: number): Vec => {
      const [sx, sz] = corners[corner % 4]!;
      const s = half(h / height);
      return [x + sx * s, y + h, z + sz * s];
    };
    for (let c = 0; c < 4; c++) batch.tube('red', at(c, 0), at(c, height), height > 20 ? 0.09 : 0.065, 6);
    for (let h = 0; h < height - 0.1; h += segment) {
      const next = Math.min(height, h + segment);
      for (let c = 0; c < 4; c++) {
        batch.tube('red', at(c, next), at(c + 1, next), 0.045, 5);
        batch.tube('red', at(c, h), at(c + 1, next), 0.028, 4);
      }
    }
    for (const h of [height * 0.55, height]) {
      const s = half(h / height) + 0.25;
      batch.box('red', box(x - s, x + s, y + h, y + h + 0.12, z - s, z + s), { bottom: true });
    }
    batch.tube('red', [x, y + height, z], [x, y + height + 2.4, z], 0.045, 6);
    // Equipment cabinet and dishes.
    batch.box('red', box(x - base - 0.08, x + base + 0.08, y + 2.2, y + 3.5, z + base - 0.05, z + base + 0.28), { bottom: true, tint: 0.92 });
    for (const [h, angle] of [
      [height * 0.62, 0.6],
      [height * 0.78, 3.4],
    ] as const) {
      const dish = new THREE.CylinderGeometry(0.45, 0.32, 0.16, 16);
      dish.rotateZ(Math.PI / 2);
      dish.rotateY(angle);
      dish.translate(x + Math.cos(angle) * (half(h / height) + 0.2), y + h, z - Math.sin(angle) * (half(h / height) + 0.2));
      batch.geometry('whiteProp', dish, 1.1);
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff4a2a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    glow.position.set(x, y + height + 2.5, z);
    glow.scale.setScalar(height > 20 ? 4 : 2.2);
    this.group.add(glow);
    this.beacons.push(glow);
  }

  private gate(batch: Batch, decals: GeometryBatch<DecalKey>, item: Extract<Decor, { type: 'gate' }>): void {
    const { x, y, z, width } = item;
    const half = width / 2;
    for (const side of [-1, 1]) {
      batch.box('red', box(x - 0.3, x + 0.3, y, y + 5.2, z + side * half - 0.25, z + side * half + 0.25), { ao: 0.4 });
      batch.box('darkMetal', box(x - 0.42, x + 0.42, y, y + 0.22, z + side * half - 0.37, z + side * half + 0.37));
    }
    batch.box('red', box(x - 0.34, x + 0.34, y + 5.2, y + 6.5, z - half - 0.45, z + half + 0.45), { bottom: true });
    for (const side of [-1, 1]) {
      const map = dropSign();
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.2),
        new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25, roughness: 0.6 }),
      );
      banner.position.set(x + side * 0.345, y + 5.85, z);
      banner.rotation.y = (side * Math.PI) / 2;
      this.group.add(banner);
    }
    // Chequered finish line.
    const tile = 0.55;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j * tile < width - 0.6; j++) {
        const x0 = x - tile * 2 + i * tile;
        const z0 = z - half + 0.3 + j * tile;
        const key: DecalKey = (i + j) % 2 === 0 ? 'red' : 'white';
        decals.quad(key, [[x0, y + 0.008, z0 + tile], [x0 + tile, y + 0.008, z0 + tile], [x0 + tile, y + 0.008, z0], [x0, y + 0.008, z0]], [0, 1, 0], [1, 1, 1]);
      }
    }
    // A soft column of light over the gate, visible from far back on the route.
    this.beam = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying float vDistance;
        void main() {
          vUv = uv;
          vec4 view = modelViewMatrix * vec4( position, 1.0 );
          vDistance = -view.z;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying float vDistance;
        void main() {
          float fade = pow( 1.0 - vUv.y, 2.0 ) * ( 0.8 + 0.2 * sin( vUv.y * 90.0 - uTime * 4.0 ) );
          float near = smoothstep( 6.0, 45.0, vDistance );
          gl_FragColor = vec4( 1.0, 0.16, 0.08, fade * near * 0.3 );
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 90, 20, 1, true), this.beam);
    column.position.set(x, y + 45, z);
    this.group.add(column);
  }

  /** Soft dark halos where objects meet the roof, in place of ambient occlusion. */
  private contactShadows(parts: Part[]): THREE.Mesh {
    const spread = 0.55;
    const position: number[] = [];
    const local: number[] = [];
    const size: number[] = [];
    const grounded = new Set(['acUnit', 'stack', 'vault', 'tank', 'mastBase', 'penthouse', 'climbBlock']);
    for (const part of parts) {
      if (!grounded.has(part.kind)) continue;
      const b = part.box;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const hx = (b.maxX - b.minX) / 2;
      const hz = (b.maxZ - b.minZ) / 2;
      const ex = hx + spread;
      const ez = hz + spread;
      for (const [sx, sz] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const) {
        position.push(cx + sx * ex, b.minY + 0.006, cz + sz * ez);
        local.push(sx * ex, sz * ez);
        size.push(hx, hz);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('aLocal', new THREE.Float32BufferAttribute(local, 2));
    geometry.setAttribute('aHalf', new THREE.Float32BufferAttribute(size, 2));
    const material = new THREE.ShaderMaterial({
      uniforms: { uSpread: { value: spread } },
      vertexShader: /* glsl */ `
        attribute vec2 aLocal;
        attribute vec2 aHalf;
        varying vec2 vLocal;
        varying vec2 vHalf;
        void main() {
          vLocal = aLocal;
          vHalf = aHalf;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`,
      fragmentShader: /* glsl */ `
        uniform float uSpread;
        varying vec2 vLocal;
        varying vec2 vHalf;
        void main() {
          float d = length( max( abs( vLocal ) - vHalf, 0.0 ) );
          float shade = 1.0 - smoothstep( 0.0, uSpread, d );
          gl_FragColor = vec4( 0.04, 0.09, 0.2, shade * shade * 0.42 );
        }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 1;
    return mesh;
  }
}

let glow: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (glow) return glow;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(canvas);
  return glow;
}
