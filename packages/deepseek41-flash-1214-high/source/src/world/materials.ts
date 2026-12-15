import * as THREE from 'three';
import { mulberry32 } from '../utils/math';

export const DISPLAY_FONT = '"Bahnschrift", "DIN Alternate", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
export const MONO_FONT = '"Cascadia Mono", "Consolas", "SFMono-Regular", monospace';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, anisotropy = 8, repeat = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + tracking;
  }
}

/* ------------------------------------------------------------------ */
/* Procedural surface textures                                         */
/* ------------------------------------------------------------------ */

function createRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(7719);

  ctx.fillStyle = '#e8ecef';
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy tonal variation so large roofs do not look flat.
  for (let i = 0; i < 70; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 30 + rand() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? 'rgba(255,255,255,0.16)' : 'rgba(104,124,142,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine concrete grain.
  for (let i = 0; i < 1900; i++) {
    const a = 0.025 + rand() * 0.055;
    ctx.fillStyle = rand() > 0.5 ? `rgba(58,74,90,${a})` : `rgba(255,255,255,${a * 1.7})`;
    const s = 0.6 + rand() * 1.6;
    ctx.fillRect(rand() * 512, rand() * 512, s, s);
  }

  // Expansion joints: 4 panels per 8m tile (2m panels).
  const seam = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = 'rgba(82,102,120,0.22)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + w, y, 1.2, h);
    ctx.fillRect(x, y + h, w, 1.2);
  };
  for (let i = 0; i <= 4; i++) {
    const p = i * 128;
    seam(p === 512 ? 510.8 : p, 0, 1.2, 512);
    seam(0, p === 512 ? 510.8 : p, 512, 1.2);
  }

  // A few hairline scuffs.
  ctx.strokeStyle = 'rgba(85,105,122,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 120, y + (rand() - 0.5) * 32);
    ctx.stroke();
  }

  return toTexture(canvas, anisotropy, true);
}

function createFacadeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(4412);
  const cellW = 256;
  const cellH = 256;

  ctx.fillStyle = '#eef0f2';
  ctx.fillRect(0, 0, 512, 512);

  for (let floor = 0; floor < 2; floor++) {
    for (let bay = 0; bay < 2; bay++) {
      const x0 = bay * cellW;
      const y0 = floor * cellH;

      // Floor spandrel band.
      const spandrel = ctx.createLinearGradient(0, y0, 0, y0 + 64);
      spandrel.addColorStop(0, '#f7f8f9');
      spandrel.addColorStop(1, '#e4e8eb');
      ctx.fillStyle = spandrel;
      ctx.fillRect(x0, y0, cellW, 64);

      // Window recess and frame.
      ctx.fillStyle = '#5d6f80';
      ctx.fillRect(x0 + 12, y0 + 62, cellW - 24, 158);
      ctx.fillStyle = '#b7c5d1';
      ctx.fillRect(x0 + 16, y0 + 66, cellW - 32, 150);

      // Reflective glass.
      const glass = ctx.createLinearGradient(0, y0 + 68, 0, y0 + 214);
      glass.addColorStop(0, '#315f88');
      glass.addColorStop(0.48, '#4f89b9');
      glass.addColorStop(0.5, '#79b0d7');
      glass.addColorStop(1, '#9cc9e5');
      ctx.fillStyle = glass;
      ctx.fillRect(x0 + 20, y0 + 70, cellW - 40, 142);

      // Soft sky reflection streaks.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 20, y0 + 70, cellW - 40, 142);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.17)';
      ctx.beginPath();
      ctx.moveTo(x0 + 30, y0 + 212);
      ctx.lineTo(x0 + 120, y0 + 70);
      ctx.lineTo(x0 + 168, y0 + 70);
      ctx.lineTo(x0 + 78, y0 + 212);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(8,30,54,0.14)';
      ctx.beginPath();
      ctx.moveTo(x0 + 162, y0 + 212);
      ctx.lineTo(x0 + 225, y0 + 70);
      ctx.lineTo(x0 + 246, y0 + 70);
      ctx.lineTo(x0 + 208, y0 + 212);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Mullions and transom.
      ctx.fillStyle = '#526374';
      ctx.fillRect(x0 + cellW / 2 - 4, y0 + 70, 8, 142);
      ctx.fillRect(x0 + 20, y0 + 138, cellW - 40, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x0 + 20, y0 + 67, cellW - 40, 3);

      // Lower concrete band and shadow line.
      const lower = ctx.createLinearGradient(0, y0 + 218, 0, y0 + 256);
      lower.addColorStop(0, '#dfe4e8');
      lower.addColorStop(0.3, '#f1f3f5');
      lower.addColorStop(1, '#eaedf0');
      ctx.fillStyle = lower;
      ctx.fillRect(x0, y0 + 218, cellW, 38);
      ctx.fillStyle = 'rgba(54,72,90,0.22)';
      ctx.fillRect(x0, y0 + 218, cellW, 4);
    }

    // Vertical pilaster between bays.
    ctx.fillStyle = 'rgba(195,203,211,0.55)';
    ctx.fillRect(0, floor * cellH, 10, cellH);
    ctx.fillRect(cellW - 5, floor * cellH, 10, cellH);
  }

  // Subtle weathering.
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = `rgba(65,82,98,${0.02 + rand() * 0.035})`;
    ctx.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2, 1 + rand() * 2);
  }

  return toTexture(canvas, anisotropy, true);
}

function createCurtainWallTexture(
  cols: number,
  rows: number,
  palette: string[],
  frame: string,
  seed: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const rand = mulberry32(seed);
  const cw = 256 / cols;
  const ch = 512 / rows;

  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, 256, 512);

  for (let r = 0; r < rows; r++) {
    // Horizontal floor slabs as brighter / darker bands.
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 1.2;
      const y = r * ch + 1.2;
      const w = cw - 2.4;
      const h = ch - 2.4;
      const base = palette[Math.floor(rand() * palette.length)];
      ctx.fillStyle = base;
      ctx.fillRect(x, y, w, h);

      // Vertical glass reflection inside the panel.
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, 'rgba(255,255,255,0.20)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      g.addColorStop(1, 'rgba(4,22,44,0.18)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Occasional brighter sky-lit panel.
      if (rand() < 0.1) {
        ctx.fillStyle = 'rgba(224,244,255,0.28)';
        ctx.fillRect(x, y, w, h);
      }
    }
    // Floor shadow line.
    ctx.fillStyle = 'rgba(10,26,44,0.34)';
    ctx.fillRect(0, (r + 1) * ch - 1.7, 256, 1.7);
  }

  // Broad vertical highlight for glass realism.
  const sheen = ctx.createLinearGradient(0, 0, 256, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(1, 'rgba(8,28,54,0.12)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 512);

  return toTexture(canvas, anisotropy, true);
}

function createWhiteOfficeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const rand = mulberry32(8821);
  const cols = 6;
  const rows = 14;
  const cw = 256 / cols;
  const ch = 512 / rows;

  ctx.fillStyle = '#edf0f2';
  ctx.fillRect(0, 0, 256, 512);

  for (let r = 0; r < rows; r++) {
    const y = r * ch;
    // White horizontal spandrel with a crisp shadow.
    const sp = ctx.createLinearGradient(0, y, 0, y + ch);
    sp.addColorStop(0, '#f6f7f8');
    sp.addColorStop(0.45, '#e7ebee');
    sp.addColorStop(1, '#d8dfe5');
    ctx.fillStyle = sp;
    ctx.fillRect(0, y, 256, ch);
    ctx.fillStyle = 'rgba(55,75,95,0.28)';
    ctx.fillRect(0, y + ch - 2, 256, 2);

    // Ribbon window strip.
    for (let c = 0; c < cols; c++) {
      if (rand() < 0.06) continue;
      const x = c * cw + 3;
      const w = cw - 6;
      const g = ctx.createLinearGradient(0, y + ch * 0.3, 0, y + ch * 0.84);
      g.addColorStop(0, '#315674');
      g.addColorStop(0.55, '#4f7fa2');
      g.addColorStop(1, '#84acc8');
      ctx.fillStyle = g;
      ctx.fillRect(x, y + ch * 0.3, w, ch * 0.52);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y + ch * 0.3, w, 1.6);
    }
  }

  // Vertical concrete piers.
  ctx.fillStyle = '#f1f3f5';
  for (let c = 0; c <= cols; c++) {
    ctx.fillRect(c * cw - 2, 0, 4, 512);
  }

  return toTexture(canvas, anisotropy, true);
}

function createGroundTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(993);
  ctx.fillStyle = '#758a9d';
  ctx.fillRect(0, 0, 256, 256);
  // City blocks and streets.
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      ctx.fillStyle = rand() > 0.5 ? '#8fa4b6' : '#8499ac';
      ctx.fillRect(bx * 64 + 6, by * 64 + 6, 52, 52);
      ctx.fillStyle = 'rgba(42,64,86,0.46)';
      ctx.fillRect(bx * 64, by * 64, 64, 6);
      ctx.fillRect(bx * 64, by * 64, 6, 64);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 30; i++) ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 5, 1.5);
  return toTexture(canvas, anisotropy, true);
}

function createCorrugatedTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 32);
  ctx.fillStyle = '#d9d9d9';
  ctx.fillRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x++) {
    const shade = 182 + Math.round(56 * Math.sin((x / 256) * Math.PI * 2 * 16));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 1, 32);
  }
  const sheen = ctx.createLinearGradient(0, 0, 0, 32);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 32);
  return toTexture(canvas, anisotropy, true);
}

function createHazardTexture(anisotropy: number, alpha = 1): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 64);
  ctx.clearRect(0, 0, 512, 64);
  ctx.fillStyle = alpha < 1 ? 'rgba(255,255,255,0.0)' : '#f3f5f7';
  ctx.fillRect(0, 0, 512, 64);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, 64);
  ctx.clip();
  const stripe = 46;
  for (let x = -128; x < 600; x += stripe * 2) {
    ctx.fillStyle = '#e32620';
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 64, 64);
    ctx.lineTo(x + 64 + stripe, 0);
    ctx.lineTo(x + stripe, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return toTexture(canvas, anisotropy, true);
}

/* ------------------------------------------------------------------ */
/* Sign / decal textures                                               */
/* ------------------------------------------------------------------ */

export interface SignOptions {
  title: string;
  subtitle?: string;
  kicker?: string;
  bg?: string;
  fg?: string;
  accent?: string;
  variant?: 'standard' | 'accent' | 'light' | 'banner';
  pixelWidth?: number;
  pixelHeight?: number;
  border?: boolean;
}

export function createSignTexture(opts: SignOptions, anisotropy = 8): THREE.CanvasTexture {
  const W = opts.pixelWidth ?? 1024;
  const H = opts.pixelHeight ?? 256;
  const [canvas, ctx] = makeCanvas(W, H);
  const variant = opts.variant ?? 'standard';
  const bg = opts.bg ?? (variant === 'light' ? '#f4f6f8' : variant === 'accent' || variant === 'banner' ? '#e32620' : '#0e1924');
  const fg = opts.fg ?? (variant === 'light' ? '#0e1924' : '#ffffff');
  const accent = opts.accent ?? (variant === 'light' ? '#e32620' : variant === 'accent' || variant === 'banner' ? '#0e1924' : '#f02f26');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal accent bars in the background.
  if (variant === 'standard' || variant === 'banner') {
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#ffffff';
    for (let x = -H; x < W + H; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + 30, H);
      ctx.lineTo(x + H + 30, 0);
      ctx.lineTo(x + H, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const barW = Math.max(14, Math.round(W * 0.014));
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, barW, H);
  // Small diagonal cut at the top-right corner.
  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(W - H * 0.13, 0);
  ctx.lineTo(W, H * 0.3);
  ctx.closePath();
  ctx.fillStyle = variant === 'accent' || variant === 'banner' ? '#ffffff' : accent;
  ctx.fill();

  const padX = barW + Math.round(W * 0.045);

  if (opts.kicker) {
    ctx.fillStyle = variant === 'light' ? '#4a5f73' : 'rgba(255,255,255,0.72)';
    if (variant === 'accent' || variant === 'banner') ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 ${Math.round(H * 0.12)}px ${DISPLAY_FONT}`;
    ctx.textBaseline = 'alphabetic';
    drawTrackedText(ctx, opts.kicker.toUpperCase(), padX, Math.round(H * 0.23), Math.max(2, H * 0.016));
  }

  // Fit large title to available width.
  const titleText = opts.title.toUpperCase();
  let titleSize = Math.round(H * (opts.subtitle ? 0.46 : 0.56));
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < 12; i++) {
    ctx.font = `800 ${titleSize}px ${DISPLAY_FONT}`;
    if (ctx.measureText(titleText).width <= W - padX - W * 0.06) break;
    titleSize -= Math.max(2, Math.round(titleSize * 0.06));
  }
  ctx.fillStyle = fg;
  ctx.font = `800 ${titleSize}px ${DISPLAY_FONT}`;
  const titleBaseline = opts.subtitle ? Math.round(H * (opts.kicker ? 0.62 : 0.64)) : Math.round(H * (opts.kicker ? 0.74 : 0.7));
  drawTrackedText(ctx, titleText, padX, titleBaseline, Math.max(-1, titleSize * 0.01));

  if (opts.subtitle) {
    ctx.fillStyle = variant === 'light' ? '#40556a' : 'rgba(255,255,255,0.74)';
    if (variant === 'accent' || variant === 'banner') ctx.fillStyle = 'rgba(255,255,255,0.88)';
    const subSize = Math.round(H * 0.125);
    ctx.font = `600 ${subSize}px ${DISPLAY_FONT}`;
    drawTrackedText(ctx, opts.subtitle.toUpperCase(), padX, Math.round(H * 0.84), Math.max(1.5, H * 0.016));
  }

  if (opts.border !== false) {
    ctx.strokeStyle = variant === 'light' ? 'rgba(14,25,36,0.22)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(2, H * 0.012);
    ctx.strokeRect(1, 1, W - 2, H - 2);
  }

  const tex = toTexture(canvas, anisotropy, false);
  return tex;
}

export function createSignMaterial(opts: SignOptions, anisotropy = 8): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map: createSignTexture(opts, anisotropy),
    toneMapped: false,
    side: THREE.FrontSide,
    transparent: false,
  });
}

/** Transparent floor stencil: chevrons point "up" on the canvas, which maps to world -Z. */
export function createFloorArrowTexture(color = '#f02f26', chevrons = 3, anisotropy = 8): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = color;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';
  const n = Math.max(1, chevrons);
  const bandH = H / (n + 0.35);
  ctx.lineWidth = bandH * 0.34;
  for (let i = 0; i < n; i++) {
    const cy = H - (i + 0.5) * bandH - bandH * 0.12;
    const half = W * 0.29;
    const rise = bandH * 0.42;
    ctx.globalAlpha = 0.94;
    ctx.beginPath();
    ctx.moveTo(W / 2 - half, cy + rise * 0.2);
    ctx.lineTo(W / 2, cy - rise);
    ctx.lineTo(W / 2 + half, cy + rise * 0.2);
    ctx.stroke();
  }
  return toTexture(canvas, anisotropy, false);
}

export function createFloorWordTexture(text: string, color = '#f02f26', sub?: string, anisotropy = 8): THREE.CanvasTexture {
  const W = 1024;
  const H = 384;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 250;
  const word = text.toUpperCase();
  for (let i = 0; i < 8; i++) {
    ctx.font = `italic 800 ${size}px ${DISPLAY_FONT}`;
    if (ctx.measureText(word).width < W * 0.9) break;
    size -= 12;
  }
  ctx.fillStyle = color;
  ctx.fillText(word, W / 2, sub ? H * 0.44 : H * 0.52);
  // Two parallel speed bars under the word.
  ctx.fillRect(W * 0.12, H * 0.76, W * 0.76, 12);
  if (sub) {
    ctx.font = `700 46px ${DISPLAY_FONT}`;
    ctx.fillStyle = color;
    drawTrackedText(ctx, sub.toUpperCase(), W / 2, H * 0.9, 8, 'center');
  }
  return toTexture(canvas, anisotropy, false);
}

/** A clean white/red/graphite billboard used out in the city. */
export function createBillboardTexture(
  title: string,
  subtitle: string,
  kicker: string,
  theme: 'blue' | 'red' | 'graphite' | 'orange',
  anisotropy = 8,
): THREE.CanvasTexture {
  const W = 1024;
  const H = 384;
  const [canvas, ctx] = makeCanvas(W, H);
  const themes = {
    blue: { bg: '#e9f4fc', fg: '#0c2d4c', accent: '#1685d8', sub: '#234d72' },
    red: { bg: '#e32620', fg: '#ffffff', accent: '#ffffff', sub: '#ffe9e8' },
    graphite: { bg: '#101b27', fg: '#ffffff', accent: '#f02f26', sub: '#b9c7d5' },
    orange: { bg: '#f26a1f', fg: '#ffffff', accent: '#17212c', sub: '#fff0e3' },
  } as const;
  const t = themes[theme];
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  // Graphic block on the right.
  ctx.fillStyle = t.accent;
  ctx.beginPath();
  ctx.moveTo(W * 0.74, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(W * 0.63, H);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = theme === 'blue' || theme === 'red' ? 0.9 : 0.85;
  ctx.strokeStyle = t.bg;
  ctx.lineWidth = 18;
  const gx = W * 0.8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(gx + i * 52 - 50, H * 0.8);
    ctx.lineTo(gx + i * 52 + 40, H * 0.2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = t.sub;
  ctx.font = `700 28px ${DISPLAY_FONT}`;
  drawTrackedText(ctx, kicker.toUpperCase(), 56, 78, 5);
  ctx.fillStyle = t.fg;
  let size = 150;
  ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
  while (ctx.measureText(title.toUpperCase()).width > W * 0.6 && size > 60) {
    size -= 6;
    ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
  }
  ctx.fillText(title.toUpperCase(), 52, 228);
  ctx.fillStyle = t.sub;
  ctx.font = `600 36px ${DISPLAY_FONT}`;
  drawTrackedText(ctx, subtitle.toUpperCase(), 56, 304, 3);

  ctx.strokeStyle = 'rgba(10,20,32,0.22)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  return toTexture(canvas, anisotropy, false);
}

export function createEnvironmentTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  // Equirectangular approximation: top = zenith, middle = horizon, bottom = ground bounce.
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#1c67c4');
  sky.addColorStop(0.3, '#4d9be0');
  sky.addColorStop(0.48, '#c9e8fc');
  sky.addColorStop(0.5, '#eef7ff');
  sky.addColorStop(0.54, '#9eb2c5');
  sky.addColorStop(0.72, '#5f7387');
  sky.addColorStop(1, '#394a5c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Sun bloom (matches the directional light direction).
  const sunX = 120;
  const sunY = 112;
  const g = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 190);
  g.addColorStop(0, 'rgba(255,252,240,1)');
  g.addColorStop(0.09, 'rgba(255,246,220,0.95)');
  g.addColorStop(0.3, 'rgba(255,236,200,0.42)');
  g.addColorStop(1, 'rgba(255,236,200,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft white cloud bands around the horizon for nicer glass reflections.
  const rand = mulberry32(55);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) {
    const x = rand() * 1024;
    const y = 140 + rand() * 100;
    const w = 50 + rand() * 150;
    const h = 10 + rand() * 24;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Material library                                                    */
/* ------------------------------------------------------------------ */

export interface Textures {
  roof: THREE.CanvasTexture;
  facade: THREE.CanvasTexture;
  glassBlue: THREE.CanvasTexture;
  glassDark: THREE.CanvasTexture;
  whiteOffice: THREE.CanvasTexture;
  ground: THREE.CanvasTexture;
  corrugated: THREE.CanvasTexture;
  hazard: THREE.CanvasTexture;
  environment: THREE.CanvasTexture;
}

export interface MaterialLibrary {
  textures: Textures;
  roof: THREE.MeshStandardMaterial;
  facade: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  whiteWarm: THREE.MeshStandardMaterial;
  offWhite: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redBright: THREE.MeshStandardMaterial;
  redDark: THREE.MeshStandardMaterial;
  redDuct: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  midMetal: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  sleeve: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  charcoal: THREE.MeshStandardMaterial;
  backgroundMats: {
    glassBlue: THREE.MeshStandardMaterial;
    glassDark: THREE.MeshStandardMaterial;
    whiteOffice: THREE.MeshStandardMaterial;
    roofCap: THREE.MeshStandardMaterial;
    metal: THREE.MeshStandardMaterial;
    red: THREE.MeshStandardMaterial;
    white: THREE.MeshStandardMaterial;
  };
}

export function createMaterials(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const anisotropy = Math.min(16, Math.max(4, renderer.capabilities.getMaxAnisotropy()));

  const textures: Textures = {
    roof: createRoofTexture(anisotropy),
    facade: createFacadeTexture(anisotropy),
    glassBlue: createCurtainWallTexture(8, 24, ['#3c78aa', '#4a8bc0', '#5c9fd2', '#6eb0df', '#2f6595', '#82bfe7'], '#274b6c', 3711, anisotropy),
    glassDark: createCurtainWallTexture(7, 20, ['#1f4c76', '#285b8c', '#326da2', '#3f80b7', '#1b4268', '#508fbd'], '#132c46', 6203, anisotropy),
    whiteOffice: createWhiteOfficeTexture(anisotropy),
    ground: createGroundTexture(anisotropy),
    corrugated: createCorrugatedTexture(anisotropy),
    hazard: createHazardTexture(anisotropy),
    environment: createEnvironmentTexture(4),
  };

  textures.ground.repeat.set(36, 36);
  textures.corrugated.repeat.set(1, 1);

  const std = (params: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(params);

  const roof = std({ map: textures.roof, color: 0xffffff, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.45 });
  const facade = std({ map: textures.facade, color: 0xffffff, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.7 });

  const redDuct = std({
    map: textures.corrugated,
    color: 0xf2342b,
    roughness: 0.42,
    metalness: 0.2,
    envMapIntensity: 0.9,
  });

  return {
    textures,
    roof,
    facade,
    white: std({ color: 0xf4f6f8, roughness: 0.72, metalness: 0.03, envMapIntensity: 0.55 }),
    whiteWarm: std({ color: 0xf8f4ed, roughness: 0.76, metalness: 0.02, envMapIntensity: 0.45 }),
    offWhite: std({ color: 0xdde3e8, roughness: 0.82, metalness: 0.04, envMapIntensity: 0.45 }),
    concrete: std({ color: 0xaeb9c3, roughness: 0.9, metalness: 0.02 }),
    concreteDark: std({ color: 0x6f7d8a, roughness: 0.9, metalness: 0.03 }),
    red: std({ color: 0xe32620, roughness: 0.42, metalness: 0.14, envMapIntensity: 0.75 }),
    redBright: std({
      color: 0xf23a31,
      emissive: 0xff2015,
      emissiveIntensity: 0.38,
      roughness: 0.34,
      metalness: 0.12,
    }),
    redDark: std({ color: 0xa81b18, roughness: 0.5, metalness: 0.22 }),
    redDuct,
    hazard: std({ map: textures.hazard, color: 0xffffff, roughness: 0.55, metalness: 0.08 }),
    darkMetal: std({ color: 0x283440, roughness: 0.42, metalness: 0.66, envMapIntensity: 1.15 }),
    midMetal: std({ color: 0x7b8895, roughness: 0.4, metalness: 0.62, envMapIntensity: 1 }),
    glass: std({
      color: 0xa5d5f0,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.5,
    }),
    sleeve: std({ color: 0xf4f2ec, roughness: 0.86, metalness: 0.0 }),
    skin: std({ color: 0xe5b492, roughness: 0.78, metalness: 0.0 }),
    charcoal: std({ color: 0x222b34, roughness: 0.76, metalness: 0.05 }),
    backgroundMats: {
      glassBlue: std({ map: textures.glassBlue, color: 0xffffff, roughness: 0.24, metalness: 0.58, envMapIntensity: 1.25 }),
      glassDark: std({ map: textures.glassDark, color: 0xffffff, roughness: 0.22, metalness: 0.62, envMapIntensity: 1.25 }),
      whiteOffice: std({ map: textures.whiteOffice, color: 0xffffff, roughness: 0.62, metalness: 0.06, envMapIntensity: 0.65 }),
      roofCap: std({ color: 0xe3e8ec, roughness: 0.86, metalness: 0.04, envMapIntensity: 0.4 }),
      metal: std({ color: 0x768491, roughness: 0.48, metalness: 0.58, envMapIntensity: 0.9 }),
      red: std({ color: 0xe32620, roughness: 0.45, metalness: 0.18, envMapIntensity: 0.7 }),
      white: std({ color: 0xf1f3f5, roughness: 0.75, metalness: 0.03 }),
    },
  };
}

/**
 * Box geometry with UVs scaled in metres for the supplied material tiles.
 * Face order is +X, -X, +Y, -Y, +Z, -Z; top/bottom use the roof tile,
 * vertical faces use the facade tiles.
 */
export function createScaledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  roofTile = 8,
  sideTileU = 8,
  sideTileV = 7,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const spans: Array<[number, number, number, number]> = [
    [depth, height, sideTileU, sideTileV], // +X
    [depth, height, sideTileU, sideTileV], // -X
    [width, depth, roofTile, roofTile], // +Y
    [width, depth, roofTile, roofTile], // -Y
    [width, height, sideTileU, sideTileV], // +Z
    [width, height, sideTileU, sideTileV], // -Z
  ];
  for (let face = 0; face < 6; face++) {
    const [su, sv, tu, tv] = spans[face];
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i;
      uv.setXY(idx, (uv.getX(idx) * su) / tu, (uv.getY(idx) * sv) / tv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}
