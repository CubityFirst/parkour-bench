/**
 * The city floor far below: street grid, pavements, lane paint, crossings and traffic, all drawn in the
 * shader of a single plane so the drops read as very high without any extra geometry.
 */
import * as THREE from 'three';
import { GRID } from './layout.ts';

const FRAGMENT_PARS = /* glsl */ `
uniform float uTime;
uniform vec4 uGrid; // cell, street width, origin x, origin z
uniform vec3 uDepthHaze;
varying vec3 vStreetWorld;

float streetHash(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

/** Antialiased "inside the interval" test. */
float inside(float x, float lo, float hi, float w) {
  return clamp((x - lo) / w + 0.5, 0.0, 1.0) * clamp((hi - x) / w + 0.5, 0.0, 1.0);
}

/**
 * Cars on one road. p.x is across the road (from its centre line), p.y along it.
 * Returns colour in rgb and coverage in a.
 */
vec4 traffic(vec2 p, float road, float w) {
  float side = p.x < 0.0 ? -1.0 : 1.0;
  float speed = 7.0 + streetHash(vec3(road, side, 3.0)) * 5.0;
  float spacing = 17.0;
  float s = (p.y * side - uTime * speed) / spacing;
  float id = floor(s);
  float seed = streetHash(vec3(id, road, side));
  if (seed < 0.42) return vec4(0.0);
  float along = (fract(s) - 0.5) * spacing + (seed - 0.7) * 7.0;
  float across = abs(p.x) - 1.75;
  float body = inside(along, -2.2, 2.2, w) * inside(across, -0.95, 0.95, w);
  if (body <= 0.0) {
    // Soft shadow beside the car.
    float shade = inside(along, -2.2, 2.6, w * 2.0) * inside(across, -0.6, 1.4, w * 2.0);
    return vec4(0.02, 0.03, 0.06, shade * 0.45);
  }
  float pick = streetHash(vec3(id, road, side + 7.0));
  vec3 paint = pick < 0.46 ? vec3(0.82, 0.84, 0.88)
    : pick < 0.66 ? vec3(0.07, 0.09, 0.14)
    : pick < 0.78 ? vec3(0.16, 0.34, 0.68)
    : pick < 0.89 ? vec3(0.95, 0.55, 0.03)
    : vec3(0.62, 0.05, 0.02);
  float glass = inside(along, -0.9, 1.1, w) * inside(across, -0.78, 0.78, w);
  paint = mix(paint, vec3(0.05, 0.09, 0.16), glass * 0.8);
  return vec4(paint, body);
}
`;

const FRAGMENT = /* glsl */ `
{
  float cell = uGrid.x;
  float half_ = uGrid.y * 0.5;
  vec2 world = vStreetWorld.xz;
  float w = max(max(fwidth(world.x), fwidth(world.y)), 0.02);
  float detail = 1.0 - smoothstep(0.9, 3.0, w);

  // Offsets from the nearest road centre line in each direction.
  vec2 local = world - uGrid.zw;
  vec2 line = floor(local / cell + 0.5);
  vec2 off = local - line * cell;
  vec2 dist = abs(off);

  vec3 plaza = vec3(0.52, 0.56, 0.63);
  float slab = step(0.5, streetHash(vec3(floor(world / 3.0), 1.0)));
  plaza *= 0.95 + 0.08 * slab * detail;
  vec3 color = plaza;

  // Pavement then asphalt, for the road running along z (distance in x) and along x (distance in z).
  float pavement = max(1.0 - clamp((dist.x - half_) / w + 0.5, 0.0, 1.0), 1.0 - clamp((dist.y - half_) / w + 0.5, 0.0, 1.0));
  color = mix(color, vec3(0.44, 0.47, 0.54), pavement);
  float roadX = 1.0 - clamp((dist.x - 3.7) / w + 0.5, 0.0, 1.0);
  float roadZ = 1.0 - clamp((dist.y - 3.7) / w + 0.5, 0.0, 1.0);
  float road = max(roadX, roadZ);
  color = mix(color, vec3(0.085, 0.105, 0.16), road);

  float crossing = 0.0;
  float junction = roadX * roadZ;
  if (detail > 0.0) {
    // Dashed centre lines and crossings ahead of each junction.
    float dashX = inside(dist.x, -0.14, 0.14, w) * step(fract(world.y / 6.0), 0.55);
    float dashZ = inside(dist.y, -0.14, 0.14, w) * step(fract(world.x / 6.0), 0.55);
    float paint = max(dashX * roadX * step(half_ + 4.0, dist.y), dashZ * roadZ * step(half_ + 4.0, dist.x));
    float zebraX = inside(dist.y, half_ + 0.5, half_ + 3.4, w) * roadX * step(fract(off.x / 1.1), 0.55);
    float zebraZ = inside(dist.x, half_ + 0.5, half_ + 3.4, w) * roadZ * step(fract(off.y / 1.1), 0.55);
    crossing = max(zebraX, zebraZ);
    color = mix(color, vec3(0.78, 0.8, 0.85), max(paint, crossing) * detail);

    if (roadX > 0.0 && junction < 0.5) {
      vec4 car = traffic(vec2(off.x, world.y), line.x * 2.0, w);
      color = mix(color, car.rgb, car.a * detail);
    }
    if (roadZ > 0.0 && junction < 0.5) {
      vec4 car = traffic(vec2(off.y, world.x), line.y * 2.0 + 1.0, w);
      color = mix(color, car.rgb, car.a * detail);
    }
  }
  diffuseColor.rgb = color * vec3(0.72, 0.8, 0.98);
}
`;

export function createStreet(streetY: number): { mesh: THREE.Mesh; time: { value: number } } {
  const time = { value: 0 };
  const geometry = new THREE.PlaneGeometry(4200, 4200, 1, 1).rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uGrid = { value: new THREE.Vector4(GRID.cell, GRID.street, GRID.originX, GRID.originZ) };
    shader.uniforms.uDepthHaze = { value: new THREE.Color(0x8fb4e0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStreetWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStreetWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDepthHaze, 0.3);');
  };
  material.customProgramCacheKey = () => 'vermilion-street';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = streetY;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return { mesh, time };
}
