/** Instanced boxes and drums for every building in the city. */
import * as THREE from 'three';
import { CYLINDER_STYLE_OFFSET, type CityBox } from './layout.ts';

export function createBuildings(
  boxes: CityBox[],
  shape: 'box' | 'drum',
  material: THREE.Material,
  shadows: { cast: boolean; receive: boolean },
): THREE.InstancedMesh {
  const geometry =
    shape === 'box' ? new THREE.BoxGeometry(1, 1, 1) : new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1);
  const mesh = new THREE.InstancedMesh(geometry, material, boxes.length);
  const facade = new Float32Array(boxes.length * 4);
  const tint = new Float32Array(boxes.length * 3);
  const matrix = new THREE.Matrix4();
  const styleOffset = shape === 'drum' ? CYLINDER_STYLE_OFFSET : 0;

  boxes.forEach((b, i) => {
    const height = b.y1 - b.y0;
    matrix.makeScale(b.w, height, b.d);
    matrix.setPosition(b.x, b.y0 + height / 2, b.z);
    mesh.setMatrixAt(i, matrix);
    facade.set([b.style + styleOffset, b.seed, 0, 0], i * 4);
    tint.set(b.tint, i * 3);
  });

  geometry.setAttribute('aFacade', new THREE.InstancedBufferAttribute(facade, 4));
  geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = shadows.cast;
  mesh.receiveShadow = shadows.receive;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
