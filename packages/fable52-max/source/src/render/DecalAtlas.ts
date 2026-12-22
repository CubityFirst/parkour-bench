/**
 * Painted markings: arrows, chevrons, numerals, landing pads, contact shadows, posters.
 *
 * Every design is drawn once into a shared atlas so that all decals in the level render
 * as a single mesh. The atlas is two opaque canvases - colour and alpha - rather than
 * one canvas with transparency, which keeps the edges of the markings free of the dark
 * fringes that straight-alpha canvas textures get when filtered.
 */
import * as THREE from 'three';
import type { DecalVisual } from '../world/LevelTypes.ts';

export interface AtlasCell {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

type Ctx = CanvasRenderingContext2D;
type Painter = (color: Ctx, alpha: Ctx, w: number, h: number) => void;

const ATLAS_W = 2048;
const ATLAS_H = 1024;
const PAD = 6;
const FONT = '"Arial Narrow", "Helvetica Neue", "Segoe UI", Arial, sans-serif';

export function decalKey(d: DecalVisual): string {
  switch (d.decal) {
    case 'text':
      return `text:${d.text ?? ''}`;
    case 'panel':
    case 'poster':
      return `${d.decal}:${d.variant ?? 0}`;
    case 'gravel':
      return 'stripe';
    default:
      return d.decal;
  }
}

// ------------------------------------------------------------------------------ painters

const solid: Painter = (_c, a, w, h) => {
  a.fillStyle = '#fff';
  a.fillRect(0, 0, w, h);
};

/** Arrow pointing up (+V). */
const arrow: Painter = (_c, a, w, h) => {
  a.fillStyle = '#fff';
  a.beginPath();
  a.moveTo(w * 0.5, h * 0.02);
  a.lineTo(w * 0.98, h * 0.44);
  a.lineTo(w * 0.7, h * 0.44);
  a.lineTo(w * 0.7, h * 0.98);
  a.lineTo(w * 0.3, h * 0.98);
  a.lineTo(w * 0.3, h * 0.44);
  a.lineTo(w * 0.02, h * 0.44);
  a.closePath();
  a.fill();
};

/** Three chevrons pointing up, fading in from the tail. */
const chevrons: Painter = (_c, a, w, h) => {
  const n = 3;
  const each = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * each;
    const level = Math.round(255 * (1 - i * 0.22));
    a.fillStyle = `rgb(${level}, ${level}, ${level})`;
    a.beginPath();
    a.moveTo(w * 0.5, y + each * 0.08);
    a.lineTo(w * 0.97, y + each * 0.62);
    a.lineTo(w * 0.97, y + each * 0.94);
    a.lineTo(w * 0.5, y + each * 0.4);
    a.lineTo(w * 0.03, y + each * 0.94);
    a.lineTo(w * 0.03, y + each * 0.62);
    a.closePath();
    a.fill();
  }
};

/** Take-off band: solid colour with darker hazard stripes and a hard far edge. */
const edge: Painter = (c, a, w, h) => {
  a.fillStyle = '#fff';
  a.fillRect(0, 0, w, h);
  c.fillStyle = 'rgb(196, 196, 196)';
  const step = h * 1.1;
  for (let x = -h; x < w + h; x += step) {
    c.beginPath();
    c.moveTo(x, h);
    c.lineTo(x + step * 0.5, h);
    c.lineTo(x + step * 0.5 + h * 0.62, h * 0.3);
    c.lineTo(x + h * 0.62, h * 0.3);
    c.closePath();
    c.fill();
  }
  // Fade the tail end (bottom of the image) so the band sits softly on the roof.
  const g = a.createLinearGradient(0, h * 0.72, 0, h);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.75)');
  a.fillStyle = g;
  a.fillRect(0, h * 0.72, w, h * 0.28);
};

const ring: Painter = (_c, a, w, h) => {
  a.strokeStyle = '#fff';
  a.lineWidth = w * 0.055;
  a.beginPath();
  a.arc(w / 2, h / 2, w * 0.455, 0, Math.PI * 2);
  a.stroke();
  a.lineWidth = w * 0.012;
  a.beginPath();
  a.arc(w / 2, h / 2, w * 0.385, 0, Math.PI * 2);
  a.stroke();
};

/** Landing pad: corner brackets and a faint fill. */
const pad: Painter = (_c, a, w, h) => {
  a.fillStyle = 'rgb(46, 46, 46)';
  a.fillRect(0, 0, w, h);
  a.strokeStyle = '#fff';
  a.lineWidth = w * 0.03;
  const m = w * 0.04;
  const l = w * 0.2;
  for (const [sx, sy] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    const x = sx ? w - m : m;
    const y = sy ? h - m : m;
    a.beginPath();
    a.moveTo(x + (sx ? -l : l), y);
    a.lineTo(x, y);
    a.lineTo(x, y + (sy ? -l : l));
    a.stroke();
  }
  // Centre cross.
  a.lineWidth = w * 0.014;
  a.beginPath();
  a.moveTo(w * 0.44, h / 2);
  a.lineTo(w * 0.56, h / 2);
  a.moveTo(w / 2, h * 0.44);
  a.lineTo(w / 2, h * 0.56);
  a.stroke();
};

/** Checkered finish strip: two rows. */
const finishStrip: Painter = (_c, a, w, h) => {
  const cols = 28;
  const cw = w / cols;
  a.fillStyle = '#fff';
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < 2; j++) {
      if ((i + j) % 2 === 0) a.fillRect(i * cw, (j * h) / 2, cw, h / 2);
    }
  }
};

/**
 * Soft-edged block, laid out as a nine-patch: the outer third on each side is the
 * falloff, the middle third is solid.
 */
const shadow: Painter = (_c, a, w, h) => {
  const img = a.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.max(0, Math.abs((x + 0.5) / w - 0.5) - 1 / 6) * 3;
      const dy = Math.max(0, Math.abs((y + 0.5) / h - 0.5) - 1 / 6) * 3;
      const d = Math.min(1, Math.hypot(dx, dy));
      const v = (1 - d) * (1 - d) * 255;
      const i = (y * w + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  a.putImageData(img, 0, 0);
};

/** Louvre grille. */
const louvre: Painter = (c, a, w, h) => {
  a.fillStyle = '#fff';
  a.fillRect(0, 0, w, h);
  const slats = 9;
  const sh = h / slats;
  for (let i = 0; i < slats; i++) {
    const g = c.createLinearGradient(0, i * sh, 0, (i + 1) * sh);
    g.addColorStop(0, 'rgb(255, 255, 255)');
    g.addColorStop(0.55, 'rgb(170, 170, 170)');
    g.addColorStop(0.56, 'rgb(60, 60, 60)');
    g.addColorStop(1, 'rgb(96, 96, 96)');
    c.fillStyle = g;
    c.fillRect(0, i * sh, w, sh);
  }
  c.strokeStyle = 'rgb(235, 235, 235)';
  c.lineWidth = Math.max(3, w * 0.02);
  c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
};

/** A band of separate window panes: the gaps between them are transparent. */
const windowBand: Painter = (c, a, w, h) => {
  const panes = 18;
  const pw = w / panes;
  for (let i = 0; i < panes; i++) {
    a.fillStyle = '#fff';
    a.fillRect(i * pw + pw * 0.05, h * 0.06, pw * 0.9, h * 0.88);
    const l = 190 + ((i * 53) % 7) * 9;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgb(${l * 0.8}, ${l * 0.86}, ${l})`);
    g.addColorStop(1, `rgb(${l}, ${l}, ${l})`);
    c.fillStyle = g;
    c.fillRect(i * pw, 0, pw, h);
  }
};

function text(label: string): Painter {
  return (_c, a, w, h) => {
    a.fillStyle = '#fff';
    a.textAlign = 'center';
    a.textBaseline = 'alphabetic';
    const size = h * 1.18;
    a.font = `900 ${size}px ${FONT}`;
    const m = a.measureText(label);
    const tw = Math.max(1, m.width);
    const ascent = m.actualBoundingBoxAscent || size * 0.72;
    const descent = m.actualBoundingBoxDescent || 0;
    const sx = Math.min(1.6, (w * 0.96) / tw);
    const sy = (h * 0.94) / (ascent + descent);
    a.save();
    a.translate(w / 2, h / 2);
    a.scale(sx, sy);
    a.fillText(label, 0, (ascent - descent) / 2);
    a.restore();
  };
}

/** Billboard art. Original, fictional brands; deliberately no red (red is the route). */
function poster(variant: number): Painter {
  return (c, a, w, h) => {
    a.fillStyle = '#fff';
    a.fillRect(0, 0, w, h);
    const navy = '#14305a';
    const sky = '#4da3ff';
    const yellow = '#f5c400';
    const teal = '#16a394';
    const label = (s: string, x: number, y: number, size: number, color: string, weight = 900, align: CanvasTextAlign = 'left'): void => {
      c.fillStyle = color;
      c.font = `${weight} ${size}px ${FONT}`;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillText(s, x, y);
    };
    switch (((variant % 4) + 4) % 4) {
      case 0: {
        c.fillStyle = '#f4f6f8';
        c.fillRect(0, 0, w, h);
        c.fillStyle = yellow;
        c.beginPath();
        c.arc(h * 0.62, h * 0.5, h * 0.36, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = sky;
        for (let i = 0; i < 4; i++) c.fillRect(0, h * (0.56 + i * 0.12), h * 1.3, h * 0.055);
        label('MERIDIAN LINE', h * 1.5, h * 0.36, h * 0.3, navy);
        label('a train every four minutes', h * 1.5, h * 0.68, h * 0.15, navy, 500);
        break;
      }
      case 1: {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, teal);
        g.addColorStop(1, '#0d6e8c');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        c.lineWidth = h * 0.012;
        for (let i = 0; i < 7; i++) {
          c.beginPath();
          c.arc(w * 0.86, h * 1.1, h * (0.3 + i * 0.16), Math.PI, Math.PI * 1.9);
          c.stroke();
        }
        label('BREATHE ABOVE', w * 0.05, h * 0.34, h * 0.27, '#ffffff');
        label('THE HAZE', w * 0.05, h * 0.66, h * 0.27, yellow);
        label('ALTO AIR', w * 0.95, h * 0.16, h * 0.12, '#ffffff', 700, 'right');
        break;
      }
      case 2: {
        c.fillStyle = navy;
        c.fillRect(0, 0, w, h);
        c.fillStyle = yellow;
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(w * 0.34, h);
        c.lineTo(w * 0.52, 0);
        c.lineTo(w * 0.18, 0);
        c.closePath();
        c.fill();
        c.fillStyle = sky;
        c.beginPath();
        c.moveTo(w * 0.38, h);
        c.lineTo(w * 0.46, h);
        c.lineTo(w * 0.64, 0);
        c.lineTo(w * 0.56, 0);
        c.closePath();
        c.fill();
        label('ROOFTOP RELAY', w * 0.96, h * 0.36, h * 0.24, '#ffffff', 900, 'right');
        label('city finals  ·  26', w * 0.96, h * 0.68, h * 0.15, sky, 600, 'right');
        break;
      }
      default: {
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = sky;
        c.lineWidth = h * 0.03;
        for (let i = -4; i < 10; i++) {
          c.beginPath();
          c.moveTo(w * 0.62 + i * h * 0.22, h);
          c.lineTo(w * 0.62 + i * h * 0.22 + h * 0.7, 0);
          c.stroke();
        }
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, w * 0.6, h);
        label('NORTHLIGHT', w * 0.05, h * 0.38, h * 0.3, navy);
        label('glass for tall places', w * 0.05, h * 0.7, h * 0.14, teal, 600);
        break;
      }
    }
  };
}

function designFor(key: string): { w: number; h: number; paint: Painter } {
  if (key.startsWith('text:')) {
    const label = key.slice(5);
    if (label.length >= 5) return { w: 736, h: 64, paint: text(label) };
    if (label.length === 1) return { w: 160, h: 128, paint: text(label) };
    return { w: 320, h: 180, paint: text(label) };
  }
  if (key.startsWith('poster:')) return { w: 512, h: 176, paint: poster(Number(key.slice(7))) };
  switch (key) {
    case 'arrow':
      return { w: 192, h: 320, paint: arrow };
    case 'chevrons':
      return { w: 160, h: 400, paint: chevrons };
    case 'edge':
      return { w: 384, h: 56, paint: edge };
    case 'ring':
      return { w: 256, h: 256, paint: ring };
    case 'pad':
      return { w: 256, h: 256, paint: pad };
    case 'finish':
      return { w: 560, h: 40, paint: finishStrip };
    case 'shadow':
      return { w: 96, h: 96, paint: shadow };
    case 'panel:1':
      return { w: 128, h: 144, paint: louvre };
    case 'panel:2':
      return { w: 900, h: 56, paint: windowBand };
    default:
      return { w: 16, h: 16, paint: solid };
  }
}

export class DecalAtlas {
  readonly colorTexture: THREE.CanvasTexture;
  readonly alphaTexture: THREE.CanvasTexture;
  private readonly cells = new Map<string, AtlasCell>();

  constructor(keys: Iterable<string>, anisotropy: number) {
    const cc = document.createElement('canvas');
    const ac = document.createElement('canvas');
    cc.width = ac.width = ATLAS_W;
    cc.height = ac.height = ATLAS_H;
    const color = cc.getContext('2d');
    const alpha = ac.getContext('2d');
    if (!color || !alpha) throw new Error('2D canvas is not available');
    color.fillStyle = '#fff';
    color.fillRect(0, 0, ATLAS_W, ATLAS_H);
    alpha.fillStyle = '#000';
    alpha.fillRect(0, 0, ATLAS_W, ATLAS_H);

    // Shelf packing, tallest designs first.
    const designs = [...new Set(keys)].map((key) => ({ key, ...designFor(key) })).sort((p, q) => q.h - p.h);
    let x = PAD;
    let y = PAD;
    let shelf = 0;
    for (const d of designs) {
      if (x + d.w + PAD > ATLAS_W) {
        x = PAD;
        y += shelf + PAD;
        shelf = 0;
      }
      if (y + d.h + PAD > ATLAS_H) throw new Error('decal atlas is full');
      for (const ctx of [color, alpha]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.rect(0, 0, d.w, d.h);
        ctx.clip();
      }
      d.paint(color, alpha, d.w, d.h);
      color.restore();
      alpha.restore();
      // Half a texel of inset keeps bilinear filtering inside the cell.
      this.cells.set(d.key, {
        u0: (x + 0.5) / ATLAS_W,
        u1: (x + d.w - 0.5) / ATLAS_W,
        v0: 1 - (y + d.h - 0.5) / ATLAS_H,
        v1: 1 - (y + 0.5) / ATLAS_H,
      });
      x += d.w + PAD;
      shelf = Math.max(shelf, d.h);
    }

    this.colorTexture = new THREE.CanvasTexture(cc);
    this.colorTexture.colorSpace = THREE.SRGBColorSpace;
    this.alphaTexture = new THREE.CanvasTexture(ac);
    this.alphaTexture.colorSpace = THREE.NoColorSpace;
    for (const t of [this.colorTexture, this.alphaTexture]) {
      t.anisotropy = Math.max(1, Math.min(8, anisotropy));
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
    }
  }

  cell(key: string): AtlasCell {
    const c = this.cells.get(key);
    if (!c) throw new Error(`decal design missing from atlas: ${key}`);
    return c;
  }
}
