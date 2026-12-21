import * as THREE from 'three';

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Keeps only what is brighter than white and shrinks it to quarter size. */
const BRIGHT_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 texel;
  varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
      // Clamped so a single glinting pixel cannot flicker the whole glow.
      sum += min(texture2D(source, vUv + (vec2(x, y) * 2.0 - 1.0) * texel).rgb, vec3(6.0));
    }
    sum *= 0.25;
    float luma = dot(sum, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(sum * smoothstep(1.05, 2.4, luma), 1.0);
  }
`;

const BLUR_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 direction;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(source, vUv).rgb * 0.227;
    sum += (texture2D(source, vUv + direction * 1.385).rgb + texture2D(source, vUv - direction * 1.385).rgb) * 0.316;
    sum += (texture2D(source, vUv + direction * 3.231).rgb + texture2D(source, vUv - direction * 3.231).rgb) * 0.0703;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

/** Speed blur, glow, tone mapping and grading in a single pass. */
const FINAL_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform sampler2D glow;
  uniform float glowStrength;
  uniform float exposure;
  uniform float speedBlur;
  uniform float aspect;
  varying vec2 vUv;

  vec3 filmic(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  float hash(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main() {
    vec2 fromCentre = vUv - 0.5;
    float radius = length(fromCentre * vec2(aspect, 1.0));
    vec3 color = texture2D(source, vUv).rgb;

    // Only the edges of the view streak; the middle stays sharp to aim with.
    float streak = speedBlur * smoothstep(0.42, 1.0, radius);
    if (streak > 0.002) {
      float jitter = hash(gl_FragCoord.xy);
      vec3 sum = color;
      for (int i = 1; i < 8; i++) {
        float t = (float(i) + jitter - 0.5) / 7.0;
        sum += texture2D(source, vUv - fromCentre * t * streak).rgb;
      }
      color = sum / 8.0;
    }

    color += texture2D(glow, vUv).rgb * glowStrength;
    color *= exposure;
    color = filmic(color);

    // Cool shadows against clean whites.
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(color, color * vec3(0.87, 0.99, 1.16), (1.0 - smoothstep(0.0, 0.62, luma)) * 0.75);
    color = mix(vec3(luma), color, 1.1);
    color *= 1.0 - 0.16 * smoothstep(0.55, 1.15, radius);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
    // Breaks up banding in the sky gradient.
    gl_FragColor.rgb += (hash(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  }
`;

/** Renders the scene in HDR with multisampling, then finishes it in one pass. */
export class RenderPipeline {
  readonly renderer: THREE.WebGLRenderer;
  /** 0..1 amount of streaking at the edges of the view. */
  speedBlur = 0;

  private readonly scene: THREE.Scene;
  private readonly camera: THREE.Camera;
  private target: THREE.WebGLRenderTarget;
  private readonly glowA: THREE.WebGLRenderTarget;
  private readonly glowB: THREE.WebGLRenderTarget;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly bright = passMaterial(BRIGHT_FRAGMENT, { source: null, texel: new THREE.Vector2() });
  private readonly blur = passMaterial(BLUR_FRAGMENT, { source: null, direction: new THREE.Vector2() });
  private readonly final = passMaterial(FINAL_FRAGMENT, {
    source: null, glow: null, glowStrength: 0.35, exposure: 1, speedBlur: 0, aspect: 1,
  });
  private glowEnabled = true;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.target = this.createTarget(4);
    const glowOptions = { type: THREE.HalfFloatType, depthBuffer: false };
    this.glowA = new THREE.WebGLRenderTarget(1, 1, glowOptions);
    this.glowB = new THREE.WebGLRenderTarget(1, 1, glowOptions);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  set exposure(value: number) {
    this.final.uniforms.exposure.value = value;
  }

  configure(options: { samples: number; glow: boolean }): void {
    this.glowEnabled = options.glow;
    this.final.uniforms.glowStrength.value = options.glow ? 0.35 : 0;
    if (this.target.samples !== options.samples) {
      this.target.dispose();
      this.target = this.createTarget(options.samples);
      this.resize();
    }
  }

  /** Call after the renderer's size or pixel ratio changed. */
  resize(): void {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target.setSize(size.x, size.y);
    const glowWidth = Math.max(1, size.x >> 2);
    const glowHeight = Math.max(1, size.y >> 2);
    this.glowA.setSize(glowWidth, glowHeight);
    this.glowB.setSize(glowWidth, glowHeight);
    this.final.uniforms.aspect.value = size.x / size.y;
  }

  render(): void {
    const { renderer } = this;
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);

    if (this.glowEnabled) {
      const { width, height } = this.glowA;
      this.bright.uniforms.source.value = this.target.texture;
      this.bright.uniforms.texel.value.set(1 / this.target.width, 1 / this.target.height);
      this.pass(this.bright, this.glowA);
      for (const spread of [1, 2.4]) {
        this.blur.uniforms.source.value = this.glowA.texture;
        this.blur.uniforms.direction.value.set(spread / width, 0);
        this.pass(this.blur, this.glowB);
        this.blur.uniforms.source.value = this.glowB.texture;
        this.blur.uniforms.direction.value.set(0, spread / height);
        this.pass(this.blur, this.glowA);
      }
    }

    this.final.uniforms.source.value = this.target.texture;
    this.final.uniforms.glow.value = this.glowA.texture;
    this.final.uniforms.speedBlur.value = this.speedBlur * 0.16;
    this.pass(this.final, null);
  }

  dispose(): void {
    this.target.dispose();
    this.glowA.dispose();
    this.glowB.dispose();
    this.quad.geometry.dispose();
    for (const material of [this.bright, this.blur, this.final]) material.dispose();
  }

  private pass(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  private createTarget(samples: number): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
  }
}

function passMaterial(fragmentShader: string, uniforms: Record<string, unknown>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([name, value]) => [name, { value }])),
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
