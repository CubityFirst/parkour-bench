import {
  BoxGeometry, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3, type Material, type Scene,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Aabb } from './CollisionWorld.ts';

/**
 * Collects static geometry per material and emits one mesh per material and
 * map region: few draw calls, while far regions can still be frustum culled.
 */
export class MeshBatch {
  private readonly parts = new Map<string, { material: Material; list: BufferGeometry[] }>();

  add(material: Material, geometry: BufferGeometry, matrix?: Matrix4): void {
    // Baked positions are in world metres, which the box mapping relies on.
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new Vector3());
    const key = `${material.uuid}:${Math.floor(c.x / 90)}:${Math.floor(c.z / 90)}`;
    const part = this.parts.get(key);
    if (part) part.list.push(g);
    else this.parts.set(key, { material, list: [g] });
  }

  box(material: Material, b: Aabb): void {
    const g = new BoxGeometry(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ);
    g.translate((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2);
    this.add(material, g);
  }

  at(material: Material, geometry: BufferGeometry, x: number, y: number, z: number, rotation = new Quaternion()): void {
    this.add(material, geometry, new Matrix4().compose(new Vector3(x, y, z), rotation, new Vector3(1, 1, 1)));
  }

  build(scene: Scene): void {
    for (const { material, list } of this.parts.values()) {
      const mesh = new Mesh(mergeGeometries(list), material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      list.forEach((g) => g.dispose());
    }
    this.parts.clear();
  }
}
