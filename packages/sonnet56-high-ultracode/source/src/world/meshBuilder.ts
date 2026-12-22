/**
 * Accumulates many small pieces into a few merged buffers. Every piece carries world-scaled
 * UVs and a vertex colour, so one material can draw a whole group of objects in one call.
 */
import * as THREE from 'three';
import type { Box, Vec3 } from './types';

export type Face = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';

export const SIDE_FACES: readonly Face[] = ['+x', '-x', '+z', '-z'];
const DEFAULT_FACES: readonly Face[] = ['+x', '-x', '+y', '+z', '-z'];

export interface PieceStyle {
  color?: THREE.ColorRepresentation;
  /** Metres covered by one texture repeat, [u, v]. */
  tile?: readonly [number, number];
  /** World height that lands on v = 0, so floors can line up with a roof. */
  vOrigin?: number;
  faces?: readonly Face[];
}

type Corner = readonly [number, number, number];
type UV = readonly [number, number];

const WHITE = new THREE.Color(1, 1, 1);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const scratchColor = new THREE.Color();

export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];

  get empty(): boolean {
    return this.indices.length === 0;
  }

  private vertex(p: Corner, n: Corner, uv: UV, c: THREE.Color): number {
    this.positions.push(p[0], p[1], p[2]);
    this.normals.push(n[0], n[1], n[2]);
    this.uvs.push(uv[0], uv[1]);
    this.colors.push(c.r, c.g, c.b);
    return this.positions.length / 3 - 1;
  }

  /** Corners in counter-clockwise order as seen from the front. */
  quad(corners: readonly Corner[], uvs: readonly UV[], color: THREE.ColorRepresentation = WHITE): void {
    const [a, b, , d] = corners;
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = d[0] - a[0];
    const vy = d[1] - a[1];
    const vz = d[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    const normal: Corner = [nx / length, ny / length, nz / length];
    const c = scratchColor.set(color);
    const first = this.vertex(a, normal, uvs[0], c);
    for (let i = 1; i < 4; i++) this.vertex(corners[i], normal, uvs[i], c);
    this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  triangle(a: Corner, b: Corner, c: Corner, color: THREE.ColorRepresentation = WHITE): void {
    const u = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = u.cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    const normal: Corner = [n.x, n.y, n.z];
    const col = scratchColor.set(color);
    const first = this.vertex(a, normal, [0, 0], col);
    this.vertex(b, normal, [1, 0], col);
    this.vertex(c, normal, [0.5, 1], col);
    this.indices.push(first, first + 1, first + 2);
  }

  /** Axis-aligned box with world-scaled UVs. The underside is left out unless asked for. */
  box(box: Box, style: PieceStyle = {}): void {
    const { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 } = box;
    if (x1 - x0 <= 0 || y1 - y0 <= 0 || z1 - z0 <= 0) return;
    const [tu, tv] = style.tile ?? [1, 1];
    const v0 = style.vOrigin ?? 0;
    const color = style.color ?? WHITE;
    for (const face of style.faces ?? DEFAULT_FACES) {
      let corners: Corner[];
      let uv: (p: Corner) => UV;
      switch (face) {
        case '+x':
          corners = [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]];
          uv = (p) => [-p[2] / tu, (p[1] - v0) / tv];
          break;
        case '-x':
          corners = [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]];
          uv = (p) => [p[2] / tu, (p[1] - v0) / tv];
          break;
        case '+z':
          corners = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
          uv = (p) => [p[0] / tu, (p[1] - v0) / tv];
          break;
        case '-z':
          corners = [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]];
          uv = (p) => [-p[0] / tu, (p[1] - v0) / tv];
          break;
        case '+y':
          corners = [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]];
          uv = (p) => [p[0] / tu, -p[2] / tv];
          break;
        default:
          corners = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
          uv = (p) => [p[0] / tu, p[2] / tv];
      }
      this.quad(corners, corners.map(uv), color);
    }
  }

  /** Appends any three.js geometry, transformed and tinted. UVs are kept as they are. */
  append(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, color: THREE.ColorRepresentation = WHITE): void {
    const copy = geometry.clone().applyMatrix4(matrix);
    const position = copy.getAttribute('position');
    const normal = copy.getAttribute('normal');
    const uv = copy.getAttribute('uv');
    const c = scratchColor.set(color);
    const base = this.positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      this.positions.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      this.colors.push(c.r, c.g, c.b);
    }
    const index = copy.getIndex();
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) this.indices.push(base + (index ? index.getX(i) : i));
    copy.dispose();
  }

  /** A square-section strut from one point to another. */
  beam(from: Vec3, to: Vec3, thickness: number, color: THREE.ColorRepresentation = WHITE): void {
    const a = new THREE.Vector3(from.x, from.y, from.z);
    const b = new THREE.Vector3(to.x, to.y, to.z);
    const direction = b.clone().sub(a);
    const length = direction.length();
    if (length < 1e-4) return;
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.divideScalar(length));
    const matrix = new THREE.Matrix4().compose(
      a.add(b).multiplyScalar(0.5),
      rotation,
      new THREE.Vector3(thickness, length, thickness),
    );
    this.append(unitBox, matrix, color);
  }

  /** A round tube from one point to another, with end caps. */
  tube(from: Vec3, to: Vec3, radius: number, color: THREE.ColorRepresentation = WHITE, segments = 10): void {
    const a = new THREE.Vector3(from.x, from.y, from.z);
    const b = new THREE.Vector3(to.x, to.y, to.z);
    const direction = b.clone().sub(a);
    const length = direction.length();
    if (length < 1e-4) return;
    const geometry = new THREE.CylinderGeometry(radius, radius, length, segments);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.divideScalar(length));
    const matrix = new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), rotation, new THREE.Vector3(1, 1, 1));
    this.append(geometry, matrix, color);
    geometry.dispose();
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

export interface ShadowFlags {
  cast: boolean;
  receive: boolean;
}

/** One builder per material and map cell, so off-screen parts of the course can be culled. */
export class Batcher {
  private readonly batches = new Map<string, { material: THREE.Material; builder: MeshBuilder }>();

  constructor(private readonly cellSize = 80) {}

  to(material: THREE.Material, x: number, z: number): MeshBuilder {
    const key = `${material.id}:${Math.floor(x / this.cellSize)}:${Math.floor(z / this.cellSize)}`;
    let batch = this.batches.get(key);
    if (!batch) this.batches.set(key, (batch = { material, builder: new MeshBuilder() }));
    return batch.builder;
  }

  /** Turns everything collected into meshes. Materials may set userData.shadow to opt out. */
  build(group: THREE.Group): THREE.BufferGeometry[] {
    const geometries: THREE.BufferGeometry[] = [];
    for (const { material, builder } of this.batches.values()) {
      if (builder.empty) continue;
      const geometry = builder.build();
      const mesh = new THREE.Mesh(geometry, material);
      const shadow = (material.userData.shadow as ShadowFlags | undefined) ?? { cast: true, receive: true };
      mesh.castShadow = shadow.cast;
      mesh.receiveShadow = shadow.receive;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      geometries.push(geometry);
    }
    this.batches.clear();
    return geometries;
  }
}
