import * as THREE from "three";

/**
 * Shared materials for the Mirror's Edge-style palette. Keeping a single
 * instance of each keeps draw calls and memory down.
 */
export const MAT = {
  white: new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.92, metalness: 0.0 }),
  whiteDim: new THREE.MeshStandardMaterial({ color: 0xe4e8ee, roughness: 0.95 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb9bfc8, roughness: 0.96 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5, metalness: 0.6 }),
  red: new THREE.MeshStandardMaterial({ color: 0xe8352c, roughness: 0.55, metalness: 0.05 }),
  redDark: new THREE.MeshStandardMaterial({ color: 0xbe281f, roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x9fc6e8,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  }),
  glassDark: new THREE.MeshStandardMaterial({
    color: 0x6f94b8,
    roughness: 0.18,
    metalness: 0.4,
  }),
  rail: new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.4, metalness: 0.7 }),
  finish: new THREE.MeshStandardMaterial({
    color: 0xe8352c,
    emissive: 0x7a0f0a,
    emissiveIntensity: 0.4,
    roughness: 0.4,
  }),
};

export const BOX = new THREE.BoxGeometry(1, 1, 1);

export function disposeMaterials() {
  Object.values(MAT).forEach((m) => m.dispose());
  BOX.dispose();
}
