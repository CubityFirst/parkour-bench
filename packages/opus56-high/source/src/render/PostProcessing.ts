import * as THREE from 'three';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const DOWNSAMPLE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
uniform float threshold;
void main() {
  vec3 c = texture2D(source, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(source, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(12.0));
  float peak = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * (threshold > 0.0 ? smoothstep(threshold, threshold + 0.9, peak) : 1.0), 1.0);
}`;

const UPSAMPLE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
void main() {
  vec3 c = texture2D(source, vUv).rgb * 4.0;
  c += (texture2D(source, vUv + texel * vec2(1.0, 0.0)).rgb + texture2D(source, vUv - texel * vec2(1.0, 0.0)).rgb
      + texture2D(source, vUv + texel * vec2(0.0, 1.0)).rgb + texture2D(source, vUv - texel * vec2(0.0, 1.0)).rgb) * 2.0;
  c += texture2D(source, vUv + texel).rgb + texture2D(source, vUv - texel).rgb
     + texture2D(source, vUv + texel * vec2(1.0, -1.0)).rgb + texture2D(source, vUv + texel * vec2(-1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 16.0, 1.0);
}`;

const FINAL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D scene;
uniform sampler2D bloom;
uniform float speedBlur;
uniform float exposure;
uniform float fade;

vec3 filmic(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec2 fromCentre = vUv - 0.5;
  float edge = smoothstep(0.24, 0.72, length(fromCentre));
  vec3 color = texture2D(scene, vUv).rgb;
  // Peripheral streaking at speed. The middle of the view always stays sharp.
  float strength = speedBlur * edge;
  if (strength > 0.002) {
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 sum = color;
    for (int i = 0; i < 7; i++) {
      float t = (float(i) + jitter) / 7.0;
      sum += texture2D(scene, vUv - fromCentre * strength * t).rgb;
    }
    color = sum / 8.0;
  }
  color += texture2D(bloom, vUv).rgb * 0.09;
  color *= exposure;
  color = filmic(color);
  // Grade: cool, deep shadows against clean whites.
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, 1.14);
  color = mix(color * vec3(0.90, 0.99, 1.10), color, smoothstep(0.0, 0.6, luma));
  color *= 1.0 - 0.20 * smoothstep(0.45, 0.95, length(fromCentre));
  color = mix(color, vec3(0.93, 0.95, 0.97), fade);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

const LEVELS = 5;

/** HDR scene target with MSAA, a small bloom chain, and one combined finishing pass. */
export class PostProcessing {
  private readonly sceneTarget: THREE.WebGLRenderTarget;
  private readonly chain: THREE.WebGLRenderTarget[] = [];
  private readonly quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(new THREE.PlaneGeometry(2, 2));
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.Camera();
  private readonly down: THREE.ShaderMaterial;
  private readonly up: THREE.ShaderMaterial;
  private readonly final: THREE.ShaderMaterial;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    for (let i = 0; i < LEVELS; i++) {
      this.chain.push(new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
    }
    const make = (fragmentShader: string, uniforms: Record<string, unknown>, blending: THREE.Blending = THREE.NoBlending) =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader,
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
        depthTest: false,
        depthWrite: false,
        blending,
      });
    this.down = make(DOWNSAMPLE, { source: null, texel: new THREE.Vector2(), threshold: 0 });
    this.up = make(UPSAMPLE, { source: null, texel: new THREE.Vector2() }, THREE.AdditiveBlending);
    this.final = make(FINAL, {
      scene: this.sceneTarget.texture,
      bloom: this.chain[0].texture,
      speedBlur: 0,
      exposure: 0.74,
      fade: 0,
    });
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  setSize(width: number, height: number): void {
    this.sceneTarget.setSize(width, height);
    this.chain.forEach((t, i) => t.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
  }

  /** `fade` washes the frame to white, used when respawning. */
  render(scene: THREE.Scene, camera: THREE.Camera, speedBlur: number, fade: number): void {
    const { renderer } = this;
    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(scene, camera);

    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    let source: THREE.WebGLRenderTarget = this.sceneTarget;
    this.chain.forEach((target, i) => {
      this.down.uniforms.threshold.value = i === 0 ? 1.15 : 0;
      this.pass(this.down, source, target);
      source = target;
    });
    for (let i = LEVELS - 1; i > 0; i--) this.pass(this.up, this.chain[i], this.chain[i - 1]);

    this.final.uniforms.speedBlur.value = speedBlur;
    this.final.uniforms.fade.value = fade;
    this.quad.material = this.final;
    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCamera);
    renderer.autoClear = autoClear;
  }

  private pass(material: THREE.ShaderMaterial, source: THREE.WebGLRenderTarget, target: THREE.WebGLRenderTarget): void {
    material.uniforms.source.value = source.texture;
    (material.uniforms.texel.value as THREE.Vector2).set(1 / source.width, 1 / source.height);
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  dispose(): void {
    this.sceneTarget.dispose();
    this.chain.forEach((t) => t.dispose());
    [this.down, this.up, this.final].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
