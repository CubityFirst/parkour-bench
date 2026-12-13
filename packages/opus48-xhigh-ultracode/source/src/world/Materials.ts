/* ============================================================================
   Materials — a small shared palette of MeshStandardMaterials plus a couple of
   procedural canvas textures. Sharing materials keeps draw calls and GPU memory
   low. Glass reflects a sky environment map for the bright blue look.
   ========================================================================== */

import * as THREE from 'three';
import type { MatKind } from './Level';

function gridTexture(
  size: number, cells: number, bg: string, line: string, lineWidth: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = line;
  ctx.lineWidth = lineWidth;
  const step = size / cells;
  for (let i = 0; i <= cells; i++) {
    const p = Math.round(i * step) + 0.5;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Faint concrete speckle for large white roofs so they are not dead flat. */
function concreteTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const g = 220 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgba(${g},${g + 2},${g + 6},0.35)`;
    ctx.fillRect(x, y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export class Materials {
  private cache = new Map<MatKind, THREE.Material>();
  readonly chevron: THREE.MeshBasicMaterial;
  readonly flag: THREE.MeshStandardMaterial;
  readonly flagRed: THREE.MeshStandardMaterial;
  readonly glow: THREE.MeshBasicMaterial;
  private disposables: Array<{ dispose(): void }> = [];

  constructor(private env: THREE.Texture | null) {
    const concrete = concreteTexture();
    const grate = gridTexture(128, 8, '#26292d', '#0d0e10', 3);
    grate.repeat.set(1, 1);
    this.disposables.push(concrete, grate);

    this.cache.set('roof', new THREE.MeshStandardMaterial({
      color: 0xffffff, map: concrete, roughness: 0.92, metalness: 0.0,
    }));
    this.cache.set('concrete', new THREE.MeshStandardMaterial({
      color: 0xd9dee4, roughness: 0.96, metalness: 0.0,
    }));
    this.cache.set('glass', new THREE.MeshStandardMaterial({
      color: 0x9ec6ea, roughness: 0.08, metalness: 0.9,
      envMap: env, envMapIntensity: 1.25,
    }));
    this.cache.set('red', new THREE.MeshStandardMaterial({
      color: 0xf02a1e, roughness: 0.42, metalness: 0.05, emissive: 0x2a0402, emissiveIntensity: 0.6,
    }));
    this.cache.set('metal', new THREE.MeshStandardMaterial({
      color: 0xc4ccd4, roughness: 0.34, metalness: 0.65, envMap: env, envMapIntensity: 0.6,
    }));
    this.cache.set('grate', new THREE.MeshStandardMaterial({
      color: 0x3a3f45, map: grate, roughness: 0.7, metalness: 0.3,
    }));
    this.cache.set('dark', new THREE.MeshStandardMaterial({
      color: 0x23262a, roughness: 0.8, metalness: 0.2,
    }));

    this.chevron = new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.92 });
    this.flag = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7, side: THREE.DoubleSide });
    this.flagRed = new THREE.MeshStandardMaterial({ color: 0xf02a1e, roughness: 0.6, side: THREE.DoubleSide });
    this.glow = new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.5 });

    for (const m of this.cache.values()) this.disposables.push(m);
    this.disposables.push(this.chevron, this.flag, this.flagRed, this.glow);
  }

  get(kind: MatKind): THREE.Material {
    return this.cache.get(kind) ?? this.cache.get('concrete')!;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
