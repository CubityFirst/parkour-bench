import * as THREE from 'three';
import { CollisionWorld, SurfaceType } from './CollisionWorld';

/**
 * Shared helper for building axis-aligned level geometry. Gameplay-relevant blocks are
 * never rotated so their rendered mesh AABB always matches the registered collider exactly.
 */
export class BlockBuilder {
  constructor(
    private readonly scene: THREE.Group,
    private readonly world: CollisionWorld,
    private readonly unitBox: THREE.BoxGeometry,
  ) {}

  /** Adds a static, axis-aligned, collidable block and its matching visual mesh. */
  addBlock(
    center: THREE.Vector3,
    size: THREE.Vector3,
    material: THREE.Material | THREE.Material[],
    type: SurfaceType = 'solid',
    wallNormals?: THREE.Vector3[],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.world.addBoxFromCenter(center, size, type, wallNormals);
    return mesh;
  }

  /** Adds a purely visual block with no collider (decoration sitting safely away from the path). */
  addDecoration(
    center: THREE.Vector3,
    size: THREE.Vector3,
    material: THREE.Material | THREE.Material[],
    rotationY = 0,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }
}
