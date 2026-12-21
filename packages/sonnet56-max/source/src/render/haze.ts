/**
 * Replaces Three's distance fog with city haze: thin across the rooftops and
 * thick toward the streets, so towers dissolve at the base and the drop below
 * reads as very deep. Patching the shader chunks once covers every material.
 *
 * Call before any material is compiled, and give the scene a FogExp2 to supply
 * the colour and density.
 */

import * as THREE from 'three';

export function installHaze(): void {
  const chunk = THREE.ShaderChunk;
  chunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vHazeWorld;
#endif`;
  chunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  // View-space position rotated back into the world.
  vHazeWorld = cameraPosition + mvPosition.xyz * mat3( viewMatrix );
#endif`;
  chunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vHazeWorld;
#endif`;
  chunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  float hazeDistance = length( vHazeWorld - cameraPosition );
  float hazeAir = 1.0 - exp( - max( hazeDistance - 25.0, 0.0 ) * fogDensity );
  float hazeDeep = clamp( ( -14.0 - vHazeWorld.y ) / 62.0, 0.0, 1.0 ) * smoothstep( 6.0, 70.0, hazeDistance );
  float hazeFactor = 1.0 - ( 1.0 - hazeAir ) * ( 1.0 - 0.82 * hazeDeep );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, clamp( hazeFactor, 0.0, 0.97 ) );
#endif`;
}
