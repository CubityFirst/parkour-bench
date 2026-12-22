import * as THREE from 'three';
import { FLOOR } from '../../render/facades';
import { type GeometryBatch, placed } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import { PALETTE } from '../../render/palette';
import { TAU } from '../../util/math';
import { toWorld } from './geometry2d';
import { bufferGeometry, capGeometry, regularRing, wallGeometry } from './prism';

/**
 * The landmark at the end of the route: a white needle whose eye holds a clock. Two curved blades
 * rise from the square, part around the dial and close again to a point. The clock stands at noon,
 * and its red hands continue the line of the needle.
 */
const CLOCK_HEIGHT = 114;
const DIAL_RADIUS = 9.6;

/** Outline of the right blade: height, inner edge, outer edge, half depth. */
const PROFILE: readonly [number, number, number, number][] = [
  [0, 4.6, 12.4, 8.2],
  [16, 3.6, 9.6, 7],
  [44, 2.4, 6.8, 5.8],
  [72, 1.6, 5.3, 5],
  [88, 1.7, 5.2, 4.6],
  [97, 5.4, 8.8, 4.3],
  [105, 10, 12.7, 4],
  [CLOCK_HEIGHT, 11.8, 14.2, 3.7],
  [123, 10, 12.4, 3.4],
  [131, 5.6, 8.2, 3],
  [140, 1.5, 4.2, 2.5],
  [152, 0.3, 2.2, 1.7],
  [161, 0.05, 1, 0.9],
  [170, 0, 0.16, 0.16],
];

export function drawClockTower(
  site: { x: number; z: number; yaw: number },
  batch: GeometryBatch,
  materials: Materials,
): void {
  const { paint, red } = materials;
  const white = 0xffffff;
  const frame = placed(site.x, 0, site.z, site.yaw);
  const add = (material: THREE.Material, geometry: THREE.BufferGeometry, local: THREE.Matrix4, color: number): void => {
    batch.add(material, geometry, frame.clone().multiply(local), color);
  };

  const stations = sampleProfile(72);
  for (const side of [-1, 1]) add(paint, bladeGeometry(stations, side), new THREE.Matrix4(), white);

  // Glazed shaft between the blades, tied together by white rungs.
  const shaftTop = 92;
  const shaft = regularRing({ x: 0, z: 0 }, 3.2, 3.6, 4).map((p) => ({ x: p.x * 1.41, z: p.z * 1.41 }));
  add(materials.facade('curtainBlue'), wallGeometry(shaft, 0, shaftTop, { top: shaft.map((p) => ({ x: p.x * 0.52, z: p.z * 0.8 })) }), new THREE.Matrix4(), white);
  for (let y = 14; y < shaftTop; y += FLOOR * 2) {
    const [, inner, , depth] = profileAt(y);
    add(paint, UNIT_BOX, placed(0, y, 0, 0, [inner * 2 + 1.2, 0.55, depth * 1.7]), white);
  }

  // The dial: a drum with a graphite rim, held by the blades left, right and below.
  const drum = (radius: number, depth: number, color: number): void => {
    add(paint, new THREE.CylinderGeometry(radius, radius, depth, 56).rotateX(Math.PI / 2), placed(0, CLOCK_HEIGHT, 0), color);
  };
  // Well behind the white face: the clock is seen from 600 m away, where depth gets coarse.
  drum(DIAL_RADIUS + 0.75, 1.2, PALETTE.graphite);
  drum(DIAL_RADIUS, 3, white);
  add(paint, UNIT_BOX, placed(0, CLOCK_HEIGHT, 0, 0, [25.4, 0.9, 1.4]), white);
  add(paint, UNIT_BOX, placed(0, CLOCK_HEIGHT - 16.5, 0, 0, [1.4, 12, 1.4]), white);
  add(paint, UNIT_BOX, placed(0, CLOCK_HEIGHT + 17, 0, 0, [1, 13, 1]), white);

  for (const face of [0, Math.PI]) {
    const dial = placed(0, CLOCK_HEIGHT, 0, face);
    const onDial = (material: THREE.Material, w: number, h: number, angle: number, from: number, z: number, color: number): void => {
      const matrix = dial.clone().multiply(placed(0, 0, z, 0, 1, 0, -angle)).multiply(placed(0, from + h / 2, 0, 0, [w, h, 0.3]));
      add(material, UNIT_BOX, matrix, color);
    };
    for (let hour = 0; hour < 12; hour++) {
      const main = hour % 3 === 0;
      const length = main ? 2.5 : 1.5;
      onDial(paint, main ? 1.05 : 0.6, length, (hour / 12) * TAU, DIAL_RADIUS - 0.6 - length, 1.56, PALETTE.graphite);
    }
    // Twelve o'clock: the short broad hand lies under the long slim one.
    onDial(red, 1.5, 5.6, 0, -1.6, 1.75, white);
    onDial(red, 0.72, 10.4, 0, -2.2, 2, white);
    add(red, new THREE.CylinderGeometry(1.15, 1.15, 0.5, 24).rotateX(Math.PI / 2), dial.clone().multiply(placed(0, 0, 2.1)), white);
  }

  // Glass hall at the foot, under a round white roof.
  const center = toWorld(site, 0, 0);
  const steps: [number, number, number][] = [[17, 0.7, 0.5], [16, 1.2, 0.5]];
  for (const [radius, y, h] of steps) disc(batch, paint, center, radius, y, h, 0xe9edf0);
  batch.add(materials.facade('curtainDark'), wallGeometry(regularRing(center, 13, 13, 32), 1.7, 8, { smooth: true }), new THREE.Matrix4());
  disc(batch, paint, center, 15.4, 8, 0.9, white);
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

function disc(batch: GeometryBatch, material: THREE.Material, at: { x: number; z: number }, radius: number, y: number, h: number, color: number): void {
  const ring = regularRing(at, radius, radius, 40);
  batch.add(material, wallGeometry(ring, y, y + h, { smooth: true }), new THREE.Matrix4(), color);
  batch.add(material, capGeometry(ring, y + h), new THREE.Matrix4(), color);
}

/** Smooth curve through the profile (Catmull-Rom over height). */
function profileAt(y: number): [number, number, number, number] {
  let i = 1;
  while (i < PROFILE.length - 1 && PROFILE[i][0] < y) i++;
  const p1 = PROFILE[i - 1];
  const p2 = PROFILE[i];
  const p0 = PROFILE[Math.max(0, i - 2)];
  const p3 = PROFILE[Math.min(PROFILE.length - 1, i + 1)];
  const span = p2[0] - p1[0];
  const t = (y - p1[0]) / span;
  const curve = (k: 1 | 2 | 3): number => {
    // Tangents per metre of height, because the stations are not evenly spaced.
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0])) * span;
    const m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0])) * span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2[k] + (t3 - t2) * m2;
  };
  return [y, Math.max(0, curve(1)), Math.max(0.12, curve(2)), Math.max(0.12, curve(3))];
}

function sampleProfile(count: number): [number, number, number, number][] {
  const height = PROFILE[PROFILE.length - 1][0];
  return Array.from({ length: count + 1 }, (_, i) => profileAt((i / count) * height));
}

/** Lofts one blade: a lens-shaped section, sharp towards the front and back, swept along the profile. */
function bladeGeometry(stations: readonly [number, number, number, number][], side: number): THREE.BufferGeometry {
  // Section corners as (across 0 = inner .. 1 = outer, along -1..1), counter-clockwise from above.
  const section: [number, number][] = [[0, 0.55], [0.45, 1], [1, 0.4], [1, -0.4], [0.45, -1], [0, -0.55]];
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const corner = ([y, inner, outer, depth]: readonly number[], [across, along]: [number, number]): THREE.Vector3 =>
    new THREE.Vector3(side * (inner + (outer - inner) * across), y, along * depth);

  section.forEach((from, k) => {
    const to = section[(k + 1) % section.length];
    const base = position.length / 3;
    stations.forEach((station, i) => {
      const a = corner(station, from);
      const b = corner(station, to);
      // Normals follow the curve of the blade, but keep the vertical edges crisp.
      const below = stations[Math.max(0, i - 1)];
      const above = stations[Math.min(stations.length - 1, i + 1)];
      const across = b.clone().sub(a);
      if (across.lengthSq() < 1e-6) across.set(side * (to[0] - from[0]), 0, to[1] - from[1]);
      const upwards = corner(above, from).add(corner(above, to)).sub(corner(below, from)).sub(corner(below, to));
      const n = across.cross(upwards).multiplyScalar(side).normalize();
      for (const p of [a, b]) {
        position.push(p.x, p.y, p.z);
        normal.push(n.x, n.y, n.z);
      }
      uv.push(0, station[0], 1, station[0]);
      if (i === 0) return;
      const q = base + i * 2;
      // The left blade is a mirror image, so its winding is reversed.
      if (side > 0) index.push(q - 2, q - 1, q + 1, q - 2, q + 1, q);
      else index.push(q - 2, q + 1, q - 1, q - 2, q, q + 1);
    });
  });
  const color = new Array<number>(position.length).fill(1);
  return bufferGeometry(position, normal, uv, color, index);
}
