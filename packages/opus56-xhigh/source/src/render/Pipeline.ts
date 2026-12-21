import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Camera, DepthFormat, DepthTexture, HalfFloatType, LinearFilter,
  Mesh, NearestFilter, NoBlending, PCFShadowMap, RGBAFormat, RGFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2,
  WebGLRenderer, WebGLRenderTarget,
} from 'three';
import type { IUniform, PerspectiveCamera, Texture } from 'three';

export type Quality = 'low' | 'medium' | 'high';

interface QualityLevel {
  pixelRatio: number;
  samples: number;
  occlusion: number;
  bloom: boolean;
  shadowSize: number;
}

export const QUALITY: Record<Quality, QualityLevel> = {
  low: { pixelRatio: 1, samples: 0, occlusion: 0, bloom: false, shadowSize: 1024 },
  medium: { pixelRatio: 1.25, samples: 4, occlusion: 8, bloom: true, shadowSize: 2048 },
  high: { pixelRatio: 2, samples: 4, occlusion: 14, bloom: true, shadowSize: 4096 },
};

const VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Half-resolution ambient occlusion from the depth buffer. Writes (occlusion, view depth). */
const OCCLUSION = /* glsl */`
precision highp float;
uniform highp sampler2D uDepth;
uniform vec2 uTexel;
uniform vec4 uProj; // tan half fov x, tan half fov y, near, far
varying vec2 vUv;

float viewDepth(vec2 uv) {
  float d = textureLod(uDepth, uv, 0.0).r;
  return (uProj.z * uProj.w) / (uProj.w - d * (uProj.w - uProj.z));
}
vec3 viewPoint(vec2 uv, float depth) {
  return vec3((uv * 2.0 - 1.0) * uProj.xy * depth, -depth);
}
vec3 pointAt(vec2 uv) { return viewPoint(uv, viewDepth(uv)); }

void main() {
  float depth = viewDepth(vUv);
  if (depth > 900.0) { gl_FragColor = vec4(1.0, depth, 0.0, 1.0); return; }
  vec3 p = viewPoint(vUv, depth);
  // Normal from whichever neighbour is closer in depth, to keep edges clean.
  vec3 l = p - pointAt(vUv - vec2(uTexel.x, 0.0));
  vec3 r = pointAt(vUv + vec2(uTexel.x, 0.0)) - p;
  vec3 b = p - pointAt(vUv - vec2(0.0, uTexel.y));
  vec3 t = pointAt(vUv + vec2(0.0, uTexel.y)) - p;
  vec3 dx = abs(l.z) < abs(r.z) ? l : r;
  vec3 dy = abs(b.z) < abs(t.z) ? b : t;
  vec3 n = normalize(cross(dx, dy));

  // The search radius grows with distance: corners up close, street canyons far off.
  float radius = 0.75 + depth * 0.035;
  vec2 reach = radius / (depth * uProj.xy) * 0.5;
  reach = min(reach, vec2(0.12));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float sum = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5 + noise * 0.5) / float(TAPS);
    float a = float(i) * 2.39996 + noise * 6.2831;
    vec2 uv = vUv + vec2(cos(a), sin(a)) * reach * k;
    vec3 v = pointAt(uv) - p;
    float d2 = dot(v, v);
    float fall = max(0.0, 1.0 - d2 / (radius * radius));
    sum += fall * max(0.0, dot(v, n) - 0.012 * depth * 0.12 - 0.01) / sqrt(d2 + 0.0004);
  }
  float occlusion = clamp(1.0 - sum * 2.3 / float(TAPS), 0.0, 1.0);
  occlusion = mix(occlusion, 1.0, smoothstep(350.0, 900.0, depth));
  gl_FragColor = vec4(occlusion, depth, 0.0, 1.0);
}
`;

const OCCLUSION_BLUR = /* glsl */`
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec2 c = texture2D(uSource, vUv).rg;
  float sum = c.r;
  float weight = 1.0;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 s = textureLod(uSource, vUv + uStep * float(i), 0.0).rg;
    float w = exp(-abs(s.g - c.g) / (0.03 * c.g + 0.02)) * (1.0 - abs(float(i)) * 0.2);
    sum += s.r * w;
    weight += w;
  }
  gl_FragColor = vec4(sum / weight, c.g, 0.0, 1.0);
}
`;

const BLOOM_DOWN = /* glsl */`
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uFirst;
varying vec2 vUv;
vec3 tap(vec2 o) {
  vec3 c = min(texture2D(uSource, vUv + o * uTexel).rgb, vec3(14.0));
  if (uFirst > 0.5) {
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(1.75, 3.4, l);
    c /= 1.0 + 0.25 * l;
  }
  return c;
}
void main() {
  vec3 c = tap(vec2(0.0)) * 0.25;
  c += (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.125;
  c += (tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0)) + tap(vec2(0.0, 2.0))) * 0.0625;
  gl_FragColor = vec4(c, 1.0);
}
`;

const BLOOM_UP = /* glsl */`
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uGain;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uSource, vUv).rgb * 4.0;
  c += (texture2D(uSource, vUv + uTexel * vec2(1.0, 0.0)).rgb + texture2D(uSource, vUv - uTexel * vec2(1.0, 0.0)).rgb
      + texture2D(uSource, vUv + uTexel * vec2(0.0, 1.0)).rgb + texture2D(uSource, vUv - uTexel * vec2(0.0, 1.0)).rgb) * 2.0;
  c += texture2D(uSource, vUv + uTexel).rgb + texture2D(uSource, vUv - uTexel).rgb
     + texture2D(uSource, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(uSource, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 16.0 * uGain, 1.0);
}
`;

const COMPOSITE = /* glsl */`
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uOcclusion;
uniform sampler2D uBloom;
uniform float uHasOcclusion;
uniform float uHasBloom;
uniform float uSpeed;
uniform float uFade;
uniform float uWash;
uniform float uAspect;
varying vec2 vUv;

vec3 lit(vec2 uv) {
  vec3 c = texture2D(uScene, uv).rgb;
  if (uHasOcclusion > 0.5) {
    float ao = texture2D(uOcclusion, uv).r;
    // Occlusion is tinted blue: what is left in a corner is sky light.
    c *= mix(vec3(0.26, 0.36, 0.52), vec3(1.0), ao);
  }
  return c;
}

vec3 film(vec3 x) {
  // Filmic shoulder with a firm toe; keeps the reds saturated.
  x *= 0.86;
  vec3 y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return clamp(y, 0.0, 1.0);
}

void main() {
  vec2 out_ = vUv - 0.5;
  float r2 = dot(out_, out_);
  vec3 c = vec3(0.0);
  if (uSpeed > 0.002) {
    // Speed streaks: only towards the rim, the centre always stays sharp.
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float amount = uSpeed * smoothstep(0.05, 0.42, r2);
    if (amount > 0.0005) {
      for (int i = 0; i < 10; i++) {
        float k = (float(i) + noise) / 10.0;
        c += lit(vUv - out_ * amount * k);
      }
      c /= 10.0;
    } else c = lit(vUv);
  } else c = lit(vUv);

  if (uHasBloom > 0.5) c += texture2D(uBloom, vUv).rgb * 0.55;
  c = film(c);
  // Grade: a touch more colour, cool shadows, warm highlights.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.14);
  c += vec3(-0.010, 0.000, 0.018) * (1.0 - l) * (1.0 - l);
  c = max(c, 0.0);
  c *= 1.0 - 0.34 * smoothstep(0.18, 0.72, r2 * (0.75 + 0.25 * uAspect));
  c = mix(c, vec3(0.93, 0.97, 1.0), uWash);
  c *= uFade;
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(c + dither / 255.0, 1.0);
}
`;

export interface FrameEffects {
  /** 0 to about 0.1: streaks at the edge of the picture. */
  speed: number;
  /** 1 is normal, 0 is black. */
  fade: number;
  /** 0 is normal, 1 is white-out. */
  wash: number;
}

/**
 * Owns the WebGL renderer and the passes between the 3D scene and the screen.
 * The scene is drawn once into a floating-point target; everything after that
 * works on full-screen triangles at half resolution or less, bar the last.
 */
export class Pipeline {
  readonly renderer: WebGLRenderer;
  quality: Quality = 'high';
  /** Extra resolution factor, driven by the frame-time governor. */
  scale = 1;

  private readonly triangle = new BufferGeometry();
  private readonly quad: Mesh;
  private readonly screenCamera = new Camera();
  private target!: WebGLRenderTarget;
  private occlusionA: WebGLRenderTarget | null = null;
  private occlusionB: WebGLRenderTarget | null = null;
  private bloom: WebGLRenderTarget[] = [];
  private occlusionPass: ShaderMaterial | null = null;
  private readonly occlusionBlur = this.pass(OCCLUSION_BLUR, { uSource: { value: null }, uStep: { value: new Vector2() } });
  private readonly bloomDown = this.pass(BLOOM_DOWN, { uSource: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } });
  private readonly bloomUp = this.pass(BLOOM_UP, { uSource: { value: null }, uTexel: { value: new Vector2() }, uGain: { value: 1 } });
  private readonly composite = this.pass(COMPOSITE, {
    uScene: { value: null }, uOcclusion: { value: null }, uBloom: { value: null },
    uHasOcclusion: { value: 0 }, uHasBloom: { value: 0 }, uSpeed: { value: 0 }, uFade: { value: 1 }, uWash: { value: 0 },
    uAspect: { value: 1.6 },
  });
  private readonly clock: GpuClock;
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    this.clock = new GpuClock(this.renderer.getContext() as WebGL2RenderingContext);
    this.triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new Mesh(this.triangle, this.composite);
    this.quad.frustumCulled = false;
    this.bloomUp.blending = AdditiveBlending;
    this.bloomUp.transparent = true;
  }

  private pass(fragmentShader: string, uniforms: Record<string, IUniform>, defines: Record<string, number> = {}): ShaderMaterial {
    return new ShaderMaterial({
      vertexShader: VERTEX, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: NoBlending,
    });
  }

  get level(): QualityLevel {
    return QUALITY[this.quality];
  }

  /** (Re)creates every buffer for the current window size, quality and scale. */
  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const { level, renderer } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, level.pixelRatio) * this.scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(this.width, this.height, false);
    const size = renderer.getDrawingBufferSize(new Vector2());
    this.release();

    const depth = new DepthTexture(size.x, size.y, UnsignedIntType);
    depth.format = DepthFormat;
    depth.minFilter = depth.magFilter = NearestFilter;
    this.target = new WebGLRenderTarget(size.x, size.y, {
      type: HalfFloatType, format: RGBAFormat, samples: level.samples, depthTexture: depth,
      minFilter: LinearFilter, magFilter: LinearFilter,
    });

    const hw = Math.max(1, size.x >> 1);
    const hh = Math.max(1, size.y >> 1);
    if (level.occlusion > 0) {
      const options = { type: HalfFloatType, format: RGFormat, depthBuffer: false } as const;
      this.occlusionA = new WebGLRenderTarget(hw, hh, options);
      this.occlusionB = new WebGLRenderTarget(hw, hh, options);
      this.occlusionPass = this.pass(OCCLUSION, {
        uDepth: { value: depth }, uTexel: { value: new Vector2(1 / size.x, 1 / size.y) }, uProj: { value: [1, 1, 0.1, 1000] },
      }, { TAPS: level.occlusion });
    }
    if (level.bloom) {
      let w = hw;
      let h = hh;
      for (let i = 0; i < 6 && Math.min(w, h) > 6; i++) {
        this.bloom.push(new WebGLRenderTarget(w, h, { type: HalfFloatType, depthBuffer: false }));
        w >>= 1;
        h >>= 1;
      }
    }
  }

  private release(): void {
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
    this.occlusionA?.dispose();
    this.occlusionB?.dispose();
    this.occlusionPass?.dispose();
    this.occlusionA = this.occlusionB = this.occlusionPass = null;
    for (const b of this.bloom) b.dispose();
    this.bloom = [];
  }

  private draw(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.screenCamera);
  }

  render(scene: Scene, camera: PerspectiveCamera, effects: FrameEffects): void {
    const { renderer } = this;
    renderer.info.reset();
    this.clock.begin();
    renderer.autoClear = true;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.autoClear = false;

    const u = this.composite.uniforms;
    if (this.occlusionPass && this.occlusionA && this.occlusionB) {
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      this.occlusionPass.uniforms['uProj']!.value = [tan * camera.aspect, tan, camera.near, camera.far];
      this.draw(this.occlusionPass, this.occlusionA);
      const step = this.occlusionBlur.uniforms['uStep']!.value as Vector2;
      this.occlusionBlur.uniforms['uSource']!.value = this.occlusionA.texture;
      step.set(1 / this.occlusionA.width, 0);
      this.draw(this.occlusionBlur, this.occlusionB);
      this.occlusionBlur.uniforms['uSource']!.value = this.occlusionB.texture;
      step.set(0, 1 / this.occlusionA.height);
      this.draw(this.occlusionBlur, this.occlusionA);
      u['uOcclusion']!.value = this.occlusionA.texture;
      u['uHasOcclusion']!.value = 1;
    } else {
      u['uHasOcclusion']!.value = 0;
    }

    if (this.bloom.length > 1) {
      let source: Texture = this.target.texture;
      let sw = this.target.width;
      let sh = this.target.height;
      this.bloom.forEach((b, i) => {
        this.bloomDown.uniforms['uSource']!.value = source;
        (this.bloomDown.uniforms['uTexel']!.value as Vector2).set(1 / sw, 1 / sh);
        this.bloomDown.uniforms['uFirst']!.value = i === 0 ? 1 : 0;
        this.draw(this.bloomDown, b);
        source = b.texture;
        sw = b.width;
        sh = b.height;
      });
      for (let i = this.bloom.length - 1; i > 0; i--) {
        const from = this.bloom[i]!;
        this.bloomUp.uniforms['uSource']!.value = from.texture;
        (this.bloomUp.uniforms['uTexel']!.value as Vector2).set(1 / from.width, 1 / from.height);
        this.bloomUp.uniforms['uGain']!.value = 0.85;
        this.draw(this.bloomUp, this.bloom[i - 1]!);
      }
      u['uBloom']!.value = this.bloom[0]!.texture;
      u['uHasBloom']!.value = 1;
    } else {
      u['uHasBloom']!.value = 0;
    }

    u['uScene']!.value = this.target.texture;
    u['uSpeed']!.value = effects.speed;
    u['uFade']!.value = effects.fade;
    u['uWash']!.value = effects.wash;
    u['uAspect']!.value = camera.aspect;
    this.draw(this.composite, null);
    renderer.autoClear = true;
    this.clock.end();
  }

  /** Recent GPU cost per frame in milliseconds, if the browser reports it. */
  get gpuTime(): number | null {
    return this.clock.average;
  }

  /** The target the scene is drawn into, needed to pre-compile its shaders. */
  get sceneTarget(): WebGLRenderTarget {
    return this.target;
  }

  dispose(): void {
    this.release();
    for (const m of [this.occlusionBlur, this.bloomDown, this.bloomUp, this.composite]) m.dispose();
    this.triangle.dispose();
    this.renderer.dispose();
  }
}

/** Reads how long the GPU spent on recent frames, where the browser allows it. */
class GpuClock {
  /** Smoothed milliseconds per frame, or null while unknown. */
  average: number | null = null;
  private readonly gl: WebGL2RenderingContext;
  private readonly extension: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private readonly pending: WebGLQuery[] = [];
  private open: WebGLQuery | null = null;
  /** The first frames include compiling and uploading, so they do not count. */
  private skip = 8;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.extension = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.extension;
  }

  begin(): void {
    if (!this.extension || this.pending.length > 4) return;
    this.open = this.gl.createQuery();
    if (this.open) this.gl.beginQuery(this.extension.TIME_ELAPSED_EXT, this.open);
  }

  end(): void {
    const { gl, extension } = this;
    if (!extension) return;
    if (this.open) {
      gl.endQuery(extension.TIME_ELAPSED_EXT);
      this.pending.push(this.open);
      this.open = null;
    }
    const oldest = this.pending[0];
    if (!oldest || !gl.getQueryParameter(oldest, gl.QUERY_RESULT_AVAILABLE)) return;
    this.pending.shift();
    if (!gl.getParameter(extension.GPU_DISJOINT_EXT)) {
      const ms = (gl.getQueryParameter(oldest, gl.QUERY_RESULT) as number) / 1e6;
      if (this.skip > 0) this.skip--;
      else this.average = this.average === null ? ms : this.average + (Math.min(ms, 60) - this.average) * 0.12;
    }
    gl.deleteQuery(oldest);
  }
}

/**
 * Trades resolution for smoothness when the GPU cannot keep up. Changes are
 * rare and one step at a time, since every change reallocates the buffers.
 *
 * With GPU timings the decision is direct. Without them, slow frames might have
 * any cause, so each drop is checked: if it did not speed things up, full
 * resolution comes back and stays.
 */
export class ResolutionGovernor {
  private static readonly STEPS = [1, 0.85, 0.72, 0.6, 0.5];
  private index = 0;
  private wait = 2;
  private slow = 0;
  private fast = 0;
  private drops = 0;
  private average = 1 / 60;
  private beforeDrop = 0;
  private enabled = true;

  /** Returns a new scale when one is due, otherwise null. */
  sample(dt: number, gpuMs: number | null): number | null {
    // Hitches and background tabs say nothing about steady performance.
    if (!this.enabled || dt > 0.12) return null;
    this.average += (dt - this.average) * 0.05;
    this.wait -= dt;
    if (gpuMs !== null) {
      this.slow = gpuMs > 14.5 ? this.slow + dt : 0;
      this.fast = gpuMs < 7 ? this.fast + dt : 0;
    } else {
      this.slow = dt > 1 / 48 ? this.slow + dt : Math.max(0, this.slow - dt * 1.5);
      this.fast = dt < 1 / 57 ? this.fast + dt : 0;
    }
    if (this.wait > 0) return null;

    if (gpuMs === null && this.beforeDrop > 0) {
      const helped = this.average < this.beforeDrop * 0.9;
      this.beforeDrop = 0;
      if (!helped) {
        this.enabled = false;
        this.index = 0;
        return 1;
      }
    }
    if (this.slow > 1.2 && this.index < ResolutionGovernor.STEPS.length - 1) {
      this.beforeDrop = this.average;
      this.index++;
      this.drops++;
      return this.settle();
    }
    // Climb back carefully, and give up on it after repeated drops.
    if (this.fast > 12 && this.index > 0 && this.drops < 4) {
      this.index--;
      return this.settle();
    }
    return null;
  }

  private settle(): number {
    this.slow = 0;
    this.fast = 0;
    this.wait = 2.5;
    return ResolutionGovernor.STEPS[this.index]!;
  }

  reset(): void {
    this.index = this.drops = this.slow = this.fast = this.beforeDrop = 0;
    this.wait = 2;
    this.enabled = true;
  }
}
