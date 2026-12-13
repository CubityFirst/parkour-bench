/**
 * ROOFTOP FLOW - sky dome, clouds and the environment map.
 *
 * Three pieces:
 *
 *  1. A gradient dome: a deep blue zenith (`SKY_TOP_COLOR`) washing out to a
 *     pale blue haze band low on the horizon (`SKY_HORIZON_COLOR`), with a
 *     tight bloom around `SUN_DIRECTION`.
 *  2. Three layers of big fluffy cloud billboards built from a procedurally
 *     generated, domain-warped value-noise alpha atlas, drifting slowly.
 *  3. A PMREM environment map captured from 1+2, which is what makes the glass
 *     curtain walls read as real glass.
 *
 * Both the dome and the clouds pin themselves to the camera and write
 * `gl_Position.z = gl_Position.w`, so they sit exactly on the far plane
 * whatever near/far the integrator picked, never clip, and never fog. The dome
 * draws first (`renderOrder` far below everything else, no depth test) and the
 * clouds depth-test against the far plane so the city occludes them correctly.
 */

import * as THREE from 'three';
import { SKY_HORIZON_COLOR, SKY_TOP_COLOR, SUN_DIRECTION } from '../core/Constants.ts';
import { clamp, lerp, makeRng, smoothstep } from '../core/MathUtils.ts';

export interface SkySystem {
  group: THREE.Group;
  /** PMREM env map generated from the sky, for glass reflections. */
  envMap: THREE.Texture;
  update(dt: number): void;
  dispose(): void;
}

/** Cloud scatter + noise seed; the sky must look identical on every run. */
const SKY_SEED = 0x9e3779b1;

/**
 * Turns `SKY_TOP_COLOR` / `SKY_HORIZON_COLOR` into scene RADIANCE.
 *
 * It is well below 1 because the whole scene is lit dim on purpose: on High
 * quality the frame passes through a bloom pass that re-adds anything brighter
 * than 0.92 linear, so a sky emitting near 1.0 bloomed over the entire upper
 * half of the frame and washed the blue straight out of it. Keeping the dome
 * down here leaves the gradient saturated, lets `toneMappingExposure` lift it
 * afterwards, and leaves only the sun disc above the bloom threshold.
 *
 * The same radiance is what the PMREM capture sees, so the glass and the
 * skylight fill both pick up a genuinely blue sky.
 */
const SKY_GAIN = 0.47;

/**
 * Zenith-to-horizon falloff. Low, because the camera lives on a rooftop with an
 * 82 degree vertical FOV: the top of the frame is only ~41 degrees up, so the
 * gradient has to be blue well before then or the whole sky reads as haze.
 */
const SKY_FALLOFF = 0.35;

/** 3x3 cumulus atlas - nine distinct silhouettes, mirrored per instance. */
const CLOUD_TILE = 192;
const CLOUD_GRID = 3;
const CLOUD_ATLAS = CLOUD_TILE * CLOUD_GRID;

/* ------------------------------------------------------------------ */
/* Tiling value noise (local copy - this module may not import others) */
/* ------------------------------------------------------------------ */

interface NoiseOctave {
  lat: Float32Array;
  n: number;
  amp: number;
}

function makeLattice(n: number, rng: () => number): Float32Array {
  const a = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = rng();
  return a;
}

function sampleLattice(a: Float32Array, n: number, x: number, y: number): number {
  const fx = x * n;
  const fy = y * n;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const j0 = ((x0 % n) + n) % n;
  const j1 = (j0 + 1) % n;
  const i0 = ((y0 % n) + n) % n;
  const i1 = (i0 + 1) % n;
  const v00 = a[i0 * n + j0];
  const v10 = a[i0 * n + j1];
  const v01 = a[i1 * n + j0];
  const v11 = a[i1 * n + j1];
  return (v00 * (1 - sx) + v10 * sx) * (1 - sy) + (v01 * (1 - sx) + v11 * sx) * sy;
}

function fbm(octaves: readonly NoiseOctave[], x: number, y: number): number {
  let v = 0;
  let sum = 0;
  for (let i = 0; i < octaves.length; i++) {
    const o = octaves[i];
    v += sampleLattice(o.lat, o.n, x, y) * o.amp;
    sum += o.amp;
  }
  return v / sum;
}

function makeOctaves(rng: () => number, sizes: readonly number[], falloff: number): NoiseOctave[] {
  const out: NoiseOctave[] = [];
  let amp = 1;
  for (let i = 0; i < sizes.length; i++) {
    out.push({ lat: makeLattice(sizes[i], rng), n: sizes[i], amp });
    amp *= falloff;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Cloud alpha atlas                                                   */
/* ------------------------------------------------------------------ */

/** Zero the alpha at the tile border so atlas neighbours never bleed. */
function edgeFade(t: number): number {
  return smoothstep(0, 0.08, t) * (1 - smoothstep(0.92, 1, t));
}

/**
 * Per-tile cumulus recipe. Nine of these is what stops the sky reading as one
 * lozenge stamped 34 times: some are low and wide and flat-bottomed, some tower
 * up into a cauliflower head, some are small and wispy.
 */
interface CloudShape {
  /** Number of billows making up the union. */
  billows: number;
  /** Horizontal extent of the billow chain, 0..1 of the tile. */
  spread: number;
  /** How far the pile rises above its base. */
  lift: number;
  /** Base billow radius. */
  size: number;
  /** Height of the soft flat base, as a v coordinate. */
  baseV: number;
  /** Alpha ramp: low = soft wispy edge, high = defined edge. */
  edgeLo: number;
  edgeHi: number;
}

const CLOUD_SHAPES: readonly CloudShape[] = [
  { billows: 11, spread: 0.72, lift: 0.40, size: 0.120, baseV: 0.80, edgeLo: 0.20, edgeHi: 0.52 },
  { billows: 6, spread: 0.42, lift: 0.58, size: 0.150, baseV: 0.84, edgeLo: 0.24, edgeHi: 0.56 },
  { billows: 13, spread: 0.82, lift: 0.26, size: 0.100, baseV: 0.72, edgeLo: 0.15, edgeHi: 0.58 },
  { billows: 8, spread: 0.56, lift: 0.50, size: 0.140, baseV: 0.86, edgeLo: 0.22, edgeHi: 0.50 },
  { billows: 5, spread: 0.32, lift: 0.34, size: 0.135, baseV: 0.70, edgeLo: 0.12, edgeHi: 0.62 },
  { billows: 10, spread: 0.66, lift: 0.56, size: 0.130, baseV: 0.86, edgeLo: 0.26, edgeHi: 0.54 },
  { billows: 7, spread: 0.78, lift: 0.22, size: 0.090, baseV: 0.64, edgeLo: 0.10, edgeHi: 0.60 },
  { billows: 14, spread: 0.68, lift: 0.44, size: 0.110, baseV: 0.80, edgeLo: 0.18, edgeHi: 0.46 },
  { billows: 9, spread: 0.48, lift: 0.62, size: 0.145, baseV: 0.88, edgeLo: 0.28, edgeHi: 0.58 },
];

/**
 * Nine big cumulus shapes in a 3x3 atlas. Each is a union of overlapping
 * billows, domain-warped and multiplied by fBm so the silhouette is ragged and
 * never reads as a circle, with a soft flat base like the reference.
 */
function makeCloudAtlas(rng: () => number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CLOUD_ATLAS;
  canvas.height = CLOUD_ATLAS;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('Sky: 2D canvas context unavailable');

  const img = ctx.createImageData(CLOUD_ATLAS, CLOUD_ATLAS);
  const data = img.data;

  for (let ty = 0; ty < CLOUD_GRID; ty++) {
    for (let tx = 0; tx < CLOUD_GRID; tx++) {
      const shape = CLOUD_SHAPES[ty * CLOUD_GRID + tx];
      const detail = makeOctaves(rng, [3, 6, 13, 27], 0.52);
      const warpA = makeOctaves(rng, [3, 7], 0.5);
      const warpB = makeOctaves(rng, [3, 7], 0.5);

      // Cumulus are built in two tiers: a wide row of big billows sitting on
      // the flat base, and a narrower crown of smaller ones piled on top. One
      // single chain of circles reads as a lozenge however much it is warped;
      // the second tier is what gives the silhouette vertical development.
      const count = shape.billows;
      const baseCount = Math.max(3, Math.round(count * 0.62));
      const bx = new Float32Array(count);
      const by = new Float32Array(count);
      const brx = new Float32Array(count);
      const bry = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const lower = i < baseCount;
        const n = lower ? baseCount : count - baseCount;
        const k = lower ? i : i - baseCount;
        const t = n > 1 ? k / (n - 1) : 0.5;
        const hump = Math.sin(t * Math.PI);
        const spread = lower ? shape.spread : shape.spread * 0.58;
        bx[i] = 0.5 - spread * 0.5 + t * spread + (rng() - 0.5) * 0.09;
        by[i] = lower
          ? shape.baseV - 0.1 - hump * shape.lift * (0.4 + rng() * 0.5) + (rng() - 0.5) * 0.05
          : shape.baseV - 0.12 - shape.lift * (0.7 + hump * 0.45 + rng() * 0.3);
        const r = shape.size * (lower ? 0.72 + rng() * 0.5 + hump * 0.7 : 0.42 + rng() * 0.42 + hump * 0.4);
        brx[i] = r * (1.05 + rng() * 0.5);
        bry[i] = r * (0.8 + rng() * 0.45);
      }

      for (let y = 0; y < CLOUD_TILE; y++) {
        const v = (y + 0.5) / CLOUD_TILE; // 0 = top of the cloud, 1 = its base
        for (let x = 0; x < CLOUD_TILE; x++) {
          const u = (x + 0.5) / CLOUD_TILE;
          const wu = u + (fbm(warpA, u, v) - 0.5) * 0.22;
          const wv = v + (fbm(warpB, u, v) - 0.5) * 0.17;

          let m = 0;
          for (let i = 0; i < count; i++) {
            const dx = (wu - bx[i]) / brx[i];
            const dy = (wv - by[i]) / bry[i];
            const q = 1 - (dx * dx + dy * dy);
            if (q > m) m = q;
          }
          m = clamp(m, 0, 1);

          const base = 1 - smoothstep(shape.baseV, shape.baseV + 0.14, v);
          const dens = m * (0.32 + 1.22 * fbm(detail, u, v)) * base;
          // A wide alpha ramp plus a gamma lift is what turns a hard-edged
          // lozenge into something with a soft, feathered cumulus edge.
          const core = smoothstep(shape.edgeLo, shape.edgeHi, dens);
          const veil = smoothstep(shape.edgeLo * 0.7, shape.edgeHi, dens);
          const a = (core * 0.9 + veil * veil * 0.1) * edgeFade(u) * edgeFade(v);

          const px = tx * CLOUD_TILE + x;
          const py = ty * CLOUD_TILE + y;
          const p = (py * CLOUD_ATLAS + px) * 4;
          // RGB stays pure white: the shader does the shading, which keeps the
          // canvas' premultiplied alpha from eating colour precision at soft edges.
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = Math.round(clamp(a, 0, 1) * 255);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const DOME_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // Pin to the far plane: never clipped, never in front of anything.
  gl_Position.z = gl_Position.w;
}
`;

const DOME_FRAG = /* glsl */ `
#define FALLOFF ${SKY_FALLOFF.toFixed(3)}
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;

// A big smooth sky gradient bands badly in 8 bits, so the dome is dithered.
// dithering_fragment calls dithering(), declared by dithering_pars_fragment,
// which in turn needs rand() from common. A ShaderMaterial gets none of these
// chunks for free, so pull both in explicitly.
#include <common>
#include <dithering_pars_fragment>

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);

  // Deep blue zenith washing out to a pale blue haze band low on the horizon.
  float t = pow(clamp(h, 0.0, 1.0), FALLOFF);
  vec3 col = mix(uHorizon, uTop, t);

  // Below the horizon it settles into the haze the far city fades into.
  float below = clamp(-h * 7.0, 0.0, 1.0);
  col = mix(col, uHorizon * 0.92, below * 0.85);

  // Sun: tight disc, small warm halo, NARROW bloom. A broad pow(c, 5.0) term
  // here lifts and desaturates the whole upper sky - that is what used to turn
  // this dome grey.
  float c = clamp(dot(d, uSunDir), 0.0, 1.0);
  float disc = pow(c, 1400.0);
  float halo = pow(c, 110.0);
  float bloom = pow(c, 16.0);
  col += uSunColor * (bloom * 0.05 + halo * 0.22 + disc * 6.0);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`;

const CLOUD_VERT = /* glsl */ `
#define TILE ${(1 / CLOUD_GRID).toFixed(6)}
attribute vec3 iOffset;
attribute vec2 iScale;
attribute vec2 iUvOff;
attribute float iDrift;
attribute float iAlpha;
uniform float uTime;
varying vec2 vUv;
varying vec2 vQuad;
varying float vAlpha;

void main() {
  // Each cloud drifts by slowly orbiting the camera about Y.
  float a = uTime * iDrift;
  float c = cos(a);
  float s = sin(a);
  vec3 o = vec3(iOffset.x * c - iOffset.z * s, iOffset.y, iOffset.x * s + iOffset.z * c);

  // Billboard in view space so the quad always faces the camera.
  vec4 mv = modelViewMatrix * vec4(o, 1.0);
  mv.xy += position.xy * iScale;
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w;

  vQuad = uv;
  vUv = iUvOff + uv * TILE;
  vAlpha = iAlpha;
}
`;

const CLOUD_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uLit;
uniform vec3 uShade;
varying vec2 vUv;
varying vec2 vQuad;
varying float vAlpha;

void main() {
  float a = texture2D(uMap, vUv).a * vAlpha;
  if (a < 0.004) discard;
  // Sunlit billowy tops blowing out to white, cool blue-grey flat bases. The
  // cloud only occupies the upper ~4/5 of its quad, so the ramp starts there.
  float lit = smoothstep(0.1, 0.56, vQuad.y);
  vec3 col = mix(uShade, uLit, lit);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------ */
/* Cloud layers                                                        */
/* ------------------------------------------------------------------ */

interface CloudLayer {
  count: number;
  radius: number;
  elevMin: number;
  elevMax: number;
  widthMin: number;
  widthMax: number;
  heightScale: number;
  alphaMin: number;
  alphaMax: number;
  driftMin: number;
  driftMax: number;
}

/**
 * 33 billboards over three bands. The width ranges are wide and sampled
 * uniformly (the old `rng()*rng()` bias made every cloud the same middling
 * size), and `heightScale` is jittered hard per instance, so the band holds
 * everything from a 1.3 km anvil down to a small puff.
 */
const CLOUD_LAYERS: readonly CloudLayer[] = [
  {
    count: 14,
    radius: 1500,
    elevMin: 0.03,
    elevMax: 0.24,
    widthMin: 300,
    widthMax: 780,
    heightScale: 0.58,
    alphaMin: 0.66,
    alphaMax: 0.94,
    driftMin: 0.0008,
    driftMax: 0.0016,
  },
  {
    count: 11,
    radius: 1150,
    elevMin: 0.2,
    elevMax: 0.58,
    widthMin: 240,
    widthMax: 620,
    heightScale: 0.64,
    alphaMin: 0.78,
    alphaMax: 1.0,
    driftMin: 0.0012,
    driftMax: 0.0022,
  },
  {
    count: 8,
    radius: 880,
    elevMin: 0.52,
    elevMax: 1.2,
    widthMin: 180,
    widthMax: 480,
    heightScale: 0.7,
    alphaMin: 0.5,
    alphaMax: 0.82,
    driftMin: 0.0016,
    driftMax: 0.0028,
  },
];

function buildCloudGeometry(layer: CloudLayer, rng: () => number): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));

  const n = layer.count;
  const offsets = new Float32Array(n * 3);
  const scales = new Float32Array(n * 2);
  const uvOffs = new Float32Array(n * 2);
  const drifts = new Float32Array(n);
  const alphas = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    // Even azimuth spacing with jitter: scattered, but never clumped.
    const az = ((i + 0.15 + rng() * 0.7) / n) * Math.PI * 2;
    const elev = lerp(layer.elevMin, layer.elevMax, rng());
    const r = layer.radius * lerp(0.86, 1.14, rng());
    const ch = Math.cos(elev);
    offsets[i * 3] = Math.cos(az) * ch * r;
    offsets[i * 3 + 1] = Math.sin(elev) * r;
    offsets[i * 3 + 2] = Math.sin(az) * ch * r;

    // Uniform over the full width range, so the band really does hold big and
    // small clouds; a negative x scale mirrors the quad (and with it the atlas
    // tile), which doubles the number of silhouettes for free.
    const w = lerp(layer.widthMin, layer.widthMax, rng());
    scales[i * 2] = w * (rng() < 0.5 ? -1 : 1);
    scales[i * 2 + 1] = w * layer.heightScale * lerp(0.66, 1.4, rng());

    const tile = Math.min(CLOUD_GRID * CLOUD_GRID - 1, Math.floor(rng() * CLOUD_GRID * CLOUD_GRID));
    const col = tile % CLOUD_GRID;
    const row = (tile / CLOUD_GRID) | 0;
    uvOffs[i * 2] = col / CLOUD_GRID;
    // Atlas row 0 is the TOP of the image, i.e. the highest v range.
    uvOffs[i * 2 + 1] = (CLOUD_GRID - 1 - row) / CLOUD_GRID;

    drifts[i] = lerp(layer.driftMin, layer.driftMax, rng()) * (rng() < 0.25 ? -1 : 1);
    alphas[i] = lerp(layer.alphaMin, layer.alphaMax, rng());
  }

  geo.setAttribute('iOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute('iScale', new THREE.InstancedBufferAttribute(scales, 2));
  geo.setAttribute('iUvOff', new THREE.InstancedBufferAttribute(uvOffs, 2));
  geo.setAttribute('iDrift', new THREE.InstancedBufferAttribute(drifts, 1));
  geo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(alphas, 1));
  geo.instanceCount = n;
  // The quads are expanded in the vertex shader, so a normal bound is useless.
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), layer.radius * 2);
  return geo;
}

/* ------------------------------------------------------------------ */
/* Sky system                                                          */
/* ------------------------------------------------------------------ */

/** Pin an object to the camera and keep it out of the frustum culler. */
function pinToCamera(obj: THREE.Object3D): void {
  obj.matrixAutoUpdate = false;
  obj.matrixWorldAutoUpdate = false;
  obj.frustumCulled = false;
  obj.onBeforeRender = (_renderer, _scene, camera) => {
    // modelViewMatrix is derived after onBeforeRender, so writing matrixWorld
    // here is enough - and matrixWorld works for a parented camera too.
    const e = camera.matrixWorld.elements;
    obj.matrixWorld.makeTranslation(e[12], e[13], e[14]);
  };
}

export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene): SkySystem {
  const rng = makeRng(SKY_SEED);
  const group = new THREE.Group();
  group.name = 'sky';

  const sun = new THREE.Vector3(SUN_DIRECTION[0], SUN_DIRECTION[1], SUN_DIRECTION[2]).normalize();

  /* --- dome ------------------------------------------------------- */
  const domeGeo = new THREE.SphereGeometry(10, 48, 32);
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(SKY_TOP_COLOR).multiplyScalar(SKY_GAIN) },
      uHorizon: { value: new THREE.Color(SKY_HORIZON_COLOR).multiplyScalar(SKY_GAIN) },
      uSunDir: { value: sun },
      uSunColor: { value: new THREE.Color(1.0, 0.95, 0.86) },
    },
    vertexShader: DOME_VERT,
    fragmentShader: DOME_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    dithering: true,
  });
  domeMat.name = 'rf-sky-dome';
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.name = 'sky-dome';
  dome.renderOrder = -1000;
  pinToCamera(dome);

  /* --- clouds ----------------------------------------------------- */
  const cloudTex = new THREE.CanvasTexture(makeCloudAtlas(rng));
  cloudTex.wrapS = THREE.ClampToEdgeWrapping;
  cloudTex.wrapT = THREE.ClampToEdgeWrapping;
  cloudTex.minFilter = THREE.LinearFilter;
  cloudTex.magFilter = THREE.LinearFilter;
  cloudTex.generateMipmaps = false;
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  cloudTex.anisotropy = 1;
  cloudTex.needsUpdate = true;

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: cloudTex },
      uTime: { value: 0 },
      // Just under the 0.92 bloom threshold: sunlit cumulus tops still clip to
      // white through the tone curve, but they do not drag a glow across the
      // whole sky the way a cloud deck above the threshold does.
      uLit: { value: new THREE.Color(0.86, 0.86, 0.84) },
      uShade: { value: new THREE.Color(0.2, 0.3, 0.46) },
    },
    vertexShader: CLOUD_VERT,
    fragmentShader: CLOUD_FRAG,
    transparent: true,
    depthWrite: false,
    // Depth-tested against the far plane: clouds paint only where the sky is
    // still visible, so buildings always occlude them.
    depthTest: true,
    side: THREE.DoubleSide,
    fog: false,
  });
  cloudMat.name = 'rf-sky-clouds';

  const cloudGeos: THREE.InstancedBufferGeometry[] = [];
  const cloudMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < CLOUD_LAYERS.length; i++) {
    const geo = buildCloudGeometry(CLOUD_LAYERS[i], rng);
    const mesh = new THREE.Mesh(geo, cloudMat);
    mesh.name = `sky-clouds-${i}`;
    // Farthest band first so the alpha blend layers back-to-front.
    mesh.renderOrder = -900 + i;
    pinToCamera(mesh);
    cloudGeos.push(geo);
    cloudMeshes.push(mesh);
  }

  /* --- environment map -------------------------------------------- */
  // Capture dome + clouds into a cube target, then prefilter it. Rendering to a
  // render target already bypasses tone mapping and output encoding, so the
  // captured radiance stays linear.
  const capture = new THREE.Scene();
  capture.add(dome);
  for (let i = 0; i < cloudMeshes.length; i++) capture.add(cloudMeshes[i]);

  const cubeTarget = new THREE.WebGLCubeRenderTarget(256, {
    type: THREE.HalfFloatType,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const cubeCamera = new THREE.CubeCamera(1, 1000, cubeTarget);
  cubeCamera.update(renderer, capture);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromCubemap(cubeTarget.texture);
  pmrem.dispose();
  cubeTarget.dispose();
  capture.clear();

  group.add(dome);
  for (let i = 0; i < cloudMeshes.length; i++) group.add(cloudMeshes[i]);
  scene.add(group);

  let elapsed = 0;
  let disposed = false;

  return {
    group,
    envMap: envTarget.texture,
    update(dt: number): void {
      if (disposed) return;
      elapsed += dt;
      cloudMat.uniforms.uTime.value = elapsed;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      group.clear();
      domeGeo.dispose();
      domeMat.dispose();
      for (let i = 0; i < cloudGeos.length; i++) cloudGeos[i].dispose();
      cloudMat.dispose();
      cloudTex.dispose();
      envTarget.dispose();
    },
  };
}
