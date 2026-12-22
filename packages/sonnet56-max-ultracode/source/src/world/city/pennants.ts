/** Orange pennants snapping in the wind along nearby roof edges. */
import * as THREE from 'three';
import { box, merge, paint, type Colour } from './geometry.ts';
import type { Placement } from './layout.ts';

const CLOTH: Colour = [0.98, 0.33, 0.012];
const SEGMENTS = 10;

/** Pole of unit height (scaled per instance) with a tapering cloth that trails along +X. */
function pennantGeometry(): THREE.BufferGeometry {
  const pole = merge([box(0.07, 1, 0.07, 0, 0.5, 0, [0.62, 0.66, 0.72]), box(0.12, 0.03, 0.12, 0, 1.01, 0, [0.62, 0.66, 0.72])]);
  pole.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(pole.getAttribute('position').count), 1));

  const cloth = new THREE.PlaneGeometry(1.7, 1, SEGMENTS, 1).toNonIndexed();
  const position = cloth.getAttribute('position');
  const along = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const t = position.getX(i) / 1.7 + 0.5;
    const top = position.getY(i) > 0;
    along[i] = t;
    // Hangs between 70% and 99% of the pole, narrowing toward the tip.
    const y = top ? 0.99 - t * 0.085 : 0.7 + t * 0.11;
    position.setXYZ(i, 0.04 + t * 1.7, y, 0);
  }
  cloth.computeVertexNormals();
  cloth.setAttribute('aCloth', new THREE.BufferAttribute(along, 1));
  cloth.deleteAttribute('uv');
  paint(cloth, CLOTH);
  pole.deleteAttribute('uv');

  return merge([pole, cloth]);
}

export function createPennants(items: Placement[]): { mesh: THREE.InstancedMesh; time: { value: number } } {
  const time = { value: 0 };
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    side: THREE.DoubleSide,
    // Cloth is thin: let some light through so it stays vivid from either side.
    emissive: 0x2a0c00,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCloth;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9;
        transformed.z += sin(aCloth * 7.0 - uTime * 6.3 + phase) * 0.24 * aCloth + sin(aCloth * 3.0 - uTime * 2.1 + phase) * 0.2 * aCloth;
        transformed.y += sin(aCloth * 5.0 - uTime * 4.6 + phase) * 0.018 * aCloth - aCloth * aCloth * 0.02;`,
      );
  };
  material.customProgramCacheKey = () => 'vermilion-pennant';

  const mesh = new THREE.InstancedMesh(pennantGeometry(), material, items.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  items.forEach((item, i) => {
    position.set(item.x, item.y, item.z);
    rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, item.yaw);
    scale.set(item.sx, item.sy, item.sz);
    mesh.setMatrixAt(i, matrix.compose(position, rotation, scale));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.matrixAutoUpdate = false;
  return { mesh, time };
}
