/**
 * Procedural surfaces. Each is a MeshStandardMaterial whose colour, roughness
 * and metalness are computed per pixel from the world position, so windows and
 * seams keep the same size on any box without textures or UVs. Periodic lines
 * are box-filtered over the pixel footprint, which stops distant facades from
 * shimmering.
 */

import * as THREE from 'three';
import { PALETTE } from './palette.ts';

export type Pattern =
  | 'roof'
  | 'concrete'
  | 'paint'
  | 'duct'
  | 'office'
  | 'curtain'
  | 'grid'
  | 'white'
  | 'street';

const HELPERS = /* glsl */ `
varying vec3 vSurfPos;
varying vec3 vSurfNormal;
uniform vec3 uGlass;

float surfHash( vec2 p ) {
  p = fract( p * vec2( 123.34, 456.21 ) );
  p += dot( p, p + 45.32 );
  return fract( p.x * p.y );
}
float surfNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( surfHash( i ), surfHash( i + vec2( 1.0, 0.0 ) ), f.x ),
              mix( surfHash( i + vec2( 0.0, 1.0 ) ), surfHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float pulseIntegral( float x, float duty ) {
  return floor( x ) * duty + min( fract( x ), duty );
}
/* Share of the pixel covered by the first "duty" of each period of x. */
float pulse( float x, float duty ) {
  float w = max( fwidth( x ), 1e-4 );
  return ( pulseIntegral( x + 0.5 * w, duty ) - pulseIntegral( x - 0.5 * w, duty ) ) / w;
}
`;

/** Shared setup: which way the face points and its in-plane coordinates. */
const PRELUDE = /* glsl */ `
float surfRough = roughness;
float surfMetal = metalness;
bool flatFace = abs( vSurfNormal.y ) > 0.5;
float u = abs( vSurfNormal.x ) > 0.5 ? vSurfPos.z : vSurfPos.x;
float v = vSurfPos.y;
vec2 plane = flatFace ? vSurfPos.xz : vec2( u, v );
float grain = ( surfNoise( plane * 11.0 ) - 0.5 ) * ( 1.0 - smoothstep( 0.3, 1.1, length( fwidth( plane * 11.0 ) ) ) );
float district = surfHash( floor( ( vSurfPos.xz - vSurfNormal.xz * 0.5 ) / 38.0 ) );
`;

/** A window pane with per-window variety that averages out in the distance. */
const PANE = /* glsl */ `
vec3 paneColour( vec2 cell, float footprint, float district ) {
  float roll = surfHash( cell + district * 31.0 );
  float far = smoothstep( 0.2, 0.7, footprint );
  float shade = mix( 0.72 + roll * 0.6, 1.02, far );
  return uGlass * shade * ( 0.86 + district * 0.3 );
}
`;

const BODIES: Record<Pattern, string> = {
  roof: /* glsl */ `
    float seams = max( pulse( plane.x / 2.6 + 0.5, 0.011 ), pulse( plane.y / 2.6 + 0.5, 0.011 ) );
    float patches = surfNoise( plane * 0.23 ) * 0.65 + surfNoise( plane * 0.95 ) * 0.35;
    diffuseColor.rgb *= ( 1.0 - seams * 0.24 ) * ( 0.92 + patches * 0.14 ) * ( 1.0 + grain * 0.13 );
    surfRough = 0.92 - patches * 0.12;
  `,
  concrete: /* glsl */ `
    float joints = flatFace ? 0.0 : pulse( v / 1.2, 0.012 );
    float stains = surfNoise( vec2( plane.x * 1.3, plane.y * 0.35 ) );
    diffuseColor.rgb *= ( 1.0 - joints * 0.17 ) * ( 0.95 + stains * 0.09 ) * ( 1.0 + grain * 0.09 );
  `,
  paint: /* glsl */ `
    diffuseColor.rgb *= 0.95 + surfNoise( plane * 1.7 ) * 0.09 + grain * 0.04;
  `,
  duct: /* glsl */ `
    float along = vSurfPos.x + vSurfPos.z;
    float rib = pulse( along / 0.9, 0.055 );
    float streak = surfNoise( vec2( along * 0.8, plane.y * 9.0 ) ) - 0.5;
    diffuseColor.rgb *= ( 1.0 - rib * 0.24 ) * ( 1.0 + streak * 0.07 );
  `,
  office: /* glsl */ `
    if ( ! flatFace ) {
      float storey = v / 3.6;
      float column = u / 1.6;
      float band = pulse( storey - 0.3, 0.56 );
      float glass = band * ( 1.0 - pulse( column, 0.055 ) );
      vec3 pane = paneColour( vec2( floor( column ), floor( storey ) ), fwidth( column ), district );
      float blind = step( 0.87, surfHash( vec2( floor( column ) * 1.7, floor( storey ) ) ) ) * ( 1.0 - smoothstep( 0.2, 0.6, fwidth( column ) ) );
      pane = mix( pane, vec3( 0.62, 0.68, 0.74 ), blind * 0.7 );
      diffuseColor.rgb *= 1.0 - pulse( storey - 0.22, 0.08 ) * 0.22;
      diffuseColor.rgb = mix( diffuseColor.rgb, pane, glass );
      surfRough = mix( 0.85, 0.09, glass * ( 1.0 - blind ) );
      surfMetal = mix( 0.0, 0.82, glass * ( 1.0 - blind ) );
    }
  `,
  curtain: /* glsl */ `
    if ( ! flatFace ) {
      float storey = v / 3.4;
      float column = u / 1.45;
      float glass = ( 1.0 - pulse( storey, 0.085 ) ) * ( 1.0 - pulse( column, 0.04 ) );
      vec3 pane = paneColour( vec2( floor( column ), floor( storey ) ), fwidth( column ), district );
      float sill = pulse( storey - 0.085, 0.16 );
      pane *= 1.0 - sill * 0.2;
      diffuseColor.rgb = mix( diffuseColor.rgb, pane * 1.12, glass );
      surfRough = mix( 0.6, 0.05, glass );
      surfMetal = mix( 0.1, 0.92, glass );
    }
  `,
  grid: /* glsl */ `
    if ( ! flatFace ) {
      float column = u / 2.5;
      float storey = v / 3.3;
      float glass = pulse( column - 0.22, 0.56 ) * pulse( storey - 0.28, 0.54 );
      float reveal = max( pulse( column - 0.18, 0.62 ) * pulse( storey - 0.82, 0.07 ), 0.0 );
      vec3 pane = paneColour( vec2( floor( column ), floor( storey ) ), fwidth( column ), district );
      diffuseColor.rgb *= 1.0 - reveal * 0.3;
      diffuseColor.rgb *= 1.0 - pulse( storey, 0.03 ) * 0.14;
      diffuseColor.rgb = mix( diffuseColor.rgb, pane, glass );
      surfRough = mix( 0.88, 0.1, glass );
      surfMetal = mix( 0.0, 0.75, glass );
    }
  `,
  white: /* glsl */ `
    if ( ! flatFace ) {
      float column = u / 3.0;
      float storey = v / 3.6;
      float glass = pulse( column - 0.4, 0.2 ) * pulse( storey - 0.14, 0.74 );
      vec3 pane = paneColour( vec2( floor( column ), floor( storey ) ), fwidth( column ), district );
      diffuseColor.rgb *= ( 1.0 - pulse( storey, 0.016 ) * 0.2 ) * ( 1.0 + grain * 0.06 );
      diffuseColor.rgb = mix( diffuseColor.rgb, pane, glass );
      surfRough = mix( 0.85, 0.1, glass );
      surfMetal = mix( 0.0, 0.75, glass );
    } else {
      float patches = surfNoise( plane * 0.3 );
      diffuseColor.rgb *= ( 0.93 + patches * 0.1 ) * ( 1.0 + grain * 0.08 );
    }
  `,
  street: /* glsl */ `
    vec2 block = ( vSurfPos.xz + 19.0 ) / 38.0;
    float road = max( pulse( block.x, 0.24 ), pulse( block.y, 0.24 ) );
    float lane = max( pulse( block.x - 0.116, 0.006 ) * pulse( vSurfPos.z / 5.0, 0.55 ),
                      pulse( block.y - 0.116, 0.006 ) * pulse( vSurfPos.x / 5.0, 0.55 ) );
    float lot = surfHash( floor( vSurfPos.xz / 9.5 ) );
    diffuseColor.rgb *= 0.86 + lot * 0.2;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.09, 0.11, 0.14 ), road * 0.85 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8 ), lane * road );
  `,
};

export interface SurfaceOptions {
  color?: number;
  roughness?: number;
  metalness?: number;
  glass?: number;
  emissive?: number;
  vertexColors?: boolean;
  envMapIntensity?: number;
}

export function createSurface(pattern: Pattern, options: SurfaceOptions = {}): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: options.color ?? PALETTE.white,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0,
    vertexColors: options.vertexColors ?? false,
    emissive: options.emissive ?? 0x000000,
  });
  if (options.envMapIntensity !== undefined) material.envMapIntensity = options.envMapIntensity;
  const glass = new THREE.Color(options.glass ?? 0x4a79a8);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlass = { value: glass };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfPos;\nvarying vec3 vSurfNormal;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 surfWorld = vec4( transformed, 1.0 );
          vec3 surfNormal = objectNormal;
          #ifdef USE_INSTANCING
            surfWorld = instanceMatrix * surfWorld;
            surfNormal = mat3( instanceMatrix ) * surfNormal;
          #endif
          vSurfPos = ( modelMatrix * surfWorld ).xyz;
          vSurfNormal = normalize( mat3( modelMatrix ) * surfNormal );
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HELPERS}\n${PANE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PRELUDE}\n${BODIES[pattern]}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = surfRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = surfMetal;');
  };
  material.customProgramCacheKey = () => `surface-${pattern}`;
  return material;
}

export type CourseMaterialKey =
  | 'roof'
  | 'office'
  | 'curtain'
  | 'grid'
  | 'white'
  | 'concrete'
  | 'whiteProp'
  | 'duct'
  | 'metal'
  | 'darkMetal'
  | 'red'
  | 'glassDark';

/** The handful of materials the whole course is built from. */
export function createCourseMaterials(): Record<CourseMaterialKey, THREE.MeshStandardMaterial> {
  const base = { vertexColors: true };
  return {
    roof: createSurface('roof', { ...base, color: 0xdcdad4 }),
    office: createSurface('office', { ...base, color: 0xe4e3df, glass: 0x45759f }),
    curtain: createSurface('curtain', { ...base, color: 0xd5dce4, glass: 0x5f8fbd }),
    grid: createSurface('grid', { ...base, color: 0xd8d6d0, glass: 0x3f6488 }),
    white: createSurface('white', { ...base, color: 0xe6e5e1, glass: 0x54809f }),
    concrete: createSurface('concrete', { ...base, color: 0xaab0b8 }),
    whiteProp: createSurface('concrete', { ...base, color: 0xd9dadb, roughness: 0.7 }),
    duct: createSurface('duct', { ...base, color: 0xc4cad1, roughness: 0.42, metalness: 0.45 }),
    metal: createSurface('paint', { ...base, color: PALETTE.metal, roughness: 0.45, metalness: 0.55 }),
    darkMetal: createSurface('paint', { ...base, color: PALETTE.darkMetal, roughness: 0.55, metalness: 0.4 }),
    red: createSurface('paint', { ...base, color: PALETTE.red, roughness: 0.5, emissive: 0x3a0602 }),
    glassDark: createSurface('paint', { ...base, color: 0x2e4a6b, roughness: 0.08, metalness: 0.85 }),
  };
}
