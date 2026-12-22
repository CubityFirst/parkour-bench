import * as THREE from 'three';
import type { Materials } from '../../render/Materials';
import { WIND_YAW } from '../wind';

const SIZE = { w: 2.2, h: 1.35 };

/** Flags on the roofs along the route. One instanced mesh; the wind is a wave in the vertex shader. */
export class FlagSet {
  private readonly time = { value: 0 };
  private readonly matrices: THREE.Matrix4[] = [];
  private readonly colors: THREE.Color[] = [];

  /** Hangs a flag from the top of a pole at (x, y, z). */
  add(x: number, y: number, z: number, color: number): void {
    // Gusts between the buildings turn each flag a little out of the common wind.
    const yaw = WIND_YAW + Math.sin(x * 1.7 + z) * 0.16;
    this.matrices.push(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - SIZE.h / 2, z));
    this.colors.push(new THREE.Color(color));
  }

  build(parent: THREE.Object3D, materials: Materials): void {
    if (this.matrices.length === 0) return;
    const geometry = new THREE.PlaneGeometry(SIZE.w, SIZE.h, 8, 2).translate(SIZE.w / 2, 0, 0);
    const material = materials.own(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }));
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          float phase = uTime * 5.5 + instanceMatrix[3].x + instanceMatrix[3].z - position.x * 3.4;
          float slack = position.x / ${SIZE.w.toFixed(1)};
          vec3 objectNormal = normalize( vec3( cos( phase ) * 0.75 * slack, 0.0, 1.0 ) );`,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          vec3 transformed = position;
          transformed.z += sin( phase ) * 0.24 * slack;
          transformed.y -= slack * slack * 0.22;`,
        );
    };
    const mesh = new THREE.InstancedMesh(geometry, material, this.matrices.length);
    this.matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, this.colors[i]);
    });
    mesh.name = 'city-flags';
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  update(time: number): void {
    this.time.value = time;
  }
}
