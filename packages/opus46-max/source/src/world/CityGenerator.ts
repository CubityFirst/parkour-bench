import * as THREE from 'three';

export class CityGenerator {
  generate(scene: THREE.Scene) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x88bbdd,
      metalness: 0.9,
      roughness: 0.15,
      transparent: true,
      opacity: 0.6,
      envMapIntensity: 0.5,
    });

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xd0d0d0,
      roughness: 0.85,
    });

    const darkConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xa0a0a0,
      roughness: 0.9,
    });

    const buildings: { x: number; z: number; w: number; d: number; h: number; mat: THREE.Material }[] = [];
    const rng = this.seededRandom(42);

    for (let i = 0; i < 80; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 60 + rng() * 300;
      const x = Math.cos(angle) * dist + (rng() - 0.5) * 40;
      const z = Math.sin(angle) * dist + 170;
      const w = 8 + rng() * 25;
      const d = 8 + rng() * 25;
      const h = 20 + rng() * 120;
      const mat = rng() > 0.4 ? glassMat : (rng() > 0.5 ? concreteMat : darkConcreteMat);
      buildings.push({ x, z, w, d, h, mat });
    }

    for (let i = 0; i < 40; i++) {
      const x = -80 + rng() * 160;
      const z = -60 + rng() * 400;
      const w = 10 + rng() * 20;
      const d = 10 + rng() * 20;
      const h = 15 + rng() * 60;

      const tooClose = Math.abs(x) < 25 && z > -10 && z < 360;
      if (tooClose) continue;

      const mat = rng() > 0.5 ? glassMat : concreteMat;
      buildings.push({ x, z, w, d, h, mat });
    }

    const sharedGeometries = new Map<string, THREE.BoxGeometry>();
    const getGeometry = (w: number, h: number, d: number) => {
      const key = `${w.toFixed(1)}_${h.toFixed(1)}_${d.toFixed(1)}`;
      if (!sharedGeometries.has(key)) {
        sharedGeometries.set(key, new THREE.BoxGeometry(w, h, d));
      }
      return sharedGeometries.get(key)!;
    };

    for (const b of buildings) {
      const geo = getGeometry(b.w, b.h, b.d);
      const mesh = new THREE.Mesh(geo, b.mat);
      mesh.position.set(b.x, b.h / 2 - 50, b.z);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      scene.add(mesh);
    }

    // Ground plane far below
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x8899aa, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -55;
    ground.receiveShadow = false;
    scene.add(ground);
  }

  private seededRandom(seed: number): () => number {
    let s = seed;
    return () => {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
}
