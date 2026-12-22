import * as THREE from 'three';
import type { Quality } from '../game/Settings';
import { buildCity } from '../world/CityGenerator';
import type { Level } from '../world/Level';
import { createCityMaterial } from './CityMaterial';
import { createFlags } from './Flags';
import { Pipeline } from './Pipeline';
import { createSigns } from './Signs';
import { bakeSky, createSky } from './Sky';
import { FIXED_LAYER, SunShadows } from './SunShadows';

interface QualityLevel {
  samples: number;
  occlusion: boolean;
  bloom: boolean;
  shadowSize: number;
  /** Upper limit on rendered pixels; the image is scaled up beyond that. */
  maxPixels: number;
}

const LEVELS: Record<Exclude<Quality, 'auto'>, QualityLevel> = {
  high: { samples: 4, occlusion: true, bloom: true, shadowSize: 2048, maxPixels: 2560 * 1440 },
  medium: { samples: 4, occlusion: true, bloom: true, shadowSize: 1536, maxPixels: 1600 * 900 },
  low: { samples: 2, occlusion: false, bloom: false, shadowSize: 1024, maxPixels: 1280 * 720 },
};
const DESCENDING = ['high', 'medium', 'low'] as const;
/** Automatic mode starts at the best level that draws a frame within this many milliseconds. */
const FRAME_BUDGET = 11;
/** Frames longer than this many seconds count as slow. */
const SLOW_FRAME = 1 / 48;

export interface RenderFrame {
  dt: number;
  time: number;
  yaw: number;
  /** 0 to 1 sense of speed, for the edge blur. */
  rush: number;
  /** 0 to 1 fade to white. */
  fade: number;
}

/** Owns the WebGL context, the scene and everything static in it. */
export class Renderer {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 5000);

  private readonly gl: THREE.WebGLRenderer;
  private readonly pipeline: Pipeline;
  private readonly shadows: SunShadows;
  private readonly outline: readonly THREE.Vector3[];
  private readonly animated: { update(time: number): void }[] = [];
  private active: Exclude<Quality, 'auto'> = 'high';
  /** The level automatic mode starts from on this machine. */
  private suggested: Exclude<Quality, 'auto'> = 'high';
  private requested: Quality | null = null;
  private automatic = true;
  /** Automatic mode's bookkeeping: time at this level, how much of it was slow, and the average frame. */
  private settleTime = 0;
  private slowTime = 0;
  private pace = 0;
  /** Average frame before the first step down. */
  private firstPace = 0;

  constructor(private readonly canvas: HTMLCanvasElement, level: Level) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.info.autoReset = false;

    this.pipeline = new Pipeline(this.gl, LEVELS.high);
    this.shadows = new SunShadows(LEVELS.high.shadowSize);
    this.scene.add(this.shadows.light, this.shadows.light.target);
    // Skylight from above, sunlight bounced off white roofs from below.
    this.scene.add(new THREE.HemisphereLight(0x7fb4ff, 0xb9c4d0, 1.55));

    const material = createCityMaterial();
    const city = buildCity(level);
    for (const geometry of [...level.site.kit.build(), ...city.kit.build()]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.addFixed(mesh);
    }
    for (const geometry of [...level.site.shadowKit.build(), ...city.shadowKit.build()]) {
      const standIn = new THREE.Mesh(geometry, material);
      standIn.layers.set(FIXED_LAYER);
      this.scene.add(standIn);
    }
    const wireShadow = thickShadow(0.045);
    for (const geometry of level.site.wires.build()) {
      const wire = new THREE.Mesh(geometry, material);
      wire.castShadow = true;
      wire.customDepthMaterial = wireShadow;
      this.scene.add(wire);
    }
    for (const object of city.objects(material)) {
      if (object.userData.moving) this.scene.add(object);
      else this.addFixed(object);
    }
    this.addFixed(createSigns([...level.site.signs, ...city.signs]));
    const flags = createFlags([...level.site.flags, ...city.flags]);
    this.scene.add(createSky(), flags.object);
    this.animated.push(city, flags);

    this.outline = courseOutline(level);
    this.bake();
    // A driver reset wipes whatever was drawn only once, so draw it again.
    canvas.addEventListener('webglcontextrestored', () => this.bake());
    this.resize();
  }

  /** Triangles and draw calls of the last frame, for tuning. */
  get stats(): { triangles: number; calls: number; quality: string } {
    return { triangles: this.gl.info.render.triangles, calls: this.gl.info.render.calls, quality: this.active };
  }

  setQuality(quality: Quality): void {
    // Called whenever any setting changes; starting over each time would undo what automatic mode has learnt.
    if (quality === this.requested) return;
    this.requested = quality;
    this.automatic = quality === 'auto';
    this.firstPace = 0;
    this.activate(quality === 'auto' ? this.suggested : quality);
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    const { maxPixels } = LEVELS[this.active];
    const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt(maxPixels / (width * height)));
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(width, height, false);
    this.pipeline.resize(this.canvas.width, this.canvas.height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Compiles every shader up front so the first seconds of a run do not stutter,
   * then times a few frames to find the level automatic mode should start at.
   */
  async warmUp(): Promise<void> {
    await this.compileEverything();
    const chosen = this.active;
    for (const level of DESCENDING) {
      this.suggested = level;
      this.activate(level);
      if (this.timeFrames() < FRAME_BUDGET) break;
    }
    if (!this.automatic) this.activate(chosen);
  }

  /** Draws a frame with nothing hidden or out of view. Shadows have shaders too, and only drawing them compiles those. */
  private async compileEverything(): Promise<void> {
    const before: { object: THREE.Object3D; visible: boolean; frustumCulled: boolean }[] = [];
    this.scene.traverse((object) => {
      const { visible, frustumCulled } = object;
      before.push({ object, visible, frustumCulled });
      Object.assign(object, { visible: true, frustumCulled: false });
    });
    await this.gl.compileAsync(this.scene, this.camera);
    this.render({ dt: 0, time: 0, yaw: this.camera.rotation.y, rush: 1, fade: 0 });
    for (const { object, ...state } of before) Object.assign(object, state);
  }

  /** Milliseconds the quickest of a few frames takes, drawing included. */
  private timeFrames(): number {
    const context = this.gl.getContext();
    const pixel = new Uint8Array(4);
    let quickest = Infinity;
    // The first frame still sets things up, so it only counts if the rest are no better.
    for (let i = 0; i < 5; i++) {
      const started = performance.now();
      this.render({ dt: 0, time: 0, yaw: this.camera.rotation.y, rush: 1, fade: 0 });
      // Reading a pixel back waits for the graphics card to finish.
      context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel);
      quickest = Math.min(quickest, performance.now() - started);
    }
    return quickest;
  }

  render(frame: RenderFrame): void {
    this.gl.info.reset();
    for (const item of this.animated) item.update(frame.time);
    this.shadows.follow(this.camera.position, frame.yaw);
    this.pipeline.rush = frame.rush;
    this.pipeline.fade = frame.fade;
    this.pipeline.render(this.scene, this.camera);
    if (this.automatic) this.adapt(frame.dt);
  }

  dispose(): void {
    this.pipeline.dispose();
    this.shadows.dispose();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) material.dispose();
    });
    this.gl.dispose();
  }

  private addFixed(object: THREE.Object3D): void {
    object.traverse((part) => part.layers.enable(FIXED_LAYER));
    this.scene.add(object);
  }

  /** Everything that needs drawing only once: the clouds and the district's shadows. */
  private bake(): void {
    bakeSky(this.gl);
    this.shadows.bake(this.gl, this.scene, this.outline);
  }

  /** In automatic mode, steps down once frames have been slow for a while. Never flips back and forth. */
  private adapt(dt: number): void {
    // Give a new level a moment, and ignore hiccups such as tab switches.
    this.settleTime += dt;
    if (this.settleTime < 2 || dt <= 0 || dt > 0.25) return;
    this.pace = this.pace > 0 ? this.pace + (dt - this.pace) * 0.03 : dt;
    this.slowTime = dt > SLOW_FRAME ? this.slowTime + dt : Math.max(0, this.slowTime - dt * 1.5);
    if (this.slowTime < 1.5) return;

    const next = DESCENDING[DESCENDING.indexOf(this.active) + 1];
    if (next) {
      this.firstPace ||= this.pace;
      this.activate(next);
      return;
    }
    // Nothing plainer to offer. If it never got any quicker, the screen or a battery saver sets the
    // pace rather than the drawing, so go back to the good-looking version.
    this.automatic = false;
    if (this.firstPace > 0 && this.pace > this.firstPace * 0.9) this.activate(this.suggested);
  }

  private activate(level: Exclude<Quality, 'auto'>): void {
    this.settleTime = 0;
    this.slowTime = 0;
    this.pace = 0;
    if (level === this.active) return;
    this.active = level;
    this.shadows.setMapSize(LEVELS[level].shadowSize);
    this.resize();
    this.pipeline.configure(LEVELS[level]);
  }
}

/** Casts the shadow of something `by` metres thicker all round. Thinner than this, a line breaks up into dashes. */
function thickShadow(by: number): THREE.MeshDepthMaterial {
  const material = new THREE.MeshDepthMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${by.toFixed(3)};`);
  };
  return material;
}

/** Roof corners of every building on the course, for fitting the baked shadows. */
function courseOutline({ site, landmark }: Level): THREE.Vector3[] {
  return site.footprints.flatMap(({ minX, maxX, minZ, maxZ }) => [0, landmark.y].flatMap((y) => [
    new THREE.Vector3(minX, y, minZ), new THREE.Vector3(maxX, y, minZ),
    new THREE.Vector3(minX, y, maxZ), new THREE.Vector3(maxX, y, maxZ),
  ]));
}
