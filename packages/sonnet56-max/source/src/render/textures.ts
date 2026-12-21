/**
 * Every picture in the game is drawn here on a canvas at startup: signs,
 * painted section numbers, the city's (invented) advertisers and cloud noise.
 */

import * as THREE from 'three';

export const DISPLAY_FONT = "'Bahnschrift', 'DIN Alternate', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

type Draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

export function canvasTexture(width: number, height: number, draw: Draw): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  options: { weight?: number; align?: CanvasTextAlign; spacing?: number; maxWidth?: number } = {},
): void {
  ctx.font = `${options.weight ?? 700} ${size}px ${DISPLAY_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = options.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${options.spacing ?? 0}px`;
  ctx.fillText(value, x, y, options.maxWidth);
  ctx.letterSpacing = '0px';
}

/** The courier company's mark: a folded-paper arrow. */
export function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y + size * 0.5);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x + size * 0.28, y + size * 0.5);
  ctx.closePath();
  ctx.fill();
}

/** Red panel with arrows showing which way to run along a wall. */
export function wallArrows(pointRight: boolean, metres: number): THREE.CanvasTexture {
  const width = 2048;
  return canvasTexture(width, 192, (ctx, w, h) => {
    ctx.fillStyle = '#e8291a';
    ctx.fillRect(0, 0, w, h);
    const count = Math.max(3, Math.round(metres / 3.4));
    ctx.save();
    if (!pointRight) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * w;
      ctx.globalAlpha = 0.35 + 0.65 * (i / count);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      const s = h * 0.3;
      ctx.moveTo(x - s * 0.5, h / 2 - s);
      ctx.lineTo(x + s * 0.5, h / 2);
      ctx.lineTo(x - s * 0.5, h / 2 + s);
      ctx.lineTo(x - s * 0.05, h / 2 + s);
      ctx.lineTo(x + s * 0.95, h / 2);
      ctx.lineTo(x - s * 0.05, h / 2 - s);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function depotSign(): THREE.CanvasTexture {
  return canvasTexture(520, 200, (ctx, w, h) => {
    ctx.fillStyle = '#f7f6f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8291a';
    ctx.fillRect(0, 0, 18, h);
    drawLogo(ctx, 46, 52, 92, '#e8291a');
    text(ctx, 'VERMILION', 164, 80, 62, '#161a20', { spacing: 3, maxWidth: 336 });
    text(ctx, 'ROOFTOP COURIERS', 166, 138, 30, '#59616d', { weight: 500, spacing: 4, maxWidth: 334 });
  });
}

export function dropSign(): THREE.CanvasTexture {
  return canvasTexture(1040, 240, (ctx, w, h) => {
    ctx.fillStyle = '#e8291a';
    ctx.fillRect(0, 0, w, h);
    drawLogo(ctx, 70, 60, 120, '#ffffff');
    text(ctx, 'DROP POINT', w / 2 + 70, h / 2 + 6, 132, '#ffffff', { align: 'center', spacing: 10, maxWidth: 760 });
  });
}

/** Big stencilled section number painted on a roof. */
export function roofNumber(value: string): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    text(ctx, value, w / 2, h / 2 + 8, 190, 'rgba(56, 66, 82, 0.5)', { align: 'center' });
    ctx.fillStyle = 'rgba(232, 41, 26, 0.85)';
    ctx.fillRect(w * 0.18, h * 0.86, w * 0.64, 10);
  });
}

/** Adverts for companies that exist only in this city. */
export function billboard(index: number): THREE.CanvasTexture {
  const boards: Draw[] = [
    (ctx, w, h) => {
      ctx.fillStyle = '#14406e';
      ctx.fillRect(0, 0, w, h);
      const sky = ctx.createLinearGradient(0, 0, w, 0);
      sky.addColorStop(0, '#14406e');
      sky.addColorStop(1, '#3d9bd6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      for (const lift of [0, 34, 68]) {
        ctx.beginPath();
        ctx.moveTo(40, 190 - lift);
        ctx.quadraticCurveTo(180, 130 - lift, 320, 168 - lift);
        ctx.stroke();
      }
      text(ctx, 'NIMBUS AIR', 360, 96, 82, '#ffffff', { maxWidth: 420 });
      text(ctx, 'Morning, above the weather.', 362, 170, 32, '#cfe6fa', { weight: 500, maxWidth: 420 });
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#f0a52e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(150, 134, 74, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 15;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(228, 152, 27, -1.3, 1.5);
      ctx.stroke();
      for (const x of [120, 152, 184]) ctx.fillRect(x, 58, 9, 52);
      text(ctx, 'KESTREL', 300, 100, 98, '#2b1b08', { spacing: 4, maxWidth: 480 });
      text(ctx, 'COFFEE · LEVEL 40', 304, 180, 36, '#5c3b0a', { weight: 600, spacing: 3, maxWidth: 470 });
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#f4f2ec';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2b8c96';
      for (let i = 0; i < 6; i++) ctx.fillRect(42 + i * 34, 196 - i * 27, 26, 30 + i * 27);
      text(ctx, 'HALCYON', 280, 90, 104, '#16323a', { maxWidth: 500 });
      text(ctx, 'HOMES IN THE SKY', 284, 178, 40, '#2b8c96', { spacing: 6, maxWidth: 490 });
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#10151d';
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 18;
      for (const [color, r] of [
        ['#3fd0c9', 84],
        ['#f0a52e', 50],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(140, 128, r, 0.4, Math.PI * 1.75);
        ctx.stroke();
      }
      text(ctx, 'ORBIT LINE', 280, 100, 90, '#ffffff', { spacing: 5, maxWidth: 500 });
      text(ctx, 'EVERY NINETY SECONDS', 284, 176, 34, '#8fa3b8', { weight: 500, spacing: 5, maxWidth: 490 });
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#1f6f8b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bfe8ef';
      ctx.beginPath();
      ctx.arc(w - 140, 110, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f6f8b';
      ctx.beginPath();
      ctx.arc(w - 112, 90, 58, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'BLUEHOUR', 46, 98, 108, '#ffffff', { spacing: 3, maxWidth: 540 });
      text(ctx, 'HOTEL · ROOMS WITH ALTITUDE', 50, 184, 32, '#bfe8ef', { weight: 500, spacing: 2, maxWidth: 540 });
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#14406e';
      ctx.fillRect(0, 0, w, 46);
      ctx.fillRect(0, h - 46, w, 46);
      text(ctx, 'ARDENT WATER CO.', w / 2, h / 2 - 12, 74, '#14406e', { align: 'center', spacing: 4, maxWidth: w - 60 });
      text(ctx, 'from the reservoir, not the river', w / 2, h / 2 + 46, 30, '#4a6d92', { align: 'center', weight: 500 });
    },
  ];
  return canvasTexture(800, 256, boards[index % boards.length]!);
}

export const BILLBOARD_COUNT = 6;

/** Tileable value noise for the clouds: two independent channels. */
export function cloudNoise(size = 512): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const lattice = (period: number, seed: number) => {
    const values = new Float32Array(period * period);
    let state = seed >>> 0;
    for (let i = 0; i < values.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      values[i] = state / 4294967296;
    }
    return (x: number, y: number) => {
      const fx = (x / size) * period;
      const fy = (y / size) * period;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const at = (a: number, b: number) => values[(b % period) * period + (a % period)]!;
      const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
      const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
      return top + (bottom - top) * sy;
    };
  };
  const octaves = (seed: number) => [4, 8, 16, 32, 64, 128].map((period, i) => lattice(period, seed + i * 7919));
  const channels = [octaves(11), octaves(977)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4;
      channels.forEach((layers, channel) => {
        let sum = 0;
        let amplitude = 0.5;
        for (const layer of layers) {
          sum += layer(x, y) * amplitude;
          amplitude *= 0.52;
        }
        data[at + channel] = Math.min(255, Math.round(sum * 255));
      });
      data[at + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
