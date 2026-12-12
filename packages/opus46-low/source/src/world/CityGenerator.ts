import * as THREE from 'three';

export class CityGenerator {
  scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  generate() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x88bbdd, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.8 });

    const count = 120;
    const spread = 500;

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * spread * 2;
      const z = (Math.random() - 0.5) * spread * 2;

      // Skip buildings near the playable area
      if (Math.abs(x) < 40 && z > -230 && z < 20) continue;

      const w = 8 + Math.random() * 25;
      const d = 8 + Math.random() * 25;
      const h = 15 + Math.random() * 80;

      const mat = Math.random() > 0.3 ? whiteMat : (Math.random() > 0.5 ? glassMat : darkMat);
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.scene.add(mesh);
    }

    // Ground plane far below
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.9 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -5;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }
}
