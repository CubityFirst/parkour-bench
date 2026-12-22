/**
 * Small mesh builder for the first-person body. Every part is a "loft": a stack of cross-section rings
 * along its local +Z axis, each vertex bound rigidly to one bone so a whole body draws in one call.
 */
import * as THREE from 'three';

export interface Ring {
  z: number;
  /** Half width (local X) and half height (local Y) of the cross-section. */
  rx: number;
  ry: number;
  cx?: number;
  cy?: number;
  /** sRGB hex colour. Repeat a ring at the same `z` with another colour for a crisp colour edge. */
  color: number;
  /** Superellipse exponent: 2 is an ellipse, larger values are boxier. */
  n?: number;
  /** Fabric wrinkle amplitude as a fraction of the radius. */
  wrinkle?: number;
}

export interface LoftOptions {
  capStart?: boolean;
  capEnd?: boolean;
  /** Mirror across the local YZ plane (used for left-hand / left-foot parts). */
  mirror?: boolean;
  /** Placement applied to the finished part, before mirroring. */
  matrix?: THREE.Matrix4;
}

const scratch = new THREE.Color();
const point = new THREE.Vector3();

export class MeshBuilder {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly bone: number[] = [];
  private readonly index: number[] = [];
  /** Vertices in the same group and place share a smoothed normal. */
  private readonly group: number[] = [];
  private groups = 0;

  loft(bone: number, rings: readonly Ring[], segments: number, options: LoftOptions = {}): void {
    const { capStart = true, capEnd = true, mirror = false, matrix } = options;
    const group = ++this.groups;
    const first = this.position.length / 3;

    for (const ring of rings) {
      const n = ring.n ?? 2;
      const power = 2 / n;
      scratch.setHex(ring.color);
      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const fold = ring.wrinkle ? 1 + ring.wrinkle * Math.sin(3 * a + ring.z * 61) * Math.cos(2 * a - ring.z * 37) : 1;
        point.set(
          (ring.cx ?? 0) + ring.rx * fold * Math.sign(c) * Math.abs(c) ** power,
          (ring.cy ?? 0) + ring.ry * fold * Math.sign(s) * Math.abs(s) ** power,
          ring.z,
        );
        this.push(point, matrix, mirror, scratch, bone, group);
      }
    }

    for (let r = 0; r + 1 < rings.length; r++) {
      const a = first + r * segments;
      const b = a + segments;
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments;
        this.triangle(a + i, a + j, b + i, mirror);
        this.triangle(a + j, b + j, b + i, mirror);
      }
    }

    const cap = (ring: Ring, base: number, forward: boolean): void => {
      scratch.setHex(ring.color);
      const centre = this.position.length / 3;
      point.set(ring.cx ?? 0, ring.cy ?? 0, ring.z);
      this.push(point, matrix, mirror, scratch, bone, group);
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments;
        if (forward) this.triangle(centre, base + i, base + j, mirror);
        else this.triangle(centre, base + j, base + i, mirror);
      }
    };
    if (capStart) cap(rings[0], first, false);
    if (capEnd) cap(rings[rings.length - 1], first + (rings.length - 1) * segments, true);
  }

  /** A hard-edged box, for flat details such as laces and tabs. */
  box(bone: number, centre: readonly number[], size: readonly number[], color: number, options: LoftOptions = {}): void {
    const hx = size[0] / 2;
    const hy = size[1] / 2;
    const hz = size[2] / 2;
    const corner = (i: number): [number, number, number] => [
      centre[0] + (i & 1 ? hx : -hx),
      centre[1] + (i & 2 ? hy : -hy),
      centre[2] + (i & 4 ? hz : -hz),
    ];
    // Corner indices of each face, counter-clockwise seen from outside.
    const faces = [
      [0, 4, 6, 2],
      [1, 3, 7, 5],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 2, 3, 1],
      [4, 5, 7, 6],
    ];
    scratch.setHex(color);
    for (const face of faces) {
      const first = this.position.length / 3;
      const group = ++this.groups;
      for (const i of face) {
        point.set(...corner(i));
        this.push(point, options.matrix, options.mirror ?? false, scratch, bone, group);
      }
      this.triangle(first, first + 1, first + 2, options.mirror ?? false);
      this.triangle(first, first + 2, first + 3, options.mirror ?? false);
    }
  }

  build(): THREE.BufferGeometry {
    const count = this.position.length / 3;
    const normal = this.normals(count);
    const skinIndex = new Uint16Array(count * 4);
    const skinWeight = new Float32Array(count * 4);
    for (let v = 0; v < count; v++) {
      skinIndex[v * 4] = this.bone[v];
      skinWeight[v * 4] = 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
    geometry.setIndex(this.index);
    return geometry;
  }

  private push(
    p: THREE.Vector3,
    matrix: THREE.Matrix4 | undefined,
    mirror: boolean,
    color: THREE.Color,
    bone: number,
    group: number,
  ): void {
    if (matrix) p.applyMatrix4(matrix);
    this.position.push(mirror ? -p.x : p.x, p.y, p.z);
    this.color.push(color.r, color.g, color.b);
    this.bone.push(bone);
    this.group.push(group);
  }

  private triangle(a: number, b: number, c: number, mirror: boolean): void {
    if (mirror) this.index.push(a, c, b);
    else this.index.push(a, b, c);
  }

  /** Area-weighted normals, shared between coincident vertices of one group. */
  private normals(count: number): Float32Array {
    const own = new Float32Array(count * 3);
    const p = this.position;
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < this.index.length; i += 3) {
      const [a, b, c] = [this.index[i], this.index[i + 1], this.index[i + 2]];
      u.set(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]);
      v.set(p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]);
      u.cross(v);
      for (const k of [a, b, c]) {
        own[k * 3] += u.x;
        own[k * 3 + 1] += u.y;
        own[k * 3 + 2] += u.z;
      }
    }

    const sums = new Map<string, number[]>();
    const keyOf = (i: number): string =>
      `${this.group[i]}:${Math.round(p[i * 3] * 2e4)}:${Math.round(p[i * 3 + 1] * 2e4)}:${Math.round(p[i * 3 + 2] * 2e4)}`;
    for (let i = 0; i < count; i++) {
      const key = keyOf(i);
      const sum = sums.get(key) ?? [0, 0, 0];
      sum[0] += own[i * 3];
      sum[1] += own[i * 3 + 1];
      sum[2] += own[i * 3 + 2];
      sums.set(key, sum);
    }

    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = sums.get(keyOf(i))!;
      const length = Math.hypot(x, y, z) || 1;
      out[i * 3] = x / length;
      out[i * 3 + 1] = y / length;
      out[i * 3 + 2] = z / length;
    }
    return out;
  }
}
