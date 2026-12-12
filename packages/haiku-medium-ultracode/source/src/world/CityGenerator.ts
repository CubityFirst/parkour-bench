import * as THREE from 'three';
import { createMaterials } from './Materials';

/** Small deterministic PRNG so the skyline is the same on every load. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Rectangle kept clear of background towers: the playable route area. */
const CORE = { minX: -60, maxX: 60, minZ: -240, maxZ: 60 };
const BASE_Y = -60;
const TOWER_COUNT = 320;

interface Tower {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  glass: boolean;
}

/**
 * Background skyline outside the playable level. Towers are instanced
 * (two draw calls total) and have no collision.
 */
export function buildCity(scene: THREE.Scene): void {
  const rand = seeded(20260412);
  const mats = createMaterials();
  const towers: Tower[] = [];

  let attempts = 0;
  while (towers.length < TOWER_COUNT && attempts++ < 20000) {
    const x = -220 + rand() * 440;
    const z = -330 + rand() * 400;
    if (x > CORE.minX && x < CORE.maxX && z > CORE.minZ && z < CORE.maxZ) continue;
    towers.push({
      x,
      z,
      w: 8 + rand() * 20,
      d: 8 + rand() * 20,
      h: 60 + Math.pow(rand(), 1.6) * 190,
      glass: rand() < 0.45,
    });
  }

  const unit = new THREE.BoxGeometry(1, 1, 1);
  addInstanced(scene, unit, mats.cityWhite, towers.filter((t) => !t.glass));
  addInstanced(scene, unit, mats.cityGlass, towers.filter((t) => t.glass));
}

function addInstanced(scene: THREE.Scene, geometry: THREE.BufferGeometry, material: THREE.Material, list: Tower[]): void {
  if (list.length === 0) return;
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  list.forEach((t, i) => {
    position.set(t.x, BASE_Y + t.h / 2, t.z);
    scale.set(t.w, t.h, t.d);
    matrix.compose(position, rotation, scale);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
}

/** Gradient sky dome: pale near the horizon, saturated blue overhead. */
export function buildSky(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(900, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2f7fd8) },
      horizonColor: { value: new THREE.Color(0xc4e6f8) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizonColor, topColor, pow(h, 0.55));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = -1;
  return mesh;
}
