/**
 * The procedural sky: a deep-to-pale blue gradient, plump cumulus banks with flat bases lit from above,
 * faint high cirrus and the sun. It is only drawn once, into cube maps (see bakeSky.ts).
 */
import * as THREE from 'three';
import { BANK_COUNT, createCloudField, LOBES_PER_BANK } from './clouds.ts';
import { PALETTE } from './palette.ts';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSunDirection;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunColor;
uniform vec3 uCloudLight;
uniform vec3 uCloudShade;
uniform float uSunDisk;
uniform float uSkyline;
uniform vec4 uBanks[BANK_COUNT];
uniform vec4 uLobes[BANK_COUNT * LOBES_PER_BANK];
varying vec3 vDirection;

const float PI_ = 3.14159265;

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i + vec3(0, 0, 0)), hash13(i + vec3(1, 0, 0)), f.x),
        mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
        mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float amplitude = 0.5;
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    total += amplitude * valueNoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    amplitude *= 0.5;
  }
  return total;
}

struct Cloud {
  float thickness; // > 0 inside the cloud
  vec3 normal;     // x right, y up, z toward the viewer
  float rise;      // 0 at the base, 1 at the top of the bank
};

/** Merge the lobes of every bank near direction (azimuth, elevation) with a soft maximum. */
Cloud cumulus(float azimuth, float elevation, float ragged) {
  Cloud cloud = Cloud(-1.0, vec3(0.0, 0.0, 1.0), 0.0);
  float weightSum = 0.0;
  vec3 normalSum = vec3(0.0);
  float best = -1.0;
  for (int b = 0; b < BANK_COUNT; b++) {
    vec4 bank = uBanks[b];
    float dx = mod(azimuth - bank.x + PI_, 2.0 * PI_) - PI_;
    float squash = cos(elevation);
    if (abs(dx) * squash > bank.z * 1.4 || elevation < bank.y - 0.02 || elevation > bank.y + bank.w * 1.6) continue;
    // Each bank is shaped on its own, so one bank's flat base cannot slice a slot through another.
    float bankBest = -1.0;
    float bankRise = 0.0;
    float bankWeight = 0.0;
    vec3 bankNormal = vec3(0.0);
    for (int i = 0; i < LOBES_PER_BANK; i++) {
      vec4 lobe = uLobes[b * LOBES_PER_BANK + i];
      vec2 offset = vec2((dx - lobe.x) * squash, elevation - lobe.y) / lobe.z;
      float d = length(offset) + ragged;
      float inside = (1.0 - d) * lobe.z;
      if (inside <= -0.02) continue;
      float dome = sqrt(max(0.0, 1.0 - min(d * d, 1.0)));
      float w = exp(min(inside + dome * lobe.z * 0.6, 0.4) * 110.0);
      bankWeight += w;
      bankNormal += w * vec3(offset, dome + 0.15);
      if (inside > bankBest) {
        bankBest = inside;
        bankRise = clamp((elevation - bank.y) / bank.w, 0.0, 1.0);
      }
    }
    // Flat bottom.
    float clipped = min(bankBest, (elevation - bank.y) * 0.9 + 0.004);
    if (clipped > best) {
      best = clipped;
      cloud.rise = bankRise;
    }
    if (clipped > -0.02) {
      weightSum += bankWeight;
      normalSum += bankNormal;
    }
  }
  cloud.thickness = best;
  if (weightSum > 0.0) cloud.normal = normalize(normalSum / weightSum);
  return cloud;
}

void main() {
  vec3 d = normalize(vDirection);
  float h = clamp(d.y, 0.0, 1.0);

  vec3 color = mix(uHorizon, uMid, smoothstep(0.0, 0.3, h));
  color = mix(color, uZenith, smoothstep(0.18, 0.85, h));

  float towardSun = max(dot(d, uSunDirection), 0.0);
  // A wide, soft glow washes the sky paler around the sun.
  color = mix(color, vec3(0.74, 0.86, 1.0), pow(towardSun, 6.0) * 0.55);
  color += uSunColor * pow(towardSun, 48.0) * 0.3;

  // Thin, stretched cirrus high up.
  if (d.y > 0.1) {
    vec3 q = vec3(d.x * 2.1 + d.z * 0.9, d.y * 6.0, d.z * 1.1 - d.x * 0.6) * 1.9;
    float wisps = smoothstep(0.52, 0.82, fbm(q + valueNoise(q * 0.8) * 1.4));
    color = mix(color, uCloudLight, wisps * 0.18 * smoothstep(0.1, 0.4, d.y));
  }

  // Cumulus banks.
  if (d.y > -0.005 && d.y < 0.75) {
    float azimuth = atan(d.x, -d.z);
    float elevation = asin(clamp(d.y, -1.0, 1.0));
    // Cauliflower edges: rounded noise at two sizes pushes each lobe's outline in and out.
    float ragged = (valueNoise(d * 30.0) - 0.5) * 0.55 + (valueNoise(d * 78.0) - 0.5) * 0.22;
    Cloud cloud = cumulus(azimuth, elevation, ragged);
    float density = smoothstep(-0.003, 0.012, cloud.thickness);
    if (density > 0.001) {
      // The sun is high, so light each lobe mostly from above, leaning toward the sun's side.
      float sunSide = sin(atan(uSunDirection.x, -uSunDirection.z) - azimuth);
      vec3 light = normalize(vec3(sunSide * 0.45, 0.85, 0.4));
      float diffuse = dot(cloud.normal, light) * 0.5 + 0.5;
      float grain = valueNoise(d * 55.0) - 0.5;
      float lit = clamp(diffuse * 0.82 + cloud.rise * 0.55 - 0.2 + grain * 0.14, 0.0, 1.0);
      vec3 shaded = mix(uCloudShade, uCloudLight * 1.06, smoothstep(0.2, 0.95, lit));
      // Bright fringes on thin edges, warmer toward the sun.
      shaded += uSunColor * (0.04 + pow(towardSun, 8.0) * 0.4) * (1.0 - smoothstep(0.0, 0.03, cloud.thickness));
      color = mix(color, shaded, density * smoothstep(0.0, 0.05, d.y) * 0.97);
    }
  }

  // Haze thickens toward the horizon.
  color = mix(color, uHorizon, (1.0 - smoothstep(0.0, 0.09, d.y)) * 0.8);

  float disk = smoothstep(0.99962, 0.9998, dot(d, uSunDirection));
  color += uSunColor * uSunDisk * (disk * 18.0 + pow(towardSun, 900.0) * 2.2);

  if (d.y < 0.0) {
    color = mix(uHorizon, uGround, smoothstep(0.0, 0.22, -d.y));
  }

  // A faint city silhouette so glass has something to reflect besides sky.
  if (uSkyline > 0.5 && d.y < 0.16 && d.y > -0.12) {
    float around = atan(d.z, d.x) * 34.0;
    float cell = floor(around);
    float top = 0.012 + pow(hash13(vec3(cell, 4.0, 1.0)), 2.5) * 0.14;
    float gap = step(0.08, fract(around));
    if (d.y < top && gap > 0.5) {
      vec3 silhouette = mix(uGround * 0.78, uHorizon, hash13(vec3(cell, 9.0, 2.0)) * 0.5);
      color = mix(color, silhouette, 0.62);
    }
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export interface SkyOptions {
  sunDirection: THREE.Vector3;
  /** The bright sun disk. Left out of the environment map so the sun light is not counted twice. */
  sunDisk: boolean;
  /** Paint a distant skyline, for reflections only (the real city covers the horizon on screen). */
  skyline: boolean;
}

export function createSkyMaterial(options: SkyOptions): THREE.ShaderMaterial {
  const field = createCloudField();
  return new THREE.ShaderMaterial({
    name: 'VermilionSky',
    defines: { BANK_COUNT, LOBES_PER_BANK },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uSunDirection: { value: options.sunDirection.clone() },
      uZenith: { value: PALETTE.skyZenith.clone() },
      uMid: { value: PALETTE.skyMid.clone() },
      uHorizon: { value: PALETTE.skyHorizon.clone() },
      uGround: { value: PALETTE.skyGround.clone() },
      uSunColor: { value: PALETTE.sun.clone() },
      uCloudLight: { value: PALETTE.cloudLight.clone() },
      uCloudShade: { value: PALETTE.cloudShade.clone() },
      uSunDisk: { value: options.sunDisk ? 1 : 0 },
      uSkyline: { value: options.skyline ? 1 : 0 },
      uBanks: { value: field.banks },
      uLobes: { value: field.lobes },
    },
  });
}
