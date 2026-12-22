import * as THREE from 'three';
import { type GeometryBatch, placed } from '../../render/GeometryBatch';
import { PALETTE } from '../../render/palette';

export interface CraneSpec {
  x: number;
  z: number;
  height: number;
  /** Length of the jib. */
  reach: number;
  /** Direction of the jib: local -Z of this yaw. */
  yaw: number;
}

const WHITE = 0xf3f5f7;

/** Tower crane from open lattice girders. Yellow and white: red belongs to the route. */
export function drawCrane(batch: GeometryBatch, material: THREE.Material, crane: CraneSpec): void {
  const origin = placed(crane.x, 0, crane.z, crane.yaw);
  const strut = (a: THREE.Vector3, b: THREE.Vector3, thickness: number, color: number): void => {
    const direction = b.clone().sub(a);
    const length = direction.length();
    const matrix = new THREE.Matrix4().compose(
      a.clone().addScaledVector(direction, 0.5),
      new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()),
      new THREE.Vector3(thickness, length, thickness),
    );
    batch.add(material, UNIT_STRUT, origin.clone().multiply(matrix), color);
  };
  const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: number): void => {
    batch.add(material, UNIT_BOX, origin.clone().multiply(placed(x, y, z, 0, [w, h, d])), color);
  };

  // Mast: four legs, one diagonal per face and storey.
  const half = 0.95;
  const { height, reach } = crane;
  const sides = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [x, z] of sides) strut(v(x, 0, z), v(x, height, z), 0.26, PALETTE.yellow);
  const storey = 3.2;
  for (let y = 0, k = 0; y + storey <= height; y += storey, k++) {
    sides.forEach(([x, z], i) => {
      const [nx, nz] = sides[(i + 1) % 4];
      strut(v(k % 2 ? x : nx, y, k % 2 ? z : nz), v(k % 2 ? nx : x, y + storey, k % 2 ? nz : z), 0.13, PALETTE.yellow);
    });
  }

  // Jib with a triangular section, counter jib, tower head and tie bars.
  const y = height + 1.2;
  box(0, height + 0.5, 0, 2.6, 1.2, 2.6, WHITE);
  box(1.7, height + 0.7, -1.2, 1.5, 2.1, 1.8, WHITE);
  box(1.7, height + 1, -2.12, 1.3, 1, 0.06, PALETTE.graphite);
  const head = v(0, height + 8.5, 0);
  for (const [x, z] of sides) strut(v(x, y, z), head, 0.2, PALETTE.yellow);
  const panel = 2.4;
  const panels = Math.floor(reach / panel);
  const top = (z: number): THREE.Vector3 => v(0, y + 1.5, z);
  for (const x of [-0.7, 0.7]) strut(v(x, y, 0), v(x, y, -panels * panel), 0.18, PALETTE.yellow);
  strut(top(0), top(-panels * panel + 1), 0.18, PALETTE.yellow);
  for (let k = 0; k < panels; k++) {
    const z = -k * panel;
    for (const x of [-0.7, 0.7]) strut(v(x, y, z), top(z - panel / 2), 0.1, WHITE);
    for (const x of [-0.7, 0.7]) strut(top(z - panel / 2), v(x, y, z - panel), 0.1, WHITE);
  }
  for (const x of [-0.7, 0.7]) strut(v(x, y, 0), v(x, y, 12), 0.2, PALETTE.yellow);
  box(0, y - 1.4, 10.4, 2, 2.6, 2.6, PALETTE.darkGray);
  strut(head, top(-reach * 0.62), 0.09, WHITE);
  strut(head, v(0, y, 11.5), 0.09, WHITE);

  // Trolley, cable and hook block.
  const trolley = -reach * 0.7;
  box(0, y - 0.35, trolley, 1.6, 0.4, 1.6, PALETTE.darkGray);
  strut(v(0, y, trolley), v(0, y - 16, trolley), 0.07, PALETTE.darkGray);
  box(0, y - 17, trolley, 0.7, 1.1, 0.7, PALETTE.yellow);
}

const UP = new THREE.Vector3(0, 1, 0);
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_STRUT = new THREE.CylinderGeometry(0.6, 0.6, 1, 4, 1, true);
