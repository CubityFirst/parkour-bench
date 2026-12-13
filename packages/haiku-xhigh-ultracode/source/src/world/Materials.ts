import * as THREE from 'three';

export type MaterialKey = 'white' | 'roof' | 'red' | 'gray' | 'dark' | 'glass';
export type Materials = Record<MaterialKey, THREE.MeshStandardMaterial>;

/**
 * Shared procedural materials. Every level and city mesh reuses these, so the
 * whole scene needs only a handful of material state changes.
 */
export function createMaterials(): Materials {
  const concrete = makeConcreteTexture();
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.9, metalness: 0, map: concrete }),
    roof: new THREE.MeshStandardMaterial({ color: 0xe4e9ee, roughness: 0.94, metalness: 0, map: concrete }),
    red: new THREE.MeshStandardMaterial({ color: 0xd9222a, roughness: 0.5, metalness: 0.02, emissive: 0x2c0405 }),
    gray: new THREE.MeshStandardMaterial({ color: 0x9aa2ac, roughness: 0.8, metalness: 0.05 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3b4149, roughness: 0.7, metalness: 0.1 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x8dbcd8, roughness: 0.12, metalness: 0.3 }),
  };
}

/** Low-contrast speckle texture that reads as concrete without any external asset. */
function makeConcreteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1400; i++) {
      const v = 200 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${v},${v},${v},${0.18 + Math.random() * 0.25})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
