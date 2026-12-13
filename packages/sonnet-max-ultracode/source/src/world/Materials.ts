/**
 * Shared material library: exactly one material per MaterialId (see src/types.ts), standard
 * three.js materials only (no custom GLSL), procedural canvas textures.
 *
 * Texture scale (world metres per repeat) is DEFAULT_TILE; level boxes may override it per box.
 * Lighting budget: see Atmosphere.ts (white roof ~1.0 sunlit, ~0.35 in shadow, before tone mapping).
 */
import * as THREE from 'three';
import type { MaterialId } from '../types';
import { PALETTE } from '../config';
import { canvasToTexture } from './gfxCanvas';
import type { PaintedMap } from './gfxTextures';
import { paintConcrete, paintDark, paintFacade, paintGlass, paintMetal, paintRed, paintRoof } from './gfxTextures';

/** Metres per texture repeat when a VisualBox does not give `tile`. */
export const DEFAULT_TILE: Readonly<Record<MaterialId, number>> = {
  roof: 6, //     2 x 2 slabs of 3 m
  concrete: 4,
  facade: 16, //  4 floors of 4 m, ribbon windows 0.95 .. 3.05 m above each floor
  glass: 12, //   4 floors of 3 m, 8 panels of 1.5 m
  red: 4,
  metal: 2,
  dark: 2,
  white: 2,
  redGlow: 2,
};

export interface MaterialLibrary {
  get(id: MaterialId): THREE.Material;
  dispose(): void;
}

export function createMaterials(renderer: THREE.WebGLRenderer, envMap: THREE.Texture | null): MaterialLibrary {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];
  const tex = (map: PaintedMap): { color: THREE.Texture; rough: THREE.Texture | null } => {
    const color = canvasToTexture(map.color, { anisotropy: aniso });
    textures.push(color);
    let rough: THREE.Texture | null = null;
    if (map.rough) {
      rough = canvasToTexture(map.rough, { srgb: false, anisotropy: aniso });
      textures.push(rough);
    }
    return { color, rough };
  };

  /**
   * Common set-up. With an explicit envMap the material's own envMapIntensity is used (so glass
   * can reflect more than concrete); without one the scene.environment is used.
   */
  const std = (name: string, p: THREE.MeshStandardMaterialParameters, envIntensity: number): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(p);
    m.name = name;
    if (envMap) {
      m.envMap = envMap;
      m.envMapIntensity = envIntensity;
    }
    // Boxes are merged and often have hidden faces removed (skipFaces): rendering FRONT faces into
    // the shadow map keeps open shells casting correctly (bias / normalBias handle the acne).
    m.shadowSide = THREE.FrontSide;
    return m;
  };

  const roofT = tex(paintRoof());
  const concT = tex(paintConcrete());
  const facT = tex(paintFacade());
  const glassT = tex(paintGlass());
  const redT = tex(paintRed());
  const metalT = tex(paintMetal());
  const darkT = tex(paintDark());

  const mats: Record<MaterialId, THREE.Material> = {
    roof: std('roof', { map: roofT.color, roughness: 0.92, metalness: 0 }, 0.3),
    concrete: std('concrete', { map: concT.color, roughness: 0.88, metalness: 0 }, 0.3),
    // roughnessMap green channel: glossy ribbon windows (~0.11), matt white panels (~0.8)
    facade: std('facade', { map: facT.color, roughnessMap: facT.rough, roughness: 1, metalness: 0.04 }, 0.7),
    // blue reflective curtain wall: part metallic so the sky reflects in the tinted glass
    glass: std('glass', { map: glassT.color, roughnessMap: glassT.rough, roughness: 1, metalness: 0.5 }, 1.2),
    // glossy saturated paint (colour comes from the texture; Neutral tone mapping keeps it red)
    red: std('red', { map: redT.color, roughness: 0.38, metalness: 0 }, 0.5),
    metal: std('metal', { map: metalT.color, roughness: 0.48, metalness: 0.5 }, 1.0),
    dark: std('dark', { map: darkT.color, roughness: 0.6, metalness: 0.5 }, 0.8),
    white: std('white', { color: PALETTE.WHITE, roughness: 0.5, metalness: 0 }, 0.4),
    // emissive glow: unlit, slightly over-bright red (finish line / checkpoint lights)
    redGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3038) }),
  };
  mats.redGlow.name = 'redGlow';

  return {
    get(id: MaterialId): THREE.Material {
      return mats[id];
    },
    dispose(): void {
      for (const m of Object.values(mats)) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
