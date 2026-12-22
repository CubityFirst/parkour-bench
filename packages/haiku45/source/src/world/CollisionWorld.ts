import * as THREE from 'three';

export class CollisionWorld {
  public staticMeshes: THREE.Mesh[] = [];

  public addStaticMesh(mesh: THREE.Mesh): void {
    this.staticMeshes.push(mesh);
  }

  public getCollidableObjects(): THREE.Object3D[] {
    return this.staticMeshes;
  }

  public clear(): void {
    this.staticMeshes = [];
  }
}
