import * as THREE from 'three';

/**
 * Purely decorative background skyline. Placed far outside the playable
 * rooftop path so it needs no colliders — it exists only to sell scale.
 */
export class CityGenerator {
  group = new THREE.Group();

  constructor() {
    this.buildSkyline();
    this.buildHaze();
  }

  private buildSkyline() {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8fb3d9,
      metalness: 0.3,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.8 });
    const geo = new THREE.BoxGeometry(1, 1, 1);

    const count = 140;
    const glassMesh = new THREE.InstancedMesh(geo, glassMat, count);
    const whiteMesh = new THREE.InstancedMesh(geo, whiteMat, count);
    glassMesh.castShadow = false;
    whiteMesh.castShadow = false;
    glassMesh.receiveShadow = false;
    whiteMesh.receiveShadow = false;

    const dummy = new THREE.Object3D();
    let glassIndex = 0;
    let whiteIndex = 0;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 90 + Math.random() * 260;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius - 60;
      const height = 20 + Math.random() * 140;
      const width = 10 + Math.random() * 22;
      const depth = 10 + Math.random() * 22;

      dummy.position.set(x, height / 2 - 4, z);
      dummy.scale.set(width, height, depth);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();

      if (Math.random() < 0.4) {
        glassMesh.setMatrixAt(glassIndex++, dummy.matrix);
      } else {
        whiteMesh.setMatrixAt(whiteIndex++, dummy.matrix);
      }
    }
    glassMesh.count = glassIndex;
    whiteMesh.count = whiteIndex;
    glassMesh.instanceMatrix.needsUpdate = true;
    whiteMesh.instanceMatrix.needsUpdate = true;

    this.group.add(glassMesh, whiteMesh);
  }

  private buildHaze() {
    const hazeMat = new THREE.MeshBasicMaterial({
      color: 0xcfe3f5,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const hazeGeo = new THREE.CylinderGeometry(420, 420, 60, 32, 1, true);
    const haze = new THREE.Mesh(hazeGeo, hazeMat);
    haze.position.set(0, -10, -60);
    this.group.add(haze);
  }
}
