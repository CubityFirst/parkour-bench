/** A little movement: slow flocks of birds and steam drifting off rooftop plant. */
import * as THREE from 'three';
import { mulberry32 } from '../../core/math.ts';
import type { CityLayout } from './layout.ts';

const fogUniforms = (): Record<string, THREE.IUniform> => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

const BIRD_VERTEX = /* glsl */ `
attribute vec4 aOrbit;  // centre xyz, radius
attribute vec3 aMotion; // angular speed, phase, height offset
uniform float uTime;
#include <fog_pars_vertex>
void main() {
  float angle = aMotion.y * 6.2831 + uTime * aMotion.x;
  vec3 centre = aOrbit.xyz + vec3(cos(angle) * aOrbit.w, aMotion.z + sin(angle * 2.0 + aMotion.y * 9.0) * 1.6, sin(angle) * aOrbit.w);
  // Forward is the tangent of the circle.
  float turn = sign(aMotion.x);
  vec3 forward = vec3(-sin(angle), 0.0, cos(angle)) * turn;
  vec3 right = vec3(-forward.z, 0.0, forward.x);
  float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.7 + aMotion.y * 30.0));
  float flap = sin(uTime * 7.0 + aMotion.y * 40.0) * 0.55 * glide + 0.12;
  vec3 local = position;
  local.y += abs(local.x) * flap;
  vec3 world = centre + right * local.x + vec3(0.0, local.y, 0.0) + forward * local.z;
  vec4 mvPosition = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const BIRD_FRAGMENT = /* glsl */ `
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(0.09, 0.12, 0.2, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

const STEAM_VERTEX = /* glsl */ `
attribute vec4 aSource; // position xyz, size
attribute vec2 aPuff;   // phase, sway seed
uniform float uTime;
varying vec2 vCorner;
varying float vAge;
varying float vSeed;
#include <fog_pars_vertex>
void main() {
  float age = fract(uTime * 0.16 + aPuff.x);
  vec3 centre = aSource.xyz;
  centre.y += 0.3 + age * 6.5 * aSource.w;
  centre.x += age * age * 4.5 * aSource.w + sin(age * 7.0 + aPuff.y * 20.0) * 0.35 * age;
  centre.z += age * age * 1.5 * aSource.w;
  float size = mix(0.7, 3.6, sqrt(age)) * aSource.w;
  vec4 mvPosition = viewMatrix * vec4(centre, 1.0);
  mvPosition.xy += position.xy * size;
  gl_Position = projectionMatrix * mvPosition;
  vCorner = position.xy * 2.0;
  vAge = age;
  vSeed = aPuff.y;
  #include <fog_vertex>
}
`;

const STEAM_FRAGMENT = /* glsl */ `
varying vec2 vCorner;
varying float vAge;
varying float vSeed;
#include <fog_pars_fragment>
void main() {
  float wobble = sin(vCorner.x * 5.0 + vSeed * 30.0) * sin(vCorner.y * 4.0 + vSeed * 11.0) * 0.16;
  float falloff = 1.0 - smoothstep(0.35, 1.0, length(vCorner) + wobble);
  float alpha = falloff * smoothstep(0.0, 0.14, vAge) * (1.0 - vAge) * 0.5;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.72, 0.79, 0.92), vec3(0.95, 0.97, 1.0), 0.5 + vCorner.y * 0.5), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

function createBirds(layout: CityLayout, time: THREE.IUniform, seed: number): THREE.Mesh | null {
  const total = layout.flocks.reduce((sum, f) => sum + f.count, 0);
  if (total === 0) return null;
  const random = mulberry32(seed + 101);
  const geometry = new THREE.InstancedBufferGeometry();
  // Two swept wings and a slim body, about 1.6 m across.
  const vertices = [
    0, 0, 0.35, -0.8, 0, -0.1, 0, 0, -0.12,
    0, 0, 0.35, 0, 0, -0.12, 0.8, 0, -0.1,
    -0.07, 0, -0.1, 0.07, 0, -0.1, 0, 0, -0.45,
  ];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const orbit = new Float32Array(total * 4);
  const motion = new Float32Array(total * 3);
  let n = 0;
  for (const flock of layout.flocks) {
    const direction = random() < 0.5 ? -1 : 1;
    const head = random();
    for (let i = 0; i < flock.count; i++) {
      orbit.set([flock.x + (random() - 0.5) * 9, flock.y, flock.z + (random() - 0.5) * 9, flock.radius + (random() - 0.5) * 8], n * 4);
      motion.set([direction * (6.5 / flock.radius) * (0.94 + random() * 0.12), head + (random() - 0.5) * 0.09, (random() - 0.5) * 6], n * 3);
      n++;
    }
  }
  geometry.setAttribute('aOrbit', new THREE.InstancedBufferAttribute(orbit, 4));
  geometry.setAttribute('aMotion', new THREE.InstancedBufferAttribute(motion, 3));
  geometry.instanceCount = total;
  const material = new THREE.ShaderMaterial({
    name: 'CityBirds',
    vertexShader: BIRD_VERTEX,
    fragmentShader: BIRD_FRAGMENT,
    uniforms: { ...fogUniforms(), uTime: time },
    fog: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

function createSteam(layout: CityLayout, time: THREE.IUniform, seed: number): THREE.Mesh | null {
  const sources = layout.steam.slice(0, 14);
  if (sources.length === 0) return null;
  const perSource = 12;
  const random = mulberry32(seed + 202);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const source = new Float32Array(sources.length * perSource * 4);
  const puff = new Float32Array(sources.length * perSource * 2);
  let n = 0;
  for (const s of sources) {
    const offset = random();
    for (let i = 0; i < perSource; i++) {
      source.set([s.x, s.y, s.z, s.scale], n * 4);
      puff.set([offset + i / perSource, random()], n * 2);
      n++;
    }
  }
  geometry.setAttribute('aSource', new THREE.InstancedBufferAttribute(source, 4));
  geometry.setAttribute('aPuff', new THREE.InstancedBufferAttribute(puff, 2));
  geometry.instanceCount = n;
  const material = new THREE.ShaderMaterial({
    name: 'CitySteam',
    vertexShader: STEAM_VERTEX,
    fragmentShader: STEAM_FRAGMENT,
    uniforms: { ...fogUniforms(), uTime: time },
    fog: true,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export function createLife(layout: CityLayout, seed: number): { meshes: THREE.Mesh[]; time: THREE.IUniform<number> } {
  const time = { value: 0 };
  const meshes = [createBirds(layout, time, seed), createSteam(layout, time, seed)].filter((m): m is THREE.Mesh => m !== null);
  return { meshes, time };
}
