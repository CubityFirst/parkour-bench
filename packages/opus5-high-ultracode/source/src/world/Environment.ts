import * as THREE from 'three';
import {
  COLOR_FOG,
  COLOR_HORIZON,
  COLOR_SKY,
  FOG_FAR,
  FOG_NEAR,
} from '../core/Constants.ts';
import type { Settings } from '../game/GameState.ts';

/**
 * ROOFTOP FLOW - sky, sunlight and atmosphere.
 *
 * Art direction (reference/ref-1-zipline.png, reference/ref-2-rooftop.png):
 * a strong deep-blue zenith that washes out to a pale haze at the horizon,
 * bleached white architecture lit by a hard, slightly warm sun, cool blue
 * shadows (never black - the hemisphere light and the sky environment map keep
 * the shadow side bright and blue), and a soft drifting cloud deck low in the
 * sky.
 *
 * Everything here is procedural: the sky is a single custom-shaded dome, there
 * are no textures and no assets.
 */

/** Radius of the sky dome, in metres.
 *
 * The dome is re-centred on the camera every frame and drawn first with
 * `depthWrite = false`, so every other object - including background buildings
 * 1100 m away - paints over it regardless of distance. That means the radius
 * only has to be comfortably *inside* the camera far plane (which must be at
 * least FOG_FAR = 760 for the fog to make sense) so the dome is never clipped
 * away by the far plane. 480 m is safe for any sane far plane. */
const SKY_RADIUS = 480;

/** How far up the light direction the directional light is parked. */
const SUN_DISTANCE = 170;

/** Half-width of the orthographic shadow frustum: a ~130 m box around the player. */
const SHADOW_HALF = 65;

const SKY_VERT = /* glsl */ `
varying vec3 vDir;

void main() {
  // The dome is only ever translated (never rotated or scaled), so the local
  // vertex position doubles as the world-space view direction.
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uZenithHigh;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform float uTime;
uniform float uClouds;

varying vec3 vDir;

// Cheap texture-free value noise. Deterministic: the same ray always produces
// the same cloud, so the sky is identical on every load.
float hash21(vec2 p) {
  p = fract(p * vec2(127.17, 311.73));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = p * 2.07 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;

  // ---- vertical gradient -------------------------------------------------
  // The exponent < 1 pulls the pale band down towards the horizon so the deep
  // blue owns most of the upper hemisphere.
  float t = pow(clamp(h, 0.0, 1.0), 0.42);
  vec3 col = mix(uHorizon, uZenith, t);
  col = mix(col, uZenithHigh, smoothstep(0.35, 1.0, h));

  // ---- horizon haze band -------------------------------------------------
  // An exponential falloff hugging y = 0; this is what sells "distant city
  // dissolving into light" and matches the fog colour the buildings fade to.
  float haze = exp(-max(h, 0.0) * 9.0);
  col = mix(col, uHorizon, haze * 0.46);

  // Below the horizon the view drops into the deep haze between the towers.
  col = mix(col, uGround, smoothstep(0.0, -0.18, h));

  // ---- cloud deck --------------------------------------------------------
  if (uClouds > 0.001 && h > 0.0) {
    // Project the view ray onto a flat cloud deck above the camera. Dividing
    // the horizontal direction by the ray's vertical component is the exact
    // ray/plane intersection, which gives the correct perspective stretch as
    // the clouds approach the horizon. The +0.055 keeps the division finite
    // and stops the noise aliasing into a hard line at y = 0.
    vec2 cp = dir.xz / (h + 0.055) * 0.40;
    cp += vec2(uTime * 0.0075, uTime * 0.0032); // slow drift, metres/second-ish
    float n = fbm(cp);
    float detail = fbm(cp * 2.9 + 17.0);
    float density = smoothstep(0.43, 0.73, n * 0.76 + detail * 0.24);
    // Fade in just above the horizon and out towards the zenith so it reads as
    // a layer of cloud rather than wallpaper on the dome.
    float fade = smoothstep(0.02, 0.13, h) * (1.0 - smoothstep(0.55, 1.0, h) * 0.72);
    float lit = clamp(smoothstep(0.45, 0.95, n) * 0.6 + 0.4 * max(dot(dir, uSunDir), 0.0), 0.0, 1.0);
    vec3 cloud = mix(uCloudShade, uCloudLit, lit);
    col = mix(col, cloud, clamp(density * fade * uClouds, 0.0, 1.0));
  }

  // ---- sun disc + glow ---------------------------------------------------
  float cosA = dot(dir, uSunDir);
  float disc = smoothstep(0.99930, 0.99975, cosA);
  float glow = pow(max(cosA, 0.0), 180.0) * 0.55 + pow(max(cosA, 0.0), 6.0) * 0.14;
  col += uSunColor * (disc * 6.0 + glow);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class Environment {
  /** The key light. Exposed so the level/game can inspect or resize its frustum. */
  readonly sun: THREE.DirectionalLight;

  private readonly scene: THREE.Scene;
  private readonly hemi: THREE.HemisphereLight;
  private readonly ambient: THREE.AmbientLight;
  /** Cool blue bounce light from the opposite side, high quality only. */
  private readonly fill: THREE.DirectionalLight;

  private readonly skyGeo: THREE.SphereGeometry;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly skyMesh: THREE.Mesh;

  /** Unit vector pointing from the world towards the sun. */
  private readonly sunDir = new THREE.Vector3(-0.36, 0.56, -0.75).normalize();
  private readonly fillDir = new THREE.Vector3(0.46, 0.3, 0.74).normalize();
  /** Orthonormal basis spanning the shadow map plane (used for texel snapping). */
  private readonly basisRight = new THREE.Vector3();
  private readonly basisUp = new THREE.Vector3();
  private readonly tmpCentre = new THREE.Vector3();

  private envRT: THREE.WebGLRenderTarget | null = null;
  private envBuilt = false;
  private shadowTexel = 0;
  private time = 0;
  private disposed = false;

  constructor(scene: THREE.Scene, settings: Settings) {
    this.scene = scene;

    // Fog + a matching clear colour. The dome covers the whole view, so the
    // background colour is really just insurance against a clipped dome.
    scene.fog = new THREE.Fog(COLOR_FOG, FOG_NEAR, FOG_FAR);
    scene.background = new THREE.Color(COLOR_FOG);
    // The PMREM sky is bright; dial the image-based contribution back so the
    // white roofs do not blow out once it is installed.
    scene.environmentIntensity = 0.26;

    /* ------------------------------------------------------------- sky dome */

    this.skyGeo = new THREE.SphereGeometry(SKY_RADIUS, 48, 32);
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uHorizon: { value: new THREE.Color(COLOR_HORIZON) },
        uZenith: { value: new THREE.Color(COLOR_SKY) },
        // A deepened version of COLOR_SKY for the very top of the dome - this
        // is what gives the reference images their strong blue overhead.
        uZenithHigh: { value: new THREE.Color(COLOR_SKY).lerp(new THREE.Color(0x2c6cbe), 0.6) },
        uGround: { value: new THREE.Color(0x9db5c9) },
        uSunDir: { value: this.sunDir.clone() },
        uSunColor: { value: new THREE.Color(0xfff2dc) },
        uCloudLit: { value: new THREE.Color(0xffffff) },
        uCloudShade: { value: new THREE.Color(0xc2d4e4) },
        uTime: { value: 0 },
        uClouds: { value: 1 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.name = 'sky';
    // Draw first, never write depth, never cull: every other object paints
    // over it, so distance sorting against the dome does not matter.
    this.skyMesh.renderOrder = -1000;
    this.skyMesh.frustumCulled = false;
    this.skyMesh.castShadow = false;
    this.skyMesh.receiveShadow = false;
    scene.add(this.skyMesh);

    /* --------------------------------------------------------------- lights */

    this.sun = new THREE.DirectionalLight(0xfff3e0, 3.5);
    this.sun.position.copy(this.sunDir).multiplyScalar(SUN_DISTANCE);
    this.sun.castShadow = true;

    const cam = this.sun.shadow.camera;
    cam.left = -SHADOW_HALF;
    cam.right = SHADOW_HALF;
    cam.top = SHADOW_HALF;
    cam.bottom = -SHADOW_HALF;
    cam.near = 1;
    // Deep enough to cover the whole rooftop band (y 36..62) plus the props on
    // it, from the light's parking distance.
    cam.far = SUN_DISTANCE * 2 + 140;
    cam.updateProjectionMatrix();

    // Big flat white roofs are the worst case for shadow acne: a constant bias
    // plus a normal-space offset kills it without visible peter-panning at the
    // scale of a 0.35 m-radius player.
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3;
    scene.add(this.sun);
    scene.add(this.sun.target);

    // Sky/ground hemisphere: this is what keeps shadowed white walls bright
    // and *blue* instead of grey-black.
    this.hemi = new THREE.HemisphereLight(COLOR_SKY, 0xa8b4c2, 0.42);
    this.hemi.position.set(0, 1, 0);
    scene.add(this.hemi);

    // A very weak global lift so nothing ever reads as pure black.
    this.ambient = new THREE.AmbientLight(0xcfe2f5, 0.06);
    scene.add(this.ambient);

    this.fill = new THREE.DirectionalLight(0x7ea8d6, 0.18);
    this.fill.position.copy(this.fillDir).multiplyScalar(120);
    this.fill.castShadow = false;
    scene.add(this.fill);
    scene.add(this.fill.target);

    // Shadow-map texel snapping basis (see update()).
    this.basisRight.crossVectors(new THREE.Vector3(0, 1, 0), this.sunDir).normalize();
    this.basisUp.crossVectors(this.sunDir, this.basisRight).normalize();

    this.setQuality(settings.highQuality);
  }

  /**
   * Bakes the sky dome into a PMREM cube so `MeshStandardMaterial.envMap`
   * reflections (the glass towers, the metal ducting) actually have a sky to
   * reflect.
   *
   * `PMREMGenerator` needs a `WebGLRenderer`, which the constructor is not
   * given, so the Game must call this ONCE right after constructing the
   * Environment. It is completely safe never to call it - the scene simply has
   * no environment map and the glass falls back to the analytic lights.
   */
  buildEnvironmentMap(renderer: THREE.WebGLRenderer): void {
    if (this.envBuilt || this.disposed) return;
    this.envBuilt = true;

    // A throwaway scene holding nothing but a small copy of the sky dome.
    const geo = new THREE.SphereGeometry(50, 32, 16);
    const mat = this.skyMat.clone();
    mat.toneMapped = false; // the PMREM target is linear HDR
    mat.depthWrite = false;
    const mesh = new THREE.Mesh(geo, mat);
    const probeScene = new THREE.Scene();
    probeScene.add(mesh);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(probeScene, 0, 1, 200);
    this.scene.environment = rt.texture;
    this.envRT = rt;

    pmrem.dispose();
    probeScene.remove(mesh);
    geo.dispose();
    mat.dispose();
  }

  /** Called once per render frame. Drifts the clouds and follows the player. */
  update(dt: number, cameraPos: THREE.Vector3): void {
    if (this.disposed) return;

    this.time += dt;
    this.skyMat.uniforms.uTime.value = this.time;
    // Keep the dome centred on the eye so it behaves like an infinite sky.
    this.skyMesh.position.copy(cameraPos);

    // Re-centre the shadow frustum on the player. The light direction is a
    // constant (position and target move by the same vector), only the box
    // that the depth map covers slides along with the camera.
    //
    // The centre is first snapped to whole shadow-map texels *in light space*:
    // without this the depth samples re-align every frame and the shadow edges
    // crawl and shimmer as the player runs.
    const c = this.tmpCentre.copy(cameraPos);
    let a = c.dot(this.basisRight);
    let b = c.dot(this.basisUp);
    const d = c.dot(this.sunDir);
    const texel = this.shadowTexel;
    if (texel > 0) {
      a = Math.round(a / texel) * texel;
      b = Math.round(b / texel) * texel;
    }
    c.set(0, 0, 0)
      .addScaledVector(this.basisRight, a)
      .addScaledVector(this.basisUp, b)
      .addScaledVector(this.sunDir, d);

    this.sun.target.position.copy(c);
    this.sun.position.copy(c).addScaledVector(this.sunDir, SUN_DISTANCE);
    this.sun.target.updateMatrixWorld();
    // No updateProjectionMatrix() here: the frustum size never changes while
    // running, only its position, which lives in the view matrix.

    if (this.fill.visible) {
      this.fill.target.position.copy(cameraPos);
      this.fill.position.copy(cameraPos).addScaledVector(this.fillDir, 120);
      this.fill.target.updateMatrixWorld();
    }
  }

  /** High quality: 2048 shadow map, clouds and the extra bounce light. */
  setQuality(high: boolean): void {
    if (this.disposed) return;

    const size = high ? 2048 : 1024;
    if (this.sun.shadow.mapSize.width !== size) {
      this.sun.shadow.mapSize.set(size, size);
      // Force the renderer to re-allocate the depth target at the new size.
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.camera.updateProjectionMatrix();
    }
    this.shadowTexel = (SHADOW_HALF * 2) / size;
    this.sun.shadow.radius = high ? 3 : 1;

    this.skyMat.uniforms.uClouds.value = high ? 1 : 0;
    this.fill.visible = high;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.scene.remove(this.skyMesh);
    this.skyGeo.dispose();
    this.skyMat.dispose();

    this.scene.remove(this.sun);
    this.scene.remove(this.sun.target);
    this.scene.remove(this.hemi);
    this.scene.remove(this.ambient);
    this.scene.remove(this.fill);
    this.scene.remove(this.fill.target);

    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.sun.dispose();
    this.hemi.dispose();
    this.ambient.dispose();
    this.fill.dispose();

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.scene.environment = null;
    this.scene.environmentIntensity = 1;
    this.scene.background = null;
    this.scene.fog = null;
  }
}
