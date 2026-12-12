/**
 * Materials - all textures are drawn procedurally on 2D canvases (no external assets) and shared by
 * every mesh in the game.
 */
import * as THREE from 'three';
import type { MatKey } from './LevelLayout';

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!];
}

function toTexture(c: HTMLCanvasElement, renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  return t;
}

/** Deterministic pseudo random so the look never changes between loads. */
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

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, rnd: () => number, dark: string, light: string) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = rnd() > 0.5 ? dark : light;
    const s = 1 + rnd() * 2.2;
    ctx.fillRect(rnd() * size, rnd() * size, s, s);
  }
}

/** White roof concrete with expansion joints and faint staining. */
function roofTexture(r?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = canvas(S);
  const rnd = mulberry32(11);
  ctx.fillStyle = '#eef1f4';
  ctx.fillRect(0, 0, S, S);
  // subtle large stains
  for (let i = 0; i < 14; i++) {
    const g = ctx.createRadialGradient(rnd() * S, rnd() * S, 4, rnd() * S, rnd() * S, 120);
    g.addColorStop(0, 'rgba(170,180,190,0.10)');
    g.addColorStop(1, 'rgba(170,180,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  speckle(ctx, S, 3500, rnd, 'rgba(120,130,140,0.12)', 'rgba(255,255,255,0.35)');
  // joints
  ctx.strokeStyle = 'rgba(150,160,172,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, S - 3, S - 3);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S);
  ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2);
  ctx.stroke();
  return toTexture(c, r);
}

/** White office facade: panel grid with dark ribbon windows. */
function facadeTexture(r?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = canvas(S);
  const rnd = mulberry32(23);
  ctx.fillStyle = '#f2f4f6';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, 1800, rnd, 'rgba(120,130,140,0.10)', 'rgba(255,255,255,0.3)');
  // two floors per tile, each with a ribbon window band
  for (let f = 0; f < 2; f++) {
    const y0 = f * 256 + 64, h = 120;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, '#6f93b3');
    g.addColorStop(0.55, '#3f5f7c');
    g.addColorStop(1, '#30495f');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, S, h);
    // mullions
    ctx.fillStyle = 'rgba(235,242,248,0.85)';
    for (let x = 0; x < S; x += 64) ctx.fillRect(x, y0, 4, h);
    // sill + lintel
    ctx.fillStyle = 'rgba(190,198,206,0.9)';
    ctx.fillRect(0, y0 + h, S, 8);
    ctx.fillStyle = 'rgba(205,212,220,0.9)';
    ctx.fillRect(0, y0 - 6, S, 6);
    // a few lit/blank panes for variety
    for (let x = 0; x < S; x += 64) {
      if (rnd() > 0.82) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 4, y0, 60, h); }
    }
  }
  ctx.strokeStyle = 'rgba(160,170,182,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, S, S);
  return toTexture(c, r);
}

/** Blue-tinted curtain wall glass. */
function glassTexture(r?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = canvas(S);
  const rnd = mulberry32(37);
  ctx.fillStyle = '#6aa4d6';
  ctx.fillRect(0, 0, S, S);
  const pane = 64;
  for (let y = 0; y < S; y += pane) {
    for (let x = 0; x < S; x += pane) {
      const g = ctx.createLinearGradient(x, y, x + pane, y + pane);
      const t = 0.5 + rnd() * 0.5;
      g.addColorStop(0, `rgba(${Math.round(70 + 60 * t)},${Math.round(130 + 70 * t)},${Math.round(185 + 55 * t)},1)`);
      g.addColorStop(1, `rgba(${Math.round(40 + 40 * t)},${Math.round(90 + 50 * t)},${Math.round(150 + 50 * t)},1)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, pane, pane);
      // reflected highlight streak
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath();
      ctx.moveTo(x + 8, y + pane - 4); ctx.lineTo(x + 30, y + 4); ctx.lineTo(x + 40, y + 4); ctx.lineTo(x + 18, y + pane - 4);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(225,238,248,0.9)';
  for (let i = 0; i < S; i += pane) { ctx.fillRect(i, 0, 3, S); ctx.fillRect(0, i, S, 3); }
  // spandrel (opaque floor band) every other row
  for (let y = pane - 14; y < S; y += pane * 2) {
    ctx.fillStyle = 'rgba(210,222,232,0.55)';
    ctx.fillRect(0, y, S, 14);
  }
  return toTexture(c, r);
}

/** Street / block ground, 36 m tile. Roads are the dark bands along the tile edge. */
export function groundTexture(r?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = canvas(S);
  const rnd = mulberry32(5);
  ctx.fillStyle = '#c3cbd2';
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, 2500, rnd, 'rgba(90,100,110,0.15)', 'rgba(255,255,255,0.25)');
  const road = S * (7 / 36);
  ctx.fillStyle = '#566069';
  ctx.fillRect(0, 0, road / 2, S); ctx.fillRect(S - road / 2, 0, road / 2, S);
  ctx.fillRect(0, 0, S, road / 2); ctx.fillRect(0, S - road / 2, S, road / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, 0, 3, S); ctx.fillRect(S - 3, 0, 3, S);
  ctx.fillRect(0, 0, S, 3); ctx.fillRect(0, S - 3, S, 3);
  return toTexture(c, r);
}

export function createMaterials(renderer?: THREE.WebGLRenderer): Record<MatKey, THREE.MeshStandardMaterial> {
  const roof = new THREE.MeshStandardMaterial({ map: roofTexture(renderer), roughness: 0.92, metalness: 0 });
  const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(renderer), roughness: 0.85, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({
    map: glassTexture(renderer), roughness: 0.12, metalness: 0.55, envMapIntensity: 1.6,
  });
  const red = new THREE.MeshStandardMaterial({ color: 0xe3231c, roughness: 0.55, metalness: 0.0, emissive: 0x3a0503 });
  const redDark = new THREE.MeshStandardMaterial({ color: 0xa8140f, roughness: 0.6, metalness: 0.0 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf6f7f9, roughness: 0.75, metalness: 0.0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.8, metalness: 0.2 });
  return { roof, facade, glass, red, redDark, trim, dark };
}
