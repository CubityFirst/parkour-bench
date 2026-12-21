import * as THREE from 'three';

/**
 * Waving flags. All of them share one instanced mesh; the cloth moves in the
 * vertex shader, including the shadow pass.
 *
 * Each position is the upper corner tied to the pole. The cloth streams away
 * from there along the wind.
 */

export interface Flags {
  object: THREE.Object3D;
  update(time: number): void;
  dispose(): void;
}

export interface FlagOptions {
  /** Length along the wind and height at the pole, metres. */
  size?: { length: number; height: number };
  /** Heading of the wind as a yaw: 0 blows to +x, positive turns towards -z. */
  wind?: number;
}

const CLOTH_VERTEX = /* glsl */ `
uniform float uTime;
attribute float aPhase;

// uv.x runs away from the pole, uv.y upwards. Amplitude grows with the distance from the pole.
vec3 clothPoint(vec2 at) {
  float along = at.x;
  float down = 1.0 - at.y;
  float t = uTime * (5.2 + aPhase * 1.1) + aPhase * 41.0;
  float gust = 0.75 + 0.25 * sin(uTime * 0.9 + aPhase * 17.0);
  float loose = along * (0.35 + 0.65 * along);
  float wave = sin(along * 7.5 - t + down * 1.3) * 0.13 + sin(along * 13.0 - t * 1.7 - down * 2.1) * 0.045;
  float reach = 1.0 - 0.10 * along * gust;
  float sag = along * along * (0.30 - 0.14 * gust) + sin(along * 6.0 - t * 0.9) * 0.025 * along;
  float taper = 1.0 - 0.10 * along;
  return vec3(
    along * reach * CLOTH_LENGTH,
    (-down * taper - 0.04 * along) * CLOTH_HEIGHT - sag * CLOTH_LENGTH,
    wave * loose * gust * CLOTH_LENGTH + down * along * 0.12 * CLOTH_LENGTH
  );
}
`;

export function createFlags(
  positions: ReadonlyArray<THREE.Vector3Like>, color: THREE.ColorRepresentation, options: FlagOptions = {},
): Flags {
  const size = options.size ?? { length: 1.5, height: 0.95 };
  const geometry = new THREE.PlaneGeometry(1, 1, 14, 6);
  const phases = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i++) phases[i] = (i * 0.618034) % 1;
  geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));

  const time = { value: 0 };
  const defines = `#define CLOTH_LENGTH ${size.length.toFixed(3)}\n#define CLOTH_HEIGHT ${size.height.toFixed(3)}\n`;
  const wave = (material: THREE.Material, withNormals: boolean) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${defines}${CLOTH_VERTEX}`)
        .replace('#include <begin_vertex>', 'vec3 transformed = clothPoint(uv);');
      if (!withNormals) return;
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', /* glsl */ `
        vec3 clothHere = clothPoint(uv);
        vec3 clothAlong = clothPoint(uv + vec2(0.02, 0.0)) - clothHere;
        vec3 clothUp = clothPoint(uv + vec2(0.0, 0.02)) - clothHere;
        vec3 objectNormal = normalize(cross(clothAlong, clothUp));
      `);
    };
    material.customProgramCacheKey = () => `flag-cloth-${withNormals}-${size.length}-${size.height}`;
  };

  // A little of its own light stands in for sun shining through the cloth.
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.16 });
  wave(material, true);
  const depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  wave(depthMaterial, false);

  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  mesh.name = 'flags';
  mesh.customDepthMaterial = depthMaterial;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const matrix = new THREE.Matrix4();
  positions.forEach((position, i) => {
    matrix.makeRotationY((options.wind ?? 0.6) + (phases[i] - 0.5) * 0.25).setPosition(position.x, position.y, position.z);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius += size.length * 1.5;

  return {
    object: mesh,
    update(now) { time.value = now; },
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
      depthMaterial.dispose();
    },
  };
}
