/**
 * Shared materials and procedural (canvas-generated) textures.
 *
 * UV CONVENTION (important): all level and city geometry is generated with UVs in
 * WORLD METRES. Vertical faces: u = horizontal distance along the face (m), v = world Y (m).
 * Horizontal faces: u = world X (m), v = world Z (m). Each material therefore sets its
 * texture.repeat so one texture tile covers a sensible real-world size
 * (e.g. facades: one tile = one floor of 3.6 m tall).
 *
 * How the textures are made
 * - Every texture is painted in "metres" into Float32 planes (anti-aliased axis-aligned
 *   rectangles, tileable value noise, grain), then uploaded once as a CanvasTexture.
 *   The same painting code therefore produces equivalent results at 1024 / 512 / 256 px.
 * - Colour maps are sRGB. Normal maps are generated from painted height fields. "RM" maps
 *   pack R = window-glass mask, G = roughness, B = metalness (the channels three.js reads).
 * - Textures are generated lazily on first use and shared between materials where possible
 *   (trim + concrete share one concrete detail set, all painted metals share one paint map).
 *
 * Shader extension
 *   Roof, concrete, street and facade materials get a small onBeforeCompile patch:
 *   - a world-scale tonal variation (from a shared tileable noise texture) that hides tiling;
 *   - on the street, which fills the view when looking down from a roof, the colour map is
 *     read at offsets that drift with a world-space noise, so its 16 m tile never repeats
 *     visibly;
 *   - per window pane variation on facades (tint, blinds, curtains; glass panels get a slight
 *     random tilt and roughness change, so curtain-wall reflections break up like real glass).
 *   Per-pane effects fade out when a pane becomes smaller than a few pixels (no shimmer).
 */
import * as THREE from 'three';
import type { GraphicsQuality } from '../game/Settings';

export type MaterialKey =
  /** White concrete roof floor (top faces of playable buildings and platforms). */
  | 'roof'
  /** Bright white painted concrete: parapets, ledges, copings, rooftop structure walls. */
  | 'trim'
  /** Light grey concrete: plinths, bases, pads, kerbs. */
  | 'concrete'
  /** White office facade with dark-blue horizontal window bands (floor = 3.6 m). */
  | 'facadeWhite'
  /** Blue reflective glass curtain wall with thin light mullions. */
  | 'facadeGlass'
  /** Grey-white concrete facade with punched windows. */
  | 'facadeConcrete'
  /** Runner-vision red, matte painted metal: traversal objects. */
  | 'red'
  /** Brighter, faintly emissive red: finish gate, arrows, key markers. */
  | 'redGlow'
  /** Light grey painted metal: AC units, duct casings, railings. */
  | 'metal'
  /** Dark graphite metal: vents, beams, pipe brackets, antennas. */
  | 'darkMetal'
  /** Glass panels on roofs (skylights, balustrades). */
  | 'glass'
  /** Warm orange accent used sparingly (awnings, signage, cranes). */
  | 'accent'
  /** Dark metal floor grate. */
  | 'grate'
  /** Street level far below (asphalt / pavement). */
  | 'street'
  /**
   * Instanced background props (CityGenerator): neutral white paint whose albedo comes
   * entirely from the per-instance colour (instanceColor), so one material serves AC units,
   * tanks, masts, stair houses and cranes in a single draw call per instanced mesh.
   */
  | 'prop';

/** Storey height used by every facade texture (v = world Y, floors start at street level). */
export const FLOOR_HEIGHT = 3.6;

/**
 * Horizontal repeat module (m) of each facade texture: window pane / bay width.
 * Facade widths that are multiples of this end cleanly on a mullion.
 */
export const FACADE_MODULE = {
  facadeWhite: 1.8,
  facadeGlass: 1.5,
  facadeConcrete: 2.4,
} as const;

/** Main texture edge length (px) per quality preset. */
const TEXTURE_SIZE: Record<GraphicsQuality, number> = { high: 1024, medium: 512, low: 256 };
const ANISOTROPY = 8; // three.js clamps this to the GPU maximum
const NOISE_SIZE = 256; // shared tileable noise used by the shader patch

// ---------------------------------------------------------------------------------------------
// Tunable surface colours (sRGB 0..1 inside textures, hex for material colours).
// ---------------------------------------------------------------------------------------------

/** Dark blue-grey window glass of the white and concrete facades. */
const WINDOW_GLASS: RGB = [0.235, 0.265, 0.315];
/** Light aluminium of frames and mullions. */
const FRAME_ALU: RGB = [0.78, 0.8, 0.82];
/**
 * Roughness and metalness of the curtain-wall aluminium (transoms and mullion caps). Brushed
 * rather than polished: a sunlit transom spans the whole facade, and a mirror-like finish
 * makes it a bright bar that the optional bloom turns into a glowing stripe.
 */
const CURTAIN_FRAME_RM = [0.45, 0.55] as const;
/** Reflective blue curtain-wall glass (mostly tints the reflection, metalness ~0.85). */
const CURTAIN_GLASS: RGB = [0.35, 0.5, 0.63];
/** Opaque spandrel glass between floors of the curtain wall. */
const SPANDREL_GLASS: RGB = [0.36, 0.45, 0.54];

type RGB = readonly [number, number, number];
type Plane = Float32Array;

// ---------------------------------------------------------------------------------------------
// Deterministic helpers
// ---------------------------------------------------------------------------------------------

/** Small fast seeded PRNG (mulberry32): returns values in [0, 1). Shared by the world modules. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Tileable fractal value noise in [0, 1] (mean 0.5), w×h pixels. The first octave has
 * cx×cy lattice cells across the tile; each octave doubles the cell count.
 */
export function fbm(w: number, h: number, cx: number, cy: number, octaves: number, rand: () => number): Plane {
  const out = new Float32Array(w * h);
  const x0 = new Int32Array(w);
  const x1 = new Int32Array(w);
  const sx = new Float32Array(w);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const nx = cx << o;
    const ny = cy << o;
    const lattice = new Float32Array(nx * ny);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
    for (let x = 0; x < w; x++) {
      const f = ((x + 0.5) / w) * nx;
      const i0 = Math.floor(f);
      const t = f - i0;
      x0[x] = i0 % nx;
      x1[x] = (i0 + 1) % nx;
      sx[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < h; y++) {
      const f = ((y + 0.5) / h) * ny;
      const j0 = Math.floor(f);
      const t = f - j0;
      const sy = t * t * (3 - 2 * t);
      const r0 = (j0 % ny) * nx;
      const r1 = ((j0 + 1) % ny) * nx;
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const a = lattice[r0 + x0[x]];
        const b = lattice[r0 + x1[x]];
        const c = lattice[r1 + x0[x]];
        const d = lattice[r1 + x1[x]];
        const top = a + (b - a) * sx[x];
        const bottom = c + (d - c) * sx[x];
        out[row + x] += (top + (bottom - top) * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/**
 * Paints into Float32 planes using metre coordinates (u right, v up) on a tileable texture
 * of tileU × tileV metres and w × h pixels. Rectangles are box-filtered (exact pixel
 * coverage), so thin lines stay correct at every resolution, and they wrap at the edges.
 */
class Painter {
  readonly ppmU: number;
  readonly ppmV: number;

  constructor(
    readonly tileU: number,
    readonly tileV: number,
    readonly w: number,
    readonly h: number,
  ) {
    this.ppmU = w / tileU;
    this.ppmV = h / tileV;
  }

  plane(fill: number): Plane {
    return new Float32Array(this.w * this.h).fill(fill);
  }

  /** Calls fn(index, coverage) for every pixel touched by the rectangle (metres). */
  private cover(u0: number, v0: number, u1: number, v1: number, fn: (i: number, c: number) => void): void {
    const x0 = u0 * this.ppmU;
    const x1 = u1 * this.ppmU;
    const y0 = (this.tileV - v1) * this.ppmV; // canvas rows grow downwards, v grows upwards
    const y1 = (this.tileV - v0) * this.ppmV;
    const ix0 = Math.floor(x0);
    const ix1 = Math.ceil(x1);
    const iy0 = Math.floor(y0);
    const iy1 = Math.ceil(y1);
    const { w, h } = this;
    for (let iy = iy0; iy < iy1; iy++) {
      const cy = Math.min(iy + 1, y1) - Math.max(iy, y0);
      if (cy <= 0) continue;
      const row = (((iy % h) + h) % h) * w;
      for (let ix = ix0; ix < ix1; ix++) {
        const cx = Math.min(ix + 1, x1) - Math.max(ix, x0);
        if (cx <= 0) continue;
        fn(row + (((ix % w) + w) % w), cx * cy);
      }
    }
  }

  /** Blend planes toward `values` (one value per plane) inside the rectangle. */
  fill(planes: Plane[], values: readonly number[], u0: number, v0: number, u1: number, v1: number, alpha = 1): void {
    this.cover(u0, v0, u1, v1, (i, c) => {
      const a = c * alpha;
      for (let k = 0; k < planes.length; k++) planes[k][i] += (values[k] - planes[k][i]) * a;
    });
  }

  /** Multiply planes by `factor` inside the rectangle. */
  mul(planes: Plane[], factor: number, u0: number, v0: number, u1: number, v1: number, alpha = 1): void {
    this.cover(u0, v0, u1, v1, (i, c) => {
      const f = 1 + (factor - 1) * c * alpha;
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
    });
  }

  /** Add `delta` to one plane inside the rectangle (used for height fields). */
  add(p: Plane, delta: number, u0: number, v0: number, u1: number, v1: number): void {
    this.cover(u0, v0, u1, v1, (i, c) => {
      p[i] += delta * c;
    });
  }

  /**
   * Multiply planes by fn(fu, fv) where fu, fv run 0..1 across the rectangle (fv = 0 at the
   * bottom). Used for soft gradients such as the shadow under a window head.
   */
  gradient(planes: Plane[], u0: number, v0: number, u1: number, v1: number, fn: (fu: number, fv: number) => number): void {
    this.cover(u0, v0, u1, v1, (i, c) => {
      const x = i % this.w;
      const y = (i - x) / this.w;
      let u = (x + 0.5) / this.ppmU;
      let v = this.tileV - (y + 0.5) / this.ppmV;
      // undo wrap-around so fu/fv are continuous across the tile edge
      while (u < u0) u += this.tileU;
      while (u > u1) u -= this.tileU;
      while (v < v0) v += this.tileV;
      while (v > v1) v -= this.tileV;
      const fu = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
      const fv = Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
      const f = 1 + (fn(fu, fv) - 1) * c;
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
    });
  }

  /** Multiply planes by 1 ± amount using tileable fbm noise. */
  noise(planes: Plane[], amount: number, cellsU: number, octaves: number, rand: () => number): void {
    const cellsV = Math.max(1, Math.round((cellsU * this.tileV) / this.tileU));
    const n = fbm(this.w, this.h, cellsU, cellsV, octaves, rand);
    for (let i = 0; i < n.length; i++) {
      const f = 1 + (n[i] - 0.5) * 2 * amount;
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
    }
  }

  /** Per-pixel multiplicative grain (same random value on every plane → neutral grain). */
  grain(planes: Plane[], amount: number, rand: () => number): void {
    const n = this.w * this.h;
    for (let i = 0; i < n; i++) {
      const f = 1 + (rand() - 0.5) * 2 * amount;
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
    }
  }

  /** Sparse single-pixel specks (pores, aggregate) multiplying the planes by `factor`. */
  specks(planes: Plane[], density: number, factor: number, rand: () => number, heights?: Plane, depth = 0): void {
    const n = this.w * this.h;
    const count = Math.floor(n * density);
    for (let s = 0; s < count; s++) {
      const i = Math.floor(rand() * n);
      const f = 1 + (factor - 1) * (0.5 + rand() * 0.5);
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
      if (heights) heights[i] += depth;
    }
  }

  /** Soft round blotch (stain) with radius r metres; factor at the centre, 1 at the rim. */
  blotch(planes: Plane[], uc: number, vc: number, r: number, factor: number): void {
    this.cover(uc - r, vc - r, uc + r, vc + r, (i, c) => {
      const x = i % this.w;
      const y = (i - x) / this.w;
      let du = (x + 0.5) / this.ppmU - uc;
      let dv = this.tileV - (y + 0.5) / this.ppmV - vc;
      du -= Math.round(du / this.tileU) * this.tileU;
      dv -= Math.round(dv / this.tileV) * this.tileV;
      const d = Math.sqrt(du * du + dv * dv) / r;
      if (d >= 1) return;
      const t = 1 - d * d;
      const f = 1 + (factor - 1) * t * t * c;
      for (let k = 0; k < planes.length; k++) planes[k][i] *= f;
    });
  }
}

/** Separable [1 2 1] blur with wrap-around (softens height steps into small bevels). */
function blur(p: Plane, w: number, h: number): Plane {
  const tmp = new Float32Array(p.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      tmp[row + x] = (p[row + ((x + w - 1) % w)] + 2 * p[row + x] + p[row + ((x + 1) % w)]) * 0.25;
    }
  }
  const out = new Float32Array(p.length);
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w;
    const dn = ((y + 1) % h) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) out[row + x] = (tmp[up + x] + 2 * tmp[row + x] + tmp[dn + x]) * 0.25;
  }
  return out;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Materials: 2D canvas is not available');
  return { canvas, ctx };
}

/** Writes three planes (0..1) into a canvas as RGB bytes. */
function planesToCanvas(w: number, h: number, r: Plane, g: Plane, b: Plane): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0, j = 0; i < r.length; i++, j += 4) {
    d[j] = r[i] * 255 + 0.5; // Uint8ClampedArray clamps
    d[j + 1] = g[i] * 255 + 0.5;
    d[j + 2] = b[i] * 255 + 0.5;
    d[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Tangent-space normal map (OpenGL convention, +Y = +v) from a height field in metres.
 * Slopes are limited so painted steps become crisp bevels instead of sparkling edges.
 */
function normalCanvas(height: Plane, p: Painter, strength = 1): HTMLCanvasElement {
  const { w, h } = p;
  const hb = blur(height, w, h);
  const r = new Float32Array(w * h);
  const g = new Float32Array(w * h);
  const b = new Float32Array(w * h);
  const kx = p.ppmU * 0.5 * strength;
  const ky = p.ppmV * 0.5 * strength;
  const maxSlope = 1.6;
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w;
    const dn = ((y + 1) % h) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let dx = (hb[row + ((x + 1) % w)] - hb[row + ((x + w - 1) % w)]) * kx;
      let dy = (hb[up + x] - hb[dn + x]) * ky; // row above = larger v
      dx = Math.max(-maxSlope, Math.min(maxSlope, dx));
      dy = Math.max(-maxSlope, Math.min(maxSlope, dy));
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = row + x;
      r[i] = -dx * inv * 0.5 + 0.5;
      g[i] = -dy * inv * 0.5 + 0.5;
      b[i] = inv * 0.5 + 0.5;
    }
  }
  return planesToCanvas(w, h, r, g, b);
}

// ---------------------------------------------------------------------------------------------
// Texture painters. Each returns canvases plus the tile size in metres.
// ---------------------------------------------------------------------------------------------

interface TextureSet {
  tileU: number;
  tileV: number;
  map: HTMLCanvasElement;
  normal?: HTMLCanvasElement;
  normalStrength?: number;
  rm?: HTMLCanvasElement;
}

/** White roof: 2 m slabs with faint joints, per-slab tone, stains and fine grit (8 m tile). */
function paintRoof(S: number): TextureSet {
  const rand = rng(101);
  const P = new Painter(8, 8, S, S);
  const g = P.plane(0.93);
  const hgt = P.plane(0);
  // (whites sit on the tone-mapping shoulder, so variation has to be generous to stay visible)
  P.noise([g], 0.06, 3, 3, rand);
  P.noise([g], 0.03, 16, 2, rand);
  // tone difference per slab (pour / wear)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) P.mul([g], 1 + (rand() - 0.5) * 0.07, i * 2, j * 2, i * 2 + 2, j * 2 + 2);
  }
  // a few soft stains
  for (let s = 0; s < 10; s++) P.blotch([g], rand() * 8, rand() * 8, 0.3 + rand() * 1.1, 0.9 + rand() * 0.06);
  // joints every 2 m: thin dark sealant line + slightly darker surround
  for (let k = 0; k < 4; k++) {
    const c = k * 2;
    P.mul([g], 0.97, c - 0.035, 0, c + 0.035, 8);
    P.mul([g], 0.97, 0, c - 0.035, 8, c + 0.035);
    P.mul([g], 0.84, c - 0.006, 0, c + 0.006, 8);
    P.mul([g], 0.84, 0, c - 0.006, 8, c + 0.006);
    P.add(hgt, -0.004, c - 0.007, 0, c + 0.007, 8);
    P.add(hgt, -0.004, 0, c - 0.007, 8, c + 0.007);
  }
  P.grain([g], 0.03, rand);
  P.specks([g], 0.0025, 0.78, rand, hgt, -0.0008);
  // micro relief of the concrete surface
  const grit = fbm(S, S, 64, 64, 2, rand);
  for (let i = 0; i < hgt.length; i++) hgt[i] += (grit[i] - 0.5) * 0.0012;
  return { tileU: 8, tileV: 8, map: planesToCanvas(S, S, g, g, g), normal: normalCanvas(hgt, P, 0.6) };
}

/** Neutral concrete detail (multiplied by the material colour): mottling, pores (4 m tile). */
function paintConcrete(S: number): TextureSet {
  const rand = rng(202);
  const P = new Painter(4, 4, S, S);
  const g = P.plane(0.95);
  const hgt = P.plane(0);
  P.noise([g], 0.04, 3, 3, rand);
  P.noise([g], 0.025, 20, 2, rand);
  for (let s = 0; s < 6; s++) P.blotch([g], rand() * 4, rand() * 4, 0.2 + rand() * 0.6, 0.96);
  P.grain([g], 0.025, rand);
  P.specks([g], 0.003, 0.72, rand, hgt, -0.0015);
  const grit = fbm(S, S, 48, 48, 2, rand);
  for (let i = 0; i < hgt.length; i++) hgt[i] += (grit[i] - 0.5) * 0.0015;
  return { tileU: 4, tileV: 4, map: planesToCanvas(S, S, g, g, g), normal: normalCanvas(hgt, P, 0.5) };
}

/** Painted-metal detail: very soft mottling and fine grain (2 m tile). */
function paintPaint(S: number): TextureSet {
  const rand = rng(303);
  const P = new Painter(2, 2, S, S);
  const g = P.plane(0.97);
  P.noise([g], 0.03, 4, 3, rand);
  P.noise([g], 0.012, 24, 1, rand);
  P.grain([g], 0.012, rand);
  return { tileU: 2, tileV: 2, map: planesToCanvas(S, S, g, g, g) };
}

/**
 * White office facade (7.2 m × one 3.6 m floor): white spandrels, a continuous dark window
 * band 1.0–3.06 m with aluminium frames and mullions every 1.8 m, a light sill and a soft
 * shadow under the window head.
 */
function paintFacadeWhite(S: number): TextureSet {
  const rand = rng(404);
  const U = 7.2;
  const V = FLOOR_HEIGHT;
  const pane = FACADE_MODULE.facadeWhite;
  const P = new Painter(U, V, S, S / 2);
  const r = P.plane(0.925);
  const g = P.plane(0.93);
  const b = P.plane(0.935);
  const rgb = [r, g, b];
  const hgt = P.plane(0);
  const mask = P.plane(0);
  const rough = P.plane(0.7);
  const metal = P.plane(0);

  // painted panel surface
  P.noise(rgb, 0.025, 4, 3, rand);
  P.grain(rgb, 0.012, rand);
  // floor joint and a reveal in the lower spandrel, vertical panel joints every pane
  P.mul(rgb, 0.86, 0, -0.006, U, 0.006);
  P.add(hgt, -0.004, 0, -0.006, U, 0.006);
  P.mul(rgb, 0.92, 0, 0.46, U, 0.47);
  P.add(hgt, -0.003, 0, 0.46, U, 0.47);
  for (let k = 0; k < U / pane; k++) {
    const u = k * pane;
    P.mul(rgb, 0.93, u - 0.004, 0, u + 0.004, 0.94);
    P.mul(rgb, 0.93, u - 0.004, 3.07, u + 0.004, V);
  }
  // sill (protrudes) with its cast shadow below
  P.fill(rgb, [0.86, 0.87, 0.88], 0, 0.94, U, 1.0);
  P.add(hgt, 0.02, 0, 0.94, U, 1.0);
  P.fill([rough], [0.5], 0, 0.94, U, 1.0);
  P.gradient(rgb, 0, 0.86, U, 0.94, (_u, v) => 0.86 + 0.14 * (1 - v) * (1 - v));
  // window band: frames first, then glass panes between mullions
  P.fill(rgb, FRAME_ALU, 0, 1.0, U, 3.06);
  P.fill([rough, metal], [0.35, 0.6], 0, 1.0, U, 3.06);
  P.add(hgt, -0.015, 0, 1.0, U, 3.06);
  const m = 0.035; // half mullion width
  for (let k = 0; k < U / pane; k++) {
    const u0 = k * pane + m;
    const u1 = (k + 1) * pane - m;
    P.fill(rgb, WINDOW_GLASS, u0, 1.04, u1, 3.02);
    P.fill([rough, metal, mask], [0.07, 0, 1], u0, 1.04, u1, 3.02);
    P.add(hgt, -0.02, u0, 1.04, u1, 3.02);
  }
  // glass: brighter towards the bottom (ground bounce), dark head shadow under the spandrel
  P.gradient(rgb, 0, 1.04, U, 3.02, (_u, v) => 1.06 - 0.1 * v);
  P.gradient(rgb, 0, 2.7, U, 3.06, (_u, v) => 1 - 0.42 * v * v);
  // drip edge of the upper spandrel
  P.mul(rgb, 0.8, 0, 3.06, U, 3.08);
  P.gradient(rgb, 0, 3.08, U, 3.3, (_u, v) => 0.95 + 0.05 * v);
  return {
    tileU: U,
    tileV: V,
    map: planesToCanvas(P.w, P.h, r, g, b),
    normal: normalCanvas(hgt, P, 1),
    rm: planesToCanvas(P.w, P.h, mask, rough, metal),
  };
}

/** Blue curtain wall (6 m × 3.6 m): 1.5 m panels, light mullions, spandrel glass band. */
function paintFacadeGlass(S: number): TextureSet {
  const rand = rng(505);
  const U = 6;
  const V = FLOOR_HEIGHT;
  const pane = FACADE_MODULE.facadeGlass;
  const P = new Painter(U, V, S, Math.round(S * 0.6));
  const r = P.plane(CURTAIN_GLASS[0]);
  const g = P.plane(CURTAIN_GLASS[1]);
  const b = P.plane(CURTAIN_GLASS[2]);
  const rgb = [r, g, b];
  const hgt = P.plane(0);
  const mask = P.plane(1);
  const rough = P.plane(0.05);
  const metal = P.plane(0.85);
  // spandrel band at the slab edge
  P.fill(rgb, SPANDREL_GLASS, 0, 0, U, 0.85);
  P.fill([rough, metal, mask], [0.22, 0.55, 0.35], 0, 0, U, 0.85);
  P.noise(rgb, 0.03, 6, 2, rand);
  // horizontal transoms: floor line and top of the spandrel
  const frame = [FRAME_ALU[0] * 1.02, FRAME_ALU[1] * 1.02, FRAME_ALU[2] * 1.02];
  for (const [v0, v1] of [
    [-0.035, 0.035],
    [0.85, 0.9],
  ]) {
    P.fill(rgb, frame, 0, v0, U, v1);
    P.fill([rough, metal, mask], [...CURTAIN_FRAME_RM, 0], 0, v0, U, v1);
    P.add(hgt, 0.02, 0, v0, U, v1);
  }
  // vertical mullion caps
  for (let k = 0; k < U / pane; k++) {
    const u = k * pane;
    P.fill(rgb, frame, u - 0.03, 0, u + 0.03, V);
    P.fill([rough, metal, mask], [...CURTAIN_FRAME_RM, 0], u - 0.03, 0, u + 0.03, V);
    P.add(hgt, 0.025, u - 0.03, 0, u + 0.03, V);
    // thin shadow line beside each mullion
    P.mul(rgb, 0.85, u + 0.03, 0.9, u + 0.045, V);
  }
  return {
    tileU: U,
    tileV: V,
    map: planesToCanvas(P.w, P.h, r, g, b),
    normal: normalCanvas(hgt, P, 1),
    rm: planesToCanvas(P.w, P.h, mask, rough, metal),
  };
}

/** Grey-white precast concrete with punched windows, 3 bays of 2.4 m per 7.2 m tile. */
function paintFacadeConcrete(S: number): TextureSet {
  const rand = rng(606);
  const U = 7.2;
  const V = FLOOR_HEIGHT;
  const bay = FACADE_MODULE.facadeConcrete;
  const P = new Painter(U, V, S, S / 2);
  const r = P.plane(0.84);
  const g = P.plane(0.84);
  const b = P.plane(0.835);
  const rgb = [r, g, b];
  const hgt = P.plane(0);
  const mask = P.plane(0);
  const rough = P.plane(0.9);
  const metal = P.plane(0);
  P.noise(rgb, 0.04, 5, 3, rand);
  P.noise(rgb, 0.02, 28, 2, rand);
  P.grain(rgb, 0.025, rand);
  P.specks(rgb, 0.002, 0.75, rand, hgt, -0.001);
  // precast panel joints at bay lines and the floor line
  P.mul(rgb, 0.78, 0, -0.008, U, 0.008);
  P.add(hgt, -0.006, 0, -0.008, U, 0.008);
  for (let k = 0; k < U / bay; k++) {
    P.mul(rgb, 0.8, k * bay - 0.008, 0, k * bay + 0.008, V);
    P.add(hgt, -0.006, k * bay - 0.008, 0, k * bay + 0.008, V);
  }
  for (let k = 0; k < U / bay; k++) {
    const cx = k * bay + bay / 2;
    // rain streaks below the sill ends (very faint weathering)
    for (const su of [cx - 0.69, cx + 0.63]) {
      P.gradient(rgb, su, 0.08, su + 0.06, 0.82, (_u, v) => 1 - 0.06 * v);
    }
    // opening with deep reveals (top and left in shadow)
    P.mul(rgb, 0.8, cx - 0.66, 0.92, cx + 0.66, 2.78);
    P.mul(rgb, 0.72, cx - 0.66, 2.7, cx + 0.66, 2.78);
    P.mul(rgb, 0.88, cx - 0.66, 0.92, cx - 0.6, 2.7);
    P.add(hgt, -0.03, cx - 0.66, 0.92, cx + 0.66, 2.78);
    // white window frame + central mullion, then the two glass lights
    P.fill(rgb, [0.88, 0.89, 0.9], cx - 0.6, 0.98, cx + 0.6, 2.7);
    P.fill([rough], [0.45], cx - 0.6, 0.98, cx + 0.6, 2.7);
    for (const [u0, u1] of [
      [cx - 0.555, cx - 0.025],
      [cx + 0.025, cx + 0.555],
    ]) {
      P.fill(rgb, WINDOW_GLASS, u0, 1.03, u1, 2.65);
      P.fill([rough, mask], [0.07, 1], u0, 1.03, u1, 2.65);
      P.add(hgt, -0.015, u0, 1.03, u1, 2.65);
    }
    P.gradient(rgb, cx - 0.6, 1.03, cx + 0.6, 2.65, (_u, v) => 1.05 - 0.1 * v);
    P.gradient(rgb, cx - 0.6, 2.4, cx + 0.6, 2.7, (_u, v) => 1 - 0.38 * v * v);
    // projecting sill and its shadow
    P.fill(rgb, [0.9, 0.9, 0.895], cx - 0.72, 0.86, cx + 0.72, 0.93);
    P.fill([rough], [0.7], cx - 0.72, 0.86, cx + 0.72, 0.93);
    P.add(hgt, 0.03, cx - 0.72, 0.86, cx + 0.72, 0.93);
    P.gradient(rgb, cx - 0.72, 0.79, cx + 0.72, 0.86, (_u, v) => 0.84 + 0.16 * (1 - v));
  }
  return {
    tileU: U,
    tileV: V,
    map: planesToCanvas(P.w, P.h, r, g, b),
    normal: normalCanvas(hgt, P, 1),
    rm: planesToCanvas(P.w, P.h, mask, rough, metal),
  };
}

/** Dark steel floor grate, 1 m tile with 8 × 8 cells; light shows through the cells. */
function paintGrate(S: number): TextureSet {
  const rand = rng(707);
  const P = new Painter(1, 1, S, S);
  const r = P.plane(0.3);
  const g = P.plane(0.32);
  const b = P.plane(0.35);
  const rgb = [r, g, b];
  const hgt = P.plane(-0.02);
  const rough = P.plane(0.8);
  const metal = P.plane(0);
  const zero = P.plane(0);
  const n = 8;
  const cell = 1 / n;
  // cell interiors: darker towards the bars (depth), lighter centre
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      P.gradient(rgb, i * cell, j * cell, (i + 1) * cell, (j + 1) * cell, (fu, fv) => {
        const d = Math.max(Math.abs(fu - 0.5), Math.abs(fv - 0.5)) * 2;
        return 1.25 - 0.75 * d * d;
      });
    }
  }
  const bar = 0.011;
  const steel = [0.17, 0.18, 0.2];
  for (let k = 0; k < n; k++) {
    const c = k * cell;
    P.fill(rgb, steel, c - bar, 0, c + bar, 1);
    P.fill(rgb, steel, 0, c - bar, 1, c + bar);
    P.fill([rough, metal, hgt], [0.45, 0.65, 0], c - bar, 0, c + bar, 1);
    P.fill([rough, metal, hgt], [0.45, 0.65, 0], 0, c - bar, 1, c + bar);
  }
  P.noise(rgb, 0.08, 4, 3, rand);
  P.grain(rgb, 0.04, rand);
  return {
    tileU: 1,
    tileV: 1,
    map: planesToCanvas(S, S, r, g, b),
    normal: normalCanvas(hgt, P, 0.6),
    rm: planesToCanvas(S, S, zero, rough, metal),
  };
}

/**
 * Asphalt seen from the rooftops: aggregate, a few faint repair patches and sealed cracks
 * (16 m tile). The street shader reads this tile at shifting offsets (see
 * PATCH_MAP_SAMPLE_FRAGMENT), so even its larger marks never repeat on a grid.
 */
function paintStreet(S: number): TextureSet {
  const rand = rng(808);
  const T = 16;
  const P = new Painter(T, T, S, S);
  const r = P.plane(0.37);
  const g = P.plane(0.375);
  const b = P.plane(0.385);
  const rgb = [r, g, b];
  P.noise(rgb, 0.08, 4, 3, rand);
  P.noise(rgb, 0.05, 32, 2, rand);
  // repair patches: few and faint, hard-edged marks are what makes a tile easy to spot
  for (let s = 0; s < 3; s++) {
    const u = rand() * T;
    const v = rand() * T;
    const w = 0.8 + rand() * 3;
    const h = 0.8 + rand() * 2;
    P.mul(rgb, rand() < 0.5 ? 0.95 : 1.04, u, v, u + w, v + h);
  }
  // sealed cracks: thin dark meandering lines built from short segments
  for (let c = 0; c < 6; c++) {
    let u = rand() * T;
    let v = rand() * T;
    const horizontal = rand() < 0.5;
    for (let s = 0; s < 24; s++) {
      const len = 0.15 + rand() * 0.25;
      if (horizontal) {
        P.mul(rgb, 0.7, u, v - 0.012, u + len, v + 0.012);
        u += len;
        v += (rand() - 0.5) * 0.12;
      } else {
        P.mul(rgb, 0.7, u - 0.012, v, u + 0.012, v + len);
        v += len;
        u += (rand() - 0.5) * 0.12;
      }
    }
  }
  for (let s = 0; s < 5; s++) P.blotch(rgb, rand() * T, rand() * T, 0.4 + rand() * 0.8, 0.9);
  P.grain(rgb, 0.09, rand);
  P.specks(rgb, 0.01, 1.35, rand);
  return { tileU: T, tileV: T, map: planesToCanvas(S, S, r, g, b) };
}

/** Shared smooth tileable noise for the shader patch (R channel, mean 0.5). */
function paintNoise(): HTMLCanvasElement {
  const n = fbm(NOISE_SIZE, NOISE_SIZE, 4, 4, 4, rng(909));
  // stretch the contrast so the shader gets a usable 0..1 range
  for (let i = 0; i < n.length; i++) n[i] = Math.min(1, Math.max(0, (n[i] - 0.5) * 2.2 + 0.5));
  return planesToCanvas(NOISE_SIZE, NOISE_SIZE, n, n, n);
}

// ---------------------------------------------------------------------------------------------
// Shader patch
// ---------------------------------------------------------------------------------------------

type Variation = 'none' | 'windows' | 'curtainWall' | 'street';

interface PatchOptions {
  /** ± relative albedo change at the 10–40 m scale. */
  macro: number;
  variation: Variation;
  /** Pane cell in metres (u, v) for per-pane variation. */
  pane?: [number, number];
  /** v-range of the glass inside one floor (windows variation). */
  glassV?: [number, number];
  /** Half width (0..0.5) of the clear part of a pane when curtains are drawn. */
  curtainOpen?: number;
}

const PATCH_COMMON_VERTEX = /* glsl */ `
varying vec2 vRfUv;
varying vec3 vRfWorld;
varying vec3 vRfNormal;
`;

const PATCH_BEGIN_VERTEX = /* glsl */ `
vRfUv = uv;
{
  vec4 rfW = vec4( transformed, 1.0 );
  vec3 rfN = objectNormal;
  #ifdef USE_INSTANCING
    rfW = instanceMatrix * rfW;
    rfN = mat3( instanceMatrix ) * rfN;
  #endif
  vRfWorld = ( modelMatrix * rfW ).xyz;
  vRfNormal = normalize( mat3( modelMatrix ) * rfN );
}
`;

const PATCH_COMMON_FRAGMENT = /* glsl */ `
varying vec2 vRfUv;
varying vec3 vRfWorld;
varying vec3 vRfNormal;
uniform sampler2D rfNoise;
uniform float rfMacro;
uniform vec2 rfPane;
uniform vec2 rfGlassV;
uniform float rfCurtainOpen;

// Hash without sine (Dave Hoskins), stable across GPUs.
vec4 rfHash42( vec2 p ) {
  vec4 p4 = fract( vec4( p.xyxy ) * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) );
  p4 += dot( p4, p4.wzxy + 33.33 );
  return fract( ( p4.xxyz + p4.yzzw ) * p4.zywx );
}

// A stable id per face plane, so equal UVs on different walls get different panes.
// Both quantisations keep their rounding edges away from the values they see, so the
// interpolation jitter of the varyings cannot flip the id from pixel to pixel: normal
// components -1/0/1 map to 0.7/1.5/2.3 before flooring, and plane offsets are quantised to
// half metres with a quarter-step bias, which keeps faces on a 5 cm grid (the city and the
// level both are) at least 2.5 cm away from a rounding edge.
float rfFaceId() {
  vec3 n = floor( vRfNormal * 0.8 + 1.5 );
  return floor( dot( vRfWorld, vRfNormal ) * 2.0 + 0.25 ) + dot( n, vec3( 17.0, 31.0, 47.0 ) );
}
`;

/**
 * Replaces three's map_fragment. The street is a single 16 m texture tile repeated across the
 * whole city floor, and from the zipline or a roof edge the eye picks up any grid. There the
 * map is read at two of eight offsets picked by a smooth world-space noise and cross-faded
 * between them (Inigo Quilez's "texture repetition", technique 3), so the tile's marks never
 * line up. An offset only changes where its weight is zero, and textureGrad gets the
 * continuous UV derivatives, so there are no seams and no lines of wrong mip level. Every
 * other material keeps three's single sample.
 */
const PATCH_MAP_SAMPLE_FRAGMENT = /* glsl */ `
#ifdef RF_STREET
{
  // which pair of offsets, and the blend between them, drifts across the city floor; the
  // 233 m noise period shares no multiple with the 16 m tile
  float rfK = texture2D( rfNoise, vRfWorld.xz * ( 1.0 / 233.0 ) + 0.19 ).r * 7.0;
  float rfI = floor( rfK );
  vec2 rfOffsetA = sin( vec2( 3.0, 7.0 ) * rfI );
  vec2 rfOffsetB = sin( vec2( 3.0, 7.0 ) * ( rfI + 1.0 ) );
  vec2 rfDx = dFdx( vMapUv );
  vec2 rfDy = dFdy( vMapUv );
  vec4 rfA = textureGrad( map, vMapUv + rfOffsetA, rfDx, rfDy );
  vec4 rfB = textureGrad( map, vMapUv + rfOffsetB, rfDx, rfDy );
  diffuseColor *= mix( rfA, rfB, smoothstep( 0.2, 0.8, fract( rfK ) ) );
}
#else
#include <map_fragment>
#endif
`;

const PATCH_MAP_FRAGMENT = /* glsl */ `
{
  // large-scale tonal variation (weathering / slab colour) that hides texture tiling
  vec2 rfP = vRfUv + vec2( dot( vRfWorld.xz, vec2( 0.031, 0.017 ) ) );
  float rfN = texture2D( rfNoise, rfP * ( 1.0 / 43.0 ) ).r * 0.6 + texture2D( rfNoise, rfP * ( 1.0 / 11.0 ) + 0.37 ).r * 0.4;
  diffuseColor.rgb *= 1.0 + ( rfN - 0.5 ) * 2.0 * rfMacro;
}
`;

/** Runs after roughness/metalness are known; adds per-pane variation. */
const PATCH_PANES_FRAGMENT = /* glsl */ `
vec2 rfTilt = vec2( 0.0 );
#if defined( RF_WINDOWS ) || defined( RF_CURTAIN_WALL )
{
  float rfMask = texture2D( roughnessMap, vRoughnessMapUv ).r;
  // fade per-pane detail out once a pane is only a few pixels wide (prevents shimmer)
  vec2 rfPix = fwidth( vRfUv ) / rfPane;
  float rfFade = 1.0 - smoothstep( 0.06, 0.25, max( rfPix.x, rfPix.y ) );
  float rfK = rfMask * rfFade;
  if ( rfK > 0.001 ) {
    vec2 rfCell = floor( vRfUv / rfPane );
    vec4 rfR = rfHash42( rfCell + rfFaceId() * vec2( 0.6180, 1.3247 ) );
    vec4 rfQ = rfHash42( rfCell.yx * 1.731 + rfR.zw * 91.7 );
    #ifdef RF_WINDOWS
      float rfV = vRfUv.y - floor( vRfUv.y / rfPane.y ) * rfPane.y;   // height inside the floor
      float rfU = fract( vRfUv.x / rfPane.x );                          // 0..1 across the pane
      vec3 rfCol = diffuseColor.rgb * ( 0.75 + 0.5 * rfR.x );
      rfCol *= mix( vec3( 1.0 ), vec3( 0.92, 0.97, 1.08 ), rfQ.x );     // slight tint spread
      // blinds lowered from the head of the window in some panes (horizontal slats)
      float rfBlindBottom = mix( rfGlassV.y - 0.25, rfGlassV.x + 0.2, rfR.z * rfR.z );
      float rfBlind = step( rfR.y, 0.38 ) * step( rfBlindBottom, rfV );
      // horizontal slats, faded to their average once they get thinner than ~2 pixels
      // (rfPix comes from fwidth() outside this branch: derivatives are undefined inside
      // non-uniform control flow)
      float rfSlatAA = smoothstep( 0.15, 0.5, rfPix.y * rfPane.y * 24.0 );
      float rfSlatLine = mix( step( 0.45, fract( rfV * 24.0 ) ), 0.55, rfSlatAA );
      vec3 rfSlat = vec3( 0.36, 0.37, 0.37 ) * ( 0.9 + 0.1 * rfSlatLine );
      rfCol = mix( rfCol, rfSlat * ( 0.75 + 0.35 * rfQ.y ), rfBlind );
      // drawn curtains at both sides of some panes
      float rfCurtain = step( 0.8, rfR.w ) * step( rfCurtainOpen, abs( rfU - 0.5 ) );
      rfCol = mix( rfCol, vec3( 0.5, 0.47, 0.42 ) * ( 0.8 + 0.3 * rfQ.z ), rfCurtain * ( 1.0 - rfBlind ) );
      // a rare lit interior
      rfCol = mix( rfCol, vec3( 0.55, 0.53, 0.47 ), step( 0.965, rfQ.w ) * ( 1.0 - rfBlind ) * 0.6 );
      diffuseColor.rgb = mix( diffuseColor.rgb, rfCol, rfK );
    #else
      // curtain wall: every panel reflects a little differently
      diffuseColor.rgb *= 1.0 + ( rfR.x - 0.5 ) * 0.3 * rfK;
      roughnessFactor = clamp( roughnessFactor + ( rfR.y - 0.45 ) * 0.07 * rfK, 0.03, 1.0 );
      rfTilt = ( rfR.zw - 0.5 ) * 0.06 * rfK;
    #endif
  }
}
#endif
`;

/** Tilts the shading normal of each curtain-wall panel (view space). */
const PATCH_NORMAL_FRAGMENT = /* glsl */ `
#ifdef RF_CURTAIN_WALL
{
  vec3 rfUp = vec3( 0.0, 1.0, 0.0 );
  vec3 rfT = cross( rfUp, vRfNormal );
  float rfLen = length( rfT );
  if ( rfLen > 0.1 ) {
    vec3 rfTiltW = ( rfT / rfLen ) * rfTilt.x + rfUp * rfTilt.y;
    normal = normalize( normal + ( viewMatrix * vec4( rfTiltW, 0.0 ) ).xyz );
  }
}
#endif
`;

function applyPatch(material: THREE.MeshStandardMaterial, opts: PatchOptions, noise: THREE.Texture): void {
  const defines: Record<string, string> = {};
  if (opts.variation === 'windows') defines.RF_WINDOWS = '';
  if (opts.variation === 'curtainWall') defines.RF_CURTAIN_WALL = '';
  if (opts.variation === 'street') defines.RF_STREET = '';
  material.defines = { ...(material.defines ?? {}), ...defines };
  const pane = opts.pane ?? [1, 1];
  const glassV = opts.glassV ?? [0, 1];
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rfNoise = { value: noise };
    shader.uniforms.rfMacro = { value: opts.macro };
    shader.uniforms.rfPane = { value: new THREE.Vector2(pane[0], pane[1]) };
    shader.uniforms.rfGlassV = { value: new THREE.Vector2(glassV[0], glassV[1]) };
    shader.uniforms.rfCurtainOpen = { value: opts.curtainOpen ?? 0.3 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PATCH_COMMON_VERTEX}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PATCH_BEGIN_VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PATCH_COMMON_FRAGMENT}`)
      .replace('#include <map_fragment>', `${PATCH_MAP_SAMPLE_FRAGMENT}\n${PATCH_MAP_FRAGMENT}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${PATCH_PANES_FRAGMENT}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${PATCH_NORMAL_FRAGMENT}`);
  };
  // onBeforeCompile closures share source text, so give every variant its own program key
  const key = `rf-${opts.variation}`;
  material.customProgramCacheKey = () => key;
}

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

type TextureName = 'roof' | 'concrete' | 'paint' | 'facadeWhite' | 'facadeGlass' | 'facadeConcrete' | 'grate' | 'street';

/**
 * Painter per texture set, given the quality's main texture size S. Small-tile detail sets use
 * fewer pixels so every set lands at roughly 130–170 px per metre on 'high'.
 */
const PAINTERS: Record<TextureName, (S: number) => TextureSet> = {
  roof: (S) => paintRoof(S),
  concrete: (S) => paintConcrete(S / 2),
  paint: (S) => paintPaint(Math.max(64, S / 4)),
  facadeWhite: (S) => paintFacadeWhite(S),
  facadeGlass: (S) => paintFacadeGlass(S),
  facadeConcrete: (S) => paintFacadeConcrete(S),
  grate: (S) => paintGrate(S / 2),
  street: (S) => paintStreet(S),
};

interface TextureMaps {
  map: THREE.Texture;
  normal: THREE.Texture | null;
  normalScale: number;
  rm: THREE.Texture | null;
}

/** Keys whose material gets `envMap` + its own `envMapIntensity` in setEnvironment(). */
const REFLECTIVE: Partial<Record<MaterialKey, number>> = {
  facadeGlass: 1.0,
  glass: 1.0,
};

export class Materials {
  private readonly cache = new Map<MaterialKey, THREE.Material>();
  private readonly textures = new Map<TextureName, TextureMaps>();
  private readonly size: number;
  private noiseTexture: THREE.Texture | null = null;
  private environment: THREE.Texture | null = null;

  constructor(quality: GraphicsQuality) {
    this.size = TEXTURE_SIZE[quality] ?? TEXTURE_SIZE.high;
  }

  /** Returns the shared material for a key (always the same instance). */
  get(key: MaterialKey): THREE.Material {
    let m = this.cache.get(key);
    if (!m) {
      m = this.create(key);
      m.name = key;
      this.cache.set(key, m);
      this.applyEnvironment(key, m);
    }
    return m;
  }

  /** Environment map (PMREM of the sky) for reflective materials such as glass. */
  setEnvironment(env: THREE.Texture | null): void {
    this.environment = env;
    for (const [key, m] of this.cache) this.applyEnvironment(key, m);
  }

  dispose(): void {
    for (const m of this.cache.values()) m.dispose();
    this.cache.clear();
    for (const t of this.textures.values()) {
      t.map.dispose();
      t.normal?.dispose();
      t.rm?.dispose();
    }
    this.textures.clear();
    this.noiseTexture?.dispose();
    this.noiseTexture = null;
    this.environment = null;
  }

  // -------------------------------------------------------------------------------------------

  /**
   * Glass-like materials get the sky PMREM as their own envMap so their reflection strength
   * is independent of scene.environmentIntensity (which mainly tunes ambient light).
   */
  private applyEnvironment(key: MaterialKey, m: THREE.Material): void {
    const intensity = REFLECTIVE[key];
    if (intensity === undefined || !(m instanceof THREE.MeshStandardMaterial)) return;
    const hadEnv = m.envMap !== null;
    m.envMap = this.environment;
    m.envMapIntensity = intensity;
    if (hadEnv !== (this.environment !== null)) m.needsUpdate = true;
  }

  private noise(): THREE.Texture {
    if (!this.noiseTexture) {
      const t = new THREE.CanvasTexture(paintNoise());
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      this.noiseTexture = t;
    }
    return this.noiseTexture;
  }

  private texture(name: TextureName): TextureMaps {
    let t = this.textures.get(name);
    if (t) return t;
    const set = PAINTERS[name](this.size);
    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.Texture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1 / set.tileU, 1 / set.tileV);
      tex.anisotropy = ANISOTROPY;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      return tex;
    };
    t = {
      map: wrap(set.map, true),
      normal: set.normal ? wrap(set.normal, false) : null,
      normalScale: set.normalStrength ?? 1,
      rm: set.rm ? wrap(set.rm, false) : null,
    };
    this.textures.set(name, t);
    return t;
  }

  /** Standard material from a texture set; rm maps drive roughness and metalness. */
  private textured(name: TextureName, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const t = this.texture(name);
    const m = new THREE.MeshStandardMaterial({ ...params, map: t.map });
    if (t.normal) {
      m.normalMap = t.normal;
      m.normalScale.setScalar(t.normalScale);
    }
    if (t.rm) {
      m.roughnessMap = t.rm;
      m.metalnessMap = t.rm;
    }
    return m;
  }

  /** Matte coloured paint (reds, orange): physical material for its specularIntensity. */
  private painted(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({ ...params, metalness: 0, map: this.texture('paint').map });
  }

  private create(key: MaterialKey): THREE.Material {
    const noise = this.noise();
    switch (key) {
      case 'roof': {
        const m = this.textured('roof', { color: 0xf1f1ef, roughness: 0.88, metalness: 0 });
        applyPatch(m, { macro: 0.09, variation: 'none' }, noise);
        return m;
      }
      case 'trim': {
        const m = this.textured('concrete', { color: 0xf5f5f3, roughness: 0.75, metalness: 0 });
        applyPatch(m, { macro: 0.025, variation: 'none' }, noise);
        return m;
      }
      case 'concrete': {
        const m = this.textured('concrete', { color: 0xc6c8c9, roughness: 0.9, metalness: 0 });
        applyPatch(m, { macro: 0.05, variation: 'none' }, noise);
        return m;
      }
      case 'facadeWhite': {
        const m = this.textured('facadeWhite', { color: 0xffffff, roughness: 1, metalness: 1 });
        applyPatch(
          m,
          { macro: 0.03, variation: 'windows', pane: [FACADE_MODULE.facadeWhite, FLOOR_HEIGHT], glassV: [1.04, 3.02], curtainOpen: 0.34 },
          noise,
        );
        return m;
      }
      case 'facadeGlass': {
        const m = this.textured('facadeGlass', { color: 0xffffff, roughness: 1, metalness: 1 });
        applyPatch(m, { macro: 0.05, variation: 'curtainWall', pane: [FACADE_MODULE.facadeGlass, FLOOR_HEIGHT] }, noise);
        return m;
      }
      case 'facadeConcrete': {
        const m = this.textured('facadeConcrete', { color: 0xffffff, roughness: 1, metalness: 1 });
        applyPatch(
          m,
          { macro: 0.05, variation: 'windows', pane: [FACADE_MODULE.facadeConcrete, FLOOR_HEIGHT], glassV: [1.03, 2.65], curtainOpen: 0.17 },
          noise,
        );
        return m;
      }
      case 'red':
        // Albedo chosen so lit faces stay a saturated, slightly warm red after ACES (no orange),
        // with almost no blue, and a weak specular so the bright blue sky reflection cannot
        // wash the red out towards pink. A faint "runner vision" emission keeps faces in
        // shadow a readable red instead of maroon (the blue skylight carries little red).
        return this.painted({
          color: 0x9e1904,
          roughness: 0.6,
          specularIntensity: 0.3,
          emissive: 0xff1a00,
          emissiveIntensity: 0.044,
        });
      case 'redGlow':
        return this.painted({
          color: 0x9a1604,
          roughness: 0.5,
          specularIntensity: 0.3,
          emissive: 0xff1000,
          emissiveIntensity: 0.2,
        });
      case 'metal':
        return this.textured('paint', { color: 0xd3d6d9, roughness: 0.5, metalness: 0.15 });
      case 'darkMetal':
        return this.textured('paint', { color: 0x3c4148, roughness: 0.45, metalness: 0.55 });
      case 'glass':
        return new THREE.MeshStandardMaterial({
          color: 0xa9d2ec,
          roughness: 0.04,
          metalness: 0.15,
          transparent: true,
          opacity: 0.42,
        });
      case 'accent':
        return this.painted({ color: 0xe8781a, roughness: 0.6, specularIntensity: 0.35 });
      case 'grate':
        return this.textured('grate', { color: 0xffffff, roughness: 1, metalness: 1 });
      case 'street': {
        const m = this.textured('street', { color: 0xffffff, roughness: 0.93, metalness: 0 });
        applyPatch(m, { macro: 0.12, variation: 'street' }, noise);
        return m;
      }
      case 'prop':
        // Untextured on purpose: props are small and seen from 15 m and further, where the
        // paint texture of 'metal' is invisible; the per-instance colour carries the paint
        // (light grey, graphite, white, orange...). Roughness/metalness sit between painted
        // metal and painted concrete.
        return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.12 });
    }
  }
}
