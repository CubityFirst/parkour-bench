import * as THREE from 'three';

export class CityGenerator {
  private scene: THREE.Scene;
  private buildings: THREE.InstancedMesh[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  generate(): void {
    this.createDistantBuildings();
    this.createGround();
  }

  private createDistantBuildings(): void {
    const buildingCount = 150;
    const geometry = new THREE.BoxGeometry(1, 1, 1);

    const materials = [
      new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({
        color: 0x87ceeb,
        roughness: 0.1,
        metalness: 0.8,
        envMapIntensity: 0.5,
      }),
    ];

    for (const material of materials) {
      const mesh = new THREE.InstancedMesh(geometry, material, buildingCount);
      mesh.receiveShadow = true;

      const matrix = new THREE.Matrix4();
      const position = new THREE.Vector3();
      const scale = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();

      let idx = 0;
      for (let i = 0; i < buildingCount && idx < buildingCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 100 + Math.random() * 400;

        position.set(
          Math.cos(angle) * dist,
          0,
          Math.sin(angle) * dist
        );

        const width = 15 + Math.random() * 30;
        const height = 30 + Math.random() * 150;
        const depth = 15 + Math.random() * 30;

        scale.set(width, height, depth);
        position.y = height / 2 - 10;

        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(idx, matrix);
        idx++;
      }

      mesh.instanceMatrix.needsUpdate = true;
      this.scene.add(mesh);
      this.buildings.push(mesh);
    }
  }

  private createGround(): void {
    const geometry = new THREE.PlaneGeometry(2000, 2000);
    const material = new THREE.MeshStandardMaterial({
      color: 0x2a2a3a,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -15;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  dispose(): void {
    for (const mesh of this.buildings) {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose());
      } else {
        mesh.material.dispose();
      }
      this.scene.remove(mesh);
    }
    this.buildings = [];
  }
}
