import * as THREE from 'three';
import type { Piece } from './Course.ts';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYLINDER = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);

/** Turn course pieces into one instanced mesh per primitive shape. */
export function buildPieceMeshes(pieces: Piece[], material: THREE.Material, shadows: boolean): THREE.InstancedMesh[] {
  const out: THREE.InstancedMesh[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const color = new THREE.Color();
  for (const shape of ['box', 'cylinder'] as const) {
    const list = pieces.filter((x) => x.shape === shape);
    if (!list.length) continue;
    const geometry = (shape === 'box' ? BOX : CYLINDER).clone();
    geometry.setAttribute('aStyle', new THREE.InstancedBufferAttribute(new Float32Array(list.map((x) => x.style)), 1));
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((x, i) => {
      q.setFromEuler(e.set(x.rx ?? 0, x.ry ?? 0, x.rz ?? 0));
      mesh.setMatrixAt(i, m.compose(p.set(x.x, x.y, x.z), q, s.set(x.sx, x.sy, x.sz)));
      mesh.setColorAt(i, color.setHex(x.color));
    });
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    mesh.computeBoundingSphere();
    out.push(mesh);
  }
  return out;
}
