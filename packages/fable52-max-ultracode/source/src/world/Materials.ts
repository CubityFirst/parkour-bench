/**
 * The material library: every surface of the world is drawn with one of the materials below.
 *
 * HOW TO GET IT
 *   const materials = acquireMaterials();   // in your constructor
 *   releaseMaterials();                     // once, in your dispose()
 * The library is shared and reference counted: it is created by the first caller and frees every
 * material, texture and geometry it made when the last caller releases it. Never dispose one of
 * its materials yourself.
 *
 * WHAT EVERY MATERIAL DOES FOR YOU
 *   - Matte daylight shading from the sun and the sky fill, with the sun's shadow map.
 *   - Distance fog plus height haze: surfaces dissolve into the haze colour with depth below the
 *     course. Call `setHazeTop(level.lowestDeckY)` once the course is known.
 *   - Shadows with a clean soft edge that fade out toward the edge of the shadow map, so they
 *     never pop.
 *   - Patterns are procedural and mapped in WORLD SPACE (metres). Geometry needs positions and
 *     normals, never UVs (labels and contact shadows excepted), and boxes merged into one mesh
 *     line up with the 1.2 m module grid by themselves.
 *
 * WHICH MATERIAL FOR WHAT
 *   deck          a roof deck or slab: celadon pavers on faces that look up, a Bone Light edge
 *                 on the sides, a Slate Teal underside. Any geometry.
 *   facade        building boxes and walls made with `createFacadeBoxGeometry` (merged course
 *                 geometry) or `createTowerField` (instanced city). Draws the COMB, GRID, SHEET or
 *                 BLANK pattern, the crown band, the coping with its shadow gap and the roof, per
 *                 box. Needs the attributes those helpers write; nothing else may use it.
 *   glass         bottle-green mirror glass on any geometry (screens, skylights).
 *   bone          plain wall colour.           boneLight   copings, plinths, plain blocks.
 *   plant         sage rooftop plant.          plantLouvre the same with louvre blades.
 *   ink           thin dark linework.          matte(c)    any other palette colour, solid.
 *   signal        Service Magenta enamel.      routeWhite  the marks on it, as solid pieces.
 *   signalPaint, routeWhitePaint, deckPaint, wallPaint, recess, paint(c)
 *                 flat shapes that lie on a surface or sit a centimetre or two proud of it:
 *                 route paint and marks, the city's tone-on-tone paint, Slate Teal fan wells
 *                 and shadow gaps. Drawn with a depth offset so they never z-fight. Use a quad,
 *                 ring or disc, or a thin slab lying ON the surface; never a box that wraps
 *                 round or sinks into another solid (its hidden faces would show through at
 *                 glancing angles). Paint meshes should not cast shadows.
 *   contactShadow soft dark decal on the deck around the foot of a prop; build its mesh with
 *                 `createContactShadowGeometry`.
 *   label(text)   lettering with the skip cut through it: returns the material and the size of
 *                 the quad it belongs on (which needs UVs 0..1 across it).
 * Every material is created once and shared, so everything drawn with the same one can be merged
 * into a single mesh. `matte`, `paint` and `label` hand back the same material when asked again.
 *
 * SHARED STATE, EACH SET IN ONE PLACE
 *   setHazeTop(y)          where the height haze begins: the course renderer, once.
 *   setSunDirection(dir)   the sun for everything the shaders paint themselves (the glint on
 *                          glass, the reveal shadows of facades): the Environment.
 *   setShadowMap(layout)   how the sun's shadow map is laid out: the Environment.
 * The Environment owns the sun and keeps the last two up to date, so a scene needs one for its
 * shadows to be right. Without it the materials still draw, with a plain filtered shadow lookup.
 *
 * WHAT THIS FILE EXPORTS
 *   acquireMaterials(), releaseMaterials()    the shared library and its reference count
 *   Materials                                 the library itself: the materials above, matte(),
 *                                             paint(), label(), createTowerField(), the setters
 *   createFacadeBoxGeometry(box, options)     one world-space box for `facade`; merge many
 *   TowerField                                instanced boxes for `facade`: add(), set(),
 *                                             commit(), mesh, count, capacity
 *   createContactShadowGeometry(...)          the decal mesh for `contactShadow`
 *   FacadePattern, FacadeRoof, FacadeCoping, FacadeSide, FacadeStyle, FacadeBoxOptions,
 *   TowerOptions, ShadowMapLayout, LabelTone, LabelSpec, Label    the types they take and return
 *
 * SHADOW RULES FOR MESHES
 *   - Set `castShadow` only on things at least 0.12 m thick; thinner linework does not cast.
 *   - Everything opaque should `receiveShadow`.
 *   - That is all. Casters may be open shapes (leave out the faces nobody can see), may stand
 *     on, against or inside one another, and need no shadow settings of their own.
 *   - The shadow map is laid out for a city of upright boxes whose walls look north, south,
 *     east and west: the shadows of their edges are perfectly straight. An edge at any other
 *     angle (the rim of a round tank) casts a shadow with faint steps in it, seen from close by.
 *
 * Colours and dimensions come from core/Palette. Custom shading is written into
 * MeshLambertMaterial through `onBeforeCompile`, so three's own lights, shadows, instancing and
 * fog settings keep working.
 */
import * as THREE from 'three';
import type { AABB } from '../core/math';
import { LOOK, PALETTE } from '../core/Palette';
import { SKY_GLSL, glslDisplay, glslLinear } from './Sky';
import { createContactShadowTexture, createLabelTexture, type LabelOptions } from './Textures';

// ------------------------------------------------------------------ public types

/** The four facade patterns of the architecture kit. */
export type FacadePattern = 'comb' | 'grid' | 'sheet' | 'blank';

/**
 * What the top face of a facade box is.
 *  deck    roof deck to the very edge (course roofs, whose parapets are separate solids)
 *  rimmed  roof deck inside a painted Bone Light parapet (background towers)
 *  cap     plain Bone Light (wall heads, parapets, small structures)
 *  none    no top face at all
 */
export type FacadeRoof = 'deck' | 'rimmed' | 'cap' | 'none';

/**
 * How the walls of a facade box end at the top.
 *  full   a Bone Light cap over a recessed Slate Teal shadow gap (buildings)
 *  line   the same cap over a thin shadow line (parapets and other low walls)
 *  none   nothing: the wall runs to its top edge
 */
export type FacadeCoping = 'full' | 'line' | 'none';

export interface FacadeStyle {
  /** Default 'blank'. */
  pattern?: FacadePattern;
  /** 0..1, varies which blinds are down and how each glass pane tilts. Default 0. */
  seed?: number;
  /** Multiplied into the wall colour. Stay between hue 40 and 225 degrees. Default white. */
  tint?: THREE.ColorRepresentation;
  /**
   * Height in metres of the blank Bone Light band at the top of the box, above which no pattern
   * is drawn. Default one storey; 0 for none.
   */
  crown?: number;
  /** Default 'full'. */
  coping?: FacadeCoping;
  /** Default 'deck'. */
  roof?: FacadeRoof;
}

/** A wall of a box, named by the way it looks: north is -Z, east is +X. */
export type FacadeSide = 'n' | 's' | 'e' | 'w';

export interface FacadeBoxOptions extends FacadeStyle {
  /**
   * Darken the lowest 0.5 m of walls that stand on a deck: `true` for a box with a deck all
   * round it (a stair core, a plant room), or just the sides that have one (a parapet stands on
   * the deck with its inner side only). Not for building shafts, whose feet are lost in the
   * haze. Default false.
   */
  baseBand?: boolean | readonly FacadeSide[];
  /** Add the underside, for a box that can be seen from below. Default false. */
  bottom?: boolean;
}

export interface TowerOptions extends FacadeStyle {
  /** Centre of the footprint. */
  x: number;
  z: number;
  /** Height of the roof. */
  top: number;
  /** Size along X and along Z. */
  width: number;
  depth: number;
  /** How far the shaft reaches below the roof; make it end inside the haze. */
  height: number;
}

/** The sun's shadow map as the materials need to know it (see `Materials.setShadowMap`). */
export interface ShadowMapLayout {
  /** What the map covers on the ground, from west to east and from south to north, in metres. */
  spanEast: number;
  spanNorth: number;
  /** Length of the shadow camera's depth range, in metres. */
  depth: number;
  /** Shadows fade out between these distances from the centre of the map (0) to its edge (1). */
  fadeStart: number;
  fadeEnd: number;
  /** Filter sixteen texels instead of nine: a softer, smoother edge for fine maps, at nearly twice the cost. */
  wide: boolean;
}

export type LabelTone = 'signal' | 'routeWhite' | 'deckPaint' | 'wallPaint' | 'ink';

export interface LabelSpec extends LabelOptions {
  /** Colour of the lettering. Default 'routeWhite'. */
  tone?: LabelTone;
}

export interface Label {
  /** Paints the lettering on a quad with UVs 0..1. Transparent, with a depth offset. */
  material: THREE.Material;
  /** Size of that quad for a cap height of 1: multiply both by the cap height in metres. */
  width: number;
  height: number;
}

// ------------------------------------------------------------------ dimensions of the kit

const MODULE = LOOK.module;
const STOREY = LOOK.storey;

/** GLSL float literal. */
function f(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

/** Pattern ids as written into the `facadeStyle` attribute. */
const PATTERN_ID: Readonly<Record<FacadePattern, number>> = { comb: 0, grid: 1, sheet: 2, blank: 3 };
const COPING_ID: Readonly<Record<FacadeCoping, number>> = { none: 0, line: 1, full: 2 };
/** Roof ids as written into the `facadeStyle` attribute ('none' has no face to carry one). */
const ROOF_ID: Readonly<Record<Exclude<FacadeRoof, 'none'>, number>> = { deck: 0, rimmed: 1, cap: 2 };

/** Marks a facade box as having no deck at its foot (see FacadeBoxOptions.baseBand). */
const NO_BASE = 1e4;

/** The wall colour as it is. */
const NO_TINT = new THREE.Color(1, 1, 1);

// ------------------------------------------------------------------ shader source

const VERTEX_PARS = /* glsl */ `
varying vec3 vLookWorld;
#ifdef LOOK_FACADE
  attribute vec4 facadeEdge;
  attribute vec4 facadeStyle;
  attribute vec3 facadeTint;
  varying vec4 vLookEdge;
  flat varying vec4 vLookStyle;
  flat varying vec3 vLookTint;
#endif
`;

const VERTEX_MAIN = /* glsl */ `
vec4 lookWorld = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  lookWorld = batchingMatrix * lookWorld;
#endif
#ifdef USE_INSTANCING
  lookWorld = instanceMatrix * lookWorld;
#endif
vLookWorld = ( modelMatrix * lookWorld ).xyz;
#ifdef LOOK_FACADE
  // Edge distances are authored in the box's own units. Scaling them by the box's world size
  // lets one unit box serve every instanced tower, and leaves merged world-space boxes alone.
  mat4 lookBox = modelMatrix;
  #ifdef USE_INSTANCING
    lookBox = modelMatrix * instanceMatrix;
  #endif
  vec3 lookSize = vec3( length( lookBox[ 0 ].xyz ), length( lookBox[ 1 ].xyz ), length( lookBox[ 2 ].xyz ) );
  float lookAcross = abs( normal.x ) > 0.5 ? lookSize.z : lookSize.x;
  vLookEdge = abs( normal.y ) > 0.5
    ? facadeEdge * vec4( lookSize.x, lookSize.x, lookSize.z, lookSize.z )
    : facadeEdge * vec4( lookAcross, lookAcross, lookSize.y, lookSize.y );
  vLookStyle = facadeStyle;
  vLookTint = facadeTint;
#endif
`;

/** Declarations shared by every look material: atmosphere, the shadow fade, filtered patterns. */
const FRAGMENT_PARS_COMMON = /* glsl */ `
varying vec3 vLookWorld;
uniform vec3 uLookSun;
uniform vec2 uLookHaze;
uniform vec2 uLookShadowFade;
uniform vec4 uLookShadowMap;
uniform vec4 uLookShadowCorner;

const vec3 LOOK_SUN_DISC_D = ${glslDisplay(PALETTE.sunDisc)};
const vec3 LOOK_RECESS_D = ${glslDisplay(PALETTE.recess)};
const vec3 LOOK_INK_D = ${glslDisplay(PALETTE.ink)};

// World-space normal of the surface as it is shaded, set at the start of shading.
vec3 gLookNormal = vec3( 0.0, 1.0, 0.0 );
// World-space normal of the flat face being drawn (round things are shaded smooth, but drawn
// in flat faces, and it is the flat face that is in the shadow map).
vec3 gLookFace = vec3( 0.0, 1.0, 0.0 );
// Share of sunlight reaching this fragment, written by the shadow lookup.
float gLookSunVisibility = 1.0;

#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0

  #if defined( SHADOWMAP_TYPE_PCF )

    // A face this close to edge-on to the sun is treated as if it were this much turned to it.
    const float LOOK_SHADOW_GRAZING = 0.05;
    // The map is trusted to this fraction of a texel along the slope of a face.
    const float LOOK_SHADOW_ROUNDING = 1.0 / 32.0;

    // The sun's shadow, in place of three's own lookup. The map holds whatever is nearest the
    // sun in each texel, and for a sunlit surface that is the surface itself: it is tested
    // against its own picture. An ordinary lookup has to push the test back by enough to cover
    // the tilt of the surface across the filter, and that is what makes shadows come loose from
    // their casters and lets light in at the foot of walls. This one knows the plane of the
    // face it is shading, so for every texel it compares the map with the depth of THAT PLANE
    // at THAT TEXEL, which is exact. What it still allows for:
    //  - rounding in the map, which grows with the slope of the face to the sun;
    //  - inside corners. There the plane runs on underneath the surface it meets (the deck goes
    //    on under a wall that stands on it), and that surface would count as a caster and draw
    //    a dark line along the foot of every sunlit wall. No such surface can stand nearer the
    //    sun than a level or an upright plane through the very point being shaded, so a texel
    //    only counts as shadowed by something nearer than those planes too.
    // The texels round the point are weighted with a B-spline, which gives one smooth edge
    // with no noise in it: nine texels under a quadratic one, or sixteen under a cubic one for
    // a softer edge (LOOK_SHADOW_WIDE). Toward the edge of the map the shadow fades out,
    // because the map follows the viewer and shadows would otherwise pop at its border.
    float lookSunShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 at = shadowCoord.xyz / shadowCoord.w;
      vec2 fromCentre = abs( at.xy - 0.5 ) * 2.0;
      float toEdge = max( fromCentre.x, fromCentre.y );
      float lit = 1.0;
      if ( toEdge < 1.0 && at.z <= 1.0 ) {
        float facing = dot( gLookFace, uLookSun );
        // A face turned from the sun is in its own shadow.
        lit = 0.0;
        if ( facing > 0.0 ) {
          // Depth of the plane per unit of shadow-map uv. The map is laid out on the ground,
          // u east and v north (see Environment), which is what this relies on.
          vec2 slope = uLookShadowMap.xy + vec2( gLookFace.x, - gLookFace.z ) * uLookShadowMap.zw / max( facing, LOOK_SHADOW_GRAZING );
          float slack = shadowBias - LOOK_SHADOW_ROUNDING * ( abs( slope.x ) + abs( slope.y ) ) / shadowMapSize.x;
          // In texels, with texel centres on the whole numbers.
          vec2 texel = at.xy * shadowMapSize - 0.5;
          #ifdef LOOK_SHADOW_WIDE
            vec2 first = floor( texel ) - 1.0;
            vec2 t = texel - first - 1.0;
            vec2 weights[ 4 ] = vec2[ 4 ](
              ( 1.0 - t ) * ( 1.0 - t ) * ( 1.0 - t ) / 6.0,
              ( 4.0 - 6.0 * t * t + 3.0 * t * t * t ) / 6.0,
              ( 1.0 + 3.0 * t + 3.0 * t * t - 3.0 * t * t * t ) / 6.0,
              t * t * t / 6.0 );
          #else
            vec2 first = floor( texel + 0.5 ) - 1.0;
            vec2 t = texel - first - 1.0;
            vec2 weights[ 3 ] = vec2[ 3 ]( 0.5 * ( 0.5 - t ) * ( 0.5 - t ), 0.75 - t * t, 0.5 * ( 0.5 + t ) * ( 0.5 + t ) );
          #endif
          for ( int j = 0; j < weights.length(); j ++ ) {
            for ( int i = 0; i < weights.length(); i ++ ) {
              // Sampled at the exact centre of a texel, the hardware compares that texel alone.
              vec2 uv = ( first + vec2( float( i ), float( j ) ) + 0.5 ) / shadowMapSize;
              vec2 away = uv - at.xy;
              // The nearest to the sun of: the face, and the three planes of an inside corner.
              float reach = min(
                min( dot( away, slope ), dot( away, uLookShadowMap.xy ) ),
                min( dot( away, uLookShadowCorner.xy ), dot( away, uLookShadowCorner.zw ) ) );
              lit += weights[ i ].x * weights[ j ].y * texture( shadowMap, vec3( uv, at.z + reach + slack ) );
            }
          }
        }
        lit = mix( lit, 1.0, smoothstep( uLookShadowFade.x, uLookShadowFade.y, toEdge ) );
      }
      lit = mix( 1.0, lit, shadowIntensity );
      gLookSunVisibility = lit;
      return lit;
    }

  #else

    // The lookup above is written for the PCF shadow map, which is what RenderPipeline sets.
    // Under any other type the materials still compile, with three's own lookup.
    #define lookSunShadow getShadow

  #endif

#endif

// How every surface of this world takes the fill light.
//  - Each compass side takes it a little differently: north and west faces a touch more, south
//    and east faces a touch less. Lit by an even sky alone, the two shaded sides of a block
//    would be exactly the same tone and the corner between them would vanish.
//  - Route magenta takes it without its blue cast (all three channels levelled to the weakest),
//    because a blue fill would drag magenta toward violet in the shade.
const float LOOK_FILL_TURN = 0.06;

void RE_IndirectDiffuse_Look( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 fill = irradiance * ( 1.0 - LOOK_FILL_TURN * ( gLookNormal.x + gLookNormal.z ) );
  #ifdef LOOK_SIGNAL
    fill = vec3( min( fill.r, min( fill.g, fill.b ) ) );
  #endif
  reflectedLight.indirectDiffuse += fill * BRDF_Lambert( material.diffuseColor );
}
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse RE_IndirectDiffuse_Look

float lookHash( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}

// The filters below take w, the width of the pixel's footprint along the pattern (from fwidth),
// and return how much of that footprint the shape covers. Patterns built from them are sharp
// up close and settle to their mean tone far away instead of shimmering.

// A step from 0 to 1 at the edge.
float lookStep( float x, float edge, float w ) {
  return clamp( ( x - edge ) / w + 0.5, 0.0, 1.0 );
}

// The band a..b.
float lookBand( float x, float a, float b, float w ) {
  return clamp( ( min( x + 0.5 * w, b ) - max( x - 0.5 * w, a ) ) / w, 0.0, 1.0 );
}

// The band a..b repeated every period (0 <= a < b <= period).
float lookPulse( float x, float w, float period, float a, float b ) {
  float lo = x - 0.5 * w;
  lo -= floor( lo / period ) * period;
  float hi = lo + w;
  float cells = floor( hi / period );
  float filled = cells * ( b - a ) + clamp( hi - cells * period - a, 0.0, b - a ) - clamp( lo - a, 0.0, b - a );
  return filled / w;
}

// 0 while a pattern of this period is well resolved, 1 from the point where one period is two
// pixels wide, the finest stripe a pixel grid can hold. A box filter alone leaves ripples near
// that limit, which show up as moire; mixing toward the pattern's mean tone with this removes them.
float lookCalm( float w, float period ) {
  return smoothstep( 0.25, 0.5, w / period );
}
`;

/** Display-space colours laid over the lit, tone-mapped result (glass, window slots, recesses). */
const FRAGMENT_PARS_PRINT = /* glsl */ `
// The print layer: display colours that must appear on screen as authored. Dark and saturated
// tones would be crushed toward black by the tone mapper, so they are composited after it.
// rgb is premultiplied by the coverage in a.
vec4 gLookPrint = vec4( 0.0 );
// x: share of the printed area the sun can reach; y: how much it responds to light at all
// (1 matte, 0 self-coloured like a mirror). Both premultiplied by coverage.
vec2 gLookPrintLight = vec2( 0.0 );
float gLookGlint = 0.0;

// Printed surfaces in shade keep this share of their colour.
const float LOOK_PRINT_SHADE = 0.74;

void lookPrintOver( vec3 color, float coverage, float sunShare, float response ) {
  gLookPrint = vec4( color * coverage, coverage ) + gLookPrint * ( 1.0 - coverage );
  gLookPrintLight = vec2( sunShare, response ) * coverage + gLookPrintLight * ( 1.0 - coverage );
}
`;

const FRAGMENT_PARS_DECK = /* glsl */ `
const vec3 LOOK_DECK = ${glslLinear(PALETTE.deck)};
const vec3 LOOK_DECK_MARK = ${glslLinear(PALETTE.deckMark)};
const vec3 LOOK_BONE_LIGHT = ${glslLinear(PALETTE.boneLight)};
const float LOOK_PAVER = ${f(2 * MODULE)};
const float LOOK_PAVER_JOINT = 0.03;
const float LOOK_CROSS_GRID = ${f(8 * MODULE)};
const float LOOK_CROSS_ARM = 0.9;
const float LOOK_CROSS_STROKE = 0.06;

// Albedo of a roof deck at world position p (x, z); w is fwidth( p ). Pavers of slightly
// uneven value, their joints, and a registration cross at every fourth joint crossing: all
// tone on tone, all on the world grid so every deck lines up with every other.
vec3 lookDeckAlbedo( vec2 p, vec2 w ) {
  float fine = lookCalm( max( w.x, w.y ), LOOK_PAVER );
  vec3 albedo = LOOK_DECK * ( 1.0 + ( lookHash( floor( p / LOOK_PAVER ) ) - 0.5 ) * 0.04 * ( 1.0 - fine ) );
  float joint = max(
    lookPulse( p.x + 0.5 * LOOK_PAVER_JOINT, w.x, LOOK_PAVER, 0.0, LOOK_PAVER_JOINT ),
    lookPulse( p.y + 0.5 * LOOK_PAVER_JOINT, w.y, LOOK_PAVER, 0.0, LOOK_PAVER_JOINT ) );
  vec2 q = p - LOOK_CROSS_GRID * floor( p / LOOK_CROSS_GRID + 0.5 );
  float cross = max(
    lookBand( q.x, - 0.5 * LOOK_CROSS_STROKE, 0.5 * LOOK_CROSS_STROKE, w.x ) * lookBand( q.y, - LOOK_CROSS_ARM, LOOK_CROSS_ARM, w.y ),
    lookBand( q.y, - 0.5 * LOOK_CROSS_STROKE, 0.5 * LOOK_CROSS_STROKE, w.y ) * lookBand( q.x, - LOOK_CROSS_ARM, LOOK_CROSS_ARM, w.x ) );
  return mix( albedo, LOOK_DECK_MARK, max( joint, cross ) );
}
`;

const FRAGMENT_PARS_GLASS = /* glsl */ `
${SKY_GLSL}

const vec3 LOOK_GLASS_BODY_D = ${glslDisplay(PALETTE.glassBody)};
const vec3 LOOK_GLASS_TINT_D = ${glslDisplay(PALETTE.glassTint)};
const float LOOK_MODULE = ${f(MODULE)};
const float LOOK_STOREY = ${f(STOREY)};
const float LOOK_MULLION = 0.06;
// Greatest tilt of a pane out of the plane of its wall: 1.5 degrees.
const float LOOK_PANE_TILT = 0.0262;
// How much of the light response of a matte surface glass shows (it is mostly mirror).
const float LOOK_GLASS_RESPONSE = 0.3;

// What a mirror sees in direction r: the sky above the horizon, and below it the bright haze
// broken into darker blocks, which is all that can be seen of the city down there.
vec3 lookSkyMirror( vec3 r ) {
  vec3 color = lookSkyGradient( r.y );
  if ( r.y < 0.0 ) {
    float bearing = atan( r.z, r.x ) * 7.0;
    float column = floor( bearing );
    vec2 cell = vec2( bearing, - r.y * 9.0 + lookHash( vec2( column, 3.0 ) ) );
    vec2 inCell = fract( cell );
    // Soft-edged blocks: hard ones would crawl along their borders as the view moves.
    float body = smoothstep( 0.0, 0.12, inCell.x ) * smoothstep( 1.0, 0.88, inCell.x ) * smoothstep( 0.0, 0.12, inCell.y ) * smoothstep( 1.0, 0.88, inCell.y );
    float dark = lookHash( floor( cell ) + 17.0 ) * body * smoothstep( 0.0, 0.1, - r.y );
    color *= 1.0 - 0.3 * dark;
  }
  return color;
}

// Display colour of mirror glass. n is the world normal of the wall, t a unit tangent of it,
// pane the index of the pane (each one is tilted a little differently), detail fades that tilt
// out once panes are too small to resolve. glint returns the strength of the sun's reflection.
vec3 lookGlass( vec3 n, vec3 t, vec2 pane, float seed, float detail, out float glint ) {
  vec3 toEye = normalize( cameraPosition - vLookWorld );
  vec2 tilt = ( vec2( lookHash( pane + seed * 91.7 ), lookHash( pane.yx + 17.3 + seed * 45.1 ) ) - 0.5 ) * 2.0 * LOOK_PANE_TILT * detail;
  vec3 paneNormal = normalize( n + t * tilt.x + cross( n, t ) * tilt.y );
  vec3 r = reflect( - toEye, paneNormal );
  float grazing = pow( 1.0 - clamp( dot( paneNormal, toEye ), 0.0, 1.0 ), 5.0 );
  float fresnel = 0.35 + 0.65 * grazing;
  vec3 tint = mix( LOOK_GLASS_TINT_D, vec3( 1.0 ), grazing );
  glint = pow( max( dot( r, uLookSun ), 0.0 ), 600.0 );
  return mix( LOOK_GLASS_BODY_D, lookSkyMirror( r ) * tint, fresnel );
}
`;

const FRAGMENT_PARS_FACADE = /* glsl */ `
varying vec4 vLookEdge;
flat varying vec4 vLookStyle;
flat varying vec3 vLookTint;

const vec3 LOOK_BONE = ${glslLinear(PALETTE.bone)};
const vec3 LOOK_BLIND_D = mix( ${glslDisplay(PALETTE.recess)}, ${glslDisplay(PALETTE.wallMark)}, 0.62 );
// Half of a 0.66 m fin: window slots are 0.54 m wide and centred on the bay lines.
const float LOOK_FIN_HALF = 0.33;
// How far window slots and coffers sit behind the wall face; sets the painted reveal shadows.
const float LOOK_SLOT_DEPTH = 0.2;
const float LOOK_COFFER_DEPTH = 0.3;
// Half of a 0.48 m coffer frame.
const float LOOK_FRAME_HALF = 0.24;
const float LOOK_TICK = 0.08;
const float LOOK_SPANDREL = 0.72;
const float LOOK_PANEL_WIDE = ${f(2 * MODULE)};
const float LOOK_PANEL_HIGH = ${f(MODULE)};
const float LOOK_PANEL_JOINT = 0.015;
const float LOOK_CAP = 0.12;
const float LOOK_GAP = 0.3;
const float LOOK_GAP_LINE = 0.06;
const float LOOK_RIM = 0.3;
const float LOOK_BASE_BAND = 0.5;
`;

/** Runs before three's lighting: decides the albedo and what goes into the print layer. */
const FRAGMENT_SURFACE = /* glsl */ `
gLookNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
gLookFace = transformNormalByInverseViewMatrix( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), viewMatrix );
vec3 lookNormal = gLookNormal;

#ifdef LOOK_SURFACE_DECK
{
  vec2 deckW = max( fwidth( vLookWorld.xz ), vec2( 1e-4 ) );
  if ( lookNormal.y > 0.5 ) {
    diffuseColor.rgb = lookDeckAlbedo( vLookWorld.xz, deckW );
  } else if ( lookNormal.y < - 0.5 ) {
    // The underside of a slab: dark, and never reached by the sun.
    lookPrintOver( LOOK_RECESS_D, 1.0, 0.0, 1.0 );
  } else {
    diffuseColor.rgb = LOOK_BONE_LIGHT;
  }
}
#endif

#ifdef LOOK_SURFACE_RECESS
  lookPrintOver( LOOK_RECESS_D, 1.0, 1.0, 1.0 );
#endif

#ifdef LOOK_SURFACE_LOUVRE
{
  // Blades on the walls of a unit: a dark gap under every blade.
  float bladeW = max( fwidth( vLookWorld.y ), 1e-4 );
  if ( abs( lookNormal.y ) < 0.5 ) {
    float fine = lookCalm( bladeW, 0.12 );
    float gap = mix( lookPulse( vLookWorld.y, bladeW, 0.12, 0.0, 0.045 ), 0.375, fine );
    lookPrintOver( LOOK_RECESS_D, gap, 0.0, 1.0 );
  }
}
#endif

#ifdef LOOK_SURFACE_GLASS
{
  // Panes on the world grid: 1.2 m wide and a storey high on walls, 1.2 m square on flat glass.
  vec3 glassW = max( fwidth( vLookWorld ), vec3( 1e-4 ) );
  bool flatGlass = abs( lookNormal.y ) > 0.5;
  bool faceX = abs( lookNormal.x ) > 0.5;
  vec3 tangent = flatGlass ? vec3( 1.0, 0.0, 0.0 ) : ( faceX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ) );
  vec2 at = flatGlass ? vLookWorld.xz : vec2( faceX ? vLookWorld.z : vLookWorld.x, vLookWorld.y );
  vec2 atW = flatGlass ? glassW.xz : vec2( faceX ? glassW.z : glassW.x, glassW.y );
  vec2 paneSize = vec2( LOOK_MODULE, flatGlass ? LOOK_MODULE : LOOK_STOREY );
  float fine = max( lookCalm( atW.x, paneSize.x ), lookCalm( atW.y, paneSize.y ) );
  float glint;
  vec3 glass = lookGlass( lookNormal, tangent, floor( at / paneSize ), 0.0, 1.0 - fine, glint );
  lookPrintOver( glass, 1.0, 1.0, LOOK_GLASS_RESPONSE );
  float mullion = max(
    lookPulse( at.x + 0.5 * LOOK_MULLION, atW.x, paneSize.x, 0.0, LOOK_MULLION ),
    lookPulse( at.y + 0.5 * LOOK_MULLION, atW.y, paneSize.y, 0.0, LOOK_MULLION ) );
  lookPrintOver( LOOK_INK_D, mullion, 1.0, 0.0 );
  gLookGlint = glint * ( 1.0 - mullion );
}
#endif

#ifdef LOOK_SURFACE_FACADE
{
  float facadePattern = vLookStyle.x;
  float facadeSeed = vLookStyle.y;
  float crown = vLookStyle.z;
  float coping = mod( vLookStyle.w, 3.0 );
  float roof = floor( vLookStyle.w / 3.0 + 0.01 );
  // Every derivative is taken here, outside the branches below.
  vec4 edgeW = max( fwidth( vLookEdge ), vec4( 1e-4 ) );
  vec3 worldW = max( fwidth( vLookWorld ), vec3( 1e-4 ) );
  vec3 deck = lookDeckAlbedo( vLookWorld.xz, worldW.xz );

  if ( lookNormal.y > 0.5 ) {

    // ---- the roof
    vec3 top = LOOK_BONE_LIGHT * vLookTint;
    if ( roof < 1.5 ) {
      top = deck;
      if ( roof > 0.5 ) {
        // A painted parapet: a light rim, and inside it the dark line of its foot.
        float inset = min( min( vLookEdge.x, vLookEdge.y ), min( vLookEdge.z, vLookEdge.w ) );
        float insetW = max( max( edgeW.x, edgeW.y ), max( edgeW.z, edgeW.w ) );
        top = mix( top, top * 0.74, lookBand( inset, LOOK_RIM, LOOK_RIM + 0.14, insetW ) );
        top = mix( LOOK_BONE_LIGHT * vLookTint, top, lookStep( inset, LOOK_RIM, insetW ) );
      }
    }
    diffuseColor.rgb = top;

  } else if ( lookNormal.y < - 0.5 ) {

    diffuseColor.rgb = LOOK_BONE_LIGHT * vLookTint;

  } else {

    // ---- a wall. u runs along it from its left edge, v down from its top edge.
    float fromLeft = vLookEdge.x;
    float fromTop = vLookEdge.z;
    float faceWidth = vLookEdge.x + vLookEdge.y;
    float uW = edgeW.x;
    float vW = edgeW.z;
    bool faceX = abs( lookNormal.x ) > 0.5;
    // The sun as this wall sees it: across the wall (toward growing u), and square onto it.
    float sunAcross = faceX ? uLookSun.z : uLookSun.x;
    float sunOnto = max( dot( lookNormal, uLookSun ), 0.08 );
    // 0 inside the crown band, 1 on the shaft below it.
    float shaft = lookStep( fromTop, crown, vW );
    float v = fromTop - crown;
    vec3 wall = LOOK_BONE;

    if ( facadePattern < 0.5 ) {

      // COMB: unbroken window slots between fins, one per 1.2 m bay, none within 0.6 m of a corner.
      float bays = floor( faceWidth / LOOK_MODULE - 1.0 + 1e-3 );
      if ( bays > 0.5 ) {
        float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_MODULE );
        float inBays = lookBand( u, 0.0, bays * LOOK_MODULE, uW ) * shaft;
        float fine = lookCalm( uW, LOOK_MODULE );
        float slotWidth = LOOK_MODULE - 2.0 * LOOK_FIN_HALF;
        float slot = mix( lookPulse( u, uW, LOOK_MODULE, LOOK_FIN_HALF, LOOK_MODULE - LOOK_FIN_HALF ), slotWidth / LOOK_MODULE, fine ) * inBays;
        // The fin on the sunny side throws its shadow across part of the slot.
        float reveal = min( LOOK_SLOT_DEPTH * abs( sunAcross ) / sunOnto, slotWidth );
        float litFrom = LOOK_FIN_HALF + ( sunAcross < 0.0 ? reveal : 0.0 );
        float litTo = LOOK_MODULE - LOOK_FIN_HALF - ( sunAcross < 0.0 ? 0.0 : reveal );
        float lit = mix( lookPulse( u, uW, LOOK_MODULE, litFrom, litTo ), ( litTo - litFrom ) / LOOK_MODULE, fine ) * inBays;
        // One slot in nine has its blind down. Too far away to tell which, all are a ninth lighter.
        float cells = max( fine, lookCalm( vW, LOOK_STOREY ) );
        float blind = step( lookHash( vec2( floor( u / LOOK_MODULE ), floor( fromTop / LOOK_STOREY ) ) + facadeSeed * 61.0 ), 1.0 / 9.0 );
        lookPrintOver( mix( LOOK_RECESS_D, LOOK_BLIND_D, mix( blind, 1.0 / 9.0, cells ) ), slot, lit / max( slot, 1e-3 ), 1.0 );
        // A faint line at every floor.
        wall *= 1.0 - 0.06 * lookPulse( fromTop + 0.5 * LOOK_TICK, vW, LOOK_STOREY, 0.0, LOOK_TICK ) * shaft;
      }

    } else if ( facadePattern < 1.5 ) {

      // GRID: square coffers a storey wide, glass set back inside a bone frame.
      float bays = floor( faceWidth / LOOK_STOREY + 1e-3 );
      float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_STOREY );
      float inBays = lookBand( u, 0.0, bays * LOOK_STOREY, uW ) * shaft;
      float fineU = lookCalm( uW, LOOK_STOREY );
      float fineV = lookCalm( vW, LOOK_STOREY );
      float open = LOOK_STOREY - 2.0 * LOOK_FRAME_HALF;
      float glass = mix( lookPulse( u, uW, LOOK_STOREY, LOOK_FRAME_HALF, LOOK_STOREY - LOOK_FRAME_HALF ), open / LOOK_STOREY, fineU )
                  * mix( lookPulse( v, vW, LOOK_STOREY, LOOK_FRAME_HALF, LOOK_STOREY - LOOK_FRAME_HALF ), open / LOOK_STOREY, fineV ) * inBays;
      // The frame shades the glass from the side and from the head.
      float side = min( LOOK_COFFER_DEPTH * abs( sunAcross ) / sunOnto, open );
      float head = min( LOOK_COFFER_DEPTH * uLookSun.y / sunOnto, open );
      float litFrom = LOOK_FRAME_HALF + ( sunAcross < 0.0 ? side : 0.0 );
      float litTo = LOOK_STOREY - LOOK_FRAME_HALF - ( sunAcross < 0.0 ? 0.0 : side );
      float lit = mix( lookPulse( u, uW, LOOK_STOREY, litFrom, litTo ), ( litTo - litFrom ) / LOOK_STOREY, fineU )
                * mix( lookPulse( v, vW, LOOK_STOREY, LOOK_FRAME_HALF + head, LOOK_STOREY - LOOK_FRAME_HALF ), ( open - head ) / LOOK_STOREY, fineV ) * inBays;
      float cells = max( fineU, fineV );
      float pick = lookHash( vec2( floor( u / LOOK_STOREY ), floor( v / LOOK_STOREY ) ) + facadeSeed * 61.0 );
      vec3 pane = mix( LOOK_RECESS_D, LOOK_BLIND_D, mix( step( pick, 1.0 / 9.0 ), 1.0 / 9.0, cells ) );
      pane *= 1.0 + ( fract( pick * 7.0 ) - 0.5 ) * 0.1 * ( 1.0 - cells );
      lookPrintOver( pane, glass, lit / max( glass, 1e-3 ), 1.0 );

    } else if ( facadePattern < 2.5 ) {

      // SHEET: a curtain wall of mirror glass, a spandrel at every floor, thin mullions.
      float bays = max( floor( faceWidth / LOOK_MODULE + 1e-3 ), 1.0 );
      float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_MODULE );
      float fineU = lookCalm( uW, LOOK_MODULE );
      float fineV = lookCalm( vW, LOOK_STOREY );
      vec3 tangent = faceX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
      float glint;
      vec3 glass = lookGlass( lookNormal, tangent, vec2( floor( u / LOOK_MODULE ), floor( v / LOOK_STOREY ) ), facadeSeed, 1.0 - max( fineU, fineV ), glint );
      lookPrintOver( glass * vLookTint, shaft, 1.0, LOOK_GLASS_RESPONSE );
      float spandrel = mix( lookPulse( v, vW, LOOK_STOREY, 0.0, LOOK_SPANDREL ), LOOK_SPANDREL / LOOK_STOREY, fineV ) * shaft;
      lookPrintOver( LOOK_GLASS_BODY_D * vLookTint, spandrel, 1.0, 1.0 );
      float mullion = mix( lookPulse( u + 0.5 * LOOK_MULLION, uW, LOOK_MODULE, 0.0, LOOK_MULLION ), LOOK_MULLION / LOOK_MODULE, fineU ) * shaft;
      lookPrintOver( LOOK_INK_D, mullion, 1.0, 0.0 );
      gLookGlint = glint * shaft * ( 1.0 - spandrel ) * ( 1.0 - mullion );

    } else {

      // BLANK: plain panels with fine joints, on the world grid so they meet the deck joints.
      float along = faceX ? vLookWorld.z : vLookWorld.x;
      float alongW = faceX ? worldW.z : worldW.x;
      float joint = max(
        lookPulse( along + 0.5 * LOOK_PANEL_JOINT, alongW, LOOK_PANEL_WIDE, 0.0, LOOK_PANEL_JOINT ),
        lookPulse( vLookWorld.y + 0.5 * LOOK_PANEL_JOINT, worldW.y, LOOK_PANEL_HIGH, 0.0, LOOK_PANEL_JOINT ) );
      wall *= 1.0 - 0.08 * joint * shaft;

    }

    // The crown: a blank Bone Light band. The coping: a light cap over a dark shadow gap.
    wall = mix( LOOK_BONE_LIGHT, wall, shaft );
    if ( coping > 0.5 ) {
      wall = mix( LOOK_BONE_LIGHT, wall, lookStep( fromTop, LOOK_CAP, vW ) );
      lookPrintOver( LOOK_RECESS_D, lookBand( fromTop, LOOK_CAP, LOOK_CAP + ( coping > 1.5 ? LOOK_GAP : LOOK_GAP_LINE ), vW ), 0.0, 1.0 );
    }

    // Cheap depth: a darker foot where the wall stands on a deck, and shafts that deepen a
    // little on their way down.
    float depth = ( 1.0 - 0.12 * ( 1.0 - lookStep( vLookEdge.w, LOOK_BASE_BAND, vW ) ) ) * ( 1.0 - 0.07 * smoothstep( 0.0, 54.0, fromTop ) );
    diffuseColor.rgb = wall * vLookTint * depth;
    gLookPrint.rgb *= depth;

  }
}
#endif
`;

/** Runs after tone mapping and output conversion: the print layer, then the atmosphere. */
const FRAGMENT_OUTPUT = /* glsl */ `
#ifdef LOOK_PRINT
  if ( gLookPrint.a > 0.0 ) {
    vec2 printLight = gLookPrintLight / gLookPrint.a;
    float sunlit = gLookSunVisibility * smoothstep( 0.0, 0.2, dot( lookNormal, uLookSun ) ) * printLight.x;
    // The same turn of the fill by compass side as on lit surfaces, in display terms.
    float turn = 1.0 - 0.45 * LOOK_FILL_TURN * ( lookNormal.x + lookNormal.z );
    vec3 printed = gLookPrint.rgb * mix( 1.0, mix( LOOK_PRINT_SHADE * turn, 1.0, sunlit ), printLight.y );
    gl_FragColor.rgb = gl_FragColor.rgb * ( 1.0 - gLookPrint.a ) + printed;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, LOOK_SUN_DISC_D, clamp( gLookGlint * gLookSunVisibility, 0.0, 1.0 ) );
  }
#endif
#ifdef USE_FOG
  // Distance fog by true distance (not view depth), so it does not shift when the view turns,
  // and height haze by depth below the course. Both lead to the same colour.
  float lookDistance = length( vLookWorld - cameraPosition );
  #ifdef FOG_EXP2
    float lookFog = 1.0 - exp( - fogDensity * fogDensity * lookDistance * lookDistance );
  #else
    float lookFog = smoothstep( fogNear, fogFar, lookDistance );
  #endif
  #ifdef LOOK_FOG_SHARE
    lookFog *= LOOK_FOG_SHARE;
  #endif
  float lookHaze = smoothstep( 0.0, 1.0, ( uLookHaze.x - vLookWorld.y ) * uLookHaze.y );
  gl_FragColor.rgb = mix( fogColor, gl_FragColor.rgb, ( 1.0 - lookFog ) * ( 1.0 - lookHaze ) );
#endif
`;

const CONTACT_VERTEX = /* glsl */ `
varying vec2 vContactUv;
varying vec3 vLookWorld;

void main() {
  vContactUv = uv;
  vec4 world = vec4( position, 1.0 );
  #ifdef USE_INSTANCING
    world = instanceMatrix * world;
  #endif
  world = modelMatrix * world;
  vLookWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const CONTACT_FRAGMENT = /* glsl */ `
uniform sampler2D uContact;
uniform vec2 uLookHaze;
uniform float fogDensity;

varying vec2 vContactUv;
varying vec3 vLookWorld;

// What full contact multiplies the surface by: toward Slate Teal, never toward grey.
const vec3 CONTACT_TINT = ${glslDisplay(PALETTE.recess)};
const float CONTACT_STRENGTH = 0.5;

void main() {
  float strength = texture2D( uContact, vContactUv ).r * CONTACT_STRENGTH;
  // The surface underneath is already fogged, so the decal has to thin out with it.
  float distance_ = length( vLookWorld - cameraPosition );
  strength *= exp( - fogDensity * fogDensity * distance_ * distance_ );
  strength *= 1.0 - smoothstep( 0.0, 1.0, ( uLookHaze.x - vLookWorld.y ) * uLookHaze.y );
  // Blended as destination * mix( 1, tint, strength ).
  gl_FragColor = vec4( CONTACT_TINT * strength, strength );
}
`;

// ------------------------------------------------------------------ shared uniforms

interface LookUniforms {
  /** Unit vector toward the sun, world space. */
  uLookSun: THREE.IUniform<THREE.Vector3>;
  /** x: height at which the haze begins; y: 1 / metres over which it becomes complete. */
  uLookHaze: THREE.IUniform<THREE.Vector2>;
  /** Shadows fade out between these distances from the centre of the shadow map (1 = its edge). */
  uLookShadowFade: THREE.IUniform<THREE.Vector2>;
  /**
   * What the shadow filter needs to know about the map to follow a plane through it, in
   * depth-buffer units per unit of uv (u east, v north): in xy the slope of a level surface,
   * in zw the map's span east-west and north-south over the length of its depth range.
   */
  uLookShadowMap: THREE.IUniform<THREE.Vector4>;
  /**
   * The slopes, in the same units, of the two upright planes that face the sun: in xy the one
   * that looks along X, in zw the one that looks along Z.
   */
  uLookShadowCorner: THREE.IUniform<THREE.Vector4>;
}

/** The haze begins this far below the lowest deck of the course. */
const HAZE_CLEARANCE = 15;

/**
 * An upright plane less turned to the sun than this is treated as this much turned, in the
 * shadow filter's inside-corner test: edge-on to the sun its slope would be endless.
 */
const LEAST_TURNED = 0.2;

// ------------------------------------------------------------------ patching MeshLambertMaterial

type Surface = 'plain' | 'deck' | 'facade' | 'glass' | 'louvre' | 'recess';

/** Route colours: 'signal' is Service Magenta, 'white' the marks on it. */
type Route = 'signal' | 'white';

interface LookOptions {
  surface?: Surface;
  /**
   * Route colours take only a share of the distance fog, so the line reads through the haze.
   * Magenta also takes the sky fill without its blue cast.
   */
  route?: Route;
}

/**
 * three's light loop with the directional shadow lookup routed through `lookSunShadow`. If a
 * future three renames that call the text is left as it is, and the sun's shadows are three's
 * own: unfaded, grainier, and leaking a little light at the foot of walls.
 */
const LIGHTS_FRAGMENT_BEGIN = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getShadow( directionalShadowMap[ i ]',
  'lookSunShadow( directionalShadowMap[ i ]',
);

const SURFACE_PARS: Readonly<Record<Surface, readonly string[]>> = {
  plain: [],
  deck: [FRAGMENT_PARS_PRINT, FRAGMENT_PARS_DECK],
  facade: [FRAGMENT_PARS_PRINT, FRAGMENT_PARS_DECK, FRAGMENT_PARS_GLASS, FRAGMENT_PARS_FACADE],
  glass: [FRAGMENT_PARS_PRINT, FRAGMENT_PARS_GLASS],
  louvre: [FRAGMENT_PARS_PRINT],
  recess: [FRAGMENT_PARS_PRINT],
};

/** Turns a MeshLambertMaterial into a material of this world (see the file header). */
function applyLook(material: THREE.MeshLambertMaterial, uniforms: LookUniforms, options: LookOptions = {}): void {
  const surface = options.surface ?? 'plain';
  const route = options.route;

  const defines: Record<string, unknown> = { ...material.defines };
  if (surface !== 'plain') {
    defines[`LOOK_SURFACE_${surface.toUpperCase()}`] = '';
    defines.LOOK_PRINT = '';
  }
  if (surface === 'facade') defines.LOOK_FACADE = '';
  if (route) defines.LOOK_FOG_SHARE = f(LOOK.signalFogFactor);
  if (route === 'signal') defines.LOOK_SIGNAL = '';
  material.defines = defines;
  // Long, slow gradients (haze on a shaft, fog on a wall) band in eight bits without this.
  material.dithering = true;
  // Into the sun's shadow map goes whichever face is nearest the sun, whatever way it is wound:
  // open shapes cast like closed ones, and the shadow filter is written for exactly this.
  material.shadowSide = THREE.DoubleSide;

  const fragmentPars = [FRAGMENT_PARS_COMMON, ...SURFACE_PARS[surface]].join('\n');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLookSun = uniforms.uLookSun;
    shader.uniforms.uLookHaze = uniforms.uLookHaze;
    shader.uniforms.uLookShadowFade = uniforms.uLookShadowFade;
    shader.uniforms.uLookShadowMap = uniforms.uLookShadowMap;
    shader.uniforms.uLookShadowCorner = uniforms.uLookShadowCorner;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${fragmentPars}`)
      .replace('#include <lights_lambert_fragment>', `${FRAGMENT_SURFACE}\n#include <lights_lambert_fragment>`)
      .replace('#include <lights_fragment_begin>', LIGHTS_FRAGMENT_BEGIN)
      .replace('#include <fog_fragment>', FRAGMENT_OUTPUT);
  };
  // All variation is in the defines, which are part of three's own program key.
  material.customProgramCacheKey = () => 'look';
}

/** Chooses the shadow filter a look material is compiled with: sixteen texels wide, or nine. */
function setShadowFilter(material: THREE.MeshLambertMaterial, wide: boolean): void {
  const defines: Record<string, unknown> = { ...material.defines };
  if (wide) defines.LOOK_SHADOW_WIDE = '';
  else delete defines.LOOK_SHADOW_WIDE;
  material.defines = defines;
}

/**
 * Depth offset of paint: always in front of the surface it lies on. The offset grows with the
 * slant of the painted face to the view, which is what keeps paint from flickering at a glancing
 * angle, and also why a paint mesh must not have faces hidden inside another solid: seen edge-on
 * those would be pulled right through it.
 */
const PAINT_OFFSET = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 } as const;

// ------------------------------------------------------------------ the library

export class Materials {
  /** Roof deck or slab: pavers on top, a Bone Light edge, a Slate Teal underside. Any geometry. */
  readonly deck: THREE.Material;
  /** Building boxes and walls: see `createFacadeBoxGeometry` and `createTowerField`. */
  readonly facade: THREE.Material;
  /** Bottle-green mirror glass on any geometry. */
  readonly glass: THREE.Material;
  /** Plain wall colour. */
  readonly bone: THREE.Material;
  /** Copings, plinths, plain blocks: the lightest architectural tone. */
  readonly boneLight: THREE.Material;
  /** Sage: ducts, chillers, tanks, pipes. */
  readonly plant: THREE.Material;
  /** Sage with louvre blades on every wall face. */
  readonly plantLouvre: THREE.Material;
  /** Thin dark linework: railings, masts, frames. */
  readonly ink: THREE.Material;
  /** Slate Teal for flat insets (depth offset): fan wells, shadow gaps. Shown as authored, a little deeper out of the sun. */
  readonly recess: THREE.Material;
  /** Service Magenta enamel. Reserved for the route. */
  readonly signal: THREE.Material;
  /** Route White: the marks on the enamel, when they are modelled as solid pieces. */
  readonly routeWhite: THREE.Material;
  /** Service Magenta as flat paint or a proud plate (depth offset). */
  readonly signalPaint: THREE.Material;
  /** Route White as flat paint or a proud mark (depth offset). */
  readonly routeWhitePaint: THREE.Material;
  /** The city's own tone-on-tone paint on decks (depth offset). */
  readonly deckPaint: THREE.Material;
  /** The city's own tone-on-tone paint on bone walls (depth offset). */
  readonly wallPaint: THREE.Material;
  /** Soft dark decal around the foot of a prop: put it on a mesh from `createContactShadowGeometry`. */
  readonly contactShadow: THREE.Material;

  private readonly uniforms: LookUniforms = {
    uLookSun: { value: new THREE.Vector3(LOOK.sunDirection.x, LOOK.sunDirection.y, LOOK.sunDirection.z).normalize() },
    uLookHaze: { value: new THREE.Vector2(-HAZE_CLEARANCE, 1 / (LOOK.hazeDepth - HAZE_CLEARANCE)) },
    uLookShadowFade: { value: new THREE.Vector2(0.8, 0.98) },
    uLookShadowMap: { value: new THREE.Vector4() },
    uLookShadowCorner: { value: new THREE.Vector4() },
  };
  /** What the shadow map covers east-west and north-south, over the length of its depth range. */
  private readonly shadowAspect = new THREE.Vector2();
  /** Whether materials are compiled with the sixteen-texel shadow filter. */
  private wideShadows = false;
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly matteByColor = new Map<number, THREE.Material>();
  private readonly paintByColor = new Map<number, THREE.Material>();
  private readonly labels = new Map<string, Label>();
  private readonly towerFields: TowerField[] = [];
  private towerTemplate: THREE.BufferGeometry | null = null;

  constructor() {
    this.deck = this.lambert({ color: PALETTE.deck }, { surface: 'deck' });
    this.facade = this.lambert({}, { surface: 'facade' });
    this.glass = this.lambert({}, { surface: 'glass' });
    this.bone = this.matte(PALETTE.bone);
    this.boneLight = this.matte(PALETTE.boneLight);
    this.plant = this.matte(PALETTE.plant);
    this.plantLouvre = this.lambert({ color: PALETTE.plant }, { surface: 'louvre' });
    this.ink = this.matte(PALETTE.ink);
    this.recess = this.lambert({ color: PALETTE.recess, ...PAINT_OFFSET }, { surface: 'recess' });

    const signalLift = new THREE.Color(PALETTE.signal).multiplyScalar(LOOK.signalEmissive);
    const whiteLift = new THREE.Color(PALETTE.routeWhite).multiplyScalar(LOOK.routeWhiteEmissive);
    this.signal = this.lambert({ color: PALETTE.signal, emissive: signalLift }, { route: 'signal' });
    this.routeWhite = this.lambert({ color: PALETTE.routeWhite, emissive: whiteLift }, { route: 'white' });
    this.signalPaint = this.lambert({ color: PALETTE.signal, emissive: signalLift, ...PAINT_OFFSET }, { route: 'signal' });
    this.routeWhitePaint = this.lambert({ color: PALETTE.routeWhite, emissive: whiteLift, ...PAINT_OFFSET }, { route: 'white' });
    this.deckPaint = this.paint(PALETTE.deckMark);
    this.wallPaint = this.paint(PALETTE.wallMark);

    const contactTexture = createContactShadowTexture();
    this.textures.push(contactTexture);
    this.contactShadow = this.track(
      new THREE.ShaderMaterial({
        name: 'contact-shadow',
        vertexShader: CONTACT_VERTEX,
        fragmentShader: CONTACT_FRAGMENT,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          uContact: { value: contactTexture },
          uLookHaze: this.uniforms.uLookHaze,
        },
        fog: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        ...PAINT_OFFSET,
      }),
    );
  }

  // ---------------------------------------------------------------- the one place for shared state

  /**
   * Tell the library where the course is, once: pass `level.lowestDeckY`. Every material fades
   * into the haze from 15 m below that height and has vanished LOOK.hazeDepth below it.
   */
  setHazeTop(lowestDeckY: number): void {
    this.uniforms.uLookHaze.value.x = lowestDeckY - HAZE_CLEARANCE;
  }

  /**
   * Direction of the sun for everything the shaders paint themselves: the glint on glass, the
   * reveal shadows of facades, which side of a printed surface is lit. A unit vector pointing
   * from the world toward the sun. The Environment calls this; nobody else needs to.
   */
  setSunDirection(direction: { x: number; y: number; z: number }): void {
    this.uniforms.uLookSun.value.set(direction.x, direction.y, direction.z).normalize();
    this.updateShadowMap();
  }

  /**
   * Describes the sun's shadow map to the materials, which filter it themselves. The map is
   * laid out on the ground, u running east and v north. The Environment calls this; nobody else
   * needs to. Changing `wide` recompiles the materials, so it belongs to a change of settings,
   * not to a frame.
   */
  setShadowMap(layout: ShadowMapLayout): void {
    this.shadowAspect.set(layout.spanEast / layout.depth, layout.spanNorth / layout.depth);
    this.uniforms.uLookShadowFade.value.set(layout.fadeStart, layout.fadeEnd);
    this.updateShadowMap();
    this.setShadowFilter(layout.wide);
  }

  /**
   * The shadow filter alone: sixteen texels (wide) or nine. Each is a shader variant of its own, so
   * a change recompiles the materials; the renderer keeps the programs of both once they exist.
   */
  setShadowFilter(wide: boolean): void {
    if (wide === this.wideShadows) return;
    this.wideShadows = wide;
    for (const material of this.materials) {
      if (!(material instanceof THREE.MeshLambertMaterial)) continue;
      setShadowFilter(material, wide);
      material.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- materials made on request

  /**
   * A plain matte material of any palette colour, with the same light, haze and shadow handling
   * as the named ones. Cached per colour: asking twice returns the same material.
   */
  matte(color: number): THREE.Material {
    let material = this.matteByColor.get(color);
    if (!material) {
      material = this.lambert({ color });
      this.matteByColor.set(color, material);
    }
    return material;
  }

  /**
   * The same as `matte`, for flat shapes lying on a surface (depth offset): painted lines, plates.
   * Not for the route colours, which have their own paint materials.
   */
  paint(color: number): THREE.Material {
    let material = this.paintByColor.get(color);
    if (!material) {
      material = this.lambert({ color, ...PAINT_OFFSET });
      this.paintByColor.set(color, material);
    }
    return material;
  }

  /**
   * Lettering or numerals with the skip cut through them, for deck numerals, stop numbers and
   * signs. Put the returned material on a quad with UVs 0..1 that is `width` x `height` times
   * the cap height you want, lying on or just in front of its surface. Cached per text and style.
   */
  label(text: string, spec: LabelSpec = {}): Label {
    const tone = spec.tone ?? 'routeWhite';
    const key = `${tone}|${spec.weight ?? ''}|${spec.tracking ?? ''}|${spec.skip ?? ''}|${text}`;
    let label = this.labels.get(key);
    if (!label) {
      const { texture, width, height } = createLabelTexture(text, spec);
      this.textures.push(texture);
      const route: Route | undefined = tone === 'signal' ? 'signal' : tone === 'routeWhite' ? 'white' : undefined;
      const color = LABEL_COLOR[tone];
      const lift = tone === 'signal' ? LOOK.signalEmissive : tone === 'routeWhite' ? LOOK.routeWhiteEmissive : 0;
      const material = this.lambert(
        {
          color,
          emissive: new THREE.Color(color).multiplyScalar(lift),
          alphaMap: texture,
          transparent: true,
          depthWrite: false,
          ...PAINT_OFFSET,
        },
        { route },
      );
      label = { material, width, height };
      this.labels.set(key, label);
    }
    return label;
  }

  /**
   * An instanced field of up to `capacity` building boxes drawn with `facade`: the background
   * city in one draw call. Add towers, then call `commit()`, then add `field.mesh` to the scene.
   * The field belongs to the library and is disposed with it.
   */
  createTowerField(capacity: number): TowerField {
    if (!this.towerTemplate) {
      this.towerTemplate = buildFacadeBox({ minX: -0.5, minY: -1, minZ: -0.5, maxX: 0.5, maxY: 0, maxZ: 0.5 }, null, true, false);
      this.geometries.push(this.towerTemplate);
    }
    // Each field needs its own geometry object, because the per-tower attributes live on it;
    // the box itself is shared.
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(this.towerTemplate.index);
    for (const name of ['position', 'normal', 'facadeEdge'] as const) {
      geometry.setAttribute(name, this.towerTemplate.getAttribute(name));
    }
    this.geometries.push(geometry);
    const field = new TowerField(geometry, this.facade, capacity);
    this.towerFields.push(field);
    return field;
  }

  /** Called by `releaseMaterials` when the last user lets go. */
  dispose(): void {
    // An instanced mesh keeps its matrices in a buffer of its own, which only the mesh can free.
    for (const field of this.towerFields) field.mesh.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    this.towerFields.length = 0;
    this.materials.length = 0;
    this.textures.length = 0;
    this.geometries.length = 0;
    this.matteByColor.clear();
    this.paintByColor.clear();
    this.labels.clear();
    this.towerTemplate = null;
  }

  private updateShadowMap(): void {
    const sun = this.uniforms.uLookSun.value;
    const { x: east, y: north } = this.shadowAspect;
    // A level surface gets deeper into the map the further it lies from the sun: east and north
    // of it, for a sun in the south-west.
    const levelU = -sun.x * east;
    const levelV = sun.z * north;
    this.uniforms.uLookShadowMap.value.set(levelU, levelV, east, north);
    // An upright plane turned to the sun climbs toward it instead, the faster the less it is turned.
    const turnedX = Math.sign(sun.x || 1) * Math.max(Math.abs(sun.x), LEAST_TURNED);
    const turnedZ = Math.sign(sun.z || 1) * Math.max(Math.abs(sun.z), LEAST_TURNED);
    this.uniforms.uLookShadowCorner.value.set(levelU + east / turnedX, levelV, levelU, levelV - north / turnedZ);
  }

  private lambert(parameters: THREE.MeshLambertMaterialParameters, options: LookOptions = {}): THREE.MeshLambertMaterial {
    const material = new THREE.MeshLambertMaterial(parameters);
    applyLook(material, this.uniforms, options);
    setShadowFilter(material, this.wideShadows);
    return this.track(material);
  }

  private track<T extends THREE.Material>(material: T): T {
    this.materials.push(material);
    return material;
  }
}

const LABEL_COLOR: Readonly<Record<LabelTone, number>> = {
  signal: PALETTE.signal,
  routeWhite: PALETTE.routeWhite,
  deckPaint: PALETTE.deckMark,
  wallPaint: PALETTE.wallMark,
  ink: PALETTE.ink,
};

// ------------------------------------------------------------------ sharing

let shared: Materials | null = null;
let users = 0;

/** The shared library. Pair every call with one `releaseMaterials()` in your dispose(). */
export function acquireMaterials(): Materials {
  shared ??= new Materials();
  users++;
  return shared;
}

/** Give the library back. The last release disposes everything it created. */
export function releaseMaterials(): void {
  if (users === 0) return;
  users--;
  if (users === 0 && shared) {
    shared.dispose();
    shared = null;
  }
}

// ------------------------------------------------------------------ geometry for `facade`

/** A stable 0..1 value from a position, so boxes that are given no seed still differ. */
function seedFromPosition(x: number, z: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** The four numbers of the `facadeStyle` attribute. */
function packFacadeStyle(style: FacadeStyle, defaultSeed: number, out: number[]): void {
  const roof = style.roof ?? 'deck';
  out[0] = PATTERN_ID[style.pattern ?? 'blank'];
  out[1] = style.seed ?? defaultSeed;
  out[2] = style.crown ?? STOREY;
  out[3] = COPING_ID[style.coping ?? 'full'] + 3 * ROOF_ID[roof === 'none' ? 'deck' : roof];
}

/** One face of a box: its outward normal and its corners, counter-clockwise seen from outside. */
type FaceCorner = readonly [x: 0 | 1, y: 0 | 1, z: 0 | 1];
interface BoxFace {
  /** Which wall this is; null for the top and the bottom. */
  side: FacadeSide | null;
  normal: readonly [number, number, number];
  corners: readonly [FaceCorner, FaceCorner, FaceCorner, FaceCorner];
}

const FACE_EAST: BoxFace = { side: 'e', normal: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] };
const FACE_WEST: BoxFace = { side: 'w', normal: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] };
const FACE_SOUTH: BoxFace = { side: 's', normal: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] };
const FACE_NORTH: BoxFace = { side: 'n', normal: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] };
const FACE_TOP: BoxFace = { side: null, normal: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] };
const FACE_BOTTOM: BoxFace = { side: null, normal: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] };

/**
 * Builds the box with the `facadeEdge` attribute the facade shader measures from:
 *   wall faces        distance from the face's left edge, from its right edge, below its top
 *                     edge, and above its foot (NO_BASE if it does not stand on a deck)
 *   top and bottom    distance from the west, east, north and south edges
 * "Left" is the edge with the smaller world coordinate along the face. `style` adds the per-box
 * attributes; without it they are expected per instance.
 */
function buildFacadeBox(box: AABB, style: FacadeBoxOptions | null, top: boolean, bottom: boolean): THREE.BufferGeometry {
  const faces = [FACE_EAST, FACE_WEST, FACE_SOUTH, FACE_NORTH];
  if (top) faces.push(FACE_TOP);
  if (bottom) faces.push(FACE_BOTTOM);

  const vertexCount = faces.length * 4;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const edges = new Float32Array(vertexCount * 4);
  const indices: number[] = [];
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  const baseBand = style?.baseBand ?? false;

  let vertex = 0;
  for (const face of faces) {
    const [nx, ny, nz] = face.normal;
    indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
    for (const [cx, cy, cz] of face.corners) {
      positions.set([box.minX + cx * sizeX, box.minY + cy * sizeY, box.minZ + cz * sizeZ], vertex * 3);
      normals.set([nx, ny, nz], vertex * 3);
      if (ny !== 0) {
        edges.set([cx * sizeX, (1 - cx) * sizeX, cz * sizeZ, (1 - cz) * sizeZ], vertex * 4);
      } else {
        const along = nx !== 0 ? cz : cx;
        const across = nx !== 0 ? sizeZ : sizeX;
        const standsOnDeck = baseBand === true || (baseBand !== false && face.side !== null && baseBand.includes(face.side));
        edges.set([along * across, (1 - along) * across, (1 - cy) * sizeY, standsOnDeck ? cy * sizeY : NO_BASE], vertex * 4);
      }
      vertex++;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('facadeEdge', new THREE.BufferAttribute(edges, 4));

  if (style) {
    const packed = [0, 0, 0, 0];
    packFacadeStyle(style, seedFromPosition(box.minX, box.minZ), packed);
    const tint = new THREE.Color(style.tint ?? NO_TINT);
    const styles = new Float32Array(vertexCount * 4);
    const tints = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      styles.set(packed, i * 4);
      tints.set([tint.r, tint.g, tint.b], i * 3);
    }
    geometry.setAttribute('facadeStyle', new THREE.BufferAttribute(styles, 4));
    geometry.setAttribute('facadeTint', new THREE.BufferAttribute(tints, 3));
  }
  return geometry;
}

/**
 * Geometry of one box for the `facade` material, in world space: a building, a free-standing
 * wall, a parapet. The caller owns it. Boxes made here all carry the same attributes, so any
 * number of them can be merged into one mesh (three's `mergeGeometries`) and drawn in one call,
 * each keeping its own pattern, seed and tint.
 *
 * The four walls are always built. The top follows `roof`; the underside is left out unless
 * `bottom` is set.
 */
export function createFacadeBoxGeometry(box: AABB, options: FacadeBoxOptions = {}): THREE.BufferGeometry {
  return buildFacadeBox(box, options, (options.roof ?? 'deck') !== 'none', options.bottom ?? false);
}

/**
 * An instanced field of building boxes: the way to draw hundreds of background towers in one
 * draw call. Made by `Materials.createTowerField`. Towers are axis-aligned and never rotated.
 */
export class TowerField {
  /**
   * Add this to the scene. It receives shadows and does not cast them; switch `castShadow` on
   * only for a field of towers that stand close enough to shade the course.
   */
  readonly mesh: THREE.InstancedMesh;

  private readonly styles: THREE.InstancedBufferAttribute;
  private readonly tints: THREE.InstancedBufferAttribute;
  private readonly matrix = new THREE.Matrix4();
  private readonly tint = new THREE.Color();
  private readonly packed = [0, 0, 0, 0];

  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, readonly capacity: number) {
    this.styles = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.tints = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    geometry.setAttribute('facadeStyle', this.styles);
    geometry.setAttribute('facadeTint', this.tints);
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.name = 'tower-field';
    this.mesh.count = 0;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
  }

  /** Number of towers added so far. */
  get count(): number {
    return this.mesh.count;
  }

  /** Adds a tower and returns its index. `roof` defaults to 'rimmed' here; the bottom is never drawn. */
  add(tower: TowerOptions): number {
    const index = this.mesh.count;
    if (index >= this.capacity) throw new Error(`TowerField: capacity of ${this.capacity} towers exceeded`);
    this.mesh.count = index + 1;
    this.set(index, tower);
    return index;
  }

  /** Replaces the tower at `index`. Call `commit()` afterwards. */
  set(index: number, tower: TowerOptions): void {
    this.matrix.makeScale(tower.width, tower.height, tower.depth).setPosition(tower.x, tower.top, tower.z);
    this.mesh.setMatrixAt(index, this.matrix);
    packFacadeStyle({ ...tower, roof: tower.roof ?? 'rimmed' }, seedFromPosition(tower.x, tower.z), this.packed);
    this.styles.set(this.packed, index * 4);
    this.tint.set(tower.tint ?? NO_TINT);
    this.tints.setXYZ(index, this.tint.r, this.tint.g, this.tint.b);
  }

  /** Uploads what was added or changed and refreshes the bounds used for culling. */
  commit(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.styles.needsUpdate = true;
    this.tints.needsUpdate = true;
    this.mesh.computeBoundingSphere();
    this.mesh.computeBoundingBox();
  }
}

// ------------------------------------------------------------------ geometry for `contactShadow`

/**
 * The decal that grounds a prop: lies flat on the deck at height `y`, darkest along the foot of
 * the footprint and gone `spread` metres outside it. Draw it with `contactShadow`; it neither
 * casts nor receives shadows. The caller owns the geometry; decals can be merged like any other.
 */
export function createContactShadowGeometry(minX: number, minZ: number, maxX: number, maxZ: number, y: number, spread = 0.45): THREE.BufferGeometry {
  // Nine patches: the footprint at full strength, and around it a border in which the texture
  // falls away. Stretching only the border keeps the falloff the same width for any footprint.
  const xs = [minX - spread, minX, maxX, maxX + spread];
  const zs = [minZ - spread, minZ, maxZ, maxZ + spread];
  const along = [0, 0.5, 0.5, 1];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      positions.push(xs[i], y, zs[j]);
      uvs.push(along[i], along[j]);
    }
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const a = j * 4 + i;
      // Counter-clockwise seen from above.
      indices.push(a, a + 4, a + 5, a, a + 5, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}
