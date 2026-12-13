/**
 * ROOFTOP FLOW - shared surface library.
 *
 * Every surface in the game is one of eleven `MaterialKey` looks plus three
 * background-city looks. All of them are `MeshStandardMaterial`s created once
 * here and shared by every mesh, so the whole world stays inside a handful of
 * draw calls.
 *
 * All surface detail is generated procedurally into small power-of-two canvases
 * (128-512 px) at construction time - there are no external image assets:
 *
 *   - louvre / slat pattern ... red cabinet vent faces (`redDark`) and the
 *                               AC / grille metalwork (`darkMetal`)
 *   - fine speckled noise .... the concrete roof deck, parapets and structure
 *   - horizontal banding ..... glass curtain walls, in a soft play-area variant
 *                               and a much higher-contrast background-city one
 *                               (gentle banding mips away to a flat prism by
 *                               150 m, so the skyline needs near-black floor
 *                               lines against near-white slabs to read)
 *   - square grid ............ the black rubber grate mats
 *
 * UV convention: `Level.ts` writes **world-space UVs in metres** onto the merged
 * level geometry, so a texture's `repeat` here is `1 / tileSizeInMetres` and the
 * same material reads at exactly the same physical scale on a 2 m cabinet and a
 * 40 m facade. `CityGenerator.ts` bakes storey-counted UVs straight into its
 * instanced box geometry and therefore uses `repeat = 1`.
 */

import * as THREE from 'three';
import { clamp, lerp, makeRng } from '../core/MathUtils.ts';
import type { MaterialKey } from '../core/Types.ts';

/* ------------------------------------------------------------------ */
/* Palette (SPEC section 1)                                            */
/* ------------------------------------------------------------------ */

const PALETTE: Record<MaterialKey, number> = {
  roof: 0xf7f9f9,
  roofEdge: 0xedf0f1,
  concrete: 0xdce1e4,
  wall: 0xeef1f3,
  glass: 0x7fa9ce,
  metal: 0xd6dadd,
  darkMetal: 0x4a5258,
  red: 0xc8161c,
  redDark: 0x8e1116,
  rubber: 0x2b2f33,
  sign: 0xf6f3ee,
};

/** Background city. Accent panels are orange so red stays "runner vision" only. */
const CITY_WHITE = 0xf2f5f6;
const CITY_GLASS = 0x7ba6c9;
const CITY_ACCENT = 0xe2591f;

/** Deterministic texture noise - screenshots must be reproducible. */
const TEXTURE_SEED = 0x51a7b3;

/* ------------------------------------------------------------------ */
/* Tiny procedural-noise kit                                           */
/* ------------------------------------------------------------------ */

/** A seamlessly tiling n*n value-noise lattice in 0..1. */
function makeLattice(n: number, rng: () => number): Float32Array {
  const a = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = rng();
  return a;
}

/** Smooth bilinear lattice sample; x/y are 0..1 and wrap, so the result tiles. */
function sampleLattice(a: Float32Array, n: number, x: number, y: number): number {
  const fx = x * n;
  const fy = y * n;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  // smoothstep the interpolant so the lattice grid itself never shows through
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

interface NoiseOctave {
  lat: Float32Array;
  n: number;
  amp: number;
}

/** Normalised fBm over the given tiling octaves. Returns 0..1. */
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
/* Canvas helpers                                                      */
/* ------------------------------------------------------------------ */

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d');
  if (ctx === null) throw new Error('Materials: 2D canvas context unavailable');
  return ctx;
}

/** Write a greyscale field (values 0..255, row-major, row 0 = top) to a canvas. */
function greyCanvas(size: number, values: Float32Array): HTMLCanvasElement {
  const c = createCanvas(size, size);
  const ctx = ctx2d(c);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0, p = 0; i < values.length; i++, p += 4) {
    const v = clamp(Math.round(values[i]), 0, 255);
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Tangent-space normal map from a height field (row 0 = top = v == 1, which is
 * why the green channel takes +d/drow). Central differences, wrapping.
 */
function normalCanvas(size: number, height: Float32Array, strength: number): HTMLCanvasElement {
  const c = createCanvas(size, size);
  const ctx = ctx2d(c);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x: number, y: number): number =>
    height[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const p = (y * size + x) * 4;
      d[p] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[p + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      d[p + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Keep a small flat patch in the bottom-left corner of a facade texture. The
 * instanced city maps the top/bottom faces of its boxes here so roofs read as
 * plain decks instead of smeared window banding.
 */
function stampFlatCorner(ctx: CanvasRenderingContext2D, size: number, value: number): void {
  const n = Math.max(8, size >> 4);
  ctx.fillStyle = `rgb(${value},${value},${value})`;
  ctx.fillRect(0, size - n, n, n);
}

/* ------------------------------------------------------------------ */
/* Pattern generators                                                  */
/* ------------------------------------------------------------------ */

/** Fine speckled noise: the concrete roof deck, parapets, structure. */
function makeSpeckleCanvas(
  size: number,
  rng: () => number,
  base: number,
  coarse: number,
  fine: number,
): HTMLCanvasElement {
  const oct = makeOctaves(rng, [4, 8, 16, 32], 0.55);
  const v = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const blotch = fbm(oct, x / size, y / size) - 0.5;
      const grain = rng() - 0.5;
      v[y * size + x] = base + blotch * 2 * coarse + grain * 2 * fine;
    }
  }
  return greyCanvas(size, v);
}

/**
 * Horizontal louvre slats. Grey-scale so it tints whatever base colour it is
 * multiplied by: the slat faces stay near white, only the gaps between them go
 * dark, which keeps the red cabinet red and the grille metal readable.
 */
function louvreHeight(size: number, slats: number): Float32Array {
  const h = new Float32Array(size * size);
  const period = size / slats;
  for (let y = 0; y < size; y++) {
    // 0 at the top of a slat, 1 at its bottom lip
    const t = (y % period) / period;
    // slat face tilts outwards, then drops into the gap
    const profile = t < 0.78 ? 1 - t / 0.78 : -0.85;
    for (let x = 0; x < size; x++) {
      // faint vertical stiffeners every half tile
      const stiff = Math.abs(((x / size) * 2) % 1 - 0.5) > 0.482 ? -0.35 : 0;
      h[y * size + x] = profile + stiff;
    }
  }
  return h;
}

function makeLouvreCanvas(size: number, slats: number): HTMLCanvasElement {
  const period = size / slats;
  const v = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const t = (y % period) / period;
    // bright slat face falling away into a hard shadow gap at the bottom
    const face = t < 0.78 ? lerp(252, 206, t / 0.78) : lerp(96, 150, (t - 0.78) / 0.22);
    for (let x = 0; x < size; x++) {
      const stiff = Math.abs(((x / size) * 2) % 1 - 0.5) > 0.482 ? 0.78 : 1;
      v[y * size + x] = face * stiff;
    }
  }
  return greyCanvas(size, v);
}

/** Raised square cells: the black rubber grate mats from the reference. */
function grateHeight(size: number, cells: number): Float32Array {
  const h = new Float32Array(size * size);
  const period = size / cells;
  for (let y = 0; y < size; y++) {
    const ty = Math.abs(((y % period) / period) - 0.5) * 2; // 0 centre .. 1 edge
    for (let x = 0; x < size; x++) {
      const tx = Math.abs(((x % period) / period) - 0.5) * 2;
      const e = Math.max(tx, ty);
      // flat-topped cell with a chamfered rim and a deep groove between cells
      h[y * size + x] = e < 0.62 ? 1 : e > 0.84 ? 0 : 1 - (e - 0.62) / 0.22;
    }
  }
  return h;
}

function makeGrateCanvas(size: number, cells: number): HTMLCanvasElement {
  const period = size / cells;
  const v = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = ((y % period) / period) - 0.5;
    for (let x = 0; x < size; x++) {
      const fx = ((x % period) / period) - 0.5;
      const e = Math.max(Math.abs(fx), Math.abs(fy)) * 2;
      if (e < 0.62) {
        // cell top catches the sky; the upper-left corner a little more
        v[y * size + x] = 198 + (-fx - fy) * 48;
      } else if (e > 0.84) {
        v[y * size + x] = 44;
      } else {
        v[y * size + x] = lerp(176, 58, (e - 0.62) / 0.22);
      }
    }
  }
  return greyCanvas(size, v);
}

/** One storey of a white curtain wall: floor line, spandrel, faint mullions. */
function makeFacadeCanvas(size: number, rng: () => number): HTMLCanvasElement {
  const v = new Float32Array(size * size);
  const oct = makeOctaves(rng, [8, 24], 0.5);
  for (let y = 0; y < size; y++) {
    const fv = 1 - y / size; // 0 at the bottom of the storey, 1 at the top
    let band: number;
    if (fv > 0.34) band = lerp(250, 244, (fv - 0.34) / 0.66); // wall above the sill
    else if (fv > 0.12) band = 232; // spandrel / window head
    else if (fv > 0.07) band = 196; // floor-slab shadow line
    else band = 246;
    for (let x = 0; x < size; x++) {
      const mull = Math.abs(((x / size) * 4) % 1 - 0.5) > 0.47 ? 0.93 : 1;
      v[y * size + x] = band * mull + (fbm(oct, x / size, y / size) - 0.5) * 5;
    }
  }
  const c = greyCanvas(size, v);
  stampFlatCorner(ctx2d(c), size, 247);
  return c;
}

/**
 * One storey of glass curtain wall: strong horizontal floor banding, vertical
 * mullions and a soft sky-reflection gradient down each pane.
 */
function makeGlassBandCanvas(size: number, rng: () => number): HTMLCanvasElement {
  const v = new Float32Array(size * size);
  const oct = makeOctaves(rng, [6, 20], 0.5);
  for (let y = 0; y < size; y++) {
    const fv = 1 - y / size;
    let band: number;
    if (fv > 0.3) band = lerp(252, 226, (fv - 0.3) / 0.7); // pane, brighter at the sill
    else if (fv > 0.14) band = 168; // spandrel panel
    else if (fv > 0.08) band = 118; // slab shadow
    else band = 214;
    for (let x = 0; x < size; x++) {
      const mull = Math.abs(((x / size) * 2) % 1 - 0.5) > 0.465 ? 0.7 : 1;
      v[y * size + x] = band * mull + (fbm(oct, x / size, y / size) - 0.5) * 8;
    }
  }
  const c = greyCanvas(size, v);
  stampFlatCorner(ctx2d(c), size, 206);
  return c;
}

/**
 * One storey of a BACKGROUND-CITY curtain wall. Much higher contrast than the
 * play-area version: at 150-600 m a gentle 250-vs-226 band averages away to a
 * flat prism in the mip chain, so the floor lines have to be nearly black
 * against nearly white to survive. This is what gives the skyline the
 * horizontal floor banding the reference lives on.
 *
 *   fv = 1 at the top of the storey, 0 at its bottom.
 */
function makeCityGlassCanvas(size: number, rng: () => number): HTMLCanvasElement {
  const v = new Float32Array(size * size);
  const oct = makeOctaves(rng, [6, 20], 0.5);
  for (let y = 0; y < size; y++) {
    const fv = 1 - y / size;
    let band: number;
    let pane: boolean;
    if (fv > 0.88) {
      band = 244; // slab / spandrel face catching the sun
      pane = false;
    } else if (fv > 0.8) {
      band = 162; // underside of the slab
      pane = false;
    } else if (fv > 0.2) {
      band = lerp(96, 148, (fv - 0.2) / 0.6); // glass pane, darker toward its head
      pane = true;
    } else if (fv > 0.11) {
      band = 54; // deep shadow at the window head
      pane = false;
    } else {
      band = 232; // sill band
      pane = false;
    }
    for (let x = 0; x < size; x++) {
      // Bright vertical mullions standing proud of the dark glass.
      const m = Math.abs((((x / size) * 3) % 1) - 0.5);
      const mull = pane && m > 0.44 ? 2.1 : 1;
      v[y * size + x] = clamp(band * mull, 0, 255) + (fbm(oct, x / size, y / size) - 0.5) * 9;
    }
  }
  const c = greyCanvas(size, v);
  stampFlatCorner(ctx2d(c), size, 226);
  return c;
}

/**
 * One storey of a background-city concrete facade: bright precast wall with a
 * dark punched window strip, again at high contrast so it reads at distance.
 */
function makeCityFacadeCanvas(size: number, rng: () => number): HTMLCanvasElement {
  const v = new Float32Array(size * size);
  const oct = makeOctaves(rng, [8, 24], 0.5);
  for (let y = 0; y < size; y++) {
    const fv = 1 - y / size;
    const window_ = fv > 0.24 && fv < 0.68;
    for (let x = 0; x < size; x++) {
      let value: number;
      if (window_) {
        // Dark glazing between bright piers.
        const pier = Math.abs((((x / size) * 4) % 1) - 0.5) > 0.3;
        value = pier ? 246 : lerp(78, 122, (fv - 0.24) / 0.44);
      } else if (fv > 0.68 && fv < 0.74) {
        value = 176; // shadow under the window head
      } else {
        value = 250;
      }
      v[y * size + x] = value + (fbm(oct, x / size, y / size) - 0.5) * 6;
    }
  }
  const c = greyCanvas(size, v);
  stampFlatCorner(ctx2d(c), size, 248);
  return c;
}

/** Light brushed metal: fine vertical streaks for ducts and AC casings. */
function makeBrushedCanvas(size: number, rng: () => number): HTMLCanvasElement {
  const streak = new Float32Array(size);
  for (let x = 0; x < size; x++) streak[x] = rng();
  const oct = makeOctaves(rng, [8], 1);
  const v = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = (streak[x] + streak[(x + 1) % size]) * 0.5 - 0.5;
      v[y * size + x] = 243 + s * 18 + (fbm(oct, x / size, y / size) - 0.5) * 10;
    }
  }
  return greyCanvas(size, v);
}

/* ------------------------------------------------------------------ */
/* Material library                                                    */
/* ------------------------------------------------------------------ */

export class MaterialLibrary {
  private readonly materials = new Map<MaterialKey, THREE.MeshStandardMaterial>();
  private readonly textures: THREE.Texture[] = [];
  private readonly extras: THREE.MeshStandardMaterial[] = [];
  private readonly white: THREE.MeshStandardMaterial;
  private readonly glassCity: THREE.MeshStandardMaterial;
  private readonly accent: THREE.MeshStandardMaterial;
  private disposed = false;

  constructor(renderer: THREE.WebGLRenderer, envMap: THREE.Texture | null) {
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const rng = makeRng(TEXTURE_SEED);

    /* --- canvases, generated exactly once -------------------------- */
    const speckle = makeSpeckleCanvas(256, rng, 250, 4.5, 5.5);
    const speckleRough = makeSpeckleCanvas(256, rng, 232, 20, 9);
    const louvre = makeLouvreCanvas(128, 8);
    const louvreNrm = normalCanvas(128, louvreHeight(128, 8), 1.6);
    const grate = makeGrateCanvas(128, 8);
    const grateNrm = normalCanvas(128, grateHeight(128, 8), 2.4);
    const facade = makeFacadeCanvas(256, rng);
    const glassBand = makeGlassBandCanvas(256, rng);
    const cityFacade = makeCityFacadeCanvas(256, rng);
    const cityGlassBand = makeCityGlassCanvas(256, rng);
    const brushed = makeBrushedCanvas(128, rng);

    /** Texture at a given physical tile size, in metres (see UV convention). */
    const tiled = (
      canvas: HTMLCanvasElement,
      metresX: number,
      metresY: number,
      srgb: boolean,
    ): THREE.CanvasTexture => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / metresX, 1 / metresY);
      t.anisotropy = aniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      this.textures.push(t);
      return t;
    };

    const make = (
      key: MaterialKey,
      params: THREE.MeshStandardMaterialParameters,
      envIntensity: number,
    ): THREE.MeshStandardMaterial => {
      const m = new THREE.MeshStandardMaterial({ color: PALETTE[key], ...params });
      m.name = `rf-${key}`;
      m.envMapIntensity = envIntensity;
      if (envMap !== null) m.envMap = envMap;
      this.materials.set(key, m);
      return m;
    };

    /* --- play-area surfaces ---------------------------------------- */

    // Roof deck: high albedo + high roughness so sunlight blows it out. The
    // env-map term is deliberately SMALL - it is the same in sun and in shade,
    // so a big one would quietly refill the shadows and flatten the deck again.
    // What tints the shade blue is the sky-coloured hemisphere light plus this
    // small, very blue slice of the sky env map.
    make(
      'roof',
      {
        roughness: 0.92,
        metalness: 0,
        map: tiled(speckle, 3.0, 3.0, true),
        roughnessMap: tiled(speckleRough, 7.0, 7.0, false),
      },
      0.1,
    );

    make(
      'roofEdge',
      {
        roughness: 0.88,
        metalness: 0,
        map: tiled(speckle, 1.5, 1.5, true),
      },
      0.1,
    );

    make(
      'concrete',
      {
        roughness: 0.95,
        metalness: 0,
        map: tiled(speckle, 2.2, 2.2, true),
        roughnessMap: tiled(speckleRough, 4.5, 4.5, false),
      },
      0.09,
    );

    make(
      'wall',
      {
        roughness: 0.74,
        metalness: 0.03,
        map: tiled(facade, 3.6, 3.6, true),
      },
      0.12,
    );

    // Blue glass, not a mirror: at metalness 0.85 the base colour is gone and
    // the pane just returns whatever the sky is, which read as white. Dropping
    // it lets the blue tint and the floor banding through under the reflection.
    const glass = make(
      'glass',
      {
        roughness: 0.11,
        metalness: 0.5,
        map: tiled(glassBand, 3.6, 3.6, true),
      },
      1.0,
    );
    glass.dithering = true;

    make(
      'metal',
      {
        roughness: 0.35,
        metalness: 0.6,
        map: tiled(brushed, 1.2, 1.2, true),
      },
      0.7,
    );

    // Grilles and frames: the louvre slats live here and on `redDark`.
    make(
      'darkMetal',
      {
        roughness: 0.45,
        metalness: 0.7,
        map: tiled(louvre, 0.62, 0.62, true),
        normalMap: tiled(louvreNrm, 0.62, 0.62, false),
        normalScale: new THREE.Vector2(0.7, 0.7),
      },
      0.5,
    );

    // Signal red is runner vision: big, clean, flat painted panels. Only a very
    // faint roughness break-up so it never reads as noisy.
    make(
      'red',
      {
        roughness: 0.45,
        metalness: 0.05,
        roughnessMap: tiled(speckleRough, 2.4, 2.4, false),
      },
      0.2,
    );

    make(
      'redDark',
      {
        roughness: 0.5,
        metalness: 0.08,
        map: tiled(louvre, 0.46, 0.46, true),
        normalMap: tiled(louvreNrm, 0.46, 0.46, false),
        normalScale: new THREE.Vector2(0.85, 0.85),
      },
      0.18,
    );

    make(
      'rubber',
      {
        roughness: 0.98,
        metalness: 0,
        map: tiled(grate, 0.44, 0.44, true),
        normalMap: tiled(grateNrm, 0.44, 0.44, false),
        normalScale: new THREE.Vector2(1.0, 1.0),
      },
      0.1,
    );

    make(
      'sign',
      {
        roughness: 0.55,
        metalness: 0.05,
        roughnessMap: tiled(speckleRough, 1.4, 1.4, false),
      },
      0.2,
    );

    /* --- background city ------------------------------------------- */
    // The city bakes its UVs into the instanced boxes, so repeat stays 1.

    const plain = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      this.textures.push(t);
      return t;
    };

    // `vertexColors` on the city materials is what lets CityGenerator give every
    // tower its own value and tint through InstancedMesh.setColorAt - without
    // it three.js writes vColor in the vertex shader and then never reads it.
    this.white = new THREE.MeshStandardMaterial({
      color: CITY_WHITE,
      roughness: 0.82,
      metalness: 0.02,
      map: plain(cityFacade, true),
      vertexColors: true,
    });
    this.white.name = 'rf-cityWhite';
    this.white.envMapIntensity = 0.13;

    this.glassCity = new THREE.MeshStandardMaterial({
      color: CITY_GLASS,
      roughness: 0.2,
      metalness: 0.42,
      map: plain(cityGlassBand, true),
      vertexColors: true,
    });
    this.glassCity.name = 'rf-cityGlass';
    this.glassCity.envMapIntensity = 0.95;
    this.glassCity.dithering = true;

    this.accent = new THREE.MeshStandardMaterial({
      color: CITY_ACCENT,
      roughness: 0.62,
      metalness: 0.04,
    });
    this.accent.name = 'rf-cityAccent';
    this.accent.envMapIntensity = 0.2;

    if (envMap !== null) {
      this.white.envMap = envMap;
      this.glassCity.envMap = envMap;
      this.accent.envMap = envMap;
    }
    this.extras.push(this.white, this.glassCity, this.accent);
  }

  get(key: MaterialKey): THREE.Material {
    const m = this.materials.get(key);
    if (m === undefined) throw new Error(`MaterialLibrary: unknown material key "${key}"`);
    return m;
  }

  /** Material used for the instanced background city. */
  get cityWhite(): THREE.Material {
    return this.white;
  }

  get cityGlass(): THREE.Material {
    return this.glassCity;
  }

  get cityAccent(): THREE.Material {
    return this.accent;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    for (let i = 0; i < this.extras.length; i++) this.extras[i].dispose();
    this.extras.length = 0;
    for (let i = 0; i < this.textures.length; i++) this.textures[i].dispose();
    this.textures.length = 0;
  }
}
