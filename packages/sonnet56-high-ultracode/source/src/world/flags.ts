/** All the orange-red flags of a scene as one mesh whose cloth waves in the vertex shader. */
import * as THREE from 'three';
import { MeshBuilder } from './meshBuilder';

export interface FlagSpot {
  x: number;
  y: number;
  z: number;
  /** Pole height in metres. */
  height: number;
}

export interface Flags {
  group: THREE.Group;
  update(time: number): void;
  dispose(): void;
}

const WIND = { x: 0.94, z: -0.34 };
const COLUMNS = 10;

export function createFlags(spots: readonly FlagSpot[]): Flags {
  const poles = new MeshBuilder();
  const positions: number[] = [];
  const wave: number[] = [];
  const indices: number[] = [];

  spots.forEach((spot, n) => {
    const top = spot.y + spot.height;
    poles.tube(spot, { x: spot.x, y: top + 0.08, z: spot.z }, 0.045, 0xc3ccd6, 6);
    const length = spot.height * 0.42;
    const drop = length * 0.6;
    const first = positions.length / 3;
    for (let i = 0; i <= COLUMNS; i++) {
      const u = i / COLUMNS;
      const x = spot.x + WIND.x * u * length;
      const z = spot.z + WIND.z * u * length;
      positions.push(x, top - u * drop * 0.12, z, x, top - drop + u * drop * 0.12, z);
      wave.push(u, n * 1.7, u, n * 1.7);
    }
    for (let i = 0; i < COLUMNS; i++) {
      const a = first + i * 2;
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });

  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cloth.setAttribute('aWave', new THREE.Float32BufferAttribute(wave, 2));
  cloth.setIndex(indices);
  cloth.computeVertexNormals();

  const time = { value: 0 };
  const clothMaterial = new THREE.MeshLambertMaterial({ color: 0xf5521a, emissive: 0x3a0c00, side: THREE.DoubleSide });
  clothMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aWave;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ripple = sin( aWave.x * 7.5 - uTime * 7.0 + aWave.y ) + 0.4 * sin( aWave.x * 13.0 - uTime * 11.0 + aWave.y * 2.0 );
        transformed.xz += vec2( ${(-WIND.z).toFixed(3)}, ${WIND.x.toFixed(3)} ) * ripple * aWave.x * 0.17;
        transformed.y += sin( aWave.x * 5.0 - uTime * 5.0 + aWave.y ) * aWave.x * 0.08;`,
      );
  };

  const poleGeometry = poles.build();
  const poleMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  const group = new THREE.Group();
  const flags = new THREE.Mesh(cloth, clothMaterial);
  group.add(new THREE.Mesh(poleGeometry, poleMaterial), flags);

  return {
    group,
    update: (t) => {
      time.value = t;
    },
    dispose() {
      cloth.dispose();
      clothMaterial.dispose();
      poleGeometry.dispose();
      poleMaterial.dispose();
    },
  };
}
