// Small geometry helpers: world-scaled boxes, merged by material to keep draw calls low.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Box } from './types.ts';

/** A box in world space with UVs in metres, so tiled textures never stretch. */
export function boxGeometry(box: Box, style = 0, faces: 'all' | 'sides' | 'top' = 'all'): THREE.BufferGeometry {
  const sx = box.maxX - box.minX;
  const sy = box.maxY - box.minY;
  const sz = box.maxZ - box.minZ;
  const source = new THREE.BoxGeometry(sx, sy, sz);
  source.translate(box.minX + sx / 2, box.minY + sy / 2, box.minZ + sz / 2);
  const geometry = source.toNonIndexed();
  source.dispose();

  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const normal = geometry.getAttribute('normal') as THREE.BufferAttribute;
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const keep: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = normal.getY(i);
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (nx > 0.5) uv.setXY(i, z, y);
    else if (Math.abs(ny) > 0.5) uv.setXY(i, x, z);
    else uv.setXY(i, x, y);
    if (faces === 'all' || (faces === 'top' ? ny > 0.5 : Math.abs(ny) < 0.5)) keep.push(i);
  }

  const out = new THREE.BufferGeometry();
  for (const [name, attribute] of [
    ['position', position],
    ['normal', normal],
    ['uv', uv],
  ] as const) {
    const size = attribute.itemSize;
    const data = new Float32Array(keep.length * size);
    keep.forEach((from, to) => {
      for (let k = 0; k < size; k++) data[to * size + k] = attribute.array[from * size + k];
    });
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  out.setAttribute('aStyle', new THREE.BufferAttribute(new Float32Array(keep.length).fill(style), 1));
  geometry.dispose();
  return out;
}

/** A cylinder stretched between two points. */
export function tubeGeometry(from: THREE.Vector3, to: THREE.Vector3, radius: number, segments = 8): THREE.BufferGeometry {
  const direction = to.clone().sub(from);
  const source = new THREE.CylinderGeometry(radius, radius, direction.length(), segments);
  source.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  source.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  return withStyle(source);
}

/** Make any indexed three.js geometry mergeable with the boxes above. */
export function withStyle(source: THREE.BufferGeometry, style = 0): THREE.BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source;
  if (geometry !== source) source.dispose();
  const count = geometry.getAttribute('position').count;
  geometry.setAttribute('aStyle', new THREE.BufferAttribute(new Float32Array(count).fill(style), 1));
  return geometry;
}

/** Collects geometry per material and turns each group into one mesh. */
export class Batcher {
  private groups = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(material: THREE.Material, geometry: THREE.BufferGeometry): void {
    let list = this.groups.get(material);
    if (!list) this.groups.set(material, (list = []));
    list.push(geometry);
  }

  build(parent: THREE.Object3D, castShadow = true, receiveShadow = true): void {
    for (const [material, list] of this.groups) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.groups.clear();
  }
}
