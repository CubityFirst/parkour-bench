/* ============================================================================
   CityGenerator — the background metropolis.

   Hundreds of buildings rendered as a handful of InstancedMeshes (one draw call
   per material) scattered around and below the play corridor, fading into haze.
   Purely visual: none of this is in the collision world.
   ========================================================================== */

import * as THREE from 'three';
import { Materials } from './Materials';

function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCity(mats: Materials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'city';
  const rng = mulberry32(90210);

  const buckets: Record<'glass' | 'roof' | 'concrete', THREE.Matrix4[]> = {
    glass: [], roof: [], concrete: [],
  };
  const dummy = new THREE.Object3D();

  // Grid of plots, skipping the playable corridor.
  for (let x = -300; x <= 300; x += 24) {
    for (let z = 110; z >= -430; z -= 24) {
      const inCorridor = Math.abs(x) < 24 && z < 34 && z > -308;
      if (inCorridor) continue;

      const jx = x + (rng() - 0.5) * 14;
      const jz = z + (rng() - 0.5) * 14;
      const dist = Math.hypot(jx, jz + 150);

      const w = 8 + rng() * 14;
      const d = 8 + rng() * 14;
      // Buildings closer to the course are shorter (below the rooftops); the far
      // ring rises into a skyline.
      const far = Math.min(1, dist / 320);
      const topY = 8 + rng() * (18 + far * 46);
      const base = -42;
      const h = topY - base;

      dummy.position.set(jx, base + h / 2, jz);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = (rng() - 0.5) * 0.3;
      dummy.updateMatrix();

      const r = rng();
      const kind = r < 0.42 ? 'glass' : r < 0.72 ? 'roof' : 'concrete';
      buckets[kind].push(dummy.matrix.clone());
    }
  }

  const geo = new THREE.BoxGeometry(1, 1, 1);
  (['glass', 'roof', 'concrete'] as const).forEach((kind) => {
    const list = buckets[kind];
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(geo, mats.get(kind), list.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    for (let i = 0; i < list.length; i++) inst.setMatrixAt(i, list[i]);
    inst.instanceMatrix.needsUpdate = true;
    inst.frustumCulled = false;
    group.add(inst);
  });

  // Hazy city floor far below, to fill the void beneath the rooftops.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400),
    new THREE.MeshBasicMaterial({ color: 0xcdddee }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -44, -150);
  group.add(floor);

  return group;
}
