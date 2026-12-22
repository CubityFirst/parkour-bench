import * as THREE from 'three';
import { SUN_DIRECTION } from './atmosphere';

/**
 * Cumulus clouds, ray-marched through a real cloud layer but only once: the
 * result is a panorama the sky samples like any other texture. Red holds cover,
 * green how brightly the cloud is lit, blue how much air lies in front of it.
 */

const VOLUME_SIZE = 96;
const PANORAMA_WIDTH = 4096;
const PANORAMA_HEIGHT = 1024;
/** The panorama is drawn in strips so slow graphics chips never stall on one huge draw. */
const STRIPS = 16;

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** One slice of a tileable noise volume: red = big rounded lumps, green = fine cauliflower detail. */
const VOLUME_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform float uSlice;

vec3 hash3(vec3 p) {
  uvec3 q = uvec3(ivec3(p) + 1024);
  q = q * 1664525u + 1013904223u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  q ^= q >> 16u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  return vec3(q) / 4294967295.0;
}

/** Closeness to the nearest of a set of scattered points: 1 at a point, falling to 0. */
float cells(vec3 p, float period) {
  p *= period;
  vec3 base = floor(p);
  vec3 f = p - base;
  float nearest = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 offset = vec3(x, y, z);
    vec3 d = offset + hash3(mod(base + offset, period)) - f;
    nearest = min(nearest, dot(d, d));
  }
  return 1.0 - sqrt(nearest);
}

float gradientNoise(vec3 p, float period) {
  p *= period;
  vec3 i = floor(p);
  vec3 f = p - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float corner[8];
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    corner[k] = dot(hash3(mod(i + o, period) + 57.0) * 2.0 - 1.0, f - o);
  }
  return mix(mix(mix(corner[0], corner[1], u.x), mix(corner[2], corner[3], u.x), u.y),
             mix(mix(corner[4], corner[5], u.x), mix(corner[6], corner[7], u.x), u.y), u.z);
}

void main() {
  vec3 p = vec3(vUv, uSlice);
  float smooth_ = 0.0;
  float weight = 0.62;
  float period = 4.0;
  for (int i = 0; i < 4; i++) {
    smooth_ += gradientNoise(p, period) * weight;
    weight *= 0.5;
    period *= 2.0;
  }
  smooth_ = clamp(smooth_ * 0.85 + 0.5, 0.0, 1.0);
  float lumps = cells(p, 5.0) * 0.625 + cells(p, 10.0) * 0.25 + cells(p, 20.0) * 0.125;
  float shape = clamp((smooth_ - (lumps - 1.0)) / (2.0 - lumps), 0.0, 1.0);
  float detail = cells(p, 9.0) * 0.58 + cells(p, 18.0) * 0.28 + cells(p, 36.0) * 0.14;
  gl_FragColor = vec4(shape, detail, 0.0, 1.0);
}
`;

const PANORAMA_FRAGMENT = /* glsl */ `
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D uVolume;
uniform vec3 uSunDirection;

// Kilometres.
const float EARTH = 6371.0;
const float BASE = 1.15;
const float TOP = 3.9;
const float FARTHEST = 62.0;

float remap(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }

/** Distance along a ray from the ground to a shell at the given height. */
float shell(float up, float height) {
  float b = EARTH * up;
  return -b + sqrt(b * b + height * (2.0 * EARTH + height));
}

float altitude(vec3 p) { return length(p + vec3(0.0, EARTH, 0.0)) - EARTH; }

float density(vec3 p, bool fine) {
  float h = (altitude(p) - BASE) / (TOP - BASE);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  // Where clouds gather: broad banks with clear air between them.
  float bank = textureLod(uVolume, vec3(p.xz * 0.029 + vec2(0.12, 0.83), 0.35), 0.0).r;
  float patches = textureLod(uVolume, vec3(p.xz * 0.084 + vec2(0.35, 0.67), 0.75), 0.0).r;
  // More of them further out, so they gather into banks along the horizon.
  float gather = 0.045 * smoothstep(9.0, 34.0, length(p.xz));
  float cover = remap(bank * 0.62 + patches * 0.38 + gather, 0.655, 0.795);
  if (cover <= 0.0) return 0.0;
  // Flat bases, and tops that rise higher where the bank is thicker.
  float profile = smoothstep(0.0, 0.055, h) * (1.0 - smoothstep(0.12 + 0.30 * cover, 0.34 + 0.66 * cover, h));
  float shape = textureLod(uVolume, p * vec3(0.150, 0.185, 0.150), 0.0).r;
  float d = remap(shape * profile, 1.0 - 0.80 * cover, 1.0) * cover;
  if (d <= 0.0 || !fine) return d;
  float detail = textureLod(uVolume, p * 0.72, 0.0).g * 0.7 + textureLod(uVolume, p * 1.9, 0.0).g * 0.3;
  return remap(d, (1.0 - detail) * 0.52 * (1.0 - d * 0.6), 1.0);
}

void main() {
  float azimuth = (vUv.x - 0.5) * 6.2831853;
  float elevation = max(vUv.y * vUv.y, 0.00002) * 1.5707963;
  vec3 dir = vec3(cos(elevation) * cos(azimuth), sin(elevation), cos(elevation) * sin(azimuth));
  float start = shell(dir.y, BASE);
  float end = min(shell(dir.y, TOP), FARTHEST);
  float clear_ = 1.0;
  float light = 0.0;
  float reach = 0.0;
  if (start < end) {
    float toSun = dot(dir, uSunDirection);
    // Long strides through clear air, short ones inside cloud, where the detail is.
    float stride = (end - start) / 150.0;
    float t = start;
    int emptySteps = 9;
    for (int i = 0; i < 340; i++) {
      if (t > end || clear_ < 0.01) break;
      vec3 p = dir * t;
      bool inside = emptySteps < 9;
      float d = density(p, inside);
      if (!inside) {
        // Something ahead: back up to where the last long stride began and look closely.
        if (d > 0.0) { emptySteps = 0; t = max(start, t - stride); } else t += stride;
        continue;
      }
      float fineStep = max(0.028, t * 0.0034);
      t += fineStep;
      if (d <= 0.0) { emptySteps++; continue; }
      emptySteps = 0;
      float depth = 0.0;
      float hop = 0.07;
      vec3 q = p;
      for (int k = 0; k < 6; k++) {
        q += uSunDirection * hop;
        depth += density(q, k < 3) * hop;
        hop *= 1.65;
      }
      float h = clamp((altitude(p) - BASE) / (TOP - BASE), 0.0, 1.0);
      // Direct sun, light scattered around inside the cloud, and skylight from above.
      float direct = exp(-depth * 9.0) * 0.70 + exp(-depth * 2.0) * 0.30;
      float bright = direct * (0.80 + 0.20 * pow(max(toSun, 0.0), 3.0)) + 0.16 * smoothstep(0.0, 0.7, h);
      float passed = exp(-d * fineStep * 15.0);
      light += clear_ * (1.0 - passed) * bright;
      reach += clear_ * (1.0 - passed) * t;
      clear_ *= passed;
    }
  }
  float cover = 1.0 - clear_;
  float air = cover > 0.0 ? 1.0 - exp(-reach / cover / 34.0) : 0.0;
  gl_FragColor = vec4(cover, cover > 0.0 ? clamp(light / cover, 0.0, 1.0) : 0.0, air, 1.0);
}
`;

/** Bakes the panorama. Takes a few milliseconds on a desktop card. */
export function bakeClouds(renderer: THREE.WebGLRenderer): THREE.Texture {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const camera = new THREE.Camera();
  const previous = renderer.getRenderTarget();
  const { autoClear } = renderer;
  renderer.autoClear = false;

  const volume = new THREE.WebGL3DRenderTarget(VOLUME_SIZE, VOLUME_SIZE, VOLUME_SIZE, {
    format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  });
  volume.texture.wrapR = THREE.RepeatWrapping;
  const volumeMaterial = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: VOLUME_FRAGMENT, uniforms: { uSlice: { value: 0 } }, depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(geometry, volumeMaterial);
  quad.frustumCulled = false;
  for (let slice = 0; slice < VOLUME_SIZE; slice++) {
    volumeMaterial.uniforms.uSlice!.value = (slice + 0.5) / VOLUME_SIZE;
    renderer.setRenderTarget(volume, slice);
    renderer.render(quad, camera);
  }

  const panorama = new THREE.WebGLRenderTarget(PANORAMA_WIDTH, PANORAMA_HEIGHT, {
    type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping,
  });
  const panoramaMaterial = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: PANORAMA_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uVolume: { value: volume.texture }, uSunDirection: { value: SUN_DIRECTION } },
  });
  quad.material = panoramaMaterial;
  panorama.scissorTest = true;
  const strip = PANORAMA_WIDTH / STRIPS;
  for (let i = 0; i < STRIPS; i++) {
    panorama.scissor.set(i * strip, 0, strip, PANORAMA_HEIGHT);
    // Mipmaps are only worth building once the last strip is in.
    panorama.texture.generateMipmaps = i === STRIPS - 1;
    renderer.setRenderTarget(panorama);
    renderer.render(quad, camera);
  }

  renderer.setRenderTarget(previous);
  renderer.autoClear = autoClear;
  volume.dispose();
  volumeMaterial.dispose();
  panoramaMaterial.dispose();
  geometry.dispose();
  return panorama.texture;
}
