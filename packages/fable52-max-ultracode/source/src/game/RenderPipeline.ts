/**
 * The renderer: one forward pass straight to the canvas, antialiased by the canvas itself, with
 * hue-faithful tone mapping and the sun's shadow map. There is no post-processing: the look is
 * flat ink on paper, and nothing may bloom, flare or grade it afterwards.
 *
 * The quality setting decides how many pixels are drawn (see RESOLUTION); the size of the shadow
 * map follows the same setting in world/Environment.
 */
import * as THREE from 'three';
import { PALETTE } from '../core/Palette';
import type { QualityLevel, Settings } from '../core/Settings';

interface Resolution {
  /** Upper limit of the device pixel ratio that is honoured. */
  maxPixelRatio: number;
  /** Upper limit of the pixels drawn per frame; larger windows are drawn at a lower pixel ratio. */
  maxPixels: number;
}

const RESOLUTION: Readonly<Record<QualityLevel, Resolution>> = {
  high: { maxPixelRatio: 2, maxPixels: 4.2e6 },
  medium: { maxPixelRatio: 1.5, maxPixels: 2.6e6 },
  low: { maxPixelRatio: 1, maxPixels: 2.1e6 },
};

export interface RenderStats {
  drawCalls: number;
  triangles: number;
}

export class RenderPipeline {
  readonly renderer: THREE.WebGLRenderer;

  private readonly frameStats: RenderStats = { drawCalls: 0, triangles: 0 };
  private readonly unsubscribe: () => void;
  /** Matches the device pixel ratio the canvas was last sized for; changes when that ratio does. */
  private pixelRatioQuery: MediaQueryList | null = null;
  private cssWidth = 1;
  private cssHeight = 1;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly settings: Settings) {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Counted by hand in render(), so that the shadow pass is part of the numbers.
    renderer.info.autoReset = false;
    this.renderer = renderer;
    this.applyClearColor();

    // Registered after three's own listener, so by the time this runs the renderer is rebuilt.
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    this.unsubscribe = settings.onChange((_data, changed) => {
      if (changed === null || changed === 'quality') this.applyResolution();
    });
    this.watchPixelRatio();
  }

  /** Size of the canvas on the page, in CSS pixels. */
  setSize(cssWidth: number, cssHeight: number): void {
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.applyResolution();
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, _dt: number): void {
    // While the WebGL context is lost three skips the frame, and the numbers read zero.
    const info = this.renderer.info;
    info.reset();
    this.renderer.render(scene, camera);
    this.frameStats.drawCalls = info.render.calls;
    this.frameStats.triangles = info.render.triangles;
  }

  /** Draw calls and triangles of the last frame, shadow pass included. The same object every time. */
  get stats(): Readonly<RenderStats> {
    return this.frameStats;
  }

  dispose(): void {
    this.unsubscribe();
    this.pixelRatioQuery?.removeEventListener('change', this.onPixelRatioChange);
    this.pixelRatioQuery = null;
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer.dispose();
  }

  /**
   * three rebuilds its own state when the browser hands the context back, and uploads every
   * program, buffer and texture again as it is next used. Only what lived in the old state has
   * to be set again: the clear colour and the viewport.
   */
  private readonly onContextRestored = (): void => {
    this.applyClearColor();
    this.applyResolution(true);
  };

  /**
   * The device pixel ratio can change while the canvas keeps its size in CSS pixels: the window is
   * dragged to a monitor with another scale, or the page is zoomed while the game sits in a frame
   * of fixed size. No resize is reported then. A media query for the current ratio stops matching
   * at that moment, which is the only notice there is.
   */
  private watchPixelRatio(): void {
    this.pixelRatioQuery?.removeEventListener('change', this.onPixelRatioChange);
    this.pixelRatioQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this.pixelRatioQuery.addEventListener('change', this.onPixelRatioChange);
  }

  private readonly onPixelRatioChange = (): void => {
    // The query knows one ratio only: watch for the next change from the new one.
    this.watchPixelRatio();
    this.applyResolution();
  };

  /** The haze colour: what shows if a frame is ever presented before the sky has been drawn. */
  private applyClearColor(): void {
    this.renderer.setClearColor(PALETTE.haze, 1);
  }

  private applyResolution(force = false): void {
    const { maxPixelRatio, maxPixels } = RESOLUTION[this.settings.value.quality];
    const device = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    const budget = Math.sqrt(maxPixels / (this.cssWidth * this.cssHeight));
    const pixelRatio = Math.min(device, budget);

    // Resizing a canvas clears it, so it is left alone unless something really changed.
    const width = Math.floor(this.cssWidth * pixelRatio);
    const height = Math.floor(this.cssHeight * pixelRatio);
    const unchanged = this.canvas.width === width && this.canvas.height === height && this.renderer.getPixelRatio() === pixelRatio;
    if (unchanged && !force) return;
    this.renderer.setDrawingBufferSize(this.cssWidth, this.cssHeight, pixelRatio);
  }
}
