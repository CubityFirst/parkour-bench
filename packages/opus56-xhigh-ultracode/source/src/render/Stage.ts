import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { createAtmosphereFog, installAtmosphere, sunVector } from './atmosphere';
import { CloudMap } from './CloudMap';
import { PALETTE } from './palette';
import { PostPipeline, type PostQuality } from './PostPipeline';
import { Sky } from './Sky';
import { castFromBothSides, installSunShadow, SunShadow } from './SunShadow';

export type Quality = 'high' | 'medium' | 'low';

interface QualityPreset extends PostQuality {
  /** Upper limits for the resolution: relative to CSS pixels, and in total megapixels. */
  pixelRatio: number;
  megapixels: number;
  /** Shadow map size per box, half extents of the two boxes in metres, filter radius in texels. */
  shadowSize: number;
  shadowRadii: [number, number];
  shadowFilter: number;
}

const QUALITY: Record<Quality, QualityPreset> = {
  high: {
    pixelRatio: 1.5, megapixels: 3.7, samples: 4, bloom: true, occlusion: true, blurTaps: 12,
    shadowSize: 2048, shadowRadii: [28, 150], shadowFilter: 2,
  },
  medium: {
    pixelRatio: 1, megapixels: 2.1, samples: 4, bloom: true, occlusion: false, blurTaps: 8,
    shadowSize: 1536, shadowRadii: [26, 130], shadowFilter: 2,
  },
  low: {
    pixelRatio: 0.75, megapixels: 1.1, samples: 2, bloom: false, occlusion: false, blurTaps: 6,
    shadowSize: 1024, shadowRadii: [22, 95], shadowFilter: 1,
  },
};

/** Renderer, camera, sun, sky and post chain: everything about HOW the scene is drawn. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly post: PostPipeline;

  private readonly clouds = new CloudMap();
  private readonly sky = new Sky(this.clouds.texture);
  private readonly sun = new SunLight(PALETTE.sun, 4.1);
  private readonly sunShadow = new SunShadow();
  private quality: Quality = 'high';
  private environment: THREE.WebGLRenderTarget | null = null;
  private castersPrepared = false;

  constructor(private readonly container: HTMLElement) {
    // Both must run before the first material is compiled.
    installAtmosphere();
    installSunShadow();

    // MSAA happens in the HDR target, so the canvas itself needs none.
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the composite pass encodes sRGB itself
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(90, 1, 0.08, 2600);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.scene.fog = createAtmosphereFog();
    this.scene.add(this.sky.mesh);

    this.sun.position.copy(sunVector).multiplyScalar(100);
    this.sun.castShadow = true;
    this.sun.shadow = this.sunShadow;
    this.sunShadow.bias = -0.00006;
    this.scene.add(this.sun);
    // Blue skylight from above, sunlight bounced off the roofs from below: this tints the shade.
    this.scene.add(new THREE.HemisphereLight(PALETTE.skylight, PALETTE.bounce, 1.2));

    this.post = new PostPipeline(this.renderer);
    this.bakeSky();
    this.setQuality('high');
    window.addEventListener('resize', this.resize);
    // Registered after three's own handler, so the renderer is usable again when this runs.
    this.renderer.domElement.addEventListener('webglcontextrestored', this.bakeSky);
  }

  /** Renders everything that is only drawn once: the cloud map and the pre-filtered reflections. */
  private readonly bakeSky = (): void => {
    this.clouds.bake(this.renderer);
    const reflection = new Sky(this.clouds.texture, true);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment?.dispose();
    this.environment = pmrem.fromScene(new THREE.Scene().add(reflection.mesh), 0, 0.1, 100);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.85;
    reflection.dispose();
    pmrem.dispose();
  };

  setQuality(quality: Quality): void {
    this.quality = quality;
    const preset = QUALITY[quality];
    this.post.setQuality(preset);
    const shadow = this.sunShadow;
    if (shadow.mapSize.x !== preset.shadowSize) {
      shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.radii[0] = preset.shadowRadii[0];
    shadow.radii[1] = preset.shadowRadii[1];
    shadow.radius = preset.shadowFilter;
    this.resize();
  }

  get currentQuality(): Quality {
    return this.quality;
  }

  readonly resize = (): void => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const preset = QUALITY[this.quality];
    // High-dpi laptops have far more pixels than their GPU can shade: cap both density and total.
    const affordable = Math.sqrt((preset.megapixels * 1e6) / (width * height));
    this.renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * Math.min(1, preset.pixelRatio), preset.pixelRatio, affordable));
    this.renderer.setSize(width, height);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.post.setSize(size.x, size.y);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  render(time: number): void {
    if (!this.castersPrepared) {
      // The scene is filled after construction, so this waits for the first frame.
      castFromBothSides(this.scene);
      this.castersPrepared = true;
    }
    this.sky.update(time);
    this.post.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.resize);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.bakeSky);
    this.environment?.dispose();
    this.clouds.dispose();
    this.sky.dispose();
    this.sun.dispose();
    this.post.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
