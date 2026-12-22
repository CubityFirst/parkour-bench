/** Small helpers to build merged, vertex-coloured low-poly shapes. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Colour = readonly [number, number, number];

/** Paint every vertex of a geometry one linear colour. */
export function paint<T extends THREE.BufferGeometry>(geometry: T, colour: Colour): T {
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set(colour, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** A box of the given size centred on (x, y, z). */
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: Colour): THREE.BufferGeometry =>
  paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour);

export const cylinder = (
  radiusTop: number,
  radiusBottom: number,
  height: number,
  x: number,
  y: number,
  z: number,
  colour: Colour,
  segments = 16,
): THREE.BufferGeometry => paint(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments).translate(x, y, z), colour);

/** A thin square bar between two points. */
export function bar(from: THREE.Vector3, to: THREE.Vector3, thickness: number, colour: Colour): THREE.BufferGeometry {
  const direction = new THREE.Vector3().subVectors(to, from);
  const length = direction.length();
  const geometry = new THREE.BoxGeometry(thickness, length, thickness);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(THREE.Object3D.DEFAULT_UP, direction.normalize()));
  geometry.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  return paint(geometry, colour);
}

/** Merge parts into one geometry and free the parts. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // Mixed indexed and non-indexed inputs cannot be merged, so flatten them all.
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(flat, false);
  for (const part of parts) part.dispose();
  for (const part of flat) part.dispose();
  return merged;
}
