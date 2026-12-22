/**
 * Final image pass, then the first-person overlay on top.
 *
 * The world is drawn into a multisampled half-float target, a cheap two-level bloom is built from its
 * brightest parts, and one composite shader applies speed blur toward the screen edges, bloom, vignette,
 * tone mapping and a mild grade. The arms and legs are drawn afterwards so they never blur.
 */
import * as THREE from 'three';

export interface FrameEffects {
  /** 0 standing still .. 1 at top speed. */
  speed: number;
  /** Seconds, for any animated grain or shimmer. */
  time: number;
  reduceMotion: boolean;
}

const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Keep only what is brighter than a soft threshold, box-filtered on the way down. */
const BRIGHT_FRAGMENT = /* glsl */ `
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

vec3 tap(vec2 offset) {
  return min(texture2D(tInput, vUv + offset * uTexel).rgb, vec3(8.0));
}

void main() {
  vec3 color = (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.25;
  float brightness = max(color.r, max(color.g, color.b));
  float soft = clamp(brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float contribution = max(soft, brightness - uThreshold) / max(brightness, 1e-4);
  gl_FragColor = vec4(color * contribution, 1.0);
}
`;

/** Nine-texel Gaussian in five fetches, relying on linear filtering. */
const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D tInput;
uniform vec2 uDirection;
varying vec2 vUv;

void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
  sum += texture2D(tInput, vUv + uDirection * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv - uDirection * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv + uDirection * 3.230769).rgb * 0.070270;
  sum += texture2D(tInput, vUv - uDirection * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloomNear;
uniform sampler2D tBloomWide;
uniform float uBlur;
uniform float uAspect;
uniform float uBloom;
uniform float uVignette;
uniform float uSaturation;
uniform float uContrast;
varying vec2 vUv;

float noise(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  // 0 at the centre, 1 in the corners.
  float radius = length(fromCentre * vec2(uAspect, 1.0)) / length(vec2(uAspect, 1.0) * 0.5);

  vec3 color = texture2D(tScene, vUv).rgb;

  // Speed streaks: only toward the edges, so the point being run at stays sharp.
  float strength = uBlur * smoothstep(0.34, 1.0, radius);
  if (strength > 0.002) {
    float jitter = noise(gl_FragCoord.xy);
    vec3 sum = color;
    for (int i = 1; i < 11; i++) {
      float t = (float(i) - jitter) / 10.0;
      sum += texture2D(tScene, vUv - fromCentre * t * strength * 0.072).rgb;
    }
    color = sum / 11.0;
  }

  vec3 bloom = texture2D(tBloomNear, vUv).rgb * 0.55 + texture2D(tBloomWide, vUv).rgb * 0.75;
  color += bloom * uBloom;

  color *= 1.0 - uVignette * smoothstep(0.42, 1.12, radius);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  // Mild grade in display space: a touch of contrast and saturation, shadows leaning blue.
  vec3 graded = gl_FragColor.rgb;
  float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
  graded = mix(vec3(luma), graded, uSaturation);
  graded = (graded - 0.5) * uContrast + 0.5;
  graded += vec3(-0.008, 0.001, 0.014) * (1.0 - smoothstep(0.1, 0.75, luma));
  graded += (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  gl_FragColor.rgb = clamp(graded, 0.0, 1.0);
}
`;

const createTarget = (samples: number, depthBuffer: boolean): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples,
    depthBuffer,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

export class PostFX {
  /** False draws straight to the screen (low quality). */
  enabled = true;
  private readonly renderer: THREE.WebGLRenderer;

  private readonly sceneTarget = createTarget(4, true);
  private readonly nearA = createTarget(0, false);
  private readonly nearB = createTarget(0, false);
  private readonly wideA = createTarget(0, false);
  private readonly wideB = createTarget(0, false);

  private readonly quad: THREE.Mesh;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly bright: THREE.ShaderMaterial;
  private readonly blur: THREE.ShaderMaterial;
  private readonly composite: THREE.ShaderMaterial;

  private width = 1;
  private height = 1;
  /** Without half-float render targets the world is drawn straight to the screen instead. */
  private readonly supported: boolean;

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.supported = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    this.sceneTarget.samples = Math.min(4, renderer.capabilities.maxSamples);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

    this.bright = new THREE.ShaderMaterial({
      name: 'BloomBright',
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: BRIGHT_FRAGMENT,
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uThreshold: { value: 1.05 },
        uKnee: { value: 0.45 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.blur = new THREE.ShaderMaterial({
      name: 'BloomBlur',
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: BLUR_FRAGMENT,
      uniforms: { tInput: { value: null }, uDirection: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.composite = new THREE.ShaderMaterial({
      name: 'Composite',
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: COMPOSITE_FRAGMENT,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloomNear: { value: this.nearA.texture },
        tBloomWide: { value: this.wideA.texture },
        uBlur: { value: 0 },
        uAspect: { value: 16 / 9 },
        uBloom: { value: 0.32 },
        uVignette: { value: 0.2 },
        uSaturation: { value: 1.07 },
        uContrast: { value: 1.045 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.quad = new THREE.Mesh(geometry, this.composite);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    const size = renderer.getSize(new THREE.Vector2());
    this.setSize(size.x || 1, size.y || 1, renderer.getPixelRatio());
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, Math.floor(width * pixelRatio));
    this.height = Math.max(1, Math.floor(height * pixelRatio));
    this.sceneTarget.setSize(this.width, this.height);
    const quarterW = Math.max(1, this.width >> 2);
    const quarterH = Math.max(1, this.height >> 2);
    this.nearA.setSize(quarterW, quarterH);
    this.nearB.setSize(quarterW, quarterH);
    const eighthW = Math.max(1, quarterW >> 1);
    const eighthH = Math.max(1, quarterH >> 1);
    this.wideA.setSize(eighthW, eighthH);
    this.wideB.setSize(eighthW, eighthH);
  }

  /** Draw the world, then the overlay (arms and legs) on top with a cleared depth buffer. */
  render(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    overlay: THREE.Scene,
    overlayCamera: THREE.PerspectiveCamera,
    effects: FrameEffects,
  ): void {
    const renderer = this.renderer;
    const previousTarget = renderer.getRenderTarget();
    const previousAutoClear = renderer.autoClear;
    const previousAutoReset = renderer.info.autoReset;
    // Count the whole frame in renderer.info, not just the last pass.
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.autoClear = true;

    if (this.enabled && this.supported) {
      renderer.setRenderTarget(this.sceneTarget);
      renderer.render(scene, camera);
      this.bloom();
      this.compose(effects, previousTarget);
    } else {
      renderer.setRenderTarget(previousTarget);
      renderer.render(scene, camera);
    }

    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, overlayCamera);

    renderer.setRenderTarget(previousTarget);
    renderer.autoClear = previousAutoClear;
    renderer.info.autoReset = previousAutoReset;
  }

  dispose(): void {
    this.sceneTarget.dispose();
    this.nearA.dispose();
    this.nearB.dispose();
    this.wideA.dispose();
    this.wideB.dispose();
    this.quad.geometry.dispose();
    this.bright.dispose();
    this.blur.dispose();
    this.composite.dispose();
  }

  private bloom(): void {
    this.bright.uniforms.tInput.value = this.sceneTarget.texture;
    this.bright.uniforms.uTexel.value.set(1 / this.width, 1 / this.height);
    this.draw(this.bright, this.nearA);
    this.blurPass(this.nearA, this.nearB);

    // The wide level starts from the already blurred near level, so it needs no threshold of its own.
    this.blur.uniforms.tInput.value = this.nearA.texture;
    this.blur.uniforms.uDirection.value.set(0, 0);
    this.draw(this.blur, this.wideA);
    this.blurPass(this.wideA, this.wideB);
  }

  private blurPass(source: THREE.WebGLRenderTarget, scratch: THREE.WebGLRenderTarget): void {
    const uniforms = this.blur.uniforms;
    uniforms.tInput.value = source.texture;
    uniforms.uDirection.value.set(1 / source.width, 0);
    this.draw(this.blur, scratch);
    uniforms.tInput.value = scratch.texture;
    uniforms.uDirection.value.set(0, 1 / source.height);
    this.draw(this.blur, source);
  }

  private compose(effects: FrameEffects, target: THREE.WebGLRenderTarget | null): void {
    const uniforms = this.composite.uniforms;
    const rush = effects.reduceMotion ? 0 : THREE.MathUtils.smoothstep(effects.speed, 0.3, 1);
    uniforms.uBlur.value = rush;
    uniforms.uAspect.value = this.width / this.height;
    this.draw(this.composite, target);
  }

  private draw(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }
}
