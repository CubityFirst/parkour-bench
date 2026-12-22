import {
  CanvasTexture,
  Color,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import type { Material, Texture } from 'three';
import { mulberry32 } from './CityGenerator';
import type { MatKey } from './LevelTypes';
import { Palette } from './Palette';

/** Metres covered by one texture tile, horizontally and vertically. */
export type TileSize = readonly [number, number];

export interface MaterialSet {
  materials: Record<MatKey, MeshStandardMaterial>;
  tiles: Record<MatKey, TileSize>;
  dispose(): void;
}

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) => void;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  return [canvas, ctx];
}

function texture(w: number, h: number, seed: number, paint: Paint, color = true, anisotropy = 8): CanvasTexture {
  const [canvas, ctx] = makeCanvas(w, h);
  paint(ctx, w, h, mulberry32(seed));
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Fine grain so large flat surfaces never look like blank polygons. */
function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, amount: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const v = rand() < 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${(rand() * amount).toFixed(3)})`;
    const s = rand() < 0.85 ? 1 : 2;
    ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), s, s);
  }
}

function hex(c: number): string {
  return `#${c.toString(16).padStart(6, '0')}`;
}

/**
 * Builds every material in the game from canvas-painted textures. Nothing is
 * downloaded. `tiles` tells the mesher how large one texture repeat is in
 * metres, so texel density stays even across the whole city.
 */
export function createMaterials(envMap: Texture | null, anisotropy: number): MaterialSet {
  const textures: Texture[] = [];
  const keep = <T extends Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const tex = (w: number, h: number, seed: number, paint: Paint, color = true): CanvasTexture =>
    keep(texture(w, h, seed, paint, color, anisotropy));

  // --- Roof deck: pale concrete slabs with thin joints -----------------------
  const roof = tex(512, 512, 11, (ctx, w, h, rand) => {
    ctx.fillStyle = '#eeece6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 30 + rand() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const tone = rand() < 0.5 ? '120,130,140' : '255,255,255';
      g.addColorStop(0, `rgba(${tone},0.05)`);
      g.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(ctx, w, h, rand, 0.05, 9000);
    ctx.strokeStyle = 'rgba(96,108,122,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      const p = (i * w) / 2;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 2; i++) {
      const p = (i * w) / 2 + 2;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
  });

  // --- Secondary roofs: cooler gravel, so the route roofs read as the brightest
  const roofAlt = tex(256, 256, 12, (ctx, w, h, rand) => {
    ctx.fillStyle = '#cdd3d6';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rand, 0.12, 12000);
    ctx.strokeStyle = 'rgba(70,84,98,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w, h);
  });

  // --- White facade: ribbon windows between pale spandrels -------------------
  const facadePaint =
    (spandrel: string, glassTop: string, glassBottom: string, mullion: string): Paint =>
    (ctx, w, h, rand) => {
      ctx.fillStyle = spandrel;
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, rand, 0.035, 2600);
      const y0 = Math.round(h * 0.2);
      const y1 = Math.round(h * 0.7);
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, glassTop);
      g.addColorStop(1, glassBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, w, y1 - y0);
      // A band of reflected sky near the top of each ribbon.
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(0, y0 + 3, w, Math.round((y1 - y0) * 0.22));
      ctx.fillStyle = mullion;
      for (let i = 0; i < 2; i++) ctx.fillRect(Math.round((i * w) / 2) - 2, y0, 4, y1 - y0);
      ctx.fillStyle = 'rgba(20,30,44,0.30)';
      ctx.fillRect(0, y1, w, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(0, y0 - 3, w, 3);
      ctx.fillStyle = 'rgba(60,72,88,0.16)';
      ctx.fillRect(0, h - 2, w, 2);
    };
  const facade = tex(256, 256, 21, facadePaint('#f2f0ea', '#243a50', '#5b86a0', '#e8e6e0'));
  const facadeDark = tex(256, 256, 22, facadePaint('#3b4758', '#152334', '#3f7f8a', '#2c3644'));

  // Roughness (green) and metalness (blue) for the facades: glossy glass, matt wall.
  const facadeSurface = tex(
    64,
    64,
    23,
    (ctx, w, h) => {
      ctx.fillStyle = 'rgb(0,224,0)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgb(0,28,96)';
      ctx.fillRect(0, Math.round(h * 0.2), w, Math.round(h * 0.5));
    },
    false,
  );

  // --- Curtain wall: teal glass panels in a fine mullion grid ----------------
  const glass = tex(512, 512, 31, (ctx, w, h, rand) => {
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = rand();
        const top = new Color(Palette.tealDeep).lerp(new Color(0x1d7480), k * 0.8);
        const bottom = new Color(0x2f9a97).lerp(new Color(0x63c4bf), k * 0.7);
        const g = ctx.createLinearGradient(0, r * ch, 0, (r + 1) * ch);
        g.addColorStop(0, `#${top.getHexString()}`);
        g.addColorStop(1, `#${bottom.getHexString()}`);
        ctx.fillStyle = g;
        ctx.fillRect(c * cw, r * ch, cw, ch);
      }
      // Opaque floor band at the bottom of every storey.
      ctx.fillStyle = 'rgba(12,44,54,0.72)';
      ctx.fillRect(0, (r + 1) * ch - ch * 0.17, w, ch * 0.17);
    }
    ctx.fillStyle = 'rgba(214,236,238,0.85)';
    for (let c = 0; c < cols; c++) ctx.fillRect(Math.round(c * cw) - 1, 0, 3, h);
    ctx.fillStyle = 'rgba(214,236,238,0.6)';
    for (let r = 0; r < rows; r++) ctx.fillRect(0, Math.round(r * ch) - 1, w, 2);
  });

  // --- Smooth white cladding panels -----------------------------------------
  const panel = tex(256, 256, 41, (ctx, w, h, rand) => {
    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rand, 0.025, 2200);
    ctx.strokeStyle = 'rgba(86,98,112,0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w, h / 2);
    ctx.strokeRect(0, h / 2, w, h / 2);
    ctx.fillStyle = 'rgba(86,98,112,0.3)';
    for (const [x, y] of [
      [10, 10],
      [w - 14, 10],
      [10, h / 2 - 14],
      [w - 14, h / 2 - 14],
      [10, h / 2 + 10],
      [w - 14, h / 2 + 10],
      [10, h - 14],
      [w - 14, h - 14],
    ]) {
      ctx.fillRect(x, y, 4, 4);
    }
  });

  // --- Cast concrete ---------------------------------------------------------
  const concrete = tex(256, 256, 51, (ctx, w, h, rand) => {
    ctx.fillStyle = hex(Palette.concrete);
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rand, 0.1, 9000);
    ctx.fillStyle = 'rgba(70,80,92,0.14)';
    ctx.fillRect(0, h - 3, w, 3);
  });

  // --- Louvred plant casing --------------------------------------------------
  const unit = tex(128, 128, 61, (ctx, w, h) => {
    ctx.fillStyle = '#c3cad0';
    ctx.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 6; y += 8) {
      ctx.fillStyle = 'rgba(40,52,66,0.42)';
      ctx.fillRect(8, y, w - 16, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(8, y + 3, w - 16, 1);
    }
    ctx.strokeStyle = 'rgba(40,52,66,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  });

  // --- Dark grille -----------------------------------------------------------
  const grille = tex(64, 64, 71, (ctx, w, h) => {
    ctx.fillStyle = '#1c2530';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#39485a';
    for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);
    for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
  });

  const std = (params: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial =>
    new MeshStandardMaterial({ vertexColors: true, ...params });

  const materials: Record<MatKey, MeshStandardMaterial> = {
    roof: std({ map: roof, roughness: 0.9, metalness: 0 }),
    roofAlt: std({ map: roofAlt, roughness: 0.95, metalness: 0 }),
    facade: std({
      map: facade,
      roughnessMap: facadeSurface,
      metalnessMap: facadeSurface,
      roughness: 1,
      metalness: 1,
      envMap,
      envMapIntensity: 0.9,
    }),
    facadeDark: std({
      map: facadeDark,
      roughnessMap: facadeSurface,
      metalnessMap: facadeSurface,
      roughness: 1,
      metalness: 1,
      envMap,
      envMapIntensity: 0.9,
    }),
    glass: std({ map: glass, roughness: 0.14, metalness: 0.55, envMap, envMapIntensity: 1.15 }),
    panel: std({ map: panel, roughness: 0.78, metalness: 0 }),
    concrete: std({ map: concrete, roughness: 0.95, metalness: 0 }),
    slate: std({ color: Palette.slate, roughness: 0.7, metalness: 0.1 }),
    unit: std({ map: unit, roughness: 0.6, metalness: 0.25, envMap, envMapIntensity: 0.35 }),
    grille: std({ map: grille, roughness: 0.8, metalness: 0.2 }),
    metal: std({ color: Palette.steel, roughness: 0.45, metalness: 0.6, envMap, envMapIntensity: 0.6 }),
    accent: std({
      color: Palette.accent,
      roughness: 0.5,
      metalness: 0,
      // A little self-illumination keeps the signal colour vivid in shadow.
      emissive: Palette.accent,
      emissiveIntensity: 0.22,
    }),
    skylight: std({ color: 0x2c6f7c, roughness: 0.08, metalness: 0.6, envMap, envMapIntensity: 1.3 }),
    dark: std({ color: Palette.ink, roughness: 0.6, metalness: 0.3 }),
  };

  const tiles: Record<MatKey, TileSize> = {
    roof: [4, 4],
    roofAlt: [6, 6],
    facade: [6.4, 3.6],
    facadeDark: [6.4, 3.6],
    glass: [12.8, 14.4],
    panel: [2.4, 2.4],
    concrete: [2, 2],
    slate: [1, 1],
    unit: [1, 1],
    grille: [0.5, 0.5],
    metal: [1, 1],
    accent: [1, 1],
    skylight: [1, 1],
    dark: [1, 1],
  };

  return {
    materials,
    tiles,
    dispose(): void {
      for (const t of textures) t.dispose();
      for (const m of Object.values(materials) as Material[]) m.dispose();
    },
  };
}

// -----------------------------------------------------------------------------
// Decal textures
// -----------------------------------------------------------------------------

/** Three stacked chevrons pointing towards the top of the texture. */
export function chevronTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 13;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';
  for (let i = 0; i < 3; i++) {
    const y = 104 - i * 34;
    ctx.globalAlpha = 1 - i * 0.22;
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(64, y - 30);
    ctx.lineTo(104, y);
    ctx.stroke();
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Checkpoint ring: a bold circle with a thin inner echo and four ticks. */
export function ringTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(128, 128, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillRect(-4, -84, 8, 22);
    ctx.restore();
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Soft-edged dark patch used as contact shading under rooftop objects. */
export function contactTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  ctx.filter = 'blur(7px)';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(15, 15, 34, 34);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** One atlas holding every painted roof label. Returns the UV rectangle per text. */
export function labelAtlas(texts: ReadonlyArray<string>): {
  texture: CanvasTexture;
  rects: Map<string, [number, number, number, number]>;
} {
  const cell = 128;
  const cols = 8;
  const rows = Math.max(1, Math.ceil(texts.length / cols));
  const [canvas, ctx] = makeCanvas(cols * cell, rows * cell);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 92px "Bahnschrift", "DIN Alternate", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  const rects = new Map<string, [number, number, number, number]>();
  texts.forEach((text, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    ctx.fillText(text, c * cell + cell / 2, r * cell + cell / 2 + 4, cell - 12);
    // A short rule under the number, like stencilled roof markings.
    ctx.fillRect(c * cell + 18, r * cell + cell - 16, cell - 36, 5);
    const u0 = (c * cell) / canvas.width;
    const u1 = ((c + 1) * cell) / canvas.width;
    // Canvas rows run top-down, texture V runs bottom-up.
    const v1 = 1 - (r * cell) / canvas.height;
    const v0 = 1 - ((r + 1) * cell) / canvas.height;
    rects.set(text, [u0, v0, u1, v1]);
  });
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return { texture: tex, rects };
}
