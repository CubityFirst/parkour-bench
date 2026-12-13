import * as THREE from 'three';
import type { MatKey } from './LevelData';

/**
 * Procedural materials. Every texture is drawn on a small canvas at start-up
 * (no external assets) and every material is created once and shared.
 */

export const PALETTE = {
  red: '#e0222b',
  redDark: '#a8131b',
  white: '#f4f5f6',
  concrete: '#e9eaec',
  gray: '#c5c9ce',
  dark: '#2b2f36',
};

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(c: HTMLCanvasElement, aniso: number, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Light speckle noise to break up flat colours. */
function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, rng: () => number, alpha: number, dark = true): void {
  for (let i = 0; i < count; i++) {
    const v = dark ? 20 + rng() * 60 : 235 + rng() * 20;
    ctx.fillStyle = `rgba(${v},${v},${v + 4},${alpha * rng()})`;
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
  }
}

function concreteTexture(aniso: number): THREE.CanvasTexture {
  const S = 512; const [c, g] = canvas(S, S); const rng = mulberry(7);
  g.fillStyle = PALETTE.concrete; g.fillRect(0, 0, S, S);
  // soft stains
  for (let i = 0; i < 26; i++) {
    const x = rng() * S, y = rng() * S, r = 40 + rng() * 110;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(170,176,184,${0.05 + rng() * 0.07})`); gr.addColorStop(1, 'rgba(170,176,184,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(g, S, S, 5000, rng, 0.18);
  speckle(g, S, S, 1500, rng, 0.25, false);
  // panel seams every 2 m (tile = 4 m)
  g.strokeStyle = 'rgba(150,156,164,0.75)'; g.lineWidth = 3;
  for (const p of [0, S / 2]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1;
  for (const p of [3, S / 2 + 3]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
  return toTexture(c, aniso);
}

function wallTexture(aniso: number): THREE.CanvasTexture {
  const S = 512; const [c, g] = canvas(S, S); const rng = mulberry(21);
  g.fillStyle = '#f6f6f7'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 3500, rng, 0.12);
  g.strokeStyle = 'rgba(160,166,174,0.8)'; g.lineWidth = 3;
  for (const p of [0, S / 2]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke(); }
  g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.stroke();
  g.strokeStyle = 'rgba(160,166,174,0.45)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
  return toTexture(c, aniso);
}

/**
 * Facade tile (4 m wide x 3.6 m tall). The top 8% is a plain slab band; the
 * background city samples that band for its roofs so they stay plain.
 */
function facadeTexture(aniso: number, glass: boolean): THREE.CanvasTexture {
  const W = 256, H = 256; const [c, g] = canvas(W, H); const rng = mulberry(glass ? 5 : 9);
  const slab = Math.round(H * 0.08);
  if (glass) {
    g.fillStyle = '#7fa6cc'; g.fillRect(0, 0, W, H);
    // 2 x 1 panes, each with a vertical sky gradient and a random tint
    for (let i = 0; i < 2; i++) {
      const x0 = i * (W / 2) + 3, x1 = (i + 1) * (W / 2) - 3;
      const gr = g.createLinearGradient(0, slab, 0, H);
      const k = rng() * 18;
      gr.addColorStop(0, `rgb(${150 + k},${196 + k * 0.6},${236})`);
      gr.addColorStop(0.5, `rgb(${96 + k},${148 + k * 0.6},${208})`);
      gr.addColorStop(1, `rgb(${60 + k},${108 + k * 0.5},${170})`);
      g.fillStyle = gr; g.fillRect(x0, slab + 3, x1 - x0, H - slab - 6);
      // diagonal reflection streak
      g.fillStyle = 'rgba(255,255,255,0.13)';
      g.beginPath(); g.moveTo(x0, H - 6); g.lineTo(x0 + 40, slab + 3); g.lineTo(x0 + 62, slab + 3); g.lineTo(x0 + 22, H - 6); g.fill();
    }
    g.fillStyle = '#e9eef3'; g.fillRect(0, 0, W, slab); // slab band
    g.fillStyle = '#b8c2cc'; g.fillRect(0, slab - 3, W, 3);
    g.fillStyle = '#dfe6ec'; g.fillRect(W / 2 - 2, slab, 4, H - slab); g.fillRect(0, slab, 3, H - slab);
  } else {
    g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, W, H);
    speckle(g, W, H, 900, rng, 0.1);
    // ribbon window band
    const wy = slab + 28, wh = H - slab - 74;
    const gr = g.createLinearGradient(0, wy, 0, wy + wh);
    gr.addColorStop(0, '#9ebbd6'); gr.addColorStop(1, '#5d85ad');
    g.fillStyle = gr; g.fillRect(10, wy, W - 20, wh);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(10, wy + wh); g.lineTo(70, wy); g.lineTo(100, wy); g.lineTo(40, wy + wh); g.fill();
    g.fillStyle = '#e8ebee'; g.fillRect(W / 2 - 2, wy, 4, wh); g.fillRect(10, wy + wh, W - 20, 6);
    g.fillStyle = '#d6dadf'; g.fillRect(0, 0, W, slab);
  }
  return toTexture(c, aniso);
}

function grateTexture(aniso: number): THREE.CanvasTexture {
  const S = 256; const [c, g] = canvas(S, S); const rng = mulberry(33);
  g.fillStyle = '#20242a'; g.fillRect(0, 0, S, S);
  const n = 8, cell = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const gr = g.createRadialGradient(i * cell + cell / 2, j * cell + cell / 2, 1, i * cell + cell / 2, j * cell + cell / 2, cell * 0.6);
    gr.addColorStop(0, '#d7dce2'); gr.addColorStop(1, '#6e747c');
    g.fillStyle = gr; g.fillRect(i * cell + 3, j * cell + 3, cell - 6, cell - 6);
  }
  speckle(g, S, S, 1500, rng, 0.3);
  return toTexture(c, aniso);
}

function louverTexture(aniso: number, base: string, slit: string, rows: number): THREE.CanvasTexture {
  const S = 256; const [c, g] = canvas(S, S); const rng = mulberry(rows * 13);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 1200, rng, 0.1);
  const pad = S * 0.14, step = (S - pad * 2) / rows;
  for (let i = 0; i < rows; i++) {
    const y = pad + i * step + step * 0.25;
    g.fillStyle = slit; g.fillRect(pad, y, S - pad * 2, step * 0.38);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(pad, y + step * 0.38, S - pad * 2, 2);
  }
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 6; g.strokeRect(3, 3, S - 6, S - 6);
  return toTexture(c, aniso);
}

function redTexture(aniso: number): THREE.CanvasTexture {
  const S = 256; const [c, g] = canvas(S, S); const rng = mulberry(77);
  g.fillStyle = PALETTE.red; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 1200, rng, 0.12);
  g.strokeStyle = 'rgba(120,10,16,0.55)'; g.lineWidth = 4; g.strokeRect(2, 2, S - 4, S - 4);
  g.strokeStyle = 'rgba(255,140,140,0.25)'; g.lineWidth = 2; g.strokeRect(7, 7, S - 14, S - 14);
  return toTexture(c, aniso);
}

function ductTexture(aniso: number): THREE.CanvasTexture {
  const S = 256; const [c, g] = canvas(S, S); const rng = mulberry(91);
  g.fillStyle = '#e4e7ea'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 1500, rng, 0.14);
  g.strokeStyle = 'rgba(120,126,134,0.8)'; g.lineWidth = 3;
  for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * S / 3, 0); g.lineTo(i * S / 3, S); g.stroke(); }
  g.fillStyle = 'rgba(90,96,104,0.7)';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * S / 3 + 10, 18 + j * 72, 2.5, 0, 7); g.fill(); }
  return toTexture(c, aniso);
}

function doorTexture(aniso: number): THREE.CanvasTexture {
  const S = 256; const [c, g] = canvas(S, S);
  g.fillStyle = PALETTE.red; g.fillRect(0, 0, S, S);
  g.strokeStyle = PALETTE.redDark; g.lineWidth = 12; g.strokeRect(6, 6, S - 12, S - 12);
  g.fillStyle = '#2b2f36'; g.fillRect(S - 50, S / 2 - 6, 26, 12);
  return toTexture(c, aniso);
}

export interface MaterialSet {
  mats: Record<MatKey, THREE.Material>;
  /** world-space texture tile size per material: [u metres, v metres] */
  tiles: Record<MatKey, [number, number]>;
  /** textures shared with the city generator */
  facadeWhite: THREE.CanvasTexture;
  facadeGlass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  dispose(): void;
}

export function createMaterials(maxAniso: number): MaterialSet {
  const aniso = Math.min(8, maxAniso);
  const tConcrete = concreteTexture(aniso);
  const tWall = wallTexture(aniso);
  const tFacade = facadeTexture(aniso, false);
  const tGlass = facadeTexture(aniso, true);
  const tGrate = grateTexture(aniso);
  const tAc = louverTexture(aniso, '#e2e5e8', '#8b929a', 5);
  const tRed = redTexture(aniso);
  const tDuct = ductTexture(aniso);
  const tDoor = doorTexture(aniso);

  const mats: Record<MatKey, THREE.Material> = {
    concrete: new THREE.MeshStandardMaterial({ map: tConcrete, roughness: 0.92, metalness: 0 }),
    wall: new THREE.MeshStandardMaterial({ map: tWall, roughness: 0.9, metalness: 0 }),
    facade: new THREE.MeshStandardMaterial({ map: tFacade, roughness: 0.62, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({ map: tGlass, roughness: 0.1, metalness: 0.75, envMapIntensity: 1.3 }),
    red: new THREE.MeshStandardMaterial({ map: tRed, roughness: 0.55, metalness: 0.0, emissive: new THREE.Color('#3a0306'), emissiveIntensity: 0.6 }),
    ac: new THREE.MeshStandardMaterial({ map: tAc, roughness: 0.7, metalness: 0.1 }),
    duct: new THREE.MeshStandardMaterial({ map: tDuct, roughness: 0.6, metalness: 0.15 }),
    grate: new THREE.MeshStandardMaterial({ map: tGrate, roughness: 0.65, metalness: 0.35 }),
    trim: new THREE.MeshStandardMaterial({ color: '#d9dde1', roughness: 0.8, metalness: 0 }),
    rail: new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: 0.45, metalness: 0.25 }),
    door: new THREE.MeshStandardMaterial({ map: tDoor, roughness: 0.5, emissive: new THREE.Color('#3a0306'), emissiveIntensity: 0.5 }),
    mark: new THREE.MeshStandardMaterial({ color: PALETTE.red, roughness: 0.7, emissive: new THREE.Color('#5a0509'), emissiveIntensity: 0.7 }),
  };
  const tiles: Record<MatKey, [number, number]> = {
    concrete: [4, 4], wall: [4, 4], facade: [4, 3.6], glass: [4, 3.6], red: [2, 2], ac: [1.6, 1.6],
    duct: [3, 3], grate: [1, 1], trim: [4, 4], rail: [4, 4], door: [1.1, 2.1], mark: [4, 4],
  };
  const textures = [tConcrete, tWall, tFacade, tGlass, tGrate, tAc, tRed, tDuct, tDoor];
  return {
    mats, tiles,
    facadeWhite: tFacade, facadeGlass: tGlass, concrete: tConcrete,
    dispose() {
      Object.values(mats).forEach(m => m.dispose());
      textures.forEach(t => t.dispose());
    },
  };
}

/** Procedural tileable cloud noise used by the sky shader (r channel, 0..1). */
export function createCloudTexture(size = 256): THREE.DataTexture {
  const rng = mulberry(1234);
  const octaves = [4, 8, 16, 32, 64];
  const lattices = octaves.map(n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rng(); return a; });
  const data = new Uint8Array(size * size * 4);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0, amp = 0.5, norm = 0;
      for (let o = 0; o < octaves.length; o++) {
        const n = octaves[o], lat = lattices[o];
        const fx = (x / size) * n, fy = (y / size) * n;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = smooth(fx - ix), ty = smooth(fy - iy);
        const x0 = ix % n, x1 = (ix + 1) % n, y0 = iy % n, y1 = (iy + 1) % n;
        const a = lat[y0 * n + x0] * (1 - tx) + lat[y0 * n + x1] * tx;
        const b = lat[y1 * n + x0] * (1 - tx) + lat[y1 * n + x1] * tx;
        v += (a * (1 - ty) + b * ty) * amp; norm += amp; amp *= 0.5;
      }
      v /= norm;
      const i = (y * size + x) * 4;
      const byte = Math.max(0, Math.min(255, Math.round(v * 255)));
      data[i] = byte; data[i + 1] = byte; data[i + 2] = byte; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
