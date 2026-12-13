/**
 * Shared procedural materials for the level and the backdrop city.
 * Every texture is drawn on a canvas at start-up; nothing is downloaded.
 */
import * as THREE from 'three';

/** Small deterministic PRNG (mulberry32). Returns values in [0, 1). */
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

/** Keys of the merged static level batches. */
export type MatKey = 'roof' | 'white' | 'panel' | 'facade' | 'glass' | 'red' | 'metal' | 'dark';

/** World size (metres) covered by one repeat of each material's texture. */
export const MATERIAL_TILE: Record<MatKey, number> = {
  roof: 6,
  white: 4,
  panel: 3,
  facade: 8,
  glass: 6,
  red: 4,
  metal: 2,
  dark: 4,
};

/** Sky palette shared by the sky dome, fog and the reflection map. */
export const SKY_COLORS = {
  zenith: 0x2f86e6,
  horizon: 0xd3e6f6,
};

export interface LevelMaterials {
  batch: Record<MatKey, THREE.MeshStandardMaterial>;
  ground: THREE.MeshStandardMaterial;
  cityFacade: THREE.MeshStandardMaterial;
  cityGlass: THREE.MeshStandardMaterial;
  cityDetail: THREE.MeshStandardMaterial;
  envMap: THREE.Texture;
  dispose(): void;
}

interface Canvas2D {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

function makeCanvas(w: number, h: number): Canvas2D {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  return { canvas, ctx };
}

/** Fine light/dark speckle that reads as concrete grain. */
function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number, count: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const a = alpha * (0.4 + rng() * 0.6);
    ctx.fillStyle = rng() < 0.55 ? `rgba(0,0,0,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
    const s = 1 + rng() * 2.2;
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }
}

/** Large, very faint stains so big surfaces are not perfectly flat. */
function stains(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number, count: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = w * (0.08 + rng() * 0.2);
    // draw wrapped so the texture still tiles
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const g = ctx.createRadialGradient(x + ox * w, y + oy * h, 0, x + ox * w, y + oy * h, r);
        g.addColorStop(0, `rgba(90,100,110,${alpha.toFixed(3)})`);
        g.addColorStop(1, 'rgba(90,100,110,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }
}

function finishTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** White roof concrete: grain, faint stains, slab seams every 3 m (tile = 6 m). */
function roofTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(101);
  ctx.fillStyle = '#f3f3f0';
  ctx.fillRect(0, 0, S, S);
  stains(ctx, S, S, rng, 7, 0.035);
  speckle(ctx, S, S, rng, 9000, 0.05);
  ctx.fillStyle = 'rgba(40,50,60,0.13)';
  for (let i = 0; i < 2; i++) {
    ctx.fillRect(i * (S / 2), 0, 2, S);
    ctx.fillRect(0, i * (S / 2), S, 2);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 2; i++) {
    ctx.fillRect(i * (S / 2) + 2, 0, 1, S);
    ctx.fillRect(0, i * (S / 2) + 2, S, 1);
  }
  return finishTexture(canvas);
}

/** Plain painted white with barely visible grain. */
function whiteTexture(): THREE.CanvasTexture {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(202);
  ctx.fillStyle = '#f6f6f4';
  ctx.fillRect(0, 0, S, S);
  stains(ctx, S, S, rng, 4, 0.025);
  speckle(ctx, S, S, rng, 2500, 0.035);
  return finishTexture(canvas);
}

/** Light grey cladding panels with seams (tile = 3 m, panels 1.5 m). */
function panelTexture(): THREE.CanvasTexture {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(303);
  ctx.fillStyle = '#e2e6e9';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, rng, 2000, 0.03);
  ctx.fillStyle = 'rgba(30,40,50,0.18)';
  for (let i = 0; i < 2; i++) {
    ctx.fillRect(i * (S / 2), 0, 2, S);
    ctx.fillRect(0, i * (S / 2), S, 2);
  }
  return finishTexture(canvas);
}

/**
 * White facade with dark ribbon windows. One tile is two storeys tall and four
 * window bays wide. The bottom-left texel is plain wall on purpose: the
 * instanced city shader samples it for flat roofs.
 */
function facadeTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(404);
  ctx.fillStyle = '#f0f0ee';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, rng, 5000, 0.03);
  const floorH = S / 2;
  for (let f = 0; f < 2; f++) {
    const y0 = f * floorH + 58;
    const bandH = 122;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + bandH);
    g.addColorStop(0, '#2e4257');
    g.addColorStop(0.55, '#4d6c8a');
    g.addColorStop(1, '#7fa3c4');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, S, bandH);
    // individual panes get a slight brightness variation
    for (let b = 0; b < 8; b++) {
      const a = rng() * 0.16;
      ctx.fillStyle = rng() < 0.5 ? `rgba(255,255,255,${a.toFixed(3)})` : `rgba(0,10,25,${a.toFixed(3)})`;
      ctx.fillRect(b * (S / 8), y0, S / 8, bandH);
    }
    // mullions
    ctx.fillStyle = '#eef0f1';
    for (let b = 0; b < 8; b++) {
      const w = b % 2 === 0 ? 7 : 3;
      ctx.fillRect(b * (S / 8) + 30 - w / 2, y0, w, bandH);
    }
    // sill shadow and head highlight
    ctx.fillStyle = 'rgba(20,30,40,0.22)';
    ctx.fillRect(0, y0 + bandH, S, 4);
    ctx.fillStyle = 'rgba(20,30,40,0.12)';
    ctx.fillRect(0, y0 - 3, S, 3);
  }
  return finishTexture(canvas);
}

/** Curtain-wall glass: blue panes with a dark mullion grid (tile = 6 m). */
function glassTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(505);
  const cols = 4;
  const rows = 2;
  const pw = S / cols;
  const ph = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = rng();
      const R = Math.round(120 + v * 40);
      const G = Math.round(172 + v * 34);
      const B = Math.round(226 + v * 24);
      const g = ctx.createLinearGradient(0, r * ph, 0, (r + 1) * ph);
      g.addColorStop(0, `rgb(${R - 22},${G - 20},${B - 10})`);
      g.addColorStop(1, `rgb(${R + 14},${G + 12},${Math.min(255, B + 6)})`);
      ctx.fillStyle = g;
      ctx.fillRect(c * pw, r * ph, pw, ph);
    }
  }
  ctx.fillStyle = '#24405f';
  for (let c = 0; c < cols; c++) ctx.fillRect(c * pw, 0, 5, S);
  for (let r = 0; r < rows; r++) ctx.fillRect(0, r * ph, S, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let c = 0; c < cols; c++) ctx.fillRect(c * pw + 5, 0, 1, S);
  return finishTexture(canvas);
}

function redTexture(): THREE.CanvasTexture {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(606);
  ctx.fillStyle = '#e8281c';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, rng, 700, 0.05);
  return finishTexture(canvas);
}

/** Galvanised sheet metal with fine horizontal louvre lines (tile = 2 m). */
function metalTexture(): THREE.CanvasTexture {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(707);
  ctx.fillStyle = '#c0c6cb';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, rng, 600, 0.04);
  for (let y = 0; y < S; y += 8) {
    ctx.fillStyle = 'rgba(20,28,36,0.16)';
    ctx.fillRect(0, y, S, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, y + 2, S, 1);
  }
  return finishTexture(canvas);
}

/** Street grid far below: one tile is one 40 m city block. */
function groundTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(808);
  ctx.fillStyle = '#59636c';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, rng, 3000, 0.05);
  const inset = 70; // street half-width ~5.5 m
  ctx.fillStyle = '#b4bbc0';
  ctx.fillRect(inset, inset, S - inset * 2, S - inset * 2);
  ctx.fillStyle = '#c9cfd3';
  ctx.fillRect(inset + 14, inset + 14, S - inset * 2 - 28, S - inset * 2 - 28);
  // lane dashes along the tile borders (street centre lines)
  ctx.fillStyle = 'rgba(240,240,235,0.6)';
  for (let i = 0; i < S; i += 40) {
    ctx.fillRect(i, 0, 20, 3);
    ctx.fillRect(i, S - 3, 20, 3);
    ctx.fillRect(0, i, 3, 20);
    ctx.fillRect(S - 3, i, 3, 20);
  }
  return finishTexture(canvas);
}

/**
 * Equirectangular gradient sky used as the reflection map for glass. three
 * converts it to a prefiltered cube map on first use.
 */
function environmentTexture(sunDir: THREE.Vector3): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(909);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a78d8');
  g.addColorStop(0.3, '#5fa3ea');
  g.addColorStop(0.47, '#cfe4f6');
  g.addColorStop(0.5, '#e6f0f8');
  g.addColorStop(0.53, '#d9dfe3');
  g.addColorStop(0.75, '#b9c1c7');
  g.addColorStop(1, '#8f999f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft clouds in the upper half
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const y = 20 + rng() * 85;
    const rx = 18 + rng() * 40;
    for (let ox = -1; ox <= 1; ox++) {
      const cg = ctx.createRadialGradient(x + ox * W, y, 0, x + ox * W, y, rx);
      cg.addColorStop(0, 'rgba(255,255,255,0.55)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.save();
      ctx.translate(0, y);
      ctx.scale(1, 0.4);
      ctx.translate(0, -y);
      ctx.fillRect(x + ox * W - rx, y - rx, rx * 2, rx * 2);
      ctx.restore();
    }
  }
  // sun glow, placed with three's equirect convention
  const u = Math.atan2(sunDir.z, sunDir.x) / (Math.PI * 2) + 0.5;
  const v = Math.asin(Math.max(-1, Math.min(1, sunDir.y))) / Math.PI + 0.5;
  const sx = u * W;
  const sy = (1 - v) * H;
  for (let ox = -1; ox <= 1; ox++) {
    const sg = ctx.createRadialGradient(sx + ox * W, sy, 0, sx + ox * W, sy, 46);
    sg.addColorStop(0, 'rgba(255,255,250,1)');
    sg.addColorStop(0.15, 'rgba(255,250,235,0.9)');
    sg.addColorStop(1, 'rgba(255,245,225,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Instanced buildings are unit boxes scaled per instance, which would stretch
 * the window texture. This patch rebuilds the map UVs from the instance scale
 * so windows keep a constant world size, and gives flat roofs a plain texel.
 */
function patchInstancedFacadeUv(material: THREE.MeshStandardMaterial, tileMetres: number): void {
  const tile = tileMetres.toFixed(2);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#if defined( USE_INSTANCING ) && defined( USE_MAP )
	{
		vec3 iScale = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
		vec2 faceSize = abs( normal.x ) > 0.5 ? iScale.zy : iScale.xy;
		vMapUv = abs( normal.y ) > 0.5 ? vec2( 0.004, 0.004 ) : uv * faceSize / ${tile};
	}
#endif`,
    );
  };
  material.customProgramCacheKey = () => `instanced-facade-uv-${tile}`;
}

export function createLevelMaterials(sunDir: THREE.Vector3): LevelMaterials {
  const texRoof = roofTexture();
  const texWhite = whiteTexture();
  const texPanel = panelTexture();
  const texFacade = facadeTexture();
  const texGlass = glassTexture();
  const texRed = redTexture();
  const texMetal = metalTexture();
  const texGround = groundTexture();
  const envMap = environmentTexture(sunDir);
  texGround.repeat.set(100, 100);

  const std = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...params });

  const batch: Record<MatKey, THREE.MeshStandardMaterial> = {
    roof: std({ map: texRoof, roughness: 0.93 }),
    white: std({ map: texWhite, roughness: 0.88 }),
    panel: std({ map: texPanel, roughness: 0.8 }),
    facade: std({ map: texFacade, roughness: 0.82 }),
    glass: std({ map: texGlass, roughness: 0.12, metalness: 0.78, envMap, envMapIntensity: 1.15 }),
    red: std({ map: texRed, roughness: 0.55, emissive: 0x3a0400, emissiveIntensity: 0.35 }),
    metal: std({ map: texMetal, roughness: 0.55, metalness: 0.25 }),
    dark: std({ color: 0x2c3944, roughness: 0.35, metalness: 0.3, envMap, envMapIntensity: 0.6 }),
  };

  const ground = new THREE.MeshStandardMaterial({ map: texGround, roughness: 1, metalness: 0 });

  const cityFacade = new THREE.MeshStandardMaterial({ map: texFacade, roughness: 0.85, metalness: 0 });
  patchInstancedFacadeUv(cityFacade, 12);
  const cityGlass = new THREE.MeshStandardMaterial({
    map: texGlass, roughness: 0.16, metalness: 0.75, envMap, envMapIntensity: 1.1,
  });
  patchInstancedFacadeUv(cityGlass, 9);
  const cityDetail = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });

  const textures: THREE.Texture[] = [texRoof, texWhite, texPanel, texFacade, texGlass, texRed, texMetal, texGround, envMap];
  const materials: THREE.Material[] = [...Object.values(batch), ground, cityFacade, cityGlass, cityDetail];

  return {
    batch,
    ground,
    cityFacade,
    cityGlass,
    cityDetail,
    envMap,
    dispose(): void {
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
