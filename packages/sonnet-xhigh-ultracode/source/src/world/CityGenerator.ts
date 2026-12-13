/**
 * CityGenerator - the vast, hazy metropolis that surrounds the playable rooftops.
 *
 * Everything is static and built once. The whole city is drawn with 7 draw calls:
 *
 *   1. ground plane with a procedural street-grid texture
 *   2. white / light-grey mid-rise bodies   (InstancedMesh, facade shader)
 *   3. reflective blue glass towers         (InstancedMesh, facade shader)
 *   4. flat-colour boxes (cornices, AC units, penthouses, accent bands, billboards)
 *   5. water tanks (merged tank geometry)
 *   6. antenna masts
 *   7. red lattice tower cranes (merged lattice geometry)
 *
 * Facades: bodies are instanced unit boxes with non-uniform scale, so the window pattern
 * is generated in the fragment shader from the box-local position (metres from the box's
 * min corner) and the face normal. The pattern is analytically box-filtered (no texture,
 * no mip-map shimmer at distance) and glass additionally gets a fake sky reflection that
 * does not depend on `scene.environment`, so it looks right with or without an env map.
 *
 * Layout: an adaptive quadtree of street-aligned cells (fine near the route, coarse far
 * away) is split into lots; each lot becomes one building (or a stepped tower). The
 * playable level's footprints are carved out and a height cap keeps everything near the
 * route well below the level's roofs, so nothing can ever block a jump.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rect } from '../types';

export interface CityOptions {
  /** Footprints of the playable level's buildings with their roof heights. Nothing generated may intersect them. */
  exclude: { rect: Rect; topY: number }[];
  /** Deterministic PRNG seed (mulberry32). Default 1337. */
  seed?: number;
  /** Centre of the city / street grid. Defaults to the centre of the exclude-rect bounds. */
  center?: { x: number; z: number };
}

export interface City {
  dispose(): void;
}

/* -------------------------------------------------------------------------- */
/* Tunables                                                                    */
/* -------------------------------------------------------------------------- */

/** Street level. */
const GROUND_Y = -120;
/** Buildings start a little below the street so the base never shows a seam. */
const BASE_Y = GROUND_Y - 1;
/** The city is generated this far (metres, XZ) around the route; beyond it the fog has taken over. */
const CITY_RADIUS = 1650;
/** Spacing of the finest street grid. Coarser cells are multiples of it. */
const GRID_PITCH = 64;
const STREET_WIDTH = 16;
/** Gap between neighbouring lots of one block (alley). */
const LOT_GAP = 0.9;
/** Quadtree cells larger than the pitch are split while closer than this to the route. */
const SUBDIVIDE_DISTANCE: Record<number, number> = { 256: 950, 128: 430 };
/** Within this XZ gap of a route roof, buildings are held NEAR_DROP below it (brief: 30 m / 20 m, plus margin). */
const NEAR_ZONE = 36;
const NEAR_DROP = 22;
/** Beyond NEAR_ZONE the allowed roof height rises by this many metres per metre of distance. */
const FAR_RISE_PER_M = 0.45;
/** Clearance kept around every playable footprint (covers cornice / accent overhangs). */
const ZONE_MARGIN = 3;
/** Smallest lot that still becomes a building. */
const MIN_LOT_SIDE = 8;
const MAX_CRANES = 8;
const MAX_TOP_Y = GROUND_Y + 345;

interface LevelParams {
  /** Lots larger than this are always split. */
  maxSide: number;
  /** Lots are never split below this size. */
  minSide: number;
  /** Chance that a lot which could be split is split anyway (halves with every depth). */
  splitChance: number;
}

/** Per quadtree level (0 = 64 m cells, 1 = 128 m, 2 = 256 m). */
const LEVELS: readonly LevelParams[] = [
  { maxSide: 48, minSide: 19, splitChance: 0.5 },
  { maxSide: 112, minSide: 38, splitChance: 0.6 },
  { maxSide: 125, minSide: 50, splitChance: 0.55 },
];

/* -------------------------------------------------------------------------- */
/* Palettes (hex colours are sRGB; THREE.Color converts them to linear)         */
/* -------------------------------------------------------------------------- */

const WALL_COLORS = [0xffffff, 0xf8fafc, 0xeff3f8, 0xf5f2ec, 0xe8eef5, 0xe3e9f0].map((h) => new THREE.Color(h));
const GLASS_COLORS = [0x5b9bdc, 0x4a86c8, 0x7ab6ec, 0x5cb0c8, 0x7f9ab8, 0x3f6ba6, 0x88c0ea].map((h) => new THREE.Color(h));
const CLUTTER_COLORS = [0xe9edf2, 0xdde3ea, 0xf3f5f8, 0xcfd7e0].map((h) => new THREE.Color(h));
const CORNICE_COLOR = new THREE.Color(0xffffff);
const RED_COLORS = [0xe3222b, 0xd91f2a, 0xf0452a].map((h) => new THREE.Color(h));
const ORANGE_COLORS = [0xff7a1a, 0xf2631c].map((h) => new THREE.Color(h));
const BLUE_SIGN = new THREE.Color(0x2a6fd6);
const CRANE_COLORS = [0xd6202a, 0xd6202a, 0xe5482b, 0xeceff3].map((h) => new THREE.Color(h));

/* -------------------------------------------------------------------------- */
/* Small helpers                                                               */
/* -------------------------------------------------------------------------- */

/** mulberry32: tiny, fast, deterministic. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function overlaps(a: Rect, b: Rect): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
}

/** Shortest XZ distance between two rectangles (0 when they touch or overlap). */
function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1);
  const dz = Math.max(0, a.z0 - b.z1, b.z0 - a.z1);
  return Math.hypot(dx, dz);
}

/** Smooth 2D value noise on a wrapping lattice; drives "districts" of taller towers. */
class ValueNoise {
  private readonly lattice = new Float32Array(64 * 64);

  constructor(rng: () => number) {
    for (let i = 0; i < this.lattice.length; i++) this.lattice[i] = rng();
  }

  private at(ix: number, iz: number): number {
    return this.lattice[(((iz % 64) + 64) % 64) * 64 + (((ix % 64) + 64) % 64)];
  }

  /** x, z in lattice units; returns 0..1. */
  sample(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx);
    const sz = fz * fz * (3 - 2 * fz);
    return lerp(
      lerp(this.at(ix, iz), this.at(ix + 1, iz), sx),
      lerp(this.at(ix, iz + 1), this.at(ix + 1, iz + 1), sx),
      sz,
    );
  }
}

/** Growing instance data (matrices column-major, linear RGB colours, optional facade style). */
class InstanceSet {
  readonly matrices: number[] = [];
  readonly colors: number[] = [];
  readonly styles: number[] = [];

  get count(): number {
    return this.colors.length / 3;
  }

  /** Adds `T * Ry(yaw) * S` with the given (linear) colour scaled by `brightness`. */
  add(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    yaw: number,
    color: THREE.Color,
    brightness = 1,
    style?: readonly number[],
  ): void {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    this.matrices.push(sx * c, 0, -sx * s, 0, 0, sy, 0, 0, sz * s, 0, sz * c, 0, x, y, z, 1);
    this.colors.push(color.r * brightness, color.g * brightness, color.b * brightness);
    if (style) this.styles.push(style[0], style[1], style[2], style[3]);
  }

  /** Axis-aligned box from extents. */
  addBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: THREE.Color,
    brightness = 1,
    style?: readonly number[],
  ): void {
    this.add((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, color, brightness, style);
  }
}

/* -------------------------------------------------------------------------- */
/* Facade materials (window grid + fake sky reflection, derived in the shader)   */
/* -------------------------------------------------------------------------- */

const FACADE_VERTEX_DECLARATIONS = /* glsl */ `
attribute vec4 aStyle;                 // x floor height (m), y window height fraction, z column width (m), w window width fraction
flat varying vec4 vCityStyle;
flat varying vec3 vCityNormal;         // axis-aligned face normal (instances are never rotated)
flat varying vec3 vCitySize;           // box size in metres
flat varying float vCitySeed;          // per-building random
varying vec3 vCityPos;                 // world position
varying vec3 vCityLocal;               // metres from the box's min corner
`;

const FACADE_VERTEX_BODY = /* glsl */ `
vec3 cityScale = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
vCityLocal = ( position + 0.5 ) * cityScale;
vCitySize = cityScale;
vCityNormal = normal;
vCityStyle = aStyle;
vCityPos = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
vCitySeed = fract( sin( dot( instanceMatrix[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
`;

const FACADE_FRAGMENT_DECLARATIONS = /* glsl */ `
uniform vec3 uWindowColor;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyZenith;
uniform vec3 uBelow;
uniform float uReflect;
uniform float uWindowRoughness;
uniform float uSill;
flat varying vec4 vCityStyle;
flat varying vec3 vCityNormal;
flat varying vec3 vCitySize;
flat varying float vCitySeed;
varying vec3 vCityPos;
varying vec3 vCityLocal;

// Fraction of a unit-period square wave (on for [0,duty)) covered inside a box filter of width w centred on x.
// Analytic, so distant windows fade to their average instead of shimmering.
float cityBox( float x, float duty, float w ) {
	w = max( w, 1e-3 );
	float a = x - 0.5 * w;
	float b = x + 0.5 * w;
	float fa = floor( a ) * duty + min( fract( a ), duty );
	float fb = floor( b ) * duty + min( fract( b ), duty );
	float filtered = clamp( ( fb - fa ) / w, 0.0, 1.0 );
	return mix( filtered, duty, smoothstep( 0.9, 1.6, w ) );
}

float cityHash( vec2 p ) {
	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );
}

// Cheap stand-in for an environment lookup: pale haze at the horizon, saturated blue overhead,
// cool blue-grey "other buildings" below.
vec3 citySky( vec3 r ) {
	float up = clamp( r.y, 0.0, 1.0 );
	float down = clamp( -r.y, 0.0, 1.0 );
	vec3 sky = mix( uSkyHorizon, uSkyZenith, pow( up, 0.5 ) );
	vec3 below = mix( uSkyHorizon, uBelow, smoothstep( 0.0, 0.45, down ) );
	return r.y >= 0.0 ? sky : below;
}
`;

/** Replaces <color_fragment>: builds the facade / roof albedo and leaves cityWin, cityAO in scope. */
const FACADE_COLOR_CHUNK = /* glsl */ `
#include <color_fragment>

float cityTop = step( 0.5, vCityNormal.y );
float citySide = 1.0 - step( 0.5, abs( vCityNormal.y ) );
float cityAlongX = step( 0.5, abs( vCityNormal.z ) );     // +-Z faces run along X
float cityFaceLen = mix( vCitySize.z, vCitySize.x, cityAlongX );
float cityU = mix( vCityLocal.z, vCityLocal.x, cityAlongX );
// Snap the column width so a whole number of window modules fits each wall (no cut-off windows at corners).
float cityCols = max( 1.0, floor( cityFaceLen / vCityStyle.z + 0.5 ) );
float cityPx = cityU / cityFaceLen * cityCols;
float cityPy = vCityLocal.y / vCityStyle.x;
float cityWpx = fwidth( cityPx );
float cityWpy = fwidth( cityPy );
float cityWinX = cityBox( cityPx - 0.5 * ( 1.0 - vCityStyle.w ), vCityStyle.w, cityWpx );
float cityWinY = cityBox( cityPy - ( 1.0 - vCityStyle.y ) * uSill, vCityStyle.y, cityWpy );
float cityWin = cityWinX * cityWinY * citySide;

// Subtle per-window brightness variation, faded out once windows get smaller than a pixel.
float cityLod = 1.0 - smoothstep( 0.25, 0.7, max( cityWpx, cityWpy ) );
float cityVar = ( cityHash( vec2( floor( cityPx ), floor( cityPy ) ) + vCitySeed * 91.7 ) - 0.5 ) * cityLod;

vec3 cityWall = diffuseColor.rgb;
#ifdef CITY_GLASS
	vec3 cityPane = cityWall * uWindowColor * ( 1.0 + 0.7 * cityVar );
	cityWall = mix( cityWall, vec3( 0.8 ), 0.25 );         // light aluminium mullions
#else
	vec3 cityPane = uWindowColor * ( 1.0 + 0.6 * cityVar );
#endif

// Roof: slim gutter line near the edge and panel seams every 7 m.
vec2 cityRp = vCityLocal.xz;
float cityEdge = min( min( cityRp.x, vCitySize.x - cityRp.x ), min( cityRp.y, vCitySize.z - cityRp.y ) );
float cityAa = max( fwidth( cityEdge ), 0.02 );
float cityGutter = smoothstep( 0.55 - cityAa, 0.55 + cityAa, cityEdge ) * ( 1.0 - smoothstep( 0.8 - cityAa, 0.8 + cityAa, cityEdge ) );
float citySeam = 1.0 - cityBox( cityRp.x / 7.0 + 0.5, 0.975, fwidth( cityRp.x ) / 7.0 ) * cityBox( cityRp.y / 7.0 + 0.5, 0.975, fwidth( cityRp.y ) / 7.0 );
vec3 cityRoof = cityWall * ( 0.94 - 0.10 * cityGutter - 0.06 * citySeam );

diffuseColor.rgb = mix( mix( cityWall, cityPane, cityWin ), cityRoof, cityTop );

// Fake ambient occlusion: the lower parts of the canyon sit in blue shade.
float cityHeightT = smoothstep( -122.0, -50.0, vCityPos.y );
float cityAO = mix( 0.52, 1.0, cityHeightT );
diffuseColor.rgb *= cityAO * mix( vec3( 0.74, 0.84, 1.0 ), vec3( 1.0 ), cityHeightT );
`;

const FACADE_ROUGHNESS_CHUNK = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = mix( roughnessFactor, uWindowRoughness, cityWin );
`;

/** Added just before the final colour write: sky reflection on window panes only. */
const FACADE_REFLECTION_CHUNK = /* glsl */ `
vec3 cityV = normalize( vCityPos - cameraPosition );
vec3 cityR = reflect( cityV, vCityNormal );
float cityFres = mix( 0.4, 1.0, pow( 1.0 - abs( dot( vCityNormal, cityV ) ), 3.0 ) );
vec3 cityRefl = citySky( cityR );
#ifdef CITY_GLASS
	// Soft diagonal streaks, like neighbouring towers and clouds mirrored in the curtain wall.
	float cityStreak = 0.86 + 0.14 * sin( ( cityU * 0.05 + vCityPos.y * 0.035 ) * 6.2831 + vCitySeed * 40.0 );
	cityRefl *= cityStreak;
#endif
outgoingLight += cityRefl * ( uReflect * cityFres * cityWin * cityAO );
#include <opaque_fragment>
`;

interface FacadeLook {
  glass: boolean;
  roughness: number;
  windowRoughness: number;
  reflect: number;
  windowColor: number;
  sill: number;
}

function createFacadeMaterial(look: FacadeLook): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: look.roughness, metalness: 0 });
  const uniforms = {
    uWindowColor: { value: new THREE.Color(look.windowColor) },
    uSkyHorizon: { value: new THREE.Color(0xdcefff) },
    uSkyZenith: { value: new THREE.Color(0x4a8cf0) },
    uBelow: { value: new THREE.Color(0x9db4d2) },
    uReflect: { value: look.reflect },
    uWindowRoughness: { value: look.windowRoughness },
    uSill: { value: look.sill },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FACADE_VERTEX_DECLARATIONS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FACADE_VERTEX_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACADE_FRAGMENT_DECLARATIONS}`)
      .replace('#include <color_fragment>', FACADE_COLOR_CHUNK)
      .replace('#include <roughnessmap_fragment>', FACADE_ROUGHNESS_CHUNK)
      .replace('#include <opaque_fragment>', FACADE_REFLECTION_CHUNK);
    if (look.glass) shader.fragmentShader = `#define CITY_GLASS\n${shader.fragmentShader}`;
  };
  // Both variants share the same onBeforeCompile source; the key keeps their programs apart.
  material.customProgramCacheKey = () => (look.glass ? 'rooftop-city-glass' : 'rooftop-city-facade');
  return material;
}

/* -------------------------------------------------------------------------- */
/* Geometry                                                                    */
/* -------------------------------------------------------------------------- */

/** Unit cube centred on the origin; position + normal only. */
function createUnitBox(): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.deleteAttribute('uv');
  return box;
}

/**
 * Per-mesh view onto the shared unit box that adds the instanced facade-style attribute.
 * The position / normal / index buffers are shared with `base`.
 */
function createFacadeGeometry(base: THREE.BufferGeometry, styles: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(base.getIndex());
  geometry.setAttribute('position', base.getAttribute('position'));
  geometry.setAttribute('normal', base.getAttribute('normal'));
  geometry.setAttribute('aStyle', new THREE.InstancedBufferAttribute(new Float32Array(styles), 4));
  return geometry;
}

/** Unit-height mast: base at y = 0, 1 m diameter, scaled per instance. */
function createMastGeometry(): THREE.BufferGeometry {
  const mast = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1);
  mast.translate(0, 0.5, 0);
  mast.deleteAttribute('uv');
  return mast;
}

/** Rooftop water tank: drum on four legs with a conical lid. Base at y = 0, ~5.5 m tall. */
function createTankGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const drum = new THREE.CylinderGeometry(1.5, 1.5, 3, 14);
  drum.translate(0, 1.6 + 1.5, 0);
  parts.push(drum);
  const lid = new THREE.CylinderGeometry(0, 1.65, 0.9, 14);
  lid.translate(0, 1.6 + 3 + 0.45, 0);
  parts.push(lid);
  for (const [lx, lz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const leg = new THREE.BoxGeometry(0.22, 1.6, 0.22);
    leg.translate(lx * 1.0, 0.8, lz * 1.0);
    parts.push(leg);
  }
  for (const part of parts) part.deleteAttribute('uv');
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

interface RawMesh {
  pos: number[];
  nor: number[];
  idx: number[];
}

/** Appends a quad with outward normal `n`, fixing the winding to match it. */
function pushQuad(m: RawMesh, p: number[][], n: number[]): void {
  const e1x = p[1][0] - p[0][0];
  const e1y = p[1][1] - p[0][1];
  const e1z = p[1][2] - p[0][2];
  const e2x = p[2][0] - p[0][0];
  const e2y = p[2][1] - p[0][1];
  const e2z = p[2][2] - p[0][2];
  const facing = (e1y * e2z - e1z * e2y) * n[0] + (e1z * e2x - e1x * e2z) * n[1] + (e1x * e2y - e1y * e2x) * n[2];
  const base = m.pos.length / 3;
  for (const v of p) {
    m.pos.push(v[0], v[1], v[2]);
    m.nor.push(n[0], n[1], n[2]);
  }
  if (facing >= 0) m.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  else m.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
}

/** Appends a rectangular bar from a to b with a wA x hA cross-section. */
function pushBar(
  m: RawMesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wA: number,
  hA: number,
): void {
  let dx = bx - ax;
  let dy = by - ay;
  let dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  dx /= len;
  dy /= len;
  dz /= len;
  // Up hint: world Y unless the bar is (nearly) vertical.
  const [hx, hy, hz] = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let sx = dy * hz - dz * hy;
  let sy = dz * hx - dx * hz;
  let sz = dx * hy - dy * hx;
  const sl = Math.hypot(sx, sy, sz);
  sx /= sl;
  sy /= sl;
  sz /= sl;
  const ux = sy * dz - sz * dy;
  const uy = sz * dx - sx * dz;
  const uz = sx * dy - sy * dx;
  const corner = (ex: number, ey: number, ez: number, i: number, j: number): number[] => [
    ex + sx * i * wA * 0.5 + ux * j * hA * 0.5,
    ey + sy * i * wA * 0.5 + uy * j * hA * 0.5,
    ez + sz * i * wA * 0.5 + uz * j * hA * 0.5,
  ];
  pushQuad(m, [corner(ax, ay, az, 1, -1), corner(bx, by, bz, 1, -1), corner(bx, by, bz, 1, 1), corner(ax, ay, az, 1, 1)], [sx, sy, sz]);
  pushQuad(m, [corner(ax, ay, az, -1, -1), corner(bx, by, bz, -1, -1), corner(bx, by, bz, -1, 1), corner(ax, ay, az, -1, 1)], [-sx, -sy, -sz]);
  pushQuad(m, [corner(ax, ay, az, -1, 1), corner(bx, by, bz, -1, 1), corner(bx, by, bz, 1, 1), corner(ax, ay, az, 1, 1)], [ux, uy, uz]);
  pushQuad(m, [corner(ax, ay, az, -1, -1), corner(bx, by, bz, -1, -1), corner(bx, by, bz, 1, -1), corner(ax, ay, az, 1, -1)], [-ux, -uy, -uz]);
  pushQuad(m, [corner(bx, by, bz, -1, -1), corner(bx, by, bz, 1, -1), corner(bx, by, bz, 1, 1), corner(bx, by, bz, -1, 1)], [dx, dy, dz]);
  pushQuad(m, [corner(ax, ay, az, -1, -1), corner(ax, ay, az, 1, -1), corner(ax, ay, az, 1, 1), corner(ax, ay, az, -1, 1)], [-dx, -dy, -dz]);
}

/**
 * Red lattice tower crane (like the one in the reference): square lattice mast, slewing
 * cabin, braced jib along +X with trolley and hook, counter-jib with counterweight and an
 * A-frame with pendant ropes. Base at the origin, ~62 m tall, jib 46 m. Members are kept
 * chunky (0.3-0.5 m) so the lattice still reads at a few hundred metres.
 */
function createCraneGeometry(): THREE.BufferGeometry {
  const m: RawMesh = { pos: [], nor: [], idx: [] };
  const mastH = 51;
  const half = 1.5;
  const section = 3;

  // Mast: four legs, a square ring and an X-brace per face every section.
  for (const [lx, lz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    pushBar(m, lx * half, 0, lz * half, lx * half, mastH, lz * half, 0.5, 0.5);
  }
  const ring = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (let y0 = 0, i = 0; y0 < mastH; y0 += section, i++) {
    const y1 = y0 + section;
    for (let f = 0; f < 4; f++) {
      const [ax, az] = ring[f];
      const [bx, bz] = ring[(f + 1) % 4];
      pushBar(m, ax, y1, az, bx, y1, bz, 0.34, 0.34);
      // Alternate the diagonal direction every section for a zig-zag.
      if ((i + f) % 2 === 0) pushBar(m, ax, y0, az, bx, y1, bz, 0.3, 0.3);
      else pushBar(m, bx, y0, bz, ax, y1, az, 0.3, 0.3);
    }
  }

  // Slewing cabin and operator's cab.
  const deck = mastH;
  pushBar(m, -1.8, deck + 1.1, 0, 1.8, deck + 1.1, 0, 3.4, 2.2);
  pushBar(m, 2.0, deck + 1.5, -2.2, 2.0, deck + 3.3, -2.2, 1.8, 1.8);

  // Jib (forward) and counter-jib (backward): triangular truss, apex chord on top.
  const chordY = deck + 2.2;
  const apexY = chordY + 1.7;
  const buildBoom = (from: number, to: number): void => {
    const dir = Math.sign(to - from);
    const step = 3 * dir;
    pushBar(m, from, apexY, 0, to, apexY, 0, 0.4, 0.4);
    pushBar(m, from, chordY, 0.95, to, chordY, 0.95, 0.4, 0.4);
    pushBar(m, from, chordY, -0.95, to, chordY, -0.95, 0.4, 0.4);
    for (let x = from, k = 0; Math.abs(x - to) > 0.01; x += step, k++) {
      const mid = x + step * 0.5;
      const end = x + step;
      const z = k % 2 === 0 ? 0.95 : -0.95;
      pushBar(m, x, chordY, z, mid, apexY, 0, 0.26, 0.26);
      pushBar(m, mid, apexY, 0, end, chordY, -z, 0.26, 0.26);
      pushBar(m, end, chordY, -0.95, end, chordY, 0.95, 0.26, 0.26);
    }
  };
  buildBoom(0, 45);
  buildBoom(0, -15);
  pushBar(m, -14, chordY - 1.4, 0, -11, chordY - 1.4, 0, 3.4, 3.4); // counterweight

  // A-frame and pendant ropes.
  const peak = apexY + 8.5;
  pushBar(m, -1.2, apexY, 0, 0, peak, 0, 0.42, 0.42);
  pushBar(m, 1.2, apexY, 0, 0, peak, 0, 0.42, 0.42);
  pushBar(m, 0, peak, 0, 18, apexY, 0, 0.18, 0.18);
  pushBar(m, 0, peak, 0, 36, apexY, 0, 0.18, 0.18);
  pushBar(m, 0, peak, 0, -13, apexY, 0, 0.18, 0.18);

  // Trolley with hook line and block.
  pushBar(m, 28, chordY - 0.2, 0, 28, chordY - 0.8, 0, 1.6, 1.6);
  pushBar(m, 28, chordY - 0.8, 0, 28, deck - 17, 0, 0.14, 0.14);
  pushBar(m, 28, deck - 17, 0, 28, deck - 18.6, 0, 1.0, 1.0);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(m.nor, 3));
  geometry.setIndex(m.idx);
  return geometry;
}

/* -------------------------------------------------------------------------- */
/* Ground                                                                      */
/* -------------------------------------------------------------------------- */

/** Metres covered by one repeat of the street texture (4 x GRID_PITCH). */
const GROUND_TILE_M = GRID_PITCH * 4;

/**
 * One repeat of the street grid: lot colour, pale sidewalks, asphalt with dashed centre
 * lines and zebra crossings. Streets are centred on multiples of GRID_PITCH, at texture
 * coordinates 0, 0.25, 0.5 and 0.75 (the pattern is symmetric, so flips do not matter).
 */
function createGroundTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('CityGenerator: 2D canvas is not available');
  const px = size / GROUND_TILE_M; // pixels per metre
  const pitch = GRID_PITCH * px;
  const street = STREET_WIDTH * px;
  const sidewalk = 3 * px;

  g.fillStyle = '#e8edf3';
  g.fillRect(0, 0, size, size);

  // Draw each street twice (at k and k + size) so it wraps seamlessly.
  const lines: number[] = [];
  for (let k = 0; k <= 4; k++) lines.push(k * pitch);

  for (const c of lines) {
    g.fillStyle = '#d9e0e9';
    g.fillRect(c - street / 2, 0, street, size);
    g.fillRect(0, c - street / 2, size, street);
  }
  for (const c of lines) {
    g.fillStyle = '#a9b5c5';
    g.fillRect(c - street / 2 + sidewalk, 0, street - 2 * sidewalk, size);
    g.fillRect(0, c - street / 2 + sidewalk, size, street - 2 * sidewalk);
  }
  // Centre dashes (3 m on, 3 m off), skipped inside intersections.
  g.fillStyle = '#f2f5f9';
  const dash = 3 * px;
  for (const c of lines) {
    for (let t = 0; t < size; t += 2 * dash) {
      if (lines.some((o) => t + dash > o - street / 2 && t < o + street / 2)) continue;
      g.fillRect(c - 0.18 * px, t, 0.36 * px, dash);
      g.fillRect(t, c - 0.18 * px, dash, 0.36 * px);
    }
  }
  // Zebra crossings on all four arms of every intersection.
  const stripe = 0.7 * px;
  const crossLen = 3 * px;
  for (const cx of lines) {
    for (const cz of lines) {
      for (let s = -street / 2 + sidewalk + stripe * 0.6; s < street / 2 - sidewalk - stripe * 0.6; s += stripe * 2) {
        for (const side of [-1, 1]) {
          const off = side * (street / 2 + crossLen * 0.05) - (side > 0 ? 0 : crossLen);
          g.fillRect(cx + s, cz + off, stripe, crossLen);
          g.fillRect(cx + off, cz + s, crossLen, stripe);
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                      */
/* -------------------------------------------------------------------------- */

interface Zone {
  rect: Rect;
  topY: number;
  /** `rect` grown by ZONE_MARGIN; no building may overlap it. */
  blocked: Rect;
}

type FacadeStyle = readonly [number, number, number, number];

/** Everything the layout produces, grouped by draw call. */
interface CityData {
  white: InstanceSet;
  glass: InstanceSet;
  flat: InstanceSet;
  tanks: InstanceSet;
  masts: InstanceSet;
  cranes: InstanceSet;
  center: { x: number; z: number };
}

class CityLayout {
  readonly white = new InstanceSet();
  readonly glass = new InstanceSet();
  readonly flat = new InstanceSet();
  readonly tanks = new InstanceSet();
  readonly masts = new InstanceSet();
  readonly cranes = new InstanceSet();

  private readonly rng: () => number;
  private readonly noise: ValueNoise;
  private readonly zones: Zone[];
  /** Used for distance queries; a single point at the centre when there is no route. */
  private readonly routeRects: Rect[];
  private readonly corridors: Rect[] = [];
  private readonly corridorTop: number;
  readonly center: { x: number; z: number };

  constructor(options: CityOptions) {
    this.rng = mulberry32(options.seed ?? 1337);
    this.noise = new ValueNoise(this.rng);
    this.zones = options.exclude.map(({ rect, topY }) => ({
      rect,
      topY,
      blocked: { x0: rect.x0 - ZONE_MARGIN, z0: rect.z0 - ZONE_MARGIN, x1: rect.x1 + ZONE_MARGIN, z1: rect.z1 + ZONE_MARGIN },
    }));

    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (const { rect } of this.zones) {
      minX = Math.min(minX, rect.x0);
      minZ = Math.min(minZ, rect.z0);
      maxX = Math.max(maxX, rect.x1);
      maxZ = Math.max(maxZ, rect.z1);
    }
    const hasRoute = this.zones.length > 0;
    this.center = options.center ?? (hasRoute ? { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 } : { x: 0, z: 0 });
    // Streets run on multiples of GRID_PITCH from the (integer) centre.
    this.center = { x: Math.round(this.center.x), z: Math.round(this.center.z) };
    this.routeRects = hasRoute
      ? this.zones.map((z) => z.rect)
      : [{ x0: this.center.x, z0: this.center.z, x1: this.center.x, z1: this.center.z }];

    // A few low "boulevard" corridors keep long sight-lines open between the towers.
    const c = this.center;
    const side = this.rng() < 0.5 ? -1 : 1;
    const sideX = c.x + side * (170 + this.rng() * 80);
    const crossZ = c.z - side * (300 + this.rng() * 120);
    this.corridors.push(
      { x0: c.x - 50, x1: c.x + 50, z0: c.z - 950, z1: c.z + 800 }, // straight down the route axis
      { x0: sideX - 38, x1: sideX + 38, z0: c.z - 800, z1: c.z + 700 }, // parallel avenue to one side
      { x0: c.x - 850, x1: c.x + 700, z0: crossZ - 44, z1: crossZ + 44 }, // cross street
    );
    this.corridorTop = GROUND_Y + 26 + this.rng() * 30;

    this.layout(hasRoute ? { minX, minZ, maxX, maxZ } : { minX: c.x, minZ: c.z, maxX: c.x, maxZ: c.z });
  }

  data(): CityData {
    return {
      white: this.white,
      glass: this.glass,
      flat: this.flat,
      tanks: this.tanks,
      masts: this.masts,
      cranes: this.cranes,
      center: this.center,
    };
  }

  /* ---------------------------- quadtree of cells --------------------------- */

  private layout(bounds: { minX: number; minZ: number; maxX: number; maxZ: number }): void {
    const root = GRID_PITCH * 4;
    const ox = this.center.x;
    const oz = this.center.z;
    const i0 = Math.floor((bounds.minX - CITY_RADIUS - ox) / root);
    const i1 = Math.ceil((bounds.maxX + CITY_RADIUS - ox) / root);
    const j0 = Math.floor((bounds.minZ - CITY_RADIUS - oz) / root);
    const j1 = Math.ceil((bounds.maxZ + CITY_RADIUS - oz) / root);
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) this.visit(ox + i * root, oz + j * root, root);
    }
  }

  private routeGap(rect: Rect): number {
    let best = Infinity;
    for (const r of this.routeRects) best = Math.min(best, rectGap(rect, r));
    return best;
  }

  /** Finer cells close to the route, coarse cells towards the fog. */
  private visit(x0: number, z0: number, size: number): void {
    const cell: Rect = { x0, z0, x1: x0 + size, z1: z0 + size };
    const gap = this.routeGap(cell);
    if (gap > CITY_RADIUS) return;
    if (size > GRID_PITCH && gap < SUBDIVIDE_DISTANCE[size]) {
      const h = size / 2;
      this.visit(x0, z0, h);
      this.visit(x0 + h, z0, h);
      this.visit(x0, z0 + h, h);
      this.visit(x0 + h, z0 + h, h);
      return;
    }
    this.buildBlock(cell, size > 128 ? 2 : size > GRID_PITCH ? 1 : 0, gap);
  }

  private buildBlock(cell: Rect, level: number, gap: number): void {
    const rng = this.rng;
    // A few empty blocks (plazas) show the street texture between the towers.
    if (gap > 70 && level < 2 && rng() < (level === 0 ? 0.04 : 0.03)) return;
    const inset = STREET_WIDTH / 2;
    const block: Rect = { x0: cell.x0 + inset, z0: cell.z0 + inset, x1: cell.x1 - inset, z1: cell.z1 - inset };
    const lots: Rect[] = [];
    this.subdivide(block, LEVELS[level], lots, 0);
    for (const lot of lots) {
      this.addBuilding(
        { x0: lot.x0 + LOT_GAP, z0: lot.z0 + LOT_GAP, x1: lot.x1 - LOT_GAP, z1: lot.z1 - LOT_GAP },
        level,
      );
    }
  }

  private subdivide(r: Rect, p: LevelParams, out: Rect[], depth: number): void {
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const alongX = w >= d;
    const len = alongX ? w : d;
    const forced = len > p.maxSide;
    const optional = len >= p.minSide * 2 && this.rng() < p.splitChance * Math.pow(0.6, depth);
    if (!forced && !optional) {
      out.push(r);
      return;
    }
    const t = 0.36 + this.rng() * 0.28;
    if (alongX) {
      const cut = r.x0 + w * t;
      this.subdivide({ x0: r.x0, z0: r.z0, x1: cut, z1: r.z1 }, p, out, depth + 1);
      this.subdivide({ x0: cut, z0: r.z0, x1: r.x1, z1: r.z1 }, p, out, depth + 1);
    } else {
      const cut = r.z0 + d * t;
      this.subdivide({ x0: r.x0, z0: r.z0, x1: r.x1, z1: cut }, p, out, depth + 1);
      this.subdivide({ x0: r.x0, z0: cut, x1: r.x1, z1: r.z1 }, p, out, depth + 1);
    }
  }

  /* ------------------------ exclusion / height limits ----------------------- */

  /**
   * Cuts away whatever overlaps a playable footprint, keeping the largest leftover piece.
   * Returns null when nothing usable remains (e.g. the 4-6 m gap between two route roofs
   * stays an open street canyon).
   */
  private clip(lot: Rect): Rect | null {
    let cur = lot;
    for (let pass = 0; pass < 8; pass++) {
      const hit = this.zones.find((z) => overlaps(cur, z.blocked));
      if (!hit) return cur;
      const b = hit.blocked;
      const candidates: Rect[] = [
        { x0: cur.x0, z0: cur.z0, x1: Math.min(cur.x1, b.x0), z1: cur.z1 },
        { x0: Math.max(cur.x0, b.x1), z0: cur.z0, x1: cur.x1, z1: cur.z1 },
        { x0: cur.x0, z0: cur.z0, x1: cur.x1, z1: Math.min(cur.z1, b.z0) },
        { x0: cur.x0, z0: Math.max(cur.z0, b.z1), x1: cur.x1, z1: cur.z1 },
      ];
      let best: Rect | null = null;
      let bestArea = 0;
      for (const c of candidates) {
        const w = c.x1 - c.x0;
        const d = c.z1 - c.z0;
        if (Math.min(w, d) < MIN_LOT_SIDE) continue;
        if (w * d > bestArea) {
          bestArea = w * d;
          best = c;
        }
      }
      if (!best) return null;
      cur = best;
    }
    return null;
  }

  /**
   * Highest allowed roof (including cornice and rooftop clutter) for a lot:
   * - within NEAR_ZONE metres of a route roof: NEAR_DROP below that roof,
   * - beyond, it rises gently with distance so the skyline opens up away from the route.
   */
  private heightCap(lot: Rect): number {
    let cap = Infinity;
    for (const z of this.zones) {
      const g = rectGap(lot, z.rect);
      cap = Math.min(cap, z.topY - NEAR_DROP + Math.max(0, g - NEAR_ZONE) * FAR_RISE_PER_M);
    }
    return cap;
  }

  /* ------------------------------- buildings -------------------------------- */

  private pickWhiteStyle(): FacadeStyle {
    const rng = this.rng;
    const floorH = 3.6 + Math.floor(rng() * 3) * 0.3;
    const r = rng();
    if (r < 0.45) return [floorH, 0.5 + rng() * 0.12, 8 + rng() * 6, 0.9 + rng() * 0.06]; // continuous ribbon windows
    if (r < 0.8) return [floorH, 0.5 + rng() * 0.1, 2.8 + rng() * 0.8, 0.5 + rng() * 0.12]; // punched windows
    return [floorH, 0.94, 2.4 + rng() * 0.8, 0.45 + rng() * 0.12]; // vertical fins
  }

  private pickGlassStyle(): FacadeStyle {
    const rng = this.rng;
    const banded = rng() < 0.45; // darker spandrel band between floors
    return [3.8 + rng() * 0.4, banded ? 0.68 + rng() * 0.06 : 0.86 + rng() * 0.05, 1.6 + rng() * 1.4, 0.93 + rng() * 0.04];
  }

  private addBuilding(raw: Rect, level: number): void {
    const rng = this.rng;
    const lot = this.clip(raw);
    if (!lot) return;
    const w = lot.x1 - lot.x0;
    const d = lot.z1 - lot.z0;
    if (Math.min(w, d) < MIN_LOT_SIDE) return;
    const cx = (lot.x0 + lot.x1) / 2;
    const cz = (lot.z0 + lot.z1) / 2;

    const gap = this.routeGap(lot);
    let cap = this.heightCap(lot);
    const inCorridor = this.corridors.some((c) => overlaps(lot, c));
    if (inCorridor) cap = Math.min(cap, this.corridorTop);

    // Desired height above street: low mid-rises near the route, taller towers further out,
    // clustered into "districts" by low-frequency noise.
    const t = smoothstep(30, 900, gap);
    const district = clamp01(0.62 * this.noise.sample(cx / 420, cz / 420) + 0.38 * this.noise.sample(cx / 170 + 17, cz / 170 + 31));
    const towerChance = (0.02 + 0.2 * t) * (0.4 + 1.5 * district);
    const tower = !inCorridor && Math.min(w, d) >= 26 && rng() < towerChance;
    let desiredH: number;
    if (tower) {
      desiredH = lerp(130, lerp(190, 340, t), Math.pow(rng(), 1.2));
    } else {
      const lo = lerp(18, 36, t);
      const hi = lerp(95, 175, t) + (district - 0.5) * 40;
      desiredH = lo + (hi - lo) * Math.pow(rng(), lerp(1.2, 1.7, t));
    }

    const glass = rng() < 0.16 + 0.52 * smoothstep(40, 170, desiredH);
    const style = glass ? this.pickGlassStyle() : this.pickWhiteStyle();
    const floorH = style[0];
    const maxTop = Math.min(cap - 1.2, MAX_TOP_Y);
    const floors = Math.min(Math.floor((GROUND_Y + desiredH - BASE_Y) / floorH), Math.floor((maxTop - BASE_Y) / floorH));
    if (floors < 3) return;

    const set = glass ? this.glass : this.white;
    const tint = glass ? GLASS_COLORS[Math.floor(rng() * GLASS_COLORS.length)] : WALL_COLORS[Math.floor(rng() * WALL_COLORS.length)];
    const brightness = glass ? 0.85 + rng() * 0.3 : 0.93 + rng() * 0.07;

    // Stepped towers: a full-footprint base with one or two set-back tiers on top.
    let top = BASE_Y;
    let roof: Rect = lot;
    if (floors >= 28 && Math.min(w, d) >= 34 && rng() < 0.5) {
      let remaining = floors;
      let y = BASE_Y;
      let tierRect = lot;
      const tiers = rng() < 0.45 ? 3 : 2;
      for (let i = 0; i < tiers; i++) {
        const last = i === tiers - 1;
        const tierFloors = last ? remaining : Math.max(4, Math.round(remaining * (0.5 + rng() * 0.2)));
        const y1 = y + tierFloors * floorH;
        set.addBox(tierRect.x0, y, tierRect.z0, tierRect.x1, y1, tierRect.z1, tint, brightness, style);
        remaining -= tierFloors;
        y = y1;
        roof = tierRect;
        if (last) break;
        const tw = tierRect.x1 - tierRect.x0;
        const td = tierRect.z1 - tierRect.z0;
        const nw = tw * (0.6 + rng() * 0.25);
        const nd = td * (0.6 + rng() * 0.25);
        const nx = tierRect.x0 + (tw - nw) * (0.2 + rng() * 0.6);
        const nz = tierRect.z0 + (td - nd) * (0.2 + rng() * 0.6);
        tierRect = { x0: nx, z0: nz, x1: nx + nw, z1: nz + nd };
      }
      top = y;
    } else {
      top = BASE_Y + floors * floorH;
      set.addBox(lot.x0, BASE_Y, lot.z0, lot.x1, top, lot.z1, tint, brightness, style);
    }

    this.decorate(roof, top, cap - top - 1.2, { level, gap, floors, floorH, glass, tower, w, d });
  }

  /** Cornice, accent band, rooftop clutter and (rarely) a crane. `room` = headroom below the height cap. */
  private decorate(
    roof: Rect,
    top: number,
    room: number,
    info: { level: number; gap: number; floors: number; floorH: number; glass: boolean; tower: boolean; w: number; d: number },
  ): void {
    const rng = this.rng;
    const { level, gap, floors, floorH, glass, tower } = info;
    const w = roof.x1 - roof.x0;
    const d = roof.z1 - roof.z0;
    const flat = this.flat;

    // Thick white cornice slab, the clean "Mirror's Edge" roof edge.
    if (level < 2 && !glass && rng() < 0.6) {
      flat.addBox(roof.x0 - 0.5, top - 0.15, roof.z0 - 0.5, roof.x1 + 0.5, top + 0.85, roof.z1 + 0.5, CORNICE_COLOR, 0.97 + rng() * 0.03);
    }

    // Saturated red / orange band wrapped around a mid-rise.
    if (level < 2 && !glass && floors >= 4 && rng() < 0.12) {
      const color = rng() < 0.65 ? RED_COLORS[Math.floor(rng() * RED_COLORS.length)] : ORANGE_COLORS[Math.floor(rng() * ORANGE_COLORS.length)];
      const bandH = floorH * (0.5 + rng() * 0.5);
      const y0 = BASE_Y + Math.floor(floors * (0.45 + rng() * 0.4)) * floorH;
      flat.addBox(roof.x0 - 0.35, y0, roof.z0 - 0.35, roof.x1 + 0.35, y0 + bandH, roof.z1 + 0.35, color, 1);
    }

    // Tall mast / antenna on towers anywhere, and on some mid-rises.
    const mastH = tower ? 14 + rng() * 34 : 6 + rng() * 16;
    if (rng() < (tower ? 0.55 : 0.18) && room >= mastH) {
      const thick = tower ? 0.5 + rng() * 0.5 : 0.25 + rng() * 0.25;
      this.masts.add(
        roof.x0 + w * (0.25 + rng() * 0.5),
        top,
        roof.z0 + d * (0.25 + rng() * 0.5),
        thick,
        mastH,
        thick,
        0,
        rng() < 0.2 ? RED_COLORS[0] : CLUTTER_COLORS[Math.floor(rng() * CLUTTER_COLORS.length)],
      );
    }

    if (gap > 650 || w < 8 || d < 8) return;

    // Stair / elevator penthouse (occasionally in accent red).
    if (w >= 14 && d >= 14 && room >= 4.5 && rng() < 0.45) {
      const pw = 5 + rng() * 4;
      const pd = 5 + rng() * 4;
      const ph = 2.8 + rng() * 1.4;
      const x0 = roof.x0 + 2 + rng() * Math.max(0, w - pw - 4);
      const z0 = roof.z0 + 2 + rng() * Math.max(0, d - pd - 4);
      const accent = rng() < 0.12;
      const color = accent ? (rng() < 0.6 ? RED_COLORS[0] : ORANGE_COLORS[0]) : CORNICE_COLOR;
      flat.addBox(x0, top, z0, x0 + pw, top + ph, z0 + pd, color, accent ? 1 : 0.95);
    }

    // Air-conditioning boxes.
    const acCount = Math.min(6, Math.floor(rng() * (1 + (w * d) / 450)));
    for (let i = 0; i < acCount; i++) {
      const aw = 1.8 + rng() * 1.8;
      const ad = 1.2 + rng() * 1.2;
      const ah = 1.1 + rng() * 0.9;
      if (room < ah || w < aw + 4 || d < ad + 4) continue;
      const x0 = roof.x0 + 1.5 + rng() * (w - aw - 3);
      const z0 = roof.z0 + 1.5 + rng() * (d - ad - 3);
      flat.addBox(x0, top, z0, x0 + aw, top + ah, z0 + ad, CLUTTER_COLORS[Math.floor(rng() * CLUTTER_COLORS.length)], 0.92 + rng() * 0.08);
    }

    // Water tank.
    if (!glass && room >= 6 && w >= 10 && d >= 10 && rng() < 0.16) {
      const s = 0.8 + rng() * 0.6;
      this.tanks.add(
        roof.x0 + 3 + rng() * (w - 6),
        top,
        roof.z0 + 3 + rng() * (d - 6),
        s,
        s,
        s,
        rng() * Math.PI,
        CLUTTER_COLORS[Math.floor(rng() * CLUTTER_COLORS.length)],
      );
    }

    // Billboard on the roof edge (orange / blue / red, like the references).
    if (level < 2 && !glass && w >= 16 && room >= 6 && rng() < 0.05) {
      const bw = 8 + rng() * 5;
      const bh = 3 + rng() * 1.6;
      const r = rng();
      const color = r < 0.5 ? ORANGE_COLORS[0] : r < 0.8 ? BLUE_SIGN : RED_COLORS[0];
      const x = roof.x0 + bw / 2 + 1 + rng() * (w - bw - 2);
      flat.addBox(x - bw / 2, top + 1.2, roof.z1 - 1.8, x + bw / 2, top + 1.2 + bh, roof.z1 - 1.3, color, 1);
      flat.addBox(x - bw / 2 + 0.6, top, roof.z1 - 1.7, x - bw / 2 + 0.9, top + 1.2, roof.z1 - 1.4, CLUTTER_COLORS[1]);
      flat.addBox(x + bw / 2 - 0.9, top, roof.z1 - 1.7, x + bw / 2 - 0.6, top + 1.2, roof.z1 - 1.4, CLUTTER_COLORS[1]);
    }

    // Red lattice tower crane on a few mid-distance roofs.
    if (
      this.cranes.count < MAX_CRANES &&
      gap > 110 &&
      gap < 800 &&
      top - GROUND_Y > 50 &&
      Math.min(w, d) >= 20 &&
      rng() < 0.02
    ) {
      const s = 0.9 + rng() * 0.5;
      this.cranes.add(
        roof.x0 + w * (0.35 + rng() * 0.3),
        top,
        roof.z0 + d * (0.35 + rng() * 0.3),
        s,
        s,
        s,
        rng() * Math.PI * 2,
        CRANE_COLORS[Math.floor(rng() * CRANE_COLORS.length)],
      );
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Assembly                                                                    */
/* -------------------------------------------------------------------------- */

function buildInstancedMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  set: InstanceSet,
  bounds: THREE.Sphere,
  name: string,
): THREE.InstancedMesh | null {
  if (set.count === 0) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, set.count);
  mesh.name = name;
  (mesh.instanceMatrix.array as Float32Array).set(set.matrices);
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(set.colors), 3);
  mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
  // The whole city is one big sphere around the route; the camera is always inside it.
  mesh.boundingSphere = bounds.clone();
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

export function createCity(scene: THREE.Scene, options: CityOptions): City {
  const layout = new CityLayout(options);
  const data = layout.data();
  const { center } = data;

  // Bounding sphere for culling: city radius around the route bounds, plus tower height.
  const sphere = new THREE.Sphere(new THREE.Vector3(center.x, (GROUND_Y + MAX_TOP_Y) / 2, center.z), 0);
  {
    let extent = CITY_RADIUS;
    for (const { rect } of options.exclude) {
      extent = Math.max(extent, CITY_RADIUS + Math.hypot(rect.x0 - center.x, rect.z0 - center.z), CITY_RADIUS + Math.hypot(rect.x1 - center.x, rect.z1 - center.z));
    }
    sphere.radius = Math.hypot(extent * 1.42, (MAX_TOP_Y - GROUND_Y) / 2);
  }

  const group = new THREE.Group();
  group.name = 'city';
  group.matrixAutoUpdate = false;

  const disposables: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(resource: T): T => {
    disposables.push(resource);
    return resource;
  };
  const add = (mesh: THREE.Object3D | null): void => {
    if (mesh) group.add(mesh);
  };

  const unitBox = own(createUnitBox());

  const whiteMaterial = own(
    createFacadeMaterial({ glass: false, roughness: 0.88, windowRoughness: 0.35, reflect: 0.3, windowColor: 0x35557a, sill: 0.55 }),
  );
  const glassMaterial = own(
    createFacadeMaterial({ glass: true, roughness: 0.55, windowRoughness: 0.14, reflect: 0.62, windowColor: 0x6f8fb4, sill: 0.5 }),
  );
  const flatMaterial = own(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const craneMaterial = own(new THREE.MeshLambertMaterial({ color: 0xffffff }));

  add(buildInstancedMesh(own(createFacadeGeometry(unitBox, data.white.styles)), whiteMaterial, data.white, sphere, 'city-midrise'));
  add(buildInstancedMesh(own(createFacadeGeometry(unitBox, data.glass.styles)), glassMaterial, data.glass, sphere, 'city-glass'));
  add(buildInstancedMesh(unitBox, flatMaterial, data.flat, sphere, 'city-clutter'));
  add(buildInstancedMesh(own(createTankGeometry()), flatMaterial, data.tanks, sphere, 'city-tanks'));
  add(buildInstancedMesh(own(createMastGeometry()), flatMaterial, data.masts, sphere, 'city-masts'));
  add(buildInstancedMesh(own(createCraneGeometry()), craneMaterial, data.cranes, sphere, 'city-cranes'));

  // Ground: street grid texture, aligned with the cell grid (streets at centre + k * GRID_PITCH).
  const groundSize = 5600;
  const texture = own(createGroundTexture());
  const repeat = groundSize / GROUND_TILE_M;
  texture.repeat.set(repeat, repeat);
  // Plane is centred on the grid origin, so only the half-size phase has to be cancelled.
  const phase = (((-0.5 * repeat) % 0.25) + 0.25) % 0.25;
  texture.offset.set(phase, phase);
  const groundGeometry = own(new THREE.PlaneGeometry(groundSize, groundSize, 1, 1));
  groundGeometry.rotateX(-Math.PI / 2);
  const groundMaterial = own(new THREE.MeshLambertMaterial({ map: texture, color: 0xb8c6da }));
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.name = 'city-ground';
  ground.position.set(center.x, GROUND_Y, center.z);
  ground.castShadow = false;
  ground.receiveShadow = false;
  // Drawn after the buildings so early-z rejects every hidden ground fragment.
  ground.renderOrder = 1;
  ground.matrixAutoUpdate = false;
  ground.updateMatrix();
  group.add(ground);

  group.updateMatrix();
  scene.add(group);

  let disposed = false;
  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const child of group.children) {
        if (child instanceof THREE.InstancedMesh) child.dispose();
      }
      group.clear();
      for (const resource of disposables) resource.dispose();
    },
  };
}
