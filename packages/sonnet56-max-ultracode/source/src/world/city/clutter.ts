/** Instanced rooftop furniture: parapets, air handlers, water tanks, masts, huts and ducting. */
import * as THREE from 'three';
import { box, cylinder, merge, type Colour } from './geometry.ts';
import type { CityLayout, Placement } from './layout.ts';

const BODY: Colour = [0.9, 0.92, 0.96];
const DARK: Colour = [0.11, 0.13, 0.18];
const STEEL: Colour = [0.36, 0.4, 0.47];

/** Unit block standing on the origin. */
const block = (): THREE.BufferGeometry => box(1, 1, 1, 0, 0.5, 0, [1, 1, 1]);

/** Air handler: casing and a dark grille; close ones also get fans, louvres and a side panel. */
function airUnit(detailed: boolean): THREE.BufferGeometry {
  const parts = [box(1, 0.94, 1, 0, 0.47, 0, BODY), box(0.88, 0.05, 0.86, 0, 0.965, 0, DARK)];
  if (detailed) {
    for (const x of [-0.21, 0.21]) parts.push(cylinder(0.18, 0.18, 0.07, x, 1.0, 0, STEEL, 8));
    for (let i = 0; i < 3; i++) parts.push(box(0.76, 0.06, 0.02, 0, 0.3 + i * 0.19, 0.505, DARK));
    parts.push(box(0.08, 0.5, 1.04, -0.5, 0.45, 0, STEEL));
  }
  return merge(parts);
}

/** Water tank on legs. Unit radius; stands about 3 units tall. */
function waterTank(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const x of [-0.68, 0.68]) for (const z of [-0.68, 0.68]) parts.push(box(0.13, 0.95, 0.13, x, 0.475, z, DARK));
  parts.push(
    box(1.7, 0.1, 1.7, 0, 0.93, 0, STEEL),
    cylinder(1, 1, 1.55, 0, 1.75, 0, BODY, 14),
    cylinder(1.025, 1.025, 0.09, 0, 1.35, 0, STEEL, 14),
    cylinder(1.025, 1.025, 0.09, 0, 2.1, 0, STEEL, 14),
    cylinder(0.08, 1.1, 0.5, 0, 2.775, 0, STEEL, 14),
  );
  return merge(parts);
}

/** Antenna mast of unit height with three crossbars and a tip light. */
function mast(): THREE.BufferGeometry {
  const white: Colour = [1, 1, 1];
  const parts = [cylinder(0.045, 0.1, 1, 0, 0.5, 0, white, 6)];
  for (const [y, width] of [
    [0.55, 1.25],
    [0.72, 0.95],
    [0.89, 0.65],
  ]) {
    parts.push(box(width, 0.008, 0.07, 0, y, 0, white), box(0.06, 0.05, 0.06, -width / 2, y + 0.02, 0, white), box(0.06, 0.05, 0.06, width / 2, y + 0.02, 0, white));
  }
  parts.push(box(0.16, 0.012, 0.16, 0, 1.006, 0, [1, 0.25, 0.2]));
  return merge(parts);
}

/** Stair hut: white walls, roof lip, a door on +Z and a vent pipe. */
function hut(): THREE.BufferGeometry {
  return merge([
    box(1, 0.94, 1, 0, 0.47, 0, BODY),
    box(1.08, 0.07, 1.08, 0, 0.975, 0, [0.95, 0.96, 0.98]),
    box(0.3, 0.64, 0.02, 0.1, 0.32, 0.506, STEEL),
    box(0.34, 0.04, 0.06, 0.1, 0.67, 0.52, DARK),
    cylinder(0.05, 0.05, 0.22, -0.28, 1.12, -0.2, STEEL, 8),
  ]);
}

function instances(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  items: Placement[],
  shadows: boolean,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  items.forEach((item, i) => {
    position.set(item.x, item.y, item.z);
    rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, item.yaw);
    scale.set(item.sx, item.sy, item.sz);
    mesh.setMatrixAt(i, matrix.compose(position, rotation, scale));
    mesh.setColorAt(i, color.setRGB(item.color[0], item.color[1], item.color[2]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

export function createClutter(layout: CityLayout): THREE.InstancedMesh[] {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 });
  return [
    instances(block(), material, layout.parapets, true),
    instances(airUnit(true), material, layout.units.filter((u) => u.near), true),
    instances(airUnit(false), material, layout.units.filter((u) => !u.near), false),
    instances(waterTank(), material, layout.tanks, true),
    instances(mast(), material, layout.masts, false),
    instances(hut(), material, layout.huts, true),
    instances(block(), material, layout.slabs, true),
  ].filter((mesh) => mesh.count > 0);
}
