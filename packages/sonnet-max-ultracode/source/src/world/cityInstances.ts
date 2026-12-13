/**
 * Repeated rooftop clutter of the skyline (AC units, stair huts, antenna masts) is drawn with InstancedMesh:
 * ONE shared unit box geometry plus a per-instance transform and colour per spatial chunk, instead of baking
 * thousands of identical little boxes into the merged vertex buffers.
 *
 * Usage: addRoofDetails() calls `sink.box(...)` with world-space corners and a linear RGB colour; the city
 * generator then turns every non-empty sink into one InstancedMesh (`toMesh`).
 */
import * as THREE from 'three';

const FLOATS_PER_INSTANCE = 9; // centre xyz, size xyz, linear rgb

export class InstanceSink {
  private readonly data: number[] = [];

  get count(): number {
    return this.data.length / FLOATS_PER_INSTANCE;
  }

  /** Axis aligned box between two corners, coloured with a linear RGB triple. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, g: number, b: number): void {
    this.data.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, g, b);
  }

  /** Build the static InstancedMesh (geometry is the shared unit box, centred on the origin). */
  toMesh(unitBox: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.InstancedMesh {
    const n = this.count;
    const mesh = new THREE.InstancedMesh(unitBox, material, n);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const d = this.data;
    for (let i = 0; i < n; i++) {
      const o = i * FLOATS_PER_INSTANCE;
      m.makeScale(d[o + 3]!, d[o + 4]!, d[o + 5]!).setPosition(d[o]!, d[o + 1]!, d[o + 2]!);
      mesh.setMatrixAt(i, m);
      c.setRGB(d[o + 6]!, d[o + 7]!, d[o + 8]!, THREE.LinearSRGBColorSpace);
      mesh.setColorAt(i, c);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false; // static
    mesh.updateMatrix();
    mesh.computeBoundingSphere(); // so the chunk is frustum culled as a whole
    return mesh;
  }
}
