/**
 * Collects triangles for one material into a single non-indexed geometry: positions, normals, world
 * UVs and vertex colours (RGB, or RGBA for the soft shadow decals). One batch becomes one mesh.
 */
import * as THREE from 'three';

export type Point = [number, number, number];
export type Uv = [number, number];

export interface PolygonOptions {
  uvs?: readonly Uv[];
  /** Brightness multiplier per vertex (fake ambient occlusion). */
  shades?: readonly number[];
  /** Alpha per vertex (RGBA batches only). */
  alphas?: readonly number[];
}

export class GeometryBatch {
  private readonly colorSize: 3 | 4;
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];

  constructor(colorSize: 3 | 4 = 3) {
    this.colorSize = colorSize;
  }

  get triangles(): number {
    return this.positions.length / 9;
  }

  private push(p: Point, n: Point, uv: Uv, c: THREE.Color, shade: number, alpha: number): void {
    this.positions.push(p[0], p[1], p[2]);
    this.normals.push(n[0], n[1], n[2]);
    this.uvs.push(uv[0], uv[1]);
    this.colors.push(c.r * shade, c.g * shade, c.b * shade);
    if (this.colorSize === 4) this.colors.push(alpha);
  }

  /** Convex polygon, fan triangulated and wound so that it faces `normal`. */
  polygon(points: readonly Point[], normal: Point, color: THREE.Color, options: PolygonOptions = {}): void {
    if (points.length < 3) return;
    // Newell's method: robust even when the first corners are nearly collinear.
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const reverse = nx * normal[0] + ny * normal[1] + nz * normal[2] < 0;
    const { uvs, shades, alphas } = options;
    const emit = (i: number): void => {
      this.push(points[i], normal, uvs ? uvs[i] : [0, 0], color, shades ? shades[i] : 1, alphas ? alphas[i] : 1);
    };
    for (let i = 1; i + 1 < points.length; i++) {
      emit(0);
      emit(reverse ? i + 1 : i);
      emit(reverse ? i : i + 1);
    }
  }

  /** Append a three.js geometry (indexed or not) transformed by `matrix`. */
  add(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, color: THREE.Color, shade?: (y: number) => number): void {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');
    const index = geometry.getIndex();
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) {
      const v = index ? index.getX(i) : i;
      p.fromBufferAttribute(position, v).applyMatrix4(matrix);
      n.fromBufferAttribute(normal, v).applyMatrix3(normalMatrix).normalize();
      this.push([p.x, p.y, p.z], [n.x, n.y, n.z], uv ? [uv.getX(v), uv.getY(v)] : [0, 0], color, shade ? shade(p.y) : 1, 1);
    }
  }

  /** Null when nothing was added, so no empty draw calls are created. */
  build(): THREE.BufferGeometry | null {
    if (this.positions.length === 0) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, this.colorSize));
    geometry.computeBoundingSphere();
    return geometry;
  }
}
