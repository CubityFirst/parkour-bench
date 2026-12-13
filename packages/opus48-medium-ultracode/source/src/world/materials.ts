import * as THREE from 'three';

/**
 * Shared materials and geometries. Reusing a small palette keeps draw calls and
 * GPU state changes low and gives the world a coherent Mirror's Edge look:
 * bright white architecture, blue-tinted glass, concrete greys and vivid red
 * "runner vision" accents.
 */
export const MAT = {
  roofWhite: new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.9, metalness: 0.0 }),
  roofEdge: new THREE.MeshStandardMaterial({ color: 0xe6eaee, roughness: 0.95 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xd2d8de, roughness: 0.92 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0xb6d8f4,
    roughness: 0.14,
    metalness: 0.45,
    envMapIntensity: 1.0,
  }),
  glassDark: new THREE.MeshStandardMaterial({ color: 0x7ba2c8, roughness: 0.2, metalness: 0.55 }),
  red: new THREE.MeshStandardMaterial({ color: 0xd8291b, roughness: 0.5, metalness: 0.0 }),
  redSign: new THREE.MeshStandardMaterial({ color: 0xe8381f, emissive: 0x3a0a05, roughness: 0.6 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf07a1f, roughness: 0.6 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x33383f, roughness: 0.6, metalness: 0.4 }),
  grate: new THREE.MeshStandardMaterial({ color: 0x272b31, roughness: 0.7, metalness: 0.3 }),
  railing: new THREE.MeshStandardMaterial({ color: 0xbfc5cc, roughness: 0.5, metalness: 0.5 }),
} as const;

/** A unit box centred at origin, scaled per-mesh. */
export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

export function disposeSharedResources(): void {
  for (const m of Object.values(MAT)) m.dispose();
  UNIT_BOX.dispose();
}
