import type * as THREE from 'three';
import type { Materials } from '../../render/Materials';
import { canvasTexture, gray, speckle } from '../../render/textures';
import { createRandom } from '../../util/math';

/**
 * The trim sheet: one texture that holds every small architectural surface as a horizontal strip.
 * Strips tile along U and have a fixed height, so claddings, louvres, gratings, glazing and signs all
 * share a single material, which keeps a whole course section at one draw call for its details.
 */
export type StripName =
  | 'plain' // painted surface with a hint of grain; the default for anything that is only tinted
  | 'concrete'
  | 'cassette' // metal cladding panels with open joints
  | 'ribbed' // trapezoidal sheet, ribs vertical
  | 'louvre'
  | 'grate' // deck grating: dark bars, pale infill
  | 'mat' // walkway pads
  | 'plate' // chequer plate
  | 'glazing' // framed window units
  | 'glass'
  | 'metal'
  | 'cables';

export interface TrimStrip {
  readonly material: THREE.Material;
  /** Lower and upper V coordinate. */
  readonly v0: number;
  readonly v1: number;
  /** Real height of one repeat in metres. */
  readonly height: number;
  /** Width of one motif in metres. Faces are fitted to whole motifs; 0 = no visible motif. */
  readonly module: number;
  /** Repeat vertically instead of stretching one strip over the face. */
  readonly tile: boolean;
}

/** A rectangular picture on the sheet, in UV space. */
export interface SignArea {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly aspect: number;
}

export interface ArchitectureMaterials {
  readonly strips: Readonly<Record<StripName, TrimStrip>>;
  readonly signs: readonly SignArea[];
}

const SIZE = 2048;
const PIXELS_PER_METRE = 256;
/** Metres covered by one repeat along U. */
export const SHEET_METRES = SIZE / PIXELS_PER_METRE;
/** Rows at the strip borders that are painted but never sampled directly, against mip-map bleeding. */
const PADDING = 6;
const SIGN_WIDTHS = [704, 512, 832];

type StripPainter = (ctx: CanvasRenderingContext2D, height: number, random: () => number) => void;

interface StripSpec {
  px: number;
  module: number;
  tile: boolean;
  roughness: number;
  metalness: number;
  paint: StripPainter;
}

const each = (step: number, draw: (x: number, index: number) => void): void => {
  for (let x = 0, i = 0; x < SIZE; x += step, i++) draw(x, i);
};

const STRIPS: Record<StripName, StripSpec> = {
  plain: {
    px: 64, module: 0, tile: false, roughness: 0.66, metalness: 0,
    paint(ctx, h, random) {
      ctx.fillStyle = gray(0.975);
      ctx.fillRect(0, 0, SIZE, h);
      speckle(ctx, SIZE, h, random, 260, 0.55, 0.05);
    },
  },
  concrete: {
    px: 192, module: 2, tile: true, roughness: 0.9, metalness: 0,
    paint(ctx, h, random) {
      ctx.fillStyle = gray(0.945);
      ctx.fillRect(0, 0, SIZE, h);
      speckle(ctx, SIZE, h, random, 5200, 0.45, 0.13);
      // Faint rain streaks below the upper edge.
      for (let i = 0; i < 70; i++) {
        const length = h * (0.25 + random() * 0.7);
        const streak = ctx.createLinearGradient(0, 0, 0, length);
        streak.addColorStop(0, gray(0.45, 0.07));
        streak.addColorStop(1, gray(0.45, 0));
        ctx.fillStyle = streak;
        ctx.fillRect(random() * SIZE, 0, 3 + random() * 14, length);
      }
      each(512, (x) => {
        ctx.fillStyle = gray(0.35, 0.5);
        ctx.fillRect(x, 0, 3, h);
        ctx.fillStyle = gray(1, 0.5);
        ctx.fillRect(x + 3, 0, 2, h);
      });
    },
  },
  cassette: {
    px: 192, module: 1, tile: true, roughness: 0.48, metalness: 0.08,
    paint(ctx, h, random) {
      each(256, (x) => {
        ctx.fillStyle = gray(0.93 + random() * 0.05);
        ctx.fillRect(x, 0, 256, h);
        const sheen = ctx.createLinearGradient(0, 0, 0, h);
        sheen.addColorStop(0, gray(1, 0.3));
        sheen.addColorStop(1, gray(0.4, 0.1));
        ctx.fillStyle = sheen;
        ctx.fillRect(x, 0, 256, h);
        ctx.fillStyle = gray(0.12, 0.72);
        ctx.fillRect(x, 0, 5, h);
        ctx.fillRect(x, h - 5, 256, 5);
        ctx.fillStyle = gray(1, 0.6);
        ctx.fillRect(x + 5, 0, 2, h - 5);
        ctx.fillRect(x + 5, 0, 251, 2);
      });
    },
  },
  ribbed: {
    px: 96, module: 0.125, tile: false, roughness: 0.5, metalness: 0.1,
    paint(ctx, h) {
      each(32, (x) => {
        const rib = ctx.createLinearGradient(x, 0, x + 32, 0);
        rib.addColorStop(0, gray(0.99));
        rib.addColorStop(0.45, gray(0.96));
        rib.addColorStop(0.55, gray(0.62));
        rib.addColorStop(0.9, gray(0.72));
        rib.addColorStop(1, gray(0.99));
        ctx.fillStyle = rib;
        ctx.fillRect(x, 0, 32, h);
      });
    },
  },
  louvre: {
    px: 160, module: 0, tile: true, roughness: 0.5, metalness: 0.15,
    paint(ctx, h) {
      const slat = h / 8;
      for (let i = 0; i < 8; i++) {
        const blade = ctx.createLinearGradient(0, i * slat, 0, (i + 1) * slat);
        blade.addColorStop(0, gray(0.98));
        blade.addColorStop(0.5, gray(0.78));
        blade.addColorStop(0.56, gray(0.2));
        blade.addColorStop(1, gray(0.1));
        ctx.fillStyle = blade;
        ctx.fillRect(0, i * slat, SIZE, slat);
      }
    },
  },
  grate: {
    px: 256, module: 1, tile: true, roughness: 0.6, metalness: 0.25,
    paint(ctx, h, random) {
      ctx.fillStyle = '#7f8c98';
      ctx.fillRect(0, 0, SIZE, h);
      each(64, (x) => {
        for (let y = 0; y < h; y += 64) {
          ctx.fillStyle = gray(0.7 + random() * 0.1);
          ctx.fillRect(x + 7, y + 7, 50, 50);
          ctx.fillStyle = 'rgba(52,64,76,0.55)';
          for (let k = 0; k < 5; k++) {
            ctx.fillRect(x + 7 + k * 10 + 7, y + 7, 3, 50);
            ctx.fillRect(x + 7, y + 7 + k * 10 + 7, 50, 3);
          }
          ctx.fillStyle = '#2c3640';
          ctx.fillRect(x, y, 64, 7);
          ctx.fillRect(x, y + 57, 64, 7);
          ctx.fillRect(x, y, 7, 64);
          ctx.fillRect(x + 57, y, 7, 64);
        }
      });
    },
  },
  mat: {
    px: 128, module: 1, tile: true, roughness: 0.92, metalness: 0,
    paint(ctx, h, random) {
      each(256, (x) => {
        ctx.fillStyle = gray(0.82 + random() * 0.05);
        ctx.fillRect(x, 0, 256, h);
        ctx.fillStyle = gray(0.55, 0.5);
        for (let i = 13; i < 248; i += 14) for (let j = 11; j < h - 8; j += 14) ctx.fillRect(x + i, j, 7, 7);
        ctx.fillStyle = gray(0.3, 0.55);
        ctx.fillRect(x, 0, 5, h);
        ctx.fillRect(x, h - 4, 256, 4);
      });
    },
  },
  plate: {
    px: 96, module: 0, tile: true, roughness: 0.4, metalness: 0.5,
    paint(ctx, h) {
      ctx.fillStyle = gray(0.84);
      ctx.fillRect(0, 0, SIZE, h);
      ctx.lineWidth = 3;
      for (let y = 0; y < h; y += 16) {
        each(16, (x, i) => {
          const flip = (i + y / 16) % 2 === 0;
          ctx.strokeStyle = gray(1, 0.8);
          ctx.beginPath();
          ctx.moveTo(x + (flip ? 3 : 12), y + 3);
          ctx.lineTo(x + (flip ? 12 : 3), y + 12);
          ctx.stroke();
          ctx.strokeStyle = gray(0.35, 0.45);
          ctx.beginPath();
          ctx.moveTo(x + (flip ? 5 : 14), y + 4);
          ctx.lineTo(x + (flip ? 14 : 5), y + 13);
          ctx.stroke();
        });
      }
    },
  },
  glazing: {
    px: 224, module: 1, tile: false, roughness: 0.14, metalness: 0.55,
    paint(ctx, h, random) {
      each(256, (x) => {
        const pane = ctx.createLinearGradient(0, 0, 0, h);
        pane.addColorStop(0, '#22303d');
        pane.addColorStop(0.55, '#3f566b');
        pane.addColorStop(1, '#2b3b4a');
        ctx.fillStyle = pane;
        ctx.fillRect(x, 0, 256, h);
        // Blinds at different heights.
        ctx.fillStyle = gray(0.85, 0.16 + random() * 0.2);
        ctx.fillRect(x, 0, 256, h * random() * 0.6);
        ctx.fillStyle = '#e4e8ea';
        ctx.fillRect(x, 0, 11, h);
        ctx.fillRect(x + 245, 0, 11, h);
        ctx.fillRect(x, 0, 256, 7);
        ctx.fillRect(x, h - 9, 256, 9);
        ctx.fillStyle = 'rgba(12,20,30,0.5)';
        ctx.fillRect(x + 11, 7, 234, 4);
        ctx.fillRect(x + 11, 7, 4, h - 16);
      });
    },
  },
  glass: {
    px: 48, module: 0, tile: false, roughness: 0.1, metalness: 0.8,
    paint(ctx, h) {
      ctx.fillStyle = '#5d88a8';
      ctx.fillRect(0, 0, SIZE, h);
    },
  },
  metal: {
    px: 64, module: 0, tile: false, roughness: 0.4, metalness: 0.6,
    paint(ctx, h, random) {
      ctx.fillStyle = gray(0.9);
      ctx.fillRect(0, 0, SIZE, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = gray(random(), 0.05);
        ctx.fillRect(0, random() * h, SIZE, 1 + random());
      }
    },
  },
  cables: {
    px: 64, module: 0, tile: false, roughness: 0.6, metalness: 0.1,
    paint(ctx, h) {
      ctx.fillStyle = gray(0.36);
      ctx.fillRect(0, 0, SIZE, h);
      ['#e9ecee', '#8e99a4', '#e9ecee', '#3a444f', '#c4ccd2'].forEach((color, i) => {
        const y = 7 + i * 10.5;
        ctx.fillStyle = color;
        ctx.fillRect(0, y, SIZE, 8);
        ctx.fillStyle = gray(1, 0.35);
        ctx.fillRect(0, y + 1, SIZE, 2);
      });
      each(256, (x) => {
        ctx.fillStyle = gray(0.7);
        ctx.fillRect(x, 0, 12, h);
      });
    },
  },
};

/** Invented wayfinding and poster graphics; pure geometry plus a few neutral words. */
function paintSigns(ctx: CanvasRenderingContext2D, y: number, h: number): void {
  const label = (text: string, x: number, baseline: number, size: number, color: string, align: CanvasTextAlign = 'left') => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y + baseline);
  };
  const disc = (x: number, cy: number, radius: number, color: string, from = 0, to = Math.PI * 2) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + cy);
    ctx.arc(x, y + cy, radius, from, to);
    ctx.fill();
  };
  const [a, b, c] = SIGN_WIDTHS;
  const clipped = (x: number, w: number, background: string, draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = background;
    ctx.fillRect(x, y, w, h);
    draw();
    ctx.restore();
  };

  // Noon: a sun standing exactly on the centre line.
  clipped(0, a, '#f6b81c', () => {
    disc(a * 0.5, h * 0.98, h * 0.62, '#f8f7f2', Math.PI, Math.PI * 2);
    for (let i = 0; i < 9; i++) {
      const angle = Math.PI + ((i + 0.5) * Math.PI) / 9;
      ctx.strokeStyle = '#f8f7f2';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(a * 0.5 + Math.cos(angle) * h * 0.7, y + h * 0.98 + Math.sin(angle) * h * 0.7);
      ctx.lineTo(a * 0.5 + Math.cos(angle) * h * 0.88, y + h * 0.98 + Math.sin(angle) * h * 0.88);
      ctx.stroke();
    }
    label('12:00', a * 0.5, h * 0.86, h * 0.26, '#262d36', 'center');
  });
  // Tide: stacked half discs.
  clipped(a, b, '#1f6fd6', () => {
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 5; col++) {
        disc(a + (col + (row % 2 ? 0.5 : 0)) * 128 + 64, h * (0.3 + row * 0.24), 58, row % 2 ? '#8fc4f5' : '#f7f7f4', Math.PI, Math.PI * 2);
      }
    }
  });
  // Level: bold bars and a quarter circle.
  clipped(a + b, c, '#18a7a0', () => {
    const x = a + b;
    disc(x, h, h * 0.72, '#f7f7f4', -Math.PI / 2, 0);
    disc(x, h, h * 0.44, '#0d6f73', -Math.PI / 2, 0);
    ctx.fillStyle = '#f7f7f4';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + c * 0.58, y + h * (0.16 + i * 0.1), c * (0.34 - i * 0.06), h * 0.045);
    label('NORTH 4', x + c * 0.92, h * 0.84, h * 0.2, '#f7f7f4', 'right');
  });
}

function createArchitectureMaterials(materials: Materials): ArchitectureMaterials {
  const names = Object.keys(STRIPS) as StripName[];
  const signTop = names.reduce((sum, name) => sum + STRIPS[name].px, 0);
  const signHeight = SIZE - signTop;
  const random = createRandom(4711);

  const map = materials.track(
    canvasTexture(SIZE, SIZE, { x: 1, y: 1 }, 1, (ctx) => {
      let y = 0;
      for (const name of names) {
        const spec = STRIPS[name];
        ctx.save();
        ctx.translate(0, y);
        ctx.beginPath();
        ctx.rect(0, 0, SIZE, spec.px);
        ctx.clip();
        spec.paint(ctx, spec.px, random);
        ctx.restore();
        y += spec.px;
      }
      paintSigns(ctx, signTop, signHeight);
    }),
  );
  // Roughness in G, metalness in B: constant per strip, so a coarse texture is plenty.
  const orm = materials.track(
    canvasTexture(64, SIZE / 4, { x: 1, y: 1 }, 1, (ctx) => {
      let y = 0;
      const fill = (px: number, roughness: number, metalness: number) => {
        ctx.fillStyle = `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;
        ctx.fillRect(0, y / 4, 64, px / 4);
        y += px;
      };
      for (const name of names) fill(STRIPS[name].px, STRIPS[name].roughness, STRIPS[name].metalness);
      fill(signHeight, 0.55, 0);
    }, false),
  );
  const material = materials.standard({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });

  const strips = {} as Record<StripName, TrimStrip>;
  let y = 0;
  for (const name of names) {
    const { px, module, tile } = STRIPS[name];
    // Tiling strips use their full height so that the pattern continues across rows.
    const pad = tile ? 0.5 : PADDING;
    strips[name] = {
      material,
      v0: 1 - (y + px - pad) / SIZE,
      v1: 1 - (y + pad) / SIZE,
      height: px / PIXELS_PER_METRE,
      module,
      tile,
    };
    y += px;
  }
  let x = 0;
  const signs = SIGN_WIDTHS.map((width): SignArea => {
    const area = {
      u0: (x + 2) / SIZE,
      u1: (x + width - 2) / SIZE,
      v0: 2 / SIZE,
      v1: 1 - (signTop + 2) / SIZE,
      aspect: width / signHeight,
    };
    x += width;
    return area;
  });

  return { strips, signs };
}

const cache = new WeakMap<Materials, ArchitectureMaterials>();

export function architectureMaterials(materials: Materials): ArchitectureMaterials {
  let entry = cache.get(materials);
  if (!entry) cache.set(materials, (entry = createArchitectureMaterials(materials)));
  return entry;
}
