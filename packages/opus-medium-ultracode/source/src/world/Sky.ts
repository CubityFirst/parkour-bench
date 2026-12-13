import * as THREE from 'three';

export interface SkySystem {
  /** Normalized direction TOWARD the sun. */
  sunDirection: THREE.Vector3;
  update(camera: THREE.Camera): void;
  dispose(): void;
}

const ZENITH = new THREE.Color('#1559c4');
const HORIZON = new THREE.Color('#d8ecfa');
const GROUND = new THREE.Color('#6f7f90');

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
  // Push to just inside the far plane so the dome never gets clipped, whatever camera.far is.
  gl_Position.z = gl_Position.w * 0.99999;
}
`;

const SKY_FRAG = /* glsl */ `
#include <common>

uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vDir;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;

  // Gradient: pale horizon -> saturated zenith, curve keeps a wide bright band low down.
  float t = pow(clamp(h, 0.0, 1.0), 0.42);
  vec3 col = mix(uHorizon, uZenith, t);
  // Slight warm-white glow along the horizon toward the sun.
  float sunAmt = max(dot(dir, uSunDir), 0.0);
  col += vec3(1.0, 0.97, 0.9) * pow(sunAmt, 6.0) * 0.18 * (1.0 - t);

  #ifdef ENV_MODE
    // Lower hemisphere: bluish-gray 'city below'.
    col = mix(col, uGround, smoothstep(0.0, -0.25, h));
    col += vec3(1.0, 0.96, 0.88) * pow(sunAmt, 64.0) * 2.0;
  #else
    // Below horizon: keep the horizon haze (city + street cover this anyway).
    col = mix(col, uHorizon * 0.92, smoothstep(0.0, -0.1, h));

    // Stylized cumulus: project onto a virtual cloud plane, mask to 5-30 deg band.
    if (h > 0.0) {
      vec2 uv = dir.xz / (h + 0.06) * 1.4;
      uv += vec2(uTime * 0.012, uTime * 0.004);
      float n = fbm(uv);
      float band = smoothstep(0.06, 0.12, h) * (1.0 - smoothstep(0.38, 0.62, h));
      float cover = smoothstep(0.50, 0.68, n) * band;
      // Fake self-shadowing: sample offset toward the sun, darker where denser behind.
      float n2 = fbm(uv + normalize(uSunDir.xz + 1e-4) * 0.12);
      float shade = clamp(0.80 + (n - n2) * 2.2, 0.68, 1.0);
      vec3 cloudCol = mix(vec3(0.74, 0.80, 0.90), vec3(1.08, 1.07, 1.05), shade);
      // Clouds fade into haze close to the horizon.
      cloudCol = mix(uHorizon, cloudCol, smoothstep(0.03, 0.15, h));
      col = mix(col, cloudCol, cover * 0.95);
    }

    // Sun disc + halo.
    float disc = smoothstep(0.99955, 0.99985, sunAmt);
    col += vec3(1.0, 0.97, 0.9) * (pow(sunAmt, 900.0) * 1.2 + pow(sunAmt, 90.0) * 0.35 + disc * 6.0);
    // High-key boost so the sky reads bright and airy after ACES.
    col *= 1.04;
  #endif

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function makeSkyMaterial(sunDir: THREE.Vector3, envMode: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    defines: envMode ? { ENV_MODE: '' } : {},
    uniforms: {
      uZenith: { value: ZENITH.clone() },
      uHorizon: { value: HORIZON.clone() },
      uGround: { value: GROUND.clone() },
      uSunDir: { value: sunDir.clone() },
      uTime: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
}

export function createSky(scene: THREE.Scene, renderer: THREE.WebGLRenderer): SkySystem {
  const sunDirection = new THREE.Vector3(-0.42, 0.74, 0.52).normalize();

  // --- Visible dome ---
  const domeGeo = new THREE.SphereGeometry(1500, 48, 24);
  const domeMat = makeSkyMaterial(sunDirection, false);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  dome.name = 'SkyDome';
  scene.add(dome);

  // --- Fog / background fallback (horizon colour) ---
  scene.fog = new THREE.Fog(HORIZON.clone(), 120, 1100);
  scene.background = HORIZON.clone();

  // --- Environment map for reflections ---
  const envScene = new THREE.Scene();
  const envGeo = new THREE.SphereGeometry(50, 32, 16);
  const envMat = makeSkyMaterial(sunDirection, true);
  envScene.add(new THREE.Mesh(envGeo, envMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(envScene, 0.02, 0.1, 100);
  pmrem.dispose();
  envGeo.dispose();
  envMat.dispose();
  scene.environment = envRT.texture;

  const start = performance.now();
  const camPos = new THREE.Vector3();

  return {
    sunDirection,
    update(camera: THREE.Camera): void {
      camera.getWorldPosition(camPos);
      dome.position.copy(camPos);
      domeMat.uniforms.uTime.value = (performance.now() - start) / 1000;
    },
    dispose(): void {
      scene.remove(dome);
      domeGeo.dispose();
      domeMat.dispose();
      if (scene.environment === envRT.texture) scene.environment = null;
      envRT.dispose();
    },
  };
}
