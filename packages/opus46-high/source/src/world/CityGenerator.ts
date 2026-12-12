import * as THREE from 'three';

export class CityGenerator {
  generate(scene: THREE.Scene): void {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xeeeee8, roughness: 0.9 });
    const lightGrayMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.85 });
    const grayMat = new THREE.MeshStandardMaterial({ color: 0xc0c0c0, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8ec8e8,
      roughness: 0.1,
      metalness: 0.5,
    });
    const warmGrayMat = new THREE.MeshStandardMaterial({ color: 0xb0a898, roughness: 0.75 });

    const materials = [whiteMat, whiteMat, lightGrayMat, grayMat, glassMat, warmGrayMat];

    const positions: Array<{ x: number; z: number; w: number; d: number; h: number; matIdx: number }> = [];

    for (let i = 0; i < 300; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 40 + Math.random() * 400;
      const x = Math.cos(angle) * dist;
      const z = 180 + Math.sin(angle) * dist;

      if (x > -25 && x < 25 && z > -30 && z < 390) continue;

      const tooClose = positions.some(p => {
        const dx = p.x - x;
        const dz = p.z - z;
        return dx * dx + dz * dz < 400;
      });
      if (tooClose) continue;

      const w = 10 + Math.random() * 30;
      const d = 10 + Math.random() * 30;
      const h = 15 + Math.random() * 110;
      const matIdx = Math.floor(Math.random() * materials.length);

      positions.push({ x, z, w, d, h, matIdx });
    }

    const grouped = new Map<number, Array<{ x: number; z: number; w: number; d: number; h: number }>>();
    for (const p of positions) {
      let arr = grouped.get(p.matIdx);
      if (!arr) {
        arr = [];
        grouped.set(p.matIdx, arr);
      }
      arr.push(p);
    }

    for (const [matIdx, buildings] of grouped) {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.InstancedMesh(geo, materials[matIdx], buildings.length);
      mesh.receiveShadow = true;
      const dummy = new THREE.Object3D();

      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        dummy.position.set(b.x, b.h / 2 - 10, b.z);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
      scene.add(mesh);
    }

    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x778899, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -15, 180);
    ground.receiveShadow = true;
    scene.add(ground);
  }
}
