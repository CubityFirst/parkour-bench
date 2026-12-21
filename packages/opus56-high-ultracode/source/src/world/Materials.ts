import * as THREE from 'three';
import { applyCityShading } from './SurfaceShader.ts';
import {
  asphaltTexture, concreteTexture, curtainWallTextures, distantFacadeTexture, grilleTexture,
  metalTexture, paintedWallTexture, panelTexture, roofTexture, windowTextures,
} from './SurfaceTextures.ts';

/** Every static surface in the game uses one of these shared materials. */
export type MaterialKey =
  | 'roof'      // walkable white roof membrane: panel seams, faint grime
  | 'white'     // painted white walls, parapets, slabs
  | 'panel'     // white wall cladding with visible joints, one storey per panel pair
  | 'concrete'  // light grey concrete
  | 'metal'     // pale galvanised metal: AC casings, ducts, rails
  | 'dark'      // dark grey: vents, grilles, fan wells, window frames
  | 'grille'    // louvred vent panel
  | 'red'       // route red, slightly glossy paint
  | 'orange'    // off-route accent
  | 'yellow'    // off-route accent
  | 'blue'      // off-route accent
  | 'glass'     // reflective blue curtain-wall glass with mullions
  | 'window'    // dark strip-window glass recessed between white floor slabs
  | 'asphalt'   // streets
  | 'marking'   // road paint, drawn on top of the asphalt without z-fighting
  | 'distantStrips' | 'distantGrid' | 'distantGlass' // flat façades for the skyline
  | 'contact';  // transparent black, for GeometryBatcher.contact()

export type MaterialSet = Record<MaterialKey, THREE.Material>;

export function createMaterials(options: { anisotropy?: number } = {}): MaterialSet {
  const anisotropy = options.anisotropy ?? 8;
  const surface = (
    parameters: THREE.MeshStandardMaterialParameters,
    shading: { macroVariation?: boolean; reflection?: number } = {},
  ) => applyCityShading(new THREE.MeshStandardMaterial({
    vertexColors: true,
    // Lit faces cast the shadow, so it starts right at the foot of thin walls.
    shadowSide: THREE.FrontSide,
    ...parameters,
  }), shading);

  // Glass sits only half a metre behind the slabs. Pushing it back by a few
  // depth-buffer steps keeps the two apart even on the horizon.
  const recessed = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 10 };

  const windows = windowTextures(anisotropy);
  const curtain = curtainWallTextures(anisotropy);

  return {
    roof: surface({ color: 0xf4f6f7, roughness: 0.92, map: roofTexture(anisotropy) }, { macroVariation: true }),
    white: surface({ color: 0xf1f4f6, roughness: 0.82, map: paintedWallTexture(anisotropy) }),
    panel: surface({ color: 0xf0f3f6, roughness: 0.7, map: panelTexture(anisotropy) }),
    concrete: surface({ color: 0xc6ccd1, roughness: 0.94, map: concreteTexture(anisotropy) }),
    metal: surface({ color: 0xdbe0e4, roughness: 0.46, metalness: 0.25, map: metalTexture(anisotropy) }),
    dark: surface({ color: 0x2b3138, roughness: 0.6 }),
    grille: surface({ color: 0xb4bdc6, roughness: 0.55, metalness: 0.15, map: grilleTexture(anisotropy) }),
    // Matt and barely reflective, or it turns pink when running towards the sun.
    red: surface({ color: 0xe3120f, roughness: 0.78 }, { reflection: 0.3 }),
    orange: surface({ color: 0xf07a10, roughness: 0.62 }),
    yellow: surface({ color: 0xf3bd22, roughness: 0.6 }),
    blue: surface({ color: 0x1857c8, roughness: 0.5 }),
    glass: surface({
      color: 0xcfdde8, map: curtain.map,
      roughnessMap: curtain.surface, metalnessMap: curtain.surface, roughness: 1, metalness: 1,
      normalMap: curtain.normal, ...recessed,
    }, { reflection: 1.5 }),
    window: surface({
      color: 0xffffff, map: windows.map,
      roughnessMap: windows.surface, metalnessMap: windows.surface, roughness: 1, metalness: 1, ...recessed,
    }, { reflection: 1.6 }),
    asphalt: surface({ color: 0x76818b, roughness: 0.95, map: asphaltTexture(anisotropy) }),
    marking: surface({
      color: 0xe8edf0, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
    }),
    distantStrips: surface({ color: 0xffffff, roughness: 0.75, map: distantFacadeTexture('strips', anisotropy) }),
    distantGrid: surface({ color: 0xffffff, roughness: 0.75, map: distantFacadeTexture('grid', anisotropy) }),
    distantGlass: surface({ color: 0xffffff, roughness: 0.22, metalness: 0.55, map: distantFacadeTexture('glass', anisotropy) }, { reflection: 1.8 }),
    contact: new THREE.MeshBasicMaterial({
      color: 0x0c1a2c, transparent: true, vertexColors: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }),
  };
}

/** Frees the textures and programs of a material set. */
export function disposeMaterials(materials: MaterialSet): void {
  for (const material of Object.values(materials)) {
    if (material instanceof THREE.MeshStandardMaterial) {
      for (const texture of [material.map, material.roughnessMap, material.normalMap]) texture?.dispose();
    }
    material.dispose();
  }
}
