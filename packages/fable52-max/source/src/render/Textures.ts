/**
 * Procedural surface textures, painted on canvases at start-up. Nothing is downloaded.
 *
 * Every texture tiles seamlessly. Facade textures are laid out so that the top edge of
 * the image is the roof line of a building: window rows hang from the top of each tower
 * no matter how tall it is.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/math.ts';

export interface SurfaceTextures {
  map: THREE.CanvasTexture;
  /** Green = roughness, blue = metalness (three's packing). */
  orm?: THREE.CanvasTexture;
}

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is not available');
  return [c, ctx];
}

function rgb(r: number, g: number, b: number, a = 1): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

/** Roughness / metalness pair as an ORM colour. */
function orm(roughness: number, metalness: number): string {
  return rgb(255, roughness * 255, metalness * 255);
}

/** Tileable value noise on a `period` x `period` lattice. */
function makeTileNoise(period: number, rand: () => number): (x: number, y: number) => number {
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
  return (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % period) + period) % period;
    const y0 = ((yi % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const a = lattice[y0 * period + x0];
    const b = lattice[y0 * period + x1];
    const c = lattice[y1 * period + x0];
    const d = lattice[y1 * period + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

/**
 * Adds cloudy low-frequency variation plus per-pixel grain to whatever is on the canvas.
 * Both are tileable. `cloud` and `grain` are amplitudes in 0..255 units.
 */
function weather(ctx: Ctx, w: number, h: number, seed: number, cloud: number, grain: number, cells = 8): void {
  const rand = mulberry32(seed);
  const n1 = makeTileNoise(cells, rand);
  const n2 = makeTileNoise(cells * 4, rand);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const c = (n1(u * cells, v * cells) - 0.5) * 0.65 + (n2(u * cells * 4, v * cells * 4) - 0.5) * 0.35;
      const delta = c * 2 * cloud + (rand() - 0.5) * 2 * grain;
      const i = (y * w + x) * 4;
      d[i] += delta;
      d[i + 1] += delta;
      d[i + 2] += delta;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function finish(canvas: HTMLCanvasElement, anisotropy: number, color = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

// ------------------------------------------------------------------------- flat surfaces

/** Neutral white with a little grain; tinted by the material colour. Tile: 2 m. */
function plain(aniso: number): SurfaceTextures {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = rgb(246, 246, 246);
  ctx.fillRect(0, 0, 256, 256);
  weather(ctx, 256, 256, 11, 4, 4, 6);
  return { map: finish(c, aniso) };
}

/** White roof membrane in 2 m sheets. Tile: 4 m. */
function roof(aniso: number): SurfaceTextures {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = rgb(244, 245, 243);
  ctx.fillRect(0, 0, S, S);
  const rand = mulberry32(21);
  // Faint stains.
  for (let i = 0; i < 26; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 18 + rand() * 60;
    for (const [ox, oy] of [
      [0, 0],
      [S, 0],
      [-S, 0],
      [0, S],
      [0, -S],
    ]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, rgb(150, 156, 160, 0.05 + rand() * 0.04));
      g.addColorStop(1, rgb(150, 156, 160, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  // Each sheet a touch lighter or darker than its neighbours.
  const tones = [0.05, 0, 0.085, 0.03];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = rgb(96, 104, 114, tones[i]);
    ctx.fillRect((i % 2) * 256, Math.floor(i / 2) * 256, 256, 256);
  }
  weather(ctx, S, S, 22, 6, 4);
  // Sheet seams: a darker line with a light edge beside it.
  for (let i = 0; i < 2; i++) {
    const p = i * 256;
    ctx.fillStyle = rgb(92, 100, 110, 0.5);
    ctx.fillRect(p, 0, 2.5, S);
    ctx.fillRect(0, p, S, 2.5);
    ctx.fillStyle = rgb(255, 255, 255, 0.5);
    ctx.fillRect(p + 2, 0, 1.5, S);
    ctx.fillRect(0, p + 2, S, 1.5);
  }
  // Rare specks.
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rgb(90, 96, 104, 0.1 + rand() * 0.16);
    ctx.fillRect(rand() * S, rand() * S, 1 + rand() * 1.6, 1 + rand() * 1.6);
  }
  return { map: finish(c, aniso) };
}

/** Painted cladding in large staggered panels. Tile: 4 m x 4 m. */
function wall(aniso: number): SurfaceTextures {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = rgb(247, 247, 245);
  ctx.fillRect(0, 0, S, S);
  const rand = mulberry32(31);
  // Panels: 2 m x 1 m, each a hair lighter or darker.
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col < 2; col++) {
      const x = col * 256 + (row % 2) * 128;
      const shade = (rand() - 0.5) * 5;
      ctx.fillStyle = shade > 0 ? rgb(255, 255, 255, shade / 16) : rgb(110, 118, 128, -shade / 26);
      ctx.fillRect(x, row * 128, 256, 128);
    }
  }
  // Vertical weathering streaks.
  for (let i = 0; i < 40; i++) {
    const x = rand() * S;
    const g = ctx.createLinearGradient(0, 0, 0, S);
    const a = 0.02 + rand() * 0.03;
    g.addColorStop(0, rgb(140, 148, 156, a));
    g.addColorStop(0.5, rgb(140, 148, 156, a * 0.4));
    g.addColorStop(1, rgb(140, 148, 156, a));
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + rand() * 6, S);
  }
  weather(ctx, S, S, 32, 3, 2.5);
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = rgb(96, 104, 114, 0.5);
    ctx.fillRect(0, row * 128, S, 2);
    ctx.fillStyle = rgb(255, 255, 255, 0.55);
    ctx.fillRect(0, row * 128 + 1.5, S, 1.2);
    for (let col = 0; col < 2; col++) {
      const x = col * 256 + (row % 2) * 128;
      ctx.fillStyle = rgb(96, 104, 114, 0.44);
      ctx.fillRect(x, row * 128, 2, 128);
    }
  }
  return { map: finish(c, aniso) };
}

/** Cast concrete with formwork lines and tie holes. Tile: 4 m. */
function concrete(aniso: number): SurfaceTextures {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = rgb(236, 238, 240);
  ctx.fillRect(0, 0, S, S);
  weather(ctx, S, S, 41, 13, 6, 6);
  const rand = mulberry32(42);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = rgb(80, 86, 92, 0.22);
    ctx.fillRect(i * 256, 0, 2, S);
    ctx.fillRect(0, i * 256, S, 2);
  }
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const px = 64 + x * 128;
      const py = 64 + y * 128;
      ctx.fillStyle = rgb(70, 76, 82, 0.35);
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgb(255, 255, 255, 0.35);
      ctx.beginPath();
      ctx.arc(px + 0.8, py + 1.2, 3.2, 0.2, 1.6);
      ctx.fill();
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = rand() * S;
    ctx.fillStyle = rgb(90, 96, 102, 0.03 + rand() * 0.04);
    ctx.fillRect(x, 0, 1 + rand() * 4, S);
  }
  return { map: finish(c, aniso) };
}

/** Clipped hedge. Tile: 1 m. */
function hedge(aniso: number): SurfaceTextures {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = rgb(190, 205, 180);
  ctx.fillRect(0, 0, S, S);
  const rand = mulberry32(51);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const l = 150 + rand() * 105;
    ctx.fillStyle = rgb(l * 0.82, l, l * 0.7, 0.75);
    const r = 1.5 + rand() * 3.5;
    for (const [ox, oy] of [
      [0, 0],
      [S, 0],
      [0, S],
      [S, S],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x - ox, y - oy, r, r * 0.55, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  weather(ctx, S, S, 52, 16, 8, 5);
  return { map: finish(c, aniso) };
}

/** Photovoltaic panel. Tile: 1.2 m. */
function solar(aniso: number): SurfaceTextures {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [oc, octx] = makeCanvas(S, S);
  ctx.fillStyle = rgb(24, 46, 92);
  ctx.fillRect(0, 0, S, S);
  octx.fillStyle = orm(0.16, 0.55);
  octx.fillRect(0, 0, S, S);
  const cell = S / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const g = ctx.createLinearGradient(x * cell, y * cell, (x + 1) * cell, (y + 1) * cell);
      g.addColorStop(0, rgb(36, 66, 128));
      g.addColorStop(1, rgb(20, 40, 84));
      ctx.fillStyle = g;
      ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    }
  }
  ctx.fillStyle = rgb(196, 206, 216);
  octx.fillStyle = orm(0.5, 0.7);
  for (let i = 0; i <= 4; i++) {
    const p = Math.min(S - 3, i * cell - 1.5);
    const q = Math.max(0, p);
    ctx.fillRect(q, 0, 3, S);
    ctx.fillRect(0, q, S, 3);
    octx.fillRect(q, 0, 3, S);
    octx.fillRect(0, q, S, 3);
  }
  // Fine bus bars.
  ctx.fillStyle = rgb(120, 150, 200, 0.35);
  for (let i = 0; i < 16; i++) ctx.fillRect(0, i * (S / 16) + 7, S, 1);
  return { map: finish(c, aniso), orm: finish(oc, aniso, false) };
}

// ------------------------------------------------------------------------------ facades

interface Pane {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Paints one glass pane on both the colour and the ORM canvas. */
function glassPane(ctx: Ctx, octx: Ctx, p: Pane, rand: () => number, bright: boolean): void {
  // Reflective, blue tinted. The colour is the tint of the reflection (metal workflow),
  // so it is kept bright: the pane shows the sky, not a dark hole.
  const v = rand();
  const base = bright ? [150 + v * 26, 190 + v * 20, 226 + v * 14] : [84 + v * 30, 122 + v * 30, 168 + v * 30];
  const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  g.addColorStop(0, rgb(base[0] * 0.9, base[1] * 0.94, base[2]));
  g.addColorStop(1, rgb(base[0], base[1], base[2]));
  ctx.fillStyle = g;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  octx.fillStyle = orm(0.05 + rand() * 0.07, 1);
  octx.fillRect(p.x, p.y, p.w, p.h);
}

/** Curtain wall: floor-to-ceiling glass with slim mullions. Tile: 6 m x 7.2 m (two floors). */
function glassFacade(aniso: number): SurfaceTextures {
  const W = 512;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const [oc, octx] = makeCanvas(W, H);
  const rand = mulberry32(61);
  ctx.fillStyle = rgb(206, 214, 222);
  ctx.fillRect(0, 0, W, H);
  octx.fillStyle = orm(0.45, 0.35);
  octx.fillRect(0, 0, W, H);
  const floors = 2;
  const bays = 4;
  const fh = H / floors;
  const bw = W / bays;
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = b * bw + 3;
      const y = f * fh;
      // Spandrel strip at the top of each floor (hides the slab edge), vision glass below.
      glassPane(ctx, octx, { x, y: y + 4, w: bw - 6, h: fh * 0.2 }, rand, false);
      glassPane(ctx, octx, { x, y: y + 4 + fh * 0.2 + 3, w: bw - 6, h: fh * 0.8 - 7 }, rand, true);
      // The odd blind, drawn as a lighter top half.
      if (rand() < 0.16) {
        const bh = fh * (0.15 + rand() * 0.4);
        ctx.fillStyle = rgb(236, 240, 244, 0.5);
        ctx.fillRect(x, y + 4 + fh * 0.2 + 3, bw - 6, bh);
        octx.fillStyle = orm(0.3, 0.6);
        octx.fillRect(x, y + 4 + fh * 0.2 + 3, bw - 6, bh);
      }
    }
  }
  return { map: finish(c, aniso), orm: finish(oc, aniso, false) };
}

/** White building with continuous ribbon windows. Tile: 8 m x 3.6 m (one floor). */
function ribbonFacade(aniso: number): SurfaceTextures {
  const W = 512;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  const [oc, octx] = makeCanvas(W, H);
  const rand = mulberry32(71);
  ctx.fillStyle = rgb(247, 247, 245);
  ctx.fillRect(0, 0, W, H);
  octx.fillStyle = orm(0.78, 0);
  octx.fillRect(0, 0, W, H);
  // Top 46% of the tile: white spandrel. Rest: window band.
  const bandY = Math.round(H * 0.46);
  const bandH = H - bandY - 8;
  const panes = 8;
  const pw = W / panes;
  for (let i = 0; i < panes; i++) {
    glassPane(ctx, octx, { x: i * pw + 2, y: bandY, w: pw - 4, h: bandH }, rand, false);
    if (rand() < 0.3) {
      const bh = bandH * (0.25 + rand() * 0.6);
      ctx.fillStyle = rgb(238, 240, 240, 0.86);
      ctx.fillRect(i * pw + 2, bandY, pw - 4, bh);
      octx.fillStyle = orm(0.6, 0.1);
      octx.fillRect(i * pw + 2, bandY, pw - 4, bh);
      ctx.fillStyle = rgb(150, 158, 166, 0.5);
      for (let s = 4; s < bh; s += 6) ctx.fillRect(i * pw + 2, bandY + s, pw - 4, 1);
    }
  }
  // Shadow under the spandrel (the windows are set back), sill below the band.
  const g = ctx.createLinearGradient(0, bandY, 0, bandY + 22);
  g.addColorStop(0, rgb(10, 24, 48, 0.55));
  g.addColorStop(1, rgb(10, 24, 48, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, bandY, W, 22);
  ctx.fillStyle = rgb(214, 218, 222);
  ctx.fillRect(0, H - 8, W, 8);
  octx.fillStyle = orm(0.6, 0.1);
  octx.fillRect(0, H - 8, W, 8);
  // Spandrel joints.
  ctx.fillStyle = rgb(130, 138, 146, 0.25);
  for (let i = 0; i < 4; i++) ctx.fillRect(i * 128 + 63, 0, 1.5, bandY);
  ctx.fillRect(0, 0, W, 2);
  return { map: finish(c, aniso), orm: finish(oc, aniso, false) };
}

/** White building with punched windows. Tile: 8 m x 7.2 m (two floors, two bays). */
function gridFacade(aniso: number): SurfaceTextures {
  const W = 512;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const [oc, octx] = makeCanvas(W, H);
  const rand = mulberry32(81);
  ctx.fillStyle = rgb(246, 246, 244);
  ctx.fillRect(0, 0, W, H);
  octx.fillStyle = orm(0.8, 0);
  octx.fillRect(0, 0, W, H);
  weather(ctx, W, H, 82, 3, 2);
  const bw = W / 2;
  const fh = H / 2;
  for (let f = 0; f < 2; f++) {
    for (let b = 0; b < 2; b++) {
      const x = b * bw + bw * 0.19;
      const y = f * fh + fh * 0.3;
      const w = bw * 0.62;
      const h = fh * 0.52;
      // Frame, then two panes.
      ctx.fillStyle = rgb(176, 184, 192);
      ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      octx.fillStyle = orm(0.5, 0.4);
      octx.fillRect(x - 4, y - 4, w + 8, h + 8);
      glassPane(ctx, octx, { x, y, w: w / 2 - 2, h }, rand, false);
      glassPane(ctx, octx, { x: x + w / 2 + 2, y, w: w / 2 - 2, h }, rand, false);
      if (rand() < 0.4) {
        const bh = h * (0.2 + rand() * 0.6);
        ctx.fillStyle = rgb(240, 241, 240, 0.9);
        ctx.fillRect(x, y, w, bh);
        octx.fillStyle = orm(0.6, 0.1);
        octx.fillRect(x, y, w, bh);
      }
      // Recess shadow along the top and left of the opening.
      const gt = ctx.createLinearGradient(0, y, 0, y + 20);
      gt.addColorStop(0, rgb(10, 24, 48, 0.6));
      gt.addColorStop(1, rgb(10, 24, 48, 0));
      ctx.fillStyle = gt;
      ctx.fillRect(x, y, w, 20);
      const gl = ctx.createLinearGradient(x, 0, x + 12, 0);
      gl.addColorStop(0, rgb(10, 24, 48, 0.4));
      gl.addColorStop(1, rgb(10, 24, 48, 0));
      ctx.fillStyle = gl;
      ctx.fillRect(x, y, 12, h);
      // Sill.
      ctx.fillStyle = rgb(222, 225, 228);
      ctx.fillRect(x - 8, y + h + 4, w + 16, 5);
    }
    // Floor joint.
    ctx.fillStyle = rgb(130, 138, 146, 0.22);
    ctx.fillRect(0, f * fh, W, 2);
  }
  return { map: finish(c, aniso), orm: finish(oc, aniso, false) };
}

export interface TextureSet {
  plain: SurfaceTextures;
  roof: SurfaceTextures;
  wall: SurfaceTextures;
  concrete: SurfaceTextures;
  hedge: SurfaceTextures;
  solar: SurfaceTextures;
  glass: SurfaceTextures;
  ribbon: SurfaceTextures;
  grid: SurfaceTextures;
}

export function createTextures(anisotropy: number): TextureSet {
  const a = Math.max(1, Math.min(8, anisotropy));
  return {
    plain: plain(a),
    roof: roof(a),
    wall: wall(a),
    concrete: concrete(a),
    hedge: hedge(a),
    solar: solar(a),
    glass: glassFacade(a),
    ribbon: ribbonFacade(a),
    grid: gridFacade(a),
  };
}
