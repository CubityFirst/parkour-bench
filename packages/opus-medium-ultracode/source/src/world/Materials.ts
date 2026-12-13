import * as THREE from 'three';

/**
 * Shared procedural materials. Every mesh in the game reuses one of these instances,
 * which keeps shader programs and draw-state changes to a minimum.
 *
 * Facades and roofs get their detail (window bands, mullions, concrete tiles) from
 * world-space position inside the shader, so boxes of any size look right without UVs.
 */
export interface Materials {
  /** Bright off-white rooftop concrete with faint tile seams. */
  roof: THREE.MeshStandardMaterial;
  /** White building facade with dark window bands (world-space pattern). */
  facade: THREE.MeshStandardMaterial;
  /** Blue reflective curtain-wall glass with mullions (world-space pattern). */
  glass: THREE.MeshStandardMaterial;
  /** Plain white trims, parapets, structures. */
  white: THREE.MeshStandardMaterial;
  /** Light gray concrete / machinery. */
  gray: THREE.MeshStandardMaterial;
  /** Darker gray for grates, vents, shadows details. */
  dark: THREE.MeshStandardMaterial;
  /** Runner-vision red (traversal guidance). Slightly emissive so it pops in shade. */
  red: THREE.MeshStandardMaterial;
  /** Brighter emissive red used for finish markers and checkpoint beacons. */
  redGlow: THREE.MeshStandardMaterial;
  /** Brushed metal (railings, pipes that are not route-relevant). */
  metal: THREE.MeshStandardMaterial;
  /** Orange accent used sparingly on distant buildings / signage. */
  orange: THREE.MeshStandardMaterial;
  /** Translucent white used for checkpoint light columns. */
  beam: THREE.MeshBasicMaterial;
}

const COMMON_VERT_DECL = /* glsl */ `
varying vec3 vWorldPosG;
varying vec3 vWorldNormalG;
`;

/**
 * Injects world position / normal varyings into a MeshStandardMaterial and lets us
 * post-process diffuse colour, roughness and metalness procedurally.
 */
function patchWorldSpace(
  mat: THREE.MeshStandardMaterial,
  key: string,
  fragDiffuse: string,
  fragRoughness = '',
): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${COMMON_VERT_DECL}`)
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          wp = modelMatrix * wp;
          vWorldPosG = wp.xyz;
          vec3 n = objectNormal;
          #ifdef USE_INSTANCING
            n = mat3(instanceMatrix) * n;
          #endif
          vWorldNormalG = normalize(mat3(modelMatrix) * n);
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${COMMON_VERT_DECL}
        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
                     mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
        }`,
      )
      .replace('#include <map_fragment>', `#include <map_fragment>\n${fragDiffuse}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${fragRoughness}`);
  };
  mat.customProgramCacheKey = () => key;
}

export function createMaterials(): Materials {
  const roof = new THREE.MeshStandardMaterial({ color: 0xeceef1, roughness: 0.88, metalness: 0.0 });
  patchWorldSpace(
    roof,
    'sf-roof',
    /* glsl */ `
    {
      vec3 wp = vWorldPosG;
      vec3 an = abs(vWorldNormalG);
      if (an.y > 0.5) {
        // horizontal: 2m concrete tiles with thin seams + low-frequency staining
        vec2 g = wp.xz / 2.0;
        vec2 fg = abs(fract(g) - 0.5);
        float seam = smoothstep(0.485, 0.497, max(fg.x, fg.y));
        float stain = vnoise(wp.xz * 0.25) * 0.6 + vnoise(wp.xz * 1.7) * 0.4;
        diffuseColor.rgb *= 1.0 - seam * 0.10;
        diffuseColor.rgb *= 0.95 + stain * 0.07;
      } else {
        float n = vnoise(vec2(wp.x + wp.z, wp.y) * 1.3);
        diffuseColor.rgb *= 0.94 + n * 0.06;
      }
    }`,
  );

  const facade = new THREE.MeshStandardMaterial({ color: 0xeceef1, roughness: 0.75, metalness: 0.0 });
  patchWorldSpace(
    facade,
    'sf-facade',
    /* glsl */ `
    {
      vec3 wp = vWorldPosG;
      vec3 an = abs(vWorldNormalG);
      if (an.y < 0.5) {
        float along = an.x > an.z ? wp.z : wp.x;
        // floors every 3.6m: lower 55% is glazing, upper part is white slab
        float fy = fract(wp.y / 3.6);
        float win = step(0.12, fy) * step(fy, 0.62);
        // vertical mullions every 1.8m
        float fx = fract(along / 1.8);
        float mull = step(0.94, fx);
        float glazing = win * (1.0 - mull);
        float tint = vnoise(vec2(floor(along / 1.8), floor(wp.y / 3.6)) * 3.1);
        vec3 glassCol = mix(vec3(0.20, 0.32, 0.45), vec3(0.42, 0.58, 0.72), tint);
        diffuseColor.rgb = mix(diffuseColor.rgb, glassCol, glazing * 0.92);
      }
    }`,
    /* glsl */ `
    {
      vec3 an = abs(vWorldNormalG);
      if (an.y < 0.5) {
        float fy = fract(vWorldPosG.y / 3.6);
        float win = step(0.12, fy) * step(fy, 0.62);
        roughnessFactor = mix(roughnessFactor, 0.12, win);
      }
    }`,
  );

  const glass = new THREE.MeshStandardMaterial({
    color: 0x7fa8cc,
    roughness: 0.08,
    metalness: 0.85,
    envMapIntensity: 2.6,
  });
  patchWorldSpace(
    glass,
    'sf-glass',
    /* glsl */ `
    {
      vec3 wp = vWorldPosG;
      vec3 an = abs(vWorldNormalG);
      if (an.y < 0.5) {
        float along = an.x > an.z ? wp.z : wp.x;
        float fy = fract(wp.y / 3.6);
        float fx = fract(along / 2.4);
        float frame = max(step(0.95, fy), step(0.965, fx));
        float tint = vnoise(vec2(floor(along / 2.4), floor(wp.y / 3.6)) * 2.3);
        diffuseColor.rgb *= 0.85 + tint * 0.25;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.9, 0.93), frame);
      } else {
        diffuseColor.rgb = vec3(0.85, 0.87, 0.9);
      }
    }`,
    /* glsl */ `
    {
      vec3 an = abs(vWorldNormalG);
      float fy = fract(vWorldPosG.y / 3.6);
      float along = an.x > an.z ? vWorldPosG.z : vWorldPosG.x;
      float frame = max(step(0.95, fy), step(0.965, fract(along / 2.4)));
      if (an.y > 0.5) frame = 1.0;
      roughnessFactor = mix(roughnessFactor, 0.6, frame);
    }`,
  );

  const white = new THREE.MeshStandardMaterial({ color: 0xf7f7f7, roughness: 0.7, metalness: 0.0 });
  const gray = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.8, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.65, metalness: 0.3 });
  const red = new THREE.MeshStandardMaterial({
    color: 0xe0201b,
    roughness: 0.55,
    metalness: 0.0,
    emissive: 0x7a0805,
    emissiveIntensity: 0.35,
  });
  const redGlow = new THREE.MeshStandardMaterial({
    color: 0xff2a20,
    roughness: 0.4,
    emissive: 0xff1a10,
    emissiveIntensity: 0.9,
  });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.35, metalness: 0.75 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xf08a24, roughness: 0.6, metalness: 0.0 });
  const beam = new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });

  return { roof, facade, glass, white, gray, dark, red, redGlow, metal, orange, beam };
}

export function disposeMaterials(m: Materials): void {
  for (const mat of Object.values(m)) (mat as THREE.Material).dispose();
}
