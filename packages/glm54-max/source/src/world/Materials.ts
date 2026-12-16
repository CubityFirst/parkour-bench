/**
 * Materials - procedural textures and the shared material library.
 *
 * Everything is generated at runtime with a 2D canvas or a tiny shader
 * injection, so the game ships no image assets. Building facades (which are
 * instanced) get their window pattern from world-space coordinates, which keeps
 * windows crisp and evenly sized regardless of building dimensions.
 */

import * as THREE from 'three';
import type { MatKey } from './Level.ts';

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 8;
  return tex;
}

function noise(ctx: CanvasRenderingContext2D, s: number, amount: number, count: number, alpha = 0.08): void {
  for (let i = 0; i < count; i++) {
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * Math.random()})`;
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = Math.random() * amount + 0.5;
    ctx.fillRect(x, y, r, r);
  }
}

function roofTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 3, 2600, 0.07);
    // panel seams (one texture tile = 4 m, so panels are 2 m)
    ctx.strokeStyle = 'rgba(150,160,172,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s / 2, 0);
    ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2);
    ctx.lineTo(s, s / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s / 2 + 2, 0);
    ctx.lineTo(s / 2 + 2, s);
    ctx.moveTo(0, s / 2 + 2);
    ctx.lineTo(s, s / 2 + 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,160,172,0.35)';
    ctx.strokeRect(1, 1, s - 2, s - 2);
  });
}

function concreteTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#e3e6ea';
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 4, 3000, 0.09);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(120,130,140,${0.05 + Math.random() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 10 + Math.random() * 40, 6 + Math.random() * 20, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function metalTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#eceff2';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = 'rgba(120,130,140,0.35)';
      ctx.fillRect(0, y, s, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(0, y + 2, s, 1);
    }
    noise(ctx, s, 2, 600, 0.06);
  });
}

function grateTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#1f2226';
    ctx.fillRect(0, 0, s, s);
    const cells = 8;
    const c = s / cells;
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < cells; j++) {
        const x = i * c;
        const y = j * c;
        ctx.fillStyle = '#3b4047';
        ctx.fillRect(x + 3, y + 3, c - 6, c - 6);
        ctx.fillStyle = '#565c66';
        ctx.fillRect(x + 6, y + 6, c - 12, 3);
        ctx.fillStyle = '#262a2f';
        ctx.fillRect(x + 9, y + 12, c - 18, c - 20);
        ctx.fillStyle = '#6b727d';
        ctx.fillRect(x + 12, y + 15, 3, 3);
      }
    }
  });
}

function streetTexture(): THREE.CanvasTexture {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#b9bfc6';
    ctx.fillRect(0, 0, s, s);
    const blocks = 4;
    const b = s / blocks;
    for (let i = 0; i < blocks; i++) {
      for (let j = 0; j < blocks; j++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#c9ced4' : '#c2c8ce';
        ctx.fillRect(i * b + 6, j * b + 6, b - 12, b - 12);
        // a few "buildings" seen from above
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = `rgba(${170 + Math.random() * 40},${175 + Math.random() * 40},${185 + Math.random() * 40},0.9)`;
          ctx.fillRect(i * b + 10 + Math.random() * (b - 40), j * b + 10 + Math.random() * (b - 40), 12 + Math.random() * 26, 12 + Math.random() * 26);
        }
      }
    }
    ctx.strokeStyle = '#8d949c';
    ctx.lineWidth = 10;
    for (let i = 0; i <= blocks; i++) {
      ctx.beginPath();
      ctx.moveTo(i * b, 0);
      ctx.lineTo(i * b, s);
      ctx.moveTo(0, i * b);
      ctx.lineTo(s, i * b);
      ctx.stroke();
    }
  });
}

/** Creates a text sign texture (billboards, finish banner). */
export function makeSignTexture(text: string, bg: string, fg: string, w = 512, h = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `900 ${Math.floor(h * 0.42)}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export interface FacadeParams {
  floorHeight: number;
  columnWidth: number;
  glassColor: THREE.Color;
  glassRoughness: number;
  glassMetalness: number;
  roofColor: THREE.Color;
  allGlass: boolean;
}

/**
 * Standard material with a world-space window grid. Works for both instanced and
 * regular meshes; instance colours act as the wall tint.
 */
export function createFacadeMaterial(params: FacadeParams): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.55 });
  const uniforms = {
    uFloorH: { value: params.floorHeight },
    uColW: { value: params.columnWidth },
    uGlass: { value: params.glassColor },
    uGlassRough: { value: params.glassRoughness },
    uGlassMetal: { value: params.glassMetalness },
    uRoof: { value: params.roofColor },
    uAllGlass: { value: params.allGlass ? 1 : 0 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vObjNormal;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 rfPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          rfPos = instanceMatrix * rfPos;
        #endif
        vWorldPos = (modelMatrix * rfPos).xyz;
        vObjNormal = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vObjNormal;\nuniform float uFloorH;\nuniform float uColW;\nuniform vec3 uGlass;\nuniform float uGlassRough;\nuniform float uGlassMetal;\nuniform vec3 uRoof;\nuniform float uAllGlass;\nfloat rfHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 rfN = normalize(vObjNormal);
        float rfWin = 0.0;
        if (abs(rfN.y) < 0.5) {
          float rfU = abs(rfN.x) > 0.5 ? vWorldPos.z : vWorldPos.x;
          vec2 rfCell = vec2(floor(rfU / uColW), floor(vWorldPos.y / uFloorH));
          float rfFv = fract(vWorldPos.y / uFloorH);
          float rfFu = fract(rfU / uColW);
          if (uAllGlass > 0.5) {
            rfWin = step(0.05, rfFu) * step(rfFu, 0.95) * step(0.04, rfFv) * step(rfFv, 0.96);
            diffuseColor.rgb = mix(diffuseColor.rgb, uGlass * (0.8 + 0.45 * rfHash(rfCell)), rfWin);
          } else {
            rfWin = step(0.16, rfFv) * step(rfFv, 0.80) * step(0.07, rfFu) * step(rfFu, 0.93);
            vec3 rfGlass = uGlass * (0.75 + 0.5 * rfHash(rfCell));
            diffuseColor.rgb = mix(diffuseColor.rgb, rfGlass, rfWin);
          }
        } else {
          diffuseColor.rgb = mix(uRoof, diffuseColor.rgb, 0.25);
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uGlassRough, rfWin);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uGlassMetal, rfWin);');
  };
  mat.customProgramCacheKey = () => `facade-${params.allGlass ? 'glass' : 'concrete'}`;
  return mat;
}

export class MaterialLibrary {
  readonly materials = new Map<MatKey, THREE.Material>();
  readonly facade: THREE.MeshStandardMaterial;
  readonly facadeGlass: THREE.MeshStandardMaterial;
  private readonly textures: THREE.Texture[] = [];

  constructor() {
    const roof = roofTexture();
    const concrete = concreteTexture();
    const metal = metalTexture();
    const grate = grateTexture();
    this.textures.push(roof, concrete, metal, grate);

    const std = (opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial(opts);
    this.materials.set('roof', std({ map: roof, color: 0xffffff, roughness: 0.95, metalness: 0 }));
    this.materials.set('roofGray', std({ map: roof, color: 0xd6dbe1, roughness: 0.95, metalness: 0 }));
    this.materials.set('concrete', std({ map: concrete, color: 0xffffff, roughness: 0.95 }));
    this.materials.set('red', std({ color: 0xe3262a, roughness: 0.45, metalness: 0.05 }));
    this.materials.set('redDark', std({ color: 0xb5191d, roughness: 0.55, metalness: 0.05 }));
    this.materials.set('metal', std({ map: metal, color: 0xffffff, roughness: 0.6, metalness: 0.1 }));
    this.materials.set('darkMetal', std({ color: 0x3a3f46, roughness: 0.5, metalness: 0.6 }));
    this.materials.set('glass', std({ color: 0x9ccbea, roughness: 0.1, metalness: 0.5, envMapIntensity: 1.3 }));
    this.materials.set('orange', std({ color: 0xff8a1f, roughness: 0.7 }));
    this.materials.set('white', std({ color: 0xf7f8fa, roughness: 0.85 }));
    this.materials.set('blue', std({ color: 0x2b5fd9, roughness: 0.7 }));
    this.materials.set('black', std({ color: 0x15171a, roughness: 0.6 }));
    this.materials.set('grate', std({ map: grate, color: 0xffffff, roughness: 0.8, metalness: 0.3 }));
    this.materials.set('green', std({ color: 0x4f8a5b, roughness: 0.9 }));

    this.facade = createFacadeMaterial({
      floorHeight: 3.4,
      columnWidth: 2.2,
      glassColor: new THREE.Color(0x5b7387),
      glassRoughness: 0.3,
      glassMetalness: 0.35,
      roofColor: new THREE.Color(0xe9ecef),
      allGlass: false,
    });
    this.facadeGlass = createFacadeMaterial({
      floorHeight: 3.2,
      columnWidth: 1.7,
      glassColor: new THREE.Color(0x6fb1e0),
      glassRoughness: 0.12,
      glassMetalness: 0.6,
      roofColor: new THREE.Color(0xdfe6ec),
      allGlass: true,
    });
  }

  get(key: MatKey): THREE.Material {
    const m = this.materials.get(key);
    if (!m) throw new Error(`unknown material ${key}`);
    return m;
  }

  dispose(): void {
    for (const m of this.materials.values()) m.dispose();
    this.facade.dispose();
    this.facadeGlass.dispose();
    for (const t of this.textures) t.dispose();
  }
}

/** Ground texture for the city floor far below the rooftops. */
export function makeStreetTexture(): THREE.CanvasTexture {
  return streetTexture();
}

/** Box geometry whose UVs are scaled to world size so textures tile per metre. */
export function boxGeometry(w: number, h: number, d: number, uvScale = 4): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Face order in BoxGeometry: +x, -x, +y, -y, +z, -z (4 vertices each).
  const spans: Array<[number, number]> = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = spans[f];
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, (uv.getX(idx) * su) / uvScale, (uv.getY(idx) * sv) / uvScale);
    }
  }
  uv.needsUpdate = true;
  return g;
}
