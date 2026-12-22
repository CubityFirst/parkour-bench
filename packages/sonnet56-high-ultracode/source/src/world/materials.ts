/** Shared surface materials. Colour variation comes from vertex colours. */
import * as THREE from 'three';
import {
  FACADE_STYLES,
  concreteTexture,
  curtainTexture,
  facadeTexture,
  fanTexture,
  grateTexture,
  louvreTexture,
  redPanelTexture,
  roofTexture,
  type FacadeStyle,
} from './textures';

/** Route red. Slight self-light keeps it saturated on shaded faces. */
export const RED = 0xd41c08;
export const RED_GLOW = 0x1f0100;

/** Filled in by the environment before the world is built; used by reflective glass. */
export const skyReflection: { texture: THREE.Texture | null } = { texture: null };

export function createGlassMaterial(tint: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: curtainTexture(),
    color: tint,
    roughness: 0.08,
    metalness: 0.5,
    envMap: skyReflection.texture,
    envMapIntensity: 1.1,
    vertexColors: true,
  });
}

function lambert(parameters: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ vertexColors: true, ...parameters });
}

export type LevelMaterials = ReturnType<typeof createLevelMaterials>;

export function createLevelMaterials() {
  const facades = Object.fromEntries(
    FACADE_STYLES.map((style) => [style, lambert({ map: facadeTexture(style) })]),
  ) as Record<FacadeStyle, THREE.MeshLambertMaterial>;

  /** Painted markings lie on a surface: they never cast and always win the depth test. */
  const paint = lambert({
    emissive: RED_GLOW,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  paint.userData.shadow = { cast: false, receive: true };

  /** Flat unlit-coloured details on a surface, such as seams and access plates. */
  const decal = lambert({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  decal.userData.shadow = { cast: false, receive: true };

  // Wall towers overlap roof edges in places, so their glass wins the depth test.
  const wallGlass = createGlassMaterial(0xffffff);
  wallGlass.polygonOffset = true;
  wallGlass.polygonOffsetFactor = -1;
  wallGlass.polygonOffsetUnits = -2;

  return {
    facades,
    paint,
    decal,
    wallGlass,
    roof: lambert({ map: roofTexture() }),
    concrete: lambert({ map: concreteTexture() }),
    /** Untextured, for trim, steel and anything tinted by vertex colour. */
    solid: lambert(),
    red: lambert({ color: RED, emissive: RED_GLOW }),
    /** The zipline: seen from below against the sky, so it needs light of its own. */
    cable: lambert({ color: RED, emissive: 0x5a0600 }),
    redPanel: lambert({ map: redPanelTexture(), color: RED, emissive: RED_GLOW }),
    redLouvre: lambert({ map: louvreTexture(), color: RED, emissive: RED_GLOW }),
    louvre: lambert({ map: louvreTexture() }),
    grate: lambert({ map: grateTexture() }),
    fan: lambert({ map: fanTexture(), alphaTest: 0.5 }),
    glass: createGlassMaterial(0xffffff),
  };
}

export function disposeMaterials(materials: Iterable<THREE.Material>): void {
  for (const material of materials) material.dispose();
}

export function levelMaterialList(m: LevelMaterials): THREE.Material[] {
  const { facades, ...rest } = m;
  return [...Object.values(facades), ...Object.values(rest)];
}
