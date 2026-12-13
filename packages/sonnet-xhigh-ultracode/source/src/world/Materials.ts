/**
 * Procedural surface materials for ROOFTOP FLOW.
 *
 * Every texture is painted once on a 2D canvas at start-up (no image files) and shared by all
 * meshes. Tiled kinds are designed as seamless UV_METERS x UV_METERS (4 m x 4 m) tiles, which is
 * exactly the UV density the level builder lays out. Colour maps are sRGB; the packed
 * "ORM-style" maps used by facade / glass / grate carry roughness in G and metalness in B
 * (three.js reads exactly those channels), with the material scalars set to 1 so the map values
 * are used verbatim.
 *
 * The look follows the Mirror's Edge references: bright, clean, slightly blue-tinted whites,
 * saturated red, dark perforated grates and hazy blue-grey office glazing.
 */
import * as THREE from 'three';
import { UV_METERS } from '../config';
import type { MaterialKind, Materials } from '../types';

/** Texture edge in pixels. One tile spans UV_METERS metres (128 px per metre for a 4 m tile). */
const TILE = 512;
const HALF = TILE / 2;
const PX_PER_M = TILE / UV_METERS;
const ANISOTROPY = 8;

type RGB = readonly [number, number, number];
type Ctx = CanvasRenderingContext2D;

/* -------------------------------------------------------------------------- */
/* Small drawing toolkit                                                       */
/* -------------------------------------------------------------------------- */

const hexRgb = (hex: number): RGB => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

const css = (c: RGB, alpha = 1): string =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;

/** Deterministic PRNG so the textures are identical on every run. */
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

/**
 * Seamless fractal value noise over the whole tile, stretched to 0..1.
 * `cellsX` / `cellsY` lattice cells per tile on the first octave (each further octave doubles
 * them); because the lattice wraps, the result tiles perfectly. Unequal counts give streaks.
 */
function noiseField(cellsX: number, cellsY: number, octaves: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const out = new Float32Array(TILE * TILE);
  let amp = 1;
  for (let o = 0; o < octaves; o++) {
    const cx = cellsX << o;
    const cy = cellsY << o;
    const lattice = new Float32Array(cx * cy);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
    for (let y = 0; y < TILE; y++) {
      const fy = (y * cy) / TILE;
      const iy = Math.floor(fy);
      const ty = fy - iy;
      const sy = ty * ty * (3 - 2 * ty);
      const row0 = (iy % cy) * cx;
      const row1 = ((iy + 1) % cy) * cx;
      for (let x = 0; x < TILE; x++) {
        const fx = (x * cx) / TILE;
        const ix = Math.floor(fx);
        const tx = fx - ix;
        const sx = tx * tx * (3 - 2 * tx);
        const x0 = ix % cx;
        const x1 = (ix + 1) % cx;
        const top = lattice[row0 + x0] + (lattice[row0 + x1] - lattice[row0 + x0]) * sx;
        const bottom = lattice[row1 + x0] + (lattice[row1 + x1] - lattice[row1 + x0]) * sx;
        out[y * TILE + x] += amp * (top + (bottom - top) * sy);
      }
    }
    amp *= 0.5;
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < out.length; i++) {
    if (out[i] < lo) lo = out[i];
    if (out[i] > hi) hi = out[i];
  }
  const inv = 1 / (hi - lo);
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) * inv;
  return out;
}

interface NoiseLayer {
  field: Float32Array;
  /** Peak-to-peak amplitude in 0..255 colour levels. */
  amp: number;
}

/** Fill the whole canvas with `base` modulated by weighted noise layers (per-channel `tint`). */
function fillNoisy(ctx: Ctx, base: RGB, layers: readonly NoiseLayer[], tint: RGB = [1, 1, 1]): void {
  const img = ctx.createImageData(TILE, TILE);
  const px = img.data;
  for (let i = 0, j = 0; i < TILE * TILE; i++, j += 4) {
    let v = 0;
    for (let l = 0; l < layers.length; l++) v += (layers[l].field[i] - 0.5) * layers[l].amp;
    px[j] = base[0] + v * tint[0]; // Uint8ClampedArray rounds and clamps for us
    px[j + 1] = base[1] + v * tint[1];
    px[j + 2] = base[2] + v * tint[2];
    px[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Add noise on top of whatever is already painted (used for speckle on the grate). */
function addNoise(ctx: Ctx, field: Float32Array, amp: number): void {
  const img = ctx.getImageData(0, 0, TILE, TILE);
  const px = img.data;
  for (let i = 0, j = 0; i < TILE * TILE; i++, j += 4) {
    const v = (field[i] - 0.5) * amp;
    px[j] += v;
    px[j + 1] += v;
    px[j + 2] += v;
  }
  ctx.putImageData(img, 0, 0);
}

/** Run `draw` once per wrap offset so anything crossing a tile edge re-appears on the other side. */
function wrapped(ctx: Ctx, draw: () => void): void {
  for (let dy = -TILE; dy <= TILE; dy += TILE) {
    for (let dx = -TILE; dx <= TILE; dx += TILE) {
      ctx.save();
      ctx.translate(dx, dy);
      draw();
      ctx.restore();
    }
  }
}

/** Axis-aligned rectangle that wraps around the tile edges (cheap variant of `wrapped`). */
function wrapRect(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  for (let dy = -TILE; dy <= TILE; dy += TILE) {
    for (let dx = -TILE; dx <= TILE; dx += TILE) {
      const rx = x + dx;
      const ry = y + dy;
      if (rx < TILE && rx + w > 0 && ry < TILE && ry + h > 0) ctx.fillRect(rx, ry, w, h);
    }
  }
}

type Axis = 'x' | 'y' | 'both';

/** Crisp lines every `step` px starting at `offset`; `width` px wide and centred on the grid line. */
function hardLines(ctx: Ctx, step: number, width: number, style: string, axis: Axis = 'both', offset = 0): void {
  ctx.fillStyle = style;
  for (let p = 0; p < TILE; p += step) {
    if (axis !== 'y') wrapRect(ctx, p + offset - width / 2, 0, width, TILE);
    if (axis !== 'x') wrapRect(ctx, 0, p + offset - width / 2, TILE, width);
  }
}

/** Soft, symmetric dark/light falloff around grid lines (joint shadows, dirt, reveal). */
function softLines(
  ctx: Ctx,
  step: number,
  width: number,
  colour: RGB,
  alpha: number,
  axis: Axis = 'both',
): void {
  for (let p = 0; p < TILE; p += step) {
    if (axis !== 'y') softLine(ctx, true, p, width, colour, alpha);
    if (axis !== 'x') softLine(ctx, false, p, width, colour, alpha);
  }
}

function softLine(ctx: Ctx, vertical: boolean, pos: number, width: number, colour: RGB, alpha: number): void {
  const r = width / 2;
  wrapped(ctx, () => {
    const g = vertical ? ctx.createLinearGradient(pos - r, 0, pos + r, 0) : ctx.createLinearGradient(0, pos - r, 0, pos + r);
    g.addColorStop(0, css(colour, 0));
    g.addColorStop(0.5, css(colour, alpha));
    g.addColorStop(1, css(colour, 0));
    ctx.fillStyle = g;
    if (vertical) ctx.fillRect(pos - r, 0, width, TILE);
    else ctx.fillRect(0, pos - r, TILE, width);
  });
}

/** Faint vertical rain streaks running down from random points (weathering). */
function rainStreaks(ctx: Ctx, rand: () => number, count: number, colour: RGB, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const x = rand() * TILE;
    const y = rand() * TILE;
    const w = 3 + rand() * 9;
    const len = 70 + rand() * 190;
    const a = alpha * (0.4 + rand() * 0.6);
    wrapped(ctx, () => {
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, css(colour, a));
      g.addColorStop(1, css(colour, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, len);
    });
  }
}

/** Scatter 1-2 px specks (gravel, pitting). Kept away from the border so nothing needs wrapping. */
function speckle(ctx: Ctx, rand: () => number, count: number, colour: RGB, alpha: number): void {
  ctx.fillStyle = css(colour, alpha);
  for (let i = 0; i < count; i++) {
    const s = rand() < 0.2 ? 2 : 1;
    ctx.fillRect(2 + rand() * (TILE - 6), 2 + rand() * (TILE - 6), s, s);
  }
}

/** Slightly lighten / darken each cell of a `cells` x `cells` grid so large surfaces do not look stamped. */
function tonePanels(ctx: Ctx, cells: number, rand: () => number, strength: number): void {
  const size = TILE / cells;
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const v = rand() * 2 - 1;
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v * strength})` : `rgba(0,0,0,${-v * strength})`;
      ctx.fillRect(cx * size, cy * size, size, size);
    }
  }
}

function newCanvas(): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Materials: 2D canvas is unavailable');
  return { canvas, ctx };
}

/** A packed roughness (G) / metalness (B) data canvas, filled with the given defaults. */
function newOrm(roughness: number, metalness: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const tile = newCanvas();
  tile.ctx.fillStyle = `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;
  tile.ctx.fillRect(0, 0, TILE, TILE);
  return tile;
}

const ormStyle = (roughness: number, metalness: number): string =>
  `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;

/* -------------------------------------------------------------------------- */
/* Per-kind textures                                                           */
/* -------------------------------------------------------------------------- */

/** Noise shared by every texture (computed once, ~4 x 512^2 samples). */
interface Fields {
  /** Pixel-scale grain. */
  grain: Float32Array;
  /** Soft blotches ~0.5-1 m across (staining, uneven paint). */
  mottle: Float32Array;
  /** Larger, lower-frequency dirt. */
  dirt: Float32Array;
  /** Fine horizontal streaks (brushed metal). */
  brushed: Float32Array;
}

function createFields(): Fields {
  return {
    grain: noiseField(128, 128, 2, 11),
    mottle: noiseField(8, 8, 4, 23),
    dirt: noiseField(3, 3, 4, 37),
    brushed: noiseField(2, 192, 2, 41),
  };
}

/** Clean painted white concrete: faint blotches, hairline panel seams every 2 m, light weathering. */
function paintWhite(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(101);
  fillNoisy(ctx, hexRgb(0xf3f5f8), [
    { field: f.mottle, amp: 7 },
    { field: f.dirt, amp: 5 },
    { field: f.grain, amp: 4 },
  ], [1, 1, 1.15]);
  tonePanels(ctx, 2, rand, 0.012);
  rainStreaks(ctx, rand, 14, [110, 124, 146], 0.07);
  softLines(ctx, HALF, 9, [110, 126, 150], 0.08);
  hardLines(ctx, HALF, 2, 'rgba(112,128,152,0.34)');
  hardLines(ctx, HALF, 1.5, 'rgba(255,255,255,0.7)', 'both', 2.2); // lit edge of the joint
  return canvas;
}

/**
 * Roof slab / membrane. A touch darker and more textured than the walls so the surface the
 * player runs on conveys speed (2 m slabs, joint gutters, gravel speckle) yet stays bright.
 */
function paintRoof(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(202);
  fillNoisy(ctx, hexRgb(0xdde1e6), [
    { field: f.mottle, amp: 14 },
    { field: f.dirt, amp: 10 },
    { field: f.grain, amp: 8 },
  ], [1, 1, 1.12]);
  tonePanels(ctx, 2, rand, 0.03);
  softLines(ctx, HALF, 18, [92, 106, 128], 0.18); // gutter shadow
  hardLines(ctx, PX_PER_M, 1, 'rgba(120,134,156,0.10)'); // faint 1 m control joints
  hardLines(ctx, HALF, 4, 'rgba(96,110,132,0.50)'); // 2 m slab joints
  hardLines(ctx, HALF, 2, 'rgba(255,255,255,0.65)', 'both', 4); // lit lip of the slab
  rainStreaks(ctx, rand, 10, [100, 114, 136], 0.06);
  speckle(ctx, rand, 900, [90, 100, 120], 0.2);
  speckle(ctx, rand, 500, [255, 255, 255], 0.5);
  return canvas;
}

/** Mid-grey cast concrete with board-formwork lines, 2 m panel joints and tie holes. */
function paintConcrete(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(303);
  fillNoisy(ctx, hexRgb(0xb4bac2), [
    { field: f.mottle, amp: 24 },
    { field: f.dirt, amp: 16 },
    { field: f.grain, amp: 12 },
  ], [1, 1, 1.1]);
  tonePanels(ctx, 4, rand, 0.04);
  hardLines(ctx, PX_PER_M / 2, 1.5, 'rgba(70,80,96,0.16)', 'y'); // 0.5 m form boards
  hardLines(ctx, PX_PER_M / 2, 1, 'rgba(255,255,255,0.12)', 'y', 2);
  softLines(ctx, HALF, 8, [60, 70, 88], 0.16);
  hardLines(ctx, HALF, 3, 'rgba(62,72,90,0.42)'); // 2 m panel joints
  rainStreaks(ctx, rand, 18, [64, 74, 92], 0.10);
  // Form-tie holes: dark dot with a faint lit lower rim.
  for (const x of [HALF / 2, HALF + HALF / 2]) {
    for (const y of [PX_PER_M / 2, PX_PER_M * 1.5, PX_PER_M * 2.5, PX_PER_M * 3.5]) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x, y + 1.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(50,58,72,0.62)';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  speckle(ctx, rand, 700, [60, 68, 84], 0.25);
  return canvas;
}

/** Light bluish-grey painted metal with fine brushed streaks and hairline panel joints. */
function paintTrim(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(404);
  fillNoisy(ctx, hexRgb(0xc9d1da), [
    { field: f.brushed, amp: 14 },
    { field: f.mottle, amp: 8 },
    { field: f.grain, amp: 3 },
  ], [1, 1, 1.1]);
  tonePanels(ctx, 2, rand, 0.02);
  softLines(ctx, HALF, 8, [90, 104, 126], 0.14);
  hardLines(ctx, HALF, 1.5, 'rgba(88,102,124,0.45)');
  hardLines(ctx, HALF, 1.5, 'rgba(255,255,255,0.45)', 'both', 2);
  return canvas;
}

/** Window geometry shared by the facade colour and roughness/metalness maps (px in the tile). */
const FACADE = {
  paneW: 218,
  paneY0: 60,
  paneY1: 346,
  /** Centre x of the two windows in a tile. */
  centres: [HALF / 2, HALF + HALF / 2],
} as const;

/**
 * Office facade, tile = 2 windows wide x 1 storey (4 m): white mullions and spandrel band around
 * blue-grey panes that are lighter at the top (sky) and deeper at the bottom (interior).
 */
function paintFacade(f: Fields): { map: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(505);
  fillNoisy(ctx, hexRgb(0xeff2f6), [
    { field: f.mottle, amp: 8 },
    { field: f.dirt, amp: 6 },
    { field: f.grain, amp: 4 },
  ], [1, 1, 1.12]);
  rainStreaks(ctx, rand, 10, [110, 124, 146], 0.08);

  // Faint horizontal panel joint in the middle of the spandrel band.
  const bandMid = (FACADE.paneY1 + TILE + FACADE.paneY0) / 2;
  ctx.fillStyle = 'rgba(112,128,152,0.20)';
  wrapRect(ctx, 0, bandMid, TILE, 1.5);

  const { paneW, paneY0, paneY1 } = FACADE;
  const paneH = paneY1 - paneY0;
  FACADE.centres.forEach((cx, index) => {
    const x0 = cx - paneW / 2;

    // Window reveal: darker rim that makes the pane read as recessed.
    ctx.fillStyle = 'rgba(70,86,110,0.40)';
    ctx.fillRect(x0 - 5, paneY0 - 5, paneW + 10, paneH + 10);

    // Pane: sky-lit blue-grey at the top, deeper at the bottom, tiny tone difference per window.
    const g = ctx.createLinearGradient(0, paneY0, 0, paneY1);
    const lift = index === 0 ? 0 : 7;
    g.addColorStop(0, `rgb(${142 + lift},${176 + lift},${210 + lift})`);
    g.addColorStop(0.55, `rgb(${88 + lift},${118 + lift},${152 + lift})`);
    g.addColorStop(1, `rgb(${54 + lift},${78 + lift},${108 + lift})`);
    ctx.fillStyle = g;
    ctx.fillRect(x0, paneY0, paneW, paneH);

    // Diagonal glare streaks.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, paneY0, paneW, paneH);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(x0 + 28, paneY1);
    ctx.lineTo(x0 + 84, paneY1);
    ctx.lineTo(x0 + 84 + paneH * 0.55, paneY0);
    ctx.lineTo(x0 + 28 + paneH * 0.55, paneY0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(x0 + 110, paneY1);
    ctx.lineTo(x0 + 126, paneY1);
    ctx.lineTo(x0 + 126 + paneH * 0.55, paneY0);
    ctx.lineTo(x0 + 110 + paneH * 0.55, paneY0);
    ctx.closePath();
    ctx.fill();
    // Head shadow under the lintel.
    const head = ctx.createLinearGradient(0, paneY0, 0, paneY0 + 26);
    head.addColorStop(0, 'rgba(14,24,44,0.55)');
    head.addColorStop(1, 'rgba(14,24,44,0)');
    ctx.fillStyle = head;
    ctx.fillRect(x0, paneY0, paneW, 26);
    ctx.restore();

    // Thin dark frame around the glass.
    ctx.strokeStyle = 'rgba(36,50,74,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 1.5, paneY0 + 1.5, paneW - 3, paneH - 3);

    // Bright sill with a soft shadow beneath it on the spandrel.
    const sillShadow = ctx.createLinearGradient(0, paneY1 + 7, 0, paneY1 + 30);
    sillShadow.addColorStop(0, 'rgba(100,116,142,0.42)');
    sillShadow.addColorStop(1, 'rgba(100,116,142,0)');
    ctx.fillStyle = sillShadow;
    ctx.fillRect(x0 - 6, paneY1 + 7, paneW + 12, 23);
    ctx.fillStyle = 'rgb(252,253,254)';
    ctx.fillRect(x0 - 6, paneY1, paneW + 12, 7);
  });

  // Mullion shading: lit left edge, shaded right edge on both sides of every window.
  for (const cx of FACADE.centres) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(cx - paneW / 2 - 6, paneY0 - 5, 3, paneY1 - paneY0 + 12);
    ctx.fillStyle = 'rgba(96,112,138,0.22)';
    ctx.fillRect(cx + paneW / 2 + 4, paneY0 - 5, 3, paneY1 - paneY0 + 12);
  }

  // Roughness / metalness: matt painted frame, glossy semi-metallic panes that pick up the sky.
  const orm = newOrm(0.88, 0);
  orm.ctx.fillStyle = ormStyle(0.16, 0.55);
  for (const cx of FACADE.centres) orm.ctx.fillRect(cx - paneW / 2, paneY0, paneW, paneH);
  return { map: canvas, orm: orm.canvas };
}

/**
 * Reflective curtain wall: 2 m wide panes x 4 m storeys with slim silver mullions and a darker
 * spandrel band; the map carries the blue tint, the ORM map makes the panes near-mirror metal.
 */
function paintGlass(f: Fields): { map: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(606);
  const spandrelY = 408;
  const mullion = 12;
  fillNoisy(ctx, hexRgb(0x7fb1e4), [{ field: f.grain, amp: 4 }, { field: f.mottle, amp: 6 }]);

  const paneTints: ReadonlyArray<readonly [RGB, RGB]> = [
    [hexRgb(0x9cc8f0), hexRgb(0x6fa6dd)],
    [hexRgb(0x93c1ec), hexRgb(0x6a9fd8)],
  ];
  paneTints.forEach(([top, bottom], i) => {
    const x0 = i * HALF + mullion / 2;
    const w = HALF - mullion;
    const g = ctx.createLinearGradient(0, 0, 0, spandrelY);
    g.addColorStop(0, css(top));
    g.addColorStop(1, css(bottom));
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, w, spandrelY);
    // Soft diagonal sheen.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, w, spandrelY);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.15, spandrelY);
    ctx.lineTo(x0 + w * 0.42, spandrelY);
    ctx.lineTo(x0 + w * 0.42 + 190, 0);
    ctx.lineTo(x0 + w * 0.15 + 190, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Spandrel (opaque, darker): the slab edge between storeys.
  const spandrel = ctx.createLinearGradient(0, spandrelY, 0, TILE);
  spandrel.addColorStop(0, 'rgb(86,128,176)');
  spandrel.addColorStop(1, 'rgb(64,100,146)');
  ctx.fillStyle = spandrel;
  ctx.fillRect(0, spandrelY, TILE, TILE - spandrelY);
  hardLines(ctx, TILE, 5, 'rgba(228,238,248,0.95)', 'y'); // silver slab-edge cap on the storey line
  hardLines(ctx, TILE, 2, 'rgba(40,70,110,0.55)', 'y', 5);

  // Mullions every 2 m: light silver with a shaded flank.
  hardLines(ctx, HALF, mullion, 'rgb(214,228,242)', 'x');
  hardLines(ctx, HALF, 2, 'rgba(60,92,132,0.55)', 'x', mullion / 2 + 1);
  hardLines(ctx, HALF, 2, 'rgba(255,255,255,0.8)', 'x', -mullion / 2 - 1);
  rainStreaks(ctx, rand, 6, [40, 70, 110], 0.06);

  const orm = newOrm(0.1, 0.92);
  orm.ctx.fillStyle = ormStyle(0.32, 0.6);
  orm.ctx.fillRect(0, spandrelY, TILE, TILE - spandrelY);
  orm.ctx.fillStyle = ormStyle(0.4, 0.75);
  for (let p = 0; p < TILE; p += HALF) wrapRect(orm.ctx, p - mullion / 2, 0, mullion, TILE);
  return { map: canvas, orm: orm.canvas };
}

/** Saturated runner-vision red, kept mostly flat; faint panel seams and mottling avoid a plastic look. */
function paintRed(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(707);
  fillNoisy(ctx, hexRgb(0xe2232b), [
    { field: f.mottle, amp: 12 },
    { field: f.grain, amp: 7 },
  ], [1, 0.4, 0.4]);
  tonePanels(ctx, 2, rand, 0.02);
  softLines(ctx, HALF, 8, [110, 8, 14], 0.18);
  hardLines(ctx, HALF, 2, 'rgba(120,8,16,0.38)');
  hardLines(ctx, HALF, 1.5, 'rgba(255,120,120,0.22)', 'both', 2);
  speckle(ctx, rand, 400, [255, 150, 150], 0.18);
  return canvas;
}

/** Dark painted metal for vents, hatches and housings: subtle grain, 2 m seams, a few scratches. */
function paintDarkGray(f: Fields): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas();
  const rand = mulberry32(808);
  fillNoisy(ctx, hexRgb(0x3b4048), [
    { field: f.mottle, amp: 13 },
    { field: f.grain, amp: 9 },
    { field: f.brushed, amp: 6 },
  ], [1, 1, 1.1]);
  softLines(ctx, HALF, 8, [10, 14, 20], 0.35);
  hardLines(ctx, HALF, 3, 'rgba(14,18,24,0.7)');
  hardLines(ctx, HALF, 1.5, 'rgba(170,184,204,0.14)', 'both', 3);
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(190,204,224,${0.03 + rand() * 0.07})`;
    const x = 4 + rand() * (TILE - 80);
    const y = 4 + rand() * (TILE - 80);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10 + rand() * 60, y + (rand() - 0.5) * 24);
    ctx.stroke();
  }
  return canvas;
}

/**
 * Perforated floor grate as in the reference: 16 x 16 round holes per 4 m tile. The bars are dark
 * metal; the holes show the lighter, speckled surface far below.
 */
function paintGrate(f: Fields): { map: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, ctx } = newCanvas();
  const cells = 16;
  const cell = TILE / cells;
  const radius = cell * 0.37;
  fillNoisy(ctx, hexRgb(0x2a2f36), [{ field: f.mottle, amp: 16 }, { field: f.grain, amp: 10 }], [1, 1, 1.1]);
  const orm = newOrm(0.5, 0.62);

  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const x = cx * cell + cell / 2;
      const y = cy * cell + cell / 2;
      // Raised bar bevel around each cell: lit on top/left, shaded bottom/right.
      ctx.fillStyle = 'rgba(190,205,225,0.13)';
      ctx.fillRect(cx * cell, cy * cell, cell, 1.5);
      ctx.fillRect(cx * cell, cy * cell, 1.5, cell);
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(cx * cell, (cy + 1) * cell - 1.5, cell, 1.5);
      ctx.fillRect((cx + 1) * cell - 1.5, cy * cell, 1.5, cell);
      // Hole: dark rim at the top-left (depth), light grey floor visible at the bottom.
      ctx.fillStyle = 'rgb(22,26,32)';
      ctx.beginPath();
      ctx.arc(x, y, radius + 1.6, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(x + 2.5, y + 3, 1, x, y, radius);
      g.addColorStop(0, 'rgb(210,218,228)');
      g.addColorStop(0.65, 'rgb(172,182,196)');
      g.addColorStop(1, 'rgb(104,114,130)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      orm.ctx.fillStyle = ormStyle(0.9, 0);
      orm.ctx.beginPath();
      orm.ctx.arc(x, y, radius + 1.6, 0, Math.PI * 2);
      orm.ctx.fill();
    }
  }
  addNoise(ctx, f.grain, 22); // the speckle visible inside the holes
  return { map: canvas, orm: orm.canvas };
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                  */
/* -------------------------------------------------------------------------- */

function toTexture(canvas: HTMLCanvasElement, isColour: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = ANISOTROPY;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/** Build the shared material set. Textures are painted here, uploaded to the GPU on first use. */
export function createMaterials(): Materials {
  const textures: THREE.Texture[] = [];
  const colourMap = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const t = toTexture(canvas, true);
    textures.push(t);
    return t;
  };
  const dataMap = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const t = toTexture(canvas, false);
    textures.push(t);
    return t;
  };

  const fields = createFields();
  const materials = new Map<MaterialKind, THREE.MeshStandardMaterial>();

  materials.set('white', new THREE.MeshStandardMaterial({
    name: 'rf-white',
    map: colourMap(paintWhite(fields)),
    roughness: 0.9,
    metalness: 0,
  }));

  materials.set('roof', new THREE.MeshStandardMaterial({
    name: 'rf-roof',
    map: colourMap(paintRoof(fields)),
    roughness: 0.95,
    metalness: 0,
  }));

  materials.set('concrete', new THREE.MeshStandardMaterial({
    name: 'rf-concrete',
    map: colourMap(paintConcrete(fields)),
    roughness: 0.93,
    metalness: 0,
  }));

  materials.set('trim', new THREE.MeshStandardMaterial({
    name: 'rf-trim',
    map: colourMap(paintTrim(fields)),
    roughness: 0.45,
    metalness: 0.3,
  }));

  const facade = paintFacade(fields);
  const facadeOrm = dataMap(facade.orm);
  materials.set('facade', new THREE.MeshStandardMaterial({
    name: 'rf-facade',
    map: colourMap(facade.map),
    roughnessMap: facadeOrm,
    metalnessMap: facadeOrm,
    roughness: 1,
    metalness: 1,
  }));

  const glass = paintGlass(fields);
  const glassOrm = dataMap(glass.orm);
  materials.set('glass', new THREE.MeshStandardMaterial({
    name: 'rf-glass',
    map: colourMap(glass.map),
    roughnessMap: glassOrm,
    metalnessMap: glassOrm,
    roughness: 1,
    metalness: 1,
    // Metals have no diffuse term, so their brightness is albedo x reflected environment.
    // (material.envMapIntensity is ignored for scene.environment in three r163+, so the
    // reflection strength is raised through the colour multiplier instead.)
    color: new THREE.Color(1.3, 1.3, 1.3),
  }));

  materials.set('red', new THREE.MeshStandardMaterial({
    name: 'rf-red',
    map: colourMap(paintRed(fields)),
    roughness: 0.5,
    metalness: 0,
    emissive: new THREE.Color(0xe2232b),
    emissiveIntensity: 0.08, // keeps red alive inside shadow
  }));

  materials.set('darkGray', new THREE.MeshStandardMaterial({
    name: 'rf-darkGray',
    map: colourMap(paintDarkGray(fields)),
    roughness: 0.55,
    metalness: 0.35,
  }));

  const grate = paintGrate(fields);
  const grateOrm = dataMap(grate.orm);
  materials.set('grate', new THREE.MeshStandardMaterial({
    name: 'rf-grate',
    map: colourMap(grate.map),
    roughnessMap: grateOrm,
    metalnessMap: grateOrm,
    roughness: 1,
    metalness: 1,
  }));

  materials.set('black', new THREE.MeshStandardMaterial({
    name: 'rf-black',
    color: 0x14171b,
    roughness: 0.8,
    metalness: 0,
  }));

  return {
    get(kind: MaterialKind): THREE.Material {
      const material = materials.get(kind);
      if (!material) throw new Error(`Materials: unknown kind "${kind}"`);
      return material;
    },
    dispose(): void {
      for (const material of materials.values()) material.dispose();
      materials.clear();
      for (const texture of textures) texture.dispose();
      textures.length = 0;
    },
  };
}
