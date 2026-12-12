/**
 * Materials — a small shared palette of materials, reused everywhere so the
 * scene reads as one coherent world and the renderer keeps few programs.
 *
 * Aesthetic: bright white architecture, cool grey concrete, blue-tinted glass,
 * and a single saturated "runner red" used only for traversal cues.
 */

import * as THREE from 'three';

export const COLORS = {
  roofWhite: 0xeef2f6,
  concrete: 0xc2c8cf,
  concreteDark: 0x8d949c,
  trim: 0x5b636c,
  glass: 0x9fc0dd,
  glassDark: 0x6f93b4,
  red: 0xe8352b,
  redDeep: 0xb9281f,
  sky: 0xbdd9f0,
  ground: 0x9fb0bf,
};

export interface Palette {
  roof: THREE.MeshStandardMaterial;
  roofB: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  rail: THREE.MeshStandardMaterial;
}

export function createPalette(): Palette {
  const roof = new THREE.MeshStandardMaterial({
    color: COLORS.roofWhite,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Very slightly different white so adjacent roofs read as separate buildings.
  const roofB = new THREE.MeshStandardMaterial({
    color: 0xe4e9ef,
    roughness: 0.9,
    metalness: 0.02,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: COLORS.concrete,
    roughness: 0.95,
    metalness: 0.0,
  });

  const trim = new THREE.MeshStandardMaterial({
    color: COLORS.trim,
    roughness: 0.6,
    metalness: 0.3,
  });

  const glass = new THREE.MeshStandardMaterial({
    color: COLORS.glass,
    roughness: 0.18,
    metalness: 0.55,
    envMapIntensity: 1.1,
  });

  const red = new THREE.MeshStandardMaterial({
    color: COLORS.red,
    roughness: 0.45,
    metalness: 0.05,
    emissive: new THREE.Color(COLORS.red),
    emissiveIntensity: 0.12,
  });

  // Finish / key markers glow a bit more so they read from distance.
  const redGlow = new THREE.MeshStandardMaterial({
    color: COLORS.red,
    roughness: 0.4,
    metalness: 0.05,
    emissive: new THREE.Color(COLORS.red),
    emissiveIntensity: 0.55,
  });

  const metalDark = new THREE.MeshStandardMaterial({
    color: 0x3b4149,
    roughness: 0.5,
    metalness: 0.6,
  });

  const rail = new THREE.MeshStandardMaterial({
    color: 0xaeb6bf,
    roughness: 0.4,
    metalness: 0.7,
  });

  return { roof, roofB, concrete, trim, glass, red, redGlow, metalDark, rail };
}

/** Shared unit box geometry (1×1×1) — scaled per instance to avoid many buffers. */
export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

/**
 * Build a box mesh spanning an exact world AABB defined by min/max corners.
 * Returns a mesh positioned & scaled from the shared unit geometry.
 */
export function boxBetween(
  min: THREE.Vector3,
  max: THREE.Vector3,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX, material);
  mesh.scale.set(
    Math.max(0.001, max.x - min.x),
    Math.max(0.001, max.y - min.y),
    Math.max(0.001, max.z - min.z),
  );
  mesh.position.set((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2);
  return mesh;
}
