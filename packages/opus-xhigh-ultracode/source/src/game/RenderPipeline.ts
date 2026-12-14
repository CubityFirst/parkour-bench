import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { GraphicsQuality } from './types';

/**
 * Renderer + post-processing.
 *
 * high:        EffectComposer (HDR half-float buffers, scene buffer MSAA x4)
 *              RenderPass (MSAA buffer) -> FinishPass (vignette + speed effect, resolves into the plain
 *              buffer) -> UnrealBloomPass (only sun / very bright highlights / flagged glow surfaces,
 *              composited in place) -> OutputPass (ACES filmic + sRGB).
 * performance: plain renderer.render (tone mapping + sRGB applied in the material shaders), pixel ratio 1.
 *
 * Why the finish pass runs before bloom: three invalidates a multisampled colour buffer right after
 * resolving it, and UnrealBloomPass blends additively INTO its read buffer. Blending into the MSAA scene
 * buffer would therefore read undefined contents on tile-based GPUs (Apple Silicon, mobile, ANGLE/Metal).
 * With this order the MSAA buffer is only ever written by the RenderPass.
 *
 * If half-float render targets are unavailable the high path silently falls back to plain rendering.
 */

/** ACES exposure: sunlit white roofs land around sRGB 237 (bright, not clipped). */
const EXPOSURE = 1.0;
const BLOOM_STRENGTH = 0.32;
const BLOOM_RADIUS = 0.45;
/** Linear HDR luminance where bloom starts (sunlit white roof is ~1.6-1.9). */
const BLOOM_THRESHOLD = 2.8;
const BLOOM_SMOOTH_WIDTH = 2.5;
/** Gain applied to surfaces flagged as glowing (alpha > 1, see Materials.ts redGlow). */
const BLOOM_GLOW_GAIN = 1.6;
const VIGNETTE_STRENGTH = 0.2;

/**
 * Replacement for UnrealBloomPass' luminosity high-pass: keeps pixels above the luminance threshold
 * and, in addition, every pixel whose alpha is > 1. The world materials write alpha = 2 for glowing
 * surfaces (checkpoint / finish red), so they bloom without having to be brighter than the white
 * sunlit roofs (which would wash the red out to pink under ACES).
 */
const BLOOM_HIGH_PASS_FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec3 defaultColor;
uniform float defaultOpacity;
uniform float luminosityThreshold;
uniform float smoothWidth;
uniform float glowGain;

varying vec2 vUv;

void main() {
	vec4 texel = texture2D( tDiffuse, vUv );
	float brightness = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, luminance( texel.rgb ) );
	float glow = step( 1.5, texel.a ) * glowGain;
	gl_FragColor = vec4( texel.rgb * max( brightness, glow ), 1.0 );
}
`;

/**
 * Full screen finishing pass (linear HDR, runs right after the scene render, before bloom):
 *  - gentle vignette,
 *  - speed effect: radial blur toward the screen centre plus slight brightening, confined to the
 *    screen edges. The central ellipse covering 50 % of the width and height is never touched.
 * Alpha is passed through unchanged: it carries the glow flag the bloom high-pass reads next.
 */
const FinishShader = {
  name: 'RedlineFinishShader',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uSpeed: { value: 0 },
    uVignette: { value: VIGNETTE_STRENGTH },
    uAspect: { value: 16 / 9 },
  },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uSpeed;
uniform float uVignette;
uniform float uAspect;

varying vec2 vUv;

#define BLUR_SAMPLES 8

// Interleaved gradient noise: per-pixel jitter that hides the discrete blur steps.
float ign( vec2 pixel ) {
	return fract( 52.9829189 * fract( dot( pixel, vec2( 0.06711056, 0.00583715 ) ) ) );
}

void main() {
	vec2 fromCenter = vUv - 0.5;
	// 0 at the centre, 1 at the middle of each screen edge (elliptical, matches the screen shape).
	float edgeDistance = length( fromCenter * 2.0 );
	vec4 source = texture2D( tDiffuse, vUv );
	vec3 color = source.rgb;

	if ( uSpeed > 0.001 ) {
		// Zero inside the central ellipse (half the width and height), ramps up toward the edges.
		float edge = smoothstep( 0.5, 1.15, edgeDistance );
		float amount = uSpeed * edge;
		if ( amount > 0.0005 ) {
			// Samples are spread along the ray toward the centre (zoom blur).
			vec2 stepUv = fromCenter * amount * 0.075 / float( BLUR_SAMPLES );
			float jitter = ign( gl_FragCoord.xy );
			vec3 sum = vec3( 0.0 );
			for ( int i = 0; i < BLUR_SAMPLES; i ++ ) {
				sum += texture2D( tDiffuse, vUv - stepUv * ( float( i ) + jitter ) ).rgb;
			}
			color = sum / float( BLUR_SAMPLES );
			// Slight brightening / desaturation of the streaks: wind-swept edges.
			float lift = amount * 0.12;
			color = color * ( 1.0 + lift ) + vec3( 0.05, 0.06, 0.07 ) * lift;
		}
	}

	// Vignette uses an aspect-corrected radius so it is round on wide screens.
	vec2 aspectOffset = fromCenter * vec2( uAspect, 1.0 );
	float cornerDistance = 0.5 * sqrt( uAspect * uAspect + 1.0 );
	float vignette = smoothstep( 0.45, 1.05, length( aspectOffset ) / cornerDistance );
	color *= 1.0 - uVignette * vignette;

	// Keep the glow flag (alpha > 1, see Materials.ts) for the bloom pass that follows.
	gl_FragColor = vec4( color, source.a );
}
`,
};

export class RenderPipeline {
  readonly renderer: THREE.WebGLRenderer;

  private quality: GraphicsQuality;
  private width: number;
  private height: number;
  private speedAmount = 0;
  /** Whether half-float render targets work (required for the HDR composer). */
  private readonly supportsHdrTargets: boolean;

  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private finishPass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  /** Multisampled scene buffer (the composer's read buffer at the start of every frame). */
  private sceneTarget: THREE.WebGLRenderTarget | null = null;

  constructor(container: HTMLElement, quality: GraphicsQuality) {
    this.quality = quality;
    this.renderer = RenderPipeline.createRenderer();
    const renderer = this.renderer;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = EXPOSURE;
    renderer.shadowMap.enabled = true;
    // three r18x removed the old PCFSoftShadowMap; PCFShadowMap is now the soft (Vogel disk) filter.
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0xc4dcf2, 1);

    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const extensions = renderer.extensions;
    this.supportsHdrTargets = extensions.has('EXT_color_buffer_float') || extensions.has('EXT_color_buffer_half_float');

    this.width = Math.max(1, container.clientWidth || window.innerWidth);
    this.height = Math.max(1, container.clientHeight || window.innerHeight);
    this.applyQuality();
  }

  /** Switches between 'high' (composer, DPR up to 2) and 'performance' (direct, DPR 1). */
  setQuality(q: GraphicsQuality): void {
    if (q === this.quality) return;
    this.quality = q;
    this.applyQuality();
  }

  /**
   * Resizes the canvas (CSS size is set too), drawing buffer and post-processing targets.
   * Sizes are CSS pixels. Updating the camera aspect is the caller's job.
   */
  resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    // Re-read the pixel ratio: the window may have moved to a screen with a different DPR.
    const pixelRatio = this.targetPixelRatio();
    if (this.renderer.getPixelRatio() !== pixelRatio) this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(this.width, this.height);
    if (this.composer) {
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(this.width, this.height);
    }
    if (this.finishPass) this.finishPass.uniforms.uAspect.value = this.width / this.height;
  }

  /** 0 = off, 1 = strongest edge blur. Cheap; call every frame. Only visible in 'high' quality. */
  setSpeedEffect(amount: number): void {
    const clamped = Number.isFinite(amount) ? Math.min(1, Math.max(0, amount)) : 0;
    this.speedAmount = clamped;
    if (this.finishPass) this.finishPass.uniforms.uSpeed.value = clamped;
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const composer = this.composer;
    if (composer && this.renderPass && this.sceneTarget) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
      // The scene must always land in the multisampled buffer. The pass chain swaps an even number of
      // times per frame, so this only triggers if the chain was changed externally.
      if (composer.readBuffer !== this.sceneTarget) composer.swapBuffers();
      composer.render();
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
    }
  }

  dispose(): void {
    this.destroyComposer();
    this.renderer.dispose();
    // Release the GL context right away instead of waiting for garbage collection
    // (browsers cap the number of live contexts).
    try {
      this.renderer.forceContextLoss();
    } catch {
      // WEBGL_lose_context missing: the context is released on garbage collection instead.
    }
    this.renderer.domElement.remove();
  }

  // -------------------------------------------------------------------------------------------

  /** Creates the WebGL2 renderer, retrying with fewer requirements if the preferred setup fails. */
  private static createRenderer(): THREE.WebGLRenderer {
    const attempts: THREE.WebGLRendererParameters[] = [
      { antialias: true, powerPreference: 'high-performance', stencil: false },
      { antialias: true },
      { antialias: false },
    ];
    let lastError: unknown = null;
    for (const parameters of attempts) {
      try {
        return new THREE.WebGLRenderer(parameters);
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(`WebGL 2 is not available: ${String(lastError)}`);
  }

  private targetPixelRatio(): number {
    const deviceRatio = window.devicePixelRatio || 1;
    return this.quality === 'high' ? Math.min(deviceRatio, 2) : 1;
  }

  private applyQuality(): void {
    const useComposer = this.quality === 'high' && this.supportsHdrTargets;
    if (useComposer && !this.composer) this.createComposer();
    if (!useComposer && this.composer) this.destroyComposer();
    this.resize(this.width, this.height);
  }

  private createComposer(): void {
    const renderer = this.renderer;
    const pixelRatio = this.targetPixelRatio();
    const width = Math.max(1, Math.round(this.width * pixelRatio));
    const height = Math.max(1, Math.round(this.height * pixelRatio));
    const samples = Math.min(4, renderer.capabilities.maxSamples);

    try {
      // Only the scene buffer is multisampled; the ping-pong partner used by the full screen passes
      // is a plain half-float target (saves memory and resolve bandwidth).
      const plainTarget = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false });
      plainTarget.texture.name = 'Redline.post';
      const sceneTarget = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples });
      sceneTarget.texture.name = 'Redline.scene';

      const composer = new EffectComposer(renderer, plainTarget);
      composer.renderTarget2.dispose();
      composer.renderTarget2 = sceneTarget;
      composer.readBuffer = sceneTarget;
      composer.writeBuffer = plainTarget;

      // The scene and camera given here are replaced by render() every frame.
      const renderPass = new RenderPass(new THREE.Scene(), new THREE.Camera());
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD);
      const highPass = bloomPass.materialHighPassFilter;
      highPass.uniforms.smoothWidth.value = BLOOM_SMOOTH_WIDTH;
      highPass.uniforms.glowGain = { value: BLOOM_GLOW_GAIN };
      highPass.fragmentShader = BLOOM_HIGH_PASS_FRAGMENT;
      highPass.needsUpdate = true;

      const finishPass = new ShaderPass(FinishShader);
      finishPass.uniforms.uSpeed.value = this.speedAmount;
      const outputPass = new OutputPass();

      // Order matters (see the file header): only the RenderPass touches the MSAA buffer; the finish
      // pass resolves it into the plain buffer, where bloom may safely blend in place.
      composer.addPass(renderPass);
      composer.addPass(finishPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);

      this.composer = composer;
      this.renderPass = renderPass;
      this.bloomPass = bloomPass;
      this.finishPass = finishPass;
      this.outputPass = outputPass;
      this.sceneTarget = sceneTarget;
    } catch (error) {
      console.warn('[RenderPipeline] post-processing unavailable, rendering directly', error);
      this.destroyComposer();
    }
  }

  private destroyComposer(): void {
    this.bloomPass?.dispose();
    this.finishPass?.dispose();
    this.outputPass?.dispose();
    this.renderPass?.dispose();
    // Disposes both ping-pong targets (including the multisampled scene target) and the copy pass.
    this.composer?.dispose();
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.finishPass = null;
    this.outputPass = null;
    this.sceneTarget = null;
  }
}
