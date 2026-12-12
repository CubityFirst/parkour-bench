import * as THREE from 'three';

// Creates purely decorative background city buildings
export class CityGenerator {
  private group: THREE.Group;

  constructor(private scene: THREE.Scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
  }

  build(levelCenterX: number, levelCenterZ: number) {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8ab4d4,
      metalness: 0.3,
      roughness: 0.1,
      transparent: true,
      opacity: 0.85,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xd8d8d8,
      roughness: 0.85,
      metalness: 0.0,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0xb0b8c0,
      roughness: 0.9,
    });

    const rng = mulberry32(42);

    const configs: Array<{ x: number; z: number; w: number; d: number; h: number; matIdx: number }> = [];

    // Generate buildings in a ring around the level
    for (let i = 0; i < 60; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 60 + rng() * 220;
      const x = levelCenterX + Math.cos(angle) * dist;
      const z = levelCenterZ + Math.sin(angle) * dist;
      const w = 8 + rng() * 24;
      const d = 8 + rng() * 24;
      const h = 15 + rng() * 60;
      const matIdx = rng() < 0.4 ? 0 : rng() < 0.5 ? 1 : 2;
      configs.push({ x, z, w, d, h, matIdx });
    }

    // Use instanced meshes per material for performance
    const mats = [glassMat, concreteMat, darkMat];
    for (let m = 0; m < 3; m++) {
      const inGroup = configs.filter(c => c.matIdx === m);
      if (inGroup.length === 0) continue;

      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.InstancedMesh(geo, mats[m], inGroup.length);
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      const dummy = new THREE.Object3D();
      inGroup.forEach((c, i) => {
        dummy.position.set(c.x, c.h / 2, c.z);
        dummy.scale.set(c.w, c.h, c.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    // Ground plane (city ground far below)
    const groundGeo = new THREE.PlaneGeometry(1200, 1200);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x444850, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(levelCenterX, 0, levelCenterZ);
    ground.receiveShadow = true;
    this.group.add(ground);

    // Distant crane-like structures
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2 + 0.4;
      const dist = 100 + rng() * 80;
      this.addCrane(
        levelCenterX + Math.cos(angle) * dist,
        levelCenterZ + Math.sin(angle) * dist
      );
    }
  }

  private addCrane(x: number, z: number) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xcc2200 });
    const shaftGeo = new THREE.BoxGeometry(1.2, 50, 1.2);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.set(x, 25, z);
    this.group.add(shaft);

    const armGeo = new THREE.BoxGeometry(30, 1.2, 1.2);
    const arm = new THREE.Mesh(armGeo, mat);
    arm.position.set(x + 10, 50, z);
    this.group.add(arm);
  }
}

// Simple deterministic RNG (mulberry32)
function mulberry32(seed: number): () => number {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
