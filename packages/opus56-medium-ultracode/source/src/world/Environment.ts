import {
  type Camera, DirectionalLight, Fog, HemisphereLight, Matrix4, NeutralToneMapping, PMREMGenerator,
  type Scene, Vector3, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { PALETTE, SUN_DIRECTION } from './Palette';
import { Sky } from './SkyShader';

const SHADOW_MAP_SIZE = 3072;
/** Width of the square of world covered by the shadow map, in metres. */
const SHADOW_SPAN = 74;
/** The square is pushed this far ahead of the runner: shadows behind are wasted. */
const SHADOW_LEAD = 25;
const SUN_DISTANCE = 130;

/** Sky, sun, shadows, fog and reflections. */
export class Environment {
  private readonly sun = new DirectionalLight(PALETTE.sun, 4.5);
  /** Blue from above for the shadows, warm from below: light off white roofs. */
  private readonly fill = new HemisphereLight(0x9dbce8, 0xffeedd, 0.72);
  private readonly sky: Sky;
  private reflections: WebGLRenderTarget;

  private readonly sunDirection = new Vector3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z).normalize();
  /** World to light space rotation and back, used to snap the shadow map. */
  private readonly toLight = new Matrix4();
  private readonly fromLight = new Matrix4();
  private readonly heading = new Vector3(0, 0, -1);
  private readonly shadowCentre = new Vector3();

  constructor(private readonly scene: Scene, renderer: WebGLRenderer) {
    // The neutral curve only rolls off highlights: reds stay red, whites white.
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;

    this.sky = new Sky(renderer);
    // Only the renderer knows the camera, so the sky notes where it is facing.
    this.sky.mesh.onBeforeRender = (_renderer, _scene, camera: Camera) => {
      camera.getWorldDirection(this.heading);
    };

    this.reflections = this.bakeReflections(renderer);
    scene.environment = this.reflections.texture;
    scene.environmentIntensity = 0.5;
    scene.fog = new Fog(PALETTE.haze, 40, 1350);

    this.setUpShadows();
    scene.add(this.sky.mesh, this.fill, this.sun, this.sun.target);
  }

  update(focus: Vector3, dt: number): void {
    this.sky.update(focus, dt);

    const flat = Math.hypot(this.heading.x, this.heading.z);
    const lead = flat > 0.01 ? SHADOW_LEAD : 0;
    this.shadowCentre.copy(focus);
    this.shadowCentre.x += (this.heading.x * lead) / Math.max(flat, 0.01);
    this.shadowCentre.z += (this.heading.z * lead) / Math.max(flat, 0.01);

    // Moving the map in whole texels keeps every shadow edge perfectly still.
    const texel = SHADOW_SPAN / SHADOW_MAP_SIZE;
    this.shadowCentre.applyMatrix4(this.toLight);
    this.shadowCentre.x = Math.round(this.shadowCentre.x / texel) * texel;
    this.shadowCentre.y = Math.round(this.shadowCentre.y / texel) * texel;
    this.shadowCentre.applyMatrix4(this.fromLight);

    this.sun.target.position.copy(this.shadowCentre);
    this.sun.position.copy(this.shadowCentre).addScaledVector(this.sunDirection, SUN_DISTANCE);
  }

  /**
   * Restores what only ever existed on the graphics card. Call after a lost
   * context comes back; three uploads everything else again by itself.
   */
  rebake(renderer: WebGLRenderer): void {
    // Clouds first: the reflections are made from them.
    this.sky.rebake(renderer);
    this.reflections.dispose();
    this.reflections = this.bakeReflections(renderer);
    this.scene.environment = this.reflections.texture;
  }

  dispose(): void {
    this.scene.remove(this.sky.mesh, this.fill, this.sun, this.sun.target);
    this.scene.environment = null;
    this.scene.fog = null;
    this.sky.dispose();
    this.reflections.dispose();
    this.sun.dispose();
    this.fill.dispose();
  }

  private setUpShadows(): void {
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
    shadow.radius = 1.7;
    // The course draws its sunlit faces into the map (see LevelMaterials), so
    // surfaces have to be nudged about two texels clear of their own shadow.
    shadow.bias = -0.0001;
    shadow.normalBias = 0.05;
    const half = SHADOW_SPAN / 2;
    Object.assign(shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 20, far: 260 });
    shadow.camera.updateProjectionMatrix();
    // The same rotation three gives the light's camera, so texels line up.
    this.fromLight.lookAt(this.sunDirection, new Vector3(), shadow.camera.up);
    this.toLight.copy(this.fromLight).transpose();
  }

  private bakeReflections(renderer: WebGLRenderer): WebGLRenderTarget {
    const generator = new PMREMGenerator(renderer);
    const { scene, dispose } = this.sky.createReflectionScene();
    const target = generator.fromScene(scene, 0, 0.1, 100);
    dispose();
    generator.dispose();
    return target;
  }
}
