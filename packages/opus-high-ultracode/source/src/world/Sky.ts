/**
 * Sky – sky dome, clouds, sun + hemisphere lighting, distance haze and the
 * PMREM environment map used for glass / metal reflections.
 *
 * Look: deep saturated blue zenith -> light cyan -> near-white hazy horizon,
 * a soft sun glow, a ring of big soft cumulus clouds near the horizon. The
 * dome and clouds are centred on the focus point every frame so they never
 * clip; the sun's orthographic shadow box follows the focus and is snapped to
 * whole shadow-map texels to avoid shimmering edges while moving.
 */
import * as THREE from 'three';

export interface SkySystem {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  envMap: THREE.Texture;
  update(focus: THREE.Vector3, dt: number): void;
  setShadowQuality(high: boolean): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Palette (sRGB hex; THREE.Color converts to linear working space)
// ---------------------------------------------------------------------------

/** Horizon haze – also the fog colour so distant geometry melts into the sky. */
const HAZE = 0xd6e6f2;
const SKY_MID = 0x8ec6ee;
const SKY_ZENITH = 0x2a78d8;
const SUN_COLOR = 0xfff3e2;
/** Direction from the target towards the sun (high, front-left-ish). */
const SUN_DIR = new THREE.Vector3(-0.55, 0.85, 0.4).normalize();

const DOME_RADIUS = 2200;
const FOG_NEAR = 110;
const FOG_FAR = 1100;

const SHADOW_HALF = 45; // half-size of the orthographic shadow box (m)
const SHADOW_DIST = 200; // distance of the light from its target (m)

// ---------------------------------------------------------------------------
// Sky shader (shared by the visible dome and the env-map capture)
// ---------------------------------------------------------------------------

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize( position );
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uGround;      // colour below the horizon (env capture only)
uniform float uEnvMode;    // 1.0 when rendering into the environment map
uniform float uIntensity;
varying vec3 vDir;

float skyHash( float x ) { return fract( sin( x * 127.1 ) * 43758.5453 ); }

void main() {
  vec3 dir = normalize( vDir );
  float e = dir.y;

  // gradient above the horizon: haze -> light cyan -> deep blue
  float h = max( e, 0.0 );
  vec3 col = mix( uHorizon, uMid, smoothstep( 0.0, 0.22, pow( h, 0.85 ) ) );
  col = mix( col, uZenith, smoothstep( 0.12, 0.85, h ) );

  // soft sun glow (wide halo + tighter bloom + small disc)
  float s = max( dot( dir, uSunDir ), 0.0 );
  // (blended towards a pale sky-white rather than added, so the halo does not
  // clip into lavender on the saturated blue)
  vec3 glowCol = mix( uHorizon, uSunColor, 0.5 );
  col = mix( col, glowCol, clamp( pow( s, 8.0 ) * 0.35 + pow( s, 90.0 ) * 0.6, 0.0, 1.0 ) );
  col += uSunColor * smoothstep( 0.9994, 0.9997, s ) * 2.0;

  if ( uEnvMode > 0.5 ) {
    // Environment capture: a hazy skyline silhouette just above the horizon
    // and a city-gray ground, so glass reflects "buildings" instead of void.
    float az = atan( dir.z, dir.x ) * 40.0;
    float id = floor( az );
    float top = 0.015 + 0.11 * pow( skyHash( id ), 2.5 );
    float skyline = step( e, top ) * step( -0.02, e );
    vec3 bld = mix( uHorizon * 0.78, uHorizon * 0.95, skyHash( id + 7.0 ) );
    col = mix( col, bld, skyline );
    col = mix( col, uGround, smoothstep( 0.0, -0.08, e ) );
  } else {
    // visible dome: below the horizon is pure haze (matches the fog)
    col = mix( col, uHorizon, smoothstep( 0.0, -0.02, e ) );
  }

  gl_FragColor = vec4( col * uIntensity, 1.0 );
  #include <colorspace_fragment>
}
`;

function makeSkyMaterial(envMode: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(SKY_ZENITH) },
      uMid: { value: new THREE.Color(SKY_MID) },
      uHorizon: { value: new THREE.Color(HAZE) },
      uSunDir: { value: SUN_DIR.clone() },
      uSunColor: { value: new THREE.Color(SUN_COLOR) },
      uGround: { value: new THREE.Color(0x8d969f) },
      uEnvMode: { value: envMode ? 1 : 0 },
      uIntensity: { value: envMode ? 1.15 : 1 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

// ---------------------------------------------------------------------------
// Clouds: one canvas atlas (4 cumulus variants) + one merged mesh of quads
// ---------------------------------------------------------------------------

/** Small deterministic PRNG so the clouds are identical every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ATLAS_W = 1024;
const ATLAS_H = 512;

function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable for cloud texture');
  const rand = mulberry32(7331);
  const cw = ATLAS_W / 2;
  const ch = ATLAS_H / 2;

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * cw;
    const oy = Math.floor(cell / 2) * ch;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, cw, ch);
    ctx.clip();

    // A cumulus = many soft white puffs: wide flat base, domed towers on top.
    const baseY = oy + ch * 0.78;
    const puffs = 46;
    for (let i = 0; i < puffs; i++) {
      const t = rand();
      const x = ox + cw * (0.12 + 0.76 * t);
      // dome profile: taller in the middle of the cloud
      const dome = Math.sin(Math.PI * t);
      const r = ch * (0.09 + 0.17 * dome * (0.55 + 0.45 * rand()));
      const y = baseY - r * 0.55 - dome * ch * 0.30 * rand();
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shade the underside with a cool blue-gray, only where cloud exists.
    ctx.globalCompositeOperation = 'source-atop';
    const shade = ctx.createLinearGradient(0, oy + ch * 0.35, 0, oy + ch * 0.85);
    shade.addColorStop(0, 'rgba(200,215,232,0)');
    shade.addColorStop(1, 'rgba(176,196,220,0.75)');
    ctx.fillStyle = shade;
    ctx.fillRect(ox, oy, cw, ch);
    // Feather the flat base so clouds dissolve into the haze.
    ctx.globalCompositeOperation = 'destination-out';
    const fade = ctx.createLinearGradient(0, oy + ch * 0.66, 0, oy + ch * 0.86);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(ox, oy, cw, ch);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Build all cloud quads into one geometry. Quads sit on a ring around the
 * origin, each facing the centre, so with the group centred on the camera
 * they always face the viewer.
 */
function createCloudGeometry(): THREE.BufferGeometry {
  const rand = mulberry32(90210);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const count = 30;

  for (let i = 0; i < count; i++) {
    const high = i % 5 === 4; // a few smaller clouds higher in the sky
    const azimuth = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const dist = 1500 + rand() * 450;
    const width = high ? 280 + rand() * 260 : 560 + rand() * 700;
    const height = width * (0.42 + rand() * 0.12);
    const elev = high ? 0.14 + rand() * 0.14 : -0.01 + rand() * 0.07; // tan(angle) of quad base
    const cx = Math.cos(azimuth) * dist;
    const cz = Math.sin(azimuth) * dist;
    const baseY = dist * elev - height * 0.12;
    // tangent (right) vector perpendicular to the radial direction
    const tx = -Math.sin(azimuth);
    const tz = Math.cos(azimuth);
    const hw = width / 2;

    const cell = Math.floor(rand() * 4);
    const u0 = (cell % 2) * 0.5;
    // canvas y grows downwards, texture v grows upwards (flipY)
    const v0 = cell < 2 ? 0.5 : 0;
    const flip = rand() < 0.5;
    const uL = flip ? u0 + 0.5 : u0;
    const uR = flip ? u0 : u0 + 0.5;

    const base = positions.length / 3;
    positions.push(
      cx - tx * hw, baseY, cz - tz * hw,
      cx + tx * hw, baseY, cz + tz * hw,
      cx + tx * hw, baseY + height, cz + tz * hw,
      cx - tx * hw, baseY + height, cz - tz * hw,
    );
    uvs.push(uL, v0, uR, v0, uR, v0 + 0.5, uL, v0 + 0.5);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

// ---------------------------------------------------------------------------
// Sky system
// ---------------------------------------------------------------------------

export function createSky(scene: THREE.Scene, renderer: THREE.WebGLRenderer): SkySystem {
  // --- haze -------------------------------------------------------------
  const fog = new THREE.Fog(HAZE, FOG_NEAR, FOG_FAR);
  scene.fog = fog;

  // --- dome -------------------------------------------------------------
  const domeGeo = new THREE.SphereGeometry(DOME_RADIUS, 48, 24);
  const domeMat = makeSkyMaterial(false);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.name = 'SkyDome';
  dome.frustumCulled = false;
  dome.renderOrder = -1000; // draw first; it writes no depth
  dome.matrixAutoUpdate = true;
  scene.add(dome);

  // --- clouds -----------------------------------------------------------
  const cloudTex = createCloudTexture();
  const cloudGeo = createCloudGeometry();
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const clouds = new THREE.Mesh(cloudGeo, cloudMat);
  clouds.name = 'SkyClouds';
  clouds.frustumCulled = false;
  clouds.renderOrder = -999;
  scene.add(clouds);

  // --- lights -----------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xc6dcf2, 0xd2ccc2, 1.2);
  hemi.name = 'SkyHemi';
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(SUN_COLOR, 3.6);
  sun.name = 'Sun';
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = -SHADOW_HALF;
  sc.right = SHADOW_HALF;
  sc.top = SHADOW_HALF;
  sc.bottom = -SHADOW_HALF;
  sc.near = 1;
  sc.far = SHADOW_DIST * 2.2;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.mapSize.set(2048, 2048);
  sun.position.copy(SUN_DIR).multiplyScalar(SHADOW_DIST);
  scene.add(sun);
  scene.add(sun.target);

  // Light-space basis matching the shadow camera's lookAt() orientation.
  const lsZ = SUN_DIR.clone();
  const lsX = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), lsZ).normalize();
  const lsY = new THREE.Vector3().crossVectors(lsZ, lsX).normalize();
  const snapped = new THREE.Vector3();

  // --- environment map --------------------------------------------------
  const envScene = new THREE.Scene();
  const envGeo = new THREE.SphereGeometry(50, 48, 24);
  const envMat = makeSkyMaterial(true);
  envScene.add(new THREE.Mesh(envGeo, envMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(envScene, 0.01, 0.1, 100);
  pmrem.dispose();
  envGeo.dispose();
  envMat.dispose();
  const envMap = envTarget.texture;

  // --- runtime ------------------------------------------------------------
  let shadowHigh = true;
  const CLOUD_DRIFT = 0.0035; // rad/s – very slow rotation of the cloud ring

  function update(focus: THREE.Vector3, dt: number): void {
    dome.position.copy(focus);
    clouds.position.copy(focus);
    clouds.rotation.y += CLOUD_DRIFT * Math.max(0, Math.min(dt, 0.25));

    // Snap the shadow camera origin to whole texels in light space.
    const texel = (SHADOW_HALF * 2) / sun.shadow.mapSize.x;
    const a = Math.round(focus.dot(lsX) / texel) * texel;
    const b = Math.round(focus.dot(lsY) / texel) * texel;
    const c = focus.dot(lsZ);
    snapped.set(0, 0, 0).addScaledVector(lsX, a).addScaledVector(lsY, b).addScaledVector(lsZ, c);
    sun.target.position.copy(snapped);
    sun.position.copy(snapped).addScaledVector(lsZ, SHADOW_DIST);
    sun.target.updateMatrixWorld();
  }

  function setShadowQuality(high: boolean): void {
    if (high === shadowHigh) return;
    shadowHigh = high;
    const size = high ? 2048 : 1024;
    sun.shadow.mapSize.set(size, size);
    // force the renderer to reallocate the shadow map at the new size
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }

  function dispose(): void {
    scene.remove(dome, clouds, hemi, sun, sun.target);
    if (scene.fog === fog) scene.fog = null;
    domeGeo.dispose();
    domeMat.dispose();
    cloudGeo.dispose();
    cloudMat.dispose();
    cloudTex.dispose();
    envTarget.dispose();
    sun.shadow.dispose();
    sun.dispose();
    hemi.dispose();
  }

  return { sun, hemi, envMap, update, setShadowQuality, dispose };
}
