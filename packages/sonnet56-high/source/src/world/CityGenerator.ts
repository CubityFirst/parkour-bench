// The city around the course: instanced towers, rooftop clutter, streets far below and
// a few landmarks. Purely scenery, placed well away from the playable route.

import * as THREE from 'three';

import type { LevelData } from './Level.ts';
import { Batcher, tubeGeometry } from './Geometry.ts';
import { FACADE, PALETTE, seededRandom, type Materials } from './Materials.ts';
import type { Vec3 } from './types.ts';

interface Block {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: number;
  color: number;
}

export function buildCity(level: LevelData, materials: Materials): THREE.Group {
  const group = new THREE.Group();
  const rng = seededRandom(2031);
  const blocks: Block[] = [];
  const tints = [0xffffff, 0xf4f7fa, 0xe6edf3, 0xdbe4ec, 0xfbf7f0];

  const place = (x: number, z: number, w: number, d: number, clearance: number, skyline: boolean) => {
    const gap = distanceToRoute(level.route, x, z) - Math.hypot(w, d) / 2;
    if (gap < clearance) return;
    // Near the course, towers stay below roof height so they never crowd the route.
    let h: number;
    if (skyline) h = 45 + rng() * rng() * 190;
    else if (gap < 30) h = 20 + rng() * 30;
    else if (gap < 80) h = 24 + rng() * 48;
    else h = 30 + rng() * rng() * 110;
    const glass = rng() < (h > 90 ? 0.6 : 0.18);
    const roll = rng();
    const style = glass ? FACADE.glass : roll < 0.55 ? FACADE.ribbon : roll < 0.85 ? FACADE.punched : FACADE.slots;
    const color = rng() < 0.035 && h < 70 ? PALETTE.orange : tints[Math.floor(rng() * tints.length)];
    blocks.push({ x, z, w, d, h, style, color });
  };

  // Dense inner blocks on a jittered grid.
  for (let gx = -200; gx <= 260; gx += 34) {
    for (let gz = -700; gz <= 180; gz += 34) {
      place(gx + (rng() - 0.5) * 8, gz + (rng() - 0.5) * 8, 15 + rng() * 11, 15 + rng() * 11, 13, false);
    }
  }
  // Sparse tall skyline further out.
  for (let i = 0; i < 260; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 320 + rng() * 420;
    place(24 + Math.cos(angle) * radius, -260 + Math.sin(angle) * radius * 1.15, 22 + rng() * 26, 22 + rng() * 26, 60, true);
  }

  // ------------------------------------------------------------ instanced towers
  const unit = new THREE.BoxGeometry(1, 1, 1);
  unit.translate(0, 0.5, 0);
  const styles = new Float32Array(blocks.length);
  unit.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styles, 1));
  const towers = new THREE.InstancedMesh(unit, materials.facade, blocks.length);

  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  const caps: THREE.Matrix4[] = [];
  const plant: THREE.Matrix4[] = [];
  const masts: THREE.Matrix4[] = [];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z);

  blocks.forEach((b, i) => {
    towers.setMatrixAt(i, matrix.copy(box(b.x, 0, b.z, b.w, b.h, b.d)));
    towers.setColorAt(i, color.setHex(b.color));
    styles[i] = b.style;
    // Roof slab, then plant rooms and antennas so no roof reads as a bare cube.
    caps.push(box(b.x, b.h, b.z, b.w + 0.5, 0.5, b.d + 0.5));
    const count = 1 + Math.floor(rng() * 3);
    for (let k = 0; k < count; k++) {
      const w = 2 + rng() * 5;
      const d = 2 + rng() * 5;
      plant.push(box(b.x + (rng() - 0.5) * (b.w - w - 1), b.h + 0.5, b.z + (rng() - 0.5) * (b.d - d - 1), w, 1 + rng() * 2.6, d));
    }
    if (rng() < 0.28) masts.push(box(b.x, b.h + 0.5, b.z, 0.25, 5 + rng() * 14, 0.25));
  });
  towers.receiveShadow = false;
  group.add(towers);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  cube.translate(0, 0.5, 0);
  const instances = (matrices: THREE.Matrix4[], material: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    group.add(mesh);
  };
  instances(caps, materials.roof);
  instances(plant, materials.grey);
  instances(masts, materials.dark);

  // ------------------------------------------------------------ street level
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0x8e9cab, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(20, -0.5, -260);
  group.add(ground);

  const roads: THREE.Matrix4[] = [];
  for (let x = -217; x <= 280; x += 68) roads.push(box(x, -0.45, -260, 7, 0.1, 1100));
  for (let z = -683; z <= 200; z += 68) roads.push(box(30, -0.43, z, 640, 0.1, 7));
  instances(roads, materials.dark);

  // ------------------------------------------------------------ cranes and red flags
  const trim = new Batcher();
  const v = (p: [number, number, number]) => new THREE.Vector3(...p);
  const crane = (x: number, z: number, height: number, reach: number) => {
    trim.add(materials.red, tubeGeometry(v([x, 0, z]), v([x, height, z]), 1.1, 6));
    trim.add(materials.red, tubeGeometry(v([x, height, z]), v([x + reach, height, z]), 0.6, 5));
    trim.add(materials.red, tubeGeometry(v([x, height, z]), v([x - reach * 0.3, height, z]), 0.8, 5));
    trim.add(materials.red, tubeGeometry(v([x, height + 9, z]), v([x + reach * 0.85, height, z]), 0.18, 4));
    trim.add(materials.red, tubeGeometry(v([x, height, z]), v([x, height + 9, z]), 0.5, 5));
  };
  crane(-96, -300, 104, 40);
  crane(150, -470, 122, -46);
  crane(95, -610, 96, 34);
  trim.build(group, false, false);

  return group;
}

/** Horizontal distance from a point to the route polyline. */
function distanceToRoute(route: Vec3[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez)));
    best = Math.min(best, Math.hypot(x - a.x - ex * t, z - a.z - ez * t));
  }
  return best;
}
