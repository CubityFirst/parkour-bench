import * as THREE from 'three';

/** Shared materials. Created once and reused by every mesh that needs them. */
export interface Materials {
  white: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  gray: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  cityWhite: THREE.MeshStandardMaterial;
  cityGlass: THREE.MeshStandardMaterial;
}

export function createMaterials(): Materials {
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf5f7f9, roughness: 0.75, metalness: 0 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc4cad2, roughness: 0.95 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe0202b, roughness: 0.45, emissive: 0x2a0205 }),
    gray: new THREE.MeshStandardMaterial({ color: 0x8e96a0, roughness: 0.7 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.6 }),
    cityWhite: new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.9 }),
    cityGlass: new THREE.MeshStandardMaterial({ color: 0x7fb2d9, roughness: 0.12, metalness: 0.35 }),
  };
}
