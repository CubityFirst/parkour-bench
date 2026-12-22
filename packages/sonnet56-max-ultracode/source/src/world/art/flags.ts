/**
 * Waving pennants. All cloth shares one geometry and one material; the ripple runs in the vertex
 * shader (see materials.ts), so animation costs nothing on the CPU.
 */
import * as THREE from 'three';
import { yawRight } from '../../core/math.ts';
import { PALETTE } from '../../render/materials.ts';
import type { Prop } from '../types.ts';
import type { BuildContext } from './context.ts';
import { addCylinder, v3 } from './shapes.ts';

type Flag = Extract<Prop, { type: 'flag' }>;

const SEGMENTS = 16;
const LENGTH = 1.65;

export function buildFlags(ctx: BuildContext, flags: readonly Flag[]): THREE.Mesh | null {
  if (flags.length === 0) return null;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const data: number[] = [];
  const waves: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  flags.forEach((flag, index) => {
    const { x, y, z } = flag.pos;
    const top = y + flag.height;
    addCylinder(ctx.batches.metal, v3(x, y, z), v3(x, top + 0.06, z), 0.032, PALETTE.lightGray, { segments: 8 });
    addCylinder(ctx.batches.metal, v3(x, y, z), v3(x, y + 0.05, z), 0.12, PALETTE.darkGray, { segments: 10 });
    addCylinder(ctx.batches.gloss, v3(x, top + 0.06, z), v3(x, top + 0.14, z), 0.05, PALETTE.vermilion, { segments: 8 });

    // Pennants fly sideways to the runner's view, each caught by a slightly different gust.
    const side = yawRight(flag.yaw);
    const direction = new THREE.Vector3(side.x, 0, side.z).applyAxisAngle(up, (((index * 37) % 7) - 3) * 0.09);
    const normal = new THREE.Vector3().crossVectors(direction, up).normalize();
    const phase = (index * 2.399) % (Math.PI * 2);
    const color = flag.color === 'red' ? PALETTE.vermilion : PALETTE.orange;

    const point = (s: number, edge: number): THREE.Vector3 => {
      const yTop = top - 0.02 - s * 0.2;
      const yBottom = top - 0.86 + s * 0.46;
      return new THREE.Vector3(x, 0, z)
        .addScaledVector(direction, 0.033 + s * LENGTH)
        .setY(edge === 1 ? yTop : yBottom);
    };
    const push = (s: number, edge: number): void => {
      const p = point(s, edge);
      positions.push(p.x, p.y, p.z);
      normals.push(normal.x, normal.y, normal.z);
      // A darker hoist band near the pole gives the cloth some structure.
      const tone = s < 1 / SEGMENTS ? 0.62 : 1;
      colors.push(color.r * tone, color.g * tone, color.b * tone);
      data.push(s, phase);
      waves.push(normal.x, normal.y, normal.z);
    };
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i / SEGMENTS;
      const b = (i + 1) / SEGMENTS;
      push(a, 0);
      push(b, 0);
      push(b, 1);
      push(a, 0);
      push(b, 1);
      push(a, 1);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aFlag', new THREE.Float32BufferAttribute(data, 2));
  geometry.setAttribute('aWave', new THREE.Float32BufferAttribute(waves, 3));
  geometry.computeBoundingSphere();
  if (geometry.boundingSphere) geometry.boundingSphere.radius += 0.5;
  const mesh = new THREE.Mesh(geometry, ctx.materials.flag);
  mesh.name = 'flags';
  mesh.receiveShadow = false;
  return mesh;
}
