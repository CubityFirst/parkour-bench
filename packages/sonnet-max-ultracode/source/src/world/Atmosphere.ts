/**
 * Renderer set-up, procedural sky, image based light, fog, sun + sky light and sun shadows.
 *
 * EXPOSURE BUDGET (three r187: punctual lights carry no pi factor; diffuse = albedo / pi * E):
 *   white roof albedo a = 0.84, sun I = 3.4 at cos(zenith) = 0.86
 *     direct   = 0.84 * 3.4 * 0.86 / pi        = 0.78  (warm 0xfff4e0 -> r .78 g .72 b .58)
 *     hemi     = 0.84 / pi * 1.15 * sky(.52,.72,1)   = (.16, .22, .31)
 *     env IBL  = 0.84 * 0.3 * sky irradiance(.4,.6,.9) = (.10, .15, .23)
 *     sunlit  ~= (1.04, 1.09, 1.12)  -> NeutralToneMapping -> ~0.93 (glowing white)
 *     shadow  ~= (.26, .37, .54)     -> ~0.35 linear, soft blue-gray
 * Fog is applied after tone mapping (output colour space), and the sRGB background texture is not
 * tone mapped, so the fog colour equals the sky horizon colour pixel for pixel.
 */
import * as THREE from 'three';
import { SUN_DIRECTION } from '../config';
import { canvasToTexture } from './gfxCanvas';
import { paintSky, SKY_HORIZON_HEX } from './gfxSky';

/** Tuning knobs. */
export const ATMOSPHERE = {
  EXPOSURE: 1.0,
  SUN_INTENSITY: 3.4,
  SUN_COLOR: 0xfff4e0,
  HEMI_INTENSITY: 1.15,
  HEMI_SKY: 0xbfdcff,
  HEMI_GROUND: 0xe9eef5,
  /** scene.environmentIntensity (materials with an explicit envMap use their own envMapIntensity). */
  ENV_INTENSITY: 0.3,
  /** FogExp2 density: 100 m 1%, 300 m 8%, 600 m 30%, 1200 m 76%. */
  FOG_DENSITY: 0.001,
  SHADOW_MAP: 2048,
  /** Half size (m) of the orthographic shadow frustum. */
  SHADOW_HALF: 70,
  /** Distance of the sun light from its target along the sun direction. */
  SUN_DISTANCE: 260,
} as const;

export function configureRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Neutral keeps the brand red red (ACES / AgX would shift it to orange / pink).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = ATMOSPHERE.EXPOSURE;
  renderer.shadowMap.enabled = true;
  // PCFSoftShadowMap was removed in r186+; PCFShadowMap already does a rotated 5-tap Vogel disc.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = true;
}

export interface Atmosphere {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  /** Image based light texture (PMREM, or the plain equirect sky if PMREM failed). */
  readonly envMap: THREE.Texture;
  /** Move the shadow frustum to follow `focus` (texel snapped). Call once per rendered frame. */
  update(dt: number, focus: THREE.Vector3): void;
  dispose(): void;
}

export function createAtmosphere(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Atmosphere {
  const sunDir = new THREE.Vector3(SUN_DIRECTION[0], SUN_DIRECTION[1], SUN_DIRECTION[2]).normalize();

  // ---- sky: painted once, used as background + (via PMREM) as environment ----
  const skyCanvas = paintSky([sunDir.x, sunDir.y, sunDir.z]);
  const skyTex = canvasToTexture(skyCanvas, { repeat: false });
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.wrapS = THREE.RepeatWrapping; // horizontal wrap = no seam in the background
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  skyTex.generateMipmaps = false;
  skyTex.minFilter = THREE.LinearFilter;
  skyTex.anisotropy = 1;
  skyTex.needsUpdate = true;

  const horizon = new THREE.Color(SKY_HORIZON_HEX);
  scene.background = skyTex;
  scene.backgroundIntensity = 1;

  let envTarget: THREE.WebGLRenderTarget | null = null;
  let envMap: THREE.Texture = skyTex; // fallback: three converts an equirect environment itself
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      envTarget = pmrem.fromEquirectangular(skyTex);
      envMap = envTarget.texture;
    } finally {
      pmrem.dispose(); // frees the generator's internal targets / shader, keeps `envTarget`
    }
  } catch {
    envTarget = null;
    envMap = skyTex;
    // A GPU hiccup must never stop the game: the plain sky + hemisphere light still look right.
  }
  scene.environment = envMap;
  scene.environmentIntensity = ATMOSPHERE.ENV_INTENSITY;

  // ---- fog: melts far silhouettes into the horizon colour ----
  scene.fog = new THREE.FogExp2(horizon.getHex(), ATMOSPHERE.FOG_DENSITY);

  // ---- lights ----
  const hemi = new THREE.HemisphereLight(ATMOSPHERE.HEMI_SKY, ATMOSPHERE.HEMI_GROUND, ATMOSPHERE.HEMI_INTENSITY);
  hemi.name = 'skyLight';

  const sun = new THREE.DirectionalLight(ATMOSPHERE.SUN_COLOR, ATMOSPHERE.SUN_INTENSITY);
  sun.name = 'sun';
  sun.castShadow = true;
  const sh = sun.shadow;
  sh.mapSize.set(ATMOSPHERE.SHADOW_MAP, ATMOSPHERE.SHADOW_MAP);
  const half = ATMOSPHERE.SHADOW_HALF;
  sh.camera.left = -half;
  sh.camera.right = half;
  sh.camera.top = half;
  sh.camera.bottom = -half;
  // Depth range along the light direction: from 250 m "sun-side" of the focus to 250 m behind it,
  // enough for 120 m towers around a focus at y 70..110 down to the street.
  sh.camera.near = 10;
  sh.camera.far = ATMOSPHERE.SUN_DISTANCE * 2 - 10;
  sh.camera.updateProjectionMatrix();
  // Tuning for big flat roofs: texel = 140 / 2048 = 6.8 cm; kernel radius 2 texels. Depth bias
  // covers the slope of the receiver across the kernel (~8 cm at 31 degrees from the normal),
  // normal bias handles grazing / vertical sunlit faces. Resulting peter-panning < 8 cm.
  sh.bias = -0.00015;
  sh.normalBias = 0.1;
  sh.radius = 2;

  sun.position.copy(sunDir).multiplyScalar(ATMOSPHERE.SUN_DISTANCE);
  scene.add(hemi, sun, sun.target);

  // Light-space basis (matches Matrix4.lookAt with up = +Y): x = up x dir, y = dir x x.
  const right = new THREE.Vector3(0, 1, 0).cross(sunDir).normalize();
  const upL = new THREE.Vector3().crossVectors(sunDir, right).normalize();
  const texel = (2 * half) / ATMOSPHERE.SHADOW_MAP;
  const snapped = new THREE.Vector3();

  return {
    sun,
    hemi,
    envMap,
    update(_dt: number, focus: THREE.Vector3): void {
      // Snap the frustum centre to whole shadow texels in light space: the shadow map then never
      // swims / shimmers while the player moves. The depth axis (along the light) is left free.
      const a = Math.round(focus.dot(right) / texel) * texel;
      const b = Math.round(focus.dot(upL) / texel) * texel;
      const c = focus.dot(sunDir);
      snapped.set(0, 0, 0).addScaledVector(right, a).addScaledVector(upL, b).addScaledVector(sunDir, c);
      sun.target.position.copy(snapped);
      sun.position.copy(snapped).addScaledVector(sunDir, ATMOSPHERE.SUN_DISTANCE);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
    },
    dispose(): void {
      scene.remove(hemi, sun, sun.target);
      sun.shadow.dispose();
      hemi.dispose();
      sun.dispose();
      if (scene.background === skyTex) scene.background = null;
      if (scene.environment === envMap) scene.environment = null;
      scene.fog = null;
      envTarget?.dispose();
      skyTex.dispose();
    },
  };
}
