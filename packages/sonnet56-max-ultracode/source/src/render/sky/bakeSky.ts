/**
 * Renders the procedural sky once: a sharp cube map for the background, and a smaller, sun-free one that
 * is prefiltered (PMREM) into the environment map that lights and reflects off every surface.
 */
import * as THREE from 'three';
import { createSkyMaterial, type SkyOptions } from './skyMaterial.ts';

export interface BakedSky {
  background: THREE.CubeTexture;
  environment: THREE.Texture;
  dispose(): void;
}

const renderCube = (renderer: THREE.WebGLRenderer, size: number, options: SkyOptions): THREE.WebGLCubeRenderTarget => {
  const target = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const geometry = new THREE.SphereGeometry(10, 32, 16);
  const material = createSkyMaterial(options);
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(geometry, material);
  dome.frustumCulled = false;
  scene.add(dome);
  const camera = new THREE.CubeCamera(0.1, 100, target);
  camera.update(renderer, scene);
  geometry.dispose();
  material.dispose();
  return target;
};

export function bakeSky(renderer: THREE.WebGLRenderer, sunDirection: THREE.Vector3): BakedSky {
  const background = renderCube(renderer, 768, { sunDirection, sunDisk: true, skyline: false });
  const reflected = renderCube(renderer, 256, { sunDirection, sunDisk: false, skyline: true });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const prefiltered = pmrem.fromCubemap(reflected.texture);
  pmrem.dispose();
  reflected.dispose();
  return {
    background: background.texture,
    environment: prefiltered.texture,
    dispose() {
      background.dispose();
      prefiltered.dispose();
    },
  };
}
