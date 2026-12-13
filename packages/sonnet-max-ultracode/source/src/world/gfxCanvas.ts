/** Small canvas / texture helpers shared by the procedural texture painters. */
import * as THREE from 'three';

/** Deterministic PRNG (mulberry32) so textures look the same on every load. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Canvas2D {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export function makeCanvas(w: number, h: number): Canvas2D {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas not available');
  return { canvas, ctx };
}

export interface TextureOpts {
  /** Colour data (default true). False for roughness / data maps (linear). */
  srgb?: boolean;
  anisotropy?: number;
  /** RepeatWrapping (default true). */
  repeat?: boolean;
}

/** Canvas -> mipmapped, repeating, anisotropic texture. */
export function canvasToTexture(canvas: HTMLCanvasElement, opts: TextureOpts = {}): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat !== false) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = opts.anisotropy ?? 4;
  tex.needsUpdate = true;
  return tex;
}

/** Add +-amp luminance noise to a whole canvas (kills banding on gradients / flat colours). */
export function addNoise(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number, amp: number): void {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() - 0.5) * 2 * amp;
      d[i] = d[i]! + n;
      d[i + 1] = d[i + 1]! + n;
      d[i + 2] = d[i + 2]! + n;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    /* tainted / unsupported canvas: noise is cosmetic only */
  }
}

/** Fill a rect that wraps around the canvas edges (keeps repeating textures seamless). */
export function wrapRect(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, rw: number, rh: number): void {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      const rx = x + ox;
      const ry = y + oy;
      if (rx + rw < 0 || ry + rh < 0 || rx > w || ry > h) continue;
      ctx.fillRect(rx, ry, rw, rh);
    }
  }
}

/** Soft radial blob that wraps around the canvas edges. */
export function wrapBlob(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgb: string,
  alpha: number,
): void {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + rx < 0 || cy + ry < 0 || cx - rx > w || cy - ry > h) continue;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(${rgb},${alpha})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    }
  }
}
