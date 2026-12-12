import * as THREE from 'three';
import { Materials, UNIT_BOX } from './Materials';

/**
 * Generates the distant background city as two InstancedMeshes (glass towers
 * and solid white/concrete towers). Hundreds of buildings cost only two draw
 * calls, and distance fog blends them into the horizon for depth.
 */
export class CityGenerator {
  readonly group = new THREE.Group();
  private glassMesh!: THREE.InstancedMesh;
  private solidMesh!: THREE.InstancedMesh;

  constructor(private mats: Materials) {
    this.generate();
  }

  private generate(): void {
    const glass: THREE.Matrix4[] = [];
    const solid: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    // Deterministic-ish pseudo-random so the skyline is stable across reloads.
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    const step = 26;
    for (let x = -400; x <= 400; x += step) {
      for (let z = -180; z <= 580; z += step) {
        // leave the playable corridor clear
        if (Math.abs(x) < 24 && z > -20 && z < 372) continue;
        const jx = x + (rnd() - 0.5) * 16;
        const jz = z + (rnd() - 0.5) * 16;
        // skip some for irregularity
        if (rnd() < 0.18) continue;
        const dist = Math.hypot(jx, jz - 180);
        // taller towers tend to cluster; nearer-the-edge ones a bit shorter
        const h = 18 + rnd() * rnd() * 104 + Math.max(0, 1 - dist / 420) * 20;
        const w = 10 + rnd() * 16;
        const d = 10 + rnd() * 16;
        pos.set(jx, h / 2, jz);
        scale.set(w, h, d);
        m.compose(pos, quat, scale);
        if (rnd() < 0.55) glass.push(m.clone());
        else solid.push(m.clone());
      }
    }

    this.glassMesh = this.buildInstanced(glass, this.makeGlassMat(), true);
    this.solidMesh = this.buildInstanced(solid, this.mats.white.clone(), false);
    this.group.add(this.glassMesh, this.solidMesh);
  }

  private makeGlassMat(): THREE.MeshStandardMaterial {
    const mat = this.mats.glass.clone();
    mat.map = this.mats.windowTex.clone();
    mat.map.wrapS = THREE.RepeatWrapping;
    mat.map.wrapT = THREE.RepeatWrapping;
    mat.map.repeat.set(3, 8);
    mat.map.needsUpdate = true;
    return mat;
  }

  private buildInstanced(
    matrices: THREE.Matrix4[],
    material: THREE.Material,
    glass: boolean,
  ): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(UNIT_BOX, material, matrices.length);
    const color = new THREE.Color();
    for (let i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      // subtle per-building tint variation
      if (glass) color.setHSL(0.57, 0.28, 0.55 + Math.random() * 0.2);
      else color.setHSL(0.6, 0.04, 0.82 + Math.random() * 0.12);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    return mesh;
  }

  dispose(): void {
    this.glassMesh.dispose();
    this.solidMesh.dispose();
  }
}
