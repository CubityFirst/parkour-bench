import * as THREE from 'three';

const vert = /* glsl */`
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const frag = /* glsl */`
precision highp float;
varying vec3 vWorld;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uCloud;

// cheap value-noise fbm, enough for soft high-altitude cloud banks
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec3 dir = normalize(vWorld);
  float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.72));

  // sun disc + wide glow
  float sd = max(dot(dir, normalize(uSunDir)), 0.0);
  col += uSunColor * pow(sd, 620.0) * 1.6;
  col += uSunColor * pow(sd, 10.0) * 0.20;
  col += uSunColor * pow(sd, 2.5) * 0.06;

  // clouds, projected onto a virtual plane above the city
  if (dir.y > 0.012) {
    vec2 uv = dir.xz / (dir.y + 0.16) * 0.55;
    float c = fbm(uv * 1.5 + vec2(12.0, 4.0));
    c = smoothstep(0.48, 0.92, c + fbm(uv * 4.1) * 0.22);
    float fade = smoothstep(0.0, 0.34, dir.y);
    vec3 cloudCol = mix(vec3(0.92, 0.95, 0.99), vec3(1.0), c);
    col = mix(col, cloudCol, c * fade * uCloud);
  }

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface SkyRig {
  mesh: THREE.Mesh;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  horizonColor: THREE.Color;
  /** Builds a PMREM environment from the sky so glass reflects something believable. */
  buildEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture;
}

export function createSky(sunDirection: THREE.Vector3): SkyRig {
  const zenith = new THREE.Color('#2f7fd8');
  const horizon = new THREE.Color('#d6ecfb');
  const sunColor = new THREE.Color('#fff6e4');

  const material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: zenith },
      uHorizon: { value: horizon },
      uSunDir: { value: sunDirection.clone().normalize() },
      uSunColor: { value: sunColor },
      uCloud: { value: 0.85 },
    },
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;

  const sun = new THREE.DirectionalLight('#fff4e0', 4.6);
  sun.position.copy(sunDirection).multiplyScalar(240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 620;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.045;

  const hemi = new THREE.HemisphereLight('#d2e8ff', '#8c99a4', 1.05);

  return {
    mesh,
    sun,
    hemi,
    horizonColor: horizon.clone(),
    buildEnvironment(renderer: THREE.WebGLRenderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const scene = new THREE.Scene();
      const clone = new THREE.Mesh(mesh.geometry, material);
      scene.add(clone);
      const target = pmrem.fromScene(scene, 0, 1, 3000);
      pmrem.dispose();
      return target.texture;
    },
  };
}
