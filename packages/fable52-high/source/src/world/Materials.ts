import * as THREE from 'three';
import type { Mat } from './LevelData';

/** World-space size (metres) of one texture repeat: [horizontal, vertical]. */
export const TILE: Record<Mat, [number, number]> = {
  roof: [8, 8],
  concrete: [4, 4],
  facade: [4, 3.6],
  glass: [3, 3.6],
  red: [2, 2],
  metal: [1.6, 1.6],
  dark: [1, 1],
  white: [4, 4],
  panel: [1.25, 1.25],
};

export const PALETTE = {
  red: 0xe0121d,
  sky: 0x3f8fe6,
  haze: 0xd4e6f6,
  white: 0xf6f7f8,
};

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) => void;

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(w: number, h: number, seed: number, paint: Painter, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx, w, h, mulberry(seed));
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

/** Fine speckle so large white surfaces still read as a material up close. */
function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, count: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const shade = rand() < 0.5 ? 255 : 120;
    ctx.fillStyle = `rgba(${shade},${shade},${shade + 6},${rand() * alpha})`;
    const s = 1 + Math.floor(rand() * 2);
    ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), s, s);
  }
}

const paintRoof: Painter = (ctx, w, h, rand) => {
  ctx.fillStyle = '#f5f5f3';
  ctx.fillRect(0, 0, w, h);
  // Soft mottling
  for (let i = 0; i < 46; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 30 + rand() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rand() < 0.5 ? '255,255,255' : '206,208,210';
    g.addColorStop(0, `rgba(${tone},0.16)`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(ctx, w, h, rand, 9000, 0.13);
  // Membrane seams every 2 m (tile is 8 m)
  ctx.strokeStyle = 'rgba(150,158,168,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const p = (i * w) / 4 + 1;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,158,168,0.32)';
  for (let i = 0; i < 2; i++) {
    const p = (i * h) / 2 + 1;
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(w, p);
    ctx.stroke();
  }
};

const paintConcrete: Painter = (ctx, w, h, rand) => {
  ctx.fillStyle = '#f6f6f4';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 3600, 0.1);
  ctx.strokeStyle = 'rgba(160,166,176,0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w / 2, h);
  ctx.strokeRect(w / 2 + 1, 1, w / 2, h);
};

const paintFacade: Painter = (ctx, w, h, rand) => {
  // One 4 m x 3.6 m bay: white spandrel above a ribbon window.
  ctx.fillStyle = '#f2f3f5';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 1800, 0.08);
  const top = h * 0.36;
  const bottom = h * 0.86;
  const glass = ctx.createLinearGradient(0, top, 0, bottom);
  glass.addColorStop(0, '#31465e');
  glass.addColorStop(0.55, '#4b6a8c');
  glass.addColorStop(1, '#7fa2c4');
  ctx.fillStyle = glass;
  ctx.fillRect(0, top, w, bottom - top);
  // Individual panes get slightly different tones
  const panes = 4;
  for (let i = 0; i < panes; i++) {
    ctx.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '10,20,40'},${0.04 + rand() * 0.1})`;
    ctx.fillRect((i * w) / panes, top, w / panes, bottom - top);
  }
  ctx.fillStyle = '#e9ecef';
  for (let i = 0; i < panes; i++) ctx.fillRect((i * w) / panes - 2, top, 4, bottom - top);
  ctx.fillStyle = 'rgba(120,130,142,0.55)';
  ctx.fillRect(0, bottom, w, 3);
  ctx.fillRect(0, top - 3, w, 3);
  ctx.fillStyle = 'rgba(160,168,178,0.3)';
  ctx.fillRect(0, 0, 2, h);
};

const paintGlass: Painter = (ctx, w, h, rand) => {
  // 2 x 2 curtain-wall panels per tile.
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const x = (i * w) / 2;
      const y = (j * h) / 2;
      const g = ctx.createLinearGradient(0, y, 0, y + h / 2);
      const lift = Math.floor(rand() * 26);
      g.addColorStop(0, `rgb(${70 + lift},${128 + lift},${190 + lift})`);
      g.addColorStop(1, `rgb(${112 + lift},${170 + lift},${222 + lift})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w / 2, h / 2);
    }
  }
  ctx.fillStyle = 'rgba(236,244,252,0.95)';
  for (let i = 0; i < 2; i++) {
    ctx.fillRect((i * w) / 2 - 2, 0, 4, h);
    ctx.fillRect(0, (i * h) / 2 - 2, w, 4);
  }
  ctx.fillStyle = 'rgba(20,50,90,0.25)';
  for (let i = 0; i < 2; i++) ctx.fillRect(0, (i * h) / 2 + 2, w, 3);
};

const paintMetal: Painter = (ctx, w, h, rand) => {
  ctx.fillStyle = '#d9dde2';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 900, 0.08);
  // Louvres
  for (let y = 10; y < h - 6; y += 10) {
    ctx.fillStyle = 'rgba(96,104,116,0.42)';
    ctx.fillRect(8, y, w - 16, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(8, y + 3, w - 16, 2);
  }
  ctx.strokeStyle = 'rgba(120,128,140,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);
};

const paintDark: Painter = (ctx, w, h) => {
  ctx.fillStyle = '#2c3138';
  ctx.fillRect(0, 0, w, h);
  const cells = 6;
  const cw = w / cells;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      ctx.fillStyle = '#15181d';
      ctx.fillRect(i * cw + 3, j * cw + 3, cw - 6, cw - 6);
    }
  }
  ctx.fillStyle = 'rgba(190,198,208,0.2)';
  for (let i = 0; i <= cells; i++) {
    ctx.fillRect(i * cw - 1, 0, 1, h);
    ctx.fillRect(0, i * cw - 1, w, 1);
  }
};

const paintPanel: Painter = (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#24456e');
  g.addColorStop(1, '#3a6ea6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(226,238,250,0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(190,214,240,0.28)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i * w) / 4, 0);
    ctx.lineTo((i * w) / 4, h);
    ctx.moveTo(0, (i * h) / 4);
    ctx.lineTo(w, (i * h) / 4);
    ctx.stroke();
  }
};

const paintStreets: Painter = (ctx, w, h, rand) => {
  ctx.fillStyle = '#c3ccd6';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 2000, 0.08);
  // Roads along two edges of the block tile; pavement inside.
  const road = Math.round(w * 0.26);
  ctx.fillStyle = '#8f9aa8';
  ctx.fillRect(0, 0, road, h);
  ctx.fillRect(0, 0, w, road);
  ctx.fillStyle = 'rgba(245,248,252,0.85)';
  for (let y = road + 6; y < h; y += 22) ctx.fillRect(road / 2 - 1, y, 3, 11);
  for (let x = road + 6; x < w; x += 22) ctx.fillRect(x, road / 2 - 1, 11, 3);
};

export interface MaterialSet {
  byName: Record<Mat, THREE.Material>;
  decal: Record<Mat, THREE.Material>;
  streets: THREE.Material;
  dispose(): void;
}

export function createMaterials(maxAnisotropy: number): MaterialSet {
  const aniso = Math.min(8, maxAnisotropy);
  const textures: THREE.Texture[] = [];
  const tex = (w: number, h: number, seed: number, paint: Painter): THREE.CanvasTexture => {
    const t = canvasTexture(w, h, seed, paint, aniso);
    textures.push(t);
    return t;
  };

  const roof = new THREE.MeshStandardMaterial({ map: tex(512, 512, 11, paintRoof), roughness: 0.92, metalness: 0 });
  const concrete = new THREE.MeshStandardMaterial({ map: tex(256, 256, 23, paintConcrete), roughness: 0.9, metalness: 0 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f8f9, roughness: 0.82, metalness: 0 });
  const facade = new THREE.MeshStandardMaterial({ map: tex(256, 256, 37, paintFacade), roughness: 0.62, metalness: 0.05 });
  const glass = new THREE.MeshStandardMaterial({
    map: tex(256, 256, 41, paintGlass),
    roughness: 0.14,
    metalness: 0.55,
    envMapIntensity: 1.25,
  });
  const red = new THREE.MeshStandardMaterial({
    color: PALETTE.red,
    roughness: 0.52,
    metalness: 0.05,
    emissive: 0x7a0508,
    emissiveIntensity: 0.3,
  });
  const metal = new THREE.MeshStandardMaterial({ map: tex(128, 128, 53, paintMetal), roughness: 0.55, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ map: tex(128, 128, 61, paintDark), roughness: 0.75, metalness: 0.2 });
  const panel = new THREE.MeshStandardMaterial({
    map: tex(128, 128, 67, paintPanel),
    roughness: 0.2,
    metalness: 0.5,
    envMapIntensity: 1.1,
  });
  const streetTex = tex(256, 256, 71, paintStreets);
  const streets = new THREE.MeshLambertMaterial({ map: streetTex });

  const byName: Record<Mat, THREE.Material> = { roof, concrete, white, facade, glass, red, metal, dark, panel };
  const decal = {} as Record<Mat, THREE.Material>;
  for (const key of Object.keys(byName) as Mat[]) {
    const m = byName[key].clone();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
    decal[key] = m;
  }

  return {
    byName,
    decal,
    streets,
    dispose(): void {
      for (const t of textures) t.dispose();
      for (const key of Object.keys(byName) as Mat[]) {
        byName[key].dispose();
        decal[key].dispose();
      }
      streets.dispose();
    },
  };
}

/** Soft cloud puff used by the sky billboards. */
export function createCloudTexture(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const rand = mulberry(seed);
  if (ctx) {
    for (let i = 0; i < 26; i++) {
      const x = 40 + rand() * 176;
      const y = 62 + (rand() - 0.5) * 34;
      const r = 16 + rand() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.5)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.2)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export { mulberry };
