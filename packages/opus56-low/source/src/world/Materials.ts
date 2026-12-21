import { type Material, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Finish } from './Level';
import { facadeTextures, type FacadeStyle, panelTexture, roofTexture } from './Textures';

/** World metres covered by one texture repeat. */
export const TILE: Record<Finish, number> = {
  roof: 8, white: 4, grey: 4, dark: 4, red: 4, orange: 4, metal: 4, glass: 4, bands: 14, punched: 14, curtain: 14, fins: 14,
};

export const FACADES: FacadeStyle[] = ['bands', 'punched', 'curtain', 'fins'];

export function createMaterials(): Record<Finish, Material> {
  const panel = panelTexture();
  const std = (color: string, roughness: number, metalness = 0, map: MeshStandardMaterial['map'] = null) =>
    new MeshStandardMaterial({ color, roughness, metalness, map, vertexColors: true });
  const facade = (style: FacadeStyle) => {
    const { map, orm } = facadeTextures(style);
    return new MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: 1.25 });
  };
  return {
    roof: std('#ffffff', 0.88, 0, roofTexture()),
    white: std('#ffffff', 0.7, 0, panel),
    grey: std('#aeb9c5', 0.65),
    dark: std('#27303b', 0.55, 0.2),
    red: new MeshPhysicalMaterial({ color: '#e60d18', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, vertexColors: true }),
    orange: std('#f5821f', 0.6),
    metal: std('#d3dae1', 0.42, 0.35, panel),
    glass: std('#2f6288', 0.08, 0.7),
    bands: facade('bands'),
    punched: facade('punched'),
    curtain: facade('curtain'),
    fins: facade('fins'),
  };
}
