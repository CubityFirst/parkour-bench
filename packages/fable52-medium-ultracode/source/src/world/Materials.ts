/**
 * One shared MeshStandardMaterial per SurfaceKind, coloured from the palette and given a small
 * procedural detail texture.
 *
 * All level geometry is unit boxes scaled per instance, so regular UVs would stretch. Instead the
 * shaders are patched to sample the detail textures in WORLD space (top faces by XZ, side faces by
 * horizontal/vertical), which keeps panel seams, window bands and glass mullions at a constant
 * real-world size on every box, however large.
 *
 * Detail textures come in pairs:
 *   colour map  - multiplied with the palette colour
 *   data map    - R = how much per-tile brightness variation applies (windows / glass panes)
 *                 G = roughness, B = metalness
 *
 * Browser only: textures are drawn with a 2D canvas.
 */
import * as THREE from 'three';
import type { SurfaceKind } from '../core/types';
import { Palette } from '../core/palette';
import { HAZE_BOTTOM_Y, HAZE_STRENGTH, HAZE_TOP_Y, SUN_DIRECTION } from './Environment';

const SURFACE_KINDS: readonly SurfaceKind[] = [
  'roof',
  'concrete',
  'wall',
  'trim',
  'metal',
  'dark',
  'glass',
  'accent',
];

/** Small deterministic PRNG so textures are identical on every load. */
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

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Materials: 2D canvas context unavailable');
  return { canvas, ctx };
}

const grey = (v: number): string => {
  const c = Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${c},${c},${c})`;
};
/** Data-map colour from variation / roughness / metalness in 0..1. */
const data = (variation: number, roughness: number, metalness: number): string =>
  `rgb(${Math.round(variation * 255)},${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;

/** Fills the canvas with a base grey plus per-pixel speckle. */
function speckle(ctx: CanvasRenderingContext2D, base: number, amplitude: number, seed: number): void {
  const { width, height } = ctx.canvas;
  const image = ctx.createImageData(width, height);
  const rnd = mulberry32(seed);
  for (let i = 0; i < image.data.length; i += 4) {
    // Two samples averaged: a softer, more concrete-like distribution than flat white noise.
    const n = (rnd() + rnd() - 1) * amplitude;
    const v = Math.max(0, Math.min(255, base + n));
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

interface DetailPair {
  map: HTMLCanvasElement;
  data: HTMLCanvasElement;
}

/** Poured roof deck: fine speckle with 4 m panel seams (texture tile = 8 m). */
function drawRoof(): DetailPair {
  const size = 1024;
  const c = makeCanvas(size, size);
  speckle(c.ctx, 244, 12, 11);
  const rnd = mulberry32(12);
  // Faint weathering blotches.
  for (let i = 0; i < 26; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 60 + rnd() * 140;
    const g = c.ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(120,110,95,0.05)');
    g.addColorStop(1, 'rgba(120,110,95,0)');
    c.ctx.fillStyle = g;
    // Draw wrapped copies so the tile stays seamless.
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) c.ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  // 2.3 cm joints: crisp up close, gone (not smeared) in the distance.
  c.ctx.fillStyle = 'rgba(96,90,80,0.42)';
  for (const p of [0, size / 2]) {
    c.ctx.fillRect(p - 1.5, 0, 3, size);
    c.ctx.fillRect(0, p - 1.5, size, 3);
  }
  c.ctx.fillRect(size - 1.5, 0, 1.5, size);
  c.ctx.fillRect(0, size - 1.5, size, 1.5);

  const d = makeCanvas(64, 64);
  d.ctx.fillStyle = data(0, 0.9, 0);
  d.ctx.fillRect(0, 0, 64, 64);
  return { map: c.canvas, data: d.canvas };
}

/** Board-marked structural concrete (tile = 4 m). */
function drawConcrete(): DetailPair {
  const size = 512;
  const c = makeCanvas(size, size);
  // Fine, low-contrast grain: coarse speckle reads as noise once it is magnified up close.
  speckle(c.ctx, 240, 9, 21);
  const rnd = mulberry32(22);
  for (let i = 0; i < 14; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 50 + rnd() * 90;
    const g = c.ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(110,100,86,0.06)');
    g.addColorStop(1, 'rgba(110,100,86,0)');
    c.ctx.fillStyle = g;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) c.ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  c.ctx.fillStyle = 'rgba(80,74,64,0.26)';
  for (let y = 0; y < size; y += size / 4) c.ctx.fillRect(0, y, size, 2);
  c.ctx.fillStyle = 'rgba(80,74,64,0.2)';
  for (let x = 0; x < size; x += size / 2) c.ctx.fillRect(x, 0, 2, size);
  c.ctx.fillStyle = 'rgba(60,56,50,0.4)';
  for (let y = size / 8; y < size; y += size / 4) {
    for (let x = size / 4; x < size; x += size / 2) {
      c.ctx.beginPath();
      c.ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      c.ctx.fill();
    }
  }
  const d = makeCanvas(64, 64);
  d.ctx.fillStyle = data(0, 0.92, 0);
  d.ctx.fillRect(0, 0, 64, 64);
  return { map: c.canvas, data: d.canvas };
}

/** Facade: one window bay per tile (3 m wide x 3.5 m floor height). */
function drawWall(): DetailPair {
  const size = 256;
  const c = makeCanvas(size, size);
  const d = makeCanvas(size, size);
  speckle(c.ctx, 246, 10, 31);
  d.ctx.fillStyle = data(0, 0.88, 0);
  d.ctx.fillRect(0, 0, size, size);

  // Floor-slab line along the bottom of the tile (canvas bottom = lowest world Y of the floor).
  c.ctx.fillStyle = 'rgba(110,104,92,0.30)';
  c.ctx.fillRect(0, size - 5, size, 5);
  // Vertical panel joint between bays.
  c.ctx.fillStyle = 'rgba(110,104,92,0.20)';
  c.ctx.fillRect(0, 0, 2, size);

  const wx = 26;
  const wy = 50;
  const ww = size - wx * 2;
  const wh = 132;
  // Recess shadow, frame, then the glazing.
  c.ctx.fillStyle = 'rgba(70,66,58,0.3)';
  c.ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 10);
  c.ctx.fillStyle = grey(196);
  c.ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
  const glazing = c.ctx.createLinearGradient(0, wy, 0, wy + wh);
  glazing.addColorStop(0, '#86b9ba');
  glazing.addColorStop(0.5, '#558a90');
  glazing.addColorStop(1, '#3f7077');
  c.ctx.fillStyle = glazing;
  c.ctx.fillRect(wx, wy, ww, wh);
  c.ctx.fillStyle = grey(196);
  c.ctx.fillRect(size / 2 - 1.5, wy, 3, wh);
  c.ctx.fillRect(wx, wy + wh * 0.3, ww, 2);

  d.ctx.fillStyle = data(1, 0.16, 0.7);
  d.ctx.fillRect(wx, wy, ww, wh);
  d.ctx.fillStyle = data(0, 0.6, 0.2);
  d.ctx.fillRect(size / 2 - 1.5, wy, 3, wh);
  d.ctx.fillRect(wx, wy + wh * 0.3, ww, 2);
  return { map: c.canvas, data: d.canvas };
}

/** Curtain wall: one glass pane per tile (1.5 m wide x 3.5 m floor) with mullions and a spandrel band. */
function drawGlass(): DetailPair {
  const w = 128;
  const h = 256;
  const c = makeCanvas(w, h);
  const d = makeCanvas(w, h);
  // Pane: brighter toward the top of each floor, like a soft sky reflection.
  const pane = c.ctx.createLinearGradient(0, 0, 0, h);
  pane.addColorStop(0, grey(255));
  pane.addColorStop(0.75, grey(206));
  pane.addColorStop(1, grey(190));
  c.ctx.fillStyle = pane;
  c.ctx.fillRect(0, 0, w, h);
  d.ctx.fillStyle = data(1, 0.07, 0.82);
  d.ctx.fillRect(0, 0, w, h);

  // Spandrel band hiding the floor slab (bottom of the tile).
  const spandrel = Math.round(h * 0.17);
  c.ctx.fillStyle = grey(150);
  c.ctx.fillRect(0, h - spandrel, w, spandrel);
  d.ctx.fillStyle = data(0.35, 0.32, 0.7);
  d.ctx.fillRect(0, h - spandrel, w, spandrel);

  // Mullions (split over the tile edges so they wrap seamlessly).
  c.ctx.fillStyle = grey(78);
  d.ctx.fillStyle = data(0, 0.5, 0.55);
  for (const ctx of [c.ctx, d.ctx]) {
    ctx.fillRect(0, 0, 3, h);
    ctx.fillRect(w - 3, 0, 3, h);
    ctx.fillRect(0, h - spandrel - 3, w, 3);
    ctx.fillRect(0, h - 3, w, 3);
  }
  return { map: c.canvas, data: d.canvas };
}

/** Brushed sheet metal (tile = 2 m). */
function drawMetal(): DetailPair {
  const size = 128;
  const c = makeCanvas(size, size);
  speckle(c.ctx, 236, 8, 41);
  const rnd = mulberry32(42);
  for (let y = 0; y < size; y++) {
    const a = rnd() * 0.07;
    c.ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(40,44,48,${a})`;
    c.ctx.fillRect(0, y, size, 1);
  }
  // Panel joints.
  c.ctx.fillStyle = 'rgba(40,44,48,0.28)';
  c.ctx.fillRect(0, 0, size, 2);
  c.ctx.fillRect(0, 0, 2, size);
  const d = makeCanvas(32, 32);
  d.ctx.fillStyle = data(0, 0.46, 0.45);
  d.ctx.fillRect(0, 0, 32, 32);
  return { map: c.canvas, data: d.canvas };
}

/** Louvre grille (tile = 0.4 m). */
function drawDark(): DetailPair {
  const size = 64;
  const c = makeCanvas(size, size);
  const d = makeCanvas(size, size);
  c.ctx.fillStyle = grey(255);
  c.ctx.fillRect(0, 0, size, size);
  d.ctx.fillStyle = data(0, 0.55, 0.3);
  d.ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 16) {
    const g = c.ctx.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, grey(250));
    g.addColorStop(0.6, grey(170));
    g.addColorStop(1, grey(70));
    c.ctx.fillStyle = g;
    c.ctx.fillRect(0, y, size, 16);
  }
  return { map: c.canvas, data: d.canvas };
}

/** Precast trim (tile = 3 m). */
function drawTrim(): DetailPair {
  const size = 128;
  const c = makeCanvas(size, size);
  speckle(c.ctx, 242, 14, 51);
  c.ctx.fillStyle = 'rgba(80,76,68,0.22)';
  c.ctx.fillRect(0, 0, 2, size);
  const d = makeCanvas(32, 32);
  d.ctx.fillStyle = data(0, 0.82, 0);
  d.ctx.fillRect(0, 0, 32, 32);
  return { map: c.canvas, data: d.canvas };
}

/** Flow-line paint: almost flat so the colour stays pure. */
function drawAccent(): DetailPair {
  const size = 128;
  const c = makeCanvas(size, size);
  speckle(c.ctx, 250, 7, 61);
  const d = makeCanvas(32, 32);
  d.ctx.fillStyle = data(0, 0.5, 0.05);
  d.ctx.fillRect(0, 0, 32, 32);
  return { map: c.canvas, data: d.canvas };
}

/** Low-res equirectangular sky used for reflections and soft image-based fill light. */
function drawEnvironment(): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, hex(Palette.skyZenith));
  sky.addColorStop(0.3, hex(Palette.skyMid));
  sky.addColorStop(0.485, hex(Palette.skyHorizon));
  sky.addColorStop(0.5, hex(Palette.fog));
  sky.addColorStop(0.56, hex(Palette.hemiGround));
  sky.addColorStop(1, hex(Palette.concrete));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // A soft band of skyline along the horizon, so glass facades mirror "a city" and not just a
  // gradient. Kept pale and low: it is only ever seen blurred in reflections.
  const rnd = mulberry32(77);
  const horizon = h * 0.5;
  for (let x = 0; x < w; ) {
    const bw = 3 + Math.floor(rnd() * 9);
    const bh = 2 + rnd() * rnd() * 30;
    const tone = rnd();
    ctx.fillStyle =
      tone < 0.3 ? 'rgba(96,160,156,0.85)' : tone < 0.8 ? 'rgba(236,228,212,0.9)' : 'rgba(200,192,178,0.9)';
    if (rnd() > 0.12) ctx.fillRect(x, horizon - bh, bw, bh + 4);
    x += bw + (rnd() > 0.7 ? 2 : 0);
  }
  // Haze over the foot of the skyline.
  const veil = ctx.createLinearGradient(0, horizon - 14, 0, horizon + 4);
  veil.addColorStop(0, 'rgba(243,227,208,0)');
  veil.addColorStop(1, 'rgba(243,227,208,0.85)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, horizon - 14, w, 18);

  // Sun glow at the sun's equirect position (three.js: u = atan2(z, x) / 2pi + 0.5, v = asin(y) / pi + 0.5).
  const u = Math.atan2(SUN_DIRECTION.z, SUN_DIRECTION.x) / (Math.PI * 2) + 0.5;
  const v = Math.asin(SUN_DIRECTION.y) / Math.PI + 0.5;
  const sx = u * w;
  const sy = (1 - v) * h;
  for (const ox of [-w, 0, w]) {
    const glow = ctx.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 70);
    glow.addColorStop(0, 'rgba(255,250,235,1)');
    glow.addColorStop(0.12, 'rgba(255,244,220,0.85)');
    glow.addColorStop(0.45, 'rgba(255,236,205,0.22)');
    glow.addColorStop(1, 'rgba(255,236,205,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx + ox - 70, sy - 70, 140, 140);
  }
  return canvas;
}

interface SurfaceSpec {
  draw: () => DetailPair;
  color: number;
  /** World metres covered by one texture tile, horizontally and vertically. */
  tile: [number, number];
  /** Strength of the per-tile brightness variation (applied where the data map's R channel is set). */
  variation: number;
  envMapIntensity: number;
  emissive?: number;
  emissiveIntensity?: number;
}

const SPECS: Record<SurfaceKind, SurfaceSpec> = {
  roof: { draw: drawRoof, color: Palette.roof, tile: [8, 8], variation: 0, envMapIntensity: 0.16 },
  concrete: { draw: drawConcrete, color: Palette.concrete, tile: [4, 4], variation: 0, envMapIntensity: 0.32 },
  wall: { draw: drawWall, color: Palette.wall, tile: [3, 3.5], variation: 0.32, envMapIntensity: 0.45 },
  trim: { draw: drawTrim, color: Palette.trim, tile: [3, 3], variation: 0, envMapIntensity: 0.18 },
  metal: { draw: drawMetal, color: Palette.metal, tile: [2, 2], variation: 0, envMapIntensity: 0.7 },
  dark: { draw: drawDark, color: Palette.dark, tile: [0.4, 0.4], variation: 0, envMapIntensity: 0.4 },
  glass: { draw: drawGlass, color: Palette.glass, tile: [1.5, 3.5], variation: 0.2, envMapIntensity: 1.7 },
  accent: {
    draw: drawAccent,
    color: Palette.accent,
    tile: [2, 2],
    variation: 0,
    envMapIntensity: 0.35,
    // A little self-illumination keeps guide objects vivid even in shadow.
    emissive: Palette.accentDark,
    emissiveIntensity: 0.38,
  },
};

/**
 * Rewrites a standard material's shader so `map` / `roughnessMap` / `metalnessMap` are sampled with
 * world-space coordinates. Works for plain meshes and InstancedMesh (boxes must be axis aligned).
 */
function applyWorldSpaceDetail(material: THREE.MeshStandardMaterial, tile: [number, number], variation: number): void {
  const uniforms = {
    uDetailScale: { value: new THREE.Vector2(1 / tile[0], 1 / tile[1]) },
    uDetailVariation: { value: variation },
    uHeightHaze: { value: new THREE.Vector3(HAZE_BOTTOM_Y, HAZE_TOP_Y, HAZE_STRENGTH) },
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDetailScale = uniforms.uDetailScale;
    shader.uniforms.uDetailVariation = uniforms.uDetailVariation;
    shader.uniforms.uHeightHaze = uniforms.uHeightHaze;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vDetailWorldPos;
varying vec3 vDetailNormal;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vec4 detailWorld = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  detailWorld = instanceMatrix * detailWorld;
#endif
detailWorld = modelMatrix * detailWorld;
vDetailWorldPos = detailWorld.xyz;
vDetailNormal = normal;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vDetailWorldPos;
varying vec3 vDetailNormal;
uniform vec2 uDetailScale;
uniform float uDetailVariation;
uniform vec3 uHeightHaze;`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 detailAxis = abs( vDetailNormal );
vec2 detailUv = detailAxis.y > 0.5
  ? vDetailWorldPos.xz * uDetailScale.x
  : ( detailAxis.x > 0.5 ? vDetailWorldPos.zy : vDetailWorldPos.xy ) * uDetailScale;
vec4 detailData = vec4( 0.0, 1.0, 0.0, 1.0 );
#ifdef USE_ROUGHNESSMAP
  detailData = texture2D( roughnessMap, detailUv );
#endif
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, detailUv );
  // Per-tile brightness variation so window bands and glass panes are not perfectly uniform.
  float detailHash = fract( sin( dot( floor( detailUv ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
  sampledDiffuseColor.rgb *= mix( 1.0, 1.0 + ( detailHash * 2.0 - 1.0 ) * uDetailVariation, detailData.r );
  diffuseColor *= sampledDiffuseColor;
#endif`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * detailData.g;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * detailData.b;')
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
#ifdef USE_FOG
  // Height haze: everything far below the rooftops sinks into the fog colour, which is what
  // makes the drop to street level read as a long way down.
  float heightHaze = ( 1.0 - smoothstep( uHeightHaze.x, uHeightHaze.y, vDetailWorldPos.y ) ) * uHeightHaze.z;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, heightHaze );
#endif`,
      );
  };
  // Every patched material shares the same shader source; only uniform values differ.
  material.customProgramCacheKey = () => 'world-space-detail-v2';
}

export class Materials {
  /** Procedural sky panorama used as the environment map of every surface material. */
  readonly environmentMap: THREE.Texture;
  private readonly byKind = new Map<SurfaceKind, THREE.MeshStandardMaterial>();
  private readonly textures: THREE.Texture[] = [];

  constructor() {
    if (typeof document === 'undefined') {
      throw new Error('Materials can only be constructed in a browser (needs a 2D canvas).');
    }

    const env = new THREE.CanvasTexture(drawEnvironment());
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.colorSpace = THREE.SRGBColorSpace;
    env.needsUpdate = true;
    this.environmentMap = env;
    this.textures.push(env);

    for (const kind of SURFACE_KINDS) {
      const spec = SPECS[kind];
      const pair = spec.draw();
      const map = this.detailTexture(pair.map, THREE.SRGBColorSpace);
      const dataMap = this.detailTexture(pair.data, THREE.NoColorSpace);

      const material = new THREE.MeshStandardMaterial({
        name: `surface:${kind}`,
        color: spec.color,
        map,
        roughnessMap: dataMap,
        metalnessMap: dataMap,
        // The data map carries absolute roughness / metalness values.
        roughness: 1,
        metalness: 1,
        envMap: env,
        envMapIntensity: spec.envMapIntensity,
      });
      if (spec.emissive !== undefined) {
        material.emissive.setHex(spec.emissive);
        material.emissiveIntensity = spec.emissiveIntensity ?? 1;
      }
      applyWorldSpaceDetail(material, spec.tile, spec.variation);
      this.byKind.set(kind, material);
    }
  }

  /** The shared material for a surface kind. Do not dispose it yourself - call `dispose()` on this object. */
  get(kind: SurfaceKind): THREE.MeshStandardMaterial {
    const material = this.byKind.get(kind);
    if (!material) throw new Error(`No material for surface kind "${kind}"`);
    return material;
  }

  dispose(): void {
    for (const material of this.byKind.values()) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.byKind.clear();
    this.textures.length = 0;
    if (shared === this) shared = null;
  }

  private detailTexture(canvas: HTMLCanvasElement, colorSpace: THREE.ColorSpace): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = colorSpace;
    texture.anisotropy = 16;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    this.textures.push(texture);
    return texture;
  }
}

let shared: Materials | null = null;

/** Lazily created singleton so Level and CityGenerator draw with the same materials. */
export function getSharedMaterials(): Materials {
  if (!shared) shared = new Materials();
  return shared;
}
