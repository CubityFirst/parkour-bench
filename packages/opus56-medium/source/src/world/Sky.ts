import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(0.5, 0.78, 0.46).normalize();
export const HAZE = new THREE.Color(0x9fcdec);

/**
 * Paints sky, sun glow and clouds once into a cube map. The cube is the
 * backdrop and also lights the scene, so glass reflects the real clouds.
 */
export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: SUN_DIRECTION }, haze: { value: HAZE } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 sun, haze;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
        return s;
      }
      // Cumulus bank: dense near the horizon, broken higher up.
      float cloud(vec3 d) {
        vec3 p = vec3(d.x, d.y * 2.3, d.z) * 3.1;
        float n = fbm(p + 3.0 + 0.5 * fbm(p * 1.7));
        float cover = mix(0.4, 0.68, smoothstep(0.08, 0.75, d.y));
        return smoothstep(cover, cover + 0.16, n) * smoothstep(-0.02, 0.07, d.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(vec3(0.16, 0.5, 0.92), vec3(0.03, 0.2, 0.66), smoothstep(0.1, 0.8, h));
        col = mix(haze, col, smoothstep(0.0, 0.3, h));
        float s = max(dot(d, sun), 0.0);
        float c = cloud(d);
        float lit = clamp(0.62 + (c - cloud(normalize(d + sun * 0.06))) * 0.6 + 0.35 * h, 0.0, 1.0);
        vec3 cloudCol = mix(vec3(0.55, 0.7, 0.86), vec3(1.12, 1.12, 1.1), lit);
        col = mix(col, cloudCol, c * 0.92);
        col += vec3(1.0, 0.95, 0.85) * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.5 + smoothstep(0.9992, 0.9996, s) * 8.0);
        col = mix(col, haze, 1.0 - smoothstep(-0.02, 0.05, d.y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), material);
  const stage = new THREE.Scene();
  stage.add(dome);
  const target = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, target).update(renderer, stage);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.background = target.texture;
  scene.environment = pmrem.fromCubemap(target.texture).texture;
  pmrem.dispose();
  material.dispose();
  dome.geometry.dispose();
}
