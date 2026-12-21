/** Procedural materials and textures for the course. Nothing here loads an asset. */
import * as THREE from 'three';

export interface Materials {
  facade: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  grey: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redDeep: THREE.MeshStandardMaterial;
  /** flat decals lying just above a surface */
  redPaint: THREE.MeshStandardMaterial;
  whitePaint: THREE.MeshStandardMaterial;
  grate: THREE.MeshStandardMaterial;
  /** landmark red that haze does not wash out */
  beacon: THREE.MeshBasicMaterial;
  dispose(): void;
}

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Red that stays saturated: skips tone mapping and keeps a little glow in shadow. */
function redMaterial(color: number, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.92, metalness: 0, envMapIntensity: 0.25,
    emissive: color, emissiveIntensity: 0.14, toneMapped: false, ...extra,
  });
}

const DECAL: THREE.MeshStandardMaterialParameters = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

/**
 * One material for every building. Everything is derived from world position, so
 * windows keep their real size on any box: roof deck on top, banded facades on the sides.
 * Needs per-vertex `aTop` (roof height) and `aStyle` (0 banded, 1 glass, 2 orange trim).
 */
function facadeMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aTop; attribute float aStyle;
        varying vec3 vW; varying vec3 vN; varying float vTop; varying float vStyle;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vW = position; vN = normal; vTop = aTop; vStyle = aStyle;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec3 vN; varying float vTop; varying float vStyle;
        float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + 1.0), f.x), f.y);
        }
        // antialiased coverage of [a,b] inside a repeating unit cell
        float band(float x, float a, float b) {
          float w = max(fwidth(x), 1e-4), f = fract(x);
          float hard = smoothstep(a - w, a + w, f) - smoothstep(b - w, b + w, f);
          return mix(hard, b - a, clamp(w * 2.0 - 0.5, 0.0, 1.0));
        }`)
      .replace('#include <map_fragment>', `
        float gGlass = 0.0;
        vec3 col;
        if (vN.y > 0.5) {
          float fine = 1.0 - clamp(length(fwidth(vW.xz)) * 9.0, 0.0, 1.0);
          col = vec3(0.945, 0.95, 0.955);
          col *= 1.0 + (hash21(floor(vW.xz * 22.0)) - 0.5) * 0.16 * fine;
          col *= 0.93 + 0.1 * vnoise(vW.xz * 0.45) + 0.04 * vnoise(vW.xz * 2.3);
          float seam = max(band(vW.x / 3.2, 0.0, 0.008), band(vW.z / 3.2, 0.0, 0.008));
          col = mix(col, vec3(0.45, 0.5, 0.58), seam * 0.7);
        } else {
          float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
          float d = vTop - vW.y;
          float floorV = (d - 1.1) / 3.2;
          float pane = abs(vStyle - 1.0) < 0.5 ? band(floorV, 0.0, 0.9) : band(floorV, 0.12, 0.62);
          float mull = 1.0 - band(u / 1.6, 0.0, abs(vStyle - 1.0) < 0.5 ? 0.04 : 0.09);
          gGlass = pane * mull * step(1.1, d);
          vec3 wall = vec3(0.74, 0.76, 0.79) * (0.95 + 0.08 * vnoise(vec2(u, vW.y) * 0.3));
          if (vStyle > 1.5) wall = mix(wall, vec3(0.85, 0.28, 0.02), band(floorV / 4.0, 0.16, 0.24) * step(1.1, d));
          float lit = hash21(floor(vec2(u / 1.6, floorV)));
          vec3 glass = mix(vec3(0.045, 0.11, 0.2), vec3(0.2, 0.36, 0.52), lit * lit);
          col = mix(wall, glass, gGlass);
          col = mix(col, vec3(0.35, 0.39, 0.45), band(floorV, 0.62, 0.68) * step(1.1, d) * 0.6);
          col *= mix(1.0, 0.6, smoothstep(10.0, 80.0, d));
        }
        diffuseColor.rgb = col;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.07, gGlass);
        metalnessFactor = mix(metalnessFactor, 0.75, gGlass);`);
  };
  m.customProgramCacheKey = () => 'vl-facade';
  return m;
}

export function createMaterials(): Materials {
  const grateMap = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#aab6c4';
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      // open slot with a bright bar edge under it
      g.fillStyle = '#323c4a';
      g.fillRect(x * 16 + 3, y * 16 + 3, 11, 10);
      g.fillStyle = '#e4ebf3';
      g.fillRect(x * 16 + 3, y * 16 + 13, 11, 2);
    }
  });
  grateMap.wrapS = grateMap.wrapT = THREE.RepeatWrapping;

  const set = {
    facade: facadeMaterial(),
    concrete: new THREE.MeshStandardMaterial({ color: 0xdde1e6, roughness: 0.8 }),
    grey: new THREE.MeshStandardMaterial({ color: 0x8c96a3, roughness: 0.55, metalness: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x252b34, roughness: 0.5, metalness: 0.4 }),
    red: redMaterial(0xe0120a),
    redDeep: redMaterial(0x8e0905),
    redPaint: redMaterial(0xe0120a, DECAL),
    whitePaint: new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.7, ...DECAL }),
    grate: new THREE.MeshStandardMaterial({ map: grateMap, roughness: 0.45, metalness: 0.35, ...DECAL }),
    beacon: new THREE.MeshBasicMaterial({ color: 0xe8140c, fog: false, toneMapped: false }),
  };
  return {
    ...set,
    dispose() {
      for (const m of Object.values(set)) m.dispose();
      grateMap.dispose();
    },
  };
}
