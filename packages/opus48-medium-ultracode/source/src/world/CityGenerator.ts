import * as THREE from 'three';
import { MAT, UNIT_BOX } from './materials';

/** Small deterministic PRNG so the skyline is stable across reloads. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds a dense backdrop skyline of instanced glass/white towers surrounding
 * the playable route, giving the illusion of a vast city. Non-interactive —
 * no colliders are registered for these.
 */
export function buildBackgroundCity(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'background-city';
  const rand = mulberry32(1337);

  // Two instanced meshes: glass towers and white concrete towers.
  const COUNT = 420;
  const glass = new THREE.InstancedMesh(UNIT_BOX, MAT.glass, COUNT);
  const white = new THREE.InstancedMesh(UNIT_BOX, MAT.roofWhite, COUNT);
  glass.castShadow = false;
  glass.receiveShadow = false;
  white.castShadow = false;
  white.receiveShadow = false;

  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();

  let gi = 0;
  let wi = 0;
  // Scatter towers in a wide band outside the playable corridor (which runs
  // roughly along x in [-12,12], z in [10,-250]).
  for (let i = 0; i < COUNT * 2; i++) {
    const side = rand();
    let x: number;
    let z: number;
    // Keep towers away from the central corridor.
    if (side < 0.5) {
      x = (rand() < 0.5 ? -1 : 1) * (28 + rand() * 180);
      z = 20 - rand() * 320;
    } else {
      x = -120 + rand() * 240;
      z = 40 + rand() * 90 * (rand() < 0.5 ? 1 : -1) + (rand() < 0.5 ? 0 : -330);
    }
    if (Math.abs(x) < 24 && z < 15 && z > -255) continue; // corridor guard

    const w = 10 + rand() * 26;
    const d = 10 + rand() * 26;
    const h = 30 + rand() * 170;
    const baseY = -40;
    pos.set(x, baseY + h / 2, z);
    scl.set(w, h, d);
    m.compose(pos, quat, scl);

    if (rand() < 0.55) {
      if (gi < COUNT) glass.setMatrixAt(gi++, m);
    } else {
      if (wi < COUNT) white.setMatrixAt(wi++, m);
    }
  }
  glass.count = gi;
  white.count = wi;
  glass.instanceMatrix.needsUpdate = true;
  white.instanceMatrix.needsUpdate = true;
  group.add(glass, white);
  return group;
}
