/* ============================================================================
   Environment — bright sky dome, sun, hemisphere fill, distance haze and a
   generated reflection map for glass. Tuned for the high-key Mirror's Edge look.
   ========================================================================== */

import * as THREE from 'three';

const SKY_TOP = new THREE.Color(0x3f86cf);
const SKY_BOTTOM = new THREE.Color(0xeaf2fa);
const HAZE = new THREE.Color(0xdfeaf5);

const skyVert = /* glsl */`
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const skyFrag = /* glsl */`
  varying vec3 vWorld;
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  uniform float offset;
  uniform float expo;
  void main() {
    float h = normalize(vWorld + vec3(0.0, offset, 0.0)).y;
    float t = pow(max(h, 0.0), expo);
    vec3 col = mix(bottomColor, topColor, t);
    // soft brightening toward the horizon band
    col += (1.0 - abs(h)) * 0.04;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface EnvironmentHandles {
  sun: THREE.DirectionalLight;
  envMap: THREE.Texture;
  dispose(): void;
}

export function createEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): EnvironmentHandles {
  // --- sky dome ------------------------------------------------------------
  const skyGeo = new THREE.SphereGeometry(4000, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: SKY_TOP },
      bottomColor: { value: SKY_BOTTOM },
      offset: { value: 400 },
      expo: { value: 0.6 },
    },
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.name = 'sky';
  scene.add(sky);

  // --- haze ---------------------------------------------------------------
  scene.fog = new THREE.Fog(HAZE.getHex(), 110, 620);

  // --- lights -------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xdcebff, 0xf3f1ea, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff5e6, 2.5);
  sun.position.set(80, 140, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera;
  cam.near = 20;
  cam.far = 520;
  cam.left = -140; cam.right = 140; cam.top = 140; cam.bottom = -140;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0xbfd8f5, 0.35);
  fill.position.set(-60, 50, -80);
  scene.add(fill);

  // --- reflection environment map (from a sky-only scene) -----------------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(skyGeo, skyMat);
  envScene.add(envSky);
  envScene.add(new THREE.HemisphereLight(0xdcebff, 0xf3f1ea, 1.0));
  const rt = pmrem.fromScene(envScene, 0.0);
  const envMap = rt.texture;
  scene.environment = envMap;
  pmrem.dispose();

  return {
    sun,
    envMap,
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      scene.remove(sky);
      rt.dispose();
    },
  };
}
