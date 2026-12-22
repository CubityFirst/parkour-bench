/**
 * Shared procedural materials (canvas-generated textures, no external assets).
 *
 * One material per `MaterialKey`. Colours come from `Palette.ts`; the textures only add
 * construction detail (joints, seams, courses) and fine grain, because the golden-hour
 * lighting is what gives the surfaces their shape.
 *
 * Contrast budget. The sun puts pale surfaces on the shoulder of the filmic tone curve, where
 * a texel has to be about half as bright as its surroundings to show up a few percent darker
 * on screen; the same texel in shade reads more than twice as strongly. So broad tone changes
 * (mottling, staining) stay faint - they only appear in shade, as grain - while the thin
 * lines that draw the construction (joints, seams, laps) are painted dark and crisp.
 *
 * Conventions shared with `LevelMeshBuilder`:
 *  - UVs are world metres divided by `tileSize(key)`, so one UV unit is one texture tile.
 *  - Every material multiplies by vertex colours (baked ambient occlusion, white = open).
 *  - Tower materials tile once per 4 m storey of a 4 m bay. Which windows are lit, and the
 *    slight tilt of each glass pane, come from a per-window hash in the shader, so a tower
 *    never shows a repeating pattern however large it is.
 */
import {
  CanvasTexture,
  Color,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  type ColorSpace,
  type MeshStandardMaterialParameters,
  type Texture,
} from 'three';
import { CANYON_UNIFORMS } from './Lighting';
import { PALETTE } from './Palette';
import type { MaterialKey, MaterialLibrary } from './types';

export interface MaterialOptions {
  /** Max anisotropic filtering supported by the renderer (use `renderer.capabilities.getMaxAnisotropy()`). */
  anisotropy?: number;
}

/** Metres covered by one texture repeat. */
const TILE_METRES: Record<MaterialKey, number> = {
  plaster: 4,
  sandstone: 4,
  concrete: 4,
  roof: 4,
  paver: 4,
  metal: 2,
  metalDark: 2,
  grate: 1,
  solar: 1,
  foliage: 2,
  wood: 2,
  accent: 2,
  accentGlow: 2,
  glassBronze: 4,
  glassSmoke: 4,
  facadeIvory: 4,
  facadeSand: 4,
  facadeConcrete: 4,
  street: 16,
};

/** How strongly each material picks up the sky reflection map (strong on glass and metal, faint elsewhere). */
const ENVIRONMENT_INTENSITY: Record<MaterialKey, number> = {
  plaster: 0.3,
  sandstone: 0.3,
  concrete: 0.3,
  roof: 0.3,
  paver: 0.3,
  metal: 1.0,
  metalDark: 0.6,
  grate: 0.3,
  solar: 0.9,
  foliage: 0.25,
  wood: 0.3,
  // None: the mirrored horizon is what washed the sunlit Wayline out to a pale mint.
  accent: 0,
  accentGlow: 0,
  glassBronze: 1.35,
  glassSmoke: 1.5,
  facadeIvory: 1.0,
  facadeSand: 1.0,
  facadeConcrete: 1.0,
  street: 0.25,
};

/** Linear-light multiplier per channel. */
type Tint = readonly [number, number, number];

/**
 * Pigment calibration, measured in the game's own lighting. A low amber sun under a filmic
 * tone curve shows a surface painted in its palette colour far paler and warmer than that
 * colour: every stone ends up the same cream. So each albedo is its palette colour times the
 * factor below, chosen so that a wall in full sun displays the palette colour's brightness.
 * The warm stones (sandstone, pavers, timber) have their hue corrected only part of the way:
 * they should still pick up the gold of the light. The greys are corrected in full, or concrete
 * and steel turn tan and umber in the sun; they come out faintly cool in the shade instead.
 * Plaster and roof membrane are the reference the lighting is balanced on and need none.
 */
const METAL_PIGMENT: Tint = [0.64, 0.82, 0.99];
const GRATE_PIGMENT: Tint = [0.2, 0.36, 0.76];
const SURFACE_PIGMENT: Partial<Record<MaterialKey, Tint>> = {
  sandstone: [0.53, 0.54, 0.6],
  concrete: [0.43, 0.56, 0.79],
  paver: [0.68, 0.74, 0.83],
  metal: METAL_PIGMENT,
  metalDark: [0.25, 0.39, 0.73],
  grate: GRATE_PIGMENT,
  // Neutral: a panel is blue-black because of the sky it mirrors, not because of its paint.
  solar: [0.33, 0.38, 0.39],
  foliage: [0.59, 0.72, 0.9],
  wood: [0.47, 0.51, 0.62],
  street: [0.42, 0.59, 0.95],
  // The Wayline must show as PALETTE.accent in full sun: a much deeper pigment than the colour
  // it displays, and a touch bluer, because amber light pulls teal toward green.
  accent: [0.32, 0.27, 0.36],
};

/** The same calibration for the solid walls of the towers (applied when their tiles are painted). */
const FACADE_PIGMENT = {
  facadeIvory: [0.7, 0.71, 0.7],
  facadeSand: [0.46, 0.49, 0.56],
  facadeConcrete: [0.42, 0.48, 0.58],
} as const satisfies Partial<Record<MaterialKey, Tint>>;

const TILE_PX = 512;
/** Anisotropy beyond this costs fill rate without a visible gain on these low-contrast textures. */
const MAX_ANISOTROPY = 8;

// ---------------------------------------------------------------------------------------------
// Colour and random helpers
// ---------------------------------------------------------------------------------------------

/** sRGB colour, channels 0..255. */
type Rgb = readonly [number, number, number];

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

function rgb(hex: number): Rgb {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Brightens (> 1) or darkens (< 1) a colour. */
function shade(color: Rgb, factor: number): Rgb {
  return [Math.min(255, color[0] * factor), Math.min(255, color[1] * factor), Math.min(255, color[2] * factor)];
}

/** A palette colour as a calibrated pigment (see `SURFACE_PIGMENT`). */
function pigment(hex: number, tint: Tint): Color {
  const color = new Color(hex);
  return color.setRGB(color.r * tint[0], color.g * tint[1], color.b * tint[2]);
}

/** The same, as canvas channels. */
function pigmentRgb(hex: number, tint: Tint): Rgb {
  const { r, g, b } = pigment(hex, tint).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
  return [r * 255, g * 255, b * 255];
}

function css(color: Rgb, alpha = 1): string {
  return `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${alpha})`;
}

/** Deterministic random numbers (mulberry32): every start-up paints identical textures. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Materials: 2D canvas is not available');
  return ctx;
}

// ---------------------------------------------------------------------------------------------
// Tileable noise, generated once and composited into every texture by the canvas (fast)
// ---------------------------------------------------------------------------------------------

/**
 * A signed noise field split into two translucent layers: `dark` is black where the field is
 * negative, `light` is white where it is positive. Drawing both with a small alpha varies the
 * brightness around the base colour without shifting its average.
 */
interface NoisePair {
  dark: HTMLCanvasElement;
  light: HTMLCanvasElement;
}

interface NoiseBank {
  /** Per-pixel white noise: fine grain / speckle. */
  grain: NoisePair;
  /** Soft multi-octave blotches: trowel mottling, staining, bedding. */
  mottle: NoisePair;
  /** Row-constant hairlines: the brushing of sheet metal. */
  hairline: NoisePair;
  /** Row-constant soft bands a few rows wide: wood grain. */
  band: NoisePair;
}

function noisePair(width: number, height: number, sample: (x: number, y: number) => number): NoisePair {
  const dark = createCanvas(width, height);
  const light = createCanvas(width, height);
  const darkCtx = context2d(dark);
  const lightCtx = context2d(light);
  const darkPixels = darkCtx.createImageData(width, height);
  const lightPixels = lightCtx.createImageData(width, height);
  lightPixels.data.fill(255);
  for (let y = 0, offset = 3; y < height; y++) {
    for (let x = 0; x < width; x++, offset += 4) {
      const value = sample(x, y);
      darkPixels.data[offset] = value < 0 ? -value * 255 : 0;
      lightPixels.data[offset] = value > 0 ? value * 255 : 0;
    }
  }
  darkCtx.putImageData(darkPixels, 0, 0);
  lightCtx.putImageData(lightPixels, 0, 0);
  return { dark, light };
}

/** Tileable value noise (-1..1): `octaves` layers, the coarsest with `baseCells` lattice cells per side. */
function valueNoise(size: number, baseCells: number, octaves: number, random: () => number): Float32Array {
  const field = new Float32Array(size * size);
  let amplitude = 1;
  let amplitudeSum = 0;
  for (let octave = 0; octave < octaves; octave++) {
    const cells = baseCells << octave;
    const lattice = new Float32Array(cells * cells);
    for (let i = 0; i < lattice.length; i++) lattice[i] = random() * 2 - 1;
    const scale = cells / size;
    for (let y = 0; y < size; y++) {
      const fy = y * scale;
      const y0 = Math.floor(fy);
      const y1 = (y0 + 1) % cells;
      const ty = (fy - y0) * (fy - y0) * (3 - 2 * (fy - y0));
      for (let x = 0; x < size; x++) {
        const fx = x * scale;
        const x0 = Math.floor(fx);
        const x1 = (x0 + 1) % cells;
        const tx = (fx - x0) * (fx - x0) * (3 - 2 * (fx - x0));
        const top = lattice[y0 * cells + x0] + (lattice[y0 * cells + x1] - lattice[y0 * cells + x0]) * tx;
        const bottom = lattice[y1 * cells + x0] + (lattice[y1 * cells + x1] - lattice[y1 * cells + x0]) * tx;
        field[y * size + x] += (top + (bottom - top) * ty) * amplitude;
      }
    }
    amplitudeSum += amplitude;
    amplitude *= 0.5;
  }
  // Summed value noise rarely reaches its bounds: stretch it so the layer alphas mean what they say.
  const gain = 1.7 / amplitudeSum;
  for (let i = 0; i < field.length; i++) field[i] = Math.max(-1, Math.min(1, field[i] * gain));
  return field;
}

function createNoiseBank(): NoiseBank {
  const random = createRandom(0x0d12af7);
  const mottleSize = 256;
  const mottleField = valueNoise(mottleSize, 4, 4, random);
  // Both streak layers are constant along X. Hairlines change every row; bands hold for a few rows.
  const hairlineRows = new Float32Array(TILE_PX);
  const bandRows = new Float32Array(TILE_PX);
  let band = 0;
  for (let y = 0; y < TILE_PX; y++) {
    if (y % 5 === 0) band = random() * 2 - 1;
    hairlineRows[y] = random() * 2 - 1;
    bandRows[y] = (random() * 2 - 1) * 0.5 + band * 0.5;
  }
  return {
    grain: noisePair(256, 256, () => random() * 2 - 1),
    mottle: noisePair(mottleSize, mottleSize, (x, y) => mottleField[y * mottleSize + x]),
    hairline: noisePair(4, TILE_PX, (_x, y) => hairlineRows[y]),
    band: noisePair(4, TILE_PX, (_x, y) => bandRows[y]),
  };
}

// ---------------------------------------------------------------------------------------------
// Tile painter
// ---------------------------------------------------------------------------------------------

/** A square, seamlessly tiling canvas. Everything drawn across an edge is repeated on the other side. */
class Tile {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** Pixels per metre. */
  readonly ppm: number;

  constructor(
    readonly size: number,
    metres: number,
  ) {
    this.canvas = createCanvas(size, size);
    this.ctx = context2d(this.canvas);
    this.ppm = size / metres;
  }

  fill(color: Rgb): void {
    this.ctx.fillStyle = css(color);
    this.ctx.fillRect(0, 0, this.size, this.size);
  }

  /** Rectangle in pixels, wrapped around the tile edges. */
  rect(x: number, y: number, width: number, height: number, color: Rgb, alpha = 1): void {
    const { ctx, size } = this;
    ctx.fillStyle = css(color, alpha);
    for (let offsetY = -size; offsetY <= size; offsetY += size) {
      if (y + offsetY >= size || y + offsetY + height <= 0) continue;
      for (let offsetX = -size; offsetX <= size; offsetX += size) {
        if (x + offsetX >= size || x + offsetX + width <= 0) continue;
        ctx.fillRect(x + offsetX, y + offsetY, width, height);
      }
    }
  }

  /** Full-width line centred on `y`. */
  hLine(y: number, thickness: number, color: Rgb, alpha = 1): void {
    this.rect(0, y - thickness / 2, this.size, thickness, color, alpha);
  }

  /** Full-height line centred on `x`. */
  vLine(x: number, thickness: number, color: Rgb, alpha = 1): void {
    this.rect(x - thickness / 2, 0, thickness, this.size, color, alpha);
  }

  /** Vertical fade inside a rectangle, from `topAlpha` to `bottomAlpha` of `color`. */
  fade(x: number, y: number, width: number, height: number, color: Rgb, topAlpha: number, bottomAlpha: number): void {
    const gradient = this.ctx.createLinearGradient(0, y, 0, y + height);
    gradient.addColorStop(0, css(color, topAlpha));
    gradient.addColorStop(1, css(color, bottomAlpha));
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(x, y, width, height);
  }

  /** Filled disc, wrapped around the tile edges. */
  dot(x: number, y: number, radius: number, color: Rgb, alpha = 1): void {
    const { ctx, size } = this;
    ctx.fillStyle = css(color, alpha);
    ctx.beginPath();
    for (let offsetY = -size; offsetY <= size; offsetY += size) {
      if (y + offsetY - radius >= size || y + offsetY + radius <= 0) continue;
      for (let offsetX = -size; offsetX <= size; offsetX += size) {
        if (x + offsetX - radius >= size || x + offsetX + radius <= 0) continue;
        ctx.moveTo(x + offsetX + radius, y + offsetY);
        ctx.arc(x + offsetX, y + offsetY, radius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  /**
   * Varies the brightness with a tileable noise layer: up to `darkAlpha` darker and `lightAlpha`
   * lighter. The scale must keep the noise period a divisor of the tile size; `shift` moves the
   * pattern so two materials never show the same blotches.
   */
  noise(pair: NoisePair, darkAlpha: number, lightAlpha: number, scaleX = 1, scaleY = scaleX, shift = 0): void {
    const { ctx, size } = this;
    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.translate(shift, shift * 0.6);
    for (const [layer, alpha] of [
      [pair.dark, darkAlpha],
      [pair.light, lightAlpha],
    ] as const) {
      const pattern = alpha > 0 ? ctx.createPattern(layer, 'repeat') : null;
      if (!pattern) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pattern;
      ctx.fillRect(-shift, -shift * 0.6, size / scaleX, size / scaleY);
    }
    ctx.restore();
  }
}

/**
 * Tangent-space normal map painter for rectilinear relief (joints, slats, board gaps).
 * The canvas X axis is +U and the canvas Y axis is -V, hence the flipped green channel.
 */
class NormalTile {
  readonly tile: Tile;

  constructor(size: number, metres: number) {
    this.tile = new Tile(size, metres);
    this.tile.fill([128, 128, 255]);
  }

  private static encode(tiltU: number, tiltV: number): Rgb {
    const z = Math.sqrt(Math.max(0, 1 - tiltU * tiltU - tiltV * tiltV));
    return [128 + tiltU * 127, 128 + tiltV * 127, 128 + z * 127];
  }

  /** A band whose surface leans by `tiltU`, `tiltV` (sine of the angle, positive = toward +U / up). */
  band(x: number, y: number, width: number, height: number, tiltU: number, tiltV: number): void {
    this.tile.rect(x, y, width, height, NormalTile.encode(tiltU, tiltV));
  }

  /** Recessed horizontal joint between `x0` and `x1`: its upper wall faces down, its lower wall faces up. */
  grooveH(y: number, x0: number, x1: number, width: number, depth: number): void {
    this.band(x0, y - width / 2, x1 - x0, width / 2, 0, -depth);
    this.band(x0, y, x1 - x0, width / 2, 0, depth);
  }

  /** Recessed vertical joint between `y0` and `y1`: its left wall faces right and vice versa. */
  grooveV(x: number, y0: number, y1: number, width: number, depth: number): void {
    this.band(x - width / 2, y0, width / 2, y1 - y0, depth, 0);
    this.band(x, y0, width / 2, y1 - y0, -depth, 0);
  }
}

// ---------------------------------------------------------------------------------------------
// Playable architecture
// ---------------------------------------------------------------------------------------------

/** Smooth ivory render in 4 m x 2 m panels: faint trowel mottling and hairline joints. */
function paintPlaster(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.plaster);
  const base = rgb(PALETTE.plaster);
  tile.fill(base);
  tile.noise(noise.mottle, 0.05, 0.04, 2);
  tile.noise(noise.mottle, 0.03, 0.025, 1, 1, 41);
  tile.noise(noise.grain, 0.035, 0.03);

  const joint = shade(base, 0.58);
  const courseHeight = 2 * tile.ppm;
  for (let course = 0; course < 2; course++) {
    const y = course * courseHeight;
    tile.hLine(y, 2, joint, 0.9);
    tile.hLine(y + 2, 1, WHITE, 0.4); // catch-light on the lower arris of the joint
    // Running bond: the vertical joint of every other course sits half a panel along.
    const x = course * (tile.size / 2);
    tile.rect(x - 1, y, 2, courseHeight, joint, 0.8);
  }
  return tile.canvas;
}

/** Honey sandstone ashlar: alternating tall and short courses of slightly different blocks. */
function paintSandstone(noise: NoiseBank): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const tile = new Tile(TILE_PX, TILE_METRES.sandstone);
  const relief = new NormalTile(TILE_PX, TILE_METRES.sandstone);
  const random = createRandom(0x5a9d57);
  const base = rgb(PALETTE.sandstone);
  const warm = rgb(0xd3b082);
  const pale = rgb(0xe8d8b6);
  const blockLength = tile.ppm; // 1 m
  const courseHeights = [0.625 * tile.ppm, 0.375 * tile.ppm];
  const joints: Array<{ x: number; y: number; height: number }> = [];

  tile.fill(base);
  let y = 0;
  for (let course = 0; course < 8; course++) {
    const height = courseHeights[course % 2];
    // Each course is shifted against its neighbours so no vertical joint lines up (running bond).
    const start = ((course * 5) % 8) * (blockLength / 8);
    for (let block = 0; block < 4; block++) {
      const tint = mix(base, random() < 0.5 ? warm : pale, random() * 0.3);
      const x = start + block * blockLength;
      tile.rect(x, y, blockLength, height, shade(tint, 0.965 + random() * 0.07));
      joints.push({ x, y, height });
    }
    y += height;
  }
  tile.noise(noise.mottle, 0.06, 0.05, 2, 0.5, 17); // stretched sideways: sedimentary bedding
  tile.noise(noise.grain, 0.055, 0.045);

  const mortar = shade(base, 0.72);
  y = 0;
  for (let course = 0; course < 8; course++) {
    tile.hLine(y, 2.5, mortar, 0.7);
    relief.grooveH(y, 0, tile.size, 5, 0.45);
    y += courseHeights[course % 2];
  }
  for (const joint of joints) {
    tile.rect(joint.x - 1.25, joint.y, 2.5, joint.height, mortar, 0.6);
    relief.grooveV(joint.x, joint.y, joint.y + joint.height, 5, 0.45);
  }
  return { color: tile.canvas, normal: relief.tile.canvas };
}

/** Cast concrete: 2 m x 1 m formwork panels with seams and tie holes, faint rain staining. */
function paintConcrete(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.concrete);
  const random = createRandom(0xc0c7e7);
  const base = rgb(PALETTE.concrete);
  const panelWidth = 2 * tile.ppm;
  const panelHeight = tile.ppm;

  tile.fill(base);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 2; column++) {
      tile.rect(column * panelWidth, row * panelHeight, panelWidth, panelHeight, shade(base, 0.975 + random() * 0.05));
    }
  }
  tile.noise(noise.mottle, 0.075, 0.035, 0.5, 2, 23); // stretched downwards: rain streaks
  tile.noise(noise.mottle, 0.04, 0.03, 2);
  tile.noise(noise.grain, 0.055, 0.045);
  for (let pore = 0; pore < 260; pore++) {
    tile.dot(random() * tile.size, random() * tile.size, 0.5 + random() * 0.9, shade(base, 0.6), 0.3);
  }

  const seam = shade(base, 0.62);
  for (let row = 0; row < 4; row++) {
    tile.hLine(row * panelHeight, 2, seam, 0.55);
    tile.hLine(row * panelHeight + 2, 1, WHITE, 0.25);
  }
  for (let column = 0; column < 2; column++) {
    tile.vLine(column * panelWidth, 2, seam, 0.55);
    tile.vLine(column * panelWidth + 2, 1, WHITE, 0.22);
  }
  // Formwork tie holes: four per panel, each a small shadowed recess with a lit lower lip.
  const inset = 0.25 * tile.ppm;
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 2; column++) {
      for (const holeX of [inset, panelWidth - inset]) {
        for (const holeY of [inset, panelHeight - inset]) {
          const x = column * panelWidth + holeX;
          const y = row * panelHeight + holeY;
          tile.dot(x, y + 1, 3.2, WHITE, 0.2);
          tile.dot(x, y, 2.8, shade(base, 0.55), 0.55);
        }
      }
    }
  }
  return tile.canvas;
}

/**
 * Pale roof membrane: fine mineral speckle, and 2 m wide sheets welded with a lap. The laps are
 * the lines the player runs over, so they are what conveys speed on an otherwise plain floor.
 */
function paintRoof(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.roof);
  const random = createRandom(0x700f51);
  const base = rgb(PALETTE.roof);
  const sheetWidth = 2 * tile.ppm;
  const lapWidth = 0.09 * tile.ppm;
  const edge = shade(base, 0.55);

  tile.fill(base);
  tile.rect(0, 0, tile.size, sheetWidth, shade(base, 0.97)); // every other run is from a different roll
  tile.noise(noise.mottle, 0.04, 0.03, 2, 2, 89);
  tile.noise(noise.grain, 0.085, 0.07);
  for (let chip = 0; chip < 700; chip++) {
    const light = random() < 0.45;
    tile.dot(random() * tile.size, random() * tile.size, 0.6 + random() * 0.9, light ? WHITE : shade(base, 0.55), 0.4);
  }

  for (let sheet = 0; sheet < 2; sheet++) {
    const y = sheet * sheetWidth;
    // The upper sheet overlaps the lower one: a smoother welded band, then the shadowed step down.
    tile.rect(0, y, tile.size, lapWidth, WHITE, 0.1);
    tile.hLine(y, 1, WHITE, 0.25);
    tile.hLine(y + lapWidth, 2, edge, 0.85);
    tile.fade(0, y + lapWidth + 1, tile.size, 0.07 * tile.ppm, edge, 0.2, 0);
    // End laps of the sheets, staggered from one run to the next.
    const x = (0.3 + sheet * 0.5) * tile.size;
    tile.rect(x, y + lapWidth, lapWidth, sheetWidth - lapWidth, WHITE, 0.09);
    tile.rect(x + lapWidth, y + lapWidth, 2, sheetWidth - lapWidth, edge, 0.7);
  }
  return tile.canvas;
}

/** Walkway pavers: a 0.5 m grid of slightly varied slabs with recessed joints. */
function paintPaver(noise: NoiseBank): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const tile = new Tile(TILE_PX, TILE_METRES.paver);
  const relief = new NormalTile(TILE_PX, TILE_METRES.paver);
  const random = createRandom(0x9a7e12);
  const base = rgb(PALETTE.paver);
  const warm = rgb(0xc4b192);
  const cool = rgb(0xcfc6b4);
  const slab = 0.5 * tile.ppm;
  const count = Math.round(tile.size / slab);

  tile.fill(base);
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      const tint = mix(base, random() < 0.5 ? warm : cool, random() * 0.45);
      tile.rect(column * slab, row * slab, slab, slab, shade(tint, 0.965 + random() * 0.07));
    }
  }
  tile.noise(noise.mottle, 0.035, 0.03, 1, 1, 59);
  tile.noise(noise.grain, 0.06, 0.05);
  const joint = shade(base, 0.62);
  for (let line = 0; line < count; line++) {
    const position = line * slab;
    tile.hLine(position, 2.5, joint, 0.65);
    tile.vLine(position, 2.5, joint, 0.65);
    tile.hLine(position + 2.5, 1, WHITE, 0.16); // worn arris catching the light
    tile.vLine(position + 2.5, 1, WHITE, 0.16);
    relief.grooveH(position, 0, tile.size, 5, 0.42);
    relief.grooveV(position, 0, tile.size, 5, 0.42);
  }
  return { color: tile.canvas, normal: relief.tile.canvas };
}

/** Light brushed aluminium sheet with folded seams every metre. */
function paintMetal(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.metal);
  const base = rgb(PALETTE.metal);
  tile.fill(base);
  // Kept faint: strong streaks on a warm-lit sheet read as wood grain, not as brushing.
  tile.noise(noise.hairline, 0.035, 0.03);
  tile.noise(noise.hairline, 0.02, 0.018, 1, 0.5, 131);
  tile.noise(noise.mottle, 0.02, 0.02, 2, 0.25, 7); // slow drift along the brushing direction
  const seam = shade(base, 0.5);
  for (const x of [0, tile.size / 2]) {
    tile.vLine(x, 2, seam, 0.6);
    tile.vLine(x + 2.5, 1.5, WHITE, 0.45);
  }
  tile.hLine(0, 2, seam, 0.5);
  tile.hLine(2.5, 1.5, WHITE, 0.36);
  return tile.canvas;
}

/** Dark umber painted steel: just the tooth of the paint. */
function paintMetalDark(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX / 2, TILE_METRES.metalDark);
  tile.fill(rgb(PALETTE.metalDark));
  tile.noise(noise.mottle, 0.03, 0.02, 1, 1, 13);
  tile.noise(noise.grain, 0.04, 0.03);
  return tile.canvas;
}

/** Brightness of a louvre blade's paint as a share of the bare sheet metal of the casings ('metal'). */
const GRATE_BLADE_TONE = 0.28;

/**
 * Vent louvre: eight slanted blades per metre, each with a lit face over a shadowed gap.
 *
 * Only the gaps are the near-black of the palette entry. The blades are dark-coated sheet steel,
 * several times lighter: drawn in that black as well, a louvre in shade was one flat black field
 * with no blade to be seen, and a door-sized one beside the route read as a hole in the wall.
 */
function paintGrate(noise: NoiseBank): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const tile = new Tile(TILE_PX, TILE_METRES.grate);
  const relief = new NormalTile(TILE_PX, TILE_METRES.grate);
  const base = rgb(PALETTE.grate);
  // The whole tile is multiplied by the pigment of the black, which is far bluer than the sheet
  // metal's. The blades are stored divided by it, so they come out in the hue of the casing they
  // sit in, in sun and in shade, instead of navy blue.
  const steel = pigmentRgb(PALETTE.metal, [
    (GRATE_BLADE_TONE * METAL_PIGMENT[0]) / GRATE_PIGMENT[0],
    (GRATE_BLADE_TONE * METAL_PIGMENT[1]) / GRATE_PIGMENT[1],
    (GRATE_BLADE_TONE * METAL_PIGMENT[2]) / GRATE_PIGMENT[2],
  ]);
  const pitch = tile.size / 8;
  const face = pitch * 0.6;
  const lip = pitch * 0.07;
  const { ctx } = tile;

  tile.fill(base);
  for (let blade = 0; blade < 8; blade++) {
    const y = blade * pitch;
    const faceShading = ctx.createLinearGradient(0, y, 0, y + face);
    faceShading.addColorStop(0, css(shade(steel, 1.15)));
    faceShading.addColorStop(1, css(shade(steel, 0.88)));
    ctx.fillStyle = faceShading;
    ctx.fillRect(0, y, tile.size, face);
    tile.rect(0, y + face, tile.size, lip, mix(steel, WHITE, 0.35));
    const gapShading = ctx.createLinearGradient(0, y + face + lip, 0, y + pitch);
    gapShading.addColorStop(0, css(shade(base, 0.3)));
    gapShading.addColorStop(1, css(shade(base, 0.62)));
    ctx.fillStyle = gapShading;
    ctx.fillRect(0, y + face + lip, tile.size, pitch - face - lip);
    relief.band(0, y, tile.size, face, 0, 0.4); // the blade leans back: its face looks up at the sky
    relief.band(0, y + face + lip, tile.size, pitch - face - lip, 0, -0.4);
  }
  // A slim stile every metre keeps long louvre runs from reading as plain stripes.
  const stile = 0.03 * tile.ppm;
  tile.vLine(0, stile, shade(steel, 1.1));
  tile.vLine(-stile / 2, 1.5, BLACK, 0.5);
  tile.vLine(stile / 2, 1.5, BLACK, 0.5);
  relief.band(-stile / 2, 0, stile, tile.size, 0, 0);
  tile.noise(noise.grain, 0.05, 0.03);
  return { color: tile.canvas, normal: relief.tile.canvas };
}

/** Photovoltaic module, one per metre: 25 cm blue-black cells, a thin silver grid, an aluminium frame. */
function paintSolar(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.solar);
  const random = createRandom(0x501a2);
  const base = rgb(PALETTE.solar);
  const blue = rgb(0x24406e);
  const silver = mix(rgb(PALETTE.metal), base, 0.35);
  const cell = tile.size / 4;
  const { ctx } = tile;

  tile.fill(base);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const x = column * cell;
      const y = row * cell;
      tile.rect(x, y, cell, cell, mix(base, blue, 0.12 + random() * 0.3));
      const sheen = ctx.createLinearGradient(x, y, x + cell, y + cell);
      sheen.addColorStop(0, css(WHITE, 0.09));
      sheen.addColorStop(1, css(WHITE, 0));
      ctx.fillStyle = sheen;
      ctx.fillRect(x, y, cell, cell);
    }
  }
  for (let finger = 0; finger < tile.size; finger += 8) tile.vLine(finger + 4, 1, silver, 0.07);
  for (let line = 0; line < 4; line++) {
    const position = line * cell;
    tile.hLine(position + cell / 3, 1.5, silver, 0.22); // busbars
    tile.hLine(position + (cell * 2) / 3, 1.5, silver, 0.22);
    tile.hLine(position, 2, silver, 0.5);
    tile.vLine(position, 2, silver, 0.5);
  }
  // Mono-crystalline cells have clipped corners, which shows as a small diamond at every crossing.
  ctx.fillStyle = css(silver, 0.5);
  const chamfer = 0.012 * tile.ppm;
  for (let row = 0; row <= 4; row++) {
    for (let column = 0; column <= 4; column++) {
      const x = column * cell;
      const y = row * cell;
      ctx.beginPath();
      ctx.moveTo(x - chamfer, y);
      ctx.lineTo(x, y - chamfer);
      ctx.lineTo(x + chamfer, y);
      ctx.lineTo(x, y + chamfer);
      ctx.closePath();
      ctx.fill();
    }
  }
  const frame = 0.014 * tile.ppm;
  tile.hLine(0, frame, rgb(PALETTE.metal), 0.6);
  tile.vLine(0, frame, rgb(PALETTE.metal), 0.6);
  tile.noise(noise.grain, 0.04, 0.02);
  return tile.canvas;
}

/**
 * Rooftop planting: small leaves layered from shade up to sunlit tips. The tones stay close
 * together and the leaves small, or a clipped hedge turns into a camouflage pattern.
 */
function paintFoliage(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.foliage);
  const random = createRandom(0xf011a6e);
  const base = rgb(PALETTE.foliage);
  const sunlit = rgb(0xa3b56a);
  const { ctx, size } = tile;
  tile.fill(shade(base, 0.74));

  const layers = [
    { count: 1500, radius: 8, tones: [shade(base, 0.8), shade(base, 0.86), shade(base, 0.92)] },
    { count: 1800, radius: 6, tones: [shade(base, 0.95), base, shade(base, 1.04)] },
    { count: 1200, radius: 4, tones: [mix(base, sunlit, 0.3), mix(base, sunlit, 0.5), shade(base, 1.07)] },
  ];
  for (const layer of layers) {
    for (const tone of layer.tones) {
      // One path per tone: thousands of leaves cost a handful of fills.
      ctx.fillStyle = css(tone);
      ctx.beginPath();
      for (let leaf = 0; leaf < layer.count / layer.tones.length; leaf++) {
        const x = random() * size;
        const y = random() * size;
        const length = layer.radius * (0.65 + random() * 0.6);
        const angle = random() * Math.PI;
        for (let offsetY = -size; offsetY <= size; offsetY += size) {
          if (y + offsetY - length >= size || y + offsetY + length <= 0) continue;
          for (let offsetX = -size; offsetX <= size; offsetX += size) {
            if (x + offsetX - length >= size || x + offsetX + length <= 0) continue;
            ctx.moveTo(x + offsetX + Math.cos(angle) * length, y + offsetY + Math.sin(angle) * length);
            ctx.ellipse(x + offsetX, y + offsetY, length, length * 0.5, angle, 0, Math.PI * 2);
          }
        }
      }
      ctx.fill();
    }
  }
  tile.noise(noise.mottle, 0.1, 0.04, 2, 2, 71); // soft clumps of shade
  tile.noise(noise.grain, 0.05, 0.03);
  return tile.canvas;
}

/** Timber boards, 12.5 cm wide and 2 m long, running along U: per-board tone, grain, staggered butt joints. */
function paintWood(noise: NoiseBank): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const tile = new Tile(TILE_PX, TILE_METRES.wood);
  const relief = new NormalTile(TILE_PX, TILE_METRES.wood);
  const random = createRandom(0x3b0a2d);
  const base = rgb(PALETTE.wood);
  const dark = rgb(0x93643c);
  const pale = rgb(0xbb8c5c);
  const boards = 16;
  const boardWidth = tile.size / boards;
  const butts: Array<{ x: number; y: number }> = [];

  tile.fill(base);
  for (let board = 0; board < boards; board++) {
    const y = board * boardWidth;
    // Each row is one length of timber per tile; its butt joint lands somewhere else in every row.
    const buttX = random() * tile.size;
    const tint = shade(mix(base, random() < 0.5 ? dark : pale, random() * 0.5), 0.95 + random() * 0.1);
    tile.rect(buttX, y, tile.size, boardWidth, tint);
    butts.push({ x: buttX, y });
  }
  tile.noise(noise.band, 0.11, 0.07);
  tile.noise(noise.mottle, 0.08, 0.06, 2, 0.25, 29); // long soft figure along the boards
  tile.noise(noise.grain, 0.04, 0.03);

  const gap = shade(base, 0.42);
  for (let board = 0; board < boards; board++) {
    const y = board * boardWidth;
    tile.hLine(y, 2.5, gap, 0.85);
    tile.hLine(y + 2.2, 1, WHITE, 0.14);
    relief.grooveH(y, 0, tile.size, 5, 0.5);
  }
  for (const butt of butts) {
    tile.rect(butt.x - 1, butt.y, 2, boardWidth, gap, 0.75);
    for (const side of [-7, 7]) {
      tile.dot(butt.x + side, butt.y + boardWidth * 0.28, 1.4, gap, 0.7); // fixings
      tile.dot(butt.x + side, butt.y + boardWidth * 0.72, 1.4, gap, 0.7);
    }
  }
  return { color: tile.canvas, normal: relief.tile.canvas };
}

/** Wayline paint: a clean saturated teal with only the faint tooth of a rolled coating. */
function paintAccent(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX / 2, TILE_METRES.accent);
  tile.fill(rgb(PALETTE.accent));
  tile.noise(noise.mottle, 0.035, 0.03, 1, 1, 97);
  tile.noise(noise.grain, 0.03, 0.025);
  return tile.canvas;
}

/**
 * Asphalt far below the roofs: plain worn aggregate. It is seen from a hundred metres up over
 * hundreds of metres, so anything with a shape would show the tile repeating; and it carries
 * no lane markings, because the city generator lays those out as geometry along its own
 * street grid, in both directions, and painted ones could never line up with them.
 */
function paintStreet(noise: NoiseBank): HTMLCanvasElement {
  const tile = new Tile(TILE_PX, TILE_METRES.street);
  tile.fill(rgb(PALETTE.street));
  tile.noise(noise.mottle, 0.03, 0.02, 2, 2, 5);
  tile.noise(noise.grain, 0.08, 0.06);
  return tile.canvas;
}

// ---------------------------------------------------------------------------------------------
// Towers
// ---------------------------------------------------------------------------------------------

/** Storey height and bay width of every tower material: one texture tile is one such module. */
const TOWER_MODULE_METRES = TILE_METRES.glassBronze;
/** Facades carry the finest drawn lines (mullions, frames) and can be seen at arm's length. */
const FACADE_PX = 1024;

/** What the lighting needs to know about a facade texel (see `FacadeTile.surface`). */
interface SurfaceLook {
  /** 1 where there is window glass (it can be lit from inside and mirrors the sky), 0 on solid wall. */
  window: number;
  roughness: number;
  metalness: number;
}

/**
 * A tower texture pair painted in one go: the colour tile, plus a half-resolution surface map
 * packed the way three.js samples it (G = roughness, B = metalness) with the otherwise unused
 * red channel carrying the window mask for the tower shader.
 */
class FacadeTile {
  readonly color: Tile;
  readonly surface: Tile;
  readonly size = FACADE_PX;

  constructor(wall: Rgb, wallLook: SurfaceLook) {
    this.color = new Tile(FACADE_PX, TOWER_MODULE_METRES);
    this.surface = new Tile(FACADE_PX / 2, TOWER_MODULE_METRES);
    this.surface.ctx.scale(0.5, 0.5); // painted in colour-tile pixels
    this.color.fill(wall);
    this.surface.ctx.fillStyle = FacadeTile.encode(wallLook);
    this.surface.ctx.fillRect(0, 0, FACADE_PX, FACADE_PX);
  }

  /** Pixels (of the colour tile) for a length in metres. */
  px(metres: number): number {
    return metres * this.color.ppm;
  }

  private static encode(look: SurfaceLook): string {
    return css([look.window * 255, look.roughness * 255, look.metalness * 255]);
  }

  /** Paints a rectangle (pixels of the colour tile, wrapped) on both layers. */
  region(x: number, y: number, width: number, height: number, color: Rgb, look: SurfaceLook): void {
    this.color.rect(x, y, width, height, color);
    const { ctx } = this.surface;
    ctx.fillStyle = FacadeTile.encode(look);
    for (const offsetY of [-FACADE_PX, 0, FACADE_PX]) {
      for (const offsetX of [-FACADE_PX, 0, FACADE_PX]) ctx.fillRect(x + offsetX, y + offsetY, width, height);
    }
  }

  /**
   * A pane of glass. It is shaded darker under its head, and its window mask fades toward the
   * floor so a lit room glows from the ceiling down rather than as a flat rectangle.
   */
  glass(x: number, y: number, width: number, height: number, color: Rgb, look: SurfaceLook, headShadow: number): void {
    this.region(x, y, width, height, color, look);
    this.color.fade(x, y, width, height * 0.45, BLACK, 0.16, 0);
    this.color.fade(x, y + height * 0.55, width, height * 0.45, WHITE, 0, 0.05);
    if (headShadow > 0) this.color.fade(x, y, width, headShadow, BLACK, 0.5, 0);
    const { ctx } = this.surface;
    const interior = ctx.createLinearGradient(0, y, 0, y + height);
    interior.addColorStop(0, 'rgb(255,255,255)');
    interior.addColorStop(1, 'rgb(90,255,255)');
    ctx.globalCompositeOperation = 'multiply'; // touches the red (window) channel only
    ctx.fillStyle = interior;
    ctx.fillRect(x, y, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** A film of dust that thickens toward the bottom of a rectangle: paler, and up to `roughness` rougher. */
  film(x: number, y: number, width: number, height: number, roughness: number): void {
    this.color.fade(x, y, width, height, WHITE, 0, 0.08);
    const { ctx } = this.surface;
    const dust = ctx.createLinearGradient(0, y, 0, y + height);
    dust.addColorStop(0, 'rgba(0,255,0,0)');
    dust.addColorStop(1, `rgba(0,255,0,${roughness})`);
    ctx.globalCompositeOperation = 'lighter'; // adds to the green (roughness) channel only
    ctx.fillStyle = dust;
    ctx.fillRect(x, y, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Hairline joint in the wall finish, across the whole tile (`y`) or down it (`x`), in pixels. */
  jointH(y: number, color: Rgb, alpha: number): void {
    this.color.hLine(y, this.px(0.016), color, alpha);
  }

  jointV(x: number, color: Rgb, alpha: number): void {
    this.color.vLine(x, this.px(0.013), color, alpha);
  }

  /** A projecting sill under an opening: a lit top edge and the shadow it throws on the wall below. */
  sill(x: number, y: number, width: number, wall: Rgb): void {
    const height = this.px(0.04);
    this.color.rect(x, y, width, height, shade(wall, 1.08));
    this.color.fade(x, y + height, width, this.px(0.075), BLACK, 0.22, 0);
  }

  canvases(): FacadeCanvases {
    return { color: this.color.canvas, surface: this.surface.canvas };
  }
}

interface FacadeCanvases {
  color: HTMLCanvasElement;
  surface: HTMLCanvasElement;
}

const FRAME_LOOK: SurfaceLook = { window: 0, roughness: 0.5, metalness: 0.45 };
/** Curtain-wall framing is satin anodised: glossier, and a low sun burns every mullion out to white. */
const CURTAIN_FRAME_LOOK: SurfaceLook = { window: 0, roughness: 0.68, metalness: 0.3 };
/** The rubber seal between a frame and its glass. */
const GASKET_LOOK: SurfaceLook = { window: 0, roughness: 0.95, metalness: 0 };

/**
 * Curtain wall: `panes` glass panes per bay between slim mullions, a spandrel band at every floor.
 *
 * It is drawn to hold up at arm's length, because a wall run passes half a metre from it: every
 * frame is a cap between two dark gaskets with a lit edge, the spandrel sits behind its own
 * shadow line, and the glass carries the dust that settles above each transom.
 */
function paintCurtainWall(options: {
  glass: Rgb;
  spandrel: Rgb;
  mullion: Rgb;
  panes: number;
  spandrelMetres: number;
  /** Height of a transom above the spandrel (metres), which divides every pane in two; 0 for none. */
  transomMetres: number;
  glassRoughness: number;
}): FacadeCanvases {
  const glassLook: SurfaceLook = { window: 1, roughness: options.glassRoughness, metalness: 1 };
  const facade = new FacadeTile(options.glass, glassLook);
  const { size } = facade;
  const paneWidth = size / options.panes;
  const spandrelHeight = facade.px(options.spandrelMetres);
  const glassHeight = size - spandrelHeight;
  const capWidth = facade.px(0.05);
  const gasket = facade.px(0.012);
  const gasketColor = shade(options.mullion, 0.3);
  const capLight = mix(options.mullion, WHITE, 0.22);

  /** A frame member centred on `at`: across the whole tile (`horizontal`) or down it. */
  const frame = (at: number, horizontal: boolean): void => {
    const strip = (offset: number, breadth: number, color: Rgb, look: SurfaceLook): void => {
      if (horizontal) facade.region(0, at + offset, size, breadth, color, look);
      else facade.region(at + offset, 0, breadth, size, color, look);
    };
    strip(-capWidth / 2 - gasket, capWidth + gasket * 2, gasketColor, GASKET_LOOK);
    strip(-capWidth / 2, capWidth, options.mullion, CURTAIN_FRAME_LOOK);
    // The arris of the cap that faces the light (the upper one, or the one toward +U).
    strip(horizontal ? -capWidth / 2 : capWidth / 2 - facade.px(0.01), facade.px(0.01), capLight, CURTAIN_FRAME_LOOK);
  };

  const transomY = options.transomMetres > 0 ? glassHeight - facade.px(options.transomMetres) : -1;
  for (let pane = 0; pane < options.panes; pane++) {
    facade.glass(pane * paneWidth, 0, paneWidth, glassHeight, options.glass, glassLook, 0);
  }
  // Dust settles on the glass just above every horizontal member and dulls the mirror there.
  for (const ledge of transomY > 0 ? [transomY, glassHeight] : [glassHeight]) {
    facade.film(0, ledge - facade.px(0.16), size, facade.px(0.16), 0.3);
  }

  facade.region(0, glassHeight, size, spandrelHeight, options.spandrel, {
    window: 0,
    roughness: options.glassRoughness + 0.2,
    metalness: 0.9,
  });
  // The spandrel panel sits a little behind the frame above it.
  facade.color.fade(0, glassHeight, size, facade.px(0.09), BLACK, 0.35, 0);

  frame(glassHeight, true);
  frame(0, true);
  if (transomY > 0) frame(transomY, true);
  for (let pane = 0; pane < options.panes; pane++) frame(pane * paneWidth, false);
  return facade.canvases();
}

const WINDOW_LOOK: SurfaceLook = { window: 1, roughness: 0.1, metalness: 0.8 };
const WALL_LOOK: SurfaceLook = { window: 0, roughness: 0.9, metalness: 0 };
/**
 * Window glass of the masonry towers. It is drawn as a tinted mirror, so this is the share of
 * the sky it reflects: lighter than `windowDark`, or every window would be a black hole.
 */
const WINDOW_GLASS = mix(rgb(PALETTE.windowDark), rgb(PALETTE.skyMid), 0.5);

/** Ivory tower: one continuous ribbon of glass per storey between smooth rendered spandrels. */
function paintFacadeIvory(noise: NoiseBank): FacadeCanvases {
  const wall = pigmentRgb(PALETTE.facadeIvory, FACADE_PIGMENT.facadeIvory);
  const facade = new FacadeTile(wall, WALL_LOOK);
  const { size } = facade;
  const joint = shade(wall, 0.72);
  const bandTop = facade.px(1.2);
  const bandHeight = facade.px(1.75);
  const mullionWidth = facade.px(0.05);

  facade.color.noise(noise.mottle, 0.045, 0.035, 4, 4, 19);
  facade.color.noise(noise.grain, 0.03, 0.025);
  facade.jointH(0, joint, 0.4); // one joint per floor, two cladding panels per bay
  for (const x of [size / 4, (size * 3) / 4]) facade.jointV(x, joint, 0.28);

  facade.glass(0, bandTop, size, bandHeight, WINDOW_GLASS, WINDOW_LOOK, facade.px(0.11));
  for (const x of [0, size / 2]) {
    facade.region(x - mullionWidth / 2, bandTop, mullionWidth, bandHeight, shade(WINDOW_GLASS, 0.5), FRAME_LOOK);
  }
  facade.color.rect(0, bandTop - facade.px(0.025), size, facade.px(0.025), shade(wall, 0.8)); // shadowed head
  facade.sill(0, bandTop + bandHeight, size, wall);
  return facade.canvases();
}

/** Sandstone tower: tall punched windows set deep into coursed stone, two per bay. */
function paintFacadeSand(noise: NoiseBank): FacadeCanvases {
  const wall = pigmentRgb(PALETTE.facadeSand, FACADE_PIGMENT.facadeSand);
  const facade = new FacadeTile(wall, { window: 0, roughness: 0.92, metalness: 0 });
  const { size } = facade;
  const cellWidth = size / 2;
  const windowWidth = facade.px(1.0);
  const windowHeight = facade.px(2.2);
  const windowTop = facade.px(0.85);
  const reveal = facade.px(0.05);
  const sillOverhang = facade.px(0.1);

  facade.color.noise(noise.mottle, 0.055, 0.045, 4, 1, 31);
  facade.color.noise(noise.grain, 0.04, 0.035);
  for (let course = 0; course < 8; course++) facade.jointH(course * (size / 8), shade(wall, 0.72), 0.3);

  for (let cell = 0; cell < 2; cell++) {
    const x = cell * cellWidth + (cellWidth - windowWidth) / 2;
    // The reveal (the stone thickness around the opening) reads as a darker frame...
    facade.color.rect(x - reveal, windowTop - reveal, windowWidth + reveal * 2, windowHeight + reveal, shade(wall, 0.78));
    // ...and the glass sits far enough back for the head to throw a deep shadow onto it.
    facade.glass(x, windowTop, windowWidth, windowHeight, WINDOW_GLASS, { ...WINDOW_LOOK, roughness: 0.14 }, facade.px(0.3));
    facade.sill(x - sillOverhang, windowTop + windowHeight, windowWidth + sillOverhang * 2, wall);
  }
  return facade.canvases();
}

/** Warm grey concrete frame: a regular grid of large windows between slim piers and deep beams. */
function paintFacadeConcrete(noise: NoiseBank): FacadeCanvases {
  const wall = pigmentRgb(PALETTE.facadeConcrete, FACADE_PIGMENT.facadeConcrete);
  const facade = new FacadeTile(wall, { window: 0, roughness: 0.88, metalness: 0 });
  const { size } = facade;
  const glass = mix(WINDOW_GLASS, rgb(PALETTE.glassSmoke), 0.3);
  const frame = shade(rgb(PALETTE.metalDark), 0.8);
  const joint = shade(wall, 0.7);
  const cellWidth = size / 2;
  const pier = facade.px(0.24);
  const windowWidth = cellWidth - pier * 2;
  const windowTop = facade.px(0.62);
  const windowHeight = facade.px(2.7);
  const frameWidth = facade.px(0.035);

  facade.color.noise(noise.mottle, 0.06, 0.035, 1, 4, 43); // stretched downwards: rain streaks
  facade.color.noise(noise.grain, 0.04, 0.035);
  facade.jointH(0, joint, 0.36); // precast joints: one per floor, one per pier
  for (const x of [0, cellWidth]) facade.jointV(x, joint, 0.3);

  for (let cell = 0; cell < 2; cell++) {
    const x = cell * cellWidth + pier;
    facade.region(x - frameWidth, windowTop - frameWidth, windowWidth + frameWidth * 2, windowHeight + frameWidth * 2, frame, FRAME_LOOK);
    facade.glass(x, windowTop, windowWidth, windowHeight, glass, { ...WINDOW_LOOK, roughness: 0.12 }, facade.px(0.16));
    facade.region(x, windowTop + windowHeight * 0.3, windowWidth, frameWidth, frame, FRAME_LOOK); // transom
    facade.color.fade(x - frameWidth, windowTop + windowHeight + frameWidth, windowWidth + frameWidth * 2, facade.px(0.06), BLACK, 0.18, 0);
  }
  return facade.canvases();
}

/** Per-material settings of the tower shader. */
interface TowerLook {
  /** Windows per texture tile, horizontally. Vertically there is always one row per storey. */
  panes: number;
  /** Share of windows lit from inside. */
  litShare: number;
  /** Random lean of each pane's reflection (sine of the angle): breaks the sky mirror up pane by pane. */
  paneTilt: number;
  /** Random brightness spread between panes. */
  paneTint: number;
  /**
   * Plain surface shown on upward-facing faces (a tower's roof must not have windows).
   * 'glassSmoke' is a glazed deck: dark, glossy and without mullions, which is also what makes
   * a flat box of that glass a roof light.
   */
  roof: 'roof' | 'paver' | 'concrete' | 'glassSmoke';
  /** How much of the glass is mirror; the rest is tinted body colour that the sun lights up. Default 1. */
  mirror?: number;
  /** Share of the sky's colour the glass mirrors (see `REFLECTION_FRAGMENT`). Default 1: a true mirror. */
  reflectionChroma?: number;
  /**
   * How far every pane bows (sine of the lean at its edge). No sheet of toughened glass is flat,
   * and the bend it puts into the reflection is what tells glass from a painted panel. Default 0.
   */
  paneBow?: number;
  /**
   * Lit rooms only show from this distance on (metres), fading in over the same distance again.
   * For mirror glass seen from a step away, where a lit pane is just a flat glowing slab. Default 0.
   */
  litFrom?: number;
}

/** Roughness of a glazed deck, and of every other kind of roof. */
const ROOF_GLASS_ROUGHNESS = 0.1;
const ROOF_ROUGHNESS = 0.92;

/** Colour (rgb) and roughness (w) of the surface a tower shows on its upward faces. */
function roofSurface(roof: TowerLook['roof']): Vector4 {
  const glazed = roof === 'glassSmoke';
  const color = pigment(PALETTE[roof], SURFACE_PIGMENT[roof] ?? [1, 1, 1]);
  return new Vector4(color.r, color.g, color.b, glazed ? ROOF_GLASS_ROUGHNESS : ROOF_ROUGHNESS);
}

/** Distance (metres) over which a facade loses its drawn detail, and how far the texture is blurred by then (mip levels). */
const FACADE_DETAIL_NEAR = 150;
const FACADE_DETAIL_FAR = 560;
const FACADE_DETAIL_BLUR = 3.2;

const TOWER_SHADER_PARS = /* glsl */ `
uniform vec4 uPaneLook; // x: panes per tile, y: lit share, z: reflection tilt, w: tint spread
uniform vec3 uFacadeDepth; // x, y: range over which detail fades, z: blur at the far end
uniform vec4 uRoof; // rgb: colour of upward faces, a: their roughness
uniform vec3 uGlassLook; // x: bow of every pane, y, z: range over which lit rooms fade in

vec3 paneHash( vec2 cell ) {
	vec3 p = fract( vec3( cell.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) );
	p += dot( p, p.yxz + 33.33 );
	return fract( ( p.xxy + p.yzz ) * p.zyx );
}
`;

/**
 * Depth layering. A facade is crisp at hand, simplified in the middle distance and a plain
 * silhouette on the skyline: its textures are sampled from coarser mip levels the further
 * away it is, until windows, bands and mullions have melted into the average tone of the wall.
 * (The haze alone leaves a kilometre of city striped like a barcode.)
 * Replaces the map chunk; the roughness and metalness chunks read the same blurred surface texel.
 */
const TOWER_SHADER_MAP = /* glsl */ `
float towerRange = length( vViewPosition );
float towerBlur = uFacadeDepth.z * smoothstep( uFacadeDepth.x, uFacadeDepth.y, towerRange );
diffuseColor *= texture2D( map, vMapUv, towerBlur );
`;

const TOWER_SHADER_ROUGHNESS = /* glsl */ `
vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv, towerBlur );
float roughnessFactor = roughness * texelRoughness.g;
`;

const TOWER_SHADER_METALNESS = /* glsl */ `
float metalnessFactor = metalness * texelRoughness.b;
`;

/**
 * Replaces the (unused) emissive-map chunk. It runs after the normal is known and before the
 * lighting reads the surface, which is where a window can still change all of them:
 *  - the surface map's red channel says where glass is;
 *  - a hash of the window's grid cell decides whether it is lit, tints it and leans its
 *    reflection a little. That randomness is faded out once windows shrink below a pixel,
 *    otherwise distant towers would sparkle;
 *  - a lit window mirrors less of the sky: the room shows through, and without this the warm
 *    light and the blue reflection would add up to a beige panel;
 *  - every pane bows, so the reflection bends inside it and breaks at its frame;
 *  - upward faces become a plain roof.
 */
const TOWER_SHADER_FRAGMENT = /* glsl */ `
{
	vec3 towerNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	float roofMask = smoothstep( 0.55, 0.8, abs( towerNormal.y ) );
	float glassMask = smoothstep( 0.05, 0.3, texelRoughness.r ) * ( 1.0 - roofMask );

	vec2 paneCoord = vRoughnessMapUv * vec2( uPaneLook.x, 1.0 );
	float paneDetail = 1.0 - smoothstep( 0.3, 0.9, max( fwidth( paneCoord.x ), fwidth( paneCoord.y ) ) );
	vec3 paneRandom = paneHash( floor( paneCoord ) );

	float lit = mix( uPaneLook.y, step( 1.0 - uPaneLook.y, paneRandom.x ), paneDetail );
	float glow = texelRoughness.r * ( 1.0 - roofMask ) * lit * smoothstep( uGlassLook.y, uGlassLook.z, towerRange );
	totalEmissiveRadiance *= glow * mix( 1.0, 0.5 + paneRandom.y, paneDetail );
	diffuseColor.rgb *= 1.0 - 0.65 * glow;

	float paneVariation = glassMask * paneDetail;
	diffuseColor.rgb *= 1.0 + ( paneRandom.z - 0.5 ) * uPaneLook.w * paneVariation;
	// Each pane leans its own way, and bows: flat in the middle, bending toward its edges.
	vec2 paneBow = fract( paneCoord ) - 0.5;
	paneBow *= abs( paneBow ) * uGlassLook.x;
	vec3 wallUp = mat3( viewMatrix ) * vec3( 0.0, 1.0, 0.0 );
	vec3 paneLean = mat3( viewMatrix ) * ( ( paneRandom - 0.5 ) * uPaneLook.z ) + cross( wallUp, normal ) * paneBow.x + wallUp * paneBow.y;
	normal = normalize( normal + paneLean * paneVariation );

	diffuseColor.rgb = mix( diffuseColor.rgb, uRoof.rgb * vColor.rgb * canyonShade(), roofMask );
	roughnessFactor = mix( roughnessFactor, uRoof.a, roofMask );
	metalnessFactor *= 1.0 - roofMask;
}
`;

// ---------------------------------------------------------------------------------------------
// Street-canyon shade (every material)
// ---------------------------------------------------------------------------------------------

const CANYON_VERTEX_PARS = /* glsl */ `
varying float vCanyonHeight;
`;

/** World height of the vertex, after the instance and model transforms. */
const CANYON_VERTEX = /* glsl */ `
{
	vec4 canyonPosition = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		canyonPosition = instanceMatrix * canyonPosition;
	#endif
	vCanyonHeight = ( modelMatrix * canyonPosition ).y;
}
`;

const CANYON_FRAGMENT_PARS = /* glsl */ `
uniform vec2 uCanyon; // x: street level, y: 1 / height over which the shade fades out
uniform vec3 uCanyonFloor;
varying float vCanyonHeight;

// Colour multiplier of the dusk between the buildings: full at street level, none above the rim.
// Eased at both ends: a straight ramp would end in a visible tide line across every facade.
vec3 canyonShade() {
	float open = clamp( ( vCanyonHeight - uCanyon.x ) * uCanyon.y, 0.0, 1.0 );
	return mix( uCanyonFloor, vec3( 1.0 ), open * open * ( 3.0 - 2.0 * open ) );
}
`;

const CANYON_FRAGMENT = /* glsl */ `
diffuseColor.rgb *= canyonShade();
`;

// ---------------------------------------------------------------------------------------------
// Neutral reflections (glossy materials that must not take on the sky's colours)
// ---------------------------------------------------------------------------------------------

const REFLECTION_FRAGMENT_PARS = /* glsl */ `
uniform float uReflectionChroma;
`;

/**
 * Runs once the environment has been sampled and before the surface reflects it. A mirror of
 * this sky is royal blue overhead and orange at the horizon: on dark glass, solar panels and
 * steel that makes a second and a third signal colour next to the Wayline. Such surfaces
 * reflect the sky's light but only a share of its colour; their own tint still applies.
 */
const REFLECTION_FRAGMENT = /* glsl */ `
radiance = mix( vec3( luminance( radiance ) ), radiance, uReflectionChroma );
`;

/**
 * Patches a library material's shader: the street-canyon shade for all of them (see
 * `CANYON_UNIFORMS` in Lighting.ts), the window logic and depth layering for towers, and
 * neutral reflections where `reflectionChroma` (the share of the sky's colour kept) is below 1.
 */
function applyWorldShader(material: MeshStandardMaterial, look: TowerLook | null, reflectionChroma: number): void {
  const neutral = reflectionChroma < 1;
  // The uniform objects are created once: a material can be compiled into several program
  // variants (fog, shadows, environment) and all of them must share these values.
  const towerUniforms = look && {
    uPaneLook: { value: new Vector4(look.panes, look.litShare, look.paneTilt, look.paneTint) },
    uFacadeDepth: { value: new Vector3(FACADE_DETAIL_NEAR, FACADE_DETAIL_FAR, FACADE_DETAIL_BLUR) },
    uRoof: { value: roofSurface(look.roof) },
    uGlassLook: { value: new Vector3(look.paneBow ?? 0, look.litFrom ?? 0, 2 * (look.litFrom ?? 0) + 1) },
  };
  const reflectionUniforms = neutral && { uReflectionChroma: { value: reflectionChroma } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, CANYON_UNIFORMS, towerUniforms, reflectionUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${CANYON_VERTEX_PARS}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${CANYON_VERTEX}`);
    const pars = CANYON_FRAGMENT_PARS + (look ? TOWER_SHADER_PARS : '') + (neutral ? REFLECTION_FRAGMENT_PARS : '');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${CANYON_FRAGMENT}`);
    if (neutral) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>\n${REFLECTION_FRAGMENT}`,
      );
    }
    if (!look) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', TOWER_SHADER_MAP)
      .replace('#include <roughnessmap_fragment>', TOWER_SHADER_ROUGHNESS)
      .replace('#include <metalnessmap_fragment>', TOWER_SHADER_METALNESS)
      .replace('#include <emissivemap_fragment>', TOWER_SHADER_FRAGMENT);
  };
  material.customProgramCacheKey = () => `updraft-${look ? 'tower' : 'surface'}${neutral ? '-neutral' : ''}`;
}

// ---------------------------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------------------------

/** Creates one shared material per `MaterialKey`. Requires a DOM (canvas textures). */
export function createMaterialLibrary(options: MaterialOptions = {}): MaterialLibrary {
  const anisotropy = Math.max(1, Math.min(MAX_ANISOTROPY, options.anisotropy ?? 1));
  const textures: Texture[] = [];
  const noise = createNoiseBank();

  const texture = (canvas: HTMLCanvasElement, colorSpace: ColorSpace): CanvasTexture => {
    const result = new CanvasTexture(canvas);
    result.wrapS = result.wrapT = RepeatWrapping;
    result.colorSpace = colorSpace;
    result.anisotropy = anisotropy;
    textures.push(result);
    return result;
  };
  const colorMap = (canvas: HTMLCanvasElement): CanvasTexture => texture(canvas, SRGBColorSpace);
  const dataMap = (canvas: HTMLCanvasElement): CanvasTexture => texture(canvas, NoColorSpace);

  const create = (
    parameters: MeshStandardMaterialParameters,
    look: TowerLook | null,
    reflectionChroma: number,
  ): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({ vertexColors: true, ...parameters });
    // Geometry without a colour attribute (anything not built by LevelMeshBuilder) would read
    // black vertex colours; the renderer honours this default and keeps such meshes un-occluded.
    Object.assign(material, { defaultAttributeValues: { color: [1, 1, 1] } });
    applyWorldShader(material, look, reflectionChroma);
    return material;
  };

  /** `reflectionChroma`: the share of the sky's colour the surface mirrors (1 = a true mirror). */
  const standard = (parameters: MeshStandardMaterialParameters, reflectionChroma = 1): MeshStandardMaterial =>
    create(parameters, null, reflectionChroma);

  const tower = (canvases: FacadeCanvases, look: TowerLook, glow: number): MeshStandardMaterial =>
    create(
      {
        map: colorMap(canvases.color),
        // Roughness in G, metalness in B, window mask in R: the tower shader reads all three from this one map.
        roughnessMap: dataMap(canvases.surface),
        roughness: 1,
        metalness: look.mirror ?? 1,
        emissive: PALETTE.windowWarm,
        emissiveIntensity: glow,
      },
      look,
      look.reflectionChroma ?? 1,
    );

  const sandstone = paintSandstone(noise);
  const paver = paintPaver(noise);
  const grate = paintGrate(noise);
  const wood = paintWood(noise);
  const metalMap = colorMap(paintMetal(noise));
  const bronze = rgb(PALETTE.glassBronze);
  const smoke = rgb(PALETTE.glassSmoke);

  const materials: Record<MaterialKey, MeshStandardMaterial> = {
    plaster: standard({ map: colorMap(paintPlaster(noise)), roughness: 0.9 }),
    sandstone: standard({
      map: colorMap(sandstone.color),
      normalMap: dataMap(sandstone.normal),
      normalScale: new Vector2(0.7, 0.7),
      roughness: 0.88,
    }),
    concrete: standard({ map: colorMap(paintConcrete(noise)), roughness: 0.84 }),
    roof: standard({ map: colorMap(paintRoof(noise)), roughness: 0.94 }),
    paver: standard({
      map: colorMap(paver.color),
      normalMap: dataMap(paver.normal),
      normalScale: new Vector2(0.7, 0.7),
      roughness: 0.84,
    }),
    // The brushing also modulates the gloss: the colour map doubles as the roughness map
    // (its green channel averages ~0.58 once decoded, hence the raised base roughness).
    // Not a full metal: a pure mirror of the amber horizon turns tan, and the part that
    // scatters keeps the sheet a pale silver.
    metal: standard({ map: metalMap, roughnessMap: metalMap, roughness: 0.6, metalness: 0.55 }, 0.35),
    // Satin paint: a glossier coat picks up a broad amber sheen and stops reading as dark steel.
    metalDark: standard({ map: colorMap(paintMetalDark(noise)), roughness: 0.6, metalness: 0.2 }, 0.3),
    grate: standard(
      {
        map: colorMap(grate.color),
        normalMap: dataMap(grate.normal),
        roughness: 0.75,
        metalness: 0.1,
      },
      0.3,
    ),
    // Glass over dark silicon: almost black face-on, a sharp mirror of the sky at a glancing angle.
    solar: standard({ map: colorMap(paintSolar(noise)), roughness: 0.16, metalness: 0.1 }, 0.25),
    foliage: standard({ map: colorMap(paintFoliage(noise)), roughness: 0.95 }),
    wood: standard({
      map: colorMap(wood.color),
      normalMap: dataMap(wood.normal),
      normalScale: new Vector2(0.8, 0.8),
      roughness: 0.76,
    }),
    // A little self-illumination keeps the Wayline as saturated in shade as it is in the sun
    // without making it a lamp, and a tight gloss keeps the sun's sheen to a small glint: a
    // broader one veils the whole sunlit surface in white.
    accent: standard({
      map: colorMap(paintAccent(noise)),
      roughness: 0.22,
      emissive: PALETTE.accentDeep,
      emissiveIntensity: 0.7,
    }),
    // All light and no paint: nearly black and matt underneath, so neither sun nor sky adds to
    // the glow and it stays the same saturated teal in light and in shade.
    accentGlow: standard({
      color: new Color(PALETTE.accentDeep).multiplyScalar(0.1),
      roughness: 0.9,
      emissive: PALETTE.accent,
      emissiveIntensity: 0.85,
    }),
    glassBronze: tower(
      paintCurtainWall({
        // A touch paler than the palette bronze: this is a mirror's tint, not a paint.
        glass: mix(shade(bronze, 0.9), rgb(PALETTE.sunGlow), 0.12),
        spandrel: mix(shade(bronze, 0.8), rgb(PALETTE.metalDark), 0.45),
        mullion: shade(rgb(PALETTE.metalDark), 0.7),
        panes: 2,
        spandrelMetres: 0.62,
        transomMetres: 1.05,
        glassRoughness: 0.12,
      }),
      {
        panes: 2,
        litShare: 0.035,
        paneTilt: 0.1,
        paneTint: 0.22,
        roof: 'concrete',
        mirror: 0.95,
        // Half of the sky's blue: all of it greys the bronze overhead, none of it leaves a brass sheet.
        reflectionChroma: 0.5,
        paneBow: 0.22,
        litFrom: 45,
      },
      0.9,
    ),
    glassSmoke: tower(
      paintCurtainWall({
        // A slate mirror. Its tint is all the colour it has: see `reflectionChroma` below.
        glass: mix(smoke, rgb(PALETTE.skyMid), 0.3),
        spandrel: shade(smoke, 0.9),
        mullion: mix(smoke, rgb(PALETTE.metal), 0.28),
        panes: 4,
        spandrelMetres: 0.34,
        transomMetres: 0,
        glassRoughness: 0.08,
      }),
      // Mirroring the sky's own colours, this glass showed a royal blue tower with an orange hem.
      {
        panes: 4,
        litShare: 0.05,
        paneTilt: 0.07,
        paneTint: 0.2,
        roof: 'glassSmoke',
        reflectionChroma: 0.12,
        paneBow: 0.16,
        litFrom: 45,
      },
      0.9,
    ),
    facadeIvory: tower(paintFacadeIvory(noise), { panes: 2, litShare: 0.08, paneTilt: 0.035, paneTint: 0.25, roof: 'roof' }, 1.3),
    facadeSand: tower(paintFacadeSand(noise), { panes: 2, litShare: 0.08, paneTilt: 0.035, paneTint: 0.25, roof: 'paver' }, 1.3),
    facadeConcrete: tower(
      paintFacadeConcrete(noise),
      { panes: 2, litShare: 0.07, paneTilt: 0.035, paneTint: 0.25, roof: 'concrete' },
      1.3,
    ),
    street: standard({ map: colorMap(paintStreet(noise)), roughness: 0.92 }),
  };

  const keys = Object.keys(materials) as MaterialKey[];
  for (const key of keys) {
    const material = materials[key];
    material.name = key;
    material.envMapIntensity = ENVIRONMENT_INTENSITY[key];
    // The material colour scales the whole texture, joints and grain included.
    const tint = SURFACE_PIGMENT[key];
    if (tint) material.color.setRGB(tint[0], tint[1], tint[2]);
  }

  const copies: MeshStandardMaterial[] = [];

  return {
    get: (key) => materials[key],
    copy(key) {
      const source = materials[key];
      const material = source.clone();
      // clone() leaves out what was attached to the object itself.
      Object.assign(material, { defaultAttributeValues: { color: [1, 1, 1] } });
      material.onBeforeCompile = source.onBeforeCompile;
      material.customProgramCacheKey = source.customProgramCacheKey;
      copies.push(material);
      return material;
    },
    tileSize: (key) => TILE_METRES[key],
    setEnvironment(envMap) {
      // The renderer notices the changed map and rebuilds the affected shader programs by itself.
      for (const key of keys) materials[key].envMap = envMap;
      for (const material of copies) material.envMap = envMap;
    },
    dispose() {
      for (const key of keys) materials[key].dispose();
      for (const material of copies) material.dispose();
      for (const entry of textures) entry.dispose();
    },
  };
}
