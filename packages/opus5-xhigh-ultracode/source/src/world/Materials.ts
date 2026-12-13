import {
  BoxGeometry,
  CanvasTexture,
  Color,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { PALETTE } from './Palette';

/**
 * Every texture in the game is drawn into a canvas at load time - no external
 * image files, no network requests. They are all small and tile seamlessly.
 */
function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finish(canvas: HTMLCanvasElement, repeat = 1): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = 8;
  return tex;
}

/** Deterministic noise so every launch looks identical. */
function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pale concrete with a faint aggregate speckle - the main rooftop surface. */
function concreteTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  const rnd = mulberry(7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = 200 + Math.floor(rnd() * 48);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},${0.14 + rnd() * 0.2})`;
    const s = rnd() < 0.9 ? 1 : 2;
    ctx.fillRect(rnd() * 256, rnd() * 256, s, s);
  }
  // Panel seams so large roofs do not read as one flat plane.
  ctx.strokeStyle = 'rgba(165,175,182,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, 256);
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(256, i + 0.5);
    ctx.stroke();
  }
  return finish(canvas);
}

/** Bright facade: pale piers with recessed window bands. */
function facadeTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  const rnd = mulberry(19);
  ctx.fillStyle = '#f0f3f5';
  ctx.fillRect(0, 0, 256, 256);
  const floors = 8;
  const cols = 8;
  const fh = 256 / floors;
  const cw = 256 / cols;
  for (let f = 0; f < floors; f++) {
    // Slab edge between floors.
    ctx.fillStyle = '#e2e7ea';
    ctx.fillRect(0, f * fh, 256, fh * 0.26);
    for (let c = 0; c < cols; c++) {
      const shade = 150 + Math.floor(rnd() * 55);
      ctx.fillStyle = `rgb(${shade - 28},${shade - 10},${shade + 12})`;
      ctx.fillRect(c * cw + cw * 0.16, f * fh + fh * 0.34, cw * 0.68, fh * 0.52);
    }
  }
  ctx.strokeStyle = 'rgba(120,135,148,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 255, 255);
  return finish(canvas);
}

/** Blue-tinted curtain wall for the glass towers. */
function glassTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  const rnd = mulberry(41);
  ctx.fillStyle = '#9dc2dc';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 10;
  const cols = 10;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = rnd();
      const base = t < 0.12 ? 232 : t < 0.3 ? 170 : 128;
      const v = base + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${Math.floor(v * 0.72)},${Math.floor(v * 0.88)},${Math.min(255, v + 18)})`;
      ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
  // Mullions.
  ctx.strokeStyle = 'rgba(236,243,248,0.75)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cw, 0);
    ctx.lineTo(i * cw, 256);
    ctx.stroke();
  }
  for (let i = 0; i <= rows; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * rh);
    ctx.lineTo(256, i * rh);
    ctx.stroke();
  }
  return finish(canvas);
}

/** Brushed metal with ribs, for AC units and ducts. */
function metalTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(150,160,168,0.55)' : 'rgba(205,212,218,0.45)';
    ctx.fillRect(0, i, 128, 2);
  }
  return finish(canvas);
}

export interface GameMaterials {
  roof: MeshStandardMaterial;
  facade: MeshStandardMaterial;
  glass: MeshStandardMaterial;
  red: MeshStandardMaterial;
  redDark: MeshStandardMaterial;
  metal: MeshStandardMaterial;
  dark: MeshStandardMaterial;
  decal: MeshStandardMaterial;
  white: MeshStandardMaterial;
  all(): MeshStandardMaterial[];
  textures: Texture[];
}

export function createMaterials(): GameMaterials {
  const concrete = concreteTexture();
  const facadeTex = facadeTexture();
  const glassTex = glassTexture();
  const metalTex = metalTexture();

  const roof = new MeshStandardMaterial({
    color: new Color(PALETTE.white),
    map: concrete,
    roughness: 0.93,
    metalness: 0.0,
  });
  const white = new MeshStandardMaterial({
    color: new Color(PALETTE.white),
    roughness: 0.88,
    metalness: 0.0,
  });
  const facade = new MeshStandardMaterial({
    color: new Color(0xffffff),
    map: facadeTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const glass = new MeshStandardMaterial({
    color: new Color(0xffffff),
    map: glassTex,
    roughness: 0.14,
    metalness: 0.62,
    envMapIntensity: 1.25,
  });
  const red = new MeshStandardMaterial({
    color: new Color(PALETTE.red),
    roughness: 0.42,
    metalness: 0.04,
  });
  const redDark = new MeshStandardMaterial({
    color: new Color(PALETTE.redDark),
    roughness: 0.5,
    metalness: 0.04,
  });
  const metal = new MeshStandardMaterial({
    color: new Color(PALETTE.grey),
    map: metalTex,
    roughness: 0.52,
    metalness: 0.38,
  });
  const dark = new MeshStandardMaterial({
    color: new Color(PALETTE.dark),
    roughness: 0.35,
    metalness: 0.45,
  });
  // Painted markings sit 2 cm proud of the roof; the polygon offset removes any
  // chance of z-fighting at a grazing angle.
  const decal = new MeshStandardMaterial({
    color: new Color(PALETTE.red),
    roughness: 0.55,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mats = { roof, facade, glass, red, redDark, metal, dark, decal, white };
  return {
    ...mats,
    all: () => Object.values(mats),
    textures: [concrete, facadeTex, glassTex, metalTex],
  };
}

/**
 * A unit box whose UVs are scaled so a texture tiles at a constant world size
 * on every face, regardless of how the box is stretched. This is what lets the
 * entire level be merged into a handful of draw calls while still showing
 * correctly-proportioned windows and panel seams.
 */
export function boxWithWorldUVs(w: number, h: number, d: number, tile: number): BoxGeometry {
  const geo = new BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z - four vertices each.
  const scales: Array<[number, number]> = [
    [d / tile, h / tile],
    [d / tile, h / tile],
    [w / tile, d / tile],
    [w / tile, d / tile],
    [w / tile, h / tile],
    [w / tile, h / tile],
  ];
  for (let face = 0; face < 6; face++) {
    const [sx, sy] = scales[face];
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i;
      uv.setXY(idx, uv.getX(idx) * sx, uv.getY(idx) * sy);
    }
  }
  uv.needsUpdate = true;
  return geo;
}
