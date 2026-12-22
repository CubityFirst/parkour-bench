/**
 * One material for every building. It is three's standard lit material (so sun, shadows, sky reflections
 * and fog all apply) with the surface painted procedurally: window grids come from world position, so a
 * stretched box never stretches its windows. The pattern is box filtered over each pixel's footprint,
 * so distant facades settle into their average tone instead of shimmering.
 */
import * as THREE from 'three';

const VERTEX_PARS = /* glsl */ `
attribute vec4 aFacade;
attribute vec3 aTint;
varying vec3 vFacadeWorld;
varying vec3 vFacadeNormal;
varying vec3 vFacadeTint;
varying vec4 vFacade;
varying vec4 vRoof;
varying float vAboveBase;
`;

const VERTEX = /* glsl */ `
{
  mat4 cityMatrix = modelMatrix * instanceMatrix;
  vec3 boxSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vFacadeWorld = (cityMatrix * vec4(transformed, 1.0)).xyz;
  vFacadeNormal = normalize(mat3(cityMatrix) * objectNormal);
  vFacade = vec4(aFacade.xy, boxSize.y, 0.0);
  vFacadeTint = aTint;
  vRoof = vec4(position.x * boxSize.x, position.z * boxSize.z, 0.5 * boxSize.x, 0.5 * boxSize.z);
  vAboveBase = (position.y + 0.5) * boxSize.y;
}
`;

const FRAGMENT_PARS = /* glsl */ `
uniform float uStreetY;
uniform vec3 uDepthHaze;
varying vec3 vFacadeWorld;
varying vec3 vFacadeNormal;
varying vec3 vFacadeTint;
varying vec4 vFacade;
varying vec4 vRoof;
varying float vAboveBase;

float cityHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float cityNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cityHash(i), cityHash(i + vec2(1.0, 0.0)), f.x),
             mix(cityHash(i + vec2(0.0, 1.0)), cityHash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** Integral of a periodic pulse that is 1 on [lo, hi] of every period. */
float pulseSum(float x, float period, float lo, float hi) {
  float n = floor(x / period);
  return n * (hi - lo) + clamp(x - n * period - lo, 0.0, hi - lo);
}

/** Fraction of a filter of width w centred on x that the pulse covers: antialiasing without mipmaps. */
float pulse(float x, float w, float period, float lo, float hi) {
  return (pulseSum(x + 0.5 * w, period, lo, hi) - pulseSum(x - 0.5 * w, period, lo, hi)) / w;
}
`;

const FRAGMENT = /* glsl */ `
float facadeGlass = 0.0;
float facadeHaze = 0.0;
{
  vec3 n = normalize(vFacadeNormal);
  float style = floor(vFacade.x + 0.5);
  bool cylinder = style >= 10.0;
  if (cylinder) style -= 10.0;
  float seed = vFacade.y;
  float height = vFacade.z;
  float above = vFacadeWorld.y - uStreetY;

  // Position along the wall (metres) and its pixel footprint, computed for every face so the
  // derivatives stay well defined.
  float u = cylinder ? atan(n.z, n.x) * vRoof.z : dot(vFacadeWorld.xz, vec2(-n.z, n.x));
  u += seed * 5.3;
  float v = above;
  float fu = clamp(fwidth(u), 1e-4, 40.0);
  float fv = clamp(fwidth(v), 1e-4, 40.0);
  vec2 roofPos = vRoof.xy;
  vec2 roofWidth = max(fwidth(vRoof.xy), vec2(1e-3));

  vec3 base = vec3(0.8, 0.82, 0.86);
  float rough = 0.85;
  float metal = 0.0;

  if (n.y > 0.5) {
    // Rooftop: pale membrane with panel seams, tar patches, a raised rim and a gutter.
    float mottling = cityNoise(vFacadeWorld.xz * 0.21 + seed) * 0.65 + cityNoise(vFacadeWorld.xz * 1.3) * 0.35;
    base = mix(vec3(0.57, 0.61, 0.68), vec3(0.74, 0.76, 0.8), mottling);
    float seam = max(pulse(vFacadeWorld.x, roofWidth.x, 3.4, 0.0, 0.07), pulse(vFacadeWorld.z, roofWidth.y, 3.4, 0.0, 0.07));
    base *= 1.0 - seam * 0.22;
    vec2 patchCell = floor((vFacadeWorld.xz + seed) / 4.6);
    float patchHash = cityHash(patchCell);
    base = mix(base, vec3(0.3, 0.34, 0.42), step(0.9, patchHash) * 0.55);
    float edge = cylinder ? vRoof.z - length(vRoof.xy) : min(vRoof.z - abs(roofPos.x), vRoof.w - abs(roofPos.y));
    float soften = max(roofWidth.x, roofWidth.y);
    float rim = 1.0 - smoothstep(0.5 - soften, 0.5 + soften, edge);
    float gutter = smoothstep(0.5 - soften, 0.5 + soften, edge) * (1.0 - smoothstep(1.0 - soften, 1.0 + soften, edge));
    base = mix(base, base * 0.7, gutter);
    base = mix(base, vec3(0.86, 0.88, 0.92), rim);
    if (style > 4.5) base = vec3(0.84, 0.86, 0.9);
    rough = 0.9;
  } else if (n.y < -0.5) {
    base = vec3(0.2, 0.23, 0.3);
  } else {
    vec3 wall = vec3(0.8, 0.82, 0.855);
    vec3 glass = vec3(0.04, 0.085, 0.17);
    float glassMetal = 0.55;
    float glassRough = 0.12;
    float cover = 0.0;
    vec2 module = vec2(1.6, 3.7);
    float shade = 0.0;

    if (style < 0.5) {
      // Ribbon windows: long dark bands between white spandrels, split by thin mullions.
      module = vec2(1.55, 3.7);
      cover = pulse(v, fv, module.y, 1.05, 2.9) * (1.0 - pulse(u, fu, module.x, 0.0, 0.09));
      shade = pulse(v, fv, module.y, 0.82, 1.05) + pulse(v, fv, module.y, 2.9, 3.0);
    } else if (style < 1.5) {
      // Curtain wall: blue glass from edge to edge, pale transoms and a few white ribs.
      module = vec2(1.85, 3.5);
      float frame = max(pulse(v, fv, module.y, 0.0, 0.22), pulse(u, fu, module.x, 0.0, 0.09));
      float rib = pulse(u, fu, module.x * 4.0, 0.0, 0.4);
      cover = (1.0 - frame) * (1.0 - rib);
      wall = vec3(0.52, 0.62, 0.76);
      wall = mix(wall, vec3(0.86, 0.89, 0.93), rib);
      glass = vec3(0.055, 0.155, 0.33);
      glassMetal = 0.86;
      glassRough = 0.07;
    } else if (style < 2.5) {
      // Punched windows: a white frame grid with deep square openings.
      module = vec2(2.3, 3.5);
      float acrossU = pulse(u, fu, module.x, 0.45, 1.9);
      cover = acrossU * pulse(v, fv, module.y, 0.95, 2.75);
      shade = acrossU * pulse(v, fv, module.y, 2.75, 2.98) * 1.4;
      wall = vec3(0.82, 0.83, 0.85);
    } else if (style < 3.5) {
      // Smoked glass crossed by white floor slabs and fins.
      module = vec2(1.4, 3.6);
      float slab = pulse(v, fv, module.y, 0.0, 0.34);
      float fin = pulse(u, fu, 5.6, 0.0, 0.34);
      cover = (1.0 - slab) * (1.0 - fin) * (1.0 - pulse(u, fu, module.x, 0.0, 0.05));
      glass = vec3(0.018, 0.04, 0.085);
      glassMetal = 0.72;
      glassRough = 0.09;
      wall = vec3(0.83, 0.85, 0.89);
    } else if (style < 4.5) {
      // Banded: ribbon windows with an orange floor every so often.
      module = vec2(2.4, 3.7);
      cover = pulse(v, fv, module.y, 1.05, 2.8) * (1.0 - pulse(u, fu, module.x, 0.0, 0.16));
      float band = pulse(v + seed * 3.7, fv, module.y * 4.0, 0.0, 1.05);
      wall = mix(wall, vec3(0.92, 0.28, 0.015), band);
      cover *= 1.0 - band;
    } else {
      // Plain panels (machine rooms, collars).
      cover = 0.0;
      wall *= 1.0 - 0.1 * max(pulse(u, fu, 2.4, 0.0, 0.05), pulse(v, fv, 1.8, 0.0, 0.05));
    }

    // Some windows are brighter (blinds, reflections of neighbours) where they are big enough to see.
    float detail = 1.0 - smoothstep(0.1, 0.45, max(fu / module.x, fv / module.y));
    if (detail > 0.0 && style < 4.5) {
      vec2 cell = vec2(floor(u / module.x), floor(v / module.y));
      float h = cityHash(cell + seed * 1.7);
      glass = mix(glass, glass * 1.7 + vec3(0.1, 0.14, 0.19), step(0.86, h) * 0.6 * detail);
      glass *= 1.0 + (cityHash(cell.yx + 9.1) - 0.5) * 0.3 * detail;
    }
    wall *= 1.0 - clamp(shade, 0.0, 1.0) * 0.34;
    // A little weathering so big white walls are not flat.
    wall *= 0.95 + 0.09 * cityNoise(vec2(u * 0.09, v * 0.05) + seed);

    // White cornice under the roof line.
    float cornice = clamp((vAboveBase - (height - 0.75)) / fv + 0.5, 0.0, 1.0);
    cover *= 1.0 - cornice;
    wall = mix(wall, vec3(0.88, 0.9, 0.93), cornice);

    // Street level: taller, darker shopfronts between columns.
    float lobby = 1.0 - smoothstep(4.6, 5.0, above);
    wall = mix(wall, wall * 0.62, lobby);
    cover = mix(cover, 1.0 - pulse(u, fu, 4.4, 0.0, 0.9), lobby);

    base = mix(wall * vFacadeTint, glass * vFacadeTint, cover);
    rough = mix(0.82, glassRough, cover);
    metal = mix(0.0, glassMetal, cover);
    facadeGlass = cover;
  }

  // Depth cue: the canyons between buildings sink into a cool shade.
  float light = smoothstep(-4.0, 36.0, above);
  base *= mix(vec3(0.46, 0.56, 0.78), vec3(1.0), light);
  facadeHaze = (1.0 - light) * 0.3;

  diffuseColor.rgb = base;
  roughnessFactor = rough;
  metalnessFactor = metal;
}
`;

export function createFacadeMaterial(streetY: number): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uStreetY = { value: streetY };
    shader.uniforms.uDepthHaze = { value: new THREE.Color(0x8fb4e0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAGMENT}`)
      // Glass takes a stronger sky reflection than the rest of the scene.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= 1.0 + facadeGlass * 0.85;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDepthHaze, facadeHaze);');
  };
  material.customProgramCacheKey = () => 'vermilion-facade';
  return material;
}
