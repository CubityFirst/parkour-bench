/**
 * Sun + sky lighting. The sun's shadow frustum follows the player so shadows stay
 * crisp along the whole route.
 *
 * The intensities are balanced for ACESFilmicToneMapping at exposure 1.0 with the material
 * library's faint sky reflection on matte surfaces (and a sky environment map that leaves the
 * sun disc out, so the sun is counted once): a sunlit ivory roof is displayed close to its
 * palette colour, just under the shoulder of the curve, and the same roof in shadow at about
 * 45 % of that luminance, tinted cool by the sky term.
 */
import {
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Matrix4,
  OrthographicCamera,
  PCFShadowMap,
  Vector2,
  Vector3,
  type Scene,
  type ShadowMapType,
} from 'three';
import { PALETTE } from './Palette';

/**
 * Shadow filter the renderer must be configured with (`renderer.shadowMap.type`). Since three
 * r186 `PCFShadowMap` is the soft filter (five rotated disc taps of hardware PCF) and
 * `PCFSoftShadowMap` is deprecated.
 */
export const SHADOW_MAP_TYPE: ShadowMapType = PCFShadowMap;

/**
 * The sun's shadow camera. An ordinary shadow camera lays its map out at right angles to the
 * light. Seen from a low sun the roofs of this city are a slanted plane, so on them a texel is
 * stretched to nearly twice its width along the sun's heading, a straight parapet shadow crosses
 * the texel rows at an angle (a staircase), and the floor's depth runs through every texel (a
 * row of lit teeth at the foot of each wall, wherever a texel straddles the corner).
 *
 * This camera shears its projection so that the map lies on the ground instead: its columns run
 * along world X and its rows along world Z (sliding along the light as the height changes), and
 * its depth is the height, measured along the light. The world is built from axis-aligned boxes,
 * so their shadow edges now follow the texel grid, a texel is square on every roof, and a floor
 * has a single depth: at the same map size the edges come out straight and almost twice as sharp.
 */
class GroundGridShadowCamera extends OrthographicCamera {
  /** Turns view space into the sheared grid space. Missing only while the base constructor runs. */
  private gridFromView: Matrix4 | undefined;

  /** `towardSun` is the unit vector toward the sun; the map covers `halfExtent` metres to each side along X and Z. */
  constructor(halfExtent: number, near: number, far: number, towardSun: Vector3) {
    super(-halfExtent, halfExtent, halfExtent, -halfExtent, near, far);

    // The axes three gives a shadow camera when it aims it down the light, every frame.
    this.position.copy(towardSun);
    this.lookAt(0, 0, 0);
    this.updateMatrix();
    const right = new Vector3();
    const up = new Vector3();
    this.matrix.extractBasis(right, up, new Vector3());

    // Ground coordinates of a vector: where its tip lands when it is slid along the light to height 0.
    const groundX = (v: Vector3): number => v.x - (v.y * towardSun.x) / towardSun.y;
    const groundZ = (v: Vector3): number => v.z - (v.y * towardSun.z) / towardSun.y;
    // Map X is world X and map Y is world -Z (a mirrored map would swap front and back faces);
    // depth still counts metres along the light, but from a level plane instead of a tilted one.
    this.gridFromView = new Matrix4().set(
      groundX(right), groundX(up), 0, 0,
      -groundZ(right), -groundZ(up), 0, 0,
      right.y / towardSun.y, up.y / towardSun.y, 1, 0,
      0, 0, 0, 1,
    );
    this.updateProjectionMatrix();
  }

  /** three calls this itself whenever it creates the shadow map, so the shear has to be applied here. */
  override updateProjectionMatrix(): void {
    super.updateProjectionMatrix();
    if (!this.gridFromView) return;
    this.projectionMatrix.multiply(this.gridFromView);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}

export interface LightingOptions {
  /**
   * Shadow map resolution in pixels. 2048 by default; 4096 halves the texel (shadow edges twice
   * as sharp) for 4x the fill and memory.
   */
  shadowMapSize?: 2048 | 4096;
}

const SUN_INTENSITY = 7.6;
const HEMISPHERE_INTENSITY = 1.6;

/**
 * Half-size of the square of roof the shadow map covers around the focus point, in metres.
 * Measured over the whole route against a map 2.5 times as wide: 0.2 % of the picture differs,
 * and 64 or 80 m win almost none of it back, while every metre added blurs all the edges.
 */
const SHADOW_HALF_EXTENT = 48;
/**
 * How far the map reaches from the focus, in metres along the light. Its depth is a height (see
 * GroundGridShadowCamera), so under a 33 degree sun these are 120 m up, for the towers that
 * stand over the route, and 165 m down, to the streets 80 m below the roofs with room to spare.
 */
const SHADOW_REACH_TOWARD_SUN = 220;
const SHADOW_REACH_AWAY_FROM_SUN = 300;
/**
 * Blur radius of the PCF disc in shadow texels (about 5 cm on the roofs at the default
 * resolution). The five taps are rotated per pixel, which shows as grain in the penumbra when
 * the player stands next to a shadow edge, and the grain grows with this radius: one texel is
 * where it stops being noticed while the texel staircase is still blurred away. It is not
 * scaled with the map size, so the larger map buys sharper edges, not the same edge again.
 */
const SHADOW_SOFTNESS_TEXELS = 1;
/**
 * Depth bias as a fraction of the shadow camera's depth range: about 2 mm, and AWAY from the
 * light, the opposite of the usual sign. three renders BACK faces into the shadow map, so a
 * sunlit face is never compared with itself and nothing here needs protection from acne. What
 * does need settling is a tie: the underside of every wall and prop that stands on a roof lies
 * exactly in the roof's plane, and on the ground grid both have exactly the same depth. Next to
 * the foot of a wall the filter reads those texels too: pushed toward the light the floor wins
 * the tie and a lit line runs along the foot of every wall inside its own shadow (measured: 9 %
 * of the pixels there; 7 % as a row of teeth with a conventional camera and bias); pushed away
 * it loses, as it should under a solid box (measured: none).
 */
const SHADOW_DEPTH_BIAS = 0.000004;
const DEFAULT_SHADOW_MAP_SIZE = 2048;

/**
 * Density of the exponential-squared haze: 5 % at 150 m (the route ahead stays crisp), half
 * at about 550 m, 90 % at 1 km and effectively opaque from 1.5 km on.
 */
const HAZE_DENSITY = 0.0015;

/** Sets `scene.fog` to the warm distance haze that goes with this lighting. */
export function applyAtmosphere(scene: Scene): void {
  scene.fog = new FogExp2(PALETTE.haze, HAZE_DENSITY);
}

/** Brightness left at street level: the low sun never reaches the bottom of the street canyons. */
const CANYON_FLOOR_SHADE = 0.42;
/** What does arrive down there is sky light, so the shade is cool (RGB multipliers). */
const CANYON_TINT = [0.8, 0.9, 1] as const;
/** The shade fades out over this share of the height between the street and the route. */
const CANYON_DEPTH_SHARE = 0.6;

/**
 * The depth of the street canyons, as uniforms shared by every material of the library. The
 * sun's shadow map only covers the roofs around the player, so the dusk between the buildings is
 * shaded per pixel from the height above the street instead: the playable buildings, the city
 * and every prop darken and cool toward the ground by the same rule.
 */
export const CANYON_UNIFORMS = {
  /** x: street level (world Y), y: 1 / height over which the shade fades out. Until a city sets it: no shade. */
  uCanyon: { value: new Vector2(-1e6, 1) },
  /** Colour multiplier at street level. */
  uCanyonFloor: {
    value: new Vector3(CANYON_TINT[0], CANYON_TINT[1], CANYON_TINT[2]).multiplyScalar(CANYON_FLOOR_SHADE),
  },
};

/** Declares the streets: full canyon shade at `streetY`, fading out part of the way up to the route's roofs at `routeY`. */
export function setStreetCanyons(streetY: number, routeY: number): void {
  const depth = CANYON_DEPTH_SHARE * Math.max(1, routeY - streetY);
  CANYON_UNIFORMS.uCanyon.value.set(streetY, 1 / depth);
}

export class Lighting {
  readonly sun = new DirectionalLight(PALETTE.sunLight, SUN_INTENSITY);
  readonly hemisphere = new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, HEMISPHERE_INTENSITY);

  private readonly towardSun = new Vector3();
  /** How far the light slides sideways per metre it descends: the shadow map's shear along X and Z. */
  private readonly slideX: number;
  private readonly slideZ: number;
  /** World size of one shadow-map texel. */
  private readonly texelSize: number;

  /** Adds the lights (and the sun's target) to `scene`. `sunDirection` points toward the sun. */
  constructor(scene: Scene, sunDirection: Vector3, options: LightingOptions = {}) {
    const mapSize = options.shadowMapSize ?? DEFAULT_SHADOW_MAP_SIZE;
    this.texelSize = (2 * SHADOW_HALF_EXTENT) / mapSize;

    this.towardSun.copy(sunDirection).normalize();
    this.slideX = this.towardSun.x / this.towardSun.y;
    this.slideZ = this.towardSun.z / this.towardSun.y;

    const shadow = this.sun.shadow;
    shadow.mapSize.set(mapSize, mapSize);
    shadow.camera = new GroundGridShadowCamera(
      SHADOW_HALF_EXTENT,
      1,
      SHADOW_REACH_TOWARD_SUN + SHADOW_REACH_AWAY_FROM_SUN,
      this.towardSun,
    );
    shadow.radius = SHADOW_SOFTNESS_TEXELS;
    shadow.bias = SHADOW_DEPTH_BIAS;
    this.sun.castShadow = true;

    scene.add(this.sun, this.sun.target, this.hemisphere);
    this.update(new Vector3());
  }

  /** Re-centres the shadow map on `focus` (snapped to shadow texels to avoid shimmer). */
  update(focus: Vector3): void {
    // The map is a grid on the ground (see GroundGridShadowCamera). Moving it by whole texels keeps
    // every static edge on the same texel boundaries, so shadows do not crawl while the player
    // runs. The height needs no snapping.
    const texel = this.texelSize;
    const slidX = focus.y * this.slideX;
    const slidZ = focus.y * this.slideZ;
    const groundX = Math.round((focus.x - slidX) / texel) * texel;
    const groundZ = Math.round((focus.z - slidZ) / texel) * texel;

    const target = this.sun.target.position;
    target.set(groundX + slidX, focus.y, groundZ + slidZ);
    this.sun.position.copy(target).addScaledVector(this.towardSun, SHADOW_REACH_TOWARD_SUN);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  dispose(): void {
    this.sun.target.removeFromParent();
    this.sun.removeFromParent();
    this.hemisphere.removeFromParent();
    this.sun.dispose();
    this.hemisphere.dispose();
  }
}
