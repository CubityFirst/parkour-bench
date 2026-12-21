import * as THREE from 'three';
import type { Surface } from '../world/Level.ts';
import {
  ductTexture,
  facadeTexture,
  facadeWarmTexture,
  glassTexture,
  grateTexture,
  plasterTexture,
  redPanelTexture,
  roofTexture,
} from './textures.ts';

export const RED = 0xe3170c;
export const ORANGE = 0xf8760a;

export interface SurfaceStyle {
  material: THREE.Material;
  /** World size of one texture repeat, in metres. */
  tileU: number;
  tileV: number;
}

export type Surfaces = Record<Surface, SurfaceStyle>;

/** One shared material per surface type, so the whole course batches well. */
export function createSurfaces(sky: THREE.CubeTexture): Surfaces {
  const matte = (options: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial =>
    new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
  const style = (material: THREE.Material, tileU: number, tileV = tileU): SurfaceStyle => ({
    material,
    tileU,
    tileV,
  });

  const facade = facadeTexture();
  const warm = facadeWarmTexture();
  const glass = glassTexture();
  const plaster = plasterTexture();

  return {
    roof: style(matte({ map: roofTexture() }), 6),
    white: style(matte({ map: plaster }), 3),
    facade: style(matte({ map: facade, envMap: sky, combine: THREE.MixOperation, reflectivity: 0.06 }), 3, 3.5),
    facadeWarm: style(matte({ map: warm, envMap: sky, combine: THREE.MixOperation, reflectivity: 0.05 }), 3.2, 3.4),
    glass: style(matte({ map: glass, envMap: sky, combine: THREE.MixOperation, reflectivity: 0.46 }), 3, 3.6),
    concrete: style(matte({ map: plaster, color: 0xbac3cf }), 3),
    red: style(matte({ color: RED, emissive: 0x5c0600 }), 3),
    redPanel: style(matte({ color: RED, map: redPanelTexture(), emissive: 0x6e0700 }), 2),
    orange: style(matte({ color: ORANGE, emissive: 0x2a1000 }), 3),
    duct: style(matte({ map: ductTexture() }), 2),
    dark: style(matte({ color: 0x465064 }), 3),
    grate: style(matte({ map: grateTexture() }), 1.2),
  };
}
