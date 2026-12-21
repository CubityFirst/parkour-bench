/**
 * Sky dome, haze, sunlight with a player-following shadow map, environment map
 * for reflections. The surrounding city lives in CityGenerator.
 */
import * as THREE from 'three';
import { disposeObject3D } from './LevelMesh';

export interface Environment {
  update(focus: THREE.Vector3, dt: number): void;
  dispose(): void;
}

/** From the scene toward the sun: high, behind and to the right of the route. */
const SUN_DIR = new THREE.Vector3(0.46, 0.72, 0.4).normalize();
const HAZE = new THREE.Color(0xc4defa);
const SHADOW_HALF = 55;
const SHADOW_SIZE = 2048;
/** The course runs toward -Z, so most of the shadow map is spent ahead of the player. */
const SHADOW_LEAD = 24;

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w * 0.99999; // always behind everything
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uHaze;
uniform float uTime;
varying vec3 vDir;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += amp * vnoise(p);
    p = p * 2.13 + 17.1;
    amp *= 0.5;
  }
  return sum;
}
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 mid = vec3(0.14, 0.45, 0.83);
  vec3 zenith = vec3(0.01, 0.14, 0.52);
  vec3 col = mix(uHaze, mid, smoothstep(0.0, 0.24, h));
  col = mix(col, zenith, smoothstep(0.18, 0.85, h));

  // cumulus banks: flattened dome projection, heavier near the horizon
  vec2 uv = d.xz / (h + 0.22) * 1.35 + vec2(uTime * 0.006, 0.0);
  float n = fbm(uv + fbm(uv * 1.7) * 0.7);
  float cover = mix(0.5, 0.66, smoothstep(0.1, 0.6, h));
  float cloud = smoothstep(cover, cover + 0.2, n) * smoothstep(0.015, 0.11, d.y);
  float lit = clamp((n - fbm(uv + uSun.xz * 0.12 + fbm(uv * 1.7) * 0.7)) * 4.0 + 0.6, 0.0, 1.0);
  vec3 cloudCol = mix(vec3(0.55, 0.68, 0.87), vec3(1.0, 0.99, 0.97), lit);
  col = mix(col, cloudCol, cloud * 0.94);

  float s = max(dot(d, uSun), 0.0);
  col += vec3(1.0, 0.9, 0.7) * (pow(s, 12.0) * 0.12 + pow(s, 300.0) * 0.45);
  col += vec3(6.0, 5.5, 4.6) * smoothstep(0.99955, 0.9998, s);

  // below the horizon: haze fading to a dim blue (also lights the env map)
  col = mix(col, vec3(0.18, 0.3, 0.5), smoothstep(0.0, -0.35, d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

function createSkyMesh(): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: { uSun: { value: SUN_DIR }, uHaze: { value: HAZE }, uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1; // after opaques, so hidden sky pixels are skipped
  return mesh;
}

export function createEnvironment(scene: THREE.Scene, renderer: THREE.WebGLRenderer): Environment {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sky = createSkyMesh();
  sky.onBeforeRender = (_r, _s, camera) => {
    sky.position.setFromMatrixPosition(camera.matrixWorld);
    sky.updateMatrixWorld();
  };

  // environment map baked once from the sky alone
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = createSkyMesh();
  envScene.add(envSky);
  const envTarget = pmrem.fromScene(envScene, 0, 0.1, 100);
  pmrem.dispose();
  envSky.geometry.dispose();
  envSky.material.dispose();

  const background = new THREE.Color().copy(HAZE);
  const fog = new THREE.Fog(HAZE.clone(), 90, 1100);
  scene.background = background;
  scene.fog = fog;
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.4;

  const sun = new THREE.DirectionalLight(0xfff0d8, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -SHADOW_HALF;
  cam.right = cam.top = SHADOW_HALF;
  cam.near = 1;
  cam.far = 450;
  cam.updateProjectionMatrix();
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2.5;

  const hemi = new THREE.HemisphereLight(0xaaccff, 0x6f86ac, 1.1);
  scene.add(sky, sun, sun.target, hemi);

  // light-space basis, matching the orientation the shadow camera will use
  const right = new THREE.Vector3(0, 1, 0).cross(SUN_DIR).normalize();
  const up = new THREE.Vector3().crossVectors(SUN_DIR, right);
  const snapped = new THREE.Vector3();
  const texel = (SHADOW_HALF * 2) / SHADOW_SIZE;
  let time = 0;

  const ahead = new THREE.Vector3();
  const follow = (player: THREE.Vector3) => {
    const focus = ahead.set(player.x, player.y, player.z - SHADOW_LEAD);
    const x = Math.round(focus.dot(right) / texel) * texel;
    const y = Math.round(focus.dot(up) / texel) * texel;
    snapped.copy(right).multiplyScalar(x).addScaledVector(up, y).addScaledVector(SUN_DIR, focus.dot(SUN_DIR));
    sun.target.position.copy(snapped);
    sun.position.copy(snapped).addScaledVector(SUN_DIR, 220);
    sun.target.updateMatrixWorld();
  };
  follow(new THREE.Vector3());

  return {
    update(focus, dt) {
      time += dt;
      sky.material.uniforms.uTime.value = time;
      follow(focus);
    },
    dispose() {
      scene.remove(sun, sun.target, hemi);
      disposeObject3D(sky);
      sun.dispose();
      hemi.dispose();
      envTarget.dispose();
      if (scene.environment === envTarget.texture) scene.environment = null;
      if (scene.fog === fog) scene.fog = null;
      if (scene.background === background) scene.background = null;
    },
  };
}
