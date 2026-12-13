/**
 * Materials – the shared material palette of the city.
 *
 * Every architectural material is a stock MeshStandardMaterial patched via
 * `onBeforeCompile` with a small world-space pattern shader. Patterns are
 * computed from the fragment's WORLD position and WORLD normal, so they need
 * no UVs and work identically on merged geometry, plain meshes and
 * InstancedMesh (the instance matrix is folded into the world position).
 *
 * Pattern features (all anti-aliased with an analytic box filter so they fade
 * to their average colour in the distance instead of shimmering / moiré-ing):
 *  - wallWhite : white office facade, horizontal ribbon windows + mullions
 *  - wallGray  : light concrete facade, punched (fewer, darker) windows
 *  - wallGlass : blue curtain-wall tower, mullion grid, per-pane variation
 *  - roof      : off-white roof concrete, large-scale noise + panel seams
 *  - concrete  : light gray trim with subtle noise
 *  - ground    : street level – asphalt, sidewalks, faint dashed road lines
 * Faces whose world normal points up (n.y > 0.5) on any facade material are
 * shaded as roof concrete, so a single box per building is enough.
 */
import * as THREE from 'three';

export interface WorldMaterials {
  /** White office building facade (ribbon windows); top faces render as roof. */
  wallWhite: THREE.MeshStandardMaterial;
  /** Blue glass curtain-wall tower; top faces render as gray roof concrete. */
  wallGlass: THREE.MeshStandardMaterial;
  /** Light gray concrete facade with punched windows; top faces render as roof. */
  wallGray: THREE.MeshStandardMaterial;
  /** Plain rooftop / walkway surface (noise + panel seams on every face). */
  roof: THREE.MeshStandardMaterial;
  /** Light gray trim: parapets, ledges, bridges. */
  concrete: THREE.MeshStandardMaterial;
  /** Light gray metal: AC units, railings, pipes, posts. */
  metal: THREE.MeshStandardMaterial;
  /** Dark gray metal: vents, grates, fan openings. */
  darkMetal: THREE.MeshStandardMaterial;
  /** Flat glass panels / skylights (opaque, bluish, reflective). */
  glassPane: THREE.MeshStandardMaterial;
  /** Street level far below (asphalt, sidewalks, faint road lines). */
  ground: THREE.MeshStandardMaterial;
}

/**
 * Street grid used by the ground shader. Streets are centred on
 * x = offsetX + k * pitchX and z = offsetZ + k * pitchZ and are `street`
 * metres wide (road + sidewalks). The CityGenerator lays its blocks out on the
 * same grid so buildings sit between the painted streets.
 */
export const STREET_GRID = {
  pitchX: 52,
  pitchZ: 46,
  street: 13,
  offsetX: 5,
  offsetZ: 11,
} as const;

/** Pattern modes compiled into the shader as RF_MODE. */
const Mode = {
  Plain: 0,
  White: 1,
  Glass: 2,
  Gray: 3,
  Roof: 4,
  Concrete: 5,
  Ground: 6,
} as const;
type Mode = (typeof Mode)[keyof typeof Mode];

// ---------------------------------------------------------------------------
// GLSL
// ---------------------------------------------------------------------------

const VERT_PARS = /* glsl */ `
varying vec3 vRfWPos;
varying vec3 vRfWNrm;
`;

/** Appended after <worldpos_vertex>: world position/normal incl. instancing. */
const VERT_MAIN = /* glsl */ `
{
  vec4 rfW = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    rfW = batchingMatrix * rfW;
  #endif
  #ifdef USE_INSTANCING
    rfW = instanceMatrix * rfW;
  #endif
  rfW = modelMatrix * rfW;
  vRfWPos = rfW.xyz;
  // transformedNormal is view-space (and already instancing-corrected);
  // the view matrix is a pure rotation+translation, so v * M == M^T * v.
  vRfWNrm = ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz;
}
`;

const FRAG_PARS = /* glsl */ `
varying vec3 vRfWPos;
varying vec3 vRfWNrm;
uniform float uRfIblDiffuse;

float rfHash( vec2 p ) {
  vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
  p3 += dot( p3, p3.yzx + 33.33 );
  return fract( ( p3.x + p3.y ) * p3.z );
}

float rfNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( rfHash( i ), rfHash( i + vec2( 1.0, 0.0 ) ), u.x ),
              mix( rfHash( i + vec2( 0.0, 1.0 ) ), rfHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}

// Integral of a periodic pulse that is 1 on [lo, hi] (fractions of a period).
float rfPulseInt( float t, float lo, float hi ) {
  return floor( t ) * ( hi - lo ) + clamp( fract( t ), lo, hi ) - lo;
}

// Box-filtered periodic pulse: 1 inside [lo, hi] of every period, filtered
// over the pixel footprint so it converges to (hi - lo) when minified.
float rfPulse( float x, float period, float lo, float hi ) {
  float t = x / period;
  float w = max( fwidth( t ), 1e-4 );
  return ( rfPulseInt( t + 0.5 * w, lo, hi ) - rfPulseInt( t - 0.5 * w, lo, hi ) ) / w;
}

// 0 when the feature of size 'period' is well resolved, 1 when sub-pixel.
float rfFade( vec2 p, float period ) {
  vec2 w = fwidth( p ) / period;
  return smoothstep( 0.15, 0.6, max( w.x, w.y ) );
}

// Off-white roof concrete: large-scale blotches, fine grain, panel seams.
vec3 rfRoofColor( vec3 base, vec2 p ) {
  float n = 0.0;
  n += ( rfNoise( p * 0.11 ) - 0.5 ) * 0.075;
  n += ( rfNoise( p * 0.43 + 17.0 ) - 0.5 ) * 0.045;
  n += ( rfNoise( p * 2.3 + 5.0 ) - 0.5 ) * 0.04 * ( 1.0 - rfFade( p, 0.45 ) );
  float seam = max( rfPulse( p.x, 3.0, 0.0, 0.012 ), rfPulse( p.y, 3.0, 0.0, 0.012 ) );
  return base * ( 1.0 + n ) * ( 1.0 - 0.13 * seam );
}

// Coordinates of a planar projection chosen by the dominant normal axis.
vec2 rfPlanar( vec3 p, vec3 n ) {
  vec3 a = abs( n );
  if ( a.y >= a.x && a.y >= a.z ) return p.xz;
  if ( a.x >= a.z ) return p.zy;
  return p.xy;
}
`;

/**
 * Pattern evaluation, inserted after <color_fragment>. It writes
 * diffuseColor.rgb (multiplied by the existing value so `color` and per-
 * instance colours still tint the result) and the rf* overrides consumed
 * after <metalnessmap_fragment> / <emissivemap_fragment>.
 */
const FRAG_PATTERN = /* glsl */ `
float rfRough = -1.0;
float rfMetal = -1.0;
{
  vec3 n = normalize( vRfWNrm );
  vec3 p = vRfWPos;
  vec3 col = vec3( 1.0 );
  // horizontal facade coordinate along the wall
  float u = abs( n.x ) > abs( n.z ) ? p.z : p.x;
  bool isTop = n.y > 0.5;

#if RF_MODE == 1
  // ---- white office: ribbon windows ----
  if ( isTop ) {
    col = rfRoofColor( vec3( 0.86, 0.88, 0.90 ), p.xz );
    rfRough = 0.85;
  } else if ( n.y < -0.5 ) {
    col = vec3( 0.80, 0.82, 0.84 );
  } else {
    const float FLOOR_H = 3.6;
    const float BAY = 1.5;
    float band = rfPulse( p.y, FLOOR_H, 0.27, 0.80 );
    float bay = rfPulse( u, BAY, 0.05, 0.95 );
    float glass = band * bay;
    // per-window variation: a few windows have light blinds drawn
    vec2 cell = vec2( floor( u / BAY ), floor( p.y / FLOOR_H ) );
    float h = rfHash( cell + floor( p.x * 0.013 + p.z * 0.017 ) * 7.0 );
    float fade = rfFade( vec2( u, p.y ), BAY );
    h = mix( h, 0.5, fade );
    vec3 glassCol = mix( vec3( 0.105, 0.145, 0.200 ), vec3( 0.150, 0.195, 0.255 ), h );
    glassCol = mix( glassCol, vec3( 0.42, 0.46, 0.50 ), step( 0.88, h ) * ( 1.0 - fade ) );
    // recess shadow under the window head
    float head = rfPulse( p.y, FLOOR_H, 0.70, 0.80 );
    glassCol *= 1.0 - 0.45 * head;
    // faint horizontal slab line in the white spandrel
    float slab = rfPulse( p.y, FLOOR_H, 0.0, 0.025 );
    vec3 frame = vec3( 0.90, 0.91, 0.92 ) * ( 1.0 - 0.10 * slab );
    col = mix( frame, glassCol, glass );
    rfRough = mix( 0.72, 0.14, glass );
    rfMetal = mix( 0.0, 0.6, glass );
  }
#elif RF_MODE == 2
  // ---- glass curtain wall ----
  if ( isTop ) {
    col = rfRoofColor( vec3( 0.60, 0.62, 0.64 ), p.xz );
    rfRough = 0.85;
    rfMetal = 0.0;
  } else if ( n.y < -0.5 ) {
    col = vec3( 0.35, 0.40, 0.46 );
  } else {
    const float FLOOR_H = 4.0;
    const float BAY = 1.6;
    float mullV = 1.0 - rfPulse( u, BAY, 0.04, 0.96 );
    float mullH = 1.0 - rfPulse( p.y, FLOOR_H, 0.03, 0.97 );
    float spandrel = rfPulse( p.y, FLOOR_H, 0.03, 0.16 );
    float frame = max( mullV, mullH );
    vec2 cell = vec2( floor( u / BAY ), floor( p.y / FLOOR_H ) );
    float h = mix( rfHash( cell * 1.37 + 3.1 ), 0.5, rfFade( vec2( u, p.y ), BAY ) );
    vec3 glassCol = vec3( 0.20, 0.36, 0.56 ) * ( 0.86 + 0.28 * h );
    glassCol = mix( glassCol, vec3( 0.13, 0.22, 0.34 ), spandrel );
    col = mix( glassCol, vec3( 0.70, 0.73, 0.77 ), frame );
    rfRough = mix( 0.04 + 0.08 * h, 0.40, frame );
    rfMetal = mix( 0.85, 0.50, frame );
  }
#elif RF_MODE == 3
  // ---- gray concrete: punched windows ----
  if ( isTop ) {
    col = rfRoofColor( vec3( 0.80, 0.81, 0.82 ), p.xz );
    rfRough = 0.85;
  } else if ( n.y < -0.5 ) {
    col = vec3( 0.62, 0.63, 0.64 );
  } else {
    const float FLOOR_H = 3.4;
    const float BAY = 2.6;
    float win = rfPulse( p.y, FLOOR_H, 0.28, 0.78 ) * rfPulse( u, BAY, 0.16, 0.84 );
    float fade = rfFade( vec2( u, p.y ), BAY );
    vec2 q = vec2( u, p.y ) * 0.35;
    float stain = ( rfNoise( q * 0.4 ) - 0.5 ) * 0.08 * ( 1.0 - fade * 0.5 );
    vec3 wall = vec3( 0.70, 0.71, 0.72 ) * ( 1.0 + stain );
    float lintel = rfPulse( p.y, FLOOR_H, 0.78, 0.82 ) * rfPulse( u, BAY, 0.16, 0.84 );
    wall *= 1.0 - 0.25 * lintel;
    vec3 glassCol = vec3( 0.085, 0.11, 0.15 );
    col = mix( wall, glassCol, win );
    rfRough = mix( 0.88, 0.22, win );
    rfMetal = mix( 0.0, 0.55, win );
  }
#elif RF_MODE == 4
  // ---- plain roof / walkway: projected on every face ----
  col = rfRoofColor( vec3( 1.0 ), rfPlanar( p, n ) );
#elif RF_MODE == 5
  // ---- concrete trim: subtle blotches only ----
  vec2 q = rfPlanar( p, n );
  col = vec3( 1.0 + ( rfNoise( q * 0.35 ) - 0.5 ) * 0.07 + ( rfNoise( q * 1.7 + 9.0 ) - 0.5 ) * 0.03 * ( 1.0 - rfFade( q, 0.6 ) ) );
#elif RF_MODE == 6
  // ---- street level ----
  {
    const float PX = ${STREET_GRID.pitchX.toFixed(1)};
    const float PZ = ${STREET_GRID.pitchZ.toFixed(1)};
    const float SW = ${STREET_GRID.street.toFixed(1)};
    const float OX = ${STREET_GRID.offsetX.toFixed(1)};
    const float OZ = ${STREET_GRID.offsetZ.toFixed(1)};
    // position relative to the nearest street centre line on each axis
    float ax = p.x - OX + 0.5 * SW;
    float az = p.z - OZ + 0.5 * SW;
    float roadX = rfPulse( ax, PX, 0.0, SW / PX );          // street running along Z
    float roadZ = rfPulse( az, PZ, 0.0, SW / PZ );          // street running along X
    float curbX = rfPulse( ax, PX, 2.2 / PX, ( SW - 2.2 ) / PX );
    float curbZ = rfPulse( az, PZ, 2.2 / PZ, ( SW - 2.2 ) / PZ );
    float asphalt = max( curbX * roadX, curbZ * roadZ );
    float street = max( roadX, roadZ );
    // dashed centre lines (suppressed inside intersections)
    float lineX = rfPulse( ax, PX, ( 0.5 * SW - 0.09 ) / PX, ( 0.5 * SW + 0.09 ) / PX ) * rfPulse( p.z, 6.0, 0.0, 0.5 ) * ( 1.0 - roadZ );
    float lineZ = rfPulse( az, PZ, ( 0.5 * SW - 0.09 ) / PZ, ( 0.5 * SW + 0.09 ) / PZ ) * rfPulse( p.x, 6.0, 0.0, 0.5 ) * ( 1.0 - roadX );
    float paint = max( lineX, lineZ );
    float n1 = ( rfNoise( p.xz * 0.05 ) - 0.5 ) * 0.12 + ( rfNoise( p.xz * 0.4 ) - 0.5 ) * 0.06;
    vec3 pave = vec3( 0.56, 0.57, 0.58 );
    vec3 tar = vec3( 0.22, 0.23, 0.245 );
    col = mix( pave, tar, asphalt * street );
    col = mix( col, vec3( 0.80 ), paint * 0.7 );
    col *= 1.0 + n1;
    rfRough = 0.95;
  }
#endif

  diffuseColor.rgb *= col;
}
`;

/** Overrides inserted after <metalnessmap_fragment>. */
const FRAG_PBR = /* glsl */ `
if ( rfRough >= 0.0 ) roughnessFactor = rfRough;
if ( rfMetal >= 0.0 ) metalnessFactor = rfMetal;
`;

/**
 * Inserted after <lights_fragment_maps>: scale the diffuse part of the image
 * based lighting so the env map mostly provides reflections while the scene's
 * hemisphere light keeps ambient consistent with non-env materials.
 */
const FRAG_IBL = /* glsl */ `
iblIrradiance *= uRfIblDiffuse;
`;

// ---------------------------------------------------------------------------
// Material construction
// ---------------------------------------------------------------------------

interface PatchOptions {
  mode: Mode;
  /** Multiplier on env-map diffuse irradiance (reflections unaffected). */
  iblDiffuse?: number;
}

function patchMaterial(mat: THREE.MeshStandardMaterial, opts: PatchOptions): void {
  const iblDiffuse = opts.iblDiffuse ?? 0.35;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRfIblDiffuse = { value: iblDiffuse };
    shader.defines = shader.defines ?? {};
    shader.defines.RF_MODE = opts.mode;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_MAIN}`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_PATTERN}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAG_PBR}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${FRAG_IBL}`);
  };
  mat.customProgramCacheKey = () => `rf-world-${opts.mode}-${iblDiffuse}`;
}

interface MatSpec {
  color: THREE.ColorRepresentation;
  roughness: number;
  metalness: number;
  envMapIntensity?: number;
  mode: Mode;
  iblDiffuse?: number;
}

function makeMaterial(envMap: THREE.Texture | null, spec: MatSpec, name: string): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: spec.roughness,
    metalness: spec.metalness,
    envMap,
    envMapIntensity: spec.envMapIntensity ?? 1,
  });
  mat.name = name;
  patchMaterial(mat, { mode: spec.mode, iblDiffuse: spec.iblDiffuse });
  return mat;
}

/**
 * Create the shared world material palette. `envMap` should be the PMREM
 * texture from the sky (SkySystem.envMap); null works but glass loses its
 * sky reflections.
 */
export function createWorldMaterials(envMap: THREE.Texture | null): WorldMaterials {
  return {
    wallWhite: makeMaterial(envMap, { color: 0xffffff, roughness: 0.72, metalness: 0, envMapIntensity: 1.0, mode: Mode.White }, 'wallWhite'),
    wallGlass: makeMaterial(envMap, { color: 0xffffff, roughness: 0.08, metalness: 0.85, envMapIntensity: 1.15, mode: Mode.Glass }, 'wallGlass'),
    wallGray: makeMaterial(envMap, { color: 0xffffff, roughness: 0.85, metalness: 0, envMapIntensity: 1.0, mode: Mode.Gray }, 'wallGray'),
    roof: makeMaterial(envMap, { color: 0xe9edf0, roughness: 0.85, metalness: 0, envMapIntensity: 1.0, mode: Mode.Roof }, 'roof'),
    concrete: makeMaterial(envMap, { color: 0xc9ced3, roughness: 0.82, metalness: 0, envMapIntensity: 1.0, mode: Mode.Concrete }, 'concrete'),
    metal: makeMaterial(envMap, { color: 0xc4c9ce, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.9, mode: Mode.Plain, iblDiffuse: 0.5 }, 'metal'),
    darkMetal: makeMaterial(envMap, { color: 0x3a3f45, roughness: 0.55, metalness: 0.45, envMapIntensity: 0.7, mode: Mode.Plain, iblDiffuse: 0.5 }, 'darkMetal'),
    glassPane: makeMaterial(envMap, { color: 0x6f9cc8, roughness: 0.07, metalness: 0.8, envMapIntensity: 1.2, mode: Mode.Plain }, 'glassPane'),
    ground: makeMaterial(envMap, { color: 0xffffff, roughness: 0.95, metalness: 0, envMapIntensity: 0.6, mode: Mode.Ground }, 'ground'),
  };
}

/** Dispose every material of the palette (textures are owned by the sky). */
export function disposeWorldMaterials(m: WorldMaterials): void {
  for (const mat of Object.values(m) as THREE.Material[]) mat.dispose();
}
