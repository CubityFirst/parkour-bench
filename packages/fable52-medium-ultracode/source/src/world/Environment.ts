/**
 * Sky, sun, fog and ambient light for the harbour-morning look, plus renderer colour setup.
 */
import * as THREE from 'three';
import { Palette } from '../core/palette';

/** Unit vector pointing FROM the scene TOWARD the sun (behind-left of the route, mid-morning). */
export const SUN_DIRECTION: Readonly<THREE.Vector3> = Object.freeze(
  new THREE.Vector3(-0.48, 0.62, 0.62).normalize(),
);

/**
 * The scene uses the "neutral" tone mapper: it leaves hue and saturation alone below the
 * highlight shoulder, so the ivory stays warm and the guide colour stays vivid in full sun
 * (a filmic curve bleaches both toward pastel).
 */
const SKY_BOOST = 1.0;
const FOG_DENSITY = 0.00205;
const EXPOSURE = 1.0;

/** Height haze: surfaces sink into the fog colour between these world heights (see Materials). */
export const HAZE_TOP_Y = 24;
export const HAZE_BOTTOM_Y = -62;
export const HAZE_STRENGTH = 0.8;

const SHADOW_MAP_SIZE = 3072;
/** Half-width of the square shadow frustum that follows the player (~104 m across, 3.4 cm texels). */
const SHADOW_HALF_EXTENT = 52;
const SHADOW_LIGHT_DISTANCE = 150;
/** The frustum is pushed this far ahead along the view direction when a yaw is supplied. */
const SHADOW_LOOK_AHEAD = 26;

/** Tone mapping, output colour space and shadow-map settings the world is authored against. */
export function configureRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.setClearColor(fogColor(), 1);
}

/** CPU copy of three.js' NeutralToneMapping so the fog can match the tone-mapped sky exactly. */
function neutralToneMap(color: THREE.Color): THREE.Color {
  const start = 0.8 - 0.04;
  const desaturation = 0.15;
  color.multiplyScalar(EXPOSURE);
  const low = Math.min(color.r, color.g, color.b);
  const offset = low < 0.08 ? low - 6.25 * low * low : 0.04;
  color.r -= offset;
  color.g -= offset;
  color.b -= offset;
  const peak = Math.max(color.r, color.g, color.b);
  if (peak < start) return color;
  const d = 1 - start;
  const newPeak = 1 - (d * d) / (peak + d - start);
  color.multiplyScalar(newPeak / peak);
  const g = 1 - 1 / (desaturation * (peak - newPeak) + 1);
  color.r += (newPeak - color.r) * g;
  color.g += (newPeak - color.g) * g;
  color.b += (newPeak - color.b) * g;
  return color;
}

/**
 * Scene fog is blended in AFTER tone mapping, the sky dome is tone mapped. Running the haze
 * colour through the same curve here makes the horizon of the dome and fully fogged geometry
 * land on exactly the same pixel colour.
 */
export function fogColor(): THREE.Color {
  return neutralToneMap(new THREE.Color(Palette.fog).multiplyScalar(SKY_BOOST));
}

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  // Rotation only: the dome is infinitely far away and pinned to the far plane.
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = clip.xyww;
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uBoost;
varying vec3 vDir;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;

  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
  col = mix(col, uZenith, smoothstep(0.14, 0.85, h));

  float sd = max(dot(d, uSunDir), 0.0);
  // Wide warm glow, tight corona, then the disc itself.
  col += uSunColor * (pow(sd, 5.0) * 0.10 + pow(sd, 60.0) * 0.28);

  // A few soft, slowly drifting clouds on a virtual layer above the city.
  if (h > 0.015) {
    vec2 p = d.xz / (h + 0.22) * 1.25 + vec2(uTime * 0.0035, uTime * 0.0015);
    float n = fbm(p);
    float cover = smoothstep(0.55, 0.80, n) * smoothstep(0.02, 0.20, h) * 0.78;
    float lit = 0.82 + 0.18 * fbm(p * 2.1 + 3.7);
    vec3 cloud = mix(uHorizon, vec3(1.0), 0.72) * lit + uSunColor * pow(sd, 8.0) * 0.25;
    col = mix(col, cloud, cover);
  }

  col += uSunColor * smoothstep(0.99955, 0.99985, sd) * 5.0;

  // At and below the horizon the sky dissolves into the fog colour.
  col = mix(uHaze, col, smoothstep(-0.03, 0.06, h));

  gl_FragColor = vec4(col * uBoost, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // One 8-bit step of noise breaks up banding in the long, smooth gradient.
  gl_FragColor.rgb += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
}
`;

export interface PositionLike {
  x: number;
  y: number;
  z: number;
}

export class Environment {
  /** Holds the sky dome, both lights and the sun's shadow target. Add it to the scene. */
  readonly group = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemisphere: THREE.HemisphereLight;
  readonly fog: THREE.FogExp2;
  readonly sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  readonly sunDirection: THREE.Vector3 = SUN_DIRECTION.clone();

  private readonly lightRight = new THREE.Vector3();
  private readonly lightUp = new THREE.Vector3();
  private readonly focus = new THREE.Vector3();
  private time = 0;

  /**
   * @param scene if given, the environment adds itself and installs the fog (same as `attach`).
   */
  constructor(scene?: THREE.Scene) {
    this.group.name = 'Environment';
    this.fog = new THREE.FogExp2(0xffffff, FOG_DENSITY);
    this.fog.color.copy(fogColor());

    // --- Sky dome -------------------------------------------------------
    const skyMaterial = new THREE.ShaderMaterial({
      name: 'SkyDome',
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uZenith: { value: new THREE.Color(Palette.skyZenith) },
        uMid: { value: new THREE.Color(Palette.skyMid) },
        uHorizon: { value: new THREE.Color(Palette.skyHorizon) },
        uHaze: { value: new THREE.Color(Palette.fog) },
        uSunColor: { value: new THREE.Color(Palette.sun) },
        uSunDir: { value: this.sunDirection },
        uTime: { value: 0 },
        uBoost: { value: SKY_BOOST },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMaterial);
    this.sky.name = 'Sky';
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1000;
    this.sky.matrixAutoUpdate = false;
    this.group.add(this.sky);

    // --- Lights ---------------------------------------------------------
    this.hemisphere = new THREE.HemisphereLight(Palette.hemiSky, Palette.hemiGround, 1.1);
    // Pull the sky fill toward neutral: shadows stay cool, but read as shade rather than blue paint.
    this.hemisphere.color.lerp(new THREE.Color(0xffffff), 0.6);
    this.group.add(this.hemisphere);

    this.sun = new THREE.DirectionalLight(Palette.sun, 2.7);
    this.sun.castShadow = true;
    const shadow = this.sun.shadow;
    shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
    const cam = shadow.camera;
    cam.left = -SHADOW_HALF_EXTENT;
    cam.right = SHADOW_HALF_EXTENT;
    cam.top = SHADOW_HALF_EXTENT;
    cam.bottom = -SHADOW_HALF_EXTENT;
    cam.near = 1;
    cam.far = SHADOW_LIGHT_DISTANCE + 130;
    cam.updateProjectionMatrix();
    shadow.bias = -0.0005;
    shadow.normalBias = 0.045;
    shadow.radius = 2.2;
    this.group.add(this.sun);
    this.group.add(this.sun.target);

    // Basis of the light's view plane, used to snap the frustum to whole shadow texels.
    this.lightRight.crossVectors(new THREE.Vector3(0, 1, 0), this.sunDirection).normalize();
    this.lightUp.crossVectors(this.sunDirection, this.lightRight).normalize();

    this.update({ x: 0, y: 40, z: 0 });
    if (scene) this.attach(scene);
  }

  /** Adds the environment to a scene and installs its fog. */
  attach(scene: THREE.Scene): void {
    scene.add(this.group);
    scene.fog = this.fog;
    scene.background = null;
  }

  /**
   * Keeps the shadow frustum centred on the player. Call once per rendered frame.
   * @param playerPosition feet (or eye) position of the player
   * @param dt seconds since the last call (drives the cloud drift)
   * @param viewYaw optional player yaw; when given the frustum is biased toward what is on screen
   */
  update(playerPosition: PositionLike, dt = 0, viewYaw?: number): void {
    this.time += dt;
    this.sky.material.uniforms.uTime.value = this.time;

    const focus = this.focus.set(playerPosition.x, playerPosition.y, playerPosition.z);
    if (viewYaw !== undefined) {
      focus.x += -Math.sin(viewYaw) * SHADOW_LOOK_AHEAD;
      focus.z += -Math.cos(viewYaw) * SHADOW_LOOK_AHEAD;
    }

    // Snap the focus point to the shadow-map texel grid in light space so that shadow edges
    // do not shimmer while the player moves.
    const texel = (SHADOW_HALF_EXTENT * 2) / SHADOW_MAP_SIZE;
    const r = Math.round(focus.dot(this.lightRight) / texel) * texel;
    const u = Math.round(focus.dot(this.lightUp) / texel) * texel;
    const d = focus.dot(this.sunDirection);
    const target = this.sun.target.position;
    target
      .set(0, 0, 0)
      .addScaledVector(this.lightRight, r)
      .addScaledVector(this.lightUp, u)
      .addScaledVector(this.sunDirection, d);
    this.sun.position.copy(target).addScaledVector(this.sunDirection, SHADOW_LIGHT_DISTANCE);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  dispose(): void {
    this.group.removeFromParent();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.sun.shadow.map?.dispose();
    this.sun.dispose();
    this.hemisphere.dispose();
  }
}
