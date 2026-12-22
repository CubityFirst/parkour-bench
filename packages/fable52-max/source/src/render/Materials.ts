/**
 * One material per `MaterialId`. Everything is a standard PBR material lit by the sun
 * and the sky environment; vertex colours carry the baked tints and fake occlusion.
 */
import * as THREE from 'three';
import type { MaterialId } from '../world/LevelTypes.ts';
import { SURFACE } from './Palette.ts';
import type { TextureSet } from './Textures.ts';
import type { TileSizes } from './MeshBuilder.ts';
import type { DecalAtlas } from './DecalAtlas.ts';

export type MaterialSet = Record<MaterialId, THREE.MeshStandardMaterial>;

/** Texture tile sizes in metres (u, v). Facades: one tile is a bay wide and a floor (or two) high. */
export const TILE_SIZES: TileSizes = {
  roof: [4, 4],
  roofGray: [2, 2],
  wall: [4, 4],
  concrete: [4, 4],
  trim: [2, 2],
  glass: [6, 7.2],
  ribbon: [8, 3.6],
  grid: [8, 7.2],
  red: [2, 2],
  metal: [2, 2],
  dark: [2, 2],
  unit: [2, 2],
  solar: [1.2, 1.2],
  hedge: [1, 1],
  planter: [2, 2],
  yellow: [2, 2],
  grate: [2, 2],
  door: [2, 2],
};

export function createMaterials(tex: TextureSet): MaterialSet {
  const std = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ vertexColors: true, ...params });
  const flat = (color: number, roughness: number, metalness = 0): THREE.MeshStandardMaterial =>
    std({ map: tex.plain.map, color, roughness, metalness });
  const facade = (t: { map: THREE.Texture; orm?: THREE.Texture }, envMapIntensity: number): THREE.MeshStandardMaterial =>
    std({ map: t.map, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, envMapIntensity });

  const red = flat(SURFACE.red, 0.46);
  // A little self-illumination keeps the route colour saturated in shadow.
  red.emissive = new THREE.Color(SURFACE.red);
  red.emissiveIntensity = 0.16;
  const yellow = flat(SURFACE.yellow, 0.5);
  yellow.emissive = new THREE.Color(SURFACE.yellow);
  yellow.emissiveIntensity = 0.1;

  return {
    roof: std({ map: tex.roof.map, color: 0xffffff, roughness: 0.92 }),
    roofGray: flat(SURFACE.roofGray, 0.95),
    wall: std({ map: tex.wall.map, color: 0xffffff, roughness: 0.86 }),
    concrete: std({ map: tex.concrete.map, color: 0xd2d6d9, roughness: 0.93 }),
    trim: flat(SURFACE.trim, 0.6, 0.1),
    glass: facade(tex.glass, 1.15),
    ribbon: facade(tex.ribbon, 1.1),
    grid: facade(tex.grid, 1.1),
    red,
    metal: flat(SURFACE.metal, 0.36, 0.85),
    dark: flat(SURFACE.dark, 0.55, 0.45),
    unit: flat(SURFACE.unit, 0.55, 0.25),
    solar: std({ map: tex.solar.map, roughnessMap: tex.solar.orm, metalnessMap: tex.solar.orm, roughness: 1, metalness: 1 }),
    hedge: std({ map: tex.hedge.map, color: SURFACE.hedge, roughness: 1 }),
    planter: flat(SURFACE.planter, 0.9),
    yellow,
    grate: flat(SURFACE.dark, 0.5, 0.6),
    door: flat(SURFACE.door, 0.5, 0.3),
  };
}

/** Paint on roofs and walls: lit like the surface it sits on, never writes depth. */
export function createDecalMaterial(atlas: DecalAtlas): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: atlas.colorTexture,
    alphaMap: atlas.alphaTexture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    roughness: 0.82,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
  });
}
