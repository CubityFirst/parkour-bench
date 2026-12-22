/**
 * Canvas-drawn textures for the course. Everything is procedural and deterministic (seeded), so the
 * city looks identical on every load. Colour maps are sRGB; the packed roughness/metalness maps are
 * linear (three.js reads roughness from green and metalness from blue).
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/math.ts';

/** Metres covered by one repeat of each tiling texture. Geometry uses these to build world-space UVs. */
export const TILE = {
  roof: 12,
  concrete: 4,
  sheet: 1.6,
  louvre: 0.8,
  wallRun: 4.8,
  grating: 0.8,
  hazardU: 1.2,
  hazardV: 0.6,
  facadeU: 12,
  facadeV: 14.4,
} as const;

/** UV rectangle inside the sign atlas (v grows upward, as three.js expects). */
export interface AtlasRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface SignAtlas {
  map: THREE.CanvasTexture;
  billboards: AtlasRect[];
  finish: AtlasRect;
  slide: AtlasRect;
  plate: AtlasRect;
}

export interface FacadeTexture {
  map: THREE.CanvasTexture;
  /** Roughness in green, metalness in blue. */
  orm: THREE.CanvasTexture;
}

export interface CourseTextures {
  roof: THREE.CanvasTexture;
  facades: FacadeTexture[];
  concrete: THREE.CanvasTexture;
  sheet: THREE.CanvasTexture;
  louvre: THREE.CanvasTexture;
  wallRun: THREE.CanvasTexture;
  grating: THREE.CanvasTexture;
  hazard: THREE.CanvasTexture;
  signs: SignAtlas;
  /** A fan guard seen from above, on its own square plate (large on screen, so not in the atlas). */
  fan: THREE.CanvasTexture;
  softShadow: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
  fade: THREE.CanvasTexture;
}

type Ctx = CanvasRenderingContext2D;
type Rng = () => number;

const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const BLACK = '"Arial Black", "Segoe UI Black", "Segoe UI", Arial, sans-serif';

const makeCanvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d') as Ctx];
};

const texture = (canvas: HTMLCanvasElement, srgb = true, repeat = true, anisotropy = 8): THREE.CanvasTexture => {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  return t;
};

/** Adds per-pixel brightness noise: cheap surface grain. */
const speckle = (g: Ctx, w: number, h: number, amount: number, rng: Rng): void => {
  const image = g.getImageData(0, 0, w, h);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(image, 0, 0);
};

/** Soft blob that wraps around the canvas edges, so tiles stay seamless. */
const blob = (g: Ctx, size: number, x: number, y: number, r: number, rgb: string, alpha: number): void => {
  for (const dx of [-size, 0, size]) {
    for (const dy of [-size, 0, size]) {
      const px = x + dx;
      const py = y + dy;
      if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
      const grad = g.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, `rgba(${rgb},${alpha})`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = grad;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
};

// ---------------------------------------------------------------------------------------------
// Roof membrane
// ---------------------------------------------------------------------------------------------

function roofCanvas(): HTMLCanvasElement {
  const S = 1024;
  const rng = mulberry32(11);
  const [canvas, g] = makeCanvas(S, S);
  g.fillStyle = '#e7e9ec';
  g.fillRect(0, 0, S, S);

  const slab = S / 4; // 3 m panels
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const tone = rng() - 0.5;
      g.fillStyle = tone > 0 ? `rgba(255,255,255,${tone * 0.16})` : `rgba(116,128,148,${-tone * 0.11})`;
      g.fillRect(i * slab, j * slab, slab, slab);
    }
  }
  for (let k = 0; k < 60; k++) {
    const r = 24 + rng() * 130;
    const dark = rng() > 0.28;
    blob(g, S, rng() * S, rng() * S, r, dark ? '96,108,128' : '255,255,255', 0.03 + rng() * 0.07);
  }
  speckle(g, S, S, 18, rng);
  // Grit and fleck: small high-contrast marks that make speed readable underfoot.
  for (let k = 0; k < 2600; k++) {
    const light = rng() > 0.55;
    g.fillStyle = light ? `rgba(255,255,255,${0.3 + rng() * 0.4})` : `rgba(88,98,116,${0.12 + rng() * 0.22})`;
    const s = 1 + rng() * 2.4;
    g.fillRect(rng() * S, rng() * S, s, s);
  }

  // Membrane seams: continuous along one axis, staggered end laps along the other.
  const seam = (x: number, y: number, w: number, h: number): void => {
    g.fillStyle = 'rgba(100,110,128,0.34)';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    if (w > h) g.fillRect(x, y + h, w, 2);
    else g.fillRect(x + w, y, 2, h);
  };
  for (let j = 0; j < 4; j++) seam(0, j * slab, S, 3);
  for (let j = 0; j < 4; j++) {
    const offset = (j % 2) * slab;
    for (let i = 0; i < 2; i++) seam((offset + i * slab * 2 + slab * 0.5) % S, j * slab + 3, 3, slab - 3);
  }
  // Fasteners along the long seams.
  for (let j = 0; j < 4; j++) {
    for (let x = 20; x < S; x += 64) {
      g.fillStyle = 'rgba(96,108,128,0.45)';
      g.beginPath();
      g.arc(x, j * slab + 12, 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(x - 1.5, j * slab + 8.6, 3, 1.4);
    }
  }

  // Scuffs, patch repairs and drain dots.
  for (let k = 0; k < 22; k++) {
    const x = rng() * S;
    const y = rng() * S;
    g.strokeStyle = `rgba(72,80,96,${0.07 + rng() * 0.1})`;
    g.lineWidth = 1.5 + rng() * 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (rng() - 0.5) * 70, y + (rng() - 0.5) * 70, x + (rng() - 0.5) * 120, y + (rng() - 0.5) * 120);
    g.stroke();
  }
  for (let k = 0; k < 5; k++) {
    const x = 60 + rng() * (S - 140);
    const y = 60 + rng() * (S - 140);
    const w = 50 + rng() * 90;
    const h = 40 + rng() * 60;
    g.fillStyle = 'rgba(150,160,176,0.16)';
    g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(110,120,138,0.22)';
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
  }
  for (let k = 0; k < 4; k++) {
    const x = 90 + rng() * (S - 180);
    const y = 90 + rng() * (S - 180);
    blob(g, S, x, y, 34, '70,80,96', 0.14);
    g.fillStyle = 'rgba(62,70,84,0.55)';
    g.beginPath();
    g.arc(x, y, 7, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.stroke();
  }
  return canvas;
}

// ---------------------------------------------------------------------------------------------
// Facades (4 variants). One tile is 12 m x 14.4 m: 4 bays of 3 m, 4 floors of 3.6 m.
// ---------------------------------------------------------------------------------------------

interface FacadeSurface {
  g: Ctx;
  o: Ctx;
  /** Paint a rectangle on the colour map and its roughness/metalness on the data map. */
  rect(x: number, y: number, w: number, h: number, fill: string | CanvasGradient, rough: number, metal: number): void;
}

const ORM_SCALE = 0.25;

function facadeSurface(): { canvas: HTMLCanvasElement; orm: HTMLCanvasElement; surface: FacadeSurface } {
  const [canvas, g] = makeCanvas(1024, 1024);
  const [orm, o] = makeCanvas(256, 256);
  const surface: FacadeSurface = {
    g,
    o,
    rect(x, y, w, h, fill, rough, metal) {
      g.fillStyle = fill;
      g.fillRect(x, y, w, h);
      o.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
      o.fillRect(x * ORM_SCALE, y * ORM_SCALE, Math.max(1, w * ORM_SCALE), Math.max(1, h * ORM_SCALE));
    },
  };
  return { canvas, orm, surface };
}

const vertical = (g: Ctx, y: number, h: number, top: string, bottom: string): CanvasGradient => {
  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  return grad;
};

/** A faint diagonal sky reflection across a pane. */
const reflection = (g: Ctx, x: number, y: number, w: number, h: number, alpha: number, rng: Rng): void => {
  const grad = g.createLinearGradient(x, y + h, x + w, y);
  const at = 0.2 + rng() * 0.6;
  grad.addColorStop(Math.max(0, at - 0.22), 'rgba(255,255,255,0)');
  grad.addColorStop(at, `rgba(236,246,255,${alpha})`);
  grad.addColorStop(Math.min(1, at + 0.22), 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(x, y, w, h);
};

/** Blue glass curtain wall. */
function facadeCurtain(rng: Rng): { canvas: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, orm, surface: s } = facadeSurface();
  const { g } = s;
  for (let f = 0; f < 4; f++) {
    const y = f * 256;
    for (let p = 0; p < 8; p++) {
      const x = p * 128;
      const l = 46 + rng() * 14 + (rng() > 0.85 ? 10 : 0);
      const hue = 207 + rng() * 9;
      s.rect(x, y, 128, 196, vertical(g, y, 196, `hsl(${hue},52%,${l + 10}%)`, `hsl(${hue + 4},50%,${l - 9}%)`), 0.06, 0.48);
      reflection(g, x, y, 128, 196, 0.1 + rng() * 0.16, rng);
      s.rect(x, y + 196, 128, 60, `hsl(${hue + 2},30%,${36 + rng() * 6}%)`, 0.22, 0.38);
    }
    s.rect(0, y, 1024, 6, '#dbe2ea', 0.35, 0.6);
    s.rect(0, y + 6, 1024, 5, 'rgba(18,34,54,0.42)', 0.3, 0.4);
    s.rect(0, y + 196, 1024, 4, '#b9c4d1', 0.35, 0.6);
  }
  for (let p = 0; p < 8; p++) {
    const x = p * 128;
    const thick = p % 2 === 0 ? 9 : 4;
    s.rect(x, 0, thick, 1024, '#ccd5df', 0.32, 0.62);
    s.rect(x + thick, 0, 3, 1024, 'rgba(14,28,48,0.4)', 0.3, 0.4);
  }
  return { canvas, orm };
}

/** White concrete with ribbon windows. */
function facadeRibbon(rng: Rng): { canvas: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, orm, surface: s } = facadeSurface();
  const { g } = s;
  s.rect(0, 0, 1024, 1024, '#e9ebee', 0.86, 0);
  speckle(g, 1024, 1024, 10, rng);
  for (let f = 0; f < 4; f++) {
    const y = f * 256;
    s.rect(0, y + 58, 1024, 134, vertical(g, y + 58, 134, '#64809f', '#314b6b'), 0.07, 0.5);
    for (let p = 0; p < 16; p++) {
      const x = p * 64;
      if (rng() > 0.62) s.rect(x, y + 58, 64, 134, `rgba(150,190,230,${0.1 + rng() * 0.2})`, 0.07, 0.5);
      if (rng() > 0.86) s.rect(x + 4, y + 62, 56, 40 + rng() * 45, 'rgba(226,232,238,0.82)', 0.6, 0.05);
      reflection(g, x, y + 58, 64, 134, 0.14 * rng(), rng);
      s.rect(x, y + 58, p % 4 === 0 ? 7 : 3, 134, '#c6ced8', 0.4, 0.55);
    }
    // Recess shadow under the head, bright projecting sill.
    s.rect(0, y + 58, 1024, 15, 'rgba(12,24,42,0.55)', 0.4, 0.2);
    s.rect(0, y + 42, 1024, 10, '#f7f8fa', 0.8, 0);
    s.rect(0, y + 52, 1024, 6, 'rgba(96,108,128,0.45)', 0.8, 0);
    s.rect(0, y + 192, 1024, 9, '#fbfcfd', 0.7, 0);
    s.rect(0, y + 201, 1024, 9, 'rgba(92,104,126,0.34)', 0.85, 0);
    s.rect(0, y + 14, 1024, 3, 'rgba(110,122,142,0.3)', 0.86, 0);
  }
  return { canvas, orm };
}

/** White frame with a grid of deep-set windows. */
function facadePunched(rng: Rng): { canvas: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, orm, surface: s } = facadeSurface();
  const { g } = s;
  s.rect(0, 0, 1024, 1024, '#eceef1', 0.84, 0);
  speckle(g, 1024, 1024, 9, rng);
  for (let f = 0; f < 4; f++) {
    const y = f * 256;
    s.rect(0, y, 1024, 12, '#f8f9fb', 0.8, 0);
    s.rect(0, y + 12, 1024, 7, 'rgba(100,112,134,0.3)', 0.85, 0);
    for (let p = 0; p < 8; p++) {
      const x = p * 128 + 20;
      const wy = y + 46;
      const w = 88;
      const h = 166;
      const l = 42 + rng() * 14;
      s.rect(x, wy, w, h, vertical(g, wy, h, `hsl(208,42%,${l + 12}%)`, `hsl(214,44%,${l - 12}%)`), 0.08, 0.46);
      reflection(g, x, wy, w, h, 0.22 * rng(), rng);
      if (rng() > 0.72) {
        const bh = 40 + rng() * 70;
        s.rect(x, wy, w, bh, '#d9dee4', 0.7, 0.05);
        for (let k = 8; k < bh; k += 10) s.rect(x, wy + k, w, 2, 'rgba(90,100,120,0.35)', 0.7, 0.05);
      }
      s.rect(x + w / 2 - 2, wy, 4, h, '#c3ccd6', 0.45, 0.5);
      // Reveal: shadow on the top and left, lit sill at the bottom.
      s.rect(x, wy, w, 13, 'rgba(10,22,40,0.55)', 0.5, 0.2);
      s.rect(x, wy, 9, h, 'rgba(10,22,40,0.4)', 0.5, 0.2);
      s.rect(x - 7, wy + h, w + 14, 9, '#ffffff', 0.7, 0);
      s.rect(x - 7, wy + h + 9, w + 14, 8, 'rgba(90,102,124,0.38)', 0.85, 0);
    }
  }
  for (let p = 0; p < 4; p++) s.rect(p * 256, 0, 6, 1024, 'rgba(112,124,146,0.24)', 0.85, 0);
  return { canvas, orm };
}

/** Vertical white fins over blue glass. */
function facadeFins(rng: Rng): { canvas: HTMLCanvasElement; orm: HTMLCanvasElement } {
  const { canvas, orm, surface: s } = facadeSurface();
  const { g } = s;
  for (let f = 0; f < 4; f++) {
    const y = f * 256;
    for (let p = 0; p < 8; p++) {
      const x = p * 128;
      const l = 40 + rng() * 14;
      s.rect(x, y, 128, 256, vertical(g, y, 256, `hsl(206,38%,${l + 14}%)`, `hsl(214,42%,${l - 6}%)`), 0.07, 0.48);
      reflection(g, x, y, 128, 256, 0.2 * rng(), rng);
      s.rect(x, y + 214, 128, 42, `hsl(210,18%,${58 + rng() * 6}%)`, 0.35, 0.2);
    }
    s.rect(0, y + 210, 1024, 6, '#eef2f6', 0.6, 0.1);
    s.rect(0, y, 1024, 4, '#c9d3de', 0.4, 0.5);
    s.rect(0, y + 4, 1024, 3, 'rgba(12,26,46,0.35)', 0.4, 0.3);
  }
  for (let p = 0; p < 8; p++) {
    const x = p * 128;
    const fin = g.createLinearGradient(x, 0, x + 30, 0);
    fin.addColorStop(0, '#ffffff');
    fin.addColorStop(0.55, '#eef0f3');
    fin.addColorStop(1, '#c2c8d0');
    s.rect(x, 0, 30, 1024, fin, 0.62, 0.05);
    s.rect(x + 30, 0, 16, 1024, 'rgba(14,30,52,0.36)', 0.3, 0.3);
  }
  return { canvas, orm };
}

// ---------------------------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------------------------

/** Off-white precast panels, 2 m x 2 m joints. */
function concreteCanvas(): HTMLCanvasElement {
  const S = 512;
  const rng = mulberry32(23);
  const [canvas, g] = makeCanvas(S, S);
  g.fillStyle = '#e5e7ea';
  g.fillRect(0, 0, S, S);
  for (let k = 0; k < 40; k++) {
    blob(g, S, rng() * S, rng() * S, 20 + rng() * 80, rng() > 0.3 ? '110,122,142' : '255,255,255', 0.02 + rng() * 0.06);
  }
  speckle(g, S, S, 13, rng);
  for (let i = 0; i < 2; i++) {
    g.fillStyle = 'rgba(92,102,122,0.4)';
    g.fillRect(i * 256, 0, 3, S);
    g.fillRect(0, i * 256, S, 3);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(i * 256 + 3, 0, 2, S);
    g.fillRect(0, i * 256 + 3, S, 2);
  }
  // Tie holes and water streaks below the joints.
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (const [dx, dy] of [[26, 26], [230, 26], [26, 230], [230, 230]] as const) {
        g.fillStyle = 'rgba(92,102,122,0.4)';
        g.beginPath();
        g.arc(i * 256 + dx, j * 256 + dy, 3.4, 0, Math.PI * 2);
        g.fill();
      }
      for (let k = 0; k < 5; k++) {
        const x = i * 256 + 14 + rng() * 228;
        const y = j * 256 + 5;
        const h = 30 + rng() * 120;
        g.fillStyle = vertical(g, y, h, 'rgba(96,108,128,0.14)', 'rgba(96,108,128,0)');
        g.fillRect(x, y, 2 + rng() * 6, h);
      }
    }
  }
  return canvas;
}

/** Galvanised duct panel, 1.6 m square: cross-broken sheet between bolted flanges. */
function sheetCanvas(): HTMLCanvasElement {
  const S = 512;
  const rng = mulberry32(31);
  const [canvas, g] = makeCanvas(S, S);
  g.fillStyle = '#dfe3e8';
  g.fillRect(0, 0, S, S);
  // Cross-breaks: four very shallow facets meeting in the middle.
  const m = S / 2;
  const facet = (points: [number, number][], alpha: number, light: boolean): void => {
    g.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(80,92,112,${alpha})`;
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) g.lineTo(x, y);
    g.closePath();
    g.fill();
  };
  facet([[0, 0], [S, 0], [m, m]], 0.11, true);
  facet([[S, 0], [S, S], [m, m]], 0.014, false);
  facet([[S, S], [0, S], [m, m]], 0.03, false);
  facet([[0, S], [0, 0], [m, m]], 0.035, true);
  g.strokeStyle = 'rgba(100,112,132,0.1)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(22, 22);
  g.lineTo(S - 22, S - 22);
  g.moveTo(S - 22, 22);
  g.lineTo(22, S - 22);
  g.stroke();
  speckle(g, S, S, 12, rng);
  for (let k = 0; k < 18; k++) {
    blob(g, S, rng() * S, rng() * S, 30 + rng() * 80, rng() > 0.5 ? '255,255,255' : '96,108,128', 0.05 + rng() * 0.08);
  }
  // Flange frame with bolts around the panel.
  const flange = 22;
  g.fillStyle = 'rgba(120,132,152,0.28)';
  g.fillRect(0, 0, S, flange);
  g.fillRect(0, 0, flange, S);
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.fillRect(flange, flange, S - flange, 3);
  g.fillRect(flange, flange, 3, S - flange);
  g.fillStyle = 'rgba(70,82,102,0.55)';
  g.fillRect(0, 0, S, 4);
  g.fillRect(0, 0, 4, S);
  g.fillRect(flange + 3, S - 3, S, 3);
  g.fillRect(S - 3, flange + 3, 3, S);
  for (let i = 0; i < 6; i++) {
    const p = 40 + i * 88;
    for (const [x, y] of [[p, 12], [12, p]] as const) {
      g.fillStyle = 'rgba(60,72,92,0.55)';
      g.beginPath();
      g.arc(x + 1, y + 1.5, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f4f6f9';
      g.beginPath();
      g.arc(x, y, 3.6, 0, Math.PI * 2);
      g.fill();
    }
  }
  return canvas;
}

/** Horizontal slats. Grey so vertex colour can tint it (white units, red units). */
function louvreCanvas(): HTMLCanvasElement {
  const S = 256;
  const [canvas, g] = makeCanvas(S, S);
  const pitch = S / 8;
  for (let i = 0; i < 8; i++) {
    const y = i * pitch;
    g.fillStyle = vertical(g, y, pitch, '#f2f4f6', '#9aa1aa');
    g.fillRect(0, y, S, pitch);
    g.fillStyle = '#4b525c';
    g.fillRect(0, y + pitch - 7, S, 6);
    g.fillStyle = '#ffffff';
    g.fillRect(0, y, S, 2);
  }
  return canvas;
}

/** Vermilion wall-run cladding: brick-offset panels with a pale pinstripe every 4.8 m. */
function wallRunCanvas(): HTMLCanvasElement {
  const S = 1024;
  const rng = mulberry32(41);
  const [canvas, g] = makeCanvas(S, S);
  g.fillStyle = '#d5220c';
  g.fillRect(0, 0, S, S);
  const pw = 512; // 2.4 m
  const ph = 256; // 1.2 m
  for (let j = 0; j < 4; j++) {
    const offset = (j % 2) * (pw / 2);
    for (let i = -1; i < 2; i++) {
      const x = i * pw + offset;
      const y = j * ph;
      const tone = rng() - 0.5;
      g.fillStyle = tone > 0 ? `rgba(255,150,120,${tone * 0.2})` : `rgba(100,0,0,${-tone * 0.24})`;
      g.fillRect(x, y, pw, ph);
      g.fillStyle = vertical(g, y, ph, 'rgba(255,190,170,0.16)', 'rgba(120,0,0,0.12)');
      g.fillRect(x, y, pw, ph);
      // Seam: dark gap with a lit lip below it.
      g.fillStyle = '#8c190b';
      g.fillRect(x, y, pw, 4);
      g.fillRect(x, y, 4, ph);
      g.fillStyle = 'rgba(255,190,165,0.8)';
      g.fillRect(x + 4, y + 4, pw - 4, 2);
      g.fillRect(x + 4, y + 4, 2, ph - 4);
      for (const [dx, dy] of [[22, 22], [pw - 22, 22], [22, ph - 22], [pw - 22, ph - 22]] as const) {
        g.fillStyle = '#8c190b';
        g.beginPath();
        g.arc(x + dx, y + dy + 1.5, 5.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ff6a4c';
        g.beginPath();
        g.arc(x + dx, y + dy - 0.5, 4.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  speckle(g, S, S, 9, rng);
  for (let k = 0; k < 150; k++) {
    g.fillStyle = `rgba(${rng() > 0.5 ? '255,170,150' : '110,0,0'},${0.05 + rng() * 0.08})`;
    g.fillRect(rng() * S, rng() * S, 30 + rng() * 160, 1 + rng() * 1.5);
  }
  // Pinstripes at the tile boundary (every 4.8 m of height).
  g.fillStyle = 'rgba(255,236,226,0.92)';
  g.fillRect(0, 0, S, 14);
  g.fillStyle = '#8c190b';
  g.fillRect(0, 14, S, 8);
  g.fillStyle = 'rgba(255,236,226,0.75)';
  g.fillRect(0, 34, S, 5);
  return canvas;
}

/** Dark steel mesh deck. */
function gratingCanvas(): HTMLCanvasElement {
  const S = 512;
  const rng = mulberry32(57);
  const [canvas, g] = makeCanvas(S, S);
  g.fillStyle = '#2a2f37';
  g.fillRect(0, 0, S, S);
  const cell = S / 4;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * cell;
      const y = j * cell;
      g.fillStyle = '#12151a';
      g.fillRect(x + 15, y + 15, cell - 30, cell - 30);
      const grad = g.createRadialGradient(x + cell / 2, y + cell / 2, 4, x + cell / 2, y + cell / 2, cell * 0.45);
      grad.addColorStop(0, 'rgba(178,190,204,0.55)');
      grad.addColorStop(1, 'rgba(60,70,84,0.2)');
      g.fillStyle = grad;
      g.fillRect(x + 20, y + 20, cell - 40, cell - 40);
      g.fillStyle = 'rgba(14,16,20,0.7)';
      for (let k = x + 24; k < x + cell - 22; k += 10) g.fillRect(k, y + 20, 4, cell - 40);
      for (let k = y + 24; k < y + cell - 22; k += 10) g.fillRect(x + 20, k, cell - 40, 4);
      // Bevel: lit top-left edges of the frame bars.
      g.fillStyle = 'rgba(190,202,216,0.75)';
      g.fillRect(x + 8, y + 8, cell - 16, 3);
      g.fillRect(x + 8, y + 8, 3, cell - 16);
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(x + 8, y + cell - 11, cell - 16, 3);
      g.fillRect(x + cell - 11, y + 8, 3, cell - 16);
    }
  }
  speckle(g, S, S, 16, rng);
  return canvas;
}

/** 45 degree vermilion and white warning stripes, seamless in both directions. */
function hazardCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 256;
  const [canvas, g] = makeCanvas(W, H);
  g.fillStyle = '#f6f6f4';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#e42c14';
  const period = 256;
  for (let i = -2; i < 4; i++) {
    const x = i * period;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + period * 0.52, 0);
    g.lineTo(x + period * 0.52 - H, H);
    g.lineTo(x - H, H);
    g.closePath();
    g.fill();
  }
  return canvas;
}

// ---------------------------------------------------------------------------------------------
// Signage: three fictional billboards, the finish banner, slide signs, door plate (and the fan guard)
// ---------------------------------------------------------------------------------------------

const ATLAS = 1024;

const atlasRect = (x: number, y: number, w: number, h: number): AtlasRect => {
  const pad = 1.5;
  return { u0: (x + pad) / ATLAS, u1: (x + w - pad) / ATLAS, v0: 1 - (y + h - pad) / ATLAS, v1: 1 - (y + pad) / ATLAS };
};

const chevrons = (g: Ctx, x: number, y: number, h: number, count: number, dir: 1 | -1, fill: string): void => {
  g.fillStyle = fill;
  const w = h * 0.36;
  const th = h * 0.24;
  for (let i = 0; i < count; i++) {
    const cx = x + i * (w + th * 0.85);
    g.beginPath();
    const tip = dir === 1 ? cx + w + th : cx;
    const back = dir === 1 ? cx : cx + w + th;
    g.moveTo(back, y);
    g.lineTo(back + th * dir, y);
    g.lineTo(tip, y + h / 2);
    g.lineTo(back + th * dir, y + h);
    g.lineTo(back, y + h);
    g.lineTo(tip - th * dir, y + h / 2);
    g.closePath();
    g.fill();
  }
};

const fitText = (g: Ctx, text: string, x: number, y: number, size: number, maxWidth: number, font: string, weight = 900): void => {
  let px = size;
  g.font = `${weight} ${px}px ${font}`;
  const width = g.measureText(text).width;
  if (width > maxWidth) px = Math.floor((px * maxWidth) / width);
  g.font = `${weight} ${px}px ${font}`;
  g.fillText(text, x, y);
};

/** Sparkling citrus drink: orange, sun burst, chevrons pointing right. */
function billboardSolstice(g: Ctx, w: number, h: number): void {
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f25c00');
  grad.addColorStop(0.6, '#fb8500');
  grad.addColorStop(1, '#ffab12');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const sx = h * 0.62;
  const sy = h * 0.55;
  g.fillStyle = 'rgba(255,240,205,0.28)';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    g.beginPath();
    g.moveTo(sx, sy);
    g.arc(sx, sy, h * 1.5, a, a + 0.12);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#fff4d6';
  g.beginPath();
  g.arc(sx, sy, h * 0.27, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffb21f';
  g.beginPath();
  g.arc(sx, sy, h * 0.19, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  fitText(g, 'SOLSTICE', h * 1.14, h * 0.43, h * 0.52, w * 0.43, BLACK);
  g.fillStyle = '#5a2200';
  fitText(g, 'sparkling citrus  ·  stay bright', h * 1.16, h * 0.79, h * 0.14, w * 0.43, SANS, 700);
  chevrons(g, w * 0.75, h * 0.22, h * 0.56, 3, 1, '#ffffff');
}

/** Ferry line: deep blue, rolling waves, chevrons pointing left. */
function billboardTideway(g: Ctx, w: number, h: number): void {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0d3b7a');
  grad.addColorStop(1, '#0a7c9c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.lineWidth = h * 0.05;
  for (let k = 0; k < 4; k++) {
    g.strokeStyle = `rgba(190,240,255,${0.16 + k * 0.07})`;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = h * (0.62 + k * 0.1) + Math.sin(x / (h * 0.34) + k * 1.7) * h * 0.055;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  chevrons(g, w * 0.045, h * 0.2, h * 0.55, 3, -1, '#ffffff');
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  fitText(g, 'TIDEWAY', w * 0.37, h * 0.36, h * 0.46, w * 0.34, BLACK);
  g.fillStyle = '#ffd23f';
  fitText(g, 'FERRIES', w * 0.37, h * 0.69, h * 0.19, w * 0.3, SANS, 800);
  g.fillStyle = '#ffffff';
  fitText(g, 'Harbour to Beacon', w * 0.74, h * 0.34, h * 0.13, w * 0.23, SANS, 700);
  fitText(g, 'in nine minutes', w * 0.74, h * 0.52, h * 0.13, w * 0.23, SANS, 700);
}

/** Running shoes: white and teal, chevrons pointing left. */
function billboardFeatherlite(g: Ctx, w: number, h: number): void {
  g.fillStyle = '#f4f6f8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#10243d';
  g.fillRect(w * 0.62, 0, w * 0.38, h);
  g.fillStyle = '#12a5a0';
  g.beginPath();
  g.moveTo(w * 0.6, 0);
  g.lineTo(w * 0.66, 0);
  g.lineTo(w * 0.56, h);
  g.lineTo(w * 0.5, h);
  g.closePath();
  g.fill();
  chevrons(g, w * 0.035, h * 0.22, h * 0.56, 2, -1, '#10243d');
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#10243d';
  fitText(g, 'FEATHERLITE', w * 0.2, h * 0.4, h * 0.34, w * 0.33, BLACK);
  g.fillStyle = '#0c7a76';
  fitText(g, 'RUNNERS', w * 0.2, h * 0.7, h * 0.17, w * 0.25, SANS, 800);
  // A stylised shoe.
  g.save();
  g.translate(w * 0.82, h * 0.56);
  g.scale(h / 260, h / 260);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(-120, 30);
  g.quadraticCurveTo(-112, -52, -62, -50);
  g.quadraticCurveTo(-22, -46, -4, -20);
  g.quadraticCurveTo(46, 8, 112, 16);
  g.quadraticCurveTo(142, 22, 138, 44);
  g.lineTo(-118, 48);
  g.closePath();
  g.fill();
  g.fillStyle = '#12a5a0';
  g.fillRect(-122, 44, 262, 18);
  g.strokeStyle = '#10243d';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(-86, 20);
  g.quadraticCurveTo(-28, 26, 58, -6);
  g.stroke();
  g.restore();
  g.fillStyle = '#ffffff';
  fitText(g, 'every roof is a road', w * 0.645, h * 0.16, h * 0.12, w * 0.33, SANS, 700);
}

function finishBanner(g: Ctx, w: number, h: number): void {
  g.fillStyle = '#d61c05';
  g.fillRect(0, 0, w, h);
  const cell = h / 4;
  g.fillStyle = '#ffffff';
  for (const x0 of [0, w - cell * 4]) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect(x0 + i * cell, j * cell, cell, cell);
    }
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  fitText(g, 'FINISH', w * 0.5, h * 0.47, h * 0.86, w * 0.32, BLACK);
  g.fillStyle = '#ffe1da';
  fitText(g, 'VERMILION LINE', w * 0.235, h * 0.5, h * 0.3, w * 0.2, SANS, 800);
  fitText(g, 'VERMILION LINE', w * 0.765, h * 0.5, h * 0.3, w * 0.2, SANS, 800);
}

function slideSign(g: Ctx, w: number, h: number): void {
  g.fillStyle = '#f5f6f8';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#e42c14';
  g.lineWidth = h * 0.12;
  g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#e42c14';
  fitText(g, 'SLIDE', w * 0.4, h * 0.53, h * 0.62, w * 0.52, BLACK);
  // Two chevrons pointing down.
  for (let i = 0; i < 2; i++) {
    const cx = w * 0.79;
    const y = h * (0.22 + i * 0.26);
    g.beginPath();
    g.moveTo(cx - h * 0.3, y);
    g.lineTo(cx - h * 0.18, y);
    g.lineTo(cx, y + h * 0.16);
    g.lineTo(cx + h * 0.18, y);
    g.lineTo(cx + h * 0.3, y);
    g.lineTo(cx, y + h * 0.28);
    g.closePath();
    g.fill();
  }
}

function fanCanvas(): HTMLCanvasElement {
  const S = 512;
  const [canvas, g] = makeCanvas(S, S);
  const c = S / 2;
  const k = S / 144; // line widths are designed on a 144 px grid
  g.fillStyle = '#dfe2e6';
  g.fillRect(0, 0, S, S);
  // The plate: a pressed edge and four bolts, so it reads as a part bolted to the lid.
  g.strokeStyle = 'rgba(92,104,124,0.55)';
  g.lineWidth = 2.4 * k;
  g.strokeRect(1.2 * k, 1.2 * k, S - 2.4 * k, S - 2.4 * k);
  g.fillStyle = '#7d8794';
  for (const x of [9 * k, S - 9 * k]) {
    for (const y of [9 * k, S - 9 * k]) {
      g.beginPath();
      g.arc(x, y, 3 * k, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = '#20252c';
  g.beginPath();
  g.arc(c, c, c - 4 * k, 0, Math.PI * 2);
  g.fill();
  // Blades seen through the guard.
  g.fillStyle = '#4a525d';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(c, c);
    g.quadraticCurveTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9, c + Math.cos(a + 0.75) * c * 0.78, c + Math.sin(a + 0.75) * c * 0.78);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = '#aab2bd';
  g.lineWidth = 2.4 * k;
  for (let r = c * 0.24; r < c - 6 * k; r += c * 0.14) {
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * (c - 5 * k), c + Math.sin(a) * (c - 5 * k));
    g.lineTo(c - Math.cos(a) * (c - 5 * k), c - Math.sin(a) * (c - 5 * k));
    g.stroke();
  }
  g.fillStyle = '#c9cfd7';
  g.beginPath();
  g.arc(c, c, c * 0.17, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#f1f3f5';
  g.lineWidth = 6 * k;
  g.beginPath();
  g.arc(c, c, c - 6 * k, 0, Math.PI * 2);
  g.stroke();
  return canvas;
}

function doorPlate(g: Ctx, w: number, h: number): void {
  g.fillStyle = '#232a33';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f4f5f6';
  g.lineWidth = 5;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#f4f5f6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fitText(g, 'HALDEN 07', w / 2, h * 0.42, h * 0.34, w - 30, SANS, 800);
  g.fillStyle = '#ff6a50';
  fitText(g, 'ROOF ACCESS', w / 2, h * 0.73, h * 0.17, w - 30, SANS, 700);
}

function signAtlas(): SignAtlas {
  const [canvas, g] = makeCanvas(ATLAS, ATLAS);
  g.fillStyle = '#d7dade';
  g.fillRect(0, 0, ATLAS, ATLAS);

  const place = (x: number, y: number, w: number, h: number, draw: (g: Ctx, w: number, h: number) => void): AtlasRect => {
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw(g, w, h);
    g.restore();
    return atlasRect(x, y, w, h);
  };

  const billboards = [
    place(0, 0, 1024, 256, billboardSolstice),
    place(0, 256, 1024, 256, billboardTideway),
    place(0, 512, 1024, 256, billboardFeatherlite),
  ];
  const finish = place(0, 768, 1024, 112, finishBanner);
  const slide = place(0, 880, 384, 144, slideSign);
  const plate = place(528, 880, 192, 144, doorPlate);

  return { map: texture(canvas, true, false), billboards, finish, slide, plate };
}

// ---------------------------------------------------------------------------------------------
// Small masks
// ---------------------------------------------------------------------------------------------

/** White RGB with a radial alpha falloff, used 9-sliced for contact shadows. */
function softShadowCanvas(): HTMLCanvasElement {
  const S = 64;
  const [canvas, g] = makeCanvas(S, S);
  const image = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const r = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2);
      const a = Math.pow(Math.max(0, 1 - r), 1.5);
      const i = (y * S + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 255;
      image.data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

function glowCanvas(): HTMLCanvasElement {
  const S = 128;
  const [canvas, g] = makeCanvas(S, S);
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,230,220,0.85)');
  grad.addColorStop(0.45, 'rgba(255,120,90,0.25)');
  grad.addColorStop(1, 'rgba(255,60,30,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  return canvas;
}

/** Alpha 1 at the bottom fading to 0 at the top. */
function fadeCanvas(): HTMLCanvasElement {
  const [canvas, g] = makeCanvas(8, 128);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 128);
  return canvas;
}

export function createTextures(): CourseTextures {
  const facadeMakers = [facadeCurtain, facadeRibbon, facadePunched, facadeFins];
  const facades = facadeMakers.map((make, i) => {
    const { canvas, orm } = make(mulberry32(101 + i));
    return { map: texture(canvas), orm: texture(orm, false) };
  });
  return {
    roof: texture(roofCanvas(), true, true, 16),
    facades,
    concrete: texture(concreteCanvas()),
    sheet: texture(sheetCanvas()),
    louvre: texture(louvreCanvas()),
    wallRun: texture(wallRunCanvas()),
    grating: texture(gratingCanvas(), true, true, 16),
    hazard: texture(hazardCanvas()),
    signs: signAtlas(),
    fan: texture(fanCanvas(), true, false),
    softShadow: texture(softShadowCanvas(), false, false, 2),
    glow: texture(glowCanvas(), true, false, 1),
    fade: texture(fadeCanvas(), false, false, 1),
  };
}

export function disposeTextures(t: CourseTextures): void {
  const all: THREE.Texture[] = [
    t.roof,
    t.concrete,
    t.sheet,
    t.louvre,
    t.wallRun,
    t.grating,
    t.hazard,
    t.signs.map,
    t.fan,
    t.softShadow,
    t.glow,
    t.fade,
  ];
  for (const f of t.facades) all.push(f.map, f.orm);
  for (const item of all) item.dispose();
}
