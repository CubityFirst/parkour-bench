/**
 * The sky is painted once by a shader into a cube map at start-up. That gives
 * soft cumulus clouds for no per-frame cost and doubles as the reflection
 * source for glass.
 */
import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(0.42, 0.74, 0.34).normalize();
export const HAZE = new THREE.Color(0xc4e2fb);

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vDirection;
  uniform vec3 sunDirection;
  uniform vec3 haze;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float weight = 0.55;
    for (int i = 0; i < 6; i++) {
      value += weight * noise(p);
      p = p * 2.13 + vec3(1.7, 9.2, 3.1);
      weight *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 d = normalize(vDirection);
    float up = max(d.y, 0.0);
    vec3 zenith = vec3(0.018, 0.16, 0.62);
    vec3 middle = vec3(0.12, 0.43, 0.87);
    vec3 sky = mix(haze, middle, smoothstep(0.0, 0.22, up));
    sky = mix(sky, zenith, smoothstep(0.2, 0.85, up));

    // Cumulus banks, flattened toward the horizon.
    vec3 p = vec3(d.x, d.y * 2.6, d.z) * 2.6;
    float body = fbm(p + fbm(p * 1.7) * 0.7);
    float band = smoothstep(-0.02, 0.09, d.y) * (1.0 - smoothstep(0.42, 0.75, d.y));
    float cloud = smoothstep(0.54, 0.74, body) * band;
    float lit = smoothstep(0.54, 0.9, fbm(p + sunDirection * 0.22));
    vec3 cloudColor = mix(vec3(0.6, 0.74, 0.93), vec3(1.12, 1.1, 1.08), lit * 0.75 + 0.25);
    sky = mix(sky, cloudColor, cloud * 0.93);

    float facing = max(dot(d, sunDirection), 0.0);
    sky += vec3(1.0, 0.9, 0.72) * (pow(facing, 900.0) * 9.0 + pow(facing, 24.0) * 0.22);

    if (d.y < 0.0) sky = mix(haze, vec3(0.28, 0.37, 0.5), smoothstep(0.0, 0.35, -d.y));
    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function renderSky(renderer: THREE.WebGLRenderer): THREE.WebGLCubeRenderTarget {
  const target = new THREE.WebGLCubeRenderTarget(1024, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const geometry = new THREE.SphereGeometry(10, 48, 24);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      sunDirection: { value: SUN_DIRECTION },
      haze: { value: HAZE },
    },
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, material));
  const camera = new THREE.CubeCamera(0.1, 100, target);
  camera.update(renderer, scene);
  geometry.dispose();
  material.dispose();
  return target;
}
