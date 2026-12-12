/**
 * Procedural materials and canvas-generated textures.
 *
 * Everything in the game is drawn with a handful of shared materials so the
 * renderer can batch aggressively; no external image or model files are used.
 */

import * as THREE from 'three';
import { mulberry32 } from '../core/MathUtils';

export type MaterialKey =
  | 'roof'        // bright white rooftop decking
  | 'wall'        // white building walls
  | 'trim'        // clean white parapet / railing stock
  | 'concrete'    // light grey structural concrete
  | 'darkMetal'   // grey machinery, vents, grates
  | 'grate'       // dark walkway grating
  | 'red'         // runner-vision red
  | 'redGlow'     // red that reads as self-lit (checkpoints / finish)
  | 'glass'       // blue-tinted reflective glazing
  | 'glassDark'   // darker window bands
  | 'accent'      // warm orange signage accents
  | 'rubber'      // dark soft detail (mats, seals)
  | 'redPaint'    // matte red deck paint (route markings)
  | 'redVeil'     // translucent red light curtain (finish gate)
  | 'facade'      // white office facade with ribbon windows
  | 'facadeGlass' // blue curtain-wall facade
  | 'street';     // asphalt far below

const canvasTexture = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  srgb = true,
): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** Fine speckled concrete with faint slab joints — used on every white surface. */
function makeConcreteTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx) => {
    const rnd = mulberry32(1337);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);

    // speckle
    const img = ctx.getImageData(0, 0, 256, 256);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = 238 + rnd() * 17;
      d[i] = n; d[i + 1] = n; d[i + 2] = n;
    }
    ctx.putImageData(img, 0, 0);

    // soft blotches so large flat areas are not perfectly uniform
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 14 + rnd() * 48;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.05;
      g.addColorStop(0, `rgba(205,212,222,${a})`);
      g.addColorStop(1, 'rgba(205,212,222,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // slab joints (one 4 m grid cell per tile)
    ctx.strokeStyle = 'rgba(176,185,196,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
  });
}

/** Dark industrial grating, like the walkway panels on real rooftops. */
function makeGrateTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#20242a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#464d57';
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillRect(x + 2, y + 2, 12, 12);
      }
    }
    ctx.fillStyle = '#121519';
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillRect(x + 4, y + 4, 8, 8);
      }
    }
  });
}

/** Office facade: blue glazing with mullions and slightly varied panes. */
function makeFacadeTexture(dark: boolean): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx) => {
    const rnd = mulberry32(dark ? 99 : 7);
    const base = dark ? '#243747' : '#9fc0dd';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    const cols = 8, rows = 8;
    const cw = 256 / cols, ch = 256 / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const t = rnd();
        const shade = dark
          ? 28 + t * 34
          : 150 + t * 72;
        const b = dark ? shade + 22 : Math.min(255, shade + 34);
        ctx.fillStyle = `rgb(${shade | 0},${(shade + 8) | 0},${b | 0})`;
        ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, ch - 3);
        // specular streak in the upper part of each pane
        ctx.fillStyle = `rgba(255,255,255,${dark ? 0.05 : 0.14})`;
        ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, (ch - 3) * 0.32);
      }
    }
    // mullions
    ctx.strokeStyle = dark ? 'rgba(220,230,240,0.20)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= cols; x++) {
      ctx.beginPath(); ctx.moveTo(x * cw, 0); ctx.lineTo(x * cw, 256); ctx.stroke();
    }
    for (let y = 0; y <= rows; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * ch); ctx.lineTo(256, y * ch); ctx.stroke();
    }
  });
}

/** White tower facade: pale concrete with dark ribbon windows (see skyline refs). */
function makeTowerTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 256, (ctx) => {
    const rnd = mulberry32(4242);
    ctx.fillStyle = '#f0f3f7';
    ctx.fillRect(0, 0, 128, 256);
    const rows = 16;
    const ch = 256 / rows;
    for (let y = 0; y < rows; y++) {
      // window band
      ctx.fillStyle = `rgba(90,112,134,${0.62 + rnd() * 0.2})`;
      ctx.fillRect(6, y * ch + ch * 0.28, 116, ch * 0.42);
      // slab edge highlight
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(0, y * ch + ch * 0.72, 128, ch * 0.1);
      // a few lit/odd panes
      for (let x = 0; x < 6; x++) {
        if (rnd() > 0.82) {
          ctx.fillStyle = `rgba(${180 + rnd() * 50 | 0},${200 + rnd() * 40 | 0},225,0.75)`;
          ctx.fillRect(8 + x * 19, y * ch + ch * 0.3, 16, ch * 0.38);
        }
      }
    }
  });
}

/** A simple noise map reused as a roughness breakup on large white surfaces. */
function makeRoughnessTexture(): THREE.CanvasTexture {
  return canvasTexture(
    128,
    128,
    (ctx) => {
      const rnd = mulberry32(555);
      const img = ctx.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = 170 + rnd() * 70;
        img.data[i] = n; img.data[i + 1] = n; img.data[i + 2] = n; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    false,
  );
}

export interface WorldTextures {
  concrete: THREE.CanvasTexture;
  grate: THREE.CanvasTexture;
  facade: THREE.CanvasTexture;
  facadeDark: THREE.CanvasTexture;
  tower: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
}

export class MaterialLibrary {
  readonly textures: WorldTextures;
  private readonly materials = new Map<MaterialKey, THREE.Material>();

  constructor() {
    this.textures = {
      concrete: makeConcreteTexture(),
      grate: makeGrateTexture(),
      facade: makeFacadeTexture(false),
      facadeDark: makeFacadeTexture(true),
      tower: makeTowerTexture(),
      rough: makeRoughnessTexture(),
    };

    const { concrete, grate, rough } = this.textures;

    this.materials.set('roof', new THREE.MeshStandardMaterial({
      color: 0xe4e9ef, map: concrete, roughnessMap: rough, roughness: 0.93, metalness: 0.0,
      envMapIntensity: 0.3,
    }));
    this.materials.set('wall', new THREE.MeshStandardMaterial({
      color: 0xeef2f6, map: concrete, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.32,
    }));
    this.materials.set('trim', new THREE.MeshStandardMaterial({
      color: 0xf2f5f8, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.42,
    }));
    this.materials.set('concrete', new THREE.MeshStandardMaterial({
      color: 0xaeb7c2, map: concrete, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.26,
    }));
    this.materials.set('darkMetal', new THREE.MeshStandardMaterial({
      color: 0x7f8894, roughness: 0.45, metalness: 0.72, envMapIntensity: 0.9,
    }));
    this.materials.set('grate', new THREE.MeshStandardMaterial({
      color: 0xffffff, map: grate, roughness: 0.75, metalness: 0.35, envMapIntensity: 0.5,
    }));
    this.materials.set('red', new THREE.MeshStandardMaterial({
      color: 0xd81b1b, roughness: 0.42, metalness: 0.05, emissive: 0x2a0404, emissiveIntensity: 1,
      envMapIntensity: 0.4,
    }));
    this.materials.set('redGlow', new THREE.MeshStandardMaterial({
      color: 0xff2b2b, roughness: 0.35, metalness: 0.0, emissive: 0xd01414, emissiveIntensity: 1.5,
      envMapIntensity: 0.4,
    }));
    this.materials.set('glass', new THREE.MeshStandardMaterial({
      color: 0x7fa9d2, roughness: 0.14, metalness: 0.9, envMapIntensity: 0.95,
    }));
    this.materials.set('glassDark', new THREE.MeshStandardMaterial({
      color: 0x415d79, roughness: 0.14, metalness: 0.85, envMapIntensity: 1.1,
    }));
    this.materials.set('accent', new THREE.MeshStandardMaterial({
      color: 0xf3942a, roughness: 0.5, metalness: 0.0, envMapIntensity: 0.5,
    }));
    this.materials.set('rubber', new THREE.MeshStandardMaterial({
      color: 0x2a2f36, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.2,
    }));
    this.materials.set('redPaint', new THREE.MeshStandardMaterial({
      color: 0xc01818, roughness: 0.82, metalness: 0.0, envMapIntensity: 0.2,
    }));
    this.materials.set('redVeil', new THREE.MeshStandardMaterial({
      color: 0xff3a3a, emissive: 0xd81414, emissiveIntensity: 0.9, roughness: 0.5,
      transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.materials.set('facade', new THREE.MeshStandardMaterial({
      color: 0xe9eef4, map: this.textures.tower, roughness: 0.8, metalness: 0.06,
      envMapIntensity: 0.34,
    }));
    this.materials.set('facadeGlass', new THREE.MeshStandardMaterial({
      color: 0xaecbe6, map: this.textures.facade, roughness: 0.24, metalness: 0.7,
      envMapIntensity: 0.78,
    }));
    this.materials.set('street', new THREE.MeshStandardMaterial({
      color: 0x55606c, map: concrete, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.15,
    }));
  }

  get(key: MaterialKey): THREE.Material {
    const m = this.materials.get(key);
    if (!m) throw new Error(`Unknown material: ${key}`);
    return m;
  }

  /** Materials that should tile their map in world space (handled by the builder). */
  tiles(key: MaterialKey): number {
    switch (key) {
      case 'roof': return 4;
      case 'wall': return 4;
      case 'concrete': return 4;
      case 'grate': return 1.4;
      case 'facade': return 15;
      case 'facadeGlass': return 12;
      case 'street': return 14;
      default: return 0;
    }
  }

  dispose(): void {
    for (const m of this.materials.values()) m.dispose();
    for (const t of Object.values(this.textures)) t.dispose();
  }
}

/* -------------------------------------------------------------------------- */
/*  Sky                                                                        */
/* -------------------------------------------------------------------------- */

export interface SkyColors {
  zenith: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
}

export const SKY: SkyColors = {
  zenith: new THREE.Color(0x3c86d6),
  horizon: new THREE.Color(0xe7f2fb),
  fog: new THREE.Color(0xc2d9ee),
};

/**
 * Paints an equirectangular sky (gradient + soft cumulus + sun glow) onto a
 * canvas once at load. Used both as the scene background and, through PMREM,
 * as the environment map that gives the glass its blue reflections.
 */
export function makeSkyTexture(sunDir: THREE.Vector3): THREE.Texture {
  const W = 1024, H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // --- vertical gradient ---------------------------------------------------
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#0e59b4');
  grad.addColorStop(0.18, '#1d72cc');
  grad.addColorStop(0.34, '#4292db');
  grad.addColorStop(0.44, '#79b4e6');
  grad.addColorStop(0.485, '#b7d6ef');
  grad.addColorStop(0.5, '#d8e8f5');
  grad.addColorStop(0.56, '#bcd3e6');
  grad.addColorStop(1.0, '#90a7bb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // --- sun glow ------------------------------------------------------------
  // Matches three.js equirect sampling: u = atan2(z, x) / 2π + 0.5,
  // v = asin(y) / π + 0.5, with canvas row 0 at v = 1 (straight up).
  const sunU = (Math.atan2(sunDir.z, sunDir.x) / (Math.PI * 2) + 0.5 + 1) % 1;
  const sunX = sunU * W;
  const sunV = Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)) / Math.PI + 0.5;
  const sunY = (1 - sunV) * H;
  for (const [r, a] of [[200, 0.26], [108, 0.38], [52, 0.72]] as const) {
    const g = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, r);
    g.addColorStop(0, `rgba(255,253,245,${a})`);
    g.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sunX - r, sunY - r, r * 2, r * 2);
    // wrap-around copy so the glow is continuous across the seam
    ctx.fillRect(sunX - r - W, sunY - r, r * 2, r * 2);
    ctx.fillRect(sunX - r + W, sunY - r, r * 2, r * 2);
  }

  // --- clouds --------------------------------------------------------------
  const rnd = mulberry32(20260101);
  const puff = (x: number, y: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.55, `rgba(252,254,255,${alpha * 0.7})`);
    g.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const cloud = (cx: number, cy: number, scale: number, alpha: number) => {
    const lobes = 7 + (rnd() * 7) | 0;
    for (let i = 0; i < lobes; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * scale * 1.5;
      const r = scale * (0.42 + rnd() * 0.62);
      const x = cx + Math.cos(a) * d * 1.9;
      const y = cy + Math.sin(a) * d * 0.42;
      puff(x, y, r, alpha * (0.55 + rnd() * 0.45));
      if (x - r < 0) puff(x + W, y, r, alpha * 0.8);
      if (x + r > W) puff(x - W, y, r, alpha * 0.8);
    }
  };

  // High, thin cirrus well above the eyeline.
  for (let i = 0; i < 16; i++) {
    cloud(rnd() * W, H * (0.05 + rnd() * 0.17), 16 + rnd() * 24, 0.26 + rnd() * 0.2);
  }
  // Scattered cumulus — kept sparse so the horizon stays blue, not milky.
  for (let i = 0; i < 17; i++) {
    cloud(rnd() * W, H * (0.24 + rnd() * 0.16), 20 + rnd() * 34, 0.4 + rnd() * 0.34);
  }
  // A narrow band of aerial haze on the horizon line itself.
  const haze = ctx.createLinearGradient(0, H * 0.455, 0, H * 0.515);
  haze.addColorStop(0, 'rgba(226,238,248,0)');
  haze.addColorStop(1, 'rgba(226,238,248,0.72)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, H * 0.455, W, H * 0.062);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
