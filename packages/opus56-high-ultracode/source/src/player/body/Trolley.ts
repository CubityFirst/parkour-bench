import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Middle of the handlebar relative to the eye while hanging on a zipline. */
export const HANDLEBAR: readonly [number, number, number] = [0, 0.292, -0.47];
export const HANDLEBAR_RADIUS = 0.0125;
/** The cable runs this far above the handlebar. */
export const CABLE_ABOVE_BAR = 0.188;

const STEEL = new THREE.Color(0x4b535c);
const GRIP = new THREE.Color(0x1d2025);
const RED = new THREE.Color(0xc91511);

/** A pulley block with a handlebar; the origin is the middle of the bar, the cable runs along z. */
export function createTrolleyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, color: THREE.Color, x: number, y: number, z: number) => {
    geometry.translate(x, y, z);
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  };
  const across = (radius: number, length: number) => new THREE.CylinderGeometry(radius, radius, length, 20).rotateZ(Math.PI / 2);

  add(across(HANDLEBAR_RADIUS, 0.45), STEEL, 0, 0, 0);
  for (const side of [-1, 1]) {
    add(across(HANDLEBAR_RADIUS + 0.0025, 0.125), GRIP, side * 0.155, 0, 0);
    add(across(HANDLEBAR_RADIUS + 0.007, 0.008), RED, side * 0.225, 0, 0);
    add(new THREE.BoxGeometry(0.006, CABLE_ABOVE_BAR + 0.05, 0.034), RED, side * 0.017, CABLE_ABOVE_BAR / 2 + 0.008, 0);
    add(new THREE.BoxGeometry(0.006, 0.058, 0.17), RED, side * 0.017, CABLE_ABOVE_BAR + 0.018, 0);
    // Two grooved wheels ride on top of the cable.
    add(across(0.026, 0.022), STEEL, 0, CABLE_ABOVE_BAR + 0.034, side * 0.055);
    add(across(0.007, 0.05), GRIP, 0, CABLE_ABOVE_BAR + 0.034, side * 0.055);
  }
  add(new THREE.BoxGeometry(0.044, 0.034, 0.040), STEEL, 0, 0, 0);
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}
