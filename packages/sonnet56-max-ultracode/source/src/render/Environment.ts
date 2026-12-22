/**
 * Sky, sun, ambient light, atmospheric fog, reflections and tone mapping.
 *
 * The sky is painted once into cube maps (background + prefiltered environment). The sun casts soft
 * shadows through an orthographic box that follows the player and moves in whole shadow-map texels, so
 * shadow edges do not crawl as the camera runs.
 */
import * as THREE from 'three';
import type { EffectsQuality } from '../game/Settings.ts';
import { bakeSky, type BakedSky } from './sky/bakeSky.ts';
import { PALETTE } from './sky/palette.ts';

const EXPOSURE = 1.0;
const SUN_INTENSITY = 3.5;
const FILL_INTENSITY = 0.7;
const HEMI_INTENSITY = 0.95;
const ENVIRONMENT_INTENSITY = 0.48;
const FOG_NEAR = 100;
const FOG_FAR = 920;

/** Shadow box half width (m), map size and softness (in texels) for each quality level. A wider filter
 * than this turns penumbrae grainy, because three samples it with only a few rotated taps. */
const SHADOWS = {
  high: { size: 2048, half: 56, radius: 1.2 },
  low: { size: 1024, half: 34, radius: 1.0 },
} as const;
/** How far up the sun direction the shadow camera sits, and how deep it looks. */
const SHADOW_DISTANCE = 130;
const SHADOW_DEPTH = 290;

export class Environment {
  /** Unit vector pointing from the world toward the sun. */
  readonly sunDirection = new THREE.Vector3(0.36, 0.8, 0.48).normalize();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly sun = new THREE.DirectionalLight(PALETTE.sun, SUN_INTENSITY);
  /** A weak, shadowless light from the opposite side so north and west faces never go muddy. */
  private readonly fill = new THREE.DirectionalLight(0xdde9ff, FILL_INTENSITY);
  private readonly hemisphere = new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, HEMI_INTENSITY);
  private sky: BakedSky;
  private readonly fog = new THREE.Fog(PALETTE.skyHorizon.clone(), FOG_NEAR, FOG_FAR);
  private readonly overlayLights: THREE.Object3D[] = [];
  private readonly overlays: THREE.Scene[] = [];
  private shadow: (typeof SHADOWS)[EffectsQuality] = SHADOWS.high;

  // Light-space basis of the shadow camera and scratch vectors for texel snapping.
  private readonly lightRight = new THREE.Vector3();
  private readonly lightUp = new THREE.Vector3();
  private readonly snapped = new THREE.Vector3();
  /** The baked cube maps are render targets, whose contents do not survive a lost GPU context. */
  private readonly rebake = (): void => {
    // The old maps are deliberately not disposed: their GPU handles died with the context, and asking
    // the restored one to delete them only raises WebGL errors.
    this.sky = bakeSky(this.renderer, this.sunDirection);
    this.scene.background = this.sky.background;
    this.scene.environment = this.sky.environment;
    for (const overlay of this.overlays) overlay.environment = this.sky.environment;
  };

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.renderer = renderer;
    this.scene = scene;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = EXPOSURE;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    this.sky = bakeSky(renderer, this.sunDirection);
    scene.background = this.sky.background;
    scene.environment = this.sky.environment;
    scene.environmentIntensity = ENVIRONMENT_INTENSITY;
    scene.fog = this.fog;

    // The same basis three builds with lookAt() for the shadow camera.
    this.lightRight.crossVectors(THREE.Object3D.DEFAULT_UP, this.sunDirection).normalize();
    this.lightUp.crossVectors(this.sunDirection, this.lightRight).normalize();

    this.fill.position.set(-0.78, 0.34, -0.52);
    this.configureShadow();
    scene.add(this.sun, this.sun.target, this.fill, this.hemisphere);
    this.update(new THREE.Vector3(0, 24, 0));
    renderer.domElement.addEventListener('webglcontextrestored', this.rebake);
  }

  /** Add lights matching the world to the first-person body overlay scene. */
  addOverlayLights(overlay: THREE.Scene): void {
    const sun = new THREE.DirectionalLight(PALETTE.sun, SUN_INTENSITY * 0.92);
    sun.position.copy(this.sunDirection);
    const fill = this.fill.clone();
    const hemisphere = this.hemisphere.clone();
    overlay.add(sun, fill, hemisphere);
    overlay.environment = this.sky.environment;
    overlay.environmentIntensity = ENVIRONMENT_INTENSITY;
    this.overlayLights.push(sun, fill, hemisphere);
    this.overlays.push(overlay);
  }

  /** Keep the shadow camera centred on the player. Called every frame. */
  update(focus: THREE.Vector3): void {
    const texel = (this.shadow.half * 2) / this.shadow.size;
    const right = focus.dot(this.lightRight);
    const up = focus.dot(this.lightUp);
    this.snapped
      .copy(focus)
      .addScaledVector(this.lightRight, Math.round(right / texel) * texel - right)
      .addScaledVector(this.lightUp, Math.round(up / texel) * texel - up);
    this.sun.target.position.copy(this.snapped);
    this.sun.position.copy(this.snapped).addScaledVector(this.sunDirection, SHADOW_DISTANCE);
    this.sun.target.updateMatrixWorld();
  }

  setQuality(quality: EffectsQuality): void {
    this.shadow = SHADOWS[quality];
    this.configureShadow();
    // Direct rendering blends fog after tone mapping, so hand it the already tone-mapped horizon colour
    // to keep distant buildings melting into the sky.
    this.fog.color.copy(PALETTE.skyHorizon);
    if (quality === 'low') neutralToneMap(this.fog.color, EXPOSURE);
  }

  dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.rebake);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.scene.remove(this.sun, this.sun.target, this.fill, this.hemisphere);
    for (const light of this.overlayLights) light.removeFromParent();
    this.overlayLights.length = 0;
    for (const overlay of this.overlays) overlay.environment = null;
    this.overlays.length = 0;
    this.scene.background = null;
    this.scene.environment = null;
    this.scene.fog = null;
    this.sky.dispose();
    this.renderer.toneMapping = THREE.NoToneMapping;
  }

  private configureShadow(): void {
    const { size, half, radius } = this.shadow;
    const light = this.sun;
    light.castShadow = true;
    const shadow = light.shadow;
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.radius = radius;
    // three draws back faces into the shadow map, so only a whisper of bias is needed; more would lift
    // shadows off their casters.
    shadow.bias = -0.00002;
    shadow.normalBias = 0.008;
    const camera = shadow.camera;
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    camera.near = 1;
    camera.far = SHADOW_DEPTH;
    camera.updateProjectionMatrix();
  }
}

/** The Khronos "neutral" curve, as three applies it in the shader, for a single linear colour. */
function neutralToneMap(color: THREE.Color, exposure: number): void {
  color.multiplyScalar(exposure);
  const low = Math.min(color.r, color.g, color.b);
  const offset = low < 0.08 ? low - 6.25 * low * low : 0.04;
  color.setRGB(color.r - offset, color.g - offset, color.b - offset);
  const peak = Math.max(color.r, color.g, color.b);
  const start = 0.8 - 0.04;
  if (peak < start) return;
  const range = 1 - start;
  const newPeak = 1 - (range * range) / (peak + range - start);
  color.multiplyScalar(newPeak / peak);
  const g = 1 - 1 / (0.15 * (peak - newPeak) + 1);
  color.setRGB(color.r + (newPeak - color.r) * g, color.g + (newPeak - color.g) * g, color.b + (newPeak - color.b) * g);
}
