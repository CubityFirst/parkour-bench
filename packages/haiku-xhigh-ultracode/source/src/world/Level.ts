import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../types';
import { CollisionWorld } from './CollisionWorld';
import { MaterialKey, Materials, createMaterials } from './Materials';

export interface Zone {
  min: Vec3;
  max: Vec3;
}

export interface Checkpoint {
  name: string;
  /** Feet position used when respawning here. */
  feet: Vec3;
  zone: Zone;
}

export interface HintZone {
  zone: Zone;
  text: string;
}

export interface LevelData {
  spawn: Vec3;
  checkpoints: Checkpoint[];
  finish: Zone;
  hints: HintZone[];
}

/**
 * Collects box geometry per material and merges each bucket into one mesh,
 * so the whole level renders in a handful of draw calls.
 */
class GeometryBuckets {
  private readonly buckets = new Map<MaterialKey, THREE.BufferGeometry[]>();

  add(min: Vec3, max: Vec3, key: MaterialKey): void {
    const size = { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
    const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
    geo.translate(min.x + size.x / 2, min.y + size.y / 2, min.z + size.z / 2);
    const list = this.buckets.get(key) ?? [];
    list.push(geo);
    this.buckets.set(key, list);
  }

  flushInto(scene: THREE.Scene, materials: Materials): void {
    for (const [key, list] of this.buckets) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, materials[key]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `level-${key}`;
      scene.add(mesh);
    }
    this.buckets.clear();
  }
}

/**
 * Builds the rooftop level. Solid boxes feed the collision world and the mesh
 * buckets together; decorative boxes only add visuals. Route layout runs along -Z.
 *
 *  Section 1  tutorial rooftop, crate to vault, first 5 m gap
 *  Section 2  rooftop jumps with step-ups and step-downs (red lips)
 *  Section 3  sliding challenge under red duct beams
 *  Section 4  10 m gap that needs the red wall run on the left side
 *  Section 5  mantle ledge, duct vault, beam slide, gap
 *  Section 6  final sprint across small rooftops to the red finish gate
 */
export function buildLevel(scene: THREE.Scene, world: CollisionWorld): LevelData {
  const materials = createMaterials();
  const buckets = new GeometryBuckets();

  const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, key: MaterialKey, tag: 'solid' | 'wallrun' = 'solid') => {
    const min = { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) };
    const max = { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) };
    world.add(min, max, tag);
    buckets.add(min, max, key);
  };

  const decor = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, key: MaterialKey) => {
    const min = { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) };
    const max = { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) };
    buckets.add(min, max, key);
  };

  /** A rooftop slab whose walkable top is at `top`. */
  const roof = (x0: number, x1: number, z0: number, z1: number, top: number) => {
    solid(x0, x1, top - 14, top, z0, z1, 'roof');
  };

  /** Red lip strip marking a jump takeoff edge. Visual only, so it never blocks movement. */
  const lip = (x0: number, x1: number, z0: number, z1: number, top: number) => {
    decor(x0, x1, top, top + 0.03, z0, z1, 'red');
  };

  // ---------------------------------------------------------------------------
  // Section 1: tutorial rooftop
  // ---------------------------------------------------------------------------
  roof(-12, 12, -24, 10, 0);
  lip(-12, 12, -24.6, -24.2, 0);
  // Low crate to vault or jump over.
  solid(-2, 2, 0, 0.9, -10, -8.6, 'white');
  decor(-2, 2, 0.9, 0.93, -10, -8.6, 'red');
  // Rooftop structures for silhouette.
  solid(7, 10.5, 0, 1.4, -16, -13, 'gray');
  solid(-10.5, -8, 0, 0.7, -18, -16, 'gray');

  // ---------------------------------------------------------------------------
  // Section 2: rooftop jumps
  // ---------------------------------------------------------------------------
  roof(-12, 12, -40, -29, 0);
  lip(-12, 12, -39.6, -39.2, 0);
  roof(-8, 8, -53, -45, 0.9);
  lip(-8, 8, -52.6, -52.2, 0.9);
  // Red vent on the step-up roof.
  solid(4.5, 7, 0.9, 2.6, -49.5, -47.5, 'red');
  roof(-8, 8, -66, -58.5, 0);
  lip(-8, 8, -65.6, -65.2, 0);
  roof(-10, 10, -102, -72, 0);

  // ---------------------------------------------------------------------------
  // Section 3: sliding challenge (beams are red ducts with a 1.0 m clearance)
  // ---------------------------------------------------------------------------
  const beamZ = [-84, -90, -96];
  for (const z of beamZ) {
    solid(-9.6, 9.6, 1.0, 1.5, z - 0.5, z + 0.5, 'red');
    solid(-9.8, -9.4, 0, 1.0, z - 0.5, z + 0.5, 'gray');
    solid(9.4, 9.8, 0, 1.0, z - 0.5, z + 0.5, 'gray');
  }
  solid(4, 6.5, 0, 0.7, -88.5, -87.2, 'gray');
  solid(-6.5, -4, 0, 0.7, -93.5, -92.2, 'gray');
  // Red edge guide leading to the wall run on the left.
  lip(-10, -9.4, -102, -82, 0);

  // ---------------------------------------------------------------------------
  // Section 4: 11 m gap, red wall run on the left side (empty void between -102 and -113).
  // 11 m, not 10: at 10 m a sprint jump could still catch the far lip by ledge recovery.
  // ---------------------------------------------------------------------------
  solid(-10.6, -10, -6, 5, -113.5, -101.5, 'red', 'wallrun');
  decor(-10.6, -10, 5, 5.2, -113.5, -101.5, 'red');
  roof(-10, 10, -125, -113, 0);
  lip(-10, 10, -124.6, -124.2, 0);

  // ---------------------------------------------------------------------------
  // Section 5: mantle, duct vault, beam slide
  // ---------------------------------------------------------------------------
  // Raised block: mantle from the front face (ledge top 1.6 m).
  roof(-10, 10, -150, -125, 1.6);
  // Duct across the full width: thin, low (0.6 above the deck) -> vault.
  solid(-10, 10, 1.6, 2.2, -137.2, -136, 'red');
  // Beam at 2.6 m clearance: stand = blocked, crouch = passes.
  solid(-9.6, 9.6, 2.6, 3.1, -145.3, -144.5, 'red');
  solid(-9.8, -9.4, 1.6, 2.6, -145.3, -144.5, 'gray');
  solid(9.4, 9.8, 1.6, 2.6, -145.3, -144.5, 'gray');

  // ---------------------------------------------------------------------------
  // Gap F and Section 6: final sprint
  // ---------------------------------------------------------------------------
  roof(-8, 8, -162, -155.5, 0.6);
  lip(-8, 8, -161.6, -161.2, 0.6);
  roof(-6, 6, -172, -166.5, 1.2);
  lip(-6, 6, -171.6, -171.2, 1.2);
  roof(-6, 6, -183, -177, 0.6);
  lip(-6, 6, -182.6, -182.2, 0.6);
  roof(-10, 10, -200, -188, 0);

  // Red finish gate (visual): posts and crossbar over the last platform.
  decor(-9.6, -8.6, 0, 5.2, -190.8, -189.2, 'red');
  decor(8.6, 9.6, 0, 5.2, -190.8, -189.2, 'red');
  decor(-9.6, 9.6, 4.6, 5.2, -190.8, -189.2, 'red');

  buckets.flushInto(scene, materials);

  return {
    spawn: { x: 0, y: 0, z: 6 },
    checkpoints: [
      { name: 'Start', feet: { x: 0, y: 0, z: 6 }, zone: zone(-12, 12, -1, 4, 2, 10) },
      { name: 'Rooftop jumps', feet: { x: 0, y: 0.9, z: -48 }, zone: zone(-8, 8, -1, 4, -52, -45) },
      { name: 'Slide challenge', feet: { x: 0, y: 0, z: -75 }, zone: zone(-10, 10, -1, 4, -80, -73) },
      { name: 'Wall run', feet: { x: 0, y: 0, z: -117 }, zone: zone(-10, 10, -1, 4, -120, -113) },
      { name: 'Combination', feet: { x: 0, y: 1.6, z: -131 }, zone: zone(-10, 10, 0, 4, -133, -127) },
      { name: 'Final sprint', feet: { x: 0, y: 0.6, z: -158 }, zone: zone(-8, 8, -1, 4, -161, -156) },
      { name: 'Last rooftop', feet: { x: 0, y: 0.6, z: -180 }, zone: zone(-6, 6, -1, 4, -182, -178) },
    ],
    finish: zone(-10, 10, -1, 7, -199.5, -190),
    hints: [
      { zone: zone(-12, 12, -1, 5, 0, 10), text: 'W A S D to move  ·  SHIFT to sprint  ·  SPACE to jump' },
      { zone: zone(-3, 3, -1, 4, -14, -7), text: 'E to vault low obstacles' },
      { zone: zone(-12, 12, -1, 6, -33, -28), text: 'Sprint, then jump the gap' },
      { zone: zone(-10, 10, -1, 4, -84, -76), text: 'CTRL while running to slide under the ducts' },
      { zone: zone(-10, -8, -1, 5, -112, -99), text: 'Jump at the red wall to wall-run across the gap' },
      { zone: zone(-10, 10, -1, 4, -128, -122), text: 'Press E at the ledge to mantle up' },
      { zone: zone(-10, 10, 1, 4, -140, -134), text: 'E to vault the duct' },
      { zone: zone(-10, 10, 1, 4, -148, -143), text: 'Hold CTRL to slide under the beam' },
    ],
  };
}

function zone(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Zone {
  return {
    min: { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) },
    max: { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) },
  };
}
