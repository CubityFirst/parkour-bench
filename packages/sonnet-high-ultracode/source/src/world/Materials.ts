import * as THREE from 'three';
import type { MatKey } from './LevelLayout';

/** Tile size in metres of each material's texture (u = horizontal, v = vertical). */
export const TILE: Record<MatKey, [number, number]> = {
  roof: [4, 4],
  facade: [4, 3.6],
  glass: [4.4, 3.6],
  concrete: [3, 3],
  white: [3, 3],
  metal: [2, 2],
  dark: [1.2, 1.2],
  red: [2, 2],
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/** Add fine per-pixel grain so large flat surfaces never look like flat colour. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number): void {
  const rnd = mulberry32(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 1.05));
  }
  ctx.putImageData(img, 0, 0);
}

function blotches(ctx: CanvasRenderingContext2D, size: number, count: number, seed: number, rgb: string, maxAlpha: number): void {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 20 + rnd() * size * 0.25;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${(rnd() * maxAlpha).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    // Draw wrapped copies so the texture tiles seamlessly.
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.fillRect(x - r + ox, y - r + oy, r * 2, r * 2);
      }
    }
  }
}

function toTexture(canvas: HTMLCanvasElement, aniso: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

/** White rooftop membrane with panel seams and soft weathering. */
function roofCanvas(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#f1f3f5';
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, 26, 11, '150,165,185', 0.07);
  blotches(ctx, S, 14, 12, '255,255,255', 0.25);
  grain(ctx, S, S, 9, 5);
  // 2 m panels: seam + highlight on the lit side
  ctx.strokeStyle = 'rgba(160,172,188,0.55)';
  ctx.lineWidth = 3;
  for (const p of [0, S / 2]) {
    ctx.beginPath();
    ctx.moveTo(p + 1, 0);
    ctx.lineTo(p + 1, S);
    ctx.moveTo(0, p + 1);
    ctx.lineTo(S, p + 1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  for (const p of [0, S / 2]) {
    ctx.beginPath();
    ctx.moveTo(p + 4, 0);
    ctx.lineTo(p + 4, S);
    ctx.moveTo(0, p + 4);
    ctx.lineTo(S, p + 4);
    ctx.stroke();
  }
  return c;
}

/** Office slab: white concrete with a horizontal ribbon of blue-grey windows. */
function facadeCanvas(): HTMLCanvasElement {
  const W = 256;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#eceff2';
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 8, 21);
  // slab edge (top of the tile = floor line)
  ctx.fillStyle = '#f8fafb';
  ctx.fillRect(0, 0, W, 26);
  ctx.fillStyle = 'rgba(120,135,155,0.35)';
  ctx.fillRect(0, 26, W, 5);
  // window ribbon
  const y0 = 62;
  const y1 = 196;
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#9dbbd6');
  g.addColorStop(0.45, '#5f84a6');
  g.addColorStop(1, '#2f4963');
  ctx.fillStyle = g;
  ctx.fillRect(8, y0, W - 16, y1 - y0);
  // sky reflection streaks
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(30, y1);
  ctx.lineTo(80, y0);
  ctx.lineTo(112, y0);
  ctx.lineTo(62, y1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(150, y1);
  ctx.lineTo(196, y0);
  ctx.lineTo(214, y0);
  ctx.lineTo(168, y1);
  ctx.fill();
  // mullions
  ctx.fillStyle = '#f3f6f8';
  for (const x of [4, W / 2 - 3, W - 12]) ctx.fillRect(x, y0 - 2, 8, y1 - y0 + 4);
  // sill + shadow
  ctx.fillStyle = '#fbfcfd';
  ctx.fillRect(0, y1 + 2, W, 8);
  ctx.fillStyle = 'rgba(80,95,115,0.25)';
  ctx.fillRect(0, y1 + 10, W, 10);
  return c;
}

/** Reflective blue curtain wall: 2 panes per tile with white mullions. */
function glassCanvas(): HTMLCanvasElement {
  const W = 256;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7fb2e2');
  g.addColorStop(0.5, '#4d86bf');
  g.addColorStop(1, '#3a6ea6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 6, 33);
  // faint diagonal reflection bands
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(70, 0);
  ctx.lineTo(120, 0);
  ctx.lineTo(50, H);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(150, H);
  ctx.lineTo(220, 0);
  ctx.lineTo(250, 0);
  ctx.lineTo(180, H);
  ctx.fill();
  // spandrel (floor) band
  ctx.fillStyle = '#2f5681';
  ctx.fillRect(0, 0, W, 26);
  // mullions
  ctx.fillStyle = '#e8f0f8';
  for (const x of [0, W / 2 - 2.5]) ctx.fillRect(x, 0, 5, H);
  ctx.fillRect(0, 24, W, 4);
  return c;
}

function concreteCanvas(): HTMLCanvasElement {
  const S = 256;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#dcdfe2';
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, 16, 71, '120,128,138', 0.12);
  blotches(ctx, S, 10, 72, '255,255,255', 0.25);
  grain(ctx, S, S, 16, 9);
  ctx.strokeStyle = 'rgba(130,140,150,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(1, S);
  ctx.moveTo(0, 1);
  ctx.lineTo(S, 1);
  ctx.stroke();
  return c;
}

function whiteCanvas(): HTMLCanvasElement {
  const S = 128;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#f6f8f9';
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, 8, 91, '150,165,185', 0.05);
  grain(ctx, S, S, 7, 13);
  return c;
}

/** Dark perforated plate (fan grilles, grates). */
function darkCanvas(): HTMLCanvasElement {
  const S = 128;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#20252b';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#39414a';
  for (let y = 0; y < S; y += 16) {
    for (let x = 0; x < S; x += 16) ctx.fillRect(x + 2, y + 2, 12, 12);
  }
  ctx.fillStyle = 'rgba(190,205,225,0.35)';
  for (let y = 0; y < S; y += 16) {
    for (let x = 0; x < S; x += 16) ctx.fillRect(x + 5, y + 5, 6, 6);
  }
  return c;
}

function metalCanvas(): HTMLCanvasElement {
  const S = 128;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#d3d8de';
  ctx.fillRect(0, 0, S, S);
  grain(ctx, S, S, 12, 17);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = 0; x < S; x += 8) ctx.fillRect(x, 0, 1, S);
  return c;
}

function redCanvas(): HTMLCanvasElement {
  const S = 128;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#e0231a';
  ctx.fillRect(0, 0, S, S);
  grain(ctx, S, S, 10, 3);
  return c;
}

export interface LevelMaterials {
  byKey: Record<MatKey, THREE.MeshStandardMaterial>;
  dispose(): void;
}

export function createLevelMaterials(maxAnisotropy: number): LevelMaterials {
  const aniso = Math.min(8, maxAnisotropy);
  const textures: THREE.Texture[] = [];
  const tex = (c: HTMLCanvasElement) => {
    const t = toTexture(c, aniso);
    textures.push(t);
    return t;
  };

  const common = { vertexColors: true } as const;
  const byKey: Record<MatKey, THREE.MeshStandardMaterial> = {
    roof: new THREE.MeshStandardMaterial({ ...common, map: tex(roofCanvas()), roughness: 0.82, metalness: 0 }),
    facade: new THREE.MeshStandardMaterial({ ...common, map: tex(facadeCanvas()), roughness: 0.55, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({
      ...common,
      map: tex(glassCanvas()),
      roughness: 0.1,
      metalness: 0.55,
      envMapIntensity: 1.5,
    }),
    concrete: new THREE.MeshStandardMaterial({ ...common, map: tex(concreteCanvas()), roughness: 0.9, metalness: 0 }),
    white: new THREE.MeshStandardMaterial({ ...common, map: tex(whiteCanvas()), roughness: 0.75, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ ...common, map: tex(metalCanvas()), roughness: 0.45, metalness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ ...common, map: tex(darkCanvas()), roughness: 0.6, metalness: 0.3 }),
    red: new THREE.MeshStandardMaterial({
      ...common,
      map: tex(redCanvas()),
      roughness: 0.5,
      metalness: 0.05,
      emissive: new THREE.Color('#5c0702'),
      emissiveIntensity: 0.75,
    }),
  };

  return {
    byKey,
    dispose() {
      for (const m of Object.values(byKey)) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}

/** Streets-from-above texture for the far-below ground plane. 240 m per tile. */
export function createGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 1024;
  const [c, ctx] = makeCanvas(S);
  ctx.fillStyle = '#7d858f'; // asphalt
  ctx.fillRect(0, 0, S, S);
  const block = S / 4; // 60 m blocks
  const street = 62;
  const rnd = mulberry32(404);
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const x = bx * block + street / 2;
      const y = by * block + street / 2;
      const w = block - street;
      ctx.fillStyle = '#d9dde2';
      ctx.fillRect(x, y, w, w);
      // rooftop patches
      for (let i = 0; i < 5; i++) {
        const pw = 30 + rnd() * 70;
        const ph = 30 + rnd() * 70;
        const px = x + rnd() * (w - pw);
        const py = y + rnd() * (w - ph);
        const v = 215 + Math.floor(rnd() * 35);
        ctx.fillStyle = `rgb(${v - 8},${v - 3},${v})`;
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }
  // lane markings
  ctx.fillStyle = 'rgba(235,235,225,0.55)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(i * block - 2, 0, 4, S);
    ctx.fillRect(0, i * block - 2, S, 4);
  }
  grain(ctx, S, S, 10, 77);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, maxAnisotropy);
  return t;
}
