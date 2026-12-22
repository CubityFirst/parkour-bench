/**
 * Shared materials of the course. Static geometry is merged into one mesh per material, and colour
 * variation comes from vertex colours, so this list is (almost) the draw call list.
 */
import * as THREE from 'three';
import { type CourseTextures, createTextures, disposeTextures } from './textures.ts';

/** Design colours (sRGB). Converted to linear by THREE.Color, which is what vertex colours expect. */
export const PALETTE = {
  vermilion: new THREE.Color('#e0240b'),
  vermilionDeep: new THREE.Color('#a51a09'),
  orange: new THREE.Color('#ff8a1c'),
  white: new THREE.Color('#f3f4f6'),
  cap: new THREE.Color('#fbfcfd'),
  offWhite: new THREE.Color('#dde0e5'),
  lightGray: new THREE.Color('#c3c8cf'),
  gray: new THREE.Color('#8d95a0'),
  steel: new THREE.Color('#aab2bd'),
  darkGray: new THREE.Color('#4a515c'),
  dark: new THREE.Color('#252a33'),
  cable: new THREE.Color('#161a20'),
  sky: new THREE.Color('#8fc4f5'),
} as const;

export interface CourseMaterials {
  textures: CourseTextures;
  roof: THREE.MeshStandardMaterial;
  facades: THREE.MeshStandardMaterial[];
  /** Flat painted white/gray surfaces, coloured by vertex colour. */
  matte: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  /** Glossy paint: vermilion ducts, doors, pipes. */
  gloss: THREE.MeshStandardMaterial;
  louvre: THREE.MeshStandardMaterial;
  wallRun: THREE.MeshStandardMaterial;
  grating: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  signs: THREE.MeshStandardMaterial;
  /** Fan guards on top of the machinery blocks. */
  fan: THREE.MeshStandardMaterial;
  /** Floor and wall markings. */
  paint: THREE.MeshPhongMaterial;
  /** Galvanised ductwork panels (slide gates, tunnel sides, grey ducts). */
  sheet: THREE.MeshStandardMaterial;
  shadow: THREE.MeshBasicMaterial;
  /** The zipline line and fittings, and its red grip sleeve. */
  cable: THREE.MeshStandardMaterial;
  cableGrip: THREE.MeshStandardMaterial;
  /** Fragments of the cable nearer to the eye than this are dropped (0 while riding it). */
  lensClear: { value: number };
  flag: THREE.MeshStandardMaterial;
  flagTime: { value: number };
  markerPending: THREE.MeshBasicMaterial;
  markerReached: THREE.MeshBasicMaterial;
  markerBurst: THREE.MeshBasicMaterial;
  finishCurtain: THREE.MeshBasicMaterial;
  beacon: THREE.MeshStandardMaterial;
  beaconLamp: THREE.MeshBasicMaterial;
  beaconGlow: THREE.SpriteMaterial;
  beaconBeam: THREE.MeshBasicMaterial;
  all: THREE.Material[];
}

/** Lets a material keep only part of the fog, so the landmark stays readable through the haze. */
const reduceFog = (material: THREE.Material, scale: number): void => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `#ifdef USE_FOG
        #ifdef FOG_EXP2
          float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
        #else
          float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
        #endif
        gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor * ${scale.toFixed(3)} );
      #endif`,
    );
  };
  material.customProgramCacheKey = () => `reduced-fog-${scale}`;
};

/** Cloth that ripples along its length. Attributes: aFlag (distance along 0..1, phase), aWave (normal). */
const rippling = (material: THREE.MeshStandardMaterial, time: { value: number }): void => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlagTime = time;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFlagTime;
        attribute vec2 aFlag;
        attribute vec3 aWave;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float along = aFlag.x;
        float ripple = sin(along * 7.5 - uFlagTime * 8.0 + aFlag.y) * 0.17
          + sin(along * 13.0 - uFlagTime * 12.3 + aFlag.y * 2.0) * 0.05;
        transformed += aWave * ripple * along;
        transformed.y += sin(along * 5.0 - uFlagTime * 6.0 + aFlag.y) * 0.05 * along - along * along * 0.09;`,
      );
  };
  material.customProgramCacheKey = () => 'rippling-cloth';
};

/**
 * A cable is hung under, so leaping off it carries the eye straight through. Dropping what is right at the
 * lens keeps that from filling the middle of the screen with a black wedge.
 */
const clearOfLens = (material: THREE.Material, radius: { value: number }): void => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLensClear = radius;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLensClear;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (length(vViewPosition) < uLensClear) discard;');
  };
  material.customProgramCacheKey = () => 'clear-of-lens';
};

export function createMaterials(): CourseMaterials {
  const textures = createTextures();
  const standard = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ vertexColors: true, ...params });

  const roof = standard({ map: textures.roof, roughness: 0.9, metalness: 0 });
  const facades = textures.facades.map((f) =>
    standard({ map: f.map, roughnessMap: f.orm, metalnessMap: f.orm, roughness: 1, metalness: 1 }),
  );
  const matte = standard({ roughness: 0.78, metalness: 0 });
  const concrete = standard({ map: textures.concrete, roughness: 0.82, metalness: 0 });
  const metal = standard({ roughness: 0.4, metalness: 0.5 });
  const sheet = standard({ map: textures.sheet, roughness: 0.46, metalness: 0.28 });
  const gloss = standard({ roughness: 0.32, metalness: 0.02 });
  const louvre = standard({ map: textures.louvre, roughness: 0.48, metalness: 0.3 });
  const wallRun = standard({ map: textures.wallRun, roughness: 0.4, metalness: 0.02 });
  const grating = standard({ map: textures.grating, roughness: 0.52, metalness: 0.45 });
  const hazard = standard({ map: textures.hazard, roughness: 0.46, metalness: 0 });
  const signs = standard({
    map: textures.signs.map,
    roughness: 0.55,
    metalness: 0,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.signs.map,
    emissiveIntensity: 0.07,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const fan = standard({
    map: textures.fan,
    roughness: 0.5,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  // Phong on purpose: it glints under the sun but picks up no sky reflection, so painted vermilion
  // stays vermilion at grazing angles instead of washing out to pink.
  const paint = new THREE.MeshPhongMaterial({
    vertexColors: true,
    specular: new THREE.Color(0x2a2a2a),
    shininess: 60,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  });
  const shadow = new THREE.MeshBasicMaterial({
    color: 0x000000,
    map: textures.softShadow,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
  });
  const flagTime = { value: 0 };
  const flag = standard({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide, flatShading: true });
  rippling(flag, flagTime);
  const lensClear = { value: 0 };
  const cable = standard({ roughness: 0.4, metalness: 0.5 });
  const cableGrip = standard({ roughness: 0.32, metalness: 0.02 });
  clearOfLens(cable, lensClear);
  clearOfLens(cableGrip, lensClear);

  const markerPending = new THREE.MeshBasicMaterial({ color: PALETTE.vermilion.clone().multiplyScalar(1.6) });
  // A calm blue once reached: still legible against the white membrane.
  const markerReached = new THREE.MeshBasicMaterial({ color: new THREE.Color('#4aa6ee') });
  // The see-through two-sided materials below draw in one pass: each is a single colour, so the order of their
  // faces does not show, and three.js would otherwise rebuild their shader parameters twice a frame.
  // Normal blending: an additive flash disappears on a white roof.
  const markerBurst = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#4aa6ee'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });
  const finishCurtain = new THREE.MeshBasicMaterial({
    color: PALETTE.vermilion,
    map: textures.fade,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });
  const beacon = standard({ roughness: 0.62, metalness: 0.1, emissive: new THREE.Color('#ff2a12'), emissiveIntensity: 0.02 });
  reduceFog(beacon, 0.34);
  const beaconLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a2a'), fog: false });
  // Normal blending: additive red over a pale blue sky turns white.
  const beaconGlow = new THREE.SpriteMaterial({
    map: textures.glow,
    color: new THREE.Color('#ff5a38'),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const beaconBeam = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff3b1f'),
    map: textures.fade,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });

  return {
    textures,
    roof,
    facades,
    matte,
    concrete,
    metal,
    sheet,
    gloss,
    louvre,
    wallRun,
    grating,
    hazard,
    signs,
    fan,
    paint,
    shadow,
    cable,
    cableGrip,
    lensClear,
    flag,
    flagTime,
    markerPending,
    markerReached,
    markerBurst,
    finishCurtain,
    beacon,
    beaconLamp,
    beaconGlow,
    beaconBeam,
    all: [
      roof,
      ...facades,
      matte,
      concrete,
      metal,
      sheet,
      gloss,
      louvre,
      wallRun,
      grating,
      hazard,
      signs,
      fan,
      paint,
      shadow,
      cable,
      cableGrip,
      flag,
      markerPending,
      markerReached,
      markerBurst,
      finishCurtain,
      beacon,
      beaconLamp,
      beaconGlow,
      beaconBeam,
    ],
  };
}

export function disposeMaterials(materials: CourseMaterials): void {
  for (const material of materials.all) material.dispose();
  disposeTextures(materials.textures);
}
