/**
 * Shared procedural materials for the whole world.
 *
 * Everything is generated at runtime (canvas textures, no external assets):
 *  - one material per MaterialKey with very light surface detail,
 *  - three building facades ('office', 'glass', 'concrete'),
 *  - helpers used by the level builder and the background city (transparent
 *    glass, louvre grilles, floor decals, the street ground, instanced variants).
 *
 * UV conventions (the mesh builders rely on these):
 *  - Surface materials (`get`, `decal`, `grille`): UVs are in METERS. Each
 *    texture sets its own `repeat` so a tile covers a fixed world size.
 *  - Facade materials: U counts window BAYS, V counts FLOORS, with V = 0 at
 *    the top of the building and going negative downwards. A builder fits a
 *    whole number of bays / floors onto each wall (see FACADE), so windows are
 *    never cut at a corner or at the roof line and keep the same size on every
 *    building.
 *
 * Every material created here also gets the "ground haze" shader patch: on top
 * of the normal distance fog, anything far below the rooftops fades towards a
 * blue haze, which is what makes a gap between two buildings read as deep.
 */
import * as THREE from 'three';
import { PALETTE } from '../core/constants';
import type { FacadeKind, MaterialKey } from '../core/types';

/** World size of one facade module. Builders fit whole modules onto each wall. */
export const FACADE = {
  /** Nominal width of one window bay (m). */
  bayWidth: 3.0,
  /** Nominal height of one floor (m). */
  floorHeight: 3.5,
  /** The facade textures contain this many bays / floors per tile. */
  tileBays: 4,
  tileFloors: 4,
} as const;

/** Street grid drawn on the ground texture; the background city aligns its blocks to it. */
export const STREET_GRID = {
  /** Distance between two street centre lines (m). */
  pitch: 72,
  /** Width of a street including the sidewalks (m). */
  streetWidth: 18,
} as const;

const ALL_KEYS: readonly MaterialKey[] = ['white', 'panel', 'concrete', 'gray', 'dark', 'metal', 'red', 'glass'];
const ALL_FACADES: readonly FacadeKind[] = ['office', 'glass', 'concrete'];

/** Which material shows when two faces of different materials are coplanar (higher wins). */
const COPLANAR_PRIORITY: Record<MaterialKey, number> = {
  white: 0,
  concrete: 1,
  panel: 2,
  gray: 3,
  metal: 4,
  dark: 5,
  glass: 6,
  red: 7,
};

/** Number of whole facade bays that fit a wall of the given width. */
export function facadeBays(width: number): number {
  return Math.max(1, Math.round(width / FACADE.bayWidth));
}

/** Number of whole floors that fit a wall of the given height. */
export function facadeFloors(height: number): number {
  return Math.max(1, Math.round(height / FACADE.floorHeight));
}

// ---------------------------------------------------------------------------
// Small deterministic helpers for the texture painters
// ---------------------------------------------------------------------------

/** Deterministic 32 bit PRNG (mulberry32). Returns values in [0, 1). */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Smooth value noise that tiles seamlessly: `cells` random lattice values per
 * side, smoothstep-interpolated up to `size` x `size` samples in [0, 1].
 */
function tileableNoise(size: number, cells: number, random: () => number): Float32Array {
  const lattice = new Float32Array(cells * cells);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
  const out = new Float32Array(size * size);
  const scale = cells / size;
  for (let y = 0; y < size; y++) {
    const fy = y * scale;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    const sy = ty * ty * (3 - 2 * ty);
    const row0 = (y0 % cells) * cells;
    const row1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x * scale;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % cells;
      const c1 = (x0 + 1) % cells;
      const top = lattice[row0 + c0]! * (1 - sx) + lattice[row0 + c1]! * sx;
      const bottom = lattice[row1 + c0]! * (1 - sx) + lattice[row1 + c1]! * sx;
      out[y * size + x] = top * (1 - sy) + bottom * sy;
    }
  }
  return out;
}

function createCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available for procedural textures');
  return { canvas, ctx };
}

interface SurfaceSpec {
  size: number;
  seed: number;
  /** Per-pixel grain amplitude (fraction of full brightness). */
  grain: number;
  /** Amplitude of the soft large-scale mottling. */
  mottle: number;
  /** Panel seams: number of panels per tile along each axis. */
  seams?: { columns: number; rows: number; strength: number; stagger?: boolean; tone?: number };
  /** Horizontal brushing streaks (metal). */
  streaks?: number;
  /** Small form-tie dots at the seam crossings (cast concrete). */
  tieHoles?: boolean;
}

/**
 * Paints a near-white detail map that MULTIPLIES the material colour: light
 * grain, soft mottling and thin panel seams. Deliberately very low contrast so
 * big surfaces stop being flat without ever looking dirty.
 */
function paintSurface(spec: SurfaceSpec): HTMLCanvasElement {
  const { size } = spec;
  const { canvas, ctx } = createCanvas(size);
  const random = createRandom(spec.seed);
  const broad = tileableNoise(size, 4, random);
  const medium = tileableNoise(size, 16, random);
  const streakNoise = spec.streaks ? tileableNoise(size, 64, random) : null;
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      let value = 0.985;
      value += spec.mottle * ((broad[i]! - 0.5) * 1.3 + (medium[i]! - 0.5) * 0.7);
      value += spec.grain * (random() - 0.5);
      if (streakNoise) {
        // Stretch the noise along X so it reads as brushing.
        const sx = Math.floor(x / 12) % size;
        value += spec.streaks! * (streakNoise[y * size + sx]! - 0.5);
      }
      const byte = Math.max(0, Math.min(255, Math.round(value * 255)));
      data[i * 4] = byte;
      data[i * 4 + 1] = byte;
      data[i * 4 + 2] = byte;
      data[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const seams = spec.seams;
  if (seams) {
    const cellW = size / seams.columns;
    const cellH = size / seams.rows;
    // Each panel gets its own slightly cooler tone (0 .. `tone` darker). Unlike the hairline
    // seams this survives mip-mapping, so a big roof still reads as panels at a distance and
    // gives the eye something to track at sprint speed.
    if (seams.tone) {
      for (let r = 0; r < seams.rows; r++) {
        for (let c = 0; c < seams.columns; c++) {
          ctx.fillStyle = `rgba(40, 60, 90, ${(random() * seams.tone).toFixed(4)})`;
          ctx.fillRect(Math.round(c * cellW), Math.round(r * cellH), Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }
    // A dark hairline with a lighter line beside it: reads as a shallow joint.
    const drawSeam = (x: number, y: number, w: number, h: number): void => {
      ctx.fillStyle = `rgba(40, 60, 90, ${seams.strength})`;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = `rgba(255, 255, 255, ${seams.strength * 1.6})`;
      if (w > h) ctx.fillRect(x, y + h, w, 1);
      else ctx.fillRect(x + w, y, 1, h);
    };
    for (let r = 0; r < seams.rows; r++) {
      drawSeam(0, Math.round(r * cellH), size, 2);
      const offset = seams.stagger && r % 2 === 1 ? cellW / 2 : 0;
      for (let c = 0; c < seams.columns; c++) {
        drawSeam(Math.round(c * cellW + offset) % size, Math.round(r * cellH), 2, Math.ceil(cellH));
      }
    }
    if (spec.tieHoles) {
      ctx.fillStyle = `rgba(40, 60, 90, ${seams.strength * 1.5})`;
      for (let r = 0; r < seams.rows; r++) {
        for (let c = 0; c < seams.columns; c++) {
          for (const [u, v] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const) {
            ctx.beginPath();
            ctx.arc((c + u) * cellW, (r + v) * cellH, size / 256, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }
  return canvas;
}

const rgb = (r: number, g: number, b: number): string => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

/** Encodes roughness (G) and metalness (B) the way MeshStandardMaterial samples them. */
const orm = (roughness: number, metalness: number): string => rgb(0, roughness * 255, metalness * 255);

interface FacadeCanvases {
  color: HTMLCanvasElement;
  surface: HTMLCanvasElement;
}

/** Real pixel size of the facade textures (players wall-run right next to them). */
const FACADE_TEXTURE_SIZE = 1024;
/** The facade painters draw in this fixed coordinate space; the canvas context scales it up. */
const FACADE_PAINT_SIZE = 512;

/** A facade canvas whose context is pre-scaled so painters can work in FACADE_PAINT_SIZE units. */
function createFacadeCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const target = createCanvas(FACADE_TEXTURE_SIZE);
  const scale = FACADE_TEXTURE_SIZE / FACADE_PAINT_SIZE;
  target.ctx.scale(scale, scale);
  return target;
}

/** White office block: bright spandrel bands and a continuous ribbon window on every floor. */
function paintOfficeFacade(seed: number): FacadeCanvases {
  const size = FACADE_PAINT_SIZE;
  const color = createFacadeCanvas();
  const surface = createFacadeCanvas();
  const random = createRandom(seed);
  const bay = size / FACADE.tileBays;
  const floor = size / FACADE.tileFloors;

  color.ctx.fillStyle = rgb(244, 246, 249);
  color.ctx.fillRect(0, 0, size, size);
  surface.ctx.fillStyle = orm(0.86, 0);
  surface.ctx.fillRect(0, 0, size, size);

  const bandTop = Math.round(floor * 0.3);
  const bandHeight = Math.round(floor * 0.5);
  for (let f = 0; f < FACADE.tileFloors; f++) {
    const y = f * floor + bandTop;
    // Ribbon of glass: lighter at the top where it mirrors the sky.
    const gradient = color.ctx.createLinearGradient(0, y, 0, y + bandHeight);
    gradient.addColorStop(0, rgb(104, 150, 200));
    gradient.addColorStop(1, rgb(62, 104, 158));
    color.ctx.fillStyle = gradient;
    color.ctx.fillRect(0, y, size, bandHeight);
    surface.ctx.fillStyle = orm(0.1, 0.78);
    surface.ctx.fillRect(0, y, size, bandHeight);

    // Per-pane variation: a few panes are brighter (blinds) or darker.
    const panes = FACADE.tileBays * 2;
    const paneWidth = size / panes;
    for (let p = 0; p < panes; p++) {
      const roll = random();
      if (roll < 0.14) {
        color.ctx.fillStyle = 'rgba(226, 236, 246, 0.6)';
        color.ctx.fillRect(p * paneWidth, y, paneWidth, bandHeight * (0.35 + random() * 0.55));
      } else if (roll < 0.5) {
        color.ctx.fillStyle = `rgba(20, 44, 84, ${0.05 + random() * 0.14})`;
        color.ctx.fillRect(p * paneWidth, y, paneWidth, bandHeight);
      }
    }

    // Soft shadow under the spandrel and a bright sill: fakes a recessed window.
    color.ctx.fillStyle = 'rgba(16, 36, 70, 0.4)';
    color.ctx.fillRect(0, y, size, 4);
    color.ctx.fillStyle = rgb(206, 214, 224);
    color.ctx.fillRect(0, y - 3, size, 3);
    color.ctx.fillStyle = rgb(252, 253, 254);
    color.ctx.fillRect(0, y + bandHeight, size, 4);
    surface.ctx.fillStyle = orm(0.8, 0);
    surface.ctx.fillRect(0, y + bandHeight, size, 4);

    // Mullions: a strong white pier at every bay line, a hairline between them.
    for (let b = 0; b < FACADE.tileBays; b++) {
      const x = b * bay;
      color.ctx.fillStyle = rgb(240, 243, 247);
      color.ctx.fillRect(x - 5, y, 10, bandHeight);
      surface.ctx.fillStyle = orm(0.8, 0);
      surface.ctx.fillRect(x - 5, y, 10, bandHeight);
      color.ctx.fillStyle = rgb(214, 224, 235);
      color.ctx.fillRect(x + bay / 2 - 1, y, 3, bandHeight);
      surface.ctx.fillStyle = orm(0.6, 0.2);
      surface.ctx.fillRect(x + bay / 2 - 1, y, 3, bandHeight);
    }
    // The pier on the tile edge wraps around.
    color.ctx.fillStyle = rgb(240, 243, 247);
    color.ctx.fillRect(size - 5, y, 5, bandHeight);
    surface.ctx.fillStyle = orm(0.8, 0);
    surface.ctx.fillRect(size - 5, y, 5, bandHeight);
  }
  return { color: color.canvas, surface: surface.canvas };
}

/** Curtain wall: a grid of blue reflective panes with thin pale mullions. */
function paintGlassFacade(seed: number): FacadeCanvases {
  const size = FACADE_PAINT_SIZE;
  const color = createFacadeCanvas();
  const surface = createFacadeCanvas();
  const random = createRandom(seed);
  const floor = size / FACADE.tileFloors;
  const panes = FACADE.tileBays * 2;
  const paneWidth = size / panes;
  const spandrelHeight = Math.round(floor * 0.24);

  for (let f = 0; f < FACADE.tileFloors; f++) {
    for (let p = 0; p < panes; p++) {
      const x = p * paneWidth;
      const y = f * floor;
      // Vision glass: light blue albedo (it is metallic, so the sky reflection is tinted by it).
      const shade = 0.86 + random() * 0.14;
      const warm = random() * 10;
      color.ctx.fillStyle = rgb((150 + warm) * shade, 196 * shade, 240 * shade);
      color.ctx.fillRect(x, y, paneWidth, floor);
      surface.ctx.fillStyle = orm(0.04 + random() * 0.1, 0.86);
      surface.ctx.fillRect(x, y, paneWidth, floor);
      // Opaque spandrel glass hiding the floor slab: slightly darker and duller.
      color.ctx.fillStyle = rgb(104 * shade, 152 * shade, 208 * shade);
      color.ctx.fillRect(x, y + floor - spandrelHeight, paneWidth, spandrelHeight);
      surface.ctx.fillStyle = orm(0.22, 0.8);
      surface.ctx.fillRect(x, y + floor - spandrelHeight, paneWidth, spandrelHeight);
    }
  }
  // Mullion grid.
  for (let f = 0; f < FACADE.tileFloors; f++) {
    const y = f * floor;
    for (const [offset, height] of [[-2, 4], [floor - spandrelHeight - 1, 2]] as const) {
      color.ctx.fillStyle = rgb(214, 226, 238);
      color.ctx.fillRect(0, y + offset, size, height);
      surface.ctx.fillStyle = orm(0.5, 0.3);
      surface.ctx.fillRect(0, y + offset, size, height);
    }
  }
  color.ctx.fillStyle = rgb(214, 226, 238);
  color.ctx.fillRect(0, size - 2, size, 2);
  for (let p = 0; p < panes; p++) {
    const width = p % 2 === 0 ? 4 : 2;
    const x = p * paneWidth - width / 2;
    color.ctx.fillStyle = rgb(220, 230, 240);
    color.ctx.fillRect(x, 0, width, size);
    surface.ctx.fillStyle = orm(0.5, 0.3);
    surface.ctx.fillRect(x, 0, width, size);
  }
  color.ctx.fillStyle = rgb(220, 230, 240);
  color.ctx.fillRect(size - 2, 0, 2, size);
  return { color: color.canvas, surface: surface.canvas };
}

/** Precast concrete panels with a sparse rhythm of narrow slot windows. */
function paintConcreteFacade(seed: number): FacadeCanvases {
  const size = FACADE_PAINT_SIZE;
  const base = paintSurface({ size: FACADE_TEXTURE_SIZE, seed, grain: 0.012, mottle: 0.03 });
  const color = createFacadeCanvas();
  color.ctx.drawImage(base, 0, 0, size, size);
  // Tint the neutral detail map to a light warm-neutral concrete.
  color.ctx.globalCompositeOperation = 'multiply';
  color.ctx.fillStyle = rgb(226, 230, 235);
  color.ctx.fillRect(0, 0, size, size);
  color.ctx.globalCompositeOperation = 'source-over';
  const surface = createFacadeCanvas();
  surface.ctx.fillStyle = orm(0.92, 0);
  surface.ctx.fillRect(0, 0, size, size);

  const bay = size / FACADE.tileBays;
  const floor = size / FACADE.tileFloors;
  for (let f = 0; f < FACADE.tileFloors; f++) {
    for (let b = 0; b < FACADE.tileBays; b++) {
      const x = b * bay;
      const y = f * floor;
      // Panel joints.
      color.ctx.fillStyle = 'rgba(60, 76, 100, 0.22)';
      color.ctx.fillRect(x, y, bay, 2);
      color.ctx.fillRect(x, y, 2, floor);
      color.ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      color.ctx.fillRect(x, y + 2, bay, 1);
      color.ctx.fillRect(x + 2, y, 1, floor);
      // Slot windows in every second bay only.
      if (b % 2 === 0) {
        const windowWidth = Math.round(bay * 0.2);
        const windowHeight = Math.round(floor * 0.56);
        const windowX = Math.round(x + bay * 0.5 - windowWidth / 2);
        const windowY = Math.round(y + floor * 0.22);
        color.ctx.fillStyle = rgb(192, 200, 210);
        color.ctx.fillRect(windowX - 3, windowY - 3, windowWidth + 6, windowHeight + 6);
        const gradient = color.ctx.createLinearGradient(0, windowY, 0, windowY + windowHeight);
        gradient.addColorStop(0, rgb(96, 142, 194));
        gradient.addColorStop(1, rgb(56, 96, 150));
        color.ctx.fillStyle = gradient;
        color.ctx.fillRect(windowX, windowY, windowWidth, windowHeight);
        color.ctx.fillStyle = 'rgba(16, 36, 70, 0.4)';
        color.ctx.fillRect(windowX, windowY, windowWidth, 3);
        surface.ctx.fillStyle = orm(0.1, 0.78);
        surface.ctx.fillRect(windowX, windowY, windowWidth, windowHeight);
      }
    }
  }
  return { color: color.canvas, surface: surface.canvas };
}

/** Horizontal louvre slats for air-conditioning units and duct openings. One tile = 0.4 m (4 cm slats). */
function paintGrille(): HTMLCanvasElement {
  const size = 128;
  const { canvas, ctx } = createCanvas(size);
  ctx.fillStyle = rgb(96, 106, 118);
  ctx.fillRect(0, 0, size, size);
  const slats = 10;
  const pitch = size / slats;
  for (let s = 0; s < slats; s++) {
    const y = s * pitch;
    const gradient = ctx.createLinearGradient(0, y, 0, y + pitch);
    gradient.addColorStop(0, rgb(226, 231, 237));
    gradient.addColorStop(0.55, rgb(176, 185, 196));
    gradient.addColorStop(0.62, rgb(70, 80, 94));
    gradient.addColorStop(1, rgb(104, 114, 128));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, y, size, pitch);
  }
  return canvas;
}

/**
 * Street level seen from the rooftops: pale blocks separated by blue-gray
 * streets with faint lane markings. One tile = one city block (STREET_GRID.pitch).
 * The streets run along the tile EDGES, so the tile centre is the block centre.
 */
function paintGround(): HTMLCanvasElement {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  const base = paintSurface({ size, seed: 9107, grain: 0.02, mottle: 0.03 });
  const pixelsPerMeter = size / STREET_GRID.pitch;
  const halfStreet = (STREET_GRID.streetWidth / 2) * pixelsPerMeter;
  const sidewalk = 3.2 * pixelsPerMeter;

  // Block interior (courtyards / plazas between the buildings).
  ctx.fillStyle = rgb(196, 205, 215);
  ctx.fillRect(0, 0, size, size);
  // Faint lot lines.
  ctx.fillStyle = 'rgba(120, 136, 156, 0.25)';
  ctx.fillRect(size / 2 - 1, halfStreet, 2, size - halfStreet * 2);
  ctx.fillRect(halfStreet, size / 2 - 1, size - halfStreet * 2, 2);

  // Sidewalk ring, then the asphalt. Drawn on all four edges so the tile wraps.
  const edgeBands = (inset: number, style: string): void => {
    ctx.fillStyle = style;
    ctx.fillRect(0, 0, size, inset);
    ctx.fillRect(0, size - inset, size, inset);
    ctx.fillRect(0, 0, inset, size);
    ctx.fillRect(size - inset, 0, inset, size);
  };
  edgeBands(halfStreet, rgb(214, 221, 229));
  edgeBands(halfStreet - sidewalk, rgb(112, 126, 146));

  // Lane dashes along the street centre lines (the tile edges).
  ctx.fillStyle = 'rgba(236, 242, 248, 0.75)';
  const dash = 3 * pixelsPerMeter;
  for (let p = halfStreet + dash; p < size - halfStreet - dash; p += dash * 2.2) {
    ctx.fillRect(p, 0, dash, 1.5);
    ctx.fillRect(p, size - 1.5, dash, 1.5);
    ctx.fillRect(0, p, 1.5, dash);
    ctx.fillRect(size - 1.5, p, 1.5, dash);
  }
  // Zebra crossings where the sidewalks meet the junction.
  ctx.fillStyle = 'rgba(236, 242, 248, 0.6)';
  const roadHalf = halfStreet - sidewalk;
  for (let s = 2; s < roadHalf - 2; s += 5) {
    for (const mirrored of [false, true]) {
      const along = mirrored ? size - s - 2.5 : s;
      ctx.fillRect(along, halfStreet + 2, 2.5, 14);
      ctx.fillRect(along, size - halfStreet - 16, 2.5, 14);
      ctx.fillRect(halfStreet + 2, along, 14, 2.5);
      ctx.fillRect(size - halfStreet - 16, along, 14, 2.5);
    }
  }
  // Light grain over everything.
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

// ---------------------------------------------------------------------------
// Shader patches
// ---------------------------------------------------------------------------

interface PatchOptions {
  /** Derive facade UVs from the instance matrix of a unit box (background city). */
  instancedFacade?: boolean;
  /** Fresnel-driven opacity for transparent glass (see-through head on, mirror-like at grazing angles). */
  fresnelAlpha?: boolean;
}

const HAZE_VERTEX_PARS = /* glsl */ `
varying float vRfWorldY;
`;

/** World-space height of the vertex, for the ground haze. */
const HAZE_VERTEX = /* glsl */ `
{
  vec4 rfWorld = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    rfWorld = instanceMatrix * rfWorld;
  #endif
  vRfWorldY = ( modelMatrix * rfWorld ).y;
}
`;

const HAZE_FRAGMENT_PARS = /* glsl */ `
varying float vRfWorldY;
uniform vec4 uRfHaze;       // x: street Y, y: Y where the haze ends, z: strength, w: 1 / falloff distance
uniform vec3 uRfHazeColor;
`;

/**
 * Replaces three's fog: first the ground haze (grows with depth below the
 * rooftops and with distance), then the regular distance fog on top of it.
 */
const HAZE_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float rfDepthBelow = 1.0 - smoothstep( uRfHaze.x, uRfHaze.y, vRfWorldY );
  float rfHaze = rfDepthBelow * rfDepthBelow * ( 1.0 - exp( - vFogDepth * uRfHaze.w ) ) * uRfHaze.z;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, uRfHazeColor, rfHaze );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;

/**
 * Replacement for the filtering inside three's PCF `getShadow`: a fixed 3x3
 * grid of hardware-filtered taps (a smooth, noise-free penumbra about four
 * texels wide, instead of the stock dithered disc that looks grainy up close)
 * and a fade-out towards the border of the shadow frustum, so shadows far from
 * the player dissolve instead of ending at a hard line.
 */
const SOFT_SHADOW_FILTER = /* glsl */ `
				shadow = 0.0;
				for ( int rfX = -1; rfX <= 1; rfX ++ ) {
					for ( int rfY = -1; rfY <= 1; rfY ++ ) {
						shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( float( rfX ), float( rfY ) ) * radius, shadowCoord.z ) );
					}
				}
				shadow /= 9.0;
				vec2 rfEdge = abs( shadowCoord.xy * 2.0 - 1.0 );
				shadow = mix( shadow, 1.0, smoothstep( 0.84, 1.0, max( rfEdge.x, rfEdge.y ) ) );
`;

/** Matches the dithered 5-tap block of the 2D PCF getShadow in three's shadow chunk. */
const STOCK_SHADOW_FILTER = /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;[\s\S]*?\) \* 0\.2;/;

/** three's shadow chunk with the softer filter, or null when the chunk no longer has the expected shape. */
function createSoftShadowChunk(): string | null {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (!STOCK_SHADOW_FILTER.test(chunk)) return null;
  return chunk.replace(STOCK_SHADOW_FILTER, SOFT_SHADOW_FILTER);
}

const INSTANCED_FACADE_VERTEX_PARS = /* glsl */ `
varying float vRfTop;
`;

/**
 * Facade UVs for an instanced UNIT box (side 1, centred on the origin): the
 * real wall size comes from the instance scale, a whole number of bays and
 * floors is fitted onto it, and a per-building offset (whole tiles, so the
 * alignment is kept) stops every tower showing the identical pane pattern.
 */
const INSTANCED_FACADE_VERTEX = /* glsl */ `
{
  #ifdef USE_INSTANCING
    mat4 rfBox = instanceMatrix;
  #else
    mat4 rfBox = modelMatrix;
  #endif
  vec3 rfScale = vec3( length( rfBox[ 0 ].xyz ), length( rfBox[ 1 ].xyz ), length( rfBox[ 2 ].xyz ) );
  vec2 rfUv;
  vRfTop = 0.0;
  if ( abs( normal.y ) > 0.5 ) {
    rfUv = position.xz;
    vRfTop = 1.0;
  } else {
    bool rfAlongZ = abs( normal.x ) > 0.5;
    float rfWidth = rfAlongZ ? rfScale.z : rfScale.x;
    float rfAlong = rfAlongZ ? position.z : position.x;
    float rfBays = max( 1.0, floor( rfWidth / ${FACADE.bayWidth.toFixed(3)} + 0.5 ) );
    float rfFloors = max( 1.0, floor( rfScale.y / ${FACADE.floorHeight.toFixed(3)} + 0.5 ) );
    float rfHash = fract( sin( dot( rfBox[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
    vec2 rfShift = floor( vec2( rfHash, fract( rfHash * 7.31 ) ) * 4.0 );
    rfUv = vec2( ( rfAlong + 0.5 ) * rfBays, ( position.y - 0.5 ) * rfFloors ) + rfShift;
  }
  #ifdef USE_MAP
    vMapUv = ( mapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
  #ifdef USE_METALNESSMAP
    vMetalnessMapUv = ( metalnessMapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
  #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv = ( roughnessMapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
}
`;

// ---------------------------------------------------------------------------
// The library
// ---------------------------------------------------------------------------

export interface MaterialLibraryOptions {
  /** Anisotropic filtering for the tiling textures (clamped by the GPU). */
  anisotropy?: number;
}

export class MaterialLibrary {
  private readonly anisotropy: number;
  private readonly textures: THREE.Texture[] = [];
  private readonly ownedMaterials = new Set<THREE.Material>();
  private readonly surfaceMaterials = new Map<MaterialKey, THREE.MeshStandardMaterial>();
  private readonly decalMaterials = new Map<MaterialKey, THREE.MeshStandardMaterial>();
  private readonly facadeMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly facadeTextures = new Map<FacadeKind, { color: THREE.Texture; surface: THREE.Texture }>();
  private readonly detailTextures = new Map<string, THREE.Texture>();
  /** Materials that reflect the sky (glass, metal, facades). */
  private readonly reflective: THREE.MeshStandardMaterial[] = [];
  private environment: THREE.Texture | null = null;
  private glassPaneMaterial: THREE.MeshStandardMaterial | null = null;
  private grilleMaterial: THREE.MeshStandardMaterial | null = null;
  private groundMaterial: THREE.MeshStandardMaterial | null = null;
  private detailInstancedMaterial: THREE.MeshStandardMaterial | null = null;
  private hazeConfigured = false;
  private readonly softShadowChunk = createSoftShadowChunk();

  /**
   * Lowest / highest walkable roof of the current level. Written by Level,
   * read by CityGenerator so the surrounding city is scaled to the route.
   */
  routeRoofRange: { low: number; high: number } | null = null;

  /** Shared by every patched material, so changing the haze is a uniform update. */
  private readonly hazeUniforms = {
    params: { value: new THREE.Vector4(-1e6, -1e6 + 1, 0, 1 / 70) },
    color: { value: new THREE.Color(0x8ebbe6) },
  };

  constructor(options: MaterialLibraryOptions = {}) {
    this.anisotropy = options.anisotropy ?? 8;
  }

  /** The shared material for a MaterialKey. UVs are in meters. */
  get(key: MaterialKey): THREE.Material {
    return this.surface(key);
  }

  /** Same as `get`, typed as the concrete material class. */
  surface(key: MaterialKey): THREE.MeshStandardMaterial {
    let material = this.surfaceMaterials.get(key);
    if (!material) {
      material = this.createSurface(key);
      this.surfaceMaterials.set(key, material);
    }
    return material;
  }

  /**
   * Flat marking painted on a floor. Same look as `get(key)` but pulled towards
   * the camera with polygon offset, so a decal a centimetre above the floor
   * never z-fights. Meshes using it should not cast shadows.
   */
  decal(key: MaterialKey): THREE.Material {
    let material = this.decalMaterials.get(key);
    if (!material) {
      material = this.createSurface(key);
      material.polygonOffset = true;
      material.polygonOffsetFactor = -3;
      material.polygonOffsetUnits = -10;
      material.name = `decal:${key}`;
      this.decalMaterials.set(key, material);
    }
    return material;
  }

  /**
   * Building facade for geometry with explicit facade UVs
   * (U = bays from the left edge, V = floors, 0 at the top and negative below).
   */
  facade(kind: FacadeKind): THREE.Material {
    return this.facadeMaterial(kind, false);
  }

  /**
   * Building facade for an InstancedMesh of UNIT boxes (side 1, centred on the
   * origin, scaled / translated per instance). The UVs come from the instance
   * matrix; the top face is drawn as a plain light roof. Supports instanceColor.
   */
  facadeInstanced(kind: FacadeKind): THREE.Material {
    return this.facadeMaterial(kind, true);
  }

  /** Plain matte material for instanced boxes tinted with instanceColor (city rooftop details). */
  get detailInstanced(): THREE.Material {
    if (!this.detailInstancedMaterial) {
      const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
      material.name = 'detailInstanced';
      this.finish(material, 'detail', {});
      this.detailInstancedMaterial = material;
    }
    return this.detailInstancedMaterial;
  }

  /** Transparent blue glass for railings, glass barriers and skylights. */
  get glassPane(): THREE.Material {
    if (!this.glassPaneMaterial) {
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.glass).lerp(new THREE.Color(0xffffff), 0.25),
        roughness: 0.05,
        metalness: 0.85,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        envMapIntensity: 1.25,
        // Same depth offset as the 'dark' surface material: a skylight pane lies a few
        // centimetres above a dark backing, and without it the backing's own offset would
        // pull it in front of the pane at grazing angles.
        polygonOffset: true,
        polygonOffsetFactor: -0.25 * COPLANAR_PRIORITY.dark,
        polygonOffsetUnits: -COPLANAR_PRIORITY.dark,
      });
      material.name = 'glassPane';
      this.reflective.push(material);
      this.finish(material, 'glassPane', { fresnelAlpha: true });
      this.glassPaneMaterial = material;
    }
    return this.glassPaneMaterial;
  }

  /** Louvre slats (UVs in meters, slats run along U). */
  get grille(): THREE.Material {
    if (!this.grilleMaterial) {
      const texture = this.registerTexture(new THREE.CanvasTexture(paintGrille()), true, 2.5, 2.5);
      const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6, metalness: 0.2 });
      material.name = 'grille';
      this.finish(material, 'grille', {});
      this.grilleMaterial = material;
    }
    return this.grilleMaterial;
  }

  /** Street-level ground. UVs must be world XZ divided by STREET_GRID.pitch. */
  get ground(): THREE.Material {
    if (!this.groundMaterial) {
      const texture = this.registerTexture(new THREE.CanvasTexture(paintGround()), true, 1, 1);
      texture.anisotropy = 16;
      const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0 });
      material.name = 'ground';
      this.finish(material, 'ground', {});
      this.groundMaterial = material;
    }
    return this.groundMaterial;
  }

  /** Environment map (from the sky) used by glass, metal and the facades. */
  setEnvironment(texture: THREE.Texture | null): void {
    this.environment = texture;
    for (const material of this.reflective) {
      material.envMap = texture;
      material.needsUpdate = true;
    }
  }

  /**
   * Ground haze: fully hazy at `streetY`, clear from `clearY` upwards.
   * The level calls this with a height just below its lowest rooftop.
   */
  setGroundHaze(streetY: number, clearY: number, strength = 0.72): void {
    this.hazeUniforms.params.value.set(streetY, Math.max(clearY, streetY + 1), strength, 1 / 70);
    this.hazeConfigured = true;
  }

  /** True once somebody has configured the ground haze. */
  get hasGroundHaze(): boolean {
    return this.hazeConfigured;
  }

  /** Colour the ground haze fades to (a slightly deeper blue than the horizon fog). */
  setGroundHazeColor(color: THREE.ColorRepresentation): void {
    this.hazeUniforms.color.value.set(color);
  }

  /** Creates every material up front (used to pre-compile shaders before play). */
  warmUp(): void {
    for (const key of ALL_KEYS) {
      this.surface(key);
      this.decal(key);
    }
    for (const kind of ALL_FACADES) {
      this.facade(kind);
      this.facadeInstanced(kind);
    }
    void this.glassPane;
    void this.grille;
    void this.ground;
    void this.detailInstanced;
  }

  dispose(): void {
    for (const material of this.ownedMaterials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.ownedMaterials.clear();
    this.textures.length = 0;
    this.surfaceMaterials.clear();
    this.decalMaterials.clear();
    this.facadeMaterials.clear();
    this.facadeTextures.clear();
    this.detailTextures.clear();
    this.reflective.length = 0;
    this.glassPaneMaterial = null;
    this.grilleMaterial = null;
    this.groundMaterial = null;
    this.detailInstancedMaterial = null;
  }

  // -------------------------------------------------------------------------

  private createSurface(key: MaterialKey): THREE.MeshStandardMaterial {
    let material: THREE.MeshStandardMaterial;
    switch (key) {
      case 'white':
        // Large cladding / roofing panels: 2 m seams. The tile is 8 m (4 x 4 panels, same texel
        // density as the other surfaces) so the per-panel tones do not repeat as a checkerboard.
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.white,
          map: this.detailTexture('panels-large', 8, () =>
            paintSurface({ size: 1024, seed: 11, grain: 0.012, mottle: 0.02, seams: { columns: 4, rows: 4, strength: 0.13, tone: 0.034 } })),
          roughness: 0.88,
          metalness: 0,
        });
        break;
      case 'panel':
        // Smaller staggered panels, a touch darker.
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.panel,
          map: this.detailTexture('panels-small', 4, () =>
            paintSurface({ size: 512, seed: 23, grain: 0.012, mottle: 0.02, seams: { columns: 2, rows: 4, strength: 0.08, stagger: true } })),
          roughness: 0.85,
          metalness: 0,
        });
        break;
      case 'concrete':
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.concrete,
          map: this.detailTexture('concrete', 6, () =>
            paintSurface({ size: 512, seed: 37, grain: 0.03, mottle: 0.05, seams: { columns: 2, rows: 2, strength: 0.09 }, tieHoles: true })),
          roughness: 0.93,
          metalness: 0,
        });
        break;
      case 'gray':
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.gray,
          map: this.fineTexture(),
          roughness: 0.8,
          metalness: 0,
        });
        break;
      case 'dark':
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.dark,
          map: this.fineTexture(),
          // Fully matte: any gloss on a near-black surface shows the warm sun as a brown sheen.
          roughness: 0.9,
          metalness: 0,
        });
        break;
      case 'metal':
        material = new THREE.MeshStandardMaterial({
          // A shade darker than the palette value: half of this material is diffuse, and at
          // full value a duct in the shade is as pale as the white roof it stands on.
          color: new THREE.Color(PALETTE.metal).multiplyScalar(0.8),
          map: this.detailTexture('brushed', 1.5, () =>
            paintSurface({ size: 256, seed: 53, grain: 0.02, mottle: 0.015, streaks: 0.06 })),
          // Satin, half-metallic: a polished metal mirrors the warm sun as a yellow blotch,
          // which falls outside the white / blue / red palette. This keeps a broad soft sheen.
          roughness: 0.55,
          metalness: 0.5,
          envMapIntensity: 1.1,
        });
        this.reflective.push(material);
        break;
      case 'red':
        // Runner red: a touch of emissive keeps it saturated on shaded sides,
        // where the blue sky light alone would turn it into a dull maroon.
        material = new THREE.MeshStandardMaterial({
          color: PALETTE.red,
          map: this.fineTexture(),
          // Matte enough that the sun highlight does not wash the red out towards salmon.
          roughness: 0.75,
          metalness: 0,
          emissive: PALETTE.red,
          emissiveIntensity: 0.4,
        });
        break;
      case 'glass':
        // Opaque mirror glass for solid glass volumes.
        material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(PALETTE.glass).lerp(new THREE.Color(0xffffff), 0.3),
          roughness: 0.06,
          metalness: 0.9,
          envMapIntensity: 1.15,
        });
        this.reflective.push(material);
        break;
    }
    material.name = `surface:${key}`;
    // Signs, doors and accent panels are often placed flush on a wall of another material.
    // A tiny, graded depth offset makes the same material win every time instead of z-fighting:
    // accents (red, dark, glass) over neutrals, neutrals over plain white.
    const priority = COPLANAR_PRIORITY[key];
    if (priority > 0) {
      material.polygonOffset = true;
      material.polygonOffsetFactor = -0.25 * priority;
      material.polygonOffsetUnits = -priority;
    }
    this.finish(material, 'surface', {});
    return material;
  }

  private facadeMaterial(kind: FacadeKind, instanced: boolean): THREE.MeshStandardMaterial {
    const cacheKey = `${kind}:${instanced ? 'instanced' : 'mesh'}`;
    let material = this.facadeMaterials.get(cacheKey);
    if (material) return material;

    let textures = this.facadeTextures.get(kind);
    if (!textures) {
      const canvases =
        kind === 'office' ? paintOfficeFacade(101) : kind === 'glass' ? paintGlassFacade(211) : paintConcreteFacade(307);
      const repeatU = 1 / FACADE.tileBays;
      const repeatV = 1 / FACADE.tileFloors;
      textures = {
        color: this.registerTexture(new THREE.CanvasTexture(canvases.color), true, repeatU, repeatV),
        surface: this.registerTexture(new THREE.CanvasTexture(canvases.surface), false, repeatU, repeatV),
      };
      this.facadeTextures.set(kind, textures);
    }
    material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.color,
      roughnessMap: textures.surface,
      metalnessMap: textures.surface,
      roughness: 1,
      metalness: 1,
      // Only the curtain walls mirror the sky at full strength. On the mostly matte office and
      // concrete facades the full environment adds blue image-based light on top of the
      // hemisphere light: white walls turn pale blue and lose their sun / shade contrast.
      envMapIntensity: kind === 'glass' ? 1.15 : 0.4,
    });
    material.name = `facade:${cacheKey}`;
    this.reflective.push(material);
    this.finish(material, `facade:${instanced ? 'instanced' : 'mesh'}`, { instancedFacade: instanced });
    this.facadeMaterials.set(cacheKey, material);
    return material;
  }

  private fineTexture(): THREE.Texture {
    return this.detailTexture('fine', 2, () => paintSurface({ size: 256, seed: 71, grain: 0.03, mottle: 0.025 }));
  }

  /** Cached near-white detail map; one tile covers `tileMeters` of world space. */
  private detailTexture(name: string, tileMeters: number, paint: () => HTMLCanvasElement): THREE.Texture {
    let texture = this.detailTextures.get(name);
    if (!texture) {
      texture = this.registerTexture(new THREE.CanvasTexture(paint()), true, 1 / tileMeters, 1 / tileMeters);
      this.detailTextures.set(name, texture);
    }
    return texture;
  }

  private registerTexture<T extends THREE.Texture>(texture: T, srgb: boolean, repeatU: number, repeatV: number): T {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatU, repeatV);
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = this.anisotropy;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    this.textures.push(texture);
    return texture;
  }

  /** Registers the material for disposal, hooks up the environment and installs the shader patch. */
  private finish(material: THREE.MeshStandardMaterial, variant: string, options: PatchOptions): void {
    this.ownedMaterials.add(material);
    if (this.reflective.includes(material)) material.envMap = this.environment;
    const haze = this.hazeUniforms;
    const softShadowChunk = this.softShadowChunk;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uRfHaze = haze.params;
      shader.uniforms.uRfHazeColor = haze.color;

      let vertex = shader.vertexShader;
      vertex = vertex.replace('#include <common>', `#include <common>\n${HAZE_VERTEX_PARS}${options.instancedFacade ? INSTANCED_FACADE_VERTEX_PARS : ''}`);
      vertex = vertex.replace('#include <project_vertex>', `#include <project_vertex>\n${HAZE_VERTEX}`);
      if (options.instancedFacade) {
        vertex = vertex.replace('#include <uv_vertex>', `#include <uv_vertex>\n${INSTANCED_FACADE_VERTEX}`);
      }
      shader.vertexShader = vertex;

      let fragment = shader.fragmentShader;
      fragment = fragment.replace('#include <common>', `#include <common>\n${HAZE_FRAGMENT_PARS}${options.instancedFacade ? INSTANCED_FACADE_VERTEX_PARS : ''}`);
      fragment = fragment.replace('#include <fog_fragment>', HAZE_FRAGMENT);
      if (softShadowChunk) fragment = fragment.replace('#include <shadowmap_pars_fragment>', softShadowChunk);
      if (options.instancedFacade) {
        // The top face of an instanced tower is a plain, matte, light roof.
        fragment = fragment.replace(
          '#include <color_fragment>',
          `#include <color_fragment>\nif ( vRfTop > 0.5 ) diffuseColor.rgb = vec3( 0.80, 0.83, 0.87 );`,
        );
        fragment = fragment.replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\nif ( vRfTop > 0.5 ) { roughnessFactor = 0.92; metalnessFactor = 0.0; }`,
        );
      }
      if (options.fresnelAlpha) {
        fragment = fragment.replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            float rfFacing = saturate( dot( normalize( vViewPosition ), normal ) );
            diffuseColor.a = mix( diffuseColor.a, 0.9, pow( 1.0 - rfFacing, 3.0 ) );
          }`,
        );
      }
      shader.fragmentShader = fragment;
    };
    material.customProgramCacheKey = () => `rooftop-flow:${variant}:${options.fresnelAlpha ? 'fresnel' : ''}`;
  }
}
