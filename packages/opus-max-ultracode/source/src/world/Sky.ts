/**
 * Sky dome (gradient, sun, soft clouds), lighting preset and environment source.
 *
 * How the game core uses this module (Game.ts):
 *   const sky = new Sky(new THREE.Vector3(0.45, 0.72, 0.53));   // direction toward the sun
 *   scene.add(sky.object);
 *   const L = sky.lighting;
 *   renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = L.exposure;
 *   scene.fog = new THREE.Fog(sky.fogColor, L.fogNear, L.fogFar);
 *   sun = new THREE.DirectionalLight(L.sunColor, L.sunIntensity)   // casts shadows, follows the player
 *   hemi = new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiIntensity)
 *   scene.environment = sky.createEnvironment(renderer); scene.environmentIntensity = L.environmentIntensity;
 *   materials.setEnvironment(scene.environment);
 *   every frame: sky.update(camera, elapsedSeconds)
 *
 * Design notes
 * - Sky colours are authored as DISPLAY colours (what ends up on screen) and converted at
 *   construction time into scene-linear radiance by inverting three's ACES Filmic curve at the
 *   preset exposure. The sky therefore looks exactly as designed, and `fogColor` (which three
 *   mixes in AFTER tone mapping when rendering straight to the canvas) equals the displayed
 *   horizon, so distant buildings melt into the haze with no visible seam.
 * - If the scene is instead rendered into an HDR target and tone mapped later (EffectComposer
 *   + OutputPass, e.g. for bloom), fog is mixed BEFORE tone mapping and needs the scene-linear
 *   horizon colour. The dome's onBeforeRender detects that case and swaps scene.fog.color
 *   between `fogColor` and `fogColorHDR`, and stretches the fog distances by
 *   HDR_FOG_DISTANCE_SCALE so the haze looks the same in both paths (only while the fog still
 *   carries the preset values, so a colour or distance set by the core is never overridden).
 * - The environment capture (IBL + reflections) uses a desaturated copy of the sky, a hazy
 *   city colour below the horizon and no sun disc; see ENV_SATURATION.
 * - Exposure is high (2.5) and light intensities correspondingly low so that lit white
 *   surfaces stay around a luminance of 0.6-0.8 in the HDR buffer and the brightest clouds
 *   below ~0.85: the optional bloom pass (threshold above 1, see Game.ts) then only catches
 *   the sun disc, its inner glow and bright specular glints, never whole roofs or the sky.
 *   Everything that is authored in scene-linear units (sun/hemi intensity, GLOW, SUN_DISC,
 *   emissive markers in Materials) has to be rescaled by old/new exposure if the exposure is
 *   changed.
 * - The dome is drawn first with depthWrite off and is pinned to the far plane in the vertex
 *   shader, so it can never be clipped by the camera's far distance and always follows the
 *   camera exactly, even if update() is called before the camera moves.
 */
import * as THREE from 'three';
import { fbm, rng } from './Materials';

export interface LightingPreset {
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  /** scene.environmentIntensity for the PMREM sky environment (image-based ambient + reflections). */
  environmentIntensity: number;
  /** renderer.toneMappingExposure (ACES Filmic). */
  exposure: number;
  /** Linear fog distances in metres (fog colour = fogColor). */
  fogNear: number;
  fogFar: number;
}

// ---------------------------------------------------------------------------------------------
// Art direction (sRGB display colours, i.e. what the player sees after tone mapping).
// ---------------------------------------------------------------------------------------------
const DISPLAY = {
  zenith: 0x3f8de4,
  upper: 0x5ea9ef,
  low: 0x9fcbf1,
  horizon: 0xd3e4f1,
  /** Below the horizon in the reflection/IBL capture only: hazy city far below. */
  envGround: 0xbec6ce,
  cloudLit: 0xeef3f8,
  cloudShade: 0xbccbdd,
};
/** Additive scene-linear glow around the sun (warm white). */
const GLOW = new THREE.Color(0.8, 0.744, 0.64);
/** Scene-linear radiance of the sun disc (bright enough to bloom, not enough to flood). */
const SUN_DISC = new THREE.Color(11.2, 10.4, 9.2);
const SUN_ANGULAR_RADIUS = THREE.MathUtils.degToRad(0.55);
/**
 * Saturation of the sky as seen by image-based lighting and reflections. The visible sky's
 * scene-linear colours are extremely blue (red ~0) because ACES desaturates on the way to the
 * screen; lighting with that would leave red objects in shadow nearly black and make every
 * shadow navy. ~60 % saturation gives cool blue-grey shadows and keeps shaded reds red.
 */
const ENV_SATURATION = 0.6;
/**
 * Fog distance multiplier for the HDR (render target) path. There the fog is mixed in
 * scene-linear space before the strongly compressive tone curve, which makes the same fog
 * factor look much hazier than three's usual mix after tone mapping. Stretching near/far by
 * this factor matched the two paths within ~1 sRGB level on average in the preview views.
 */
const HDR_FOG_DISTANCE_SCALE = 1.75;

const CLOUD_NOISE_SIZE = 256;

// ---------------------------------------------------------------------------------------------
// three.js ACES Filmic (ShaderChunk tonemapping_pars_fragment), on the CPU.
// ---------------------------------------------------------------------------------------------
const ACES_IN = [
  [0.59719, 0.35458, 0.04823],
  [0.076, 0.90834, 0.01566],
  [0.0284, 0.13383, 0.83777],
];
const ACES_OUT = [
  [1.60475, -0.53108, -0.07367],
  [-0.10208, 1.10813, -0.00605],
  [-0.00327, -0.07276, 1.07602],
];
const rrtOdt = (v: number): number => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);

/** Display-linear (0..1) result of tone mapping a scene-linear colour. */
function acesFilmic(c: readonly number[], exposure: number, out: number[]): number[] {
  const s = exposure / 0.6;
  const a = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    a[i] = rrtOdt((ACES_IN[i][0] * c[0] + ACES_IN[i][1] * c[1] + ACES_IN[i][2] * c[2]) * s);
  }
  for (let i = 0; i < 3; i++) {
    out[i] = Math.min(1, Math.max(0, ACES_OUT[i][0] * a[0] + ACES_OUT[i][1] * a[1] + ACES_OUT[i][2] * a[2]));
  }
  return out;
}

/** Scene-linear colour whose ACES display (at `exposure`) is the given sRGB colour. */
function sceneColorForDisplay(hex: number, exposure: number): THREE.Color {
  const target = new THREE.Color(hex); // linear components of the sRGB hex
  const want = [target.r, target.g, target.b];
  const c = [want[0], want[1], want[2]];
  const tmp = [0, 0, 0];
  // Gauss-Seidel bisection: each output channel is monotonic in its own input channel.
  for (let sweep = 0; sweep < 12; sweep++) {
    for (let ch = 0; ch < 3; ch++) {
      let lo = 0;
      let hi = 64;
      for (let it = 0; it < 40; it++) {
        c[ch] = (lo + hi) * 0.5;
        if (acesFilmic(c, exposure, tmp)[ch] < want[ch]) lo = c[ch];
        else hi = c[ch];
      }
      c[ch] = (lo + hi) * 0.5;
    }
  }
  return new THREE.Color(c[0], c[1], c[2]);
}

// ---------------------------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------------------------
const VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  // centred on the camera, pinned to the far plane (z = w): never clipped, always behind
  vec4 p = projectionMatrix * viewMatrix * vec4( position + cameraPosition, 1.0 );
  gl_Position = vec4( p.xy, p.w * 0.99999, p.w );
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uUpper;
uniform vec3 uLow;
uniform vec3 uHorizon;
uniform vec3 uBelow;
uniform vec3 uGlow;
uniform vec3 uSunDisc;
uniform float uSunCos;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform float uCoverage;
uniform float uCloudScale;
uniform vec2 uWind;
uniform float uTime;
uniform float uDither;
uniform float uSaturation;
uniform sampler2D uNoise;
varying vec3 vDir;

// Two tileable fbm noises: R = large shapes, G = detail.
float cloudShape( vec2 p ) {
  float n = texture2D( uNoise, p ).r * 0.6;
  n += texture2D( uNoise, p * 2.03 + vec2( 0.31, 0.77 ) ).g * 0.28;
  n += texture2D( uNoise, p * 4.91 + vec2( 0.53, 0.11 ) ).g * 0.12;
  return n;
}

float skyHash( vec2 p ) {
  vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
  p3 += dot( p3, p3.yzx + 33.33 );
  return fract( ( p3.x + p3.y ) * p3.z );
}

void main() {
  vec3 dir = normalize( vDir );
  float e = dir.y;
  float up = max( e, 0.0 );

  // vertical gradient: pale haze at the horizon, saturated azure overhead
  vec3 col = mix( uHorizon, uLow, smoothstep( 0.0, 0.17, up ) );
  col = mix( col, uUpper, smoothstep( 0.1, 0.55, up ) );
  col = mix( col, uZenith, smoothstep( 0.5, 1.0, up ) );

  // aureole around the sun
  float mu = dot( dir, uSunDir );
  float mup = max( mu, 0.0 );
  col += uGlow * ( 0.06 * pow( mup, 4.0 ) + 0.28 * pow( mup, 40.0 ) + 1.4 * pow( mup, 700.0 ) );

  // Soft cumulus on a cloud layer. The projection is flatter than a true plane (e + 0.28)
  // so clouds near the horizon stay puffy instead of smearing into streaks. All texture
  // fetches run in uniform control flow (implicit mip derivatives are undefined inside
  // divergent branches); below the horizon the result is simply replaced.
  vec2 p = dir.xz / ( up + 0.28 ) * uCloudScale + uWind * uTime;
  float cluster = texture2D( uNoise, p * 0.11 + vec2( 0.37, 0.61 ) ).r;
  // clear sky overhead, a band of cumulus above the horizon, clustered in groups
  float cov = uCoverage + ( 0.5 - cluster ) * 0.3 + smoothstep( 0.2, 0.85, e ) * 0.16;
  float n = cloudShape( p );
  // thick cores are a little darker (shaded base), thin rims bright; the offset sample
  // towards the sun adds a gentle directional term
  float n2 = cloudShape( p + normalize( uSunDir.xz + 1e-4 ) * 0.03 );
  float d = smoothstep( cov, cov + 0.13, n );
  float thick = smoothstep( cov, cov + 0.4, n );
  float lit = clamp( 1.0 - thick * 0.3 + ( n - n2 ) * 1.6, 0.0, 1.0 );
  vec3 cloud = mix( uCloudShade, uCloudLit, lit );
  // bright rims near the sun
  cloud += uGlow * ( 0.3 * pow( mup, 8.0 ) * ( 1.0 - thick ) );
  // aerial perspective: low clouds fade into the haze
  cloud = mix( cloud, uHorizon, ( 1.0 - smoothstep( 0.0, 0.3, e ) ) * 0.5 );
  col = mix( col, cloud, d * smoothstep( 0.0, 0.04, e ) );
  // below the horizon: horizon haze (visible dome) or city ground (environment capture)
  if ( e <= 0.0 ) col = mix( uHorizon, uBelow, smoothstep( 0.0, -0.12, e ) );

  col += uSunDisc * smoothstep( uSunCos - 0.00003, uSunCos + 0.00002, mu );
  // the environment capture is less saturated than the visible sky (see Sky.ts header)
  col = mix( vec3( dot( col, vec3( 0.2126, 0.7152, 0.0722 ) ) ), col, uSaturation );

  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // break up 8-bit banding in the smooth gradient
  gl_FragColor.rgb += ( skyHash( gl_FragCoord.xy ) - 0.5 ) * uDither;
}
`;

/** Tileable RGBA noise for the clouds: R = large fbm shapes, G = finer fbm detail. */
function createCloudNoise(): THREE.DataTexture {
  const n = CLOUD_NOISE_SIZE;
  const big = fbm(n, n, 4, 4, 4, rng(1201));
  const fine = fbm(n, n, 8, 8, 4, rng(1202));
  const data = new Uint8Array(n * n * 4);
  const stretch = (v: number): number => Math.min(255, Math.max(0, ((v - 0.5) * 2.0 + 0.5) * 255));
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = stretch(big[i]);
    data[i * 4 + 1] = stretch(fine[i]);
    data[i * 4 + 2] = 0;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

type SkyUniforms = Record<string, THREE.IUniform>;

export class Sky {
  /** Add to the scene. Must render behind everything and follow the camera. */
  readonly object: THREE.Object3D;
  /** Normalised direction FROM the scene TOWARD the sun (also used for the sun light). */
  readonly sunDirection: THREE.Vector3;
  /** Horizon haze colour for scene.fog so distant buildings blend into the sky. */
  readonly fogColor: THREE.Color;
  /** Lighting values tuned to match this sky. */
  readonly lighting: LightingPreset;

  /**
   * Scene-linear horizon colour: the fog colour while the scene renders into an HDR target
   * that is tone mapped afterwards (syncFog swaps it in, see the header).
   */
  private readonly fogColorHDR: THREE.Color;
  private readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private readonly uniforms: SkyUniforms;
  private readonly envMaterial: THREE.ShaderMaterial;
  private readonly noise: THREE.DataTexture;
  private readonly envTargets: THREE.WebGLRenderTarget[] = [];

  constructor(sunDirection: THREE.Vector3) {
    this.sunDirection = sunDirection.clone().normalize();
    this.lighting = {
      sunColor: new THREE.Color(1.0, 0.94, 0.86),
      sunIntensity: 3.3,
      hemiSky: new THREE.Color(0.74, 0.84, 1.0),
      hemiGround: new THREE.Color(0.86, 0.82, 0.74),
      hemiIntensity: 0.2,
      environmentIntensity: 0.45,
      exposure: 2.5,
      fogNear: 20,
      fogFar: 1750,
    };
    const exposure = this.lighting.exposure;
    const scene = (hex: number): THREE.Color => sceneColorForDisplay(hex, exposure);
    const horizon = scene(DISPLAY.horizon);
    this.fogColorHDR = horizon.clone();
    const d = acesFilmic([horizon.r, horizon.g, horizon.b], exposure, [0, 0, 0]);
    this.fogColor = new THREE.Color(d[0], d[1], d[2]);

    this.noise = createCloudNoise();
    this.uniforms = {
      uSunDir: { value: this.sunDirection.clone() },
      uZenith: { value: scene(DISPLAY.zenith) },
      uUpper: { value: scene(DISPLAY.upper) },
      uLow: { value: scene(DISPLAY.low) },
      uHorizon: { value: horizon },
      uBelow: { value: horizon.clone() },
      uGlow: { value: GLOW.clone() },
      uSunDisc: { value: SUN_DISC.clone() },
      uSunCos: { value: Math.cos(SUN_ANGULAR_RADIUS) },
      uCloudLit: { value: scene(DISPLAY.cloudLit) },
      uCloudShade: { value: scene(DISPLAY.cloudShade) },
      uCoverage: { value: 0.55 },
      uCloudScale: { value: 0.42 },
      uWind: { value: new THREE.Vector2(0.0042, 0.0016) },
      uTime: { value: 0 },
      uDither: { value: 1 / 255 },
      uSaturation: { value: 1 },
      uNoise: { value: this.noise },
    };
    const material = new THREE.ShaderMaterial({
      name: 'sky',
      uniforms: this.uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    // The environment capture shares every uniform except: no sun disc (the directional light
    // already provides the sun and its highlights), a city-coloured ground, no dithering and
    // reduced saturation.
    this.envMaterial = new THREE.ShaderMaterial({
      name: 'sky-environment',
      uniforms: {
        ...this.uniforms,
        uBelow: { value: scene(DISPLAY.envGround) },
        uSunDisc: { value: new THREE.Color(0, 0, 0) },
        uDither: { value: 0 },
        uSaturation: { value: ENV_SATURATION },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), material);
    mesh.name = 'sky';
    mesh.renderOrder = -1e6; // first in the opaque queue
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false; // the vertex shader centres it on the camera
    mesh.onBeforeRender = (renderer, scn) => this.syncFog(renderer, scn);
    this.mesh = mesh;
    this.object = mesh;
  }

  /** Per frame: keep the dome centred on the camera; elapsed seconds may drift clouds. */
  update(camera: THREE.Camera, elapsed: number): void {
    // The shader already follows the camera; keeping the object there too keeps any
    // bounding-volume or debugging logic consistent.
    camera.getWorldPosition(this.mesh.position);
    this.mesh.updateMatrix();
    this.uniforms.uTime.value = elapsed;
  }

  /**
   * PMREM environment texture of this sky, for reflections / image-based lighting. Every call
   * renders a new capture; dispose() frees them all. Game.ts calls it again with `replace` after a
   * WebGL context restore: the loss wiped the old captures, so Sky drops its references to their
   * targets (which belong to the lost context) instead of disposing them. three r187 itself still
   * reaches them through the lost context's property maps until the page unloads; that is
   * JavaScript memory only (the GPU memory went with the context), on a rare path.
   */
  createEnvironment(renderer: THREE.WebGLRenderer, replace = false): THREE.Texture {
    if (replace) this.envTargets.length = 0;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const scene = new THREE.Scene();
    const dome = new THREE.Mesh(this.mesh.geometry, this.envMaterial);
    dome.frustumCulled = false;
    scene.add(dome);
    const target = pmrem.fromScene(scene, 0, 0.1, 1000);
    pmrem.dispose();
    this.envTargets.push(target);
    return target.texture;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.envMaterial.dispose();
    this.noise.dispose();
    for (const t of this.envTargets) t.dispose();
    this.envTargets.length = 0;
  }

  /**
   * Keeps scene.fog matched to the horizon for both render paths (see the header): display
   * colour when drawing straight to the canvas, scene-linear colour inside an HDR target.
   */
  private syncFog(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    const fog = scene.fog;
    if (!fog) return;
    const target = renderer.getRenderTarget();
    const hdr = target !== null && !(target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget;
    const want = hdr ? this.fogColorHDR : this.fogColor;
    if (!fog.color.equals(want) && (fog.color.equals(this.fogColor) || fog.color.equals(this.fogColorHDR))) {
      fog.color.copy(want);
    }
    if (!(fog as THREE.Fog).isFog) return;
    const linear = fog as THREE.Fog;
    const { fogNear, fogFar } = this.lighting;
    const k = HDR_FOG_DISTANCE_SCALE;
    const preset = linear.near === fogNear && linear.far === fogFar;
    const stretched = linear.near === fogNear * k && linear.far === fogFar * k;
    if (preset || stretched) {
      linear.near = hdr ? fogNear * k : fogNear;
      linear.far = hdr ? fogFar * k : fogFar;
    }
  }
}
