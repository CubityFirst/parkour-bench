import * as THREE from 'three';

/**
 * A tiny shared palette + material library.
 *
 * Every mesh in the level reuses one of these instances, which keeps the
 * material count (and therefore shader program switches) in single digits.
 * Subtle surface noise is baked procedurally into a single shared canvas
 * texture rather than loaded from disk, so the build has zero assets.
 */
export const PALETTE = {
  white: 0xf4f6f7,
  offWhite: 0xe7ebee,
  concrete: 0xc9cfd4,
  darkGrey: 0x6c747c,
  ink: 0x2b3137,
  red: 0xe8192c,
  deepRed: 0xb3111f,
  glass: 0x9ec4de,
  sky: 0x9fd0ee,
  haze: 0xcfe4f2,
};

function noiseTexture(size: number, strength: number, base: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    // Mild value noise; low frequency blotches + fine grain.
    const x = i % size;
    const y = (i / size) | 0;
    const blotch =
      Math.sin(x * 0.045) * Math.cos(y * 0.037) * 0.5 +
      Math.sin((x + y) * 0.021) * 0.5;
    const grain = Math.random() - 0.5;
    const v = base + (blotch * 0.55 + grain * 0.45) * strength;
    const c = Math.max(0, Math.min(255, v * 255));
    img.data[i * 4 + 0] = c;
    img.data[i * 4 + 1] = c;
    img.data[i * 4 + 2] = c;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function gridTexture(size: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(120,132,142,0.5)';
  ctx.lineWidth = 2;
  const cells = 4;
  for (let i = 0; i <= cells; i++) {
    const p = (i / cells) * size;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Window-band texture for the facades of the surrounding city. */
function facadeTexture(size: number, dark: boolean): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = dark ? '#5b6670' : '#eef2f5';
  ctx.fillRect(0, 0, size, size);
  const rows = 16;
  const cols = 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 0.5 + Math.random() * 0.5;
      ctx.fillStyle = dark
        ? `rgba(28,38,48,${0.55 + shade * 0.35})`
        : `rgba(118,148,176,${0.3 + shade * 0.45})`;
      const x = (c + 0.18) * (size / cols);
      const y = (r + 0.28) * (size / rows);
      ctx.fillRect(x, y, (size / cols) * 0.64, (size / rows) * 0.44);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MaterialLibrary {
  readonly roof: THREE.MeshStandardMaterial;
  readonly wall: THREE.MeshStandardMaterial;
  readonly concrete: THREE.MeshStandardMaterial;
  readonly red: THREE.MeshStandardMaterial;
  readonly redMatte: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshStandardMaterial;
  readonly metal: THREE.MeshStandardMaterial;
  readonly dark: THREE.MeshStandardMaterial;
  readonly grate: THREE.MeshStandardMaterial;
  readonly facadeLight: THREE.MeshStandardMaterial;
  readonly facadeDark: THREE.MeshStandardMaterial;

  private textures: THREE.Texture[] = [];

  constructor() {
    const roofTex = noiseTexture(128, 0.1, 0.93);
    roofTex.repeat.set(6, 6);
    const wallTex = noiseTexture(128, 0.07, 0.97);
    wallTex.repeat.set(3, 3);
    const concreteTex = noiseTexture(128, 0.16, 0.8);
    concreteTex.repeat.set(4, 4);
    const grateTex = gridTexture(96);
    grateTex.repeat.set(3, 3);
    const litTex = facadeTexture(256, false);
    const darkTex = facadeTexture(256, true);
    this.textures.push(roofTex, wallTex, concreteTex, grateTex, litTex, darkTex);

    this.roof = new THREE.MeshStandardMaterial({
      color: PALETTE.white,
      map: roofTex,
      roughness: 0.93,
      metalness: 0.0,
    });
    this.wall = new THREE.MeshStandardMaterial({
      color: PALETTE.offWhite,
      map: wallTex,
      roughness: 0.82,
      metalness: 0.0,
    });
    this.concrete = new THREE.MeshStandardMaterial({
      color: PALETTE.concrete,
      map: concreteTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.red = new THREE.MeshStandardMaterial({
      color: PALETTE.red,
      roughness: 0.45,
      metalness: 0.05,
    });
    this.redMatte = new THREE.MeshStandardMaterial({
      color: PALETTE.deepRed,
      roughness: 0.78,
      metalness: 0.0,
    });
    this.glass = new THREE.MeshStandardMaterial({
      color: PALETTE.glass,
      roughness: 0.08,
      metalness: 0.78,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 1.3,
    });
    this.metal = new THREE.MeshStandardMaterial({
      color: 0xaeb7bf,
      roughness: 0.35,
      metalness: 0.8,
    });
    this.dark = new THREE.MeshStandardMaterial({
      color: PALETTE.ink,
      roughness: 0.7,
      metalness: 0.2,
    });
    this.grate = new THREE.MeshStandardMaterial({
      color: 0x3a4149,
      map: grateTex,
      roughness: 0.8,
      metalness: 0.3,
    });
    this.facadeLight = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: litTex,
      roughness: 0.6,
      metalness: 0.1,
    });
    this.facadeDark = new THREE.MeshStandardMaterial({
      color: 0xdfe9f1,
      map: darkTex,
      roughness: 0.25,
      metalness: 0.55,
    });
  }

  dispose(): void {
    for (const t of this.textures) t.dispose();
    const mats: THREE.Material[] = [
      this.roof,
      this.wall,
      this.concrete,
      this.red,
      this.redMatte,
      this.glass,
      this.metal,
      this.dark,
      this.grate,
      this.facadeLight,
      this.facadeDark,
    ];
    for (const m of mats) m.dispose();
  }
}
