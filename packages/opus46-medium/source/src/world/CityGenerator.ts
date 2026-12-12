import * as THREE from 'three';

export class CityGenerator {
  generate(scene: THREE.Scene) {
    const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
    const materials = [
      new THREE.MeshStandardMaterial({ color: 0xd0d0d0, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0xc8c8c8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0x88aacc, roughness: 0.2, metalness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x90b0d0, roughness: 0.1, metalness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.9 }),
    ];

    const count = 300;
    const dummy = new THREE.Object3D();
    const instancedMeshes: THREE.InstancedMesh[] = [];

    for (const mat of materials) {
      const im = new THREE.InstancedMesh(buildingGeo, mat, Math.ceil(count / materials.length));
      im.castShadow = false;
      im.receiveShadow = false;
      instancedMeshes.push(im);
    }

    let idx = 0;
    const spread = 400;
    const minDist = 60;

    for (let i = 0; i < count; i++) {
      let x = (Math.random() - 0.5) * spread;
      let z = (Math.random() - 0.5) * spread;

      if (Math.abs(x) < minDist && Math.abs(z) < minDist) {
        x += Math.sign(x || 1) * minDist;
      }

      const w = 8 + Math.random() * 25;
      const h = 20 + Math.random() * 100;
      const d = 8 + Math.random() * 25;

      const meshIdx = idx % instancedMeshes.length;
      const instanceIdx = Math.floor(idx / instancedMeshes.length);
      const mesh = instancedMeshes[meshIdx];

      if (instanceIdx < mesh.count) {
        dummy.position.set(x, h / 2 - 10, z);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        mesh.setMatrixAt(instanceIdx, dummy.matrix);
      }
      idx++;
    }

    for (const im of instancedMeshes) {
      im.instanceMatrix.needsUpdate = true;
      scene.add(im);
    }

    const groundGeo = new THREE.PlaneGeometry(600, 600);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -15;
    ground.receiveShadow = true;
    scene.add(ground);
  }
}
