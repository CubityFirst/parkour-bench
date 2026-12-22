import * as THREE from 'three';
import { glslFloat, sunVector } from './atmosphere';
import { FullscreenQuad, fullscreenMaterial } from './fullscreen';

/**
 * The cloud layer, ray-marched once at start-up into a texture. The marcher runs through a real
 * volume (flat-based cumulus towers standing in a ring around the city, wisps of cirrus above), so
 * the clouds have proper self-shadowing, yet a frame only pays for a single texture fetch.
 *
 * The map is a stereographic view of the sky dome: zenith in the middle, horizon near the rim.
 * That projection has no seam and no pole, keeps shapes undistorted and spends most of its texels
 * near the horizon, exactly where the cumulus band is.
 *
 * Contents: sqrt( radiance * coverage / CLOUD_RANGE ), coverage.
 */
const MAP_SIZE = 2048;
const NOISE_SIZE = 128;
/** Baked in tiles so that a slow GPU is never blocked by one very long draw call. */
const TILES = 4;
/** Zenith-to-rim radius of the map in units of the horizon radius; leaves room below the horizon. */
const RIM = 1.04;
const CLOUD_RANGE = 2;

/** GLSL: radiance (premultiplied) and coverage of the clouds in a world direction. */
export const CLOUD_LOOKUP_GLSL = /* glsl */ `
vec4 cloudLookup( sampler2D map, vec3 dir ) {
  vec4 texel = texture2D( map, 0.5 + dir.xz / ( max( 1.0 + dir.y, 0.5 ) * ${glslFloat(2 * RIM)} ) );
  return vec4( texel.rgb * texel.rgb * ${glslFloat(CLOUD_RANGE)}, texel.a );
}`;

/** Tiling noise volume: R = billowy base shape, G / B = medium and fine cauliflower lumps, A = smooth noise. */
const NOISE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform float uSlice;

vec3 hash3( vec3 p, float period ) {
  uvec3 q = uvec3( ivec3( mod( p, period ) ) );
  q = q * 1664525u + 1013904223u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  q ^= q >> 16u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  return vec3( q >> 8u ) / 16777216.0;
}
float gradientNoise( vec3 p, float period ) {
  vec3 i = floor( p ), f = fract( p );
  vec3 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  float n[ 8 ];
  for ( int k = 0; k < 8; k ++ ) {
    vec3 corner = vec3( k & 1, ( k >> 1 ) & 1, ( k >> 2 ) & 1 );
    n[ k ] = dot( hash3( i + corner, period ) * 2.0 - 1.0, f - corner );
  }
  vec4 x = mix( vec4( n[ 0 ], n[ 2 ], n[ 4 ], n[ 6 ] ), vec4( n[ 1 ], n[ 3 ], n[ 5 ], n[ 7 ] ), u.x );
  vec2 y = mix( x.xz, x.yw, u.y );
  return mix( y.x, y.y, u.z );
}
/** Inverted cell noise: 1 at the cell points, falling off like stacked balls. */
float billow( vec3 p, float period ) {
  vec3 i = floor( p ), f = fract( p );
  float nearest = 1.0;
  for ( int z = -1; z <= 1; z ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) {
    vec3 cell = vec3( x, y, z );
    vec3 toPoint = cell + hash3( i + cell, period ) - f;
    nearest = min( nearest, dot( toPoint, toPoint ) );
  }
  return 1.0 - sqrt( nearest );
}
float billows( vec3 p, float period ) {
  return billow( p * period, period ) * 0.6 + billow( p * period * 2.0, period * 2.0 ) * 0.27 + billow( p * period * 4.0, period * 4.0 ) * 0.13;
}
void main() {
  vec3 p = vec3( vUv, uSlice );
  float smoothNoise = 0.0, weight = 0.5;
  for ( float period = 4.0; period < 33.0; period *= 2.0 ) {
    smoothNoise += gradientNoise( p * period, period ) * weight;
    weight *= 0.5;
  }
  smoothNoise = clamp( smoothNoise * 0.95 + 0.5, 0.0, 1.0 );
  float base = billows( p, 4.0 );
  gl_FragColor = vec4( mix( base, smoothNoise, 0.3 ), billows( p, 7.0 ), billows( p, 16.0 ), smoothNoise );
}`;

/** Lengths in kilometres, camera at the origin. */
const CLOUD_FRAGMENT = /* glsl */ `
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D tNoise;

const vec3 SUN = vec3( ${glslFloat(sunVector.x)}, ${glslFloat(sunVector.y)}, ${glslFloat(sunVector.z)} );
const float BASE = 0.95;
const float TOP = 3.7;
const float FAR = 17.0;
const float EXTINCTION = 42.0;

vec4 noise( vec3 p ) { return textureLod( tNoise, p, 0.0 ); }

/** How high the cumulus towers reach at a place on the ground, 0..1 of the layer. */
float towerHeight( vec2 p ) {
  float distance = length( p );
  float ring = smoothstep( 3.6, 6.5, distance ) * ( 1.0 - 0.55 * smoothstep( 11.0, 17.0, distance ) );
  float clusters = noise( vec3( p / 21.0, 0.37 ) ).a;
  float towers = noise( vec3( p / 9.5, 0.81 ) ).r;
  float height = smoothstep( 0.36, 0.72, clusters * 0.62 + towers * 0.42 );
  // Leave the sun itself and its surroundings open.
  float sunSide = max( dot( p / max( distance, 0.01 ), normalize( SUN.xz ) ), 0.0 );
  return height * ring * ( 1.0 - 0.5 * sunSide * sunSide );
}

float cloudDensity( vec3 p, float tower ) {
  float height = ( p.y - BASE ) / ( TOP - BASE );
  // Flat base, body that narrows towards a rounded top.
  float envelope = clamp( ( tower - height ) * 2.6, 0.0, 1.0 ) * smoothstep( 0.0, 0.07, height );
  if ( envelope <= 0.0 ) return 0.0;
  float shape = noise( p / 5.2 ).r;
  float body = clamp( ( shape - ( 1.0 - envelope ) ) / max( envelope, 0.05 ), 0.0, 1.0 );
  if ( body <= 0.0 ) return 0.0;
  vec3 q = p / 2.1;
  float lumps = smoothstep( 0.22, 0.8, noise( q ).g * 0.68 + noise( q * 1.37 + 0.31 ).b * 0.32 );
  return clamp( body * 2.2 - ( 1.0 - lumps ) * 1.05, 0.0, 1.0 );
}

float sunDepth( vec3 p ) {
  float depth = 0.0, travelled = 0.0, stride = 0.035;
  for ( int i = 0; i < 6; i ++ ) {
    vec3 q = p + SUN * ( travelled + stride * 0.5 );
    depth += cloudDensity( q, towerHeight( q.xz ) ) * stride;
    travelled += stride;
    stride *= 1.75;
  }
  return depth * EXTINCTION;
}

float phase( float cosine, float g ) {
  return ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * cosine, 1.5 );
}

vec4 cumulus( vec3 dir ) {
  if ( dir.y < 0.012 ) return vec4( 0.0 );
  float t = max( BASE / dir.y, 3.4 );
  float end = min( TOP / dir.y, FAR );
  float cosine = dot( dir, SUN );
  float transmittance = 1.0;
  vec3 light = vec3( 0.0 );
  float hazeDistance = 0.0;
  const float FINE = 0.034;
  for ( int i = 0; i < 260; i ++ ) {
    if ( t >= end || transmittance < 0.012 ) break;
    vec3 p = dir * t;
    float tower = towerHeight( p.xz );
    float height = ( p.y - BASE ) / ( TOP - BASE );
    if ( tower <= height ) { t += FINE * 2.6; continue; }
    float density = cloudDensity( p, tower );
    if ( density > 0.002 ) {
      float toSun = sunDepth( p );
      // Three octaves of ever softer, more isotropic scattering stand in for multiple scattering.
      float direct = 0.0, gain = 1.0;
      for ( int k = 0; k < 3; k ++ ) {
        direct += gain * exp( - toSun * gain * gain ) * mix( phase( cosine, 0.55 * gain ), 1.0, 0.55 );
        gain *= 0.52;
      }
      float hollow = 1.0 - exp( - density * 5.0 );
      float open = 0.35 + 0.65 * height;
      vec3 radiance = vec3( 0.72, 0.68, 0.61 ) * direct * mix( 0.6, 1.0, hollow )
        + vec3( 0.20, 0.31, 0.46 ) * open + vec3( 0.26, 0.35, 0.46 ) * ( 1.0 - height );
      float step = 1.0 - exp( - density * EXTINCTION * FINE );
      light += transmittance * step * radiance;
      hazeDistance += transmittance * step * t;
      transmittance *= 1.0 - step;
    }
    t += FINE;
  }
  float coverage = 1.0 - transmittance;
  if ( coverage < 0.004 ) return vec4( 0.0 );
  // Distant clouds dissolve into the horizon behind them.
  float clear = exp( - pow( hazeDistance / coverage / 15.5, 3.0 ) ) * smoothstep( 0.012, 0.09, dir.y );
  return vec4( light, coverage ) * clear;
}

/** Thin fibres of ice high above, combed in one direction. */
vec4 cirrus( vec3 dir ) {
  if ( dir.y < 0.05 ) return vec4( 0.0 );
  vec2 p = dir.xz * 8.0 / ( dir.y + 0.07 );
  p = mat2( 0.83, 0.56, -0.56, 0.83 ) * p;
  vec2 bend = vec2( noise( vec3( p / 61.0, 0.13 ) ).a, noise( vec3( p / 61.0, 0.57 ) ).a ) - 0.5;
  p += bend * 3.0;
  float patches = smoothstep( 0.46, 0.8, noise( vec3( p / 74.0, 0.29 ) ).a );
  float fibres = noise( vec3( p.x / 44.0, p.y / 15.0, 0.71 ) ).a * 0.45
    + noise( vec3( p.x / 24.0, p.y / 5.0, 0.43 ) ).a * 0.33
    + noise( vec3( p.x / 11.0, p.y / 2.1, 0.17 ) ).a * 0.22;
  float amount = patches * smoothstep( 0.38, 0.78, fibres ) * 0.5 * smoothstep( 0.1, 0.45, dir.y );
  return vec4( vec3( 1.02, 1.03, 1.05 ), 1.0 ) * amount;
}

void main() {
  vec2 plane = ( vUv - 0.5 ) * ${glslFloat(2 * RIM)};
  float r2 = dot( plane, plane );
  vec3 dir = vec3( 2.0 * plane.x, 1.0 - r2, 2.0 * plane.y ) / ( 1.0 + r2 );
  vec4 near = cumulus( dir );
  vec4 color = near + cirrus( dir ) * ( 1.0 - near.a );
  gl_FragColor = vec4( sqrt( clamp( color.rgb / ${glslFloat(CLOUD_RANGE)}, 0.0, 1.0 ) ), color.a );
}`;

export class CloudMap {
  private readonly target = new THREE.WebGLRenderTarget(MAP_SIZE, MAP_SIZE, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 4,
  });

  get texture(): THREE.Texture {
    return this.target.texture;
  }

  /** Renders the map. Also called again when the browser had to rebuild the WebGL context. */
  bake(renderer: THREE.WebGLRenderer): void {
    const previousTarget = renderer.getRenderTarget();
    const noise = new THREE.WebGL3DRenderTarget(NOISE_SIZE, NOISE_SIZE, NOISE_SIZE, { depthBuffer: false });
    noise.texture.minFilter = noise.texture.magFilter = THREE.LinearFilter;
    noise.texture.wrapS = noise.texture.wrapT = noise.texture.wrapR = THREE.RepeatWrapping;

    const quad = new FullscreenQuad(renderer);
    const noiseMaterial = fullscreenMaterial(NOISE_FRAGMENT, { uSlice: { value: 0 } });
    for (let slice = 0; slice < NOISE_SIZE; slice++) {
      noiseMaterial.uniforms.uSlice.value = (slice + 0.5) / NOISE_SIZE;
      quad.draw(noiseMaterial, noise, slice);
    }

    const cloudMaterial = fullscreenMaterial(CLOUD_FRAGMENT, { tNoise: { value: noise.texture } });
    const { target } = this;
    const tile = MAP_SIZE / TILES;
    renderer.initRenderTarget(target);
    target.scissorTest = true;
    for (let i = 0; i < TILES * TILES; i++) {
      target.scissor.set((i % TILES) * tile, Math.floor(i / TILES) * tile, tile, tile);
      // Mipmaps are rebuilt after every draw; once, after the last tile, is enough.
      target.texture.generateMipmaps = i === TILES * TILES - 1;
      quad.draw(cloudMaterial, target);
    }
    target.scissorTest = false;

    renderer.setRenderTarget(previousTarget);
    quad.dispose();
    noiseMaterial.dispose();
    cloudMaterial.dispose();
    noise.dispose();
  }

  dispose(): void {
    this.target.dispose();
  }
}
