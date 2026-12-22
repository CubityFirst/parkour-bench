import * as THREE from 'three';

export interface BoxSpec {
  /** Centre of the box on X/Z and its BOTTOM on Y, in world space. */
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw?: number;
  /** Tint, multiplied with the material colour. */
  color?: number;
  /** Texture metres per UV unit. Default 1, i.e. UVs are in metres. */
  uvScale?: number;
  /** Shift of the UVs in metres, to vary repeated objects. */
  uvOffset?: number;
  /** Skip faces that can never be seen: any of 'n s e w t b' (n = local -Z, e = local +X). */
  skip?: string;
  /** 0..1 darkening of the lower vertices, a cheap contact shadow. */
  ao?: number;
}

interface Bucket {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

const tmpColor = new THREE.Color();
const tmpVec = new THREE.Vector3();
const tmpNormal = new THREE.Vector3();
const tmpNormalMatrix = new THREE.Matrix3();

/** Face table: name, normal, u axis, v axis (local space, unit box from -0.5..0.5 / 0..1). */
const FACES: { key: string; n: number[]; u: number[]; v: number[] }[] = [
  { key: 'e', n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { key: 'w', n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { key: 't', n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { key: 'b', n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { key: 's', n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { key: 'n', n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

/**
 * Collects static geometry in world space, one bucket per material, and bakes each bucket into a
 * single mesh. Thousands of parts end up as a handful of draw calls.
 */
export class GeometryBatch {
  private readonly buckets = new Map<THREE.Material, Bucket>();

  private bucket(material: THREE.Material): Bucket {
    let b = this.buckets.get(material);
    if (!b) {
      b = { positions: [], normals: [], uvs: [], colors: [], indices: [] };
      this.buckets.set(material, b);
    }
    return b;
  }

  /** An upright box with UVs in metres: walls run horizontally / vertically, tops follow local X / -Z. */
  box(material: THREE.Material, spec: BoxSpec): this {
    const b = this.bucket(material);
    const { x, y, z, w, h, d } = spec;
    const cos = Math.cos(spec.yaw ?? 0);
    const sin = Math.sin(spec.yaw ?? 0);
    const scale = 1 / (spec.uvScale ?? 1);
    const shift = spec.uvOffset ?? 0;
    const skip = spec.skip ?? '';
    tmpColor.set(spec.color ?? 0xffffff);
    const { r, g, b: bl } = tmpColor;
    const low = 1 - (spec.ao ?? 0);
    for (const face of FACES) {
      if (skip.includes(face.key)) continue;
      const base = b.positions.length / 3;
      const [nx, ny, nz] = face.n;
      const uLen = Math.abs(face.u[0]) * w + Math.abs(face.u[2]) * d;
      const vLen = Math.abs(face.v[1]) * h + Math.abs(face.v[2]) * d;
      for (let i = 0; i < 4; i++) {
        const su = i === 1 || i === 2 ? 0.5 : -0.5;
        const sv = i >= 2 ? 0.5 : -0.5;
        const lx = (nx * 0.5 + face.u[0] * su + face.v[0] * sv) * w;
        const ly = (ny * 0.5 + face.v[1] * sv + 0.5) * h;
        const lz = (nz * 0.5 + face.u[2] * su + face.v[2] * sv) * d;
        b.positions.push(x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos);
        b.normals.push(nx * cos + nz * sin, ny, -nx * sin + nz * cos);
        b.uvs.push(((su + 0.5) * uLen + shift) * scale, ((sv + 0.5) * vLen + (ny === 0 ? 0 : shift)) * scale);
        const shade = ly < h * 0.5 ? low : 1;
        b.colors.push(r * shade, g * shade, bl * shade);
      }
      b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }

  /** Any geometry, transformed into world space. UVs are kept as they are. */
  add(material: THREE.Material, geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, color = 0xffffff): this {
    const b = this.bucket(material);
    const base = b.positions.length / 3;
    const pos = geometry.getAttribute('position');
    const nor = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');
    const col = geometry.getAttribute('color');
    tmpColor.set(color);
    tmpNormalMatrix.getNormalMatrix(matrix);
    for (let i = 0; i < pos.count; i++) {
      tmpVec.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      b.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
      tmpNormal.fromBufferAttribute(nor, i).applyMatrix3(tmpNormalMatrix).normalize();
      b.normals.push(tmpNormal.x, tmpNormal.y, tmpNormal.z);
      b.uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      b.colors.push(
        tmpColor.r * (col ? col.getX(i) : 1),
        tmpColor.g * (col ? col.getY(i) : 1),
        tmpColor.b * (col ? col.getZ(i) : 1),
      );
    }
    if (geometry.index) {
      for (let i = 0; i < geometry.index.count; i++) b.indices.push(base + geometry.index.getX(i));
    } else {
      for (let i = 0; i < pos.count; i++) b.indices.push(base + i);
    }
    return this;
  }

  /** Bakes all buckets into meshes and adds them to `parent`. The batch is empty afterwards. */
  build(parent: THREE.Object3D, options: { castShadow?: boolean; receiveShadow?: boolean } = {}): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [material, b] of this.buckets) {
      if (b.indices.length === 0) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
      geometry.setIndex(b.indices);
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, material);
      const flat = material.userData.flat === true;
      mesh.castShadow = (options.castShadow ?? true) && !flat;
      mesh.receiveShadow = options.receiveShadow ?? true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    return meshes;
  }
}

/** Matrix helper for GeometryBatch.add(): position, yaw / pitch / roll and scale. */
export function placed(
  x: number,
  y: number,
  z: number,
  yaw = 0,
  scale: number | [number, number, number] = 1,
  pitch = 0,
  roll = 0,
): THREE.Matrix4 {
  const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
}

/** Frees the geometries below a node (materials are shared and owned by the Materials class). */
export function disposeGeometries(root: THREE.Object3D): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
  });
}
