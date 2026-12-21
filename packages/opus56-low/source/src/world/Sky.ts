import {
  BackSide, Color, CubeCamera, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3,
  WebGLCubeRenderTarget, type WebGLRenderer,
} from 'three';

export const SUN_DIR = new Vector3(0.62, 0.86, 0.42).normalize();
export const HAZE = new Color(0.56, 0.77, 0.95);

const fragmentShader = /* glsl */ `
varying vec3 vDir;
uniform vec3 sunDir;
uniform vec3 haze;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
  return s;
}

void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(haze, vec3(0.10, 0.42, 0.90), pow(smoothstep(0.0, 0.55, h), 0.62));
  col = mix(col, vec3(0.035, 0.22, 0.66), smoothstep(0.35, 1.0, h));

  float sun = max(dot(d, sunDir), 0.0);
  col += vec3(1.0, 0.93, 0.8) * (0.16 * pow(sun, 6.0) + 0.35 * pow(sun, 60.0));

  // Cloud layer projected on a plane; denser banks sit low on the horizon.
  vec2 p = d.xz / (h + 0.16);
  float n = fbm(p * 0.95 + 3.1);
  float lit = fbm(p * 0.95 + 3.1 + sunDir.xz * 0.16);
  float cover = mix(0.36, 0.57, smoothstep(0.08, 0.6, h));
  float c = smoothstep(cover, cover + 0.2, n) * smoothstep(0.0, 0.06, d.y);
  vec3 cloud = mix(vec3(0.70, 0.81, 0.93), vec3(1.12), clamp(0.6 + (n - lit) * 3.4, 0.0, 1.0));
  col = mix(col, mix(cloud, haze * 1.18, 1.0 - smoothstep(0.0, 0.2, h)), c * 0.92);

  col += vec3(9.0, 8.4, 7.2) * smoothstep(0.99955, 0.9998, sun);
  col = mix(col, haze * vec3(0.72, 0.78, 0.84), smoothstep(0.0, -0.35, d.y));
  gl_FragColor = vec4(col, 1.0);
}`;

/** Paints the sky once into a cube map, which then serves as background and reflections. */
export function createSky(renderer: WebGLRenderer, scene: Scene): void {
  const target = new WebGLCubeRenderTarget(1024, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const paint = new Scene();
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, toneMapped: false, fragmentShader,
    uniforms: { sunDir: { value: SUN_DIR }, haze: { value: HAZE } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  });
  const dome = new Mesh(new SphereGeometry(10, 48, 24), material);
  paint.add(dome);
  new CubeCamera(0.1, 100, target).update(renderer, paint);
  const pmrem = new PMREMGenerator(renderer);
  scene.background = target.texture;
  scene.environment = pmrem.fromCubemap(target.texture).texture;
  pmrem.dispose();
  dome.geometry.dispose();
  material.dispose();
}
