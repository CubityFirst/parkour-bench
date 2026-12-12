/**
 * Procedural sky dome: vertical gradient, sun disc with glow, and a band of
 * soft clouds painted into a canvas at load time. The same dome is run through
 * PMREM once so the glass towers have something real to reflect.
 */

import * as THREE from 'three';
import { makeRng } from '../core/Util';

export const SUN_DIR = new THREE.Vector3(0.42, 0.66, 0.62).normalize();

function cloudTexture(): THREE.Texture {
  const W = 1024;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const rng = makeRng(5150);

  // Puffs are drawn wrapped in both axes so the texture tiles seamlessly —
  // it is projected as a flat cloud layer, so any seam would be obvious.
  const puff = (x: number, y: number, r: number, a: number): void => {
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = x + ox * W;
        const py = y + oy * H;
        if (px < -r || px > W + r || py < -r || py > H + r) continue;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.5, `rgba(255,255,255,${a * 0.42})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  ctx.globalCompositeOperation = 'lighter';
  for (let cluster = 0; cluster < 20; cluster++) {
    const cx = rng() * W;
    const cy = rng() * H;
    const scale = 0.55 + rng() * 1.1;
    const puffs = 8 + Math.floor(rng() * 12);
    for (let i = 0; i < puffs; i++) {
      puff(
        cx + (rng() - 0.5) * 210 * scale,
        cy + (rng() - 0.5) * 110 * scale,
        (24 + rng() * 56) * scale,
        0.14 + rng() * 0.2,
      );
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSun;
uniform vec3 uSunColor;
uniform sampler2D uClouds;
varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uTop, pow(h, 0.34));

  // below the horizon the haze just thickens
  col = mix(col, uHorizon * 0.94, smoothstep(0.0, -0.25, d.y));

  float sd = max(dot(d, uSun), 0.0);
  col += uSunColor * pow(sd, 1600.0) * 4.0;
  col += uSunColor * pow(sd, 18.0) * 0.30;
  col += uSunColor * pow(sd, 3.0) * 0.10;

  // Clouds are projected as a flat layer high overhead. A spherical (atan2)
  // mapping would put a hard seam straight down the middle of the sky.
  // (cloud altitude / tile size); the division by d.y gives the layer
  // perspective, so clouds compress realistically toward the horizon.
  vec2 cuv = d.xz / max(d.y, 0.035) * 0.40;
  float c = texture2D(uClouds, cuv).r;
  c = smoothstep(0.26, 0.74, c);
  float band = smoothstep(0.025, 0.13, d.y) * (1.0 - smoothstep(0.72, 1.05, d.y));
  c = clamp(c * band, 0.0, 1.0);
  // clouds pick up a little sun on the side facing it
  vec3 cloudCol = mix(vec3(0.97, 0.98, 1.0), uSunColor * 1.05, pow(sd, 2.0) * 0.5);
  col = mix(col, cloudCol, c * 0.92);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class Sky {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;

  constructor() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x1f6ed6) },
        uHorizon: { value: new THREE.Color(0xd4e8f7) },
        uSun: { value: SUN_DIR.clone() },
        uSunColor: { value: new THREE.Color(0xfff4e2) },
        uClouds: { value: cloudTexture() },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(2200, 48, 24), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.mesh.name = 'sky';
  }

  /** Bake an environment map from the dome for reflective materials. */
  buildEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const tmpScene = new THREE.Scene();
    const clone = new THREE.Mesh(this.mesh.geometry, this.material);
    clone.frustumCulled = false;
    tmpScene.add(clone);
    const target = pmrem.fromScene(tmpScene, 0, 1, 4000);
    pmrem.dispose();
    tmpScene.remove(clone);
    return target.texture;
  }

  /** Keep the dome centred on the player so it never clips. */
  follow(pos: THREE.Vector3): void {
    this.mesh.position.copy(pos);
  }
}
