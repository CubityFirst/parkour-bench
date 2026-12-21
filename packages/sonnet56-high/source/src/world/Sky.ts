// Gradient sky with a sun and soft clouds, plus the lights that match it.

import * as THREE from 'three';

import { PALETTE } from './Materials.ts';

export const SUN_DIRECTION = new THREE.Vector3(-0.45, 0.72, 0.52).normalize();

export function createSky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSun: { value: SUN_DIRECTION },
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(0x1673d6) },
      uMid: { value: new THREE.Color(0x58acee) },
      uHorizon: { value: new THREE.Color(PALETTE.haze) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun, uZenith, uMid, uHorizon;
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uZenith, smoothstep(0.18, 0.85, h));

        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.18) * 1.5 + vec2(uTime * 0.004, 0.0);
          float c = smoothstep(0.50, 0.82, fbm(uv));
          float shade = fbm(uv + uSun.xz * 0.12);
          vec3 cloud = mix(vec3(1.02), vec3(0.72, 0.82, 0.94), smoothstep(0.45, 0.8, shade) * 0.7);
          col = mix(col, cloud, c * smoothstep(0.01, 0.16, d.y) * 0.92);
        }

        float s = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.95, 0.82) * (pow(s, 900.0) * 3.0 + pow(s, 18.0) * 0.22);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

export interface SunLight {
  light: THREE.DirectionalLight;
  /** Keep the shadow map centred on the player. */
  follow(position: THREE.Vector3): void;
}

export function createLights(scene: THREE.Scene): SunLight {
  scene.add(new THREE.HemisphereLight(0xe4f1ff, 0xa9aeb6, 1.3));

  const light = new THREE.DirectionalLight(0xfff1da, 2.35);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const half = 42;
  const cam = light.shadow.camera;
  cam.left = cam.bottom = -half;
  cam.right = cam.top = half;
  cam.near = 1;
  cam.far = 220;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.035;
  light.shadow.radius = 2.5;
  scene.add(light, light.target);

  // Snap to whole shadow texels so edges do not crawl while running.
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIRECTION).normalize();
  const up = new THREE.Vector3().crossVectors(SUN_DIRECTION, right).normalize();
  const texel = (half * 2) / 2048;
  const snapped = new THREE.Vector3();

  return {
    light,
    follow(position) {
      const a = Math.round(position.dot(right) / texel) * texel;
      const b = Math.round(position.dot(up) / texel) * texel;
      const c = position.dot(SUN_DIRECTION);
      snapped.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(SUN_DIRECTION, c);
      light.target.position.copy(snapped);
      light.position.copy(snapped).addScaledVector(SUN_DIRECTION, 100);
    },
  };
}
