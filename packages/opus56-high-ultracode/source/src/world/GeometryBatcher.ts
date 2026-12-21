import * as THREE from 'three';
import type { MaterialKey, MaterialSet } from './Materials.ts';

/**
 * Collects many small static shapes and bakes them into a few merged meshes,
 * one per material per map cell. That keeps draw calls low while still letting
 * the renderer cull parts of the city that are off-screen.
 *
 * Coordinates are metres. `y` is up, the route starts out heading along -z.
 * Box UVs are in metres too, so a repeating texture keeps the same scale on
 * every surface regardless of the size of the box it is applied to.
 */

export interface ShapeOptions {
  /** Rotation about the vertical axis, radians. */
  yaw?: number;
  /** Rotation about the local x axis, radians (applied before yaw). */
  pitch?: number;
  /** Rotation about the local z axis, radians (applied before yaw). */
  roll?: number;
  /** Multiplies the material colour. */
  tint?: THREE.ColorRepresentation;
  /** 0..1, how much the bottom edge is darkened to fake ambient occlusion. */
  ao?: number;
  /** 'meters' repeats a texture at world scale, 'unit' maps 0..1 on each face. */
  uv?: 'meters' | 'unit';
  /** Skip faces nobody can see. Any of 'px nx py ny pz nz'. */
  skip?: ReadonlyArray<Face>;
}

export type Face = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

interface Bucket {
  material: MaterialKey;
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
  vertexCount: number;
}

interface FaceDef {
  face: Face;
  normal: [number, number, number];
  /** Four corners as signs, counter-clockwise seen from outside. */
  corners: [number, number, number][];
  /** Which box dimensions the u and v axes run along. */
  axes: ['x' | 'z', 'y' | 'z'];
}

const FACES: FaceDef[] = [
  { face: 'px', normal: [1, 0, 0], corners: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], axes: ['z', 'y'] },
  { face: 'nx', normal: [-1, 0, 0], corners: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], axes: ['z', 'y'] },
  { face: 'py', normal: [0, 1, 0], corners: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], axes: ['x', 'z'] },
  { face: 'ny', normal: [0, -1, 0], corners: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], axes: ['x', 'z'] },
  { face: 'pz', normal: [0, 0, 1], corners: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], axes: ['x', 'y'] },
  { face: 'nz', normal: [0, 0, -1], corners: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], axes: ['x', 'y'] },
];

const FACE_UVS: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

const tmpMatrix = new THREE.Matrix4();
const tmpNormalMatrix = new THREE.Matrix3();
const tmpVec = new THREE.Vector3();
const tmpNormal = new THREE.Vector3();
const tmpColor = new THREE.Color();
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const UNIT_SCALE = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

export class GeometryBatcher {
  private readonly buckets = new Map<string, Bucket>();
  private readonly stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private readonly cellSize: number;

  constructor(cellSize = 72) {
    this.cellSize = cellSize;
  }

  /** Runs `build` inside a local frame placed at (x, y, z) and turned by `yaw`. */
  at(x: number, y: number, z: number, yaw: number, build: () => void): void {
    const local = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.stack.push(this.top().clone().multiply(local));
    build();
    this.stack.pop();
  }

  /** Axis-aligned box in the current frame, given by its centre and full size. */
  box(
    material: MaterialKey,
    cx: number, cy: number, cz: number,
    width: number, height: number, depth: number,
    options: ShapeOptions = {},
  ): void {
    tmpEuler.set(options.pitch ?? 0, options.yaw ?? 0, options.roll ?? 0);
    tmpMatrix.compose(tmpVec.set(cx, cy, cz), tmpQuat.setFromEuler(tmpEuler), UNIT_SCALE);
    tmpMatrix.premultiply(this.top());
    const bucket = this.bucketFor(material, tmpMatrix);
    tmpNormalMatrix.setFromMatrix4(tmpMatrix);
    tmpColor.set(options.tint ?? 0xffffff);
    const ao = 1 - (options.ao ?? 0);
    const size = { x: width, y: height, z: depth };

    for (const def of FACES) {
      if (options.skip?.includes(def.face)) continue;
      const base = bucket.vertexCount;
      tmpNormal.set(...def.normal).applyMatrix3(tmpNormalMatrix).normalize();
      const uScale = options.uv === 'unit' ? 1 : size[def.axes[0]];
      const vScale = options.uv === 'unit' ? 1 : size[def.axes[1]];
      def.corners.forEach((corner, i) => {
        tmpVec.set(corner[0] * width / 2, corner[1] * height / 2, corner[2] * depth / 2).applyMatrix4(tmpMatrix);
        const shade = corner[1] < 0 ? ao : 1;
        bucket.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
        bucket.normals.push(tmpNormal.x, tmpNormal.y, tmpNormal.z);
        bucket.uvs.push(FACE_UVS[i][0] * uScale, FACE_UVS[i][1] * vScale);
        bucket.colors.push(tmpColor.r * shade, tmpColor.g * shade, tmpColor.b * shade, 1);
      });
      bucket.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      bucket.vertexCount += 4;
    }
  }

  /** Same as `box`, but positioned by the centre of its underside. */
  block(
    material: MaterialKey,
    cx: number, bottomY: number, cz: number,
    width: number, height: number, depth: number,
    options: ShapeOptions = {},
  ): void {
    this.box(material, cx, bottomY + height / 2, cz, width, height, depth, options);
  }

  /** Round bar between two points in the current frame. */
  rod(
    material: MaterialKey,
    from: THREE.Vector3Like, to: THREE.Vector3Like,
    radius: number,
    options: { segments?: number; tint?: THREE.ColorRepresentation; caps?: boolean; radiusTo?: number } = {},
  ): void {
    const start = new THREE.Vector3(from.x, from.y, from.z);
    const axis = new THREE.Vector3(to.x, to.y, to.z).sub(start);
    const length = axis.length();
    if (length < 1e-5) return;
    const geometry = new THREE.CylinderGeometry(
      options.radiusTo ?? radius, radius, length, options.segments ?? 10, 1, !(options.caps ?? true));
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * Math.PI * 2, uv.getY(i) * length);
    const matrix = new THREE.Matrix4().compose(
      start.addScaledVector(axis, 0.5),
      new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()),
      UNIT_SCALE,
    );
    this.add(material, geometry, matrix, options.tint);
    geometry.dispose();
  }

  /** Adds any geometry. The geometry is copied, so the caller may dispose it. */
  add(
    material: MaterialKey,
    geometry: THREE.BufferGeometry,
    matrix: THREE.Matrix4 = new THREE.Matrix4(),
    tint: THREE.ColorRepresentation = 0xffffff,
  ): void {
    tmpMatrix.multiplyMatrices(this.top(), matrix);
    const bucket = this.bucketFor(material, tmpMatrix);
    tmpNormalMatrix.getNormalMatrix(tmpMatrix);
    tmpColor.set(tint);
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');
    const color = geometry.getAttribute('color');
    const base = bucket.vertexCount;
    for (let i = 0; i < position.count; i++) {
      tmpVec.fromBufferAttribute(position, i).applyMatrix4(tmpMatrix);
      bucket.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
      tmpNormal.fromBufferAttribute(normal, i).applyMatrix3(tmpNormalMatrix).normalize();
      bucket.normals.push(tmpNormal.x, tmpNormal.y, tmpNormal.z);
      bucket.uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      const r = color ? color.getX(i) : 1;
      const g = color ? color.getY(i) : 1;
      const b = color ? color.getZ(i) : 1;
      const a = color && color.itemSize === 4 ? color.getW(i) : 1;
      bucket.colors.push(tmpColor.r * r, tmpColor.g * g, tmpColor.b * b, a);
    }
    const index = geometry.getIndex();
    if (index) for (let i = 0; i < index.count; i++) bucket.indices.push(base + index.getX(i));
    else for (let i = 0; i < position.count; i++) bucket.indices.push(base + i);
    bucket.vertexCount += position.count;
  }

  /**
   * Soft contact shadow on the floor around a box-shaped object: dark where the
   * object meets the floor, fading out over `spread` metres.
   */
  contact(
    cx: number, floorY: number, cz: number,
    width: number, depth: number,
    options: { yaw?: number; spread?: number; strength?: number } = {},
  ): void {
    const spread = options.spread ?? 0.6;
    const strength = options.strength ?? 0.42;
    tmpMatrix.makeRotationY(options.yaw ?? 0).setPosition(cx, floorY + 0.012, cz).premultiply(this.top());
    const bucket = this.bucketFor('contact', tmpMatrix);
    const base = bucket.vertexCount;
    // Rings from the inside out; the middle ring gives the falloff a curve.
    const rings: [number, number][] = [[0, strength], [spread * 0.35, strength * 0.42], [spread, 0]];
    const perCorner = 4;
    for (const [grow, alpha] of rings) {
      for (let corner = 0; corner < 4; corner++) {
        const sx = corner === 0 || corner === 3 ? 1 : -1;
        const sz = corner < 2 ? 1 : -1;
        for (let step = 0; step < perCorner; step++) {
          const angle = (corner + step / (perCorner - 1)) * Math.PI / 2;
          tmpVec.set(
            sx * width / 2 + Math.cos(angle) * grow, 0,
            sz * depth / 2 + Math.sin(angle) * grow,
          ).applyMatrix4(tmpMatrix);
          bucket.positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
          bucket.normals.push(0, 1, 0);
          bucket.uvs.push(0, 0);
          bucket.colors.push(1, 1, 1, alpha);
        }
      }
    }
    const around = perCorner * 4;
    for (let ring = 0; ring < rings.length - 1; ring++) {
      for (let i = 0; i < around; i++) {
        const a = base + ring * around + i;
        const b = base + ring * around + (i + 1) % around;
        const c = a + around;
        const d = b + around;
        bucket.indices.push(a, b, c, b, d, c);
      }
    }
    bucket.vertexCount += around * rings.length;
  }

  /** Creates the merged meshes, adds them to `parent` and empties the batcher. */
  build(
    materials: MaterialSet,
    parent: THREE.Object3D,
    options: { castShadow?: boolean; receiveShadow?: boolean } = {},
  ): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [key, bucket] of this.buckets) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uvs, 2));
      if (bucket.material === 'contact') {
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(bucket.colors, 4));
      } else {
        const rgb = new Float32Array(bucket.vertexCount * 3);
        for (let i = 0; i < bucket.vertexCount; i++) {
          rgb[i * 3] = bucket.colors[i * 4];
          rgb[i * 3 + 1] = bucket.colors[i * 4 + 1];
          rgb[i * 3 + 2] = bucket.colors[i * 4 + 2];
        }
        geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      }
      geometry.setIndex(bucket.indices);
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
      const mesh = new THREE.Mesh(geometry, materials[bucket.material]);
      mesh.name = `batch:${key}`;
      const flat = bucket.material === 'contact';
      mesh.castShadow = !flat && (options.castShadow ?? true);
      mesh.receiveShadow = !flat && (options.receiveShadow ?? true);
      if (flat) mesh.renderOrder = 1;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    return meshes;
  }

  private top(): THREE.Matrix4 {
    return this.stack[this.stack.length - 1];
  }

  private bucketFor(material: MaterialKey, matrix: THREE.Matrix4): Bucket {
    const cellX = Math.floor(matrix.elements[12] / this.cellSize);
    const cellZ = Math.floor(matrix.elements[14] / this.cellSize);
    const key = `${material}:${cellX}:${cellZ}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { material, positions: [], normals: [], uvs: [], colors: [], indices: [], vertexCount: 0 };
      this.buckets.set(key, bucket);
    }
    return bucket;
  }
}
