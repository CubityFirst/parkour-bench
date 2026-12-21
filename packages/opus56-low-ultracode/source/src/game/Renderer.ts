import {
  HalfFloatType, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, Vector2, WebGLRenderer, WebGLRenderTarget,
  type PerspectiveCamera, type Scene,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** Radial streaks towards the screen edge at speed, plus a faint vignette. */
const SPEED_SHADER = {
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uAmount; varying vec2 vUv;
    void main() {
      vec2 c = vUv - 0.5;
      float edge = smoothstep(0.3, 0.72, length(c));
      vec4 col = texture2D(tDiffuse, vUv);
      float a = uAmount * edge;
      if (a > 0.002) {
        for (int i = 1; i < 7; i++) col += texture2D(tDiffuse, vUv - c * a * 0.075 * float(i) / 6.0);
        col /= 7.0;
      }
      col.rgb = mix(col.rgb, col.rgb * col.rgb * (3.0 - 2.0 * col.rgb), 0.16);
      col.rgb *= 1.0 - 0.13 * smoothstep(0.45, 0.85, length(c));
      gl_FragColor = col;
    }`,
};

const MAX_RATIO = 1.75;
const MIN_RATIO = 0.7;

/** WebGL setup, optional post effects and automatic resolution scaling. */
export class Renderer {
  readonly gl: WebGLRenderer;
  effects = true;
  private readonly composer: EffectComposer;
  private readonly speedPass = new ShaderPass(SPEED_SHADER);
  private readonly scene: Scene;
  private readonly camera: PerspectiveCamera;
  private ratio = Math.min(devicePixelRatio, MAX_RATIO);
  private frameTime = 1 / 60;
  private settle = 3;
  /** Seconds of smooth play needed before trying a higher resolution again. */
  private patience = 8;
  private smooth = 0;

  constructor(canvas: HTMLCanvasElement, scene: Scene, camera: PerspectiveCamera) {
    this.scene = scene;
    this.camera = camera;
    this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = SRGBColorSpace;
    this.gl.toneMapping = NeutralToneMapping;
    this.gl.toneMappingExposure = 0.92;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.composer = new EffectComposer(this.gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(new UnrealBloomPass(new Vector2(256, 256), 0.16, 0.5, 1.05));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.speedPass);
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  private resize(): void {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    this.gl.setPixelRatio(this.ratio);
    this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Lower the resolution when frames are consistently slow; restore it carefully. */
  adapt(dt: number): void {
    if (dt > 0.2) return; // tab switch or a one-off hitch
    // Clamped, so a single hitch cannot trigger a drop.
    this.frameTime += (Math.min(dt, 1 / 25) - this.frameTime) * 0.02;
    this.settle -= dt;
    this.smooth = this.frameTime < 1 / 57 ? this.smooth + dt : 0;
    if (this.settle > 0) return;
    const top = Math.min(devicePixelRatio, MAX_RATIO);
    let next = this.ratio;
    if (this.frameTime > 1 / 50) next = Math.max(MIN_RATIO, this.ratio * 0.85);
    else if (this.smooth > this.patience) next = Math.min(top, this.ratio * 1.1);
    if (Math.abs(next - this.ratio) < 0.02) return;
    if (next < this.ratio) this.patience = Math.min(60, this.patience * 1.5);
    this.smooth = 0;
    this.ratio = next;
    this.settle = 3;
    this.resize();
  }

  render(speedAmount: number): void {
    if (!this.effects) {
      this.gl.render(this.scene, this.camera);
      return;
    }
    this.speedPass.uniforms.uAmount.value = speedAmount;
    this.composer.render();
  }
}
