import * as THREE from 'three';

/**
 * Generates a non-collidable background skyline of glass skyscrapers
 * surrounding the playable rooftop level, using a single instanced mesh
 * per visual variant to keep draw calls low.
 */
export class CityGenerator {
  group = new THREE.Group();

  constructor(playRadius: number, buildingCount = 140) {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8fb4d9,
      metalness: 0.3,
      roughness: 0.15,
      emissive: 0x1c2b3a,
      emissiveIntensity: 0.15,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.9, metalness: 0.0 });

    const geo = new THREE.BoxGeometry(1, 1, 1);

    const glassInstances = Math.floor(buildingCount * 0.6);
    const whiteInstances = buildingCount - glassInstances;

    const glassMesh = new THREE.InstancedMesh(geo, glassMat, glassInstances);
    const whiteMesh = new THREE.InstancedMesh(geo, whiteMat, whiteInstances);
    glassMesh.castShadow = false;
    glassMesh.receiveShadow = false;
    whiteMesh.castShadow = false;
    whiteMesh.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const minR = playRadius + 15;
    const maxR = playRadius + 160;

    let gi = 0;
    let wi = 0;
    for (let i = 0; i < buildingCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = minR + Math.random() * (maxR - minR);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const width = 6 + Math.random() * 14;
      const depth = 6 + Math.random() * 14;
      const height = 20 + Math.random() * 90 + (radius - minR) * 0.15;

      dummy.position.set(x, height / 2 - 2, z);
      dummy.scale.set(width, height, depth);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();

      if (i % 3 === 0 && wi < whiteInstances) {
        whiteMesh.setMatrixAt(wi++, dummy.matrix);
      } else if (gi < glassInstances) {
        glassMesh.setMatrixAt(gi++, dummy.matrix);
      } else if (wi < whiteInstances) {
        whiteMesh.setMatrixAt(wi++, dummy.matrix);
      }
    }
    glassMesh.count = gi;
    whiteMesh.count = wi;
    glassMesh.instanceMatrix.needsUpdate = true;
    whiteMesh.instanceMatrix.needsUpdate = true;

    this.group.add(glassMesh, whiteMesh);
  }
}
