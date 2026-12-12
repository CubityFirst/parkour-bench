/**
 * Sky - gradient dome with a sun glow, soft procedural clouds, and an environment map baked from the
 * same dome so glass and painted surfaces reflect the blue sky.
 */
import * as THREE from 'three';
import { mulberry32 } from './Materials';

export const SUN_DIR = new THREE.Vector3(-0.42, 0.78, -0.46).normalize();
export const HAZE_COLOR = new THREE.Color(0xc9e0f1);

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
}`;

const frag = /* glsl */ `
uniform vec3 sunDir;
uniform vec3 horizon;
uniform vec3 zenith;
uniform vec3 sunColor;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float t = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(horizon, zenith, pow(t, 0.55));
  // haze band hugging the horizon
  col = mix(col, horizon, pow(1.0 - t, 6.0) * 0.55);
  float sd = max(dot(d, normalize(sunDir)), 0.0);
  col += sunColor * (pow(sd, 48.0) * 0.35 + pow(sd, 900.0) * 3.0);
  if (d.y < 0.0) col = mix(horizon, horizon * 0.85, clamp(-d.y * 3.0, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sunDir: { value: SUN_DIR.clone() },
      horizon: { value: HAZE_COLOR.clone() },
      zenith: { value: new THREE.Color(0x2f86dd) },
      sunColor: { value: new THREE.Color(0xfff2d0) },
    },
  });
}

export function createSkyDome(radius = 1800): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), skyMaterial());
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/** Bake an environment map (for reflections / ambient) from the sky dome. */
export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene();
  s.add(createSkyDome(50));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0, 0.1, 200);
  pmrem.dispose();
  s.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
  });
  return rt.texture;
}

function cloudTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S; c.height = S / 2;
  const ctx = c.getContext('2d')!;
  const rnd = mulberry32(99);
  for (let i = 0; i < 16; i++) {
    const x = S * (0.2 + rnd() * 0.6), y = S * 0.25 + (rnd() - 0.5) * 30;
    const r = 22 + rnd() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S / 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createClouds(): THREE.Group {
  const g = new THREE.Group();
  const tex = cloudTexture();
  const rnd = mulberry32(7);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.95 });
  for (let i = 0; i < 34; i++) {
    const az = rnd() * Math.PI * 2;
    const el = 0.07 + rnd() * 0.5;
    const r = 1500;
    const s = new THREE.Sprite(mat);
    s.position.set(Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(az) * Math.cos(el) * r);
    const w = 380 + rnd() * 520;
    s.scale.set(w, w * 0.5, 1);
    s.renderOrder = -9;
    g.add(s);
  }
  return g;
}
