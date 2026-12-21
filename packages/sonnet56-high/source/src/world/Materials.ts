// Every material in the game. All textures are painted on canvases at start-up and the
// window grids are computed in the shader, so there is nothing to download.

import * as THREE from 'three';

export const PALETTE = {
  red: 0xe4281b,
  white: 0xf3f5f7,
  grey: 0xb9c1c9,
  dark: 0x39424d,
  orange: 0xf28a1e,
  haze: 0xc4def2,
};

/** Facade styles understood by the shader. */
export const FACADE = { ribbon: 0, glass: 1, punched: 2, slots: 3 } as const;

export interface Materials {
  facade: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  grey: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  orange: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  vent: THREE.MeshStandardMaterial;
}

/** Paint a repeating texture; `scale` is how many metres one tile covers. */
function canvasTexture(size: number, scale: number, paint: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d')!, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / scale, 1 / scale);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function speckle(g: CanvasRenderingContext2D, size: number, count: number, rng: () => number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const shade = rng() > 0.5 ? 255 : 90;
    g.fillStyle = `rgba(${shade},${shade},${shade + 8},${rng() * alpha})`;
    const r = 1 + rng() * 2.5;
    g.fillRect(rng() * size, rng() * size, r, r);
  }
}

/**
 * White-and-glass facades drawn from world position, so windows keep their real size on
 * boxes and instances of any dimension. `aStyle` picks one of the FACADE styles.
 */
function facadeMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aStyle;
        varying float vStyle;
        varying vec3 vFacadePos;
        varying vec3 vFacadeNormal;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 facadeWorld = vec4(transformed, 1.0);
        vec3 facadeNormal = objectNormal;
        #ifdef USE_INSTANCING
          facadeWorld = instanceMatrix * facadeWorld;
          facadeNormal = mat3(instanceMatrix) * facadeNormal;
        #endif
        vFacadePos = (modelMatrix * facadeWorld).xyz;
        vFacadeNormal = normalize(mat3(modelMatrix) * facadeNormal);
        vStyle = aStyle;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vStyle;
        varying vec3 vFacadePos;
        varying vec3 vFacadeNormal;
        float facadeGlass = 0.0;
        // Anti-aliased coverage of a band [a, b] within a repeating cell of size 1.
        float band(float x, float a, float b) {
          float w = max(fwidth(x), 0.0001);
          float f = fract(x);
          float v = smoothstep(a - w, a + w, f) - smoothstep(b - w, b + w, f);
          return mix(v, b - a, clamp(w * 2.0 - 0.5, 0.0, 1.0));
        }
        float cellHash(vec2 c) {
          return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (abs(vFacadeNormal.y) < 0.5) {
          float u = abs(vFacadeNormal.x) > 0.5 ? vFacadePos.z : vFacadePos.x;
          float v = vFacadePos.y;
          int style = int(vStyle + 0.5);
          vec2 cell;
          float glass;
          vec3 frame = diffuseColor.rgb;
          if (style == 0) {
            cell = vec2(u / 1.6, v / 3.4);
            glass = band(cell.y, 0.34, 0.80) * band(cell.x, 0.035, 0.965);
          } else if (style == 1) {
            cell = vec2(u / 2.2, v / 3.4);
            glass = band(cell.x, 0.03, 0.97) * band(cell.y, 0.07, 0.99);
          } else if (style == 2) {
            cell = vec2(u / 2.8, v / 3.2);
            glass = band(cell.x, 0.22, 0.78) * band(cell.y, 0.25, 0.78);
          } else {
            cell = vec2(u / 1.1, v / 12.0);
            glass = band(cell.x, 0.30, 0.66) * band(cell.y, 0.05, 0.95);
          }
          // Each window reflects a slightly different piece of sky.
          float tone = cellHash(floor(cell));
          float fade = clamp(1.0 - fwidth(cell.x) * 1.5, 0.0, 1.0);
          vec3 sky = mix(vec3(0.035, 0.11, 0.21), vec3(0.13, 0.30, 0.48), mix(0.45, tone, fade));
          if (style == 1) sky = mix(vec3(0.06, 0.20, 0.36), vec3(0.22, 0.46, 0.68), mix(0.5, tone, fade));
          diffuseColor.rgb = mix(frame, sky, glass);
          facadeGlass = glass;
          // Floor slabs cast a thin shadow line.
          diffuseColor.rgb *= 1.0 - 0.16 * band(v / 3.4, 0.0, 0.05) * (1.0 - glass);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, facadeGlass);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.45, facadeGlass);`,
      );
  };
  return material;
}

export function createMaterials(): Materials {
  const rng = seededRandom(7);
  const concrete = canvasTexture(512, 8, (g, s) => {
    g.fillStyle = '#eef0f1';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 5000, rng, 0.14);
    for (let i = 0; i < 26; i++) {
      // Soft weather stains.
      const x = rng() * s;
      const y = rng() * s;
      const r = 14 + rng() * 40;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(120,135,150,0.09)');
      grad.addColorStop(1, 'rgba(120,135,150,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Slab seams every four metres.
    g.strokeStyle = 'rgba(80,94,110,0.28)';
    g.lineWidth = 3;
    for (const p of [1.5, s / 2]) {
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, s);
      g.moveTo(0, p);
      g.lineTo(s, p);
      g.stroke();
    }
  });

  const panels = canvasTexture(256, 2.4, (g, s) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 900, rng, 0.08);
    g.strokeStyle = 'rgba(60,70,85,0.22)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, s - 2, s - 2);
  });

  const ventTexture = canvasTexture(128, 1, (g, s) => {
    g.fillStyle = '#20262e';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#8b96a3';
    for (let x = 4; x < s; x += 16) for (let y = 4; y < s; y += 16) g.fillRect(x, y, 8, 8);
    g.strokeStyle = '#c9d0d8';
    g.lineWidth = 6;
    g.strokeRect(0, 0, s, s);
  });
  ventTexture.repeat.set(1, 1);

  const std = (color: number, roughness: number, map?: THREE.Texture, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, map: map ?? null });

  const materials = {
    facade: facadeMaterial(),
    roof: std(0xffffff, 0.92, concrete),
    white: std(PALETTE.white, 0.75, panels),
    grey: std(PALETTE.grey, 0.8, panels),
    dark: std(PALETTE.dark, 0.6, undefined, 0.2),
    red: std(PALETTE.red, 0.42),
    wall: std(PALETTE.red, 0.5, panels),
    orange: std(PALETTE.orange, 0.6),
    glass: std(0x4d86b8, 0.1, undefined, 0.6),
    metal: std(0xaab4bf, 0.35, undefined, 0.7),
    vent: std(0xffffff, 0.5, ventTexture, 0.3),
  };
  // A little self-light keeps red objects readable even in shade.
  materials.red.emissive.setHex(0x3a0502);
  materials.wall.emissive.setHex(0x330401);
  return materials;
}
