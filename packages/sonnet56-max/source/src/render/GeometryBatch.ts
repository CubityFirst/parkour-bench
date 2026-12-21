/**
 * Collects static geometry per material and merges it, so the whole course is
 * a dozen draw calls. Vertex colours carry tint and a cheap baked occlusion
 * gradient where walls meet floors.
 */

import * as THREE from 'three';
import type { AABB } from '../world/CollisionWorld.ts';

interface Buffers {
  position: number[];
  normal: number[];
  color: number[];
}

export interface BoxOptions {
  /** Brightness multiplier, or an RGB multiplier. */
  tint?: number | [number, number, number];
  /** Height of the darkened band at the foot of the sides. */
  ao?: number;
  top?: boolean;
  bottom?: boolean;
  sides?: boolean;
}

type Vec = [number, number, number];

const toRgb = (tint: BoxOptions['tint']): Vec => (Array.isArray(tint) ? tint : [tint ?? 1, tint ?? 1, tint ?? 1]);

export class GeometryBatch<Key extends string> {
  private readonly buffers = new Map<Key, Buffers>();

  private bucket(key: Key): Buffers {
    let buffers = this.buffers.get(key);
    if (!buffers) {
      buffers = { position: [], normal: [], color: [] };
      this.buffers.set(key, buffers);
    }
    return buffers;
  }

  /** A quad with corners in counter-clockwise order as seen from its front. */
  quad(key: Key, corners: [Vec, Vec, Vec, Vec], normal: Vec, colors: [Vec, Vec, Vec, Vec] | Vec): void {
    const out = this.bucket(key);
    const list = (Array.isArray(colors[0]) ? colors : [colors, colors, colors, colors]) as [Vec, Vec, Vec, Vec];
    for (const i of [0, 1, 2, 0, 2, 3] as const) {
      out.position.push(...corners[i]);
      out.normal.push(...normal);
      out.color.push(...list[i]);
    }
  }

  box(key: Key, box: AABB, options: BoxOptions = {}): void {
    const { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 } = box;
    const color = toRgb(options.tint);
    if (options.sides !== false) {
      // Each side runs from one bottom corner to the other.
      const faces: [Vec, number, number, number, number][] = [
        [[1, 0, 0], x1, z1, x1, z0],
        [[-1, 0, 0], x0, z0, x0, z1],
        [[0, 0, 1], x0, z1, x1, z1],
        [[0, 0, -1], x1, z0, x0, z0],
      ];
      const band = options.ao ? Math.min(options.ao, y1 - y0) : 0;
      const dark: Vec = [color[0] * 0.66, color[1] * 0.68, color[2] * 0.73];
      for (const [normal, ax, az, bx, bz] of faces) {
        if (band > 0) {
          this.quad(key, [[ax, y0, az], [bx, y0, bz], [bx, y0 + band, bz], [ax, y0 + band, az]], normal, [dark, dark, color, color]);
        }
        if (y1 - (y0 + band) > 1e-4) {
          this.quad(key, [[ax, y0 + band, az], [bx, y0 + band, bz], [bx, y1, bz], [ax, y1, az]], normal, color);
        }
      }
    }
    if (options.top !== false) {
      this.quad(key, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], color);
    }
    if (options.bottom) {
      this.quad(key, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], color);
    }
  }

  /** Append any Three geometry (already positioned in world space). */
  geometry(key: Key, source: THREE.BufferGeometry, tint?: BoxOptions['tint']): void {
    const flat = source.index ? source.toNonIndexed() : source;
    const out = this.bucket(key);
    const color = toRgb(tint);
    const position = flat.getAttribute('position');
    const normal = flat.getAttribute('normal');
    for (let i = 0; i < position.count; i++) {
      out.position.push(position.getX(i), position.getY(i), position.getZ(i));
      out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      out.color.push(...color);
    }
    if (flat !== source) flat.dispose();
    source.dispose();
  }

  /** A cylinder between two points: pipes, braces, legs. */
  tube(key: Key, from: Vec, to: Vec, radius: number, sides = 8, tint?: BoxOptions['tint']): void {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const axis = b.clone().sub(a);
    const length = axis.length();
    if (length < 1e-4) return;
    const geometry = new THREE.CylinderGeometry(radius, radius, length, sides, 1, false);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    this.geometry(key, geometry, tint);
  }

  build(
    materials: Record<Key, THREE.Material>,
    shadows: { cast: boolean; receive: boolean } = { cast: true, receive: true },
  ): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [key, buffers] of this.buffers) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffers.position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(buffers.normal, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(buffers.color, 3));
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, materials[key]);
      mesh.castShadow = shadows.cast;
      mesh.receiveShadow = shadows.receive;
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
    }
    this.buffers.clear();
    return meshes;
  }
}
