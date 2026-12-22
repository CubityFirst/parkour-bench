/** Every texture in the game, painted on a canvas at start-up. No image files. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRandom } from '../core/math.ts';

type Painter = (g: CanvasRenderingContext2D, width: number, height: number) => void;

function paint(width: number, height: number, painter: Painter, repeat = true): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  painter(canvas.getContext('2d')!, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

function speckle(g: CanvasRenderingContext2D, w: number, h: number, seed: number, count: number, alpha: number): void {
  const random = createRandom(seed);
  for (let i = 0; i < count; i++) {
    g.fillStyle = random() < 0.5 ? `rgba(70,80,96,${alpha})` : `rgba(255,255,255,${alpha * 1.6})`;
    const size = 1 + random() * 2.5;
    g.fillRect(random() * w, random() * h, size, size);
  }
}

/** Faint weathering. Kept away from the edges so the tile still repeats cleanly. */
function stains(g: CanvasRenderingContext2D, w: number, h: number, seed: number, count: number, alpha: number): void {
  const random = createRandom(seed);
  for (let i = 0; i < count; i++) {
    const r = w * (0.06 + random() * 0.13);
    const x = r + random() * (w - r * 2);
    const y = r + random() * (h - r * 2);
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, `rgba(96,108,128,${alpha * (0.5 + random() * 0.5)})`);
    blot.addColorStop(1, 'rgba(96,108,128,0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function seams(g: CanvasRenderingContext2D, w: number, h: number, across: number, down: number, dark: string): void {
  for (let i = 0; i < across; i++) {
    const x = (w / across) * i;
    g.fillStyle = dark;
    g.fillRect(x, 0, 3, h);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillRect(x + 3, 0, 2, h);
  }
  for (let i = 0; i < down; i++) {
    const y = (h / down) * i;
    g.fillStyle = dark;
    g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillRect(0, y + 3, w, 2);
  }
}

/** Rooftop membrane in large panels. One tile covers 6 x 6 m. */
export function roofTexture(): CanvasTexture {
  return paint(512, 512, (g, w, h) => {
    g.fillStyle = '#d8dce2';
    g.fillRect(0, 0, w, h);
    stains(g, w, h, 11, 14, 0.1);
    speckle(g, w, h, 12, 5200, 0.07);
    seams(g, w, h, 2, 2, 'rgba(112,122,138,0.42)');
  });
}

/** Painted cladding. One tile covers 4 x 4 m. */
export function panelTexture(): CanvasTexture {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = '#dde1e6';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 21, 900, 0.045);
    seams(g, w, h, 2, 2, 'rgba(120,130,146,0.3)');
  });
}

export function concreteTexture(): CanvasTexture {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = '#b7bcc4';
    g.fillRect(0, 0, w, h);
    stains(g, w, h, 31, 10, 0.16);
    speckle(g, w, h, 32, 2600, 0.11);
    seams(g, w, h, 1, 1, 'rgba(84,92,106,0.35)');
  });
}

/** Black floor grating with a grid of punched plates. One tile covers 1 x 1 m. */
export function grateTexture(): CanvasTexture {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = '#1c2026';
    g.fillRect(0, 0, w, h);
    const cell = w / 6;
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 6; y++) {
        const px = x * cell + 6;
        const py = y * cell + 6;
        g.fillStyle = '#3b424c';
        g.fillRect(px, py, cell - 12, cell - 12);
        g.fillStyle = '#69737f';
        g.fillRect(px, py, cell - 12, 3);
        g.fillStyle = '#868f9b';
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) g.fillRect(px + 6 + i * 8, py + 8 + j * 8, 3, 3);
        }
      }
    }
  });
}

/**
 * The red run panel: speed lines and arrows pointing toward +u, which the level builder maps
 * to the direction of travel. One tile covers 6 m of wall by the full height of the red band.
 */
export function wallRunTexture(): CanvasTexture {
  return paint(768, 768, (g, w, h) => {
    g.fillStyle = '#e3241b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c81a12';
    g.fillRect(0, h * 0.84, w, h * 0.16);
    speckle(g, w, h, 41, 1500, 0.05);

    const random = createRandom(42);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 22; i++) {
      const y = 30 + ((h - 80) / 22) * i + random() * 14;
      const length = 80 + random() * 300;
      const x = random() * (w - length);
      g.fillRect(x, y, length, 3 + random() * 4);
    }
    // Three large arrows at head height.
    g.strokeStyle = '#ffffff';
    g.lineWidth = 34;
    g.lineJoin = 'miter';
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 230;
      g.beginPath();
      g.moveTo(x, h * 0.36);
      g.lineTo(x + 100, h * 0.5);
      g.lineTo(x, h * 0.64);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(0, h * 0.835, w, 10);
  });
}

export interface SignStyle {
  title: string;
  tagline: string;
  background: string;
  ink: string;
  accent: string;
}

/** An advertising panel for an invented brand. */
export function signTexture(style: SignStyle, aspect: number): CanvasTexture {
  const width = 1024;
  const height = Math.round(width / aspect);
  return paint(
    width,
    height,
    (g, w, h) => {
      g.fillStyle = style.background;
      g.fillRect(0, 0, w, h);
      // A simple mark: three slanted bars.
      g.fillStyle = style.accent;
      for (let i = 0; i < 3; i++) {
        const x = w * 0.05 + i * h * 0.17;
        g.beginPath();
        g.moveTo(x, h * 0.74);
        g.lineTo(x + h * 0.11, h * 0.74);
        g.lineTo(x + h * 0.29, h * 0.26);
        g.lineTo(x + h * 0.18, h * 0.26);
        g.closePath();
        g.fill();
      }
      const left = w * 0.05 + h * 0.75;
      const room = w - left - w * 0.05;
      g.fillStyle = style.ink;
      g.textBaseline = 'alphabetic';
      let size = h * 0.44;
      const font = (px: number): string => `800 ${px}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      g.font = font(size);
      const measured = g.measureText(style.title).width;
      if (measured > room) size *= room / measured;
      g.font = font(size);
      g.fillText(style.title, left, h * 0.58);
      g.font = `600 ${h * 0.14}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      g.fillText(style.tagline, left, h * 0.8, room);
    },
    false,
  );
}

/** Banner lettering for the finish arch. */
export function bannerTexture(text: string): CanvasTexture {
  return paint(
    1024,
    128,
    (g, w, h) => {
      g.fillStyle = '#e3241b';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      for (let x = 0; x < 6; x++) {
        for (let y = 0; y < 4; y++) {
          if ((x + y) % 2) continue;
          g.fillRect(x * 32, y * 32, 32, 32);
          g.fillRect(w - 192 + x * 32, y * 32, 32, 32);
        }
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 92px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      g.fillText(text, w / 2, h / 2 + 4);
    },
    false,
  );
}

/** Vertical fade used by the finish light column: opaque at the foot, gone at the top. */
export function beamTexture(): CanvasTexture {
  return paint(
    8,
    256,
    (g, w, h) => {
      const fade = g.createLinearGradient(0, h, 0, 0);
      fade.addColorStop(0, 'rgba(255,255,255,0.95)');
      fade.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
    },
    false,
  );
}

/** Soft round puff for steam. */
export function puffTexture(): CanvasTexture {
  return paint(
    64,
    64,
    (g, w, h) => {
      const fade = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      fade.addColorStop(0, 'rgba(255,255,255,0.75)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
    },
    false,
  );
}

/** One city block and half of the streets around it. One tile covers 42 x 42 m. */
export function streetTexture(): CanvasTexture {
  return paint(512, 512, (g, w, h) => {
    const m = w / 42;
    g.fillStyle = '#59647a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#aab3c0';
    g.fillRect(5 * m, 5 * m, 32 * m, 32 * m);
    g.fillStyle = '#8e99a9';
    g.fillRect(7.5 * m, 7.5 * m, 27 * m, 27 * m);
    speckle(g, w, h, 51, 1800, 0.08);
    g.fillStyle = '#dfe5ee';
    for (let at = 7 * m; at < 36 * m; at += 5 * m) {
      g.fillRect(0, at, 2.5, 2.4 * m);
      g.fillRect(w - 2.5, at, 2.5, 2.4 * m);
      g.fillRect(at, 0, 2.4 * m, 2.5);
      g.fillRect(at, h - 2.5, 2.4 * m, 2.5);
    }
    // Crossings at the corners.
    for (let i = 0; i < 4; i++) {
      const at = (0.5 + i * 1.1) * m;
      g.fillRect(at, 5.4 * m, 0.55 * m, 2.2 * m);
      g.fillRect(w - at - 0.55 * m, h - 7.6 * m, 0.55 * m, 2.2 * m);
    }
  });
}
