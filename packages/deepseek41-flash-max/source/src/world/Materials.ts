import * as THREE from 'three';
import {
  createConcreteTexture,
  createGlassTexture,
  createGrilleTexture,
  createRedPanelTexture,
  createRoofTexture,
  createTowerTexture,
  createWindowTexture,
} from './Textures';

export interface GameMaterials {
  white: THREE.MeshStandardMaterial;
  whiteSoft: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshStandardMaterial;
  glassTower: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redDark: THREE.MeshStandardMaterial;
  redGlass: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  grille: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  whiteMetal: THREE.MeshStandardMaterial;
  towerWhite: THREE.MeshStandardMaterial;
  towerGrey: THREE.MeshStandardMaterial;
  towerGlass: THREE.MeshStandardMaterial;
}

export function createMaterials(): GameMaterials {
  const concreteMap = createConcreteTexture();
  const roofMap = createRoofTexture();
  const windowMap = createWindowTexture();
  const glassMap = createGlassTexture();
  const grilleMap = createGrilleTexture();
  const redMap = createRedPanelTexture();
  const towerMap = createTowerTexture();

  const white = new THREE.MeshStandardMaterial({
    color: 0xeef0ec,
    roughness: 0.8,
    metalness: 0.03,
    envMapIntensity: 0.45,
  });

  const whiteSoft = new THREE.MeshStandardMaterial({
    color: 0xe4e8e3,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xd8dcd7,
    map: concreteMap,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0xa5aba8,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.3,
  });

  const roof = new THREE.MeshStandardMaterial({
    color: 0xebede8,
    map: roofMap,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  const glass = new THREE.MeshStandardMaterial({
    color: 0x96bed2,
    map: windowMap,
    roughness: 0.14,
    metalness: 0.6,
    envMapIntensity: 1.4,
  });

  const glassDark = new THREE.MeshStandardMaterial({
    color: 0x6d92a6,
    map: windowMap,
    roughness: 0.16,
    metalness: 0.62,
    envMapIntensity: 1.2,
  });

  const glassTower = new THREE.MeshStandardMaterial({
    color: 0x83b0c8,
    map: glassMap,
    roughness: 0.1,
    metalness: 0.7,
    envMapIntensity: 1.5,
  });

  const red = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: redMap,
    roughness: 0.46,
    metalness: 0.12,
    envMapIntensity: 0.8,
  });

  const redDark = new THREE.MeshStandardMaterial({
    color: 0x8f1510,
    roughness: 0.58,
    metalness: 0.16,
    envMapIntensity: 0.6,
  });

  const redGlass = new THREE.MeshStandardMaterial({
    color: 0xd41d18,
    roughness: 0.26,
    metalness: 0.18,
    emissive: 0x3a0603,
    emissiveIntensity: 0.6,
    envMapIntensity: 1.1,
  });

  const metal = new THREE.MeshStandardMaterial({
    color: 0xbcc2c4,
    roughness: 0.4,
    metalness: 0.55,
    envMapIntensity: 0.9,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x3b4246,
    roughness: 0.5,
    metalness: 0.45,
    envMapIntensity: 0.7,
  });

  const grille = new THREE.MeshStandardMaterial({
    color: 0x7f888c,
    map: grilleMap,
    roughness: 0.62,
    metalness: 0.35,
    envMapIntensity: 0.6,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x24292c,
    roughness: 0.95,
    metalness: 0.0,
  });

  const whiteMetal = new THREE.MeshStandardMaterial({
    color: 0xe8eae7,
    roughness: 0.55,
    metalness: 0.25,
    envMapIntensity: 0.7,
  });

  const towerWhite = new THREE.MeshStandardMaterial({
    color: 0xdfe4e2,
    map: towerMap,
    roughness: 0.82,
    metalness: 0.06,
    envMapIntensity: 0.4,
  });

  const towerGrey = new THREE.MeshStandardMaterial({
    color: 0xaab4b8,
    map: towerMap,
    roughness: 0.78,
    metalness: 0.12,
    envMapIntensity: 0.45,
  });

  const towerGlass = new THREE.MeshStandardMaterial({
    color: 0x7da9c1,
    map: glassMap,
    roughness: 0.16,
    metalness: 0.66,
    envMapIntensity: 1.2,
  });

  return {
    white,
    whiteSoft,
    concrete,
    concreteDark,
    roof,
    glass,
    glassDark,
    glassTower,
    red,
    redDark,
    redGlass,
    metal,
    darkMetal,
    grille,
    rubber,
    whiteMetal,
    towerWhite,
    towerGrey,
    towerGlass,
  };
}

export function disposeMaterials(materials: GameMaterials): void {
  for (const material of Object.values(materials)) {
    material.map?.dispose();
    material.dispose();
  }
}
