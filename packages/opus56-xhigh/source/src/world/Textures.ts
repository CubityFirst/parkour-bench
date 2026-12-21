import {
  CanvasTexture, Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, SRGBColorSpace,
  UnsignedByteType,
} from 'three';
import type { Texture } from 'three';

/** Small deterministic generator, so the city looks the same on every visit. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const context = element.getContext('2d');
  if (!context) throw new Error('2D canvas is not available');
  return [element, context];
}

/** Tileable value noise with several octaves, 0 to 1. */
function tileNoise(size: number, cells: number, octaves: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  let amplitude = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o;
    const random = seededRandom(seed + o * 101);
    const grid = Float32Array.from({ length: n * n }, random);
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const wy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const wx = fx * fx * (3 - 2 * fx);
        const at = (i: number, j: number): number => grid[(j % n) * n + (i % n)]!;
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * wx;
        const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * wx;
        out[y * size + x]! += (top + (low - top) * wy) * amplitude;
      }
    }
    total += amplitude;
    amplitude *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i]! /= total;
  return out;
}

/**
 * One tile of roof covering, 8 m across, packed for the roof shader:
 * red = brightness, green = height for bumps, blue = dirt.
 */
export function roofTexture(size = 1024): Texture {
  const [element, g] = canvas(size, size);
  const px = size / 8;
  const random = seededRandom(7);
  const image = g.createImageData(size, size);
  const fine = tileNoise(size, 64, 3, 11);
  const broad = tileNoise(size, 4, 5, 23);
  const streak = tileNoise(size, 8, 4, 37);
  for (let i = 0; i < size * size; i++) {
    const dirt = Math.max(0, broad[i]! * 1.5 - 0.62) * (0.5 + streak[i]!);
    image.data[i * 4] = 236 + (fine[i]! - 0.5) * 22;
    image.data[i * 4 + 1] = 128 + (fine[i]! - 0.5) * 34;
    image.data[i * 4 + 2] = Math.min(255, dirt * 255);
    image.data[i * 4 + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  // Welded seams between sheets of membrane: 2 m strips, staggered end laps.
  const seam = (x: number, y: number, w: number, h: number): void => {
    g.fillStyle = 'rgba(205, 168, 90, 0.5)';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(176, 70, 170, 0.7)';
    if (w > h) g.fillRect(x, y + h, w, 2);
    else g.fillRect(x + w, y, 2, h);
  };
  for (let i = 0; i < 4; i++) {
    seam(i * 2 * px, 0, 9, size);
    seam(i * 2 * px, (((i * 3.1 + 1.2) % 8) * px) | 0, 2 * px, 9);
  }
  // Square repair patches and small scuffs.
  for (let i = 0; i < 4; i++) {
    const w = (0.35 + random() * 0.6) * px;
    const h = (0.35 + random() * 0.6) * px;
    const x = random() * (size - w);
    const y = random() * (size - h);
    g.fillStyle = `rgba(${222 + random() * 24}, 150, ${60 + random() * 50}, 0.55)`;
    g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(190, 80, 120, 0.6)';
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${150 + random() * 50}, 110, 190, ${0.12 + random() * 0.2})`;
    g.beginPath();
    g.ellipse(random() * size, random() * size, 1 + random() * 9, 1 + random() * 3, random() * 3, 0, 7);
    g.fill();
  }
  const texture = new CanvasTexture(element);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Soft tileable noise used for large-scale weathering on every surface. */
export function grimeTexture(size = 256): Texture {
  const [element, g] = canvas(size, size);
  const image = g.createImageData(size, size);
  const a = tileNoise(size, 4, 5, 51);
  const b = tileNoise(size, 16, 4, 71);
  for (let i = 0; i < size * size; i++) {
    image.data[i * 4] = a[i]! * 255;
    image.data[i * 4 + 1] = b[i]! * 255;
    image.data[i * 4 + 2] = 128;
    image.data[i * 4 + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  const texture = new CanvasTexture(element);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  return texture;
}

/** Tileable 3D noise for the clouds: billows built from layered cell noise. */
export function cloudNoise(size = 48): Data3DTexture {
  const data = new Uint8Array(size * size * size);
  const layers = [4, 8, 16].map((cells, i) => {
    const random = seededRandom(900 + i * 17);
    return { cells, points: Float32Array.from({ length: cells ** 3 * 3 }, random) };
  });
  const weights = [0.6, 0.27, 0.13];
  let index = 0;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let l = 0; l < layers.length; l++) {
          const { cells, points } = layers[l]!;
          const px = (x / size) * cells;
          const py = (y / size) * cells;
          const pz = (z / size) * cells;
          const cx = Math.floor(px);
          const cy = Math.floor(py);
          const cz = Math.floor(pz);
          let nearest = 9;
          for (let k = -1; k <= 1; k++) {
            for (let j = -1; j <= 1; j++) {
              for (let i = -1; i <= 1; i++) {
                const wx = (cx + i + cells) % cells;
                const wy = (cy + j + cells) % cells;
                const wz = (cz + k + cells) % cells;
                const o = (wz * cells * cells + wy * cells + wx) * 3;
                const dx = cx + i + points[o]! - px;
                const dy = cy + j + points[o + 1]! - py;
                const dz = cz + k + points[o + 2]! - pz;
                const d = dx * dx + dy * dy + dz * dz;
                if (d < nearest) nearest = d;
              }
            }
          }
          sum += (1 - Math.min(1, Math.sqrt(nearest))) * weights[l]!;
        }
        data[index++] = Math.max(0, Math.min(255, sum * 330));
      }
    }
  }
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

export const POSTER_COLUMNS = 2;
export const POSTER_ROWS = 4;

/**
 * Sheet of made-up advertising for the billboards, eight posters in a 2 x 4
 * grid. All brands and marks are invented for this game.
 */
export function posterTexture(): Texture {
  const w = 1024;
  const h = 448;
  const [element, g] = canvas(w * POSTER_COLUMNS, h * POSTER_ROWS);
  const font = (weight: number, size: number, stretch = 'normal'): void => {
    g.font = `${weight} ${size}px "Archivo Variable", "Helvetica Neue", Arial, sans-serif`;
    if ('fontStretch' in g) (g as unknown as { fontStretch: string }).fontStretch = stretch;
  };
  const text = (value: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left'): void => {
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(value, x, y);
  };
  const posters: (() => void)[] = [
    () => {
      // Tern Air: a folded-paper bird.
      g.fillStyle = '#0a63c9';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(560, 330); g.lineTo(980, 60); g.lineTo(760, 250); g.closePath(); g.fill();
      g.fillStyle = '#9fd0ff';
      g.beginPath();
      g.moveTo(760, 250); g.lineTo(980, 60); g.lineTo(840, 380); g.closePath(); g.fill();
      font(800, 150, 'expanded');
      text('TERN', 56, 210, '#fff');
      font(500, 46);
      text('Six cities before lunch', 62, 300, '#cfe6ff');
    },
    () => {
      // Pell & Orr, lifts and hoists.
      g.fillStyle = '#ff7a12';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) g.fillRect(690 + i * 62, 330 - i * 62, 44, 90 + i * 62);
      font(800, 118, 'condensed');
      text('PELL & ORR', 52, 190, '#fff');
      font(600, 44);
      text('Going up since 1961', 56, 262, '#fff2e4');
    },
    () => {
      // Marrow Street Radio: sound rings.
      g.fillStyle = '#f5f6f4';
      g.fillRect(0, 0, w, h);
      for (let i = 7; i > 0; i--) {
        g.fillStyle = i % 2 ? '#1470d6' : '#f5f6f4';
        g.beginPath();
        g.arc(800, 224, i * 30, 0, 7);
        g.fill();
      }
      font(800, 132, 'expanded');
      text('98.2', 56, 214, '#12202c');
      font(600, 50);
      text('Marrow Street Radio', 60, 292, '#1470d6');
    },
    () => {
      // Oolong & Rye.
      g.fillStyle = '#0f8f83';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e8fff9';
      g.lineWidth = 16;
      g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(760 + i * 62, 190);
        g.bezierCurveTo(730 + i * 62, 150, 800 + i * 62, 120, 764 + i * 62, 70);
        g.stroke();
      }
      g.fillStyle = '#e8fff9';
      g.beginPath();
      g.moveTo(700, 220); g.lineTo(940, 220); g.quadraticCurveTo(920, 380, 820, 380); g.quadraticCurveTo(720, 380, 700, 220);
      g.fill();
      font(700, 108, 'semi-condensed');
      text('Oolong', 60, 178, '#fff');
      text('& Rye', 60, 292, '#fff');
    },
    () => {
      // Halfday, a clock without a working day.
      g.fillStyle = '#ffc21a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#14202b';
      g.beginPath();
      g.arc(810, 224, 160, 0, 7);
      g.fill();
      g.fillStyle = '#ffc21a';
      g.beginPath();
      g.moveTo(810, 224);
      g.arc(810, 224, 136, -Math.PI / 2, Math.PI / 2);
      g.fill();
      font(800, 142, 'semi-expanded');
      text('halfday', 50, 250, '#14202b');
      font(500, 42);
      text('Finish at noon. Every noon.', 58, 322, '#14202b');
    },
    () => {
      // Lumen & Daughters, windows.
      g.fillStyle = '#e9eef0';
      g.fillRect(0, 0, w, h);
      const tones = ['#0f5fb8', '#3b8fe0', '#8cc4f2', '#cfe7fb'];
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          g.fillStyle = tones[(i * 3 + j * 2) % 4]!;
          g.fillRect(640 + i * 88, 48 + j * 88, 78, 78);
        }
      }
      font(800, 96, 'condensed');
      text('LUMEN', 54, 182, '#14202b');
      text('& DAUGHTERS', 54, 276, '#14202b');
      font(500, 40);
      text('Glass, by the acre', 58, 344, '#475866');
    },
    () => {
      // Quay ferries.
      g.fillStyle = '#12324d';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = ['#ff7a12', '#ffffff', '#6fc0ff', '#2f7fc0'][i]!;
        g.lineWidth = 20;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = 330 + i * 34 + Math.sin(x * 0.014 + i * 0.8) * 16;
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
      font(800, 150, 'expanded');
      text('QUAY 9', 54, 218, '#fff');
    },
    () => {
      // Finish gate lettering, sized for a long thin board.
      g.fillStyle = '#e4040f';
      g.fillRect(0, 0, w, h);
      font(800, 420, 'expanded');
      g.save();
      g.translate(w / 2, h / 2 + 150);
      g.scale(0.52, 1);
      text('FINISH', 0, 0, '#fff', 'center');
      g.restore();
    },
  ];
  posters.forEach((draw, i) => {
    g.save();
    g.translate((i % POSTER_COLUMNS) * w, Math.floor(i / POSTER_COLUMNS) * h);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw();
    g.restore();
  });
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}
