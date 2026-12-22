/** Red-and-white tower cranes: static lattice masts plus jibs that slew very slowly. */
import * as THREE from 'three';
import { bar, box, merge, type Colour } from './geometry.ts';
import type { Crane } from './layout.ts';

const RED: Colour = [0.66, 0.035, 0.012];
const WHITE: Colour = [0.86, 0.87, 0.9];
const DARK: Colour = [0.13, 0.15, 0.2];
/** Jib geometry is built at this length and scaled per crane. */
const JIB_LENGTH = 36;

const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** Alternating warning paint, nine metres a band. */
const band = (along: number): Colour => (Math.floor(along / 9) % 2 === 0 ? RED : WHITE);

function mastParts(crane: Crane, streetY: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const half = 1.25;
  const step = 3;
  const corners = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (let y = 0; y < crane.height; y += step) {
    const top = Math.min(crane.height, y + step);
    const colour = band(crane.height - y);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i];
      const [bx, bz] = corners[(i + 1) % 4];
      parts.push(bar(v(ax, y, az), v(ax, top, az), 0.24, colour));
      parts.push(bar(v(ax, top, az), v(bx, top, bz), 0.12, colour));
      const flip = Math.floor(y / step) % 2 === 0;
      parts.push(bar(v(flip ? ax : bx, y, flip ? az : bz), v(flip ? bx : ax, top, flip ? bz : az), 0.11, colour));
    }
  }
  parts.push(box(4.4, 0.8, 4.4, 0, 0.4, 0, DARK));
  for (const part of parts) part.translate(crane.x, streetY, crane.z);
  return parts;
}

/** Built pointing along +Z with its pivot at the origin. */
function jibGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const step = 3;
  for (let z = 0; z < JIB_LENGTH; z += step) {
    const next = Math.min(JIB_LENGTH, z + step);
    const colour = band(z);
    parts.push(bar(v(-0.8, 0, z), v(-0.8, 0, next), 0.18, colour));
    parts.push(bar(v(0.8, 0, z), v(0.8, 0, next), 0.18, colour));
    parts.push(bar(v(0, 1.5, z), v(0, 1.5, next), 0.18, colour));
    parts.push(bar(v(-0.8, 0, z), v(0.8, 0, z), 0.1, colour));
    for (const side of [-0.8, 0.8]) {
      parts.push(bar(v(side, 0, z), v(0, 1.5, (z + next) / 2), 0.1, colour));
      parts.push(bar(v(0, 1.5, (z + next) / 2), v(side, 0, next), 0.1, colour));
    }
  }
  // Counter jib with ballast, the apex and tie rods, and the operator's cab.
  parts.push(
    box(1.9, 0.3, 12, 0, 0, -6, RED),
    box(2.2, 2.2, 3.2, 0, -0.9, -10.6, DARK),
    box(2.2, 2.1, 2.3, 1.45, -1.3, 1.2, WHITE),
    box(2.24, 0.9, 1.4, 1.46, -1.0, 1.75, DARK),
    bar(v(0, 0, -0.6), v(0, 7.5, 0), 0.34, RED),
    bar(v(0, 0, 0.9), v(0, 7.5, 0), 0.2, RED),
    bar(v(0, 7.5, 0), v(0, 1.5, JIB_LENGTH * 0.72), 0.09, DARK),
    bar(v(0, 7.5, 0), v(0, 0.2, -11), 0.09, DARK),
    // Trolley, hoist cable and hook block.
    box(1.5, 0.4, 1.1, 0, -0.3, JIB_LENGTH * 0.6, DARK),
    bar(v(0, -0.4, JIB_LENGTH * 0.6), v(0, -17, JIB_LENGTH * 0.6), 0.07, DARK),
    box(0.8, 1.1, 0.8, 0, -17.4, JIB_LENGTH * 0.6, RED),
  );
  return merge(parts);
}

export function createCranes(cranes: Crane[], streetY: number): { meshes: THREE.Object3D[]; update(time: number): void } {
  if (cranes.length === 0) return { meshes: [], update: () => {} };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  const masts = new THREE.Mesh(merge(cranes.flatMap((c) => mastParts(c, streetY))), material);
  masts.matrixAutoUpdate = false;
  // Its own copy: three.js rebuilds shader parameters whenever one material alternates between a mesh and instances.
  const jibs = new THREE.InstancedMesh(jibGeometry(), material.clone(), cranes.length);
  jibs.frustumCulled = false;

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const update = (time: number): void => {
    for (let i = 0; i < cranes.length; i++) {
      const crane = cranes[i];
      position.set(crane.x, streetY + crane.height, crane.z);
      rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, crane.yaw + Math.sin(time * 0.045 + i * 2.1) * 0.22);
      scale.set(1, 1, crane.jib / JIB_LENGTH);
      jibs.setMatrixAt(i, matrix.compose(position, rotation, scale));
    }
    jibs.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { meshes: [masts, jibs], update };
}
