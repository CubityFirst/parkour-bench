/**
 * Thin wrapper around WebGLRenderer: HDR output with tone mapping, multisampling, the
 * post effect, and a resolution budget so the game holds its frame rate on laptops.
 */
import * as THREE from 'three';
import { EXPOSURE } from './Palette.ts';
import { PostEffect } from './PostEffect.ts';

export type QualityName = 'low' | 'medium' | 'high';

export interface QualityProfile {
  /** Upper bound for the number of pixels rendered per frame. */
  pixelBudget: number;
  maxPixelRatio: number;
  /** Shadow map size per cascade. */
  shadowSize: number;
  bloom: boolean;
}

/**
 * Each step down cuts real work on an ordinary 1080p laptop screen: fewer pixels (the
 * image is scaled up by the browser), smaller shadow maps, and finally no bloom.
 */
export const QUALITY: Record<QualityName, QualityProfile> = {
  low: { pixelBudget: 1280 * 720, maxPixelRatio: 1, shadowSize: 1024, bloom: false },
  medium: { pixelBudget: 1600 * 900, maxPixelRatio: 1.25, shadowSize: 1536, bloom: true },
  high: { pixelBudget: 2560 * 1440, maxPixelRatio: 2, shadowSize: 2048, bloom: true },
};

const ORDER: QualityName[] = ['low', 'medium', 'high'];

export class Renderer {
  readonly three: THREE.WebGLRenderer;
  readonly post = new PostEffect();
  quality: QualityName = 'high';
  /** Set when the quality changed and the world has to pick up the new shadow size. */
  onQualityChange: ((profile: QualityProfile) => void) | null = null;

  private width = 1;
  private height = 1;
  /** Frame-time watchdog for automatic quality. */
  private auto = false;
  private slowTime = 0;
  private sampleTime = 0;
  private sampleFrames = 0;

  constructor(canvas: HTMLCanvasElement) {
    // The scene is drawn into the renderer's own multisampled HDR target and only copied
    // to the canvas at the very end, so the canvas itself needs neither multisampling nor
    // a depth buffer (asking for them would cost memory and a resolve every frame).
    const gl = canvas.getContext('webgl2', {
      // Same as three.js asks for by default; every frame is written fully opaque.
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.three = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      // These two describe the scene target: 4x multisampling with a depth buffer.
      antialias: true,
      depth: true,
      stencil: false,
      // Render in HDR; tone mapping and the sRGB conversion happen in the output pass.
      outputBufferType: THREE.HalfFloatType,
    });
    const r = this.three;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = EXPOSURE;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0xcfe2f8, 1);
    r.info.autoReset = true;
    r.setEffects([this.post]);
  }

  get profile(): QualityProfile {
    return QUALITY[this.quality];
  }

  get aspect(): number {
    return this.width / this.height;
  }

  /**
   * First guess for automatic quality, from the name of the graphics adapter. Only a
   * starting point: the frame-time watchdog still steps down if it turns out too slow.
   */
  suggestQuality(): QualityName {
    const gl = this.three.getContext();
    let name = '';
    try {
      name = String(gl.getParameter(gl.RENDERER) ?? '');
      if (name === '' || /webkit|mozilla/i.test(name)) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      }
    } catch {
      name = '';
    }
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'low';
    // Integrated laptop graphics and phone-class chips start one step down ("High" can
    // still be picked by hand in the settings).
    if (/intel/i.test(name) && !/\barc\b/i.test(name)) return 'medium';
    if (/radeon(\(tm\))? graphics|radeon(\(tm\))? vega/i.test(name)) return 'medium';
    if (/mali|adreno|powervr/i.test(name)) return 'medium';
    return 'high';
  }

  /** `auto` lets the renderer step the quality down if the frame rate is poor. */
  setQuality(quality: QualityName, auto: boolean): void {
    this.auto = auto;
    this.slowTime = 0;
    this.sampleTime = 0;
    this.sampleFrames = 0;
    if (quality === this.quality && this.post.bloomEnabled === QUALITY[quality].bloom) {
      this.applySize();
      return;
    }
    this.quality = quality;
    this.post.bloomEnabled = this.profile.bloom;
    this.applySize();
    this.onQualityChange?.(this.profile);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.applySize();
  }

  private applySize(): void {
    const p = this.profile;
    const device = Math.min(window.devicePixelRatio || 1, p.maxPixelRatio);
    const budget = Math.sqrt(p.pixelBudget / (this.width * this.height));
    const ratio = Math.max(0.5, Math.min(device, budget));
    this.three.setPixelRatio(ratio);
    this.three.setSize(this.width, this.height, false);
  }

  /**
   * Feeds the frame-time watchdog. Returns the new quality when it stepped down.
   * Only sustained slowness counts, so a hitch while shaders compile changes nothing.
   */
  monitor(dt: number): QualityName | null {
    if (!this.auto || dt <= 0 || dt > 0.25) return null;
    this.sampleTime += dt;
    this.sampleFrames++;
    if (this.sampleTime < 1) return null;
    const fps = this.sampleFrames / this.sampleTime;
    this.sampleTime = 0;
    this.sampleFrames = 0;
    this.slowTime = fps < 48 ? this.slowTime + 1 : Math.max(0, this.slowTime - 0.5);
    if (this.slowTime < 3) return null;
    const i = ORDER.indexOf(this.quality);
    if (i <= 0) {
      this.auto = false;
      return null;
    }
    this.setQuality(ORDER[i - 1], true);
    return this.quality;
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.three.render(scene, camera);
  }
}
