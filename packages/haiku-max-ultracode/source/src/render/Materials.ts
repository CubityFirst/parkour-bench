import * as THREE from 'three';
import type { MaterialKey } from '../world/LevelLayout.js';

/** Every material the level uses, keyed the same way as LevelLayout's MaterialKey. */
export type MaterialSet = Record<MaterialKey, THREE.MeshStandardMaterial>;

/** Metres covered by one repeat of a tiled texture. Meshes scale their UVs by this. */
export const TEXTURE_TILE_METRES: Record<MaterialKey, number> = {
  roof: 6,
  facade: 4,
  glass: 4,
  red: 1,
  steel: 1,
  decal: 1,
  finish: 1,
};

type Rgb = [number, number, number];

const TEXTURE_SIZE = 256;

/** Deterministic hash in [0, 1), so the procedural surfaces look the same on every load. */
function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Builds a repeating RGBA texture from a per-pixel painter. Uses DataTexture, so no canvas is needed. */
function paint(pixel: (x: number, y: number) => Rgb): THREE.DataTexture {
  const size = TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x, y);
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Off-white concrete with fine panel seams. */
function roofPixel(x: number, y: number): Rgb {
  const seam = x % 128 < 2 || y % 128 < 2;
  const grain = (hash(x, y) - 0.5) * 6;
  const v = seam ? 206 : 242 + grain;
  return [v, v + 2, v + 5];
}

/** White office facade with blue-grey window glazing on a 64 px grid. */
function facadePixel(x: number, y: number): Rgb {
  const cx = x % 64;
  const cy = y % 64;
  if (cx >= 10 && cx < 54 && cy >= 14 && cy < 46) return [124, 156, 176];
  const v = 244 + (hash(x, y) - 0.5) * 4;
  return [v, v + 1, v + 3];
}

/** Blue-tinted curtain wall with pale mullions and transoms. */
function glassPixel(x: number, y: number): Rgb {
  if (x % 32 < 2 || y % 64 < 3) return [222, 236, 244];
  const shade = 0.92 + 0.08 * (y / TEXTURE_SIZE);
  return [120 * shade, 182 * shade, 214 * shade];
}

export function createMaterials(maxAnisotropy: number): MaterialSet {
  const roofMap = paint(roofPixel);
  const facadeMap = paint(facadePixel);
  const glassMap = paint(glassPixel);
  for (const map of [roofMap, facadeMap, glassMap]) map.anisotropy = maxAnisotropy;

  return {
    roof: new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.9 }),
    facade: new THREE.MeshStandardMaterial({ map: facadeMap, roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ map: glassMap, roughness: 0.2, metalness: 0.1, envMapIntensity: 1.2 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe0171d, roughness: 0.5, emissive: 0x2a0303 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8c969f, roughness: 0.45, metalness: 0.3 }),
    decal: new THREE.MeshStandardMaterial({ color: 0xff2b2b, roughness: 0.4, emissive: 0x6a0707 }),
    finish: new THREE.MeshStandardMaterial({ color: 0xff3324, roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.4 }),
  };
}
