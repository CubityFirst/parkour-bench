import * as THREE from 'three';

/**
 * Shared materials and geometries for the whole game. Centralized so identical
 * surfaces (rooftops, red accents, glass) reuse the same GPU resources instead
 * of each level piece allocating its own.
 */
export class Materials {
  readonly roofWhite = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.85, metalness: 0.02 });
  readonly roofWhiteDark = new THREE.MeshStandardMaterial({ color: 0xd9dbe0, roughness: 0.9, metalness: 0.02 });
  readonly concrete = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, roughness: 0.95, metalness: 0.0 });
  readonly accentRed = new THREE.MeshStandardMaterial({ color: 0xd4291f, roughness: 0.55, metalness: 0.1 });
  readonly accentRedEmissive = new THREE.MeshStandardMaterial({
    color: 0xd4291f,
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0x7a0f0a,
    emissiveIntensity: 0.4,
  });
  readonly metalGray = new THREE.MeshStandardMaterial({ color: 0x8b8f98, roughness: 0.6, metalness: 0.6 });
  readonly metalDark = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.7 });
  readonly glass = new THREE.MeshPhysicalMaterial({
    color: 0x9fc9e8,
    roughness: 0.08,
    metalness: 0.2,
    transmission: 0.25,
    transparent: true,
    opacity: 0.75,
    reflectivity: 0.9,
    clearcoat: 0.6,
  });
  readonly glassDark = new THREE.MeshPhysicalMaterial({
    color: 0x6f9fc4,
    roughness: 0.12,
    metalness: 0.3,
    transmission: 0.1,
    transparent: true,
    opacity: 0.85,
    reflectivity: 0.85,
    clearcoat: 0.4,
  });
  readonly buildingBody = new THREE.MeshStandardMaterial({ color: 0xe7e9ec, roughness: 0.8, metalness: 0.05 });
  readonly rubberMat = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.95, metalness: 0.0 });
  readonly railingMetal = new THREE.MeshStandardMaterial({ color: 0xc8cbd1, roughness: 0.4, metalness: 0.7 });
  readonly finishGold = new THREE.MeshStandardMaterial({
    color: 0xd4291f,
    roughness: 0.3,
    metalness: 0.3,
    emissive: 0xaa1510,
    emissiveIntensity: 0.6,
  });

  readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  readonly unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 16);

  dispose(): void {
    for (const mat of [
      this.roofWhite,
      this.roofWhiteDark,
      this.concrete,
      this.accentRed,
      this.accentRedEmissive,
      this.metalGray,
      this.metalDark,
      this.glass,
      this.glassDark,
      this.buildingBody,
      this.rubberMat,
      this.railingMetal,
      this.finishGold,
    ]) {
      mat.dispose();
    }
    this.unitBox.dispose();
    this.unitCylinder.dispose();
  }
}
