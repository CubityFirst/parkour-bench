/**
 * The sky. One analytic function of direction that is drawn twice: by the dome behind the world,
 * and by glass, which mirrors it (see Materials). Both therefore always agree.
 *
 * Everything here is written in display colours (sRGB-encoded, exactly as they appear on screen)
 * and is neither tone-mapped nor fogged. World materials mix their fog in after tone mapping and
 * colour-space conversion, in display space too, so a horizon written as the haze colour meets the
 * fogged distance without a seam.
 */
import * as THREE from 'three';
import { DEG2RAD } from '../core/math';
import { PALETTE } from '../core/Palette';

// ------------------------------------------------------------------ GLSL literals from the palette

function glslVec3(r: number, g: number, b: number): string {
  return `vec3(${r.toFixed(6)}, ${g.toFixed(6)}, ${b.toFixed(6)})`;
}

/** Components (0..1) of a palette colour as it is displayed: sRGB-encoded. */
export function displayRgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 0xff) / 255, ((hex >> 8) & 0xff) / 255, (hex & 0xff) / 255];
}

/** GLSL `vec3` of a palette colour as displayed (sRGB-encoded). For shaders that write to the screen. */
export function glslDisplay(hex: number): string {
  const [r, g, b] = displayRgb(hex);
  return glslVec3(r, g, b);
}

/** GLSL `vec3` of a palette colour in the renderer's linear working space. For albedo and light. */
export function glslLinear(hex: number): string {
  const c = new THREE.Color(hex);
  return glslVec3(c.r, c.g, c.b);
}

// ------------------------------------------------------------------ the gradient

/** The cloudless gradient, by elevation above the horizon in degrees. */
const SKY_STOPS: ReadonlyArray<{ elevation: number; color: number }> = [
  { elevation: 0, color: PALETTE.haze },
  { elevation: 4, color: PALETTE.skyNearHorizon },
  { elevation: 12, color: PALETTE.skyLow },
  { elevation: 30, color: PALETTE.skyMid },
  { elevation: 90, color: PALETTE.skyZenith },
];

/**
 * Tangents of a monotone cubic through (xs, ys) (Fritsch-Carlson), so the gradient passes exactly
 * through every stop without overshooting between them. Both ends are flat: the horizon band
 * holds the haze colour before it turns blue, and the zenith is one calm field.
 */
function monotoneTangents(xs: readonly number[], ys: readonly number[]): number[] {
  const last = xs.length - 1;
  const tangents = new Array<number>(xs.length).fill(0);
  for (let i = 1; i < last; i++) {
    const before = xs[i] - xs[i - 1];
    const after = xs[i + 1] - xs[i];
    const slopeBefore = (ys[i] - ys[i - 1]) / before;
    const slopeAfter = (ys[i + 1] - ys[i]) / after;
    if (slopeBefore * slopeAfter > 0) {
      tangents[i] = (3 * (before + after)) / ((2 * after + before) / slopeBefore + (after + 2 * before) / slopeAfter);
    }
  }
  return tangents;
}

function buildSkyGlsl(): string {
  const heights = SKY_STOPS.map((stop) => Math.sin(stop.elevation * DEG2RAD));
  const colors = SKY_STOPS.map((stop) => displayRgb(stop.color));
  const tangents = [0, 1, 2].map((channel) => monotoneTangents(heights, colors.map((c) => c[channel])));

  const constants: string[] = [];
  const segments: string[] = [];
  for (let i = 0; i < SKY_STOPS.length; i++) {
    const [r, g, b] = colors[i];
    constants.push(`const float LOOK_SKY_Y${i} = ${heights[i].toFixed(6)};`);
    constants.push(`const vec3 LOOK_SKY_C${i} = ${glslVec3(r, g, b)};`);
    constants.push(`const vec3 LOOK_SKY_M${i} = ${glslVec3(tangents[0][i], tangents[1][i], tangents[2][i])};`);
    if (i === 0) continue;
    const a = i - 1;
    const guard = i < SKY_STOPS.length - 1 ? `if ( y < LOOK_SKY_Y${i} ) ` : '';
    segments.push(
      `  ${guard}return lookSkySegment( LOOK_SKY_C${a}, LOOK_SKY_C${i}, LOOK_SKY_M${a}, LOOK_SKY_M${i}, LOOK_SKY_Y${a}, LOOK_SKY_Y${i}, y );`,
    );
  }

  return /* glsl */ `
${constants.join('\n')}

vec3 lookSkySegment( vec3 c0, vec3 c1, vec3 m0, vec3 m1, float y0, float y1, float y ) {
  float h = y1 - y0;
  float t = ( y - y0 ) / h;
  float t2 = t * t;
  float t3 = t2 * t;
  return ( 2.0 * t3 - 3.0 * t2 + 1.0 ) * c0 + ( t3 - 2.0 * t2 + t ) * h * m0
       + ( 3.0 * t2 - 2.0 * t3 ) * c1 + ( t3 - t2 ) * h * m1;
}

// Display colour of the clear sky where the sine of the elevation is y (the y of a unit
// direction). At the horizon and everywhere below it this is exactly the haze colour.
vec3 lookSkyGradient( float y ) {
  if ( y <= 0.0 ) return LOOK_SKY_C0;
  y = min( y, 1.0 );
${segments.join('\n')}
}
`;
}

/**
 * GLSL source of `vec3 lookSkyGradient( float y )`: the display colour of the clear sky at
 * sin(elevation) = y, with the palette baked in. Include it in any fragment shader that has to
 * show or mirror the sky.
 */
export const SKY_GLSL: string = buildSkyGlsl();

// ------------------------------------------------------------------ the dome

/** Angular radius of the sun's disc. Far larger than the real sun: it has to read as a graphic. */
const SUN_RADIUS = 1.2 * DEG2RAD;

/**
 * A contrail is a straight line at altitude, so from below it follows a great circle. `top` is
 * the elevation of its highest point, which lies at compass bearing `topBearing` (degrees
 * clockwise from north).
 */
interface TrailCircle {
  /** Unit normal of the plane holding the circle. */
  normal: THREE.Vector3;
  /** Unit direction on the circle from which angles along the trail are measured. */
  origin: THREE.Vector3;
  /** Unit direction a quarter turn further along the trail. */
  tangent: THREE.Vector3;
}

function compassDirection(bearing: number, elevation: number, out: THREE.Vector3): THREE.Vector3 {
  const b = bearing * DEG2RAD;
  const e = elevation * DEG2RAD;
  // +X is east and -Z is north.
  return out.set(Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e));
}

/** The crisp trail: parallel to the north-south axis, so it converges on the northern horizon. */
function crispTrail(): TrailCircle {
  const origin = new THREE.Vector3(0, 0, -1);
  const tangent = compassDirection(90, 64, new THREE.Vector3());
  return { normal: new THREE.Vector3().crossVectors(origin, tangent).normalize(), origin, tangent };
}

/** The older trail, which crosses the crisp one `crossing` radians along it at `angle` degrees. */
function crossingTrail(crisp: TrailCircle, crossing: number, angle: number): TrailCircle {
  const origin = new THREE.Vector3()
    .addScaledVector(crisp.origin, Math.cos(crossing))
    .addScaledVector(crisp.tangent, Math.sin(crossing));
  const along = new THREE.Vector3()
    .addScaledVector(crisp.origin, -Math.sin(crossing))
    .addScaledVector(crisp.tangent, Math.cos(crossing));
  const tangent = new THREE.Vector3()
    .addScaledVector(along, Math.cos(angle * DEG2RAD))
    .addScaledVector(crisp.normal, Math.sin(angle * DEG2RAD));
  return { normal: new THREE.Vector3().crossVectors(origin, tangent).normalize(), origin, tangent };
}

const SKY_VERTEX = /* glsl */ `
varying vec3 vSkyRay;

void main() {
  // One triangle that covers the screen. The view ray through each corner is rebuilt from the
  // projection and turned into world space, so the sky needs no geometry of its own and cannot
  // be clipped by the far plane.
  vec3 ray = vec3( position.x / projectionMatrix[ 0 ][ 0 ], position.y / projectionMatrix[ 1 ][ 1 ], - 1.0 );
  vSkyRay = ( vec4( ray, 0.0 ) * viewMatrix ).xyz;
  gl_Position = vec4( position.xy, 1.0, 1.0 );
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uCrispNormal;
uniform vec3 uCrispOrigin;
uniform vec3 uCrispTangent;
uniform vec3 uOldNormal;
uniform vec3 uOldOrigin;
uniform vec3 uOldTangent;

varying vec3 vSkyRay;

const vec3 SKY_SUN_DISC = ${glslDisplay(PALETTE.sunDisc)};
const float SKY_SUN_RADIUS = ${SUN_RADIUS.toFixed(6)};
const float SKY_TURN = 6.283185307;

${SKY_GLSL}

float skyHash( float n ) {
  return fract( sin( n * 91.3458 ) * 47453.5453 );
}

float skyHash2( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}

float skyNoise( float x ) {
  float cell = floor( x );
  float f = x - cell;
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( skyHash( cell ), skyHash( cell + 1.0 ), f );
}

// Height (as the sine of the elevation) of a row of far-off buildings at the given bearing, in
// turns. Stepped like a skyline: a mass of roofs side by side at uneven heights, and standing
// out of it, in fewer than half of the cells, a tower of its own width and height.
float skylineHeight( float turn, float cells, float seed, float tallest ) {
  float mass = 0.16 + 0.26 * skyHash( floor( turn * cells * 3.0 ) * 0.73 + seed + 3.0 );
  float x = turn * cells;
  float cell = floor( x );
  float rise = skyHash( cell * 1.37 + seed );
  float width = 0.2 + 0.5 * skyHash( cell * 2.11 + seed + 7.0 );
  float tower = step( abs( x - cell - 0.5 ) * 2.0, width ) * step( 0.55, rise ) * ( 0.45 + 1.22 * ( rise - 0.55 ) );
  return tallest * max( mass, tower );
}

// How much of the pixel a skyline layer covers. Three taps across the pixel soften the vertical
// edges of the blocks; the tops are softened by the pixel's height.
float skylineCover( float turn, float y, vec2 pixel, float cells, float seed, float tallest ) {
  float cover = 0.0;
  for ( int i = - 1; i <= 1; i ++ ) {
    float h = skylineHeight( turn + float( i ) * pixel.x * 0.333, cells, seed, tallest );
    cover += 1.0 - smoothstep( h - pixel.y, h + pixel.y, y );
  }
  return cover * 0.333333;
}

// Opacity of a trail lying on the great circle with the given plane normal.
//   span    angles along the trail from its origin where it starts and where it has faded out
//   width   half width at those two ends, as the sine of the angle
//   soft    0 for a hard-edged line, 1 for a band blown out by the wind
// "along" returns the position along the trail, 0..1.
float skyTrail( vec3 dir, vec3 normal, vec3 origin, vec3 tangent, vec2 span, vec2 width, float soft, float pixel, out float along ) {
  float offset = abs( dot( dir, normal ) );
  float s = atan( dot( dir, tangent ), dot( dir, origin ) );
  along = clamp( ( s - span.x ) / ( span.y - span.x ), 0.0, 1.0 );
  // A trail keeps its real width, so it narrows as it recedes toward the horizon.
  float w = mix( width.x, width.y, along ) * mix( 0.3, 1.0, smoothstep( 0.0, 0.7, dir.y ) );
  // Thinner than a pixel, a hard line has to fade instead of breaking up.
  float hard = ( 1.0 - smoothstep( max( w - pixel, 0.0 ), w + pixel, offset ) ) * min( 1.0, w / pixel );
  float blown = exp( - offset * offset / ( w * w ) );
  float ends = smoothstep( span.x, span.x + mix( 0.05, 0.3, soft ), s ) * ( 1.0 - smoothstep( mix( span.x, span.y, 0.55 ), span.y, s ) );
  return mix( hard, blown, soft ) * ends * smoothstep( 0.015, 0.16, dir.y );
}

void main() {
  vec3 dir = normalize( vSkyRay );
  float pixel = max( length( fwidth( dir ) ), 1e-5 );
  vec3 color = lookSkyGradient( dir.y );

  // ---- two contrails
  if ( dir.y > 0.0 ) {
    float along;
    // The old one first, so the crisp one crosses over it. Its density wanders along its length.
    float old = skyTrail( dir, uOldNormal, uOldOrigin, uOldTangent, vec2( - 0.7, 0.75 ), vec2( 0.011, 0.024 ), 1.0, pixel, along );
    old *= 0.5 + 0.5 * skyNoise( along * 14.0 + 2.0 );
    color = mix( color, SKY_SUN_DISC, 0.3 * old );

    float crisp = skyTrail( dir, uCrispNormal, uCrispOrigin, uCrispTangent, vec2( 0.05, 2.05 ), vec2( 0.0016, 0.0052 ), 0.0, pixel, along );
    color = mix( color, SKY_SUN_DISC, crisp * mix( 0.9, 0.5, along ) );
  }

  // ---- the sun: a clean disc, a tight halo, and a broad faint glow of forward scatter
  float fromSun = length( dir - uSun );
  float disc = 1.0 - smoothstep( SKY_SUN_RADIUS - pixel, SKY_SUN_RADIUS + pixel, fromSun );
  float halo = 0.5 * exp( - max( fromSun - SKY_SUN_RADIUS, 0.0 ) * 30.0 );
  float glow = 0.24 * exp( - fromSun * 1.9 );
  color = mix( color, SKY_SUN_DISC, clamp( disc + halo + glow, 0.0, 1.0 ) );

  // ---- the city beyond the last geometry: two rows of silhouettes that dissolve at their feet
  if ( dir.y > - 0.004 && dir.y < 0.04 ) {
    float turn = atan( dir.x, - dir.z ) / SKY_TURN;
    float level = max( length( dir.xz ), 1e-3 );
    vec2 footprint = vec2( length( fwidth( dir.xz ) ) / ( SKY_TURN * level ), fwidth( dir.y ) );
    float dissolve = smoothstep( 0.0, 0.011, dir.y );
    float farRow = skylineCover( turn, dir.y, footprint, 420.0, 11.0, 0.013 );
    color = mix( color, LOOK_SKY_C0 * 0.97, farRow * dissolve );
    float nearRow = skylineCover( turn, dir.y, footprint, 190.0, 37.0, 0.024 );
    color = mix( color, LOOK_SKY_C0 * 0.94, nearRow * dissolve );
  }

  // Half a code value of noise keeps the long gradient from banding.
  color += ( skyHash2( gl_FragCoord.xy ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}
`;

/**
 * The sky dome: gradient, sun, two contrails and the silhouette of the city beyond the horizon.
 * It is a single screen-covering triangle drawn before everything else, so it follows the camera
 * by construction. Add `mesh` to the scene.
 */
export class SkyDome {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  /** @param sunDirection unit vector pointing from the world toward the sun */
  constructor(sunDirection: THREE.Vector3) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

    const crisp = crispTrail();
    const old = crossingTrail(crisp, 0.92, 35);
    const material = new THREE.ShaderMaterial({
      name: 'sky',
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uSun: { value: sunDirection.clone().normalize() },
        uCrispNormal: { value: crisp.normal },
        uCrispOrigin: { value: crisp.origin },
        uCrispTangent: { value: crisp.tangent },
        uOldNormal: { value: old.normal },
        uOldOrigin: { value: old.origin },
        uOldTangent: { value: old.tangent },
      },
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'sky';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    // Before every other opaque object: nothing is depth-tested against it.
    this.mesh.renderOrder = -1_000_000;
    this.mesh.matrixAutoUpdate = false;
  }

  setSunDirection(direction: THREE.Vector3): void {
    this.mesh.material.uniforms.uSun.value.copy(direction).normalize();
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
