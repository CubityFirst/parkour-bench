/**
 * Height haze.
 *
 * The city stands in a bright layer of haze: thin at roof level, thick a few storeys
 * down, so buildings dissolve into white long before they reach the street. That is the
 * visual reason there is no visible ground, and why a fall ends in a white-out.
 *
 * three.js only ships distance fog, so the fog shader chunks are replaced globally (this
 * has to happen before any material is compiled). The haze is evaluated analytically:
 * a uniform term for distance plus the exact integral of an exponential height profile
 * along the view ray.
 */
import * as THREE from 'three';

export interface HazeParams {
  /** Uniform haze, optical depth per metre. */
  density: number;
  /** Extra density at `baseY`, thinning with height. */
  lowDensity: number;
  baseY: number;
  /** How quickly the low haze thins out with height (1/m). */
  falloff: number;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
}

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : n.toPrecision(8));
const v3 = (x: number, y: number, z: number): string => `vec3(${f(x)}, ${f(y)}, ${f(z)})`;

/** GLSL for the haze amount between the camera and a world position (0..1). */
export function hazeFunctionGLSL(p: HazeParams): string {
  return /* glsl */ `
  float parapetHaze( vec3 camPos, vec3 worldPos ) {
    vec3 ray = worldPos - camPos;
    float dist = length( ray );
    float tau = ${f(p.density)} * dist;
    float k = ${f(p.falloff)} * ray.y;
    float along = abs( k ) > 0.001 ? ( 1.0 - exp( - k ) ) / k : 1.0 - 0.5 * k;
    float atCamera = min( exp( - ${f(p.falloff)} * ( camPos.y - ${f(p.baseY)} ) ), 40.0 );
    tau += ${f(p.lowDensity)} * atCamera * along * dist;
    return 1.0 - exp( - tau );
  }
  vec3 parapetHazeColor( vec3 baseColor, vec3 viewDir ) {
    float towardsSun = pow( max( dot( viewDir, ${v3(p.sunDir.x, p.sunDir.y, p.sunDir.z)} ), 0.0 ), 5.0 );
    return mix( baseColor, ${v3(p.sunColor.r, p.sunColor.g, p.sunColor.b)}, towardsSun * 0.3 );
  }
`;
}

let installed = false;

export function installHeightFog(p: HazeParams): void {
  if (installed) return;
  installed = true;
  const chunks = THREE.ShaderChunk as Record<string, string>;

  chunks.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogWorld;
#endif
`;
  // mvPosition is the view-space position in every built-in shader; the view matrix is
  // a rigid transform, so its inverse is just the transpose plus the camera position.
  chunks.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorld = transpose( mat3( viewMatrix ) ) * mvPosition.xyz + cameraPosition;
#endif
`;
  chunks.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorld;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
  ${hazeFunctionGLSL(p)}
#endif
`;
  chunks.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  float fogFactor = parapetHaze( cameraPosition, vFogWorld );
  vec3 hazeColor = parapetHazeColor( fogColor, normalize( vFogWorld - cameraPosition ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor, fogFactor );
#endif
`;
}
