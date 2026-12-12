import * as THREE from 'three';
import type { CollisionWorld } from './CollisionWorld';
import { createMaterials } from './Materials';
import type { Checkpoint, Region, SpawnPoint } from './Checkpoints';

/*
 * Level layout. The route runs toward -Z, starting at z = 24 and ending at
 * the red gate near z = -204. Every rooftop is a slab with its top at `top`.
 *
 * Jump reference (g = 26, jump speed 9.2, sprint 10.5 m/s):
 *   flat sprint jump reaches ~7.2 m, a jump up 1.2 m reaches ~5.5 m.
 *   Gaps are 4–6 m for jumps. The 10 m and 11 m gaps need the wall runs.
 */

type V3 = [number, number, number];

interface Slab {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
  /** Draw a red take-off pad at the leading (-Z) edge. */
  pad: boolean;
}

const SLAB_DEPTH = 8;

const SLABS: Slab[] = [
  // Section 1: tutorial
  { minX: -9, maxX: 9, minZ: -2, maxZ: 30, top: 0, pad: true },
  { minX: -9, maxX: 9, minZ: -16, maxZ: -6, top: 0, pad: true },
  // Section 2: rooftop jumps
  { minX: -6, maxX: 6, minZ: -30, maxZ: -21, top: 0, pad: true },
  { minX: -5, maxX: 5, minZ: -41, maxZ: -35, top: 0.6, pad: true },
  { minX: -6, maxX: 6, minZ: -53, maxZ: -46, top: 0, pad: true },
  { minX: -7, maxX: 7, minZ: -66, maxZ: -59, top: 0, pad: false },
  // Section 3: sliding hall (contiguous with the slab above)
  { minX: -7, maxX: 7, minZ: -100, maxZ: -66, top: 0, pad: true },
  // Section 4: wall run 1
  { minX: -7, maxX: 7, minZ: -112, maxZ: -104, top: 0, pad: false },
  { minX: -7, maxX: 7, minZ: -134, maxZ: -122, top: 0, pad: true },
  // Section 5: combination
  { minX: -6, maxX: 6, minZ: -145, maxZ: -139, top: 1.2, pad: false },
  { minX: -7, maxX: 7, minZ: -164, maxZ: -156, top: 0, pad: true },
  // Section 6: final sprint
  { minX: -7, maxX: 7, minZ: -175, maxZ: -169, top: 0, pad: true },
  { minX: -6, maxX: 6, minZ: -186, maxZ: -180, top: 1.0, pad: true },
  { minX: -7, maxX: 7, minZ: -197, maxZ: -191, top: 0, pad: true },
  { minX: -7, maxX: 7, minZ: -209, maxZ: -203, top: 0, pad: false },
];

export interface SectionInfo {
  name: string;
  hint: string;
  zMin: number;
  zMax: number;
}

export const SECTIONS: SectionInfo[] = [
  { name: '01 · Tutorial', hint: 'SHIFT sprint · SPACE jump · CTRL slide · E vault the red crate', zMin: -6, zMax: 31 },
  { name: '02 · Rooftop jumps', hint: 'Sprint into each gap. Red pads mark the take-off edge.', zMin: -66, zMax: -6 },
  { name: '03 · Sliding challenge', hint: 'Run and hold CTRL to slide under the beams.', zMin: -100, zMax: -66 },
  { name: '04 · Wall run', hint: 'Jump into the red-striped wall, run along it, then jump off.', zMin: -134, zMax: -100 },
  { name: '05 · Combination', hint: 'Vault the rail, slide the beam, jump up, then wall run again.', zMin: -164, zMax: -134 },
  { name: '06 · Final sprint', hint: 'Chain the gaps and sprint through the red finish gate.', zMin: -215, zMax: -164 },
];

const CHECKPOINTS: Checkpoint[] = [
  {
    label: 'CHECKPOINT · 01',
    region: { minX: -9, maxX: 9, minZ: -11, maxZ: -8 },
    spawn: { x: 0, y: 0, z: -9.5, yaw: 0 },
  },
  {
    label: 'CHECKPOINT · 02',
    region: { minX: -7, maxX: 7, minZ: -69, maxZ: -67 },
    spawn: { x: 0, y: 0, z: -68, yaw: 0 },
  },
  {
    label: 'CHECKPOINT · 03',
    region: { minX: -7, maxX: 7, minZ: -107, maxZ: -105 },
    spawn: { x: -2, y: 0, z: -106, yaw: 0 },
  },
  {
    label: 'CHECKPOINT · 04',
    region: { minX: -7, maxX: 7, minZ: -125, maxZ: -123 },
    spawn: { x: 0, y: 0, z: -124, yaw: 0 },
  },
  {
    label: 'CHECKPOINT · 05',
    region: { minX: -7, maxX: 7, minZ: -160, maxZ: -157 },
    spawn: { x: 0, y: 0, z: -158.5, yaw: 0 },
  },
  {
    label: 'CHECKPOINT · 06',
    region: { minX: -6, maxX: 6, minZ: -184, maxZ: -182 },
    spawn: { x: 0, y: 1.0, z: -183, yaw: 0 },
  },
];

const FINISH: Region = { minX: -7, maxX: 7, minZ: -206, maxZ: -204.5 };
const START: SpawnPoint = { x: 0, y: 0, z: 24, yaw: 0 };

export interface LevelInfo {
  start: SpawnPoint;
  checkpoints: Checkpoint[];
  finish: Region;
  sections: SectionInfo[];
  /** Below this height the player respawns at the latest checkpoint. */
  fallY: number;
}

/**
 * Builds the playable rooftop level: visual meshes plus matching collision
 * solids. Red marks vault obstacles, wall-run surfaces, take-off pads and the
 * finish gate.
 */
export function buildLevel(scene: THREE.Scene, world: CollisionWorld): LevelInfo {
  const mats = createMaterials();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const slabMaterials = [
    mats.concrete, mats.concrete, mats.white, mats.concrete, mats.concrete, mats.concrete,
  ];

  // Visual-only box (no collision).
  const visual = (min: V3, max: V3, material: THREE.Material | THREE.Material[], shadow = true): void => {
    const mesh = new THREE.Mesh(unit, material);
    mesh.scale.set(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    mesh.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  // Box that is both visible and solid.
  const solid = (min: V3, max: V3, material: THREE.Material | THREE.Material[], wallRun = false): void => {
    world.add(min[0], min[1], min[2], max[0], max[1], max[2], { wallRun });
    visual(min, max, material);
  };

  // Rooftops, lips, and take-off pads.
  for (const s of SLABS) {
    solid([s.minX, s.top - SLAB_DEPTH, s.minZ], [s.maxX, s.top, s.maxZ], slabMaterials);
    // Low rooftop lips on the long sides. Visual only; the body never reaches them.
    visual([s.minX, s.top, s.minZ], [s.minX + 0.25, s.top + 0.35, s.maxZ], mats.concrete);
    visual([s.maxX - 0.25, s.top, s.minZ], [s.maxX, s.top + 0.35, s.maxZ], mats.concrete);
    if (s.pad) {
      visual([-1.5, s.top, s.minZ + 0.15], [1.5, s.top + 0.03, s.minZ + 1.5], mats.red, false);
    }
  }

  // Section 1: vault crate.
  solid([-1.5, 0, 15], [1.5, 1.0, 16.2], mats.red);

  // Air-conditioning units at the roof edges, off the route.
  solid([5.5, 0, 22], [7.8, 1.3, 25], mats.gray);
  solid([-5, 0, -26], [-3, 1.1, -24], mats.gray);
  solid([3, 0, -50], [5.5, 1.2, -48], mats.gray);

  // Section 2 is open rooftops only.

  // Section 3: low vent blocks and overhead beams that must be slid under.
  solid([-7, 0, -77.4], [-1, 0.7, -76], mats.red);
  solid([1, 0, -85.4], [7, 0.7, -84], mats.red);
  for (const [z0, z1] of [[-72.8, -72], [-80.8, -80], [-88.8, -88]] as const) {
    solid([-7, 1.1, z0], [7, 2.4, z1], mats.dark);
  }

  // Section 4: wall run 1. Tall wall beside the 10 m gap.
  const wallRunFace = (z0: number, z1: number, y0: number, y1: number): void => {
    solid([0.5, y0, z0], [1.0, y1, z1], mats.white, true);
    // Red stripe on the face the player runs along (the x = 0.5 face, toward -x).
    visual([0.49, y0 + 0.8, z0 + 1], [0.5, y0 + 1.3, z1 - 1], mats.red, false);
    visual([0.49, y0 + 2.2, z0 + 1], [0.5, y0 + 2.6, z1 - 1], mats.red, false);
  };
  wallRunFace(-122, -104, 0, 7);

  // Section 5: vault rail, slide beam, and wall run 2 along the 11 m gap.
  solid([-7, 0, -128.2], [7, 1.0, -127], mats.red);
  solid([-7, 1.1, -132], [7, 2.4, -131], mats.dark);
  wallRunFace(-156, -144, 0, 8);

  // Section 6: ledge to climb over, and the red finish gate.
  solid([-7, 0, -174.9], [-4, 1.4, -173.5], mats.concrete);

  const gateZ = -204.5;
  visual([-6.9, 0, gateZ - 0.3], [-6.3, 4.6, gateZ + 0.3], mats.red, false);
  visual([6.3, 0, gateZ - 0.3], [6.9, 4.6, gateZ + 0.3], mats.red, false);
  visual([-6.9, 4.2, gateZ - 0.3], [6.9, 4.7, gateZ + 0.3], mats.red, false);

  // Checkpoint pads.
  for (const cp of CHECKPOINTS) {
    const r = cp.region;
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    visual([cx - 1.2, cp.spawn.y, cz - 1.2], [cx + 1.2, cp.spawn.y + 0.03, cz + 1.2], mats.white, false);
  }

  return {
    start: START,
    checkpoints: CHECKPOINTS,
    finish: FINISH,
    sections: SECTIONS,
    fallY: -14,
  };
}

/** Section the player is in, based on their z position. */
export function sectionAt(sections: SectionInfo[], z: number): SectionInfo | null {
  for (const s of sections) {
    if (z < s.zMax && z >= s.zMin) return s;
  }
  return null;
}
