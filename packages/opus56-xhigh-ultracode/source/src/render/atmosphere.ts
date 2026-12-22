import * as THREE from 'three';
import { PALETTE, SUN_DIRECTION } from './palette';

/** Number / colour literals for shader source, so that GLSL and TypeScript share one palette. */
export const glslFloat = (value: number): string => value.toFixed(4);

export const glslColor = (hex: number): string => {
  const c = new THREE.Color(hex);
  return `vec3( ${glslFloat(c.r)}, ${glslFloat(c.g)}, ${glslFloat(c.b)} )`;
};

/** Unit vector towards the sun. */
export const sunVector = new THREE.Vector3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z).normalize();

/**
 * Colour of the air in a viewing direction: luminous pale cyan at the horizon, deeper blue down in
 * the shaded streets, warm white glare towards the sun.
 */
export const HAZE_GLSL = /* glsl */ `
vec3 hazeColor( vec3 dir ) {
  vec3 cool = mix( ${glslColor(PALETTE.hazeDeep)}, ${glslColor(PALETTE.haze)}, smoothstep( -0.75, 0.0, dir.y ) );
  float sunSide = max( dot( dir.xz, vec2( ${glslFloat(sunVector.x)}, ${glslFloat(sunVector.z)} ) * ${glslFloat(1 / Math.hypot(sunVector.x, sunVector.z))} ), 0.0 );
  float glare = sunSide * sunSide * sunSide * smoothstep( -0.6, 0.15, dir.y );
  return mix( cool, ${glslColor(PALETTE.hazeSun)} * 1.2, glare * 0.75 );
}`;

/** Extinction per metre of the clear air (on top of the ground layer) at fogDensity = 1. */
const CLEAR_AIR = 0.00135;
/** Extinction per metre of the street haze at ground level, and the height over which it thins out. */
const GROUND_HAZE = 0.028;
const GROUND_HAZE_HEIGHT = 20;

/** Light that sunlit facades throw back at the shaded sides of their neighbours. */
const FACADE_BOUNCE = 0.16;

let installed = false;

/**
 * Splits the work between the lights: ambient light comes from the hemisphere light, and the
 * environment map only feeds reflections.
 *  - its diffuse lookup becomes the bounce from sunlit facades, which arrives from the side facing
 *    away from the sun and keeps the two shaded sides of a building apart
 *  - rough paint reflects less of it: the map knows no neighbours, and an unoccluded sky sheen
 *    would wash out the red walls inside the alleys
 */
function installReflections(): void {
  const away = `vec2( ${glslFloat(-sunVector.x)}, ${glslFloat(-sunVector.z)} )`;
  THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace(
      /vec4 envMapColor = textureLod\( envMap, envMapRotation \* worldNormal, ENVMAP_MAX_LOD \);\s*return PI \* envMapColor\.rgb \* envMapIntensity;/,
      `return PI * ${glslColor(PALETTE.bounce)} * max( dot( worldNormal.xz, ${away} ), 0.0 ) * ${glslFloat(FACADE_BOUNCE)};`,
    )
    .replace(
      /(roughnessToMip\( roughness \) \);\s*return envMapColor\.rgb \* envMapIntensity)/,
      '$1 * mix( 1.0, 0.4, smoothstep( 0.3, 0.55, roughness ) )',
    );
}

/**
 * Aerial perspective. Replaces three's fog chunks once, before any material is compiled, so every
 * lit material in the game shares it:
 *  - clear air fades the far skyline into the horizon
 *  - a second, exponential layer fills the streets while the roofs above stay crisp
 * Switched on by `scene.fog = createAtmosphereFog()`; its density scales the whole effect.
 */
export function installAtmosphere(): void {
  if (installed) return;
  installed = true;
  installReflections();
  THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vFogRay;
#endif`;
  THREE.ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  // Camera-to-vertex vector in world space (row-vector product = inverse rotation).
  vFogRay = mvPosition.xyz * mat3( viewMatrix );
#endif`;
  THREE.ShaderChunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vFogRay;
  ${HAZE_GLSL}
#endif`;
  THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  {
    float fogDistance = length( vFogRay );
    vec3 fogDir = vFogRay / max( fogDistance, 1e-3 );
    // Mean density of the ground layer along the ray (closed form of the exponential's integral).
    float rise = vFogRay.y / ${glslFloat(GROUND_HAZE_HEIGHT)};
    float steepness = abs( rise ) < 0.01 ? 1.0 - 0.5 * rise : ( 1.0 - exp( - rise ) ) / rise;
    float ground = exp( - cameraPosition.y / ${glslFloat(GROUND_HAZE_HEIGHT)} ) * steepness * ${glslFloat(GROUND_HAZE)};
    float air = fogDistance * ${glslFloat(CLEAR_AIR)};
    float depth = air * sqrt( air ) + ground * fogDistance;
    // The sun's glint on glass can exceed what a half-float target holds; an infinite pixel turns black
    // in the image passes, and anything far above white defeats the anti-aliasing.
    vec3 surface = min( gl_FragColor.rgb, vec3( 8.0 ) );
    gl_FragColor.rgb = mix( hazeColor( fogDir ) * fogColor, surface, exp( - depth * fogDensity ) );
  }
#endif`;
}

export function createAtmosphereFog(): THREE.FogExp2 {
  return new THREE.FogExp2(0xffffff, 1);
}
