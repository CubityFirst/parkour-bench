/**
 * Procedural materials.
 *
 * Every texture in the game is painted into a <canvas> at load time — there are
 * no external image assets. Materials are cached and shared aggressively so the
 * whole city only needs a handful of GPU programs and textures.
 */

import * as THREE from 'three';
import { makeRng } from '../core/Util';

const texCache = new Map<string, THREE.Texture>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const disposables: { dispose(): void }[] = [];

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finish(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  disposables.push(t);
  return t;
}

function cached(key: string, build: () => THREE.Texture): THREE.Texture {
  let t = texCache.get(key);
  if (!t) {
    t = build();
    texCache.set(key, t);
  }
  return t;
}

/** Speckled, slightly blotchy concrete — the signature bright rooftop surface. */
export function concreteTexture(): THREE.Texture {
  return cached('concrete', () => {
    const [c, ctx] = canvas(512, 512);
    const rng = makeRng(1337);
    ctx.fillStyle = '#f6f7f7';
    ctx.fillRect(0, 0, 512, 512);

    // large soft stains
    for (let i = 0; i < 26; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 40 + rng() * 150;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.025 + rng() * 0.05;
      g.addColorStop(0, `rgba(188,196,204,${a})`);
      g.addColorStop(1, 'rgba(188,196,204,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // fine grain
    const img = ctx.getImageData(0, 0, 512, 512);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() - 0.5) * 13;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);

    // expansion joints, giving roofs a readable sense of scale
    ctx.strokeStyle = 'rgba(176,184,192,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, 512);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(512, i + 0.5);
      ctx.stroke();
    }
    return finish(c);
  });
}

/** Normal-ish bump map reused for concrete so sunlight catches the grain. */
export function concreteBump(): THREE.Texture {
  return cached('concreteBump', () => {
    const [c, ctx] = canvas(256, 256);
    const rng = makeRng(99);
    const img = ctx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + (rng() - 0.5) * 70;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return finish(c, false);
  });
}

/** White panelled office facade with recessed window bands. */
export function facadeTexture(): THREE.Texture {
  return cached('facade', () => {
    const [c, ctx] = canvas(256, 256);
    ctx.fillStyle = '#f2f4f6';
    ctx.fillRect(0, 0, 256, 256);
    // eight floor bands: pale spandrel, then a slim ribbon window
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = '#fbfcfd';
      ctx.fillRect(0, y, 256, 19);
      ctx.fillStyle = '#8ea4b8';
      ctx.fillRect(0, y + 20, 256, 10);
      const g = ctx.createLinearGradient(0, y + 20, 0, y + 30);
      g.addColorStop(0, 'rgba(216,234,250,0.75)');
      g.addColorStop(1, 'rgba(78,104,130,0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 20, 256, 10);
      // mullions
      ctx.fillStyle = '#eceff2';
      for (let x = 0; x < 256; x += 16) ctx.fillRect(x, y + 20, 3, 10);
      // slab shadow
      ctx.fillStyle = 'rgba(146,160,174,0.3)';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    return finish(c);
  });
}

/** Blue-tinted curtain-wall glass for the mirrored skyscrapers. */
export function glassTexture(): THREE.Texture {
  return cached('glass', () => {
    const [c, ctx] = canvas(256, 256);
    const rng = makeRng(7);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#cfe4f6');
    g.addColorStop(0.5, '#9dc3e0');
    g.addColorStop(1, '#b8d5ea');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        const v = rng();
        ctx.fillStyle = `rgba(${v > 0.78 ? '236,246,255' : '96,132,166'},${0.08 + v * 0.18})`;
        ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
    ctx.strokeStyle = 'rgba(236,244,250,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 256; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, 256);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(256, i + 0.5);
      ctx.stroke();
    }
    return finish(c);
  });
}

/** Dark industrial walkway grating (see the rooftop reference shot). */
export function gratingTexture(): THREE.Texture {
  return cached('grating', () => {
    const [c, ctx] = canvas(128, 128);
    ctx.fillStyle = '#2b2f33';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#4e555c';
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillRect(x + 2, y + 2, 12, 12);
      }
    }
    ctx.fillStyle = '#20242a';
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) ctx.fillRect(x + 5, y + 5, 6, 6);
    }
    return finish(c);
  });
}

/** Painted red metal with subtle wear — used on every "runner vision" object. */
export function redTexture(): THREE.Texture {
  return cached('red', () => {
    const [c, ctx] = canvas(128, 128);
    const rng = makeRng(424);
    ctx.fillStyle = '#e03a2c';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) {
      const x = rng() * 128;
      const y = rng() * 128;
      ctx.fillStyle = `rgba(${rng() > 0.5 ? '255,120,105' : '160,38,28'},${rng() * 0.18})`;
      ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 2);
    }
    return finish(c);
  });
}

/** Chevron arrow strip painted on the roof to point out the route. */
export function arrowTexture(): THREE.Texture {
  return cached('arrow', () => {
    const [c, ctx] = canvas(128, 256);
    ctx.clearRect(0, 0, 128, 256);
    ctx.fillStyle = '#e8382b';
    for (let i = 0; i < 3; i++) {
      const y = 20 + i * 76;
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(118, y + 48);
      ctx.lineTo(96, y + 48);
      ctx.lineTo(64, y + 20);
      ctx.lineTo(32, y + 48);
      ctx.lineTo(10, y + 48);
      ctx.closePath();
      ctx.fill();
    }
    const t = finish(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export type MatKind = 'roof' | 'facade' | 'glass' | 'red' | 'dark' | 'metal' | 'grating' | 'white';

/**
 * Shared standard material. `repeat` is quantised so a large city still only
 * produces a handful of material instances.
 */
export function getMaterial(kind: MatKind, repeatX = 1, repeatY = 1): THREE.MeshStandardMaterial {
  const rx = quantise(repeatX);
  const ry = quantise(repeatY);
  const key = `${kind}:${rx}:${ry}`;
  let m = matCache.get(key);
  if (m) return m;

  switch (kind) {
    case 'roof':
      m = new THREE.MeshStandardMaterial({
        map: tiled(concreteTexture(), rx, ry),
        bumpMap: tiled(concreteBump(), rx * 2, ry * 2),
        bumpScale: 0.35,
        color: 0xf2f4f6,
        roughness: 0.93,
        metalness: 0.0,
      });
      break;
    case 'facade':
      m = new THREE.MeshStandardMaterial({
        map: tiled(facadeTexture(), rx, ry),
        color: 0xeef1f4,
        roughness: 0.72,
        metalness: 0.05,
      });
      break;
    case 'glass':
      m = new THREE.MeshStandardMaterial({
        map: tiled(glassTexture(), rx, ry),
        color: 0xcfe2f0,
        roughness: 0.09,
        metalness: 0.82,
        envMapIntensity: 2.4,
      });
      break;
    case 'red':
      m = new THREE.MeshStandardMaterial({
        map: tiled(redTexture(), rx, ry),
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.08,
      });
      break;
    case 'dark':
      m = new THREE.MeshStandardMaterial({ color: 0x3a4049, roughness: 0.7, metalness: 0.2 });
      break;
    case 'metal':
      m = new THREE.MeshStandardMaterial({ color: 0xaeb5bc, roughness: 0.4, metalness: 0.7, envMapIntensity: 1.1 });
      break;
    case 'grating':
      m = new THREE.MeshStandardMaterial({
        map: tiled(gratingTexture(), rx, ry),
        color: 0xffffff,
        roughness: 0.6,
        metalness: 0.4,
      });
      break;
    case 'white':
    default:
      m = new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.85, metalness: 0.0 });
      break;
  }
  matCache.set(key, m);
  disposables.push(m);
  return m;
}

function quantise(r: number): number {
  if (r <= 0.6) return 0.5;
  if (r <= 1.5) return 1;
  if (r <= 3) return 2;
  if (r <= 6) return 4;
  if (r <= 12) return 8;
  if (r <= 24) return 16;
  return 32;
}

/** A texture clone with its own repeat (clones share the GPU upload). */
function tiled(base: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const key = `${base.uuid}:${rx}:${ry}`;
  return cached(key, () => {
    const t = base.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = base.wrapS;
    t.repeat.set(rx, ry);
    t.colorSpace = base.colorSpace;
    t.anisotropy = 8;
    disposables.push(t);
    return t;
  });
}

/** Unlit red used for route paint / finish markers so they stay vivid. */
let paintMat: THREE.MeshStandardMaterial | null = null;
export function getRoutePaint(): THREE.MeshStandardMaterial {
  if (!paintMat) {
    paintMat = new THREE.MeshStandardMaterial({
      map: redTexture(),
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    disposables.push(paintMat);
  }
  return paintMat;
}

let arrowMat: THREE.MeshBasicMaterial | null = null;
export function getArrowMaterial(): THREE.MeshBasicMaterial {
  if (!arrowMat) {
    arrowMat = new THREE.MeshBasicMaterial({
      map: arrowTexture(),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    disposables.push(arrowMat);
  }
  return arrowMat;
}

export function disposeMaterials(): void {
  for (const d of disposables) d.dispose();
  disposables.length = 0;
  texCache.clear();
  matCache.clear();
  paintMat = null;
  arrowMat = null;
}
