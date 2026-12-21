import * as THREE from 'three';
import { Random } from './city/Random.ts';

/**
 * Procedural textures, painted once at start-up. Every texture tiles, and its
 * `repeat` is set so that UVs measured in metres show it at its real size.
 */

/** Storey height shared by the window textures and the façade geometry. */
export const FLOOR_HEIGHT = 3.6;
/** Width of one window pane in the window and glass textures. */
export const PANE_WIDTH = 1.5;

type Context = CanvasRenderingContext2D;

interface TileOptions {
  /** Size of one tile in metres. */
  width: number;
  height: number;
  /** Pixel size; the height defaults to the width. */
  pixels: number;
  pixelsHigh?: number;
  anisotropy: number;
  /** Colour textures are sRGB, data textures (roughness, normals) are linear. */
  data?: boolean;
}

/** Paints a tile. The context is scaled to metres with the origin at the top left. */
function paintTile(options: TileOptions, paint: (ctx: Context, width: number, height: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = options.pixels;
  canvas.height = options.pixelsHigh ?? options.pixels;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / options.width, canvas.height / options.height);
  paint(ctx, options.width, options.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / options.width, 1 / options.height);
  texture.colorSpace = options.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy;
  return texture;
}

let noiseCanvas: HTMLCanvasElement | null = null;

function grainCanvas(): HTMLCanvasElement {
  if (noiseCanvas) return noiseCanvas;
  noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = noiseCanvas.height = 256;
  const ctx = noiseCanvas.getContext('2d')!;
  const image = ctx.createImageData(256, 256);
  const random = new Random(77);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = random.next() < 0.5 ? 0 : 255;
    image.data[i + 3] = random.next() * 255;
  }
  ctx.putImageData(image, 0, 0);
  return noiseCanvas;
}

/** Fine grain over the whole tile; `cell` is the size of one noise tile in metres. */
function grain(ctx: Context, width: number, height: number, cell: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let x = 0; x < width - 1e-6; x += cell) {
    for (let y = 0; y < height - 1e-6; y += cell) ctx.drawImage(grainCanvas(), x, y, cell, cell);
  }
  ctx.restore();
}

/** Soft round stain that wraps across the tile edges. */
function stain(ctx: Context, width: number, height: number, x: number, y: number, radius: number, rgb: string, alpha: number): void {
  for (const ox of [-width, 0, width]) {
    for (const oy of [-height, 0, height]) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + radius < 0 || cx - radius > width || cy + radius < 0 || cy - radius > height) continue;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
      gradient.addColorStop(0.6, `rgba(${rgb},${alpha * 0.55})`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
  }
}

function stains(ctx: Context, width: number, height: number, random: Random, count: number, radius: [number, number], alpha: [number, number], rgb = '92,112,132'): void {
  for (let i = 0; i < count; i++) {
    stain(ctx, width, height, random.range(0, width), random.range(0, height), random.range(...radius), rgb, random.range(...alpha));
  }
}

/** White roofing membrane: welded sheets, large expansion joints, repairs and scuffs. */
export function roofTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 16, height: 16, pixels: 2048, anisotropy }, (ctx, w, h) => {
    const random = new Random(11);
    ctx.fillStyle = '#f8f9f9';
    ctx.fillRect(0, 0, w, h);
    const sheet = 2;
    for (let x = 0; x < w; x += sheet) {
      ctx.fillStyle = `rgba(110,130,150,${random.range(0, 0.045)})`;
      ctx.fillRect(x, 0, sheet, h);
    }
    stains(ctx, w, h, random, 46, [0.7, 3.4], [0.02, 0.075]);
    stains(ctx, w, h, random, 60, [0.12, 0.5], [0.03, 0.1], '84,92,102');
    grain(ctx, w, h, 4, 0.05);

    for (let x = 0; x < w; x += sheet) {
      // Lapped weld: a slim raised band with a shadow line on one side.
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x, 0, 0.09, h);
      ctx.fillStyle = 'rgba(70,88,108,0.13)';
      ctx.fillRect(x + 0.09, 0, 0.014, h);
      const y = ((x / sheet) % 2) * 4 + 2;
      for (const end of [y, y + 8]) {
        ctx.fillStyle = 'rgba(70,88,108,0.12)';
        ctx.fillRect(x + 0.09, end, sheet - 0.09, 0.014);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(x + 0.09, end - 0.07, sheet - 0.09, 0.07);
      }
    }
    ctx.fillStyle = 'rgba(52,66,84,0.34)';
    ctx.fillRect(0, 0, 0.026, h);
    ctx.fillRect(w / 2, 0, 0.026, h);
    ctx.fillRect(0, 0, w, 0.026);
    ctx.fillRect(0, h / 2, w, 0.026);

    for (let i = 0; i < 7; i++) {
      const pw = random.range(0.4, 1.3);
      const ph = random.range(0.3, 0.9);
      const x = random.range(0.4, w - 1.8);
      const y = random.range(0.4, h - 1.4);
      ctx.fillStyle = random.chance(0.5) ? 'rgba(120,138,156,0.1)' : 'rgba(255,255,255,0.7)';
      ctx.fillRect(x, y, pw, ph);
      ctx.strokeStyle = 'rgba(80,98,118,0.16)';
      ctx.lineWidth = 0.012;
      ctx.strokeRect(x, y, pw, ph);
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const x = random.range(0.4, w - 0.4);
      const y = random.range(0.4, h - 0.4);
      const angle = random.range(0, Math.PI * 2);
      const length = random.range(0.05, 0.4);
      ctx.strokeStyle = `rgba(60,72,86,${random.range(0.08, 0.26)})`;
      ctx.lineWidth = random.range(0.006, 0.025);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.stroke();
    }
  });
}

/** Smooth painted render with the faintest rain streaks. */
export function paintedWallTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 8, height: 8, pixels: 512, anisotropy }, (ctx, w, h) => {
    const random = new Random(23);
    ctx.fillStyle = '#fbfbfc';
    ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, random, 26, [0.5, 2.6], [0.015, 0.05]);
    for (let i = 0; i < 46; i++) {
      const x = random.range(0, w);
      const y = random.range(0, h);
      const length = random.range(0.6, 3);
      const gradient = ctx.createLinearGradient(0, y, 0, y + length);
      gradient.addColorStop(0, `rgba(90,108,126,${random.range(0.03, 0.075)})`);
      gradient.addColorStop(1, 'rgba(90,108,126,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, random.range(0.03, 0.16), Math.min(length, h - y));
    }
    grain(ctx, w, h, 4, 0.035);
  });
}

/** White cladding panels, one storey tall, with open joints. */
export function panelTexture(anisotropy: number): THREE.CanvasTexture {
  const width = 7.2;
  const height = FLOOR_HEIGHT * 2;
  return paintTile({ width, height, pixels: 1024, anisotropy }, (ctx, w, h) => {
    const random = new Random(31);
    ctx.fillStyle = '#fafbfb';
    ctx.fillRect(0, 0, w, h);
    const columns = 4;
    const rows = 4;
    const pw = w / columns;
    const ph = h / rows;
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        ctx.fillStyle = `rgba(96,118,142,${random.range(0, 0.085)})`;
        ctx.fillRect(column * pw, row * ph, pw, ph);
      }
    }
    stains(ctx, w, h, random, 16, [0.6, 2.2], [0.015, 0.045]);
    grain(ctx, w, h, 3.6, 0.035);
    for (let column = 0; column < columns; column++) {
      ctx.fillStyle = 'rgba(52,70,92,0.4)';
      ctx.fillRect(column * pw, 0, 0.03, h);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(column * pw + 0.03, 0, 0.02, h);
    }
    for (let row = 0; row < rows; row++) {
      const major = row % 2 === 0;
      ctx.fillStyle = major ? 'rgba(48,66,88,0.5)' : 'rgba(60,80,104,0.26)';
      ctx.fillRect(0, row * ph, w, major ? 0.05 : 0.025);
      const drip = ctx.createLinearGradient(0, row * ph, 0, row * ph + 0.5);
      drip.addColorStop(0, 'rgba(80,100,122,0.09)');
      drip.addColorStop(1, 'rgba(80,100,122,0)');
      ctx.fillStyle = drip;
      ctx.fillRect(0, row * ph, w, 0.5);
    }
  });
}

/** Cast concrete with pour joints, tie holes and blotches. */
export function concreteTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 6, height: 6, pixels: 512, anisotropy }, (ctx, w, h) => {
    const random = new Random(41);
    ctx.fillStyle = '#eff0f0';
    ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, random, 50, [0.2, 1.8], [0.02, 0.09], '78,86,96');
    stains(ctx, w, h, random, 20, [0.3, 1.2], [0.05, 0.14], '255,255,255');
    grain(ctx, w, h, 2, 0.1);
    ctx.fillStyle = 'rgba(50,58,68,0.28)';
    for (const joint of [0, 3]) {
      ctx.fillRect(joint, 0, 0.025, h);
      ctx.fillRect(0, joint, w, 0.025);
    }
    ctx.fillStyle = 'rgba(40,48,58,0.35)';
    for (const x of [0.6, 2.4, 3.6, 5.4]) {
      for (const y of [0.6, 2.4, 3.6, 5.4]) {
        ctx.beginPath();
        ctx.arc(x, y, 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Pale galvanised sheet: soft brushed bands and spangle. */
export function metalTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 2, height: 2, pixels: 256, anisotropy }, (ctx, w, h) => {
    const random = new Random(53);
    ctx.fillStyle = '#f3f5f6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const y = random.range(0, h);
      ctx.fillStyle = random.chance(0.5)
        ? `rgba(96,112,128,${random.range(0.02, 0.07)})`
        : `rgba(255,255,255,${random.range(0.05, 0.2)})`;
      ctx.fillRect(0, y, w, Math.min(random.range(0.008, 0.06), h - y));
    }
    stains(ctx, w, h, random, 12, [0.15, 0.6], [0.02, 0.07]);
  });
}

/** Horizontal louvre blades: lit upper lip, dark gap below. */
export function grilleTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 0.96, height: 0.96, pixels: 256, anisotropy }, (ctx, w, h) => {
    const blades = 8;
    const pitch = h / blades;
    for (let i = 0; i < blades; i++) {
      const y = i * pitch;
      const gradient = ctx.createLinearGradient(0, y, 0, y + pitch);
      gradient.addColorStop(0, '#f4f7f9');
      gradient.addColorStop(0.14, '#c3ccd4');
      gradient.addColorStop(0.55, '#8996a3');
      gradient.addColorStop(0.62, '#27303a');
      gradient.addColorStop(1, '#10161d');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, y, w, pitch + 0.002);
    }
    ctx.fillStyle = 'rgba(20,28,36,0.5)';
    ctx.fillRect(0, 0, 0.02, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0.02, 0, 0.02, h);
  });
}

export function asphaltTexture(anisotropy: number): THREE.CanvasTexture {
  return paintTile({ width: 20, height: 20, pixels: 512, anisotropy }, (ctx, w, h) => {
    const random = new Random(67);
    ctx.fillStyle = '#d6dade';
    ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, random, 40, [1, 5], [0.04, 0.16], '40,48,58');
    stains(ctx, w, h, random, 14, [1, 4], [0.05, 0.14], '255,255,255');
    grain(ctx, w, h, 5, 0.12);
    ctx.strokeStyle = 'rgba(30,38,46,0.25)';
    ctx.lineWidth = 0.06;
    for (let i = 0; i < 10; i++) ctx.strokeRect(random.range(0, w - 5), random.range(0, h - 4), random.range(1, 5), random.range(0.6, 4));
  });
}

interface GlassMaps {
  map: THREE.CanvasTexture;
  /** Green: roughness, blue: metalness. */
  surface: THREE.CanvasTexture;
}

const GLASS_TILE = { width: PANE_WIDTH * 8, height: FLOOR_HEIGHT * 4 } as const;

/** Dark strip windows: every pane differs a little, some have their blinds down. */
export function windowTextures(anisotropy: number): GlassMaps {
  const blinds: { x: number; y: number; drop: number }[] = [];
  const map = paintTile({ ...GLASS_TILE, pixels: 1024, anisotropy }, (ctx, w, h) => {
    const random = new Random(83);
    for (let y = 0; y < h - 0.01; y += FLOOR_HEIGHT) {
      for (let x = 0; x < w - 0.01; x += PANE_WIDTH) {
        const tone = random.range(0.55, 1.25);
        const top = `rgb(${34 * tone},${48 * tone},${66 * tone})`;
        const bottom = `rgb(${62 * tone},${84 * tone},${108 * tone})`;
        const gradient = ctx.createLinearGradient(0, y, 0, y + 2.4);
        gradient.addColorStop(0, top);
        gradient.addColorStop(1, bottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, PANE_WIDTH, FLOOR_HEIGHT);
        if (random.chance(0.24)) {
          const drop = random.pick([0.5, 0.75, 2.6]);
          blinds.push({ x, y, drop });
          ctx.fillStyle = `rgba(${random.pick(['198,212,226', '170,188,206', '214,220,226'])},${random.range(0.22, 0.5)})`;
          ctx.fillRect(x, y, PANE_WIDTH, drop);
          ctx.fillStyle = 'rgba(40,56,76,0.22)';
          for (let slat = 0.06; slat < drop; slat += 0.12) ctx.fillRect(x, y + slat, PANE_WIDTH, 0.04);
        }
        ctx.fillStyle = '#8796a5';
        ctx.fillRect(x + PANE_WIDTH - 0.045, y, 0.09, FLOOR_HEIGHT);
      }
      ctx.fillStyle = '#8796a5';
      ctx.fillRect(0, y, 0.045, FLOOR_HEIGHT);
      // Shadow of the slab above.
      const shadow = ctx.createLinearGradient(0, y, 0, y + 0.75);
      shadow.addColorStop(0, 'rgba(6,14,28,0.85)');
      shadow.addColorStop(0.55, 'rgba(6,14,28,0.6)');
      shadow.addColorStop(1, 'rgba(6,14,28,0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(0, y, w, 0.75);
    }
  });
  const surface = paintTile({ ...GLASS_TILE, pixels: 512, anisotropy, data: true }, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(0,30,150)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(0,150,20)';
    for (const blind of blinds) ctx.fillRect(blind.x, blind.y, PANE_WIDTH, blind.drop);
    for (let x = 0; x <= w; x += PANE_WIDTH) ctx.fillRect(x - 0.045, 0, 0.09, h);
  });
  return { map, surface };
}

/** Blue curtain wall: tall panes, a spandrel per storey and slim pale mullions. */
export function curtainWallTextures(anisotropy: number): GlassMaps & { normal: THREE.CanvasTexture } {
  const spandrel = 0.9;
  const map = paintTile({ ...GLASS_TILE, pixels: 1024, anisotropy }, (ctx, w, h) => {
    const random = new Random(97);
    for (let y = 0; y < h - 0.01; y += FLOOR_HEIGHT) {
      for (let x = 0; x < w - 0.01; x += PANE_WIDTH) {
        const tone = random.range(0.78, 1.16);
        ctx.fillStyle = `rgb(${96 * tone},${142 * tone},${178 * tone})`;
        ctx.fillRect(x, y, PANE_WIDTH, FLOOR_HEIGHT);
        if (random.chance(0.14)) {
          ctx.fillStyle = `rgba(214,228,238,${random.range(0.25, 0.5)})`;
          ctx.fillRect(x, y, PANE_WIDTH, random.pick([0.7, 1.3, 2.7]));
        }
        ctx.fillStyle = 'rgba(38,66,96,0.5)';
        ctx.fillRect(x, y + FLOOR_HEIGHT - spandrel, PANE_WIDTH, spandrel);
      }
      ctx.fillStyle = '#dbe5ec';
      ctx.fillRect(0, y, w, 0.07);
      ctx.fillStyle = 'rgba(214,226,236,0.7)';
      ctx.fillRect(0, y + FLOOR_HEIGHT - spandrel, w, 0.045);
    }
    ctx.fillStyle = '#d3dfe8';
    for (let x = 0; x <= w; x += PANE_WIDTH) ctx.fillRect(x - 0.03, 0, 0.06, h);
  });
  const surface = paintTile({ ...GLASS_TILE, pixels: 512, anisotropy, data: true }, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(0,18,205)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(0,140,30)';
    for (let x = 0; x <= w; x += PANE_WIDTH) ctx.fillRect(x - 0.03, 0, 0.06, h);
    for (let y = 0; y < h; y += FLOOR_HEIGHT) ctx.fillRect(0, y, w, 0.07);
  });
  // Panes are never perfectly aligned: tiny tilts break up the reflection.
  const normal = paintTile({ ...GLASS_TILE, pixels: 256, anisotropy, data: true }, (ctx, w, h) => {
    const random = new Random(101);
    for (let y = 0; y < h - 0.01; y += FLOOR_HEIGHT) {
      for (let x = 0; x < w - 0.01; x += PANE_WIDTH) {
        const tilt = () => Math.round(128 + random.range(-5, 5));
        ctx.fillStyle = `rgb(${tilt()},${tilt()},255)`;
        ctx.fillRect(x, y, PANE_WIDTH, FLOOR_HEIGHT);
      }
    }
  });
  return { map, surface, normal };
}

/** Flat façade for buildings too far away for modelled windows. */
export function distantFacadeTexture(kind: 'strips' | 'grid' | 'glass', anisotropy: number): THREE.CanvasTexture {
  const columns = 8;
  const floors = 8;
  const width = columns * 3;
  const height = floors * FLOOR_HEIGHT;
  return paintTile({ width, height, pixels: 512, anisotropy }, (ctx, w, h) => {
    const random = new Random(kind === 'strips' ? 111 : kind === 'grid' ? 113 : 117);
    ctx.fillStyle = kind === 'glass' ? '#6f9dbd' : '#f4f6f8';
    ctx.fillRect(0, 0, w, h);
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * FLOOR_HEIGHT;
      for (let column = 0; column < columns; column++) {
        const x = column * 3;
        const tone = random.range(0.7, 1.25);
        if (kind === 'glass') {
          ctx.fillStyle = `rgba(${40 * tone},${82 * tone},${122 * tone},0.75)`;
          ctx.fillRect(x + 0.12, y + 0.3, 2.76, 3.1);
        } else if (kind === 'strips') {
          ctx.fillStyle = `rgb(${46 * tone},${66 * tone},${90 * tone})`;
          ctx.fillRect(x, y + 0.2, 2.86, 1.95);
        } else {
          ctx.fillStyle = `rgb(${48 * tone},${70 * tone},${96 * tone})`;
          ctx.fillRect(x + 0.6, y + 0.4, 1.8, 1.85);
        }
      }
    }
    if (kind === 'glass') {
      ctx.fillStyle = 'rgba(226,238,246,0.85)';
      for (let column = 0; column < columns; column++) ctx.fillRect(column * 3, 0, 0.24, h);
    }
  });
}
