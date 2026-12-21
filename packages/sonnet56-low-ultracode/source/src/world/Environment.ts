/** Sky, sun, bounce light, haze and the reflection map built from the sky. */
import * as THREE from 'three';
import type { Vec3 } from '../core/math.ts';

// low and off to the side of both route headings, so shadows fall across the running line
const SUN_DIR = new THREE.Vector3(-0.74, 0.56, 0.37).normalize();
const HAZE = 0xc3def3;
const SHADOW_HALF = 42;
const SHADOW_MAP = 2048;

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position * 50.0 + cameraPosition, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = `
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uHaze;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.13 + 7.7; a *= 0.5; }
  return v;
}
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uHaze, vec3(0.16, 0.54, 0.85), smoothstep(0.0, 0.22, h));
  col = mix(col, vec3(0.012, 0.19, 0.66), smoothstep(0.18, 0.85, h));
  // cumulus: projected onto a high dome, denser toward the horizon
  vec2 uv = d.xz / (h + 0.16) * 1.35 + vec2(uTime * 0.004, 0.0);
  float n = fbm(uv) + 0.22 * fbm(uv * 3.1) - 0.11;
  float cover = smoothstep(0.5, 0.68, n + 0.1 * (1.0 - smoothstep(0.0, 0.35, h)));
  float shade = smoothstep(0.55, 0.85, fbm(uv + uSun.xz * 0.12) + 0.1);
  vec3 cloud = mix(vec3(1.05, 1.06, 1.08), vec3(0.55, 0.68, 0.85), shade * 0.7);
  col = mix(col, cloud, cover * smoothstep(0.015, 0.14, h));
  float s = max(dot(d, uSun), 0.0);
  col += vec3(1.0, 0.92, 0.78) * (pow(s, 1200.0) * 5.0 + pow(s, 12.0) * 0.22);
  col = mix(col, uHaze * 0.72, smoothstep(0.0, -0.35, d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class Environment {
  private readonly scene: THREE.Scene;
  private readonly sky: THREE.Mesh;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly sun = new THREE.DirectionalLight(0xfff2df, 5.5);
  private readonly hemi = new THREE.HemisphereLight(0x7db4ff, 0x6c82ab, 0.8);
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly target = new THREE.Vector3();

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.scene = scene;
    renderer.toneMappingExposure = 1.22;

    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uSun: { value: SUN_DIR.clone() },
        uHaze: { value: new THREE.Color(HAZE) },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.skyMaterial);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;

    // reflections come from the same sky so glass mirrors clouds
    const pmrem = new THREE.PMREMGenerator(renderer);
    const skyScene = new THREE.Scene();
    skyScene.add(this.sky);
    this.envTarget = pmrem.fromScene(skyScene, 0, 0.1, 100);
    pmrem.dispose();
    scene.add(this.sky);
    scene.environment = this.envTarget.texture;
    scene.environmentIntensity = 0.5;
    scene.fog = new THREE.Fog(HAZE, 55, 620);

    const s = this.sun;
    s.castShadow = true;
    s.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    const cam = s.shadow.camera;
    cam.left = cam.bottom = -SHADOW_HALF;
    cam.right = cam.top = SHADOW_HALF;
    cam.near = 1;
    cam.far = 220;
    s.shadow.bias = -0.0002;
    s.shadow.normalBias = 0.035;
    s.shadow.radius = 1.5;
    scene.add(s, s.target, this.hemi);

    this.right.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize();
    this.up.crossVectors(SUN_DIR, this.right);
    this.update({ x: 0, y: 0, z: 0 }, 0);
  }

  update(focus: Vec3, time: number): void {
    this.skyMaterial.uniforms['uTime']!.value = time;
    // move the shadow camera in whole texels so edges do not crawl
    const texel = (SHADOW_HALF * 2) / SHADOW_MAP;
    const t = this.target.set(focus.x, focus.y, focus.z);
    const a = t.dot(this.right);
    const b = t.dot(this.up);
    t.addScaledVector(this.right, Math.round(a / texel) * texel - a);
    t.addScaledVector(this.up, Math.round(b / texel) * texel - b);
    this.sun.target.position.copy(t);
    this.sun.position.copy(t).addScaledVector(SUN_DIR, 100);
  }

  dispose(): void {
    this.scene.remove(this.sky, this.sun, this.sun.target, this.hemi);
    this.scene.environment = null;
    this.scene.fog = null;
    this.sky.geometry.dispose();
    this.skyMaterial.dispose();
    this.envTarget.dispose();
    this.sun.dispose();
    this.hemi.dispose();
  }
}
