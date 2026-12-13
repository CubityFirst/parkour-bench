import * as THREE from 'three';

/**
 * All textures are generated procedurally on 2D canvases — no external
 * assets are required.
 */

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finishTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Bright white rooftop slabs with faint panel seams. */
export function makeRoofTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#f2f4f6';
  ctx.fillRect(0, 0, 256, 256);

  // subtle noise
  for (let i = 0; i < 900; i++) {
    const v = 235 + Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // panel seams
  ctx.strokeStyle = '#dde1e6';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finishTexture(canvas, repeatX, repeatY);
}

/** Light concrete with horizontal banding — building sides / parapets. */
export function makeConcreteTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#e8ecef';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    const v = 224 + Math.floor(Math.random() * 16);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = '#d6dbe0';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 42) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finishTexture(canvas, repeatX, repeatY);
}

/** Blue glass window grid for background skyscrapers. */
export function makeWindowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 512);
  // base glass
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#a9c9e8');
  grad.addColorStop(0.5, '#8fb6dd');
  grad.addColorStop(1, '#a3c4e4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const cols = 10;
  const rows = 24;
  const cw = 256 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 0.82 + Math.random() * 0.3;
      const base = { r: 108, g: 150, b: 196 };
      ctx.fillStyle = `rgb(${Math.floor(base.r * shade)},${Math.floor(base.g * shade)},${Math.floor(
        base.b * shade
      )})`;
      ctx.fillRect(c * cw + 1.5, r * ch + 1.5, cw - 3, ch - 3);
    }
    // mullion highlight row
    ctx.fillStyle = 'rgba(230,240,250,0.55)';
    ctx.fillRect(0, r * ch, 256, 1.5);
  }
  // vertical mullions
  ctx.fillStyle = 'rgba(230,240,250,0.35)';
  for (let c = 0; c <= cols; c++) ctx.fillRect(c * cw - 0.75, 0, 1.5, 512);

  const tex = finishTexture(canvas, 1, 1);
  return tex;
}

/** Red navigation sign with white text (Runner Vision style). */
export function makeSignTexture(lines: string[]): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 192);
  ctx.fillStyle = '#d6281e';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const size = lines.length > 1 ? 64 : 84;
  ctx.font = `800 ${size}px 'Segoe UI', Arial, sans-serif`;
  const startY = 96 - ((lines.length - 1) * size * 1.15) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, 256, startY + i * size * 1.15);
  });
  const tex = finishTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Red panel with white chevrons pointing right (+u direction). */
export function makeChevronTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#d6281e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const x = 52 + i * 64;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 34, 64);
    ctx.lineTo(x, 102);
    ctx.stroke();
  }
  const tex = finishTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Vertical sky gradient (bright horizon → deep blue zenith). */
export function makeSkyTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2f6fce'); // zenith (top of canvas = top of sphere)
  grad.addColorStop(0.45, '#6ba3e4');
  grad.addColorStop(0.75, '#cfe3f5');
  grad.addColorStop(1, '#eef5fb'); // horizon haze
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft round cloud puff. */
export function makeCloudTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  const blob = (x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
  };
  blob(90, 74, 52, 0.9);
  blob(150, 62, 60, 0.85);
  blob(200, 78, 44, 0.8);
  blob(120, 88, 46, 0.75);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}