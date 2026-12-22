import * as THREE from 'three';

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Darkens creases and contact lines, worked out from depth alone at half resolution.
 * Depth is fetched by whole pixels: the middle of a half-size pixel falls right
 * between two full-size ones, where rounding would pick either at random.
 */
const OCCLUSION_FRAGMENT = /* glsl */ `
uniform highp sampler2D tDepth;
uniform mat4 uInverseProjection;
uniform vec2 uProjection;

const float RADIUS = 1.15;
const int SAMPLES = 11;

/** Ordered pattern that repeats every four pixels, which the blur below cancels out exactly. */
float ordered2(vec2 p) {
  p = floor(p);
  return fract(p.x * 0.5 + p.y * p.y * 0.75);
}
float ordered4(vec2 p) {
  return ordered2(p * 0.5) * 0.25 + ordered2(p);
}

vec3 viewAt(ivec2 pixel, ivec2 size) {
  pixel = clamp(pixel, ivec2(0), size - 1);
  vec3 screen = vec3((vec2(pixel) + 0.5) / vec2(size), texelFetch(tDepth, pixel, 0).r);
  vec4 p = uInverseProjection * vec4(screen * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}

/** Of the two neighbours on an axis, use the one on the same surface. */
vec3 slope(vec3 centre, ivec2 pixel, ivec2 offset, ivec2 size) {
  vec3 ahead = viewAt(pixel + offset, size) - centre;
  vec3 behind = centre - viewAt(pixel - offset, size);
  return abs(ahead.z) < abs(behind.z) ? ahead : behind;
}

void main() {
  ivec2 size = textureSize(tDepth, 0);
  ivec2 pixel = ivec2(gl_FragCoord.xy) * 2 + 1;
  vec3 p = viewAt(pixel, size);
  float fade = 1.0 - smoothstep(70.0, 130.0, -p.z);
  if (fade <= 0.0) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 normal = normalize(cross(slope(p, pixel, ivec2(1, 0), size), slope(p, pixel, ivec2(0, 1), size)));
  vec2 reach = min(vec2(0.16), uProjection * RADIUS * 0.5 / -p.z) * vec2(size);
  float turn = 6.2831853 * ordered4(gl_FragCoord.xy);
  float jitter = ordered4(gl_FragCoord.yx + vec2(1.0, 2.0));
  float bias = 0.012 + 0.0012 * -p.z;
  float sum = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float t = (float(i) + 0.05 + 0.9 * jitter) / float(SAMPLES);
    float angle = float(i) * 2.3999632 + turn;
    vec3 v = viewAt(pixel + ivec2(round(vec2(cos(angle), sin(angle)) * t * reach)), size) - p;
    float dd = dot(v, v);
    float falloff = max(0.0, 1.0 - dd / (RADIUS * RADIUS));
    sum += falloff * max(0.0, dot(v, normal) - bias) / (sqrt(dd) + 0.02);
  }
  float open = clamp(1.0 - sum * 2.3 / float(SAMPLES), 0.0, 1.0);
  gl_FragColor = vec4(mix(1.0, open, fade));
}
`;

/**
 * Smooths the occlusion along one axis without bleeding across depth edges. The
 * triangular weights are what makes the four-pixel sampling pattern vanish.
 * One over depth is a straight line across any flat surface, so neighbours are
 * compared with that line; a wall seen at a slant then blurs like any other.
 */
const OCCLUSION_BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D tOcclusion;
uniform highp sampler2D tDepth;
/** Along x or along y. */
uniform ivec2 uAxis;
uniform vec2 uClip;

/** For a pixel of the half-size image, the same full-size one the occlusion was worked out for. */
float inverseDepth(ivec2 pixel) {
  float z = texelFetch(tDepth, clamp(pixel * 2 + 1, ivec2(0), textureSize(tDepth, 0) - 1), 0).r * 2.0 - 1.0;
  return (uClip.y + uClip.x - z * (uClip.y - uClip.x)) / (2.0 * uClip.x * uClip.y);
}

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  ivec2 last = textureSize(tOcclusion, 0) - 1;
  float centre = inverseDepth(pixel);
  float ahead = inverseDepth(pixel + uAxis) - centre;
  float behind = centre - inverseDepth(pixel - uAxis);
  float slope = abs(ahead) < abs(behind) ? ahead : behind;
  float total = texelFetch(tOcclusion, pixel, 0).r * 4.0;
  float weight = 4.0;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    ivec2 at = clamp(pixel + uAxis * i, ivec2(0), last);
    float off = abs(inverseDepth(at) - centre - slope * float(i)) / centre;
    float w = (4.0 - abs(float(i))) * exp(-off * 40.0);
    total += texelFetch(tOcclusion, at, 0).r * w;
    weight += w;
  }
  gl_FragColor = vec4(total / weight);
}
`;

/** Halves an image with a wide filter. The first step also keeps only what is brighter than white. */
const BLOOM_DOWN_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;

vec3 fetch(vec2 offset) {
  vec3 c = min(textureLod(tSource, vUv + offset * uTexel, 0.0).rgb, vec3(12.0));
  if (uThreshold > 0.0) {
    float peak = max(c.r, max(c.g, c.b));
    c *= max(0.0, peak - uThreshold) / max(peak, 1e-4);
  }
  return c;
}

void main() {
  vec3 sum = fetch(vec2(0.0)) * 0.25;
  sum += (fetch(vec2(-1.0, -1.0)) + fetch(vec2(1.0, -1.0)) + fetch(vec2(-1.0, 1.0)) + fetch(vec2(1.0, 1.0))) * 0.125;
  sum += (fetch(vec2(-2.0, 0.0)) + fetch(vec2(2.0, 0.0)) + fetch(vec2(0.0, -2.0)) + fetch(vec2(0.0, 2.0))) * 0.0625;
  gl_FragColor = vec4(sum, 1.0);
}
`;

const BLOOM_UP_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uStrength;
void main() {
  vec3 sum = textureLod(tSource, vUv, 0.0).rgb * 0.25;
  sum += (textureLod(tSource, vUv + uTexel * vec2(-1.0, 0.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(1.0, 0.0), 0.0).rgb
        + textureLod(tSource, vUv + uTexel * vec2(0.0, -1.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(0.0, 1.0), 0.0).rgb) * 0.125;
  sum += (textureLod(tSource, vUv + uTexel, 0.0).rgb + textureLod(tSource, vUv - uTexel, 0.0).rgb
        + textureLod(tSource, vUv + uTexel * vec2(-1.0, 1.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(1.0, -1.0), 0.0).rgb) * 0.0625;
  gl_FragColor = vec4(sum * uStrength, 1.0);
}
`;

/** Copies of the picture smeared together for the speed blur. With fewer, the pattern that hides the steps shows. */
const BLUR_SAMPLES = 12;

/** Puts it together: occlusion, bloom, speed blur, tone curve, grade and dithering. */
const COMPOSITE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tOcclusion;
uniform sampler2D tBloom;
uniform float uOcclusion;
uniform float uBloom;
uniform float uRush;
uniform float uFade;
uniform float uAspect;

vec3 sceneAt(vec2 uv) {
  vec3 color = textureLod(tScene, uv, 0.0).rgb;
  if (uOcclusion > 0.0) {
    float open = mix(1.0, textureLod(tOcclusion, uv, 0.0).r, uOcclusion);
    // Occluded light is mostly skylight, so creases go blue rather than grey.
    color *= mix(vec3(0.200, 0.300, 0.460), vec3(1.0), open);
  }
  return color;
}

/** Straight up to a point, then a soft shoulder. Keeps reds red and the sky blue. */
vec3 toneCurve(vec3 x) {
  const float knee = 0.70;
  vec3 over = max(x - knee, 0.0);
  vec3 shoulder = knee + (1.0 - knee) * (1.0 - exp(-over / (1.0 - knee) * 0.92));
  return mix(x, shoulder, step(knee, x));
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  float edgeAmount = smoothstep(0.24, 0.78, length(fromCentre * vec2(min(uAspect, 1.8) * 0.72, 1.0)));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  vec3 color;
  float smear = uRush * edgeAmount * 0.058;
  if (smear > 0.0008) {
    color = vec3(0.0);
    for (int i = 0; i < ${BLUR_SAMPLES}; i++) {
      color += sceneAt(vUv - fromCentre * smear * ((float(i) + noise) / ${BLUR_SAMPLES}.0));
    }
    color /= ${BLUR_SAMPLES}.0;
  } else {
    color = sceneAt(vUv);
  }

  if (uBloom > 0.0) color += textureLod(tBloom, vUv, 0.0).rgb * uBloom;

  // Gentle contrast around mid-grey, then a little extra colour.
  color *= 1.04;
  color = pow(max(color, 0.0) / 0.42, vec3(1.10)) * 0.42;
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = max(mix(vec3(luma), color, 1.10), 0.0);
  color = toneCurve(color);

  color *= 1.0 - 0.16 * smoothstep(0.42, 0.98, length(fromCentre * vec2(1.25, 1.0)));
  color = mix(color, vec3(0.93, 0.96, 1.0), uFade);

  color = mix(color * 12.92, 1.055 * pow(max(color, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
  gl_FragColor = vec4(color + (noise - 0.5) / 255.0, 1.0);
}
`;

export interface PipelineOptions {
  samples: number;
  occlusion: boolean;
  bloom: boolean;
}

/** Renders the scene off-screen in high dynamic range and finishes it on the way to the canvas. */
export class Pipeline {
  /** 0 to 1: strength of the blur towards the screen edges. */
  rush = 0;
  /** 0 to 1: fade to white. */
  fade = 0;

  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly flatCamera = new THREE.Camera();
  private sceneTarget!: THREE.WebGLRenderTarget;
  private occlusionTargets: THREE.WebGLRenderTarget[] = [];
  private bloomTargets: THREE.WebGLRenderTarget[] = [];
  private width = 0;
  private height = 0;

  private readonly occlusion = pass(OCCLUSION_FRAGMENT, {
    tDepth: null, uInverseProjection: new THREE.Matrix4(), uProjection: new THREE.Vector2(),
  });
  private readonly occlusionBlur = pass(OCCLUSION_BLUR_FRAGMENT, {
    tOcclusion: null, tDepth: null, uAxis: new THREE.Vector2(), uClip: new THREE.Vector2(),
  });
  private readonly bloomDown = pass(BLOOM_DOWN_FRAGMENT, { tSource: null, uTexel: new THREE.Vector2(), uThreshold: 0 });
  private readonly bloomUp = pass(BLOOM_UP_FRAGMENT, { tSource: null, uTexel: new THREE.Vector2(), uStrength: 1 });
  private readonly composite = pass(COMPOSITE_FRAGMENT, {
    tScene: null, tOcclusion: null, tBloom: null, uOcclusion: 0, uBloom: 0, uRush: 0, uFade: 0, uAspect: 1,
  });

  constructor(private readonly renderer: THREE.WebGLRenderer, private options: PipelineOptions) {
    this.bloomUp.blending = THREE.AdditiveBlending;
    this.bloomUp.transparent = true;
    // One triangle that covers the screen avoids the seam a two-triangle quad has.
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(geometry, this.composite);
    this.quad.frustumCulled = false;
  }

  configure(options: PipelineOptions): void {
    this.options = options;
    const { width, height } = this;
    this.width = 0;
    this.resize(width, height);
  }

  /** Size in device pixels of the off-screen image. */
  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.releaseTargets();
    if (width < 1 || height < 1) return;

    const depthTexture = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);
    this.sceneTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType, samples: this.options.samples, depthTexture,
    });
    if (this.options.occlusion) {
      const size = [Math.ceil(width / 2), Math.ceil(height / 2)] as const;
      this.occlusionTargets = [0, 1].map(() => new THREE.WebGLRenderTarget(...size, {
        format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false,
      }));
    }
    if (this.options.bloom) {
      for (let level = 1; level <= 5; level++) {
        this.bloomTargets.push(new THREE.WebGLRenderTarget(
          Math.max(2, width >> level), Math.max(2, height >> level), { type: THREE.HalfFloatType, depthBuffer: false },
        ));
      }
    }
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    if (this.width < 1) return;
    const { renderer, sceneTarget, composite } = this;
    renderer.setRenderTarget(sceneTarget);
    renderer.render(scene, camera);

    const uniforms = composite.uniforms;
    uniforms.tScene!.value = sceneTarget.texture;
    uniforms.uOcclusion!.value = this.renderOcclusion(camera) ? 1 : 0;
    uniforms.uBloom!.value = this.renderBloom() ? 0.55 : 0;
    uniforms.uRush!.value = this.rush;
    uniforms.uFade!.value = this.fade;
    uniforms.uAspect!.value = this.width / this.height;
    this.draw(composite, null);
  }

  dispose(): void {
    this.releaseTargets();
    this.quad.geometry.dispose();
    for (const material of [this.occlusion, this.occlusionBlur, this.bloomDown, this.bloomUp, this.composite]) material.dispose();
  }

  private renderOcclusion(camera: THREE.PerspectiveCamera): boolean {
    const [first, second] = this.occlusionTargets;
    if (!first || !second) return false;
    const depth = this.sceneTarget.depthTexture;

    const { uniforms } = this.occlusion;
    uniforms.tDepth!.value = depth;
    uniforms.uInverseProjection!.value.copy(camera.projectionMatrixInverse);
    uniforms.uProjection!.value.set(camera.projectionMatrix.elements[0]!, camera.projectionMatrix.elements[5]!);
    this.draw(this.occlusion, first);

    const blur = this.occlusionBlur.uniforms;
    blur.tDepth!.value = depth;
    blur.uClip!.value.set(camera.near, camera.far);
    blur.tOcclusion!.value = first.texture;
    blur.uAxis!.value.set(1, 0);
    this.draw(this.occlusionBlur, second);
    blur.tOcclusion!.value = second.texture;
    blur.uAxis!.value.set(0, 1);
    this.draw(this.occlusionBlur, first);
    this.composite.uniforms.tOcclusion!.value = first.texture;
    return true;
  }

  private renderBloom(): boolean {
    const targets = this.bloomTargets;
    if (targets.length === 0) return false;
    let source: THREE.WebGLRenderTarget = this.sceneTarget;
    targets.forEach((target, level) => {
      const { uniforms } = this.bloomDown;
      uniforms.tSource!.value = source.texture;
      uniforms.uTexel!.value.set(1 / source.width, 1 / source.height);
      uniforms.uThreshold!.value = level === 0 ? 1.02 : 0;
      this.draw(this.bloomDown, target);
      source = target;
    });
    for (let level = targets.length - 1; level > 0; level--) {
      const from = targets[level]!;
      const { uniforms } = this.bloomUp;
      uniforms.tSource!.value = from.texture;
      uniforms.uTexel!.value.set(1 / from.width, 1 / from.height);
      uniforms.uStrength!.value = 0.85;
      this.draw(this.bloomUp, targets[level - 1]!);
    }
    this.composite.uniforms.tBloom!.value = targets[0]!.texture;
    return true;
  }

  private draw(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    const { renderer } = this;
    this.quad.material = material;
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.render(this.quad, this.flatCamera);
    renderer.autoClear = autoClear;
  }

  private releaseTargets(): void {
    this.sceneTarget?.depthTexture?.dispose();
    this.sceneTarget?.dispose();
    for (const target of [...this.occlusionTargets, ...this.bloomTargets]) target.dispose();
    this.occlusionTargets = [];
    this.bloomTargets = [];
  }
}

function pass(fragmentShader: string, values: Record<string, unknown>): THREE.ShaderMaterial {
  const uniforms: Record<string, THREE.IUniform> = {};
  for (const [name, value] of Object.entries(values)) uniforms[name] = { value };
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false,
  });
}
