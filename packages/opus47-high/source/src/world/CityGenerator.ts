import * as THREE from 'three';

// Builds a wide field of background skyscrapers around the playable area.
// Pure visuals — no collision. Uses InstancedMesh for performance.
export function createBackgroundCity(scene: THREE.Scene) {
  const group = new THREE.Group();
  group.name = 'background-city';

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf0f3f6 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x8db7d6,
    metalness: 0.5,
    roughness: 0.25,
    emissive: 0x1a2a3a,
    emissiveIntensity: 0.05
  });
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0xcbd3da });

  const mats = [whiteMat, glassMat, concreteMat];

  // Deterministic PRNG for reproducible city.
  let seed = 1337;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const buildings: { center: THREE.Vector3; size: THREE.Vector3; matIndex: number }[] = [];

  // Playable corridor runs along +X from -40..360, width ~60 in Z.
  // Fill a 700x700 field around it, skipping the corridor.
  const extent = 500;
  const corridorXMin = -60;
  const corridorXMax = 400;
  const corridorZHalf = 70;

  for (let i = 0; i < 260; i++) {
    const x = (rand() - 0.5) * 2 * extent;
    const z = (rand() - 0.5) * 2 * extent;

    // Keep clear of playable corridor.
    if (x > corridorXMin && x < corridorXMax && z > -corridorZHalf && z < corridorZHalf) continue;

    const w = 18 + rand() * 40;
    const d = 18 + rand() * 40;
    const topY = 20 + rand() * 90;
    const h = topY;
    const matIndex = rand() < 0.45 ? 1 : (rand() < 0.5 ? 0 : 2);

    buildings.push({
      center: new THREE.Vector3(x, h * 0.5, z),
      size: new THREE.Vector3(w, h, d),
      matIndex
    });
  }

  // One InstancedMesh per material for batching.
  const dummy = new THREE.Object3D();
  for (let m = 0; m < mats.length; m++) {
    const count = buildings.filter((b) => b.matIndex === m).length;
    if (count === 0) continue;
    const inst = new THREE.InstancedMesh(geo, mats[m], count);
    inst.castShadow = false;
    inst.receiveShadow = false;
    let i = 0;
    for (const b of buildings) {
      if (b.matIndex !== m) continue;
      dummy.position.copy(b.center);
      dummy.scale.copy(b.size);
      dummy.updateMatrix();
      inst.setMatrixAt(i++, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // Ground plane far below (visual only — player respawns on fall).
  const groundGeo = new THREE.PlaneGeometry(2000, 2000);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0xa2b3c0 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -30;
  group.add(ground);

  scene.add(group);
  return group;
}
