/** Shared materials and procedural canvas textures. Everything is generated at load. */
import * as THREE from 'three';

export const RED = 0xe5141f;

function canvasTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Deterministic pseudo random numbers so the city looks the same every visit. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function panelTexture(base: string, line: string, speckle: number, seed: number): THREE.CanvasTexture {
  const rnd = seeded(seed);
  const tex = canvasTexture(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < speckle; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '90,105,120'},${rnd() * 0.12})`;
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    g.strokeStyle = line;
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function louvreTexture(): THREE.CanvasTexture {
  const tex = canvasTexture(128, 128, (g) => {
    g.fillStyle = '#d5dce2';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#8593a0';
    for (let y = 20; y < 108; y += 12) g.fillRect(14, y, 100, 5);
    g.strokeStyle = '#aab5be';
    g.lineWidth = 4;
    g.strokeRect(2, 2, 124, 124);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Office-block material: windows are computed from world position so any box,
 * instanced or not, gets correctly sized floors without per-mesh textures.
 */
export function facadeMaterial(wall: number, glass: number, floor: number, sill: number): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.85 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlass = { value: new THREE.Color(glass) };
    shader.uniforms.uFloor = { value: floor };
    shader.uniforms.uSill = { value: sill };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacadePos;\nvarying vec3 vFacadeNormal;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 facadeP = vec4(transformed, 1.0);
        vec3 facadeN = objectNormal;
        #ifdef USE_INSTANCING
          facadeP = instanceMatrix * facadeP;
          facadeN = mat3(instanceMatrix) * facadeN;
        #endif
        vFacadePos = (modelMatrix * facadeP).xyz;
        vFacadeNormal = normalize(mat3(modelMatrix) * facadeN);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uGlass; uniform float uFloor; uniform float uSill;
        varying vec3 vFacadePos; varying vec3 vFacadeNormal;
        float facadeWindow = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (abs(vFacadeNormal.y) < 0.5) {
          float u = (abs(vFacadeNormal.x) > 0.5 ? vFacadePos.z : vFacadePos.x) / 1.7;
          float v = vFacadePos.y / uFloor;
          float fv = fwidth(v), fu = fwidth(u);
          float band = smoothstep(uSill - fv, uSill + fv, fract(v)) * (1.0 - smoothstep(0.94 - fv, 0.94 + fv, fract(v)));
          float post = smoothstep(0.04, 0.04 + fu + 0.01, fract(u));
          // Fade to the average far away to avoid shimmer.
          float far = clamp(max(fv, fu) * 2.5, 0.0, 1.0);
          facadeWindow = mix(band * post, (0.94 - uSill) * 0.95, far);
          float tint = fract(sin(dot(floor(vec2(u, v)), vec2(12.9898, 78.233))) * 43758.5453);
          diffuseColor.rgb = mix(diffuseColor.rgb, uGlass * mix(0.75 + 0.5 * tint, 1.0, far), facadeWindow);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.08, facadeWindow);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.72, facadeWindow);`);
  };
  mat.customProgramCacheKey = () => 'facade';
  return mat;
}

export function createMaterials() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    roof: std({ map: panelTexture('#eef1f3', '#cfd7de', 700, 3), roughness: 0.9 }),
    white: std({ map: panelTexture('#f4f6f8', '#d6dde3', 250, 4), roughness: 0.75 }),
    concrete: std({ map: panelTexture('#b9c2ca', '#98a3ad', 900, 5), roughness: 0.95 }),
    vent: std({ map: louvreTexture(), roughness: 0.55, metalness: 0.25 }),
    metal: std({ color: 0x66737f, roughness: 0.4, metalness: 0.7 }),
    dark: std({ color: 0x252b32, roughness: 0.5, metalness: 0.5 }),
    red: std({ color: RED, roughness: 0.45, emissive: 0x3a0003 }),
    wallrun: std({ color: RED, map: panelTexture('#ffffff', '#b9b9b9', 200, 8), roughness: 0.55, emissive: 0x3a0003 }),
    flag: std({ color: 0xff5a14, roughness: 0.8, emissive: 0x4a1400, side: THREE.DoubleSide }),
    building: facadeMaterial(0xe9eef2, 0x5d93bd, 3.3, 0.42),
    tower: facadeMaterial(0xc9dbe8, 0x4e8fc4, 3.6, 0.1),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

/** Original, fictional advertising for the rooftop billboards. */
export function billboardTexture(art: number): THREE.CanvasTexture {
  const designs = [
    { bg: '#ff6a13', fg: '#ffffff', title: 'HALCYON', sub: 'STILL WATER, LOUD CITY' },
    { bg: '#e5141f', fg: '#ffffff', title: 'KESTREL POST', sub: 'WE TAKE THE SHORT WAY →' },
    { bg: '#1173c9', fg: '#ffffff', title: 'NORTHLIGHT', sub: 'SOLAR GLASS TOWERS' },
    { bg: '#ffffff', fg: '#e5141f', title: 'FINISH', sub: 'DELIVER HERE' },
  ];
  const d = designs[art % designs.length];
  return canvasTexture(1024, 448, (g) => {
    g.fillStyle = d.bg;
    g.fillRect(0, 0, 1024, 448);
    g.fillStyle = d.fg;
    g.globalAlpha = 0.18;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(640 + i * 70, 0);
      g.lineTo(690 + i * 70, 0);
      g.lineTo(440 + i * 70, 448);
      g.lineTo(390 + i * 70, 448);
      g.fill();
    }
    g.globalAlpha = 1;
    g.font = '800 130px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(d.title, 512, 200, 930);
    g.font = '600 46px "Segoe UI", Arial, sans-serif';
    g.fillText(d.sub, 512, 318, 930);
  });
}
