import * as THREE from 'three';
import { CollisionWorld, makeBox, Box } from './CollisionWorld';

/** Rectangular trigger on the XZ plane. */
export interface Zone { x0: number; x1: number; z0: number; z1: number; }

export interface Checkpoint {
  id: number;
  name: string;
  /** Spawn position (feet) used when respawning here. */
  spawn: { x: number; y: number; z: number; yaw: number };
  zone: Zone;
}

export interface LevelData {
  spawn: Checkpoint['spawn'];
  checkpoints: Checkpoint[];
  finish: Zone;
  /** Hints shown when the player enters a zone. */
  hints: { zone: Zone; text: string }[];
  /** Y below which the player is considered to have fallen. */
  killY: number;
  /** Animated objects (updated each frame by Level.update). */
  update(time: number): void;
}

// Shared materials (created once, reused everywhere).
const MAT = {
  white: new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.85, metalness: 0 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xd3d8de, roughness: 0.95, metalness: 0 }),
  red: new THREE.MeshStandardMaterial({ color: 0xe0202c, roughness: 0.55, metalness: 0, emissive: 0x300006 }),
  redGlow: new THREE.MeshStandardMaterial({ color: 0xff2a3a, roughness: 0.4, emissive: 0x550008 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9cc4e4, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.9 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3b424b, roughness: 0.8 }),
  railing: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
  checkpoint: new THREE.MeshStandardMaterial({ color: 0xff3b4b, emissive: 0xaa0010, roughness: 0.3, transparent: true, opacity: 0.55 }),
};

const UNIT = new THREE.BoxGeometry(1, 1, 1);

/** Adds a solid box to both the scene and the collision world. */
function solid(scene: THREE.Scene, world: CollisionWorld, box: Box, mat: THREE.Material, castShadow = true): void {
  const w = box.max.x - box.min.x, h = box.max.y - box.min.y, d = box.max.z - box.min.z;
  const mesh = new THREE.Mesh(UNIT, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  world.add(box);
}

/**
 * Rooftop slab. Top surface at `top`, extends `thick` below so it reads as a building.
 * Built as a collidable floor plus a visible concrete body.
 */
function roof(scene: THREE.Scene, world: CollisionWorld, x0: number, x1: number, z0: number, z1: number, top: number, opts: { tag?: Box['tag']; mat?: THREE.Material } = {}): void {
  const thick = 40; // deep enough to read as a building, not a floating slab
  const body = makeBox(x0, top - thick, z0, x1, top, z1, opts.tag ?? 'floor');
  solid(scene, world, body, opts.mat ?? MAT.white);
  // Concrete parapet edges so every rooftop has readable borders.
  const e = 0.25;
  solid(scene, world, makeBox(x0, top, z0, x0 + e, top + 0.12, z1, undefined), MAT.concrete, false);
  solid(scene, world, makeBox(x1 - e, top, z0, x1, top + 0.12, z1, undefined), MAT.concrete, false);
}

/** Red accent block (vault obstacle, duct, etc.). */
function redBlock(scene: THREE.Scene, world: CollisionWorld, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, tag: Box['tag']): void {
  solid(scene, world, makeBox(x0, y0, z0, x1, y1, z1, tag, true), tag === 'vault' ? MAT.red : MAT.redGlow);
}

/** Overhead beam with a bottom at `y0` and top at `y1`. Player must slide under it. */
function beam(scene: THREE.Scene, world: CollisionWorld, x0: number, x1: number, z: number, y0: number, y1: number): void {
  solid(scene, world, makeBox(x0, y0, z - 0.6, x1, y1, z + 0.6, 'hazard'), MAT.dark, true);
}

/** Red finish gate / checkpoint marker (non-solid glow column). */
function marker(scene: THREE.Scene, x: number, z: number, height: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(UNIT, mat);
  m.scale.set(0.5, height, 0.5);
  m.position.set(x, height / 2, z);
  scene.add(m);
  return m;
}

/** Background skyline: instanced glass towers and white blocks, placed outside the playable area. */
function buildCity(scene: THREE.Scene): void {
  const rng = mulberry32(1337);
  const COUNT = 260;
  const glass = new THREE.InstancedMesh(UNIT, MAT.glass, COUNT);
  const white = new THREE.InstancedMesh(UNIT, MAT.concrete, COUNT);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let gi = 0, wi = 0;
  for (let i = 0; i < COUNT; i++) {
    // Ring of buildings in a band well outside the level's footprint (x beyond +-60, or far -z).
    const side = rng();
    let x: number, z: number;
    if (side < 0.45) { x = (rng() < 0.5 ? -1 : 1) * (60 + rng() * 120); z = -180 + rng() * 260; }
    else { x = -120 + rng() * 240; z = rng() < 0.5 ? 40 + rng() * 60 : -220 - rng() * 150; }
    const h = 25 + Math.pow(rng(), 2) * 160;
    const w = 10 + rng() * 14;
    const d = 10 + rng() * 14;
    const isGlass = rng() < 0.55;
    m.compose(new THREE.Vector3(x, h / 2 - 20, z), q, new THREE.Vector3(w, h, d));
    if (isGlass && gi < COUNT) glass.setMatrixAt(gi++, m);
    else if (wi < COUNT) white.setMatrixAt(wi++, m);
  }
  glass.count = gi; white.count = wi;
  glass.castShadow = false; white.castShadow = false;
  scene.add(glass, white);
}

/** Small seeded RNG so the city is identical every load. */
function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds the complete level along the -Z axis. The route is six sections:
 * 1 tutorial, 2 rooftop jumps, 3 slide challenge, 4 wall run,
 * 5 combination (vault + ledge + jumps), 6 final sprint to the red finish gate.
 */
export function buildLevel(scene: THREE.Scene, world: CollisionWorld): LevelData {
  // Sky-side lighting is set in main.ts; here we only build geometry.
  buildCity(scene);

  // ---- Section 1: Movement tutorial (z 0 .. -26) ----
  roof(scene, world, -12, 12, -26, 0, 0);
  redBlock(scene, world, -2.5, 2.5, -12, -11, 0, 0.9, 'vault'); // small vault obstacle
  // Short gap at z -26..-29 (3m, walk/short jump). Landing roof beyond.

  // ---- Section 2: Rooftop jumps (z -29 .. -58) ----
  roof(scene, world, -10, 10, -29, -36, 0);
  roof(scene, world, -10, 10, -40, -47, -1.0);       // 4m gap, sprint jump lands lower
  roof(scene, world, -10, 10, -51, -58, 0.6);        // 4m gap up to a small step
  // Red jump markers at takeoff points.
  marker(scene, 0, -36.6, 0.6, MAT.checkpoint);
  marker(scene, 0, -47.6, 0.6, MAT.checkpoint);

  // ---- Section 3: Sliding challenge (z -58 .. -80) ----
  roof(scene, world, -10, 10, -58, -80, 0.6);
  // Low red ventilation structures (vaultable, which keeps the route readable).
  redBlock(scene, world, -4, 4, -62, -60.6, 0.6, 1.4, 'vault');
  // Overhead beams: standing collides (feet..1.7), sliding (0.85) passes beneath (bottom 1.15).
  beam(scene, world, -10, 10, -66, 1.15, 2.4);
  beam(scene, world, -10, 10, -72, 1.15, 2.4);

  // ---- Section 4: Wall run (z -80 .. -104) ----
  roof(scene, world, -10, 10, -80, -86, 0.6);        // launch roof, edge at -86
  // Gap z -86..-96 cannot be crossed by a normal jump. The wall stands on the gap's east side
  // (x -1 .. 0) and the player runs along its west face.
  const wallRun = makeBox(-1, 0, -96, 0, 6, -86, 'wallrun', true);
  solid(scene, world, wallRun, MAT.redGlow);
  roof(scene, world, -10, 10, -96, -104, 0.6);       // landing roof
  // Wall-run guide: red coping along the wall top for runner vision.
  solid(scene, world, makeBox(-1.05, 6, -96, 0.05, 6.15, -86, undefined, true), MAT.redGlow, false);

  // ---- Section 5: Parkour combination (z -104 .. -130) ----
  roof(scene, world, -10, 10, -104, -114, 0.6);
  redBlock(scene, world, -3, 3, -108, -107, 0.6, 1.6, 'vault'); // vault block in the centre
  // 4m gap to a lower roof, then a mantle onto a higher roof.
  roof(scene, world, -10, 10, -118, -124, 0.0);
  // Ledge: front face of the higher roof; player mantles from below.
  roof(scene, world, -10, 10, -124, -130, 1.6, { tag: 'ledge' });
  redBlock(scene, world, -10, 10, -124, -123.8, 1.6, 1.61, 'ledge'); // red edge accent

  // ---- Section 6: Final sprint (z -130 .. -156) ----
  roof(scene, world, -10, 10, -130, -136, 1.6);
  roof(scene, world, -10, 10, -140, -146, 1.2);
  roof(scene, world, -10, 10, -150, -156, 0.8);
  marker(scene, -9.5, -156, 6, MAT.redGlow); // finish gate posts
  marker(scene, 9.5, -156, 6, MAT.redGlow);
  const gateTop = new THREE.Mesh(UNIT, MAT.redGlow);
  gateTop.scale.set(19, 0.5, 0.5);
  gateTop.position.set(0, 6, -156);
  scene.add(gateTop);

  const checkpoints: Checkpoint[] = [
    { id: 0, name: 'START', spawn: { x: 0, y: 0, z: -3, yaw: 0 }, zone: { x0: -12, x1: 12, z0: -2, z1: 0 } },
    { id: 1, name: 'CHECKPOINT 1', spawn: { x: 0, y: 0, z: -31, yaw: 0 }, zone: { x0: -10, x1: 10, z0: -31, z1: -29 } },
    { id: 2, name: 'CHECKPOINT 2', spawn: { x: 0, y: 0.6, z: -60, yaw: 0 }, zone: { x0: -10, x1: 10, z0: -60, z1: -58 } },
    { id: 3, name: 'CHECKPOINT 3', spawn: { x: 0, y: 0.6, z: -82, yaw: 0 }, zone: { x0: -10, x1: 10, z0: -82, z1: -80 } },
    { id: 4, name: 'CHECKPOINT 4', spawn: { x: 0, y: 0.6, z: -106, yaw: 0 }, zone: { x0: -10, x1: 10, z0: -106, z1: -104 } },
    { id: 5, name: 'CHECKPOINT 5', spawn: { x: 0, y: 0.0, z: -126, yaw: 0 }, zone: { x0: -10, x1: 10, z0: -126, z1: -124 } },
  ];
  for (const cp of checkpoints.slice(1)) {
    marker(scene, cp.zone.x0 + 0.5, cp.zone.z0 + 0.5, 3, MAT.checkpoint);
  }

  const hints: LevelData['hints'] = [
    { zone: { x0: -12, x1: 12, z0: -12.5, z1: -10.5 }, text: 'Press E to vault the red block' },
    { zone: { x0: -12, x1: 12, z0: -24, z1: -22 }, text: 'Sprint (Shift) + Jump over the gap' },
    { zone: { x0: -10, x1: 10, z0: -62, z1: -66 }, text: 'Hold Ctrl / C to slide under the beams' },
    { zone: { x0: -10, x1: 10, z0: -84, z1: -88 }, text: 'Jump at the wall, then hold forward to wall run' },
    { zone: { x0: -10, x1: 10, z0: -110, z1: -112 }, text: 'Vault the red block, then jump the gap' },
    { zone: { x0: -10, x1: 10, z0: -127, z1: -129 }, text: 'Mantle the ledge: jump into it' },
  ];

  return {
    spawn: checkpoints[0].spawn,
    checkpoints,
    finish: { x0: -10, x1: 10, z0: -152, z1: -156 },
    hints,
    killY: -18,
    update(_time: number) { /* static level; reserved for animated pieces */ },
  };
}
