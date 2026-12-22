import * as THREE from 'three';

export class CityGenerator {
  private scene: THREE.Scene;

  private buildingMaterial: THREE.MeshStandardMaterial;
  private glassMaterial: THREE.MeshStandardMaterial;
  private accentMaterial: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.buildingMaterial = new THREE.MeshStandardMaterial({
      color: 0xe5e5e5,
      roughness: 0.9
    });

    this.glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.7
    });

    this.accentMaterial = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.5
    });
  }

  generate() {
    this.generateSkyline(-200, -400, 150);
    this.generateSkyline(200, -400, 150);
    this.generateSkyline(0, -500, 100);

    this.generateDistantBuildings();
  }

  private generateSkyline(centerX: number, centerZ: number, spread: number) {
    const numBuildings = 25 + Math.floor(Math.random() * 15);

    const buildingGeos: THREE.BoxGeometry[] = [];
    const positions: { x: number; y: number; z: number; geo: THREE.BoxGeometry; glass: boolean }[] = [];

    for (let i = 0; i < numBuildings; i++) {
      const x = centerX + (Math.random() - 0.5) * spread * 2;
      const z = centerZ + (Math.random() - 0.5) * spread;
      const width = 15 + Math.random() * 25;
      const depth = 15 + Math.random() * 25;
      const height = 30 + Math.random() * 120;

      const geo = new THREE.BoxGeometry(width, height, depth);
      buildingGeos.push(geo);

      positions.push({
        x,
        y: -50 + height / 2,
        z,
        geo,
        glass: Math.random() > 0.6
      });
    }

    for (const pos of positions) {
      const material = pos.glass ? this.glassMaterial : this.buildingMaterial;
      const mesh = new THREE.Mesh(pos.geo, material);
      mesh.position.set(pos.x, pos.y, pos.z);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.scene.add(mesh);

      if (Math.random() > 0.7) {
        const antennaHeight = 5 + Math.random() * 15;
        const antennaGeo = new THREE.CylinderGeometry(0.3, 0.3, antennaHeight, 6);
        const antenna = new THREE.Mesh(antennaGeo, this.accentMaterial);
        antenna.position.set(pos.x, pos.y + pos.geo.parameters.height / 2 + antennaHeight / 2, pos.z);
        this.scene.add(antenna);
      }
    }
  }

  private generateDistantBuildings() {
    const instanceCount = 200;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const instancedMesh = new THREE.InstancedMesh(geo, this.buildingMaterial, instanceCount);
    instancedMesh.castShadow = false;
    instancedMesh.receiveShadow = false;

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();

    for (let i = 0; i < instanceCount; i++) {
      const angle = (i / instanceCount) * Math.PI * 2;
      const radius = 400 + Math.random() * 300;

      position.set(
        Math.cos(angle) * radius,
        -50 + Math.random() * 60,
        -150 + Math.sin(angle) * radius * 0.5
      );

      scale.set(
        20 + Math.random() * 30,
        40 + Math.random() * 100,
        20 + Math.random() * 30
      );

      position.y += scale.y / 2;

      matrix.compose(position, quaternion, scale);
      instancedMesh.setMatrixAt(i, matrix);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(instancedMesh);
  }
}
