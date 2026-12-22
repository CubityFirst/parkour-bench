import * as THREE from 'three';
import { fullscreenMaterial, type FullscreenQuad } from './fullscreen';

/** Reach of the contact shading in metres, and the view distance over which it fades out. */
const RADIUS = 0.95;
const FADE = { from: 35, to: 90 };

/**
 * Half-resolution contact shading from the depth buffer.
 * Eight taps per pixel with a rotation that repeats every 4x4 pixels, so that the 4x4 blur below
 * removes the pattern exactly: no noise, and nothing that swims when the camera moves.
 * Output: R = openness, G = view distance (for the depth-aware blur).
 */
const OCCLUSION = /* glsl */ `
uniform sampler2D tDepth;
uniform vec2 uClip;
uniform vec4 uUnproject;

const float RADIUS = ${RADIUS.toFixed(2)};
const int TAPS = 8;
const float STRENGTH = 2.8;

float viewDistance( ivec2 pixel ) {
  float depth = texelFetch( tDepth, pixel, 0 ).r;
  return uClip.x * uClip.y / ( uClip.y - depth * ( uClip.y - uClip.x ) );
}
vec3 viewPosition( ivec2 pixel ) {
  float z = viewDistance( pixel );
  return vec3( ( ( vec2( pixel ) + 0.5 ) * uUnproject.xy - uUnproject.zw ) * z, - z );
}
void main() {
  ivec2 pixel = ivec2( gl_FragCoord.xy ) * 2;
  ivec2 last = textureSize( tDepth, 0 ) - 1;
  vec3 centre = viewPosition( pixel );
  float z = - centre.z;
  if ( z > ${FADE.to.toFixed(1)} ) { gl_FragColor = vec4( 1.0, z, 0.0, 1.0 ); return; }

  // Normal from the flatter neighbour on each axis, so silhouettes do not bend it.
  vec3 left = centre - viewPosition( pixel - ivec2( 2, 0 ) );
  vec3 right = viewPosition( pixel + ivec2( 2, 0 ) ) - centre;
  vec3 below = centre - viewPosition( pixel - ivec2( 0, 2 ) );
  vec3 above = viewPosition( pixel + ivec2( 0, 2 ) ) - centre;
  bool useLeft = pixel.x >= 2 && ( abs( left.z ) < abs( right.z ) || pixel.x + 2 > last.x );
  bool useBelow = pixel.y >= 2 && ( abs( below.z ) < abs( above.z ) || pixel.y + 2 > last.y );
  vec3 dx = useLeft ? left : right;
  vec3 dy = useBelow ? below : above;
  vec3 normal = normalize( cross( dx, dy ) );

  float reach = min( RADIUS / ( z * uUnproject.y ), 220.0 );
  // Ordered 4x4 pattern: every pixel of a cell looks in different directions.
  ivec2 cell = ivec2( gl_FragCoord.xy );
  int mixed = cell.x ^ cell.y;
  float turn = float( ( ( mixed & 1 ) << 3 ) | ( ( cell.y & 1 ) << 2 ) | ( mixed & 2 ) | ( ( cell.y >> 1 ) & 1 ) ) / 16.0;
  float bias = 0.012 + 0.0016 * z;
  float sum = 0.0;
  for ( int i = 0; i < TAPS; i ++ ) {
    float along = ( float( i ) + turn + 0.06 ) / float( TAPS );
    float angle = float( i ) * 2.399963 + turn * 6.2831853;
    ivec2 tap = pixel + ivec2( vec2( cos( angle ), sin( angle ) ) * along * reach );
    vec3 v = viewPosition( clamp( tap, ivec2( 0 ), last ) ) - centre;
    float d2 = dot( v, v ) + 1e-4;
    // Bounded per tap (cosine above the surface, soft range limit), so no single tap can stand out.
    float cosine = ( dot( v, normal ) - bias ) * inversesqrt( d2 );
    sum += max( cosine, 0.0 ) * max( 1.0 - d2 / ( RADIUS * RADIUS ), 0.0 );
  }
  float occlusion = sum * STRENGTH / float( TAPS );
  float fade = 1.0 - smoothstep( ${FADE.from.toFixed(1)}, ${FADE.to.toFixed(1)}, z );
  gl_FragColor = vec4( max( 1.0 - occlusion * fade, 0.0 ), z, 0.0, 1.0 );
}`;

const BLUR = /* glsl */ `
uniform sampler2D tSource;
void main() {
  ivec2 pixel = ivec2( gl_FragCoord.xy );
  ivec2 last = textureSize( tSource, 0 ) - 1;
  float z = texelFetch( tSource, pixel, 0 ).g;
  float sum = 0.0, weight = 0.0;
  for ( int y = -2; y < 2; y ++ ) for ( int x = -2; x < 2; x ++ ) {
    vec2 tap = texelFetch( tSource, clamp( pixel + ivec2( x, y ), ivec2( 0 ), last ), 0 ).rg;
    float w = max( 1.0 - abs( tap.g - z ) / ( 0.15 + 0.08 * z ), 0.001 );
    sum += tap.r * w;
    weight += w;
  }
  gl_FragColor = vec4( sum / weight, 0.0, 0.0, 1.0 );
}`;

export class AmbientOcclusion {
  private readonly raw = halfTarget();
  private readonly smooth = halfTarget();
  private readonly occlusion = fullscreenMaterial(OCCLUSION, {
    tDepth: { value: null },
    uClip: { value: new THREE.Vector2() },
    uUnproject: { value: new THREE.Vector4() },
  });
  private readonly blur = fullscreenMaterial(BLUR, { tSource: { value: this.raw.texture } });

  get texture(): THREE.Texture {
    return this.smooth.texture;
  }

  /** @param width full resolution */
  setSize(width: number, height: number): void {
    this.raw.setSize(width >> 1, height >> 1);
    this.smooth.setSize(width >> 1, height >> 1);
  }

  render(quad: FullscreenQuad, depth: THREE.Texture, camera: THREE.PerspectiveCamera): void {
    const { uniforms } = this.occlusion;
    const tanY = Math.tan((camera.fov * Math.PI) / 360);
    const tanX = tanY * camera.aspect;
    const { width, height } = depth as THREE.DepthTexture;
    uniforms.tDepth.value = depth;
    uniforms.uClip.value.set(camera.near, camera.far);
    // The menu shifts the lens, which moves the centre of the projection.
    const { elements } = camera.projectionMatrix;
    const left = tanX * (1 - elements[8]);
    const bottom = tanY * (1 - elements[9]);
    uniforms.uUnproject.value.set((2 * tanX) / width, (2 * tanY) / height, left, bottom);
    quad.draw(this.occlusion, this.raw);
    quad.draw(this.blur, this.smooth);
  }

  dispose(): void {
    this.raw.dispose();
    this.smooth.dispose();
    this.occlusion.dispose();
    this.blur.dispose();
  }
}

function halfTarget(): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGFormat, type: THREE.HalfFloatType, depthBuffer: false });
}
