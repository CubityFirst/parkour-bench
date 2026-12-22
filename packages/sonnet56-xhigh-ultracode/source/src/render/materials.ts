/** Shared materials, including the window facades drawn by a patched standard shader. */
import { Color, DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { concreteTexture, grateTexture, panelTexture, roofTexture, wallRunTexture } from './textures.ts';

export const RED = 0xe3241b;

export interface FacadeStyle {
  wall: number;
  window: number;
  /** Window spacing along the wall and between floors, in metres. */
  bay: number;
  floor: number;
  /** Window width and height as fractions of the bay and floor, and the sill fraction. */
  width: number;
  height: number;
  sill: number;
  /** Strength of the sky reflection in the panes. */
  reflect: number;
}

export const FACADES = {
  white: { wall: 0xd7dce3, window: 0x2a4a70, bay: 1.8, floor: 3.4, width: 0.93, height: 0.5, sill: 0.3, reflect: 0.3 },
  stone: { wall: 0xbfc6cf, window: 0x2c435f, bay: 2.4, floor: 3.2, width: 0.52, height: 0.6, sill: 0.22, reflect: 0.26 },
  glass: { wall: 0xd3dde8, window: 0x23679c, bay: 1.5, floor: 3.2, width: 0.93, height: 0.9, sill: 0.06, reflect: 0.55 },
} satisfies Record<string, FacadeStyle>;

/**
 * A standard material whose vertical faces grow windows from world position, so every building
 * has windows of the same size however it is scaled, instanced or not.
 */
export function facadeMaterial(style: FacadeStyle): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: style.wall, roughness: 0.84, metalness: 0.02 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPane = { value: new Color(style.window) };
    shader.uniforms.uCell = { value: [style.bay, style.floor] };
    shader.uniforms.uShape = { value: [style.width, style.height, style.sill] };
    shader.uniforms.uReflect = { value: style.reflect };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallPos;\nvarying vec3 vWallNormal;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wallPos = vec4(transformed, 1.0);
        vec3 wallNormal = objectNormal;
        #ifdef USE_INSTANCING
          wallPos = instanceMatrix * wallPos;
          wallNormal = mat3(instanceMatrix) * wallNormal;
        #endif
        vWallPos = (modelMatrix * wallPos).xyz;
        vWallNormal = normalize(mat3(modelMatrix) * wallNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWallPos;
        varying vec3 vWallNormal;
        uniform vec3 uPane;
        uniform vec2 uCell;
        uniform vec3 uShape;
        uniform float uReflect;
        float paneMask = 0.0;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (abs(vWallNormal.y) < 0.5) {
          float along = abs(vWallNormal.x) > 0.5 ? vWallPos.z : vWallPos.x;
          vec2 cell = vec2(along, vWallPos.y) / uCell;
          vec2 f = fract(cell);
          vec2 aa = max(fwidth(cell), vec2(1e-4));
          float mu = smoothstep(-aa.x, aa.x, f.x - (0.5 - uShape.x * 0.5)) * smoothstep(-aa.x, aa.x, 0.5 + uShape.x * 0.5 - f.x);
          float mv = smoothstep(-aa.y, aa.y, f.y - uShape.z) * smoothstep(-aa.y, aa.y, uShape.z + uShape.y - f.y);
          // Far away the grid dissolves into its average, which avoids shimmering.
          vec2 fade = clamp(aa * 2.5 - 0.35, 0.0, 1.0);
          paneMask = mix(mu, uShape.x, fade.x) * mix(mv, uShape.y, fade.y);
          float rnd = fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453);
          rnd = mix(rnd, 0.5, max(fade.x, fade.y));
          vec3 pane = uPane * (0.7 + rnd * 0.6);
          pane = mix(pane, vec3(0.55, 0.6, 0.66), step(0.9, rnd));
          diffuseColor.rgb = mix(diffuseColor.rgb, pane, paneMask);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.14, paneMask);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.45, paneMask);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (paneMask > 0.001) {
          vec3 toEye = normalize(cameraPosition - vWallPos);
          vec3 wn = normalize(vWallNormal);
          vec3 r = reflect(-toEye, wn);
          vec3 sky = mix(vec3(0.5, 0.68, 0.9), vec3(0.07, 0.26, 0.7), smoothstep(0.0, 0.55, r.y));
          sky = mix(vec3(0.09, 0.13, 0.2), sky, smoothstep(-0.3, 0.02, r.y));
          float fresnel = pow(1.0 - clamp(dot(wn, toEye), 0.0, 1.0), 3.0);
          totalEmissiveRadiance += paneMask * sky * uReflect * (0.35 + 1.3 * fresnel);
        }`,
      );
  };
  // One program serves every facade; the differences are all uniforms.
  material.customProgramCacheKey = () => 'cinnabar-facade';
  return material;
}

export function createLevelMaterials() {
  const textures: Texture[] = [];
  const keep = <T extends Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const standard = (options: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial =>
    new MeshStandardMaterial(options);

  const run = keep(wallRunTexture());
  const materials = {
    roof: standard({ map: keep(roofTexture()), roughness: 0.93 }),
    white: standard({ map: keep(panelTexture()), roughness: 0.8 }),
    trim: standard({ color: 0xe4e8ed, roughness: 0.72 }),
    concrete: standard({ map: keep(concreteTexture()), roughness: 0.92 }),
    dark: standard({ color: 0x333a45, roughness: 0.62, metalness: 0.3 }),
    steel: standard({ color: 0x929cab, roughness: 0.42, metalness: 0.65 }),
    unit: standard({ color: 0xc2c9d3, roughness: 0.55, metalness: 0.28 }),
    // A touch of self-light keeps the red aids red even in shadow.
    red: standard({ color: RED, roughness: 0.46, emissive: 0x3d0603 }),
    redDeep: standard({ color: 0xa3140e, roughness: 0.55, emissive: 0x210201 }),
    grate: standard({ map: keep(grateTexture()), roughness: 0.55, metalness: 0.35 }),
    glass: standard({ color: 0x3d78aa, roughness: 0.07, metalness: 0.75, emissive: 0x0a2238 }),
    runPanel: standard({
      map: run,
      emissiveMap: run,
      emissive: 0xffffff,
      emissiveIntensity: 0.14,
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
    /** Paint on floors. */
    paint: standard({
      color: RED,
      roughness: 0.6,
      emissive: 0x4a0704,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
    dish: standard({ color: 0xdfe4ea, roughness: 0.55, metalness: 0.2, side: DoubleSide }),
    facadeWhite: facadeMaterial(FACADES.white),
    facadeStone: facadeMaterial(FACADES.stone),
    facadeGlass: facadeMaterial(FACADES.glass),
  };
  return { materials, textures };
}
