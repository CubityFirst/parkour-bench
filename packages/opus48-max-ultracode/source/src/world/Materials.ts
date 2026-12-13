import * as THREE from 'three';
import { PALETTE, type ColorName } from '../core/constants';

/**
 * Shared, reusable procedural materials. All MeshStandardMaterials pick up
 * `scene.environment` (the baked sky PMREM) automatically for IBL + glass
 * reflections; we only tune `envMapIntensity` per material.
 *
 * Authored hexes are sRGB; THREE.ColorManagement converts them to linear.
 */
export class Materials {
  readonly whiteRoof: THREE.MeshStandardMaterial;
  readonly redRunner: THREE.MeshStandardMaterial;
  readonly blueGlass: THREE.MeshStandardMaterial;
  readonly grayConcrete: THREE.MeshStandardMaterial;
  readonly grayTrim: THREE.MeshStandardMaterial;
  readonly accentOrange: THREE.MeshStandardMaterial;
  readonly scaffold: THREE.MeshStandardMaterial;
  readonly blackGrate: THREE.MeshStandardMaterial;

  private readonly roughnessTex: THREE.Texture;
  private readonly grateAlpha: THREE.Texture;
  private readonly owned: THREE.Material[] = [];
  private readonly ownedTex: THREE.Texture[] = [];

  constructor() {
    this.roughnessTex = makeNoiseTexture(128, 0.5, 1.0);
    this.roughnessTex.wrapS = this.roughnessTex.wrapT = THREE.RepeatWrapping;
    this.roughnessTex.repeat.set(6, 6);
    this.ownedTex.push(this.roughnessTex);

    this.grateAlpha = makeGrateTexture(128);
    this.ownedTex.push(this.grateAlpha);

    this.whiteRoof = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.white,
        roughness: 0.82,
        metalness: 0,
        roughnessMap: this.roughnessTex,
        envMapIntensity: 0.4,
      }),
    );

    this.redRunner = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.red,
        roughness: 0.5,
        metalness: 0,
        emissive: new THREE.Color(PALETTE.redEmissive),
        emissiveIntensity: 0.2,
        envMapIntensity: 0.5,
      }),
    );

    this.blueGlass = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.glass,
        roughness: 0.08,
        metalness: 0.9,
        envMapIntensity: 1.0,
      }),
    );

    this.grayConcrete = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.grayConcrete,
        roughness: 0.92,
        metalness: 0,
        roughnessMap: this.roughnessTex,
        envMapIntensity: 0.3,
      }),
    );

    this.grayTrim = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.grayTrim,
        roughness: 0.9,
        metalness: 0,
        envMapIntensity: 0.3,
      }),
    );

    this.accentOrange = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.accentOrange,
        roughness: 0.55,
        metalness: 0,
        emissive: new THREE.Color(PALETTE.accentOrange),
        emissiveIntensity: 0.1,
        side: THREE.DoubleSide,
        envMapIntensity: 0.4,
      }),
    );

    this.scaffold = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.scaffold,
        roughness: 0.5,
        metalness: 0.8,
        envMapIntensity: 0.8,
      }),
    );

    this.blackGrate = this.own(
      new THREE.MeshStandardMaterial({
        color: PALETTE.blackGrate,
        roughness: 0.95,
        metalness: 0.1,
        alphaMap: this.grateAlpha,
        transparent: true,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        envMapIntensity: 0.2,
      }),
    );
  }

  /** Resolve a level box's colour name to a shared material. */
  byColorName(name: ColorName | string): THREE.MeshStandardMaterial {
    switch (name) {
      case 'white':
        return this.whiteRoof;
      case 'red':
        return this.redRunner;
      case 'blue':
        return this.blueGlass;
      case 'gray':
        return this.grayConcrete;
      case 'orange':
        return this.accentOrange;
      case 'scaffold':
        return this.scaffold;
      case 'black':
        return this.blackGrate;
      default:
        return this.grayConcrete;
    }
  }

  private own<T extends THREE.Material>(m: T): T {
    this.owned.push(m);
    return m;
  }

  dispose(): void {
    for (const m of this.owned) m.dispose();
    for (const t of this.ownedTex) t.dispose();
  }
}

/**
 * Tiny value-noise texture used as a roughnessMap so vast flat white/concrete
 * planes get a faint, non-repetitive micro-variation instead of looking CG-flat.
 * Linear (NoColorSpace) because it is data, not colour.
 */
function makeNoiseTexture(size: number, min: number, max: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  // Smoothed value noise via a few octaves of random dots + box blur-ish averaging.
  const base = new Float32Array(size * size);
  for (let i = 0; i < base.length; i++) base[i] = Math.random();
  const smooth = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const sx = (x + dx + size) % size;
          const sy = (y + dy + size) % size;
          sum += base[sy * size + sx];
          n++;
        }
      }
      smooth[y * size + x] = sum / n;
    }
  }
  for (let i = 0; i < smooth.length; i++) {
    const v = Math.round((min + (max - min) * smooth[i]) * 255);
    img.data[i * 4 + 0] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Grid alpha texture for see-through rubber roof mats (REF-2 foreground). */
function makeGrateTexture(size: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  const cells = 8;
  const cell = size / cells;
  const hole = cell * 0.62;
  const pad = (cell - hole) / 2;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillRect(x * cell + pad, y * cell + pad, hole, hole);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
