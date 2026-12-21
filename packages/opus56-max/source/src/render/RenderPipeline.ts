import {
  HalfFloatType,
  LinearFilter,
  NoToneMapping,
  PCFShadowMap,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
} from 'three';
import { FullscreenPass } from './FullscreenPass.ts';

const BLOOM_LEVELS = 5;
/** More pixels than this look no better and cost a lot, so 4K is scaled down. */
const MAX_PIXELS = 2560 * 1440;

/** Steps the renderer can fall back through when frames take too long. */
const QUALITY = [
  { scale: 1, samples: 4 },
  { scale: 0.86, samples: 4 },
  { scale: 0.74, samples: 4 },
  { scale: 0.64, samples: 2 },
  { scale: 0.54, samples: 2 },
] as const;
/** Slower than this for a whole second, and quality drops one step. */
const SLOW_FRAME = 1 / 52;
const FRAMES_PER_CHECK = 60;

/** Halves the image, keeping only what is brighter than white on the way in. */
const DOWNSAMPLE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float threshold;
  vec3 bright(vec2 at) {
    vec3 c = min(texture2D(source, at).rgb, vec3(12.0));
    float peak = max(c.r, max(c.g, c.b));
    return c * max(0.0, peak - threshold) / max(peak, 1e-4);
  }
  void main() {
    vec3 sum = bright(vUv) * 4.0;
    sum += bright(vUv + texel * vec2(-1.0, -1.0));
    sum += bright(vUv + texel * vec2(1.0, -1.0));
    sum += bright(vUv + texel * vec2(-1.0, 1.0));
    sum += bright(vUv + texel * vec2(1.0, 1.0));
    gl_FragColor = vec4(sum / 8.0, 1.0);
  }
`;

const UPSAMPLE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform sampler2D finer;
  uniform vec2 texel;
  uniform float spread;
  void main() {
    vec3 sum = texture2D(source, vUv + texel * vec2(-1.0, 0.0)).rgb;
    sum += texture2D(source, vUv + texel * vec2(1.0, 0.0)).rgb;
    sum += texture2D(source, vUv + texel * vec2(0.0, -1.0)).rgb;
    sum += texture2D(source, vUv + texel * vec2(0.0, 1.0)).rgb;
    sum += texture2D(source, vUv + texel * vec2(-0.5, -0.5)).rgb * 2.0;
    sum += texture2D(source, vUv + texel * vec2(0.5, -0.5)).rgb * 2.0;
    sum += texture2D(source, vUv + texel * vec2(-0.5, 0.5)).rgb * 2.0;
    sum += texture2D(source, vUv + texel * vec2(0.5, 0.5)).rgb * 2.0;
    gl_FragColor = vec4(texture2D(finer, vUv).rgb + sum / 12.0 * spread, 1.0);
  }
`;

const COMPOSITE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D scene;
  uniform sampler2D bloom;
  uniform vec2 focus;
  uniform float aspect;
  uniform float edgeBlur;
  uniform float veil;
  uniform float time;

  float noise(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  /**
   * Tone curve, applied to each channel by itself. Shade stays deep, sunlit
   * white runs out into clean paper white, and a pure red never turns pink.
   */
  vec3 develop(vec3 c) {
    return 1.0 - exp(-c * (0.9 + 2.2 * c));
  }

  vec3 toDisplay(vec3 c) {
    return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308)));
  }

  void main() {
    // The edges of the view streak outwards with speed; the middle stays sharp.
    vec2 away = vUv - focus;
    float edge = smoothstep(0.30, 0.92, length(away * vec2(aspect, 1.0)) / (0.5 * aspect));
    float reach = edge * edgeBlur;
    vec3 color;
    if (reach > 0.001) {
      float start = noise(gl_FragCoord.xy);
      color = vec3(0.0);
      for (int i = 0; i < 16; i++) {
        color += min(texture2D(scene, vUv - away * reach * (float(i) + start) / 16.0).rgb, vec3(8.0));
      }
      color /= 16.0;
    } else {
      color = texture2D(scene, vUv).rgb;
    }
    color += texture2D(bloom, vUv).rgb * 0.14;

    // Lens falloff. Done before the tone curve, so white roofs stay white.
    vec2 corner = vUv - 0.5;
    color *= 1.0 - 0.6 * smoothstep(0.14, 0.62, dot(corner, corner));

    color = toDisplay(develop(color));
    float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(vec3(light), color, 1.08);
    color = mix(color, vec3(0.965, 0.975, 0.985), veil);

    // Grain far below visibility hides banding in the sky.
    color += (noise(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) / 255.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export interface FrameLook {
  /** Strength of the speed streaks at the edges of the view. */
  edgeBlur: number;
  /** Point the streaks run away from, in 0..1 screen coordinates. */
  focusX: number;
  focusY: number;
  /** 0 clear .. 1 all white. */
  veil: number;
}

const makeTarget = (samples = 0, depth = false): WebGLRenderTarget =>
  new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    samples,
    depthBuffer: depth,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });

/** Draws the scene in high dynamic range, then develops it like a photograph. */
export class RenderPipeline {
  readonly renderer: WebGLRenderer;
  private readonly sceneTarget = makeTarget(QUALITY[0].samples, true);
  private readonly downTargets = Array.from({ length: BLOOM_LEVELS }, () => makeTarget());
  private readonly upTargets = Array.from({ length: BLOOM_LEVELS - 1 }, () => makeTarget());
  private readonly downsample = new FullscreenPass(DOWNSAMPLE, {
    source: { value: this.sceneTarget.texture },
    texel: { value: new Vector2() },
    threshold: { value: 0 },
  });
  private readonly upsample = new FullscreenPass(UPSAMPLE, {
    source: { value: this.sceneTarget.texture },
    finer: { value: this.sceneTarget.texture },
    texel: { value: new Vector2() },
    spread: { value: 1 },
  });
  private readonly composite = new FullscreenPass(COMPOSITE, {
    scene: { value: this.sceneTarget.texture },
    bloom: { value: this.sceneTarget.texture },
    focus: { value: new Vector2(0.5, 0.5) },
    aspect: { value: 1 },
    edgeBlur: { value: 0 },
    veil: { value: 0 },
    time: { value: 0 },
  });

  private width = 1;
  private height = 1;
  private level = 0;
  // Frame times since the last check, and what they were at full quality.
  private frames = 0;
  private slowFrames = 0;
  private spent = 0;
  private averageAtFull = 0;
  /** True once every step has been tried. */
  private settled = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      depth: false,
      stencil: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.applyQuality();
  }

  private applyQuality(): void {
    const { scale, samples } = QUALITY[this.level] ?? QUALITY[0];
    let ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = this.width * this.height * ratio * ratio;
    if (pixels > MAX_PIXELS) ratio *= Math.sqrt(MAX_PIXELS / pixels);
    this.renderer.setPixelRatio(ratio * scale);
    this.renderer.setSize(this.width, this.height, false);

    const size = this.renderer.getDrawingBufferSize(new Vector2());
    if (this.sceneTarget.samples !== samples) {
      this.sceneTarget.dispose();
      this.sceneTarget.samples = samples;
    }
    this.sceneTarget.setSize(size.x, size.y);
    let w = size.x;
    let h = size.y;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      w = Math.max(2, Math.round(w / 2));
      h = Math.max(2, Math.round(h / 2));
      this.downTargets[i]?.setSize(w, h);
      this.upTargets[i]?.setSize(w, h);
    }
    this.composite.uniforms.aspect.value = this.width / this.height;
  }

  /**
   * Gets every shader ready, so nothing stutters in play. Compiling is not
   * enough: many drivers finish a shader when it is first drawn with. So
   * everything is drawn once, even what is hidden or out of sight.
   */
  async warmUp(scene: Scene, camera: PerspectiveCamera): Promise<void> {
    // Shaders depend on where they draw to, so compile for the right place.
    this.renderer.setRenderTarget(this.sceneTarget);
    // Firefox cannot compile in the background, so there it is done at once.
    if (this.renderer.extensions.has('KHR_parallel_shader_compile')) await this.renderer.compileAsync(scene, camera);
    else this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);

    const hidden: Object3D[] = [];
    const culled: Object3D[] = [];
    scene.traverse((object) => {
      if (!object.visible) hidden.push(object);
      if (object.frustumCulled) culled.push(object);
    });
    for (const object of hidden) object.visible = true;
    for (const object of culled) object.frustumCulled = false;
    this.render(scene, camera, { edgeBlur: 0.01, focusX: 0.5, focusY: 0.5, veil: 0 }, 0);
    for (const object of hidden) object.visible = false;
    for (const object of culled) object.frustumCulled = true;
  }

  /** Watches the frame rate and trades resolution for smoothness if needed. */
  adapt(frameTime: number): void {
    // Long pauses are hiccups or a hidden tab, not a slow graphics chip.
    if (this.settled || frameTime > 0.25) return;
    this.frames++;
    this.spent += frameTime;
    if (frameTime > SLOW_FRAME) this.slowFrames++;
    if (this.frames < FRAMES_PER_CHECK) return;
    const average = this.spent / this.frames;
    const slow = this.slowFrames > FRAMES_PER_CHECK * 0.6;
    this.forgetFrames();
    if (!slow) return;

    if (this.level === 0) this.averageAtFull = average;
    if (this.level < QUALITY.length - 1) {
      this.level++;
    } else {
      this.settled = true;
      // If even the lowest step changed nothing, resolution is not what holds
      // the frame rate back: a power saver or a 50 Hz screen looks like this.
      if (average < this.averageAtFull * 0.9) return;
      this.level = 0;
    }
    this.applyQuality();
  }

  private forgetFrames(): void {
    this.frames = 0;
    this.slowFrames = 0;
    this.spent = 0;
  }

  render(scene: Scene, camera: PerspectiveCamera, look: FrameLook, time: number): void {
    const { renderer } = this;
    renderer.info.reset();
    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(scene, camera);

    let source = this.sceneTarget;
    this.downTargets.forEach((target, i) => {
      const { uniforms } = this.downsample;
      uniforms.source.value = source.texture;
      uniforms.texel.value.set(1 / source.width, 1 / source.height);
      uniforms.threshold.value = i === 0 ? 0.95 : 0;
      this.downsample.render(renderer, target);
      source = target;
    });
    for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
      const target = this.upTargets[i] as WebGLRenderTarget;
      const { uniforms } = this.upsample;
      uniforms.source.value = source.texture;
      uniforms.finer.value = (this.downTargets[i] as WebGLRenderTarget).texture;
      uniforms.texel.value.set(1 / source.width, 1 / source.height);
      this.upsample.render(renderer, target);
      source = target;
    }

    const { uniforms } = this.composite;
    uniforms.bloom.value = source.texture;
    uniforms.focus.value.set(look.focusX, look.focusY);
    uniforms.edgeBlur.value = look.edgeBlur;
    uniforms.veil.value = look.veil;
    uniforms.time.value = time;
    this.composite.render(renderer, null);
  }

  dispose(): void {
    this.sceneTarget.dispose();
    for (const target of [...this.downTargets, ...this.upTargets]) target.dispose();
    this.downsample.dispose();
    this.upsample.dispose();
    this.composite.dispose();
    this.renderer.dispose();
  }
}
