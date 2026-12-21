import * as THREE from 'three';
import { HAZE_GLSL, SUN_DIRECTION } from './Atmosphere.ts';

/**
 * Extends the standard material for the city:
 *
 * - Sun shade map. The sun never moves, so for every point of the map the
 *   height below which it lies in a building's shadow is baked into a texture
 *   (see city/SunShade.ts). One lookup gives the whole city correct sun
 *   shadows and dark street canyons, far beyond the reach of the shadow map.
 * - Layered haze. Nearer haze is a deeper blue than the horizon.
 */

function createEmptyShadeMap(): THREE.DataTexture {
  const farBelow = THREE.DataUtils.toHalfFloat(-10000);
  const map = new THREE.DataTexture(new Uint16Array([farBelow, farBelow]), 1, 1, THREE.RGFormat, THREE.HalfFloatType);
  map.needsUpdate = true;
  return map;
}

const emptyShadeMap = createEmptyShadeMap();

const shadeUniforms = {
  cityShadeMap: { value: emptyShadeMap as THREE.Texture },
  /** xy: world position of the map corner, zw: 1 / size in metres. */
  cityShadeArea: { value: new THREE.Vector4(0, 0, 1, 1) },
  citySunDirection: { value: SUN_DIRECTION },
};

export function setShadeMap(map: THREE.Texture, area: THREE.Vector4): void {
  shadeUniforms.cityShadeMap.value = map;
  shadeUniforms.cityShadeArea.value.copy(area);
}

/** Stops using `map`, unless another city has replaced it already. */
export function clearShadeMap(map: THREE.Texture): void {
  if (shadeUniforms.cityShadeMap.value === map) shadeUniforms.cityShadeMap.value = emptyShadeMap;
}

const VERTEX_HEAD = /* glsl */ `
  varying vec3 vCityPosition;
`;

const VERTEX_BODY = /* glsl */ `
  vec4 cityPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cityPosition = instanceMatrix * cityPosition;
  #endif
  vCityPosition = (modelMatrix * cityPosition).xyz;
`;

const FRAGMENT_HEAD = /* glsl */ `
  varying vec3 vCityPosition;
  uniform sampler2D cityShadeMap;
  uniform vec4 cityShadeArea;
  uniform vec3 citySunDirection;
  ${HAZE_GLSL}

  // Compares with the four nearest texels and blends the results, so the edge of a
  // shadow is a soft line instead of a staircase.
  float citySunlight(vec2 shadeUv, float height) {
    vec2 size = vec2(textureSize(cityShadeMap, 0));
    vec2 texel = shadeUv * size - 0.5;
    ivec2 corner = ivec2(floor(texel));
    ivec2 last = ivec2(size) - 1;
    vec4 shadow = vec4(
      texelFetch(cityShadeMap, clamp(corner, ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(1, 0), ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(0, 1), ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(1, 1), ivec2(0), last), 0).r);
    vec2 blend = fract(texel);
    float highest = max(max(shadow.x, shadow.y), max(shadow.z, shadow.w));
    float lowest = min(min(shadow.x, shadow.y), min(shadow.z, shadow.w));
    if (highest - lowest < 3.0) {
      // One continuous shadow plane: interpolate its height.
      shadow = vec4(mix(mix(shadow.x, shadow.y, blend.x), mix(shadow.z, shadow.w, blend.x), blend.y));
    }
    vec4 lit = smoothstep(-0.8, -0.2, height - shadow);
    float light = mix(mix(lit.x, lit.y, blend.x), mix(lit.z, lit.w, blend.x), blend.y);
    return smoothstep(0.15, 0.85, light);
  }
`;

const FRAGMENT_SHADE = /* glsl */ `
  {
    vec3 outward = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
    // Step off the wall so it samples the street in front, not its own roof.
    vec2 shadeUv = (vCityPosition.xz + outward.xz * 0.75 - cityShadeArea.xy) * cityShadeArea.zw;
    float sunlit = citySunlight(shadeUv, vCityPosition.y);
    float skyOpen = exp(-max(texture2D(cityShadeMap, shadeUv).g - vCityPosition.y, 0.0) * 0.042);
    reflectedLight.directDiffuse *= sunlit;
    reflectedLight.directSpecular *= sunlit;
    // Clear blue skylight: shade is cooler and deeper than a neutral ambient.
    // Strong paint colours keep their hue instead of turning brown.
    float brightest = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
    float dullest = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
    float paint = smoothstep(0.55, 0.9, (brightest - dullest) / max(brightest, 0.001)) * smoothstep(0.2, 0.5, brightest);
    vec3 skylight = mix(vec3(0.48, 0.66, 0.90), vec3(1.9, 1.8, 1.0), paint);
    reflectedLight.indirectDiffuse *= mix(vec3(0.07, 0.17, 0.36), skylight, skyOpen);
    reflectedLight.indirectSpecular *= mix(0.3, 1.0, skyOpen) * CITY_REFLECTION;
  }
`;

const FRAGMENT_FOG = /* glsl */ `
  #ifdef USE_FOG
    vec3 fromCamera = vCityPosition - cameraPosition;
    float hazeDepth = length(fromCamera) * fogDensity;
    float haze = 1.0 - exp(-hazeDepth * hazeDepth);
    vec3 farHaze = hazeTowards(fogColor, fromCamera, citySunDirection);
    vec3 nearHaze = farHaze * vec3(0.4, 0.66, 0.9);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(nearHaze, farHaze, haze), haze);
  #endif
`;

/** Large, faint brightness drift that hides the repeat of a tiled texture. */
const FRAGMENT_MACRO = /* glsl */ `
  #ifdef USE_MAP
    float macro = texture2D(map, vMapUv * 0.137 + 0.31).g;
    diffuseColor.rgb *= 0.86 + 0.15 * smoothstep(0.72, 0.98, macro);
  #endif
`;

export function applyCityShading(
  material: THREE.MeshStandardMaterial,
  options: { macroVariation?: boolean; reflection?: number } = {},
): THREE.MeshStandardMaterial {
  const macro = options.macroVariation ?? false;
  const reflection = (options.reflection ?? 1).toFixed(2);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shadeUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n#define CITY_REFLECTION ${reflection}\n${FRAGMENT_HEAD}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${macro ? FRAGMENT_MACRO : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${FRAGMENT_SHADE}`)
      .replace('#include <fog_fragment>', FRAGMENT_FOG);
  };
  material.customProgramCacheKey = () => `city:${macro}:${reflection}`;
  return material;
}
