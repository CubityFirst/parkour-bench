import * as THREE from 'three';

/**
 * Purely decorative background skyline — no collision. Uses a handful of
 * instanced meshes so hundreds of buildings cost only a few draw calls.
 */
export class CityGenerator {
  group = new THREE.Group();

  constructor(seed = 1337) {
    let rngState = seed;
    const rand = () => {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    };

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xe7ebef,
      roughness: 0.9,
      metalness: 0,
      fog: true,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9fc3dd,
      roughness: 0.15,
      metalness: 0.6,
      fog: true,
    });

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    const ringCount = 3;
    const perRing = [70, 90, 110];
    const baseRadius = 85;
    const ringGap = 55;

    for (let ring = 0; ring < ringCount; ring++) {
      const count = perRing[ring];
      const radius = baseRadius + ring * ringGap;
      const isGlassRing = ring % 2 === 1;
      const mesh = new THREE.InstancedMesh(boxGeo, isGlassRing ? glassMat : concreteMat, count);
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand() * 0.15;
        const r = radius + rand() * ringGap * 0.8;
        const height = 18 + rand() * 110 + ring * 20;
        const width = 10 + rand() * 18;
        const depth = 10 + rand() * 18;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        dummy.position.set(x, height / 2 - 2, z);
        dummy.scale.set(width, height, depth);
        dummy.rotation.y = rand() * Math.PI;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.matrixAutoUpdate = false;
        obj.updateMatrix();
      }
    });
  }
}
