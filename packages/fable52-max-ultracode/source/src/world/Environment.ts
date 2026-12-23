/**
 * Daylight over the city: the sky, the sun with its shadow map, the fill light from the sky and
 * the haze. Everything that decides how bright or how far the world looks is set here, from
 * core/Palette.
 *
 * The sun's shadow map covers a rectangle of ground that travels with the viewer. It is centred a
 * little ahead of them, because that is where they look, and it moves in whole-texel steps so
 * shadow edges do not crawl while the viewer runs. The materials fade shadows out toward the edge
 * of that rectangle (see Materials), so its border is never seen.
 */
import * as THREE from 'three';
import { clamp } from '../core/math';
import { LOOK, PALETTE } from '../core/Palette';
import type { QualityLevel, Settings } from '../core/Settings';
import { acquireMaterials, releaseMaterials, type Materials } from './Materials';
import { SkyDome } from './Sky';

interface ShadowRig {
  /** Side of the shadow map in texels. */
  mapSize: number;
  /** Side of a square of ground as large as the rectangle it covers, in metres. */
  span: number;
  /**
   * Filter sixteen texels instead of nine. The finest map needs it to keep a shadow edge on a
   * deck about a hand wide; the coarser ones are that soft with nine.
   */
  wide: boolean;
}

const SHADOW_RIGS: Readonly<Record<QualityLevel, ShadowRig>> = {
  high: { mapSize: 4096, span: 200, wide: true },
  medium: { mapSize: 2048, span: LOOK.shadowSpan, wide: false },
  low: { mapSize: 1024, span: 90, wide: false },
};

/**
 * How far the shadow volume reaches from its centre toward the sun and away from it. Generous on
 * purpose: towers stand 80 m above the course and shafts drop 260 m below it, and all of them
 * have to be inside to cast or to receive.
 */
const SHADOW_REACH = 400;
const SHADOW_NEAR = 1;
const SHADOW_FAR = 2 * SHADOW_REACH;

/**
 * The materials test every surface against its own plane in the shadow map (see Materials), so
 * the test only has to be pushed toward the sun by the map's rounding: 1.5 mm of its depth range.
 * (Negative is toward the sun, in three's convention.)
 */
const SHADOW_BIAS = -0.0015 / (SHADOW_FAR - SHADOW_NEAR);

/** Shadows fade out over this part of the way from the centre of the shadow map to its edge. */
const SHADOW_FADE_START = 0.8;
const SHADOW_FADE_END = 0.98;

/**
 * The sun is a touch brighter than LOOK.sunIntensity. Measured on screen, the art direction's
 * sunlit deck asks for 8% more sun and its sunlit bone wall for 5% less; this splits the
 * difference so that both land within five levels of their targets. The shadow-side targets
 * depend on the fill alone and are met exactly at LOOK.fillIntensity.
 */
const SUN_TRIM = 1.018;

/**
 * How far shadow texels may be stretched to fit the sun's bearing (see `Environment.applyQuality`):
 * the longer side is at most this many times the shorter.
 */
const MAX_TEXEL_STRETCH = 2;

/**
 * The shadow camera. three aims it down the sun's rays; this one then lays its picture out on the
 * ground instead of square to the rays: u runs east and v north. In a city of axis-aligned boxes
 * that puts the shadow of every roof edge, parapet and wall top exactly along the rows and columns
 * of texels, so those edges come out straight instead of stair-stepped, and one texel covers the
 * same patch of deck everywhere.
 */
class GroundShadowCamera extends THREE.OrthographicCamera {
  /** The 2 x 2 matrix from the camera's own x and y to clip space, by rows; unset until laid out. */
  private layout: readonly [number, number, number, number] | undefined;

  /**
   * @param sun unit vector toward the sun
   * @param spanEast what the map covers on the ground from west to east, in metres
   * @param spanNorth the same from south to north
   */
  layOut(sun: THREE.Vector3, spanEast: number, spanNorth: number, near: number, far: number): void {
    // The camera's axes, as three's lookAt sets them for a view down the rays with +Y up.
    const right = new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP, sun).normalize();
    const up = new THREE.Vector3().crossVectors(sun, right);
    // Where a step along an axis ends up on the ground once it is slid down the ray.
    const east = (axis: THREE.Vector3): number => axis.x - (sun.x / sun.y) * axis.y;
    const south = (axis: THREE.Vector3): number => axis.z - (sun.z / sun.y) * axis.y;
    const halfEast = spanEast / 2;
    const halfNorth = spanNorth / 2;
    // North is up in the map, which keeps the picture unmirrored (and front faces front).
    this.layout = [east(right) / halfEast, east(up) / halfEast, -south(right) / halfNorth, -south(up) / halfNorth];
    this.near = near;
    this.far = far;
    this.updateProjectionMatrix();
  }

  /** three calls this whenever it creates the shadow map. */
  override updateProjectionMatrix(): void {
    if (!this.layout) {
      // Reached from the base constructor, before there is a layout.
      super.updateProjectionMatrix();
      return;
    }
    const [xx, xy, yx, yy] = this.layout;
    const depth = this.far - this.near;
    this.projectionMatrix.set(xx, xy, 0, 0, yx, yy, 0, 0, 0, 0, -2 / depth, -(this.far + this.near) / depth, 0, 0, 0, 1);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}

export class Environment {
  /** Unit vector pointing from the world toward the sun. */
  readonly sunDirection = new THREE.Vector3(LOOK.sunDirection.x, LOOK.sunDirection.y, LOOK.sunDirection.z).normalize();

  private readonly sun = new THREE.DirectionalLight(PALETTE.sunLight, LOOK.sunIntensity * SUN_TRIM);
  private readonly fill = new THREE.HemisphereLight(PALETTE.skyFill, PALETTE.bounceFill, LOOK.fillIntensity);
  private readonly fog = new THREE.FogExp2(PALETTE.haze, LOOK.fogDensity);
  private readonly shadowCamera = new GroundShadowCamera();
  private readonly sky: SkyDome;
  private readonly materials: Materials;
  private readonly unsubscribe: () => void;

  /** Horizontal view direction; kept from the last frame while the viewer looks straight up or down. */
  private headingX = 0;
  private headingZ = -1;
  /** Size of one shadow texel on the ground, in metres. */
  private texelEast = 1;
  private texelNorth = 1;
  /** The shadow filter of the quality in use (see ShadowRig.wide). */
  private wideFilter = false;

  constructor(private readonly scene: THREE.Scene, settings: Settings) {
    this.materials = acquireMaterials();
    this.materials.setSunDirection(this.sunDirection);

    this.sky = new SkyDome(this.sunDirection);

    this.sun.name = 'sun';
    this.sun.castShadow = true;
    this.sun.shadow.camera = this.shadowCamera;
    this.sun.shadow.bias = SHADOW_BIAS;
    this.fill.name = 'sky-fill';
    this.applyQuality(settings.value.quality);
    this.placeShadow(0, 0, 0);

    // The sky mesh is the background; a flat colour behind it would only cost a clear.
    scene.background = null;
    scene.fog = this.fog;
    scene.add(this.sky.mesh, this.sun, this.sun.target, this.fill);

    this.unsubscribe = settings.onChange((data, changed) => {
      if (changed === null || changed === 'quality') this.applyQuality(data.quality);
    });
  }

  /** Call every frame with the viewer's position and forward direction. */
  update(viewPosition: THREE.Vector3, viewDirection: THREE.Vector3, _dt: number): void {
    const horizontal = Math.hypot(viewDirection.x, viewDirection.z);
    if (horizontal > 0.05) {
      this.headingX = viewDirection.x / horizontal;
      this.headingZ = viewDirection.z / horizontal;
    }
    this.placeShadow(
      viewPosition.x + this.headingX * LOOK.shadowLead,
      viewPosition.y,
      viewPosition.z + this.headingZ * LOOK.shadowLead,
    );
  }

  dispose(): void {
    this.unsubscribe();
    this.scene.remove(this.sky.mesh, this.sun, this.sun.target, this.fill);
    if (this.scene.fog === this.fog) this.scene.fog = null;
    this.sky.dispose();
    // Also frees the shadow map.
    this.sun.dispose();
    this.fill.dispose();
    releaseMaterials();
  }

  /**
   * Centres the shadow map on the sun's ray through a point. The ray is identified by where it
   * meets the ground plane, and that place is moved onto the texel grid of the map: texels then
   * stay put on the world while the map travels, which is what keeps shadow edges still.
   */
  private placeShadow(x: number, y: number, z: number): void {
    const sun = this.sunDirection;
    const climb = y / sun.y;
    const groundX = Math.round((x - sun.x * climb) / this.texelEast) * this.texelEast;
    const groundZ = Math.round((z - sun.z * climb) / this.texelNorth) * this.texelNorth;
    // Back up the ray to the height of the point, so that the depth range stays centred on it.
    this.sun.target.position.set(groundX + sun.x * climb, y, groundZ + sun.z * climb);
    this.sun.position.copy(this.sun.target.position).addScaledVector(sun, SHADOW_REACH);
  }

  /**
   * Builds the shaders of both shadow filters: the one the quality in use needs, and the one a
   * change of quality would swap in. `compile` is called once with each in place, the one in use
   * first (the frame about to be drawn waits for it) and left in place afterwards. Without this the
   * other variant is first built at the change itself, which freezes the picture for as long as
   * the driver takes to link it: half a second on a fast machine, in the middle of a run.
   */
  compileShadowFilters(compile: () => void): void {
    compile();
    this.materials.setShadowFilter(!this.wideFilter);
    compile();
    this.materials.setShadowFilter(this.wideFilter);
  }

  private applyQuality(quality: QualityLevel): void {
    const rig = SHADOW_RIGS[quality];
    this.wideFilter = rig.wide;
    const shadow = this.sun.shadow;
    // Texels are stretched until the sun's bearing is exactly their diagonal. The shadow of an
    // upright edge runs along that bearing, so it crosses the map from texel corner to texel
    // corner in even steps, as clean as the shadows of level edges along the rows and columns.
    // At any other proportion its steps would come in an uneven rhythm, which no filter hides.
    const sun = this.sunDirection;
    const stretch = Math.sqrt(clamp(Math.abs(sun.z) / Math.max(Math.abs(sun.x), 1e-6), 1 / MAX_TEXEL_STRETCH, MAX_TEXEL_STRETCH));
    const spanEast = rig.span / stretch;
    const spanNorth = rig.span * stretch;
    this.texelEast = spanEast / rig.mapSize;
    this.texelNorth = spanNorth / rig.mapSize;
    this.shadowCamera.layOut(sun, spanEast, spanNorth, SHADOW_NEAR, SHADOW_FAR);
    this.materials.setShadowMap({
      spanEast,
      spanNorth,
      depth: SHADOW_FAR - SHADOW_NEAR,
      fadeStart: SHADOW_FADE_START,
      fadeEnd: SHADOW_FADE_END,
      wide: rig.wide,
    });

    if (shadow.mapSize.x !== rig.mapSize) {
      shadow.mapSize.set(rig.mapSize, rig.mapSize);
      // three allocates the map on the next frame at the new size.
      shadow.map?.dispose();
      shadow.map = null;
    }
  }
}
