import * as THREE from 'three';
import { AmbientOcclusion } from './AmbientOcclusion';
import { FullscreenQuad, fullscreenMaterial } from './fullscreen';

export interface PostQuality {
  /** MSAA samples of the scene target */
  samples: number;
  bloom: boolean;
  /** Contact shading from the depth buffer. */
  occlusion: boolean;
  /** Taps along the radial speed blur. */
  blurTaps: number;
}

/** Scene -> quarter resolution. Keeps only what is brighter than a sunlit roof. */
const BRIGHT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
vec4 tap( vec2 offset ) {
  vec3 c = min( texture2D( tSource, vUv + offset * uTexel ).rgb, vec3( 16.0 ) );
  float level = max( c.r, max( c.g, c.b ) );
  // Weighting by brightness keeps single glints from flickering through the whole chain.
  return vec4( c * smoothstep( 0.85, 1.9, level ), 1.0 ) / ( 1.0 + level );
}
void main() {
  vec4 sum = tap( vec2( -1.0, -1.0 ) ) + tap( vec2( 1.0, -1.0 ) ) + tap( vec2( -1.0, 1.0 ) ) + tap( vec2( 1.0, 1.0 ) );
  gl_FragColor = vec4( sum.rgb / sum.a, 1.0 );
}`;

const DOWN = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D( tSource, vUv ).rgb * 4.0;
  c += texture2D( tSource, vUv + vec2( -1.0, -1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 1.0, -1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( -1.0, 1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 1.0, 1.0 ) * uTexel ).rgb;
  gl_FragColor = vec4( c / 8.0, 1.0 );
}`;

const UP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D( tSource, vUv + vec2( -2.0, 0.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 2.0, 0.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 0.0, 2.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 0.0, -2.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( -1.0, 1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( 1.0, 1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( -1.0, -1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( 1.0, -1.0 ) * uTexel ).rgb * 2.0;
  gl_FragColor = vec4( c / 12.0, 1.0 );
}`;

const COMPOSITE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tOcclusion;
uniform float uExposure;
uniform float uBloom;
uniform float uSpeed;
uniform float uFade;

float interleavedNoise( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }

/** Rim mask of the speed blur: 0 in a wide oval around the centre, 1 towards the corners. */
float rim( vec2 centred ) {
  return smoothstep( 0.26, 0.86, length( centred * vec2( 1.42, 1.18 ) ) );
}

/** Linear up to the shoulder, then a soft roll-off that still separates white from brighter white. */
vec3 toneMap( vec3 color ) {
  const float SHOULDER = 0.82;
  const float RANGE = 1.0 - SHOULDER;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak <= SHOULDER ) return color;
  float mapped = SHOULDER + RANGE * ( 1.0 - exp( ( SHOULDER - peak ) / RANGE * 0.92 ) );
  color *= mapped / peak;
  // Very bright colours bleach towards white, reds last.
  return mix( color, vec3( mapped ), 1.0 - 1.0 / ( 0.12 * ( peak - mapped ) + 1.0 ) );
}
vec3 toSrgb( vec3 c ) {
  return mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
}

void main() {
  vec2 centred = vUv - 0.5;
  float edge = rim( centred ) * uSpeed;
  vec3 color;
  if ( edge > 0.004 ) {
    // Streaks along the direction of travel, only at the rim; the centre always stays sharp.
    vec2 stride = centred * edge * ( -0.13 / float( BLUR_TAPS ) );
    float jitter = interleavedNoise( gl_FragCoord.xy ) - 0.35 * float( BLUR_TAPS );
    color = vec3( 0.0 );
    for ( int i = 0; i < BLUR_TAPS; i ++ ) color += texture2D( tScene, vUv + stride * ( float( i ) + jitter ) ).rgb;
    color /= float( BLUR_TAPS );
  } else {
    color = texture2D( tScene, vUv ).rgb;
  }
#ifdef OCCLUSION
  // Only skylight is missing in a corner: the shading leans blue and hardly touches sunlit surfaces.
  // It fades out where the image is blurred.
  float open = texture2D( tOcclusion, vUv ).r;
  float exempt = 0.6 * smoothstep( 0.35, 0.85, dot( color, vec3( 0.3, 0.59, 0.11 ) ) );
  open = mix( open, 1.0, max( exempt, min( edge * 5.0, 1.0 ) ) );
  color *= mix( vec3( 0.34, 0.43, 0.56 ), vec3( 1.0 ), open );
#endif
#ifdef BLOOM
  color += texture2D( tBloom, vUv ).rgb * uBloom;
#endif
  color *= uExposure;

  // Route red in the shade would sink to wine: lift pure warm colours while they are dark.
  float warm = smoothstep( 0.62, 0.95, 1.0 - max( color.g, color.b ) / max( color.r, 1e-3 ) );
  color.r += warm * 0.7 * color.r * max( 1.0 - color.r, 0.0 );
  color.gb *= 1.0 - 0.45 * warm;

  color = toSrgb( toneMap( color ) );
  // Contrast, with the shadows leaning towards clean blue.
  color = mix( color, color * color * ( 3.0 - 2.0 * color ), 0.3 );
  float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( mix( vec3( luma ), color, 1.04 ), 0.0 );
  color *= 1.0 - vec3( 0.26, 0.21, 0.15 ) * smoothstep( 0.12, 0.6, dot( centred, centred ) );
  color = mix( color, vec3( 1.0 ), uFade );
  color += ( interleavedNoise( gl_FragCoord.xy + 17.0 ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}`;

const BLOOM_LEVELS = 5;

/** HDR scene target (MSAA) -> small bloom chain -> one composite pass with tone mapping and grading. */
export class PostPipeline {
  exposure = 1.06;
  bloom = 0.16;
  /** 0..1 radial blur at the screen edge. */
  speed = 0;
  /** 0..1 fade to white, used for respawns. */
  fade = 0;

  private readonly quad: FullscreenQuad;
  private readonly occlusion = new AmbientOcclusion();
  private target = sceneTarget(4, 4, 0, false);
  /** Bloom levels: a quarter of the resolution, then half of the previous one each. */
  private readonly chain = Array.from(
    { length: BLOOM_LEVELS },
    // Packed 11-bit floats: half the bandwidth, and nobody sees the difference in a blur.
    () => new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, depthBuffer: false }),
  );
  private readonly bright = fullscreenMaterial(BRIGHT, sourceUniforms());
  private readonly down = fullscreenMaterial(DOWN, sourceUniforms());
  private readonly up = fullscreenMaterial(UP, sourceUniforms(), true);
  private readonly composite = fullscreenMaterial(COMPOSITE, {
    tScene: { value: null },
    tBloom: { value: null },
    tOcclusion: { value: null },
    uExposure: { value: 1 },
    uBloom: { value: 0 },
    uSpeed: { value: 0 },
    uFade: { value: 0 },
  });
  private bloomEnabled = true;
  private occlusionEnabled = true;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.quad = new FullscreenQuad(renderer);
  }

  setQuality({ samples, bloom, occlusion, blurTaps }: PostQuality): void {
    this.bloomEnabled = bloom;
    this.occlusionEnabled = occlusion;
    const { width, height, depthTexture } = this.target;
    if (this.target.samples !== samples || (depthTexture !== null) !== occlusion) {
      disposeSceneTarget(this.target);
      this.target = sceneTarget(width, height, samples, occlusion);
    }
    const defines: Record<string, unknown> = { BLUR_TAPS: blurTaps };
    if (bloom) defines.BLOOM = '';
    if (occlusion) defines.OCCLUSION = '';
    this.composite.defines = defines;
    this.composite.needsUpdate = true;
  }

  setSize(width: number, height: number): void {
    this.target.setSize(width, height);
    this.occlusion.setSize(width, height);
    this.chain.forEach((rt, i) => rt.setSize(Math.max(2, width >> (i + 2)), Math.max(2, height >> (i + 2))));
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    const { renderer, chain, target } = this;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);

    if (this.occlusionEnabled && target.depthTexture) {
      this.occlusion.render(this.quad, target.depthTexture, camera);
    }

    if (this.bloomEnabled) {
      this.filter(this.bright, target, chain[0]);
      for (let i = 1; i < chain.length; i++) this.filter(this.down, chain[i - 1], chain[i]);
      // Each level is added to the next finer one, which gives a sharp core with a wide halo.
      renderer.autoClear = false;
      for (let i = chain.length - 1; i > 0; i--) this.filter(this.up, chain[i], chain[i - 1]);
      renderer.autoClear = true;
    }

    const { uniforms } = this.composite;
    uniforms.tScene.value = target.texture;
    uniforms.tBloom.value = chain[0].texture;
    uniforms.tOcclusion.value = this.occlusion.texture;
    uniforms.uExposure.value = this.exposure;
    uniforms.uBloom.value = this.bloom;
    uniforms.uSpeed.value = this.speed;
    uniforms.uFade.value = this.fade;
    this.quad.draw(this.composite, null);
  }

  private filter(material: THREE.ShaderMaterial, source: THREE.WebGLRenderTarget, target: THREE.WebGLRenderTarget): void {
    material.uniforms.tSource.value = source.texture;
    material.uniforms.uTexel.value.set(1 / source.width, 1 / source.height);
    this.quad.draw(material, target);
  }

  dispose(): void {
    disposeSceneTarget(this.target);
    this.occlusion.dispose();
    this.chain.forEach((rt) => rt.dispose());
    this.bright.dispose();
    this.down.dispose();
    this.up.dispose();
    this.composite.dispose();
    this.quad.dispose();
  }
}

function sceneTarget(width: number, height: number, samples: number, readDepth: boolean): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples,
    // Resolving the multisampled depth costs time, so only when something reads it.
    resolveDepthBuffer: readDepth,
    depthTexture: readDepth ? new THREE.DepthTexture(width, height, THREE.UnsignedIntType) : null,
  });
}

function disposeSceneTarget(target: THREE.WebGLRenderTarget): void {
  target.depthTexture?.dispose();
  target.dispose();
}

function sourceUniforms(): Record<string, THREE.IUniform> {
  return { tSource: { value: null }, uTexel: { value: new THREE.Vector2() } };
}
