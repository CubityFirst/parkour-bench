import {
  CanvasTexture, Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3,
  type MeshStandardMaterialParameters, type Texture,
} from 'three';
import { seededRandom } from './random.ts';

export const RED = 0xe3120b;

/** Live value shared by every guide-red surface: the next traversal point. */
export const guideFocus = { value: new Vector3(0, -999, 0) };
const guidePulse = { value: 0 };
export const setGuidePulse = (t: number): void => { guidePulse.value = 0.5 + 0.5 * Math.sin(t * 3.2); };

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * Standard material whose texture is projected in metres on box-shaped meshes,
 * so one texture fits any building without per-mesh UVs. Instances (unit boxes)
 * are measured by the scale in their matrix.
 */
function boxMapped(params: MeshStandardMaterialParameters, tileW: number, tileH: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial(params);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTile = { value: [1 / tileW, 1 / tileH] };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uTile;')
      .replace('#include <uv_vertex>', /* glsl */ `#include <uv_vertex>
        {
          vec3 metres = position;
          #ifdef USE_INSTANCING
            metres *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          #endif
          vec3 an = abs(normal);
          vec2 face = an.y > 0.5 ? metres.xz : (an.x > 0.5 ? metres.zy : metres.xy);
          vMapUv = face * uTile;
        }`);
  };
  m.customProgramCacheKey = () => `box-mapped-${tileW}-${tileH}`;
  return m;
}

/** Red that warms up as the player's next traversal point comes near. */
function guideRed(params: MeshStandardMaterialParameters): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: RED, roughness: 0.5, ...params });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uFocus = guideFocus;
    shader.uniforms.uPulse = guidePulse;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGuidePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGuidePos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGuidePos; uniform vec3 uFocus; uniform float uPulse;')
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        float guide = 1.0 - smoothstep(6.0, 13.0, distance(vGuidePos, uFocus));
        totalEmissiveRadiance += vec3(0.9, 0.03, 0.015) * (0.08 + guide * (0.08 + 0.16 * uPulse));`);
  };
  m.customProgramCacheKey = () => 'guide-red';
  return m;
}

function speckle(g: CanvasRenderingContext2D, size: number, base: string, amount: number, seed: number): void {
  const random = seededRandom(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < amount; i++) {
    const shade = random() > 0.5 ? 255 : 90;
    g.fillStyle = `rgba(${shade},${shade + 5},${shade + 14},${random() * 0.07})`;
    const r = 1 + random() * 3;
    g.fillRect(random() * size, random() * size, r, r);
  }
}

/** 12 x 12 m of pale roofing: membrane sheets, seams, faint stains and scuffs. */
const roofTexture = (): Texture => canvasTexture(1024, 1024, (g) => {
  speckle(g, 1024, '#eceff2', 9000, 3);
  const random = seededRandom(9);
  for (let i = 0; i < 16; i++) {
    const x = random() * 1024, y = random() * 1024, r = 40 + random() * 130;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(150,165,185,0.13)');
    grd.addColorStop(1, 'rgba(150,165,185,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgba(70,82,100,0.42)';
  g.lineWidth = 2;
  for (const p of [0, 341, 682]) {
    g.beginPath(); g.moveTo(p + 1, 0); g.lineTo(p + 1, 1024); g.stroke();
  }
  for (const [col, y] of [[0, 210], [1, 640], [2, 380], [0, 860]] as const) {
    g.beginPath(); g.moveTo(col * 341, y); g.lineTo((col + 1) * 341, y); g.stroke();
  }
  g.strokeStyle = 'rgba(90,100,115,0.16)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const x = random() * 1000, y = random() * 1000;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 50 - 25, y + random() * 30 - 15); g.stroke();
  }
});

const panelTexture = (): Texture => canvasTexture(512, 512, (g) => {
  speckle(g, 512, '#f0f2f5', 2500, 21);
  g.strokeStyle = 'rgba(70,84,104,0.38)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 510, 510);
  g.fillStyle = 'rgba(70,84,104,0.45)';
  for (const [x, y] of [[20, 20], [492, 20], [20, 492], [492, 492]]) {
    g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
});

type FacadeKind = 'ribbon' | 'grid' | 'glass';

/** 16 x 14 m of facade: 4 floors, with a little variety between panes. */
const facadeTexture = (kind: FacadeKind): Texture => canvasTexture(512, 512, (g) => {
  const random = seededRandom(kind.length * 97);
  const pane = (): string => {
    const t = random();
    const base = kind === 'glass' ? [66, 128, 176] : [38, 58, 84];
    const k = 0.72 + t * 0.55;
    return `rgb(${base.map((c) => Math.min(255, Math.round(c * k + (t > 0.93 ? 55 : 0)))).join(',')})`;
  };
  g.fillStyle = kind === 'glass' ? '#b9cfe0' : '#e6ebf1';
  g.fillRect(0, 0, 512, 512);
  const floor = 128;
  for (let f = 0; f < 4; f++) {
    const y = f * floor;
    if (kind === 'ribbon') {
      for (let i = 0; i < 16; i++) { g.fillStyle = pane(); g.fillRect(i * 32 + 1, y + 40, 30, 56); }
      g.fillStyle = 'rgba(60,76,100,0.35)';
      g.fillRect(0, y + 96, 512, 4);
      g.fillStyle = 'rgba(30,44,66,0.5)';
      g.fillRect(0, y + 38, 512, 6);
      g.fillStyle = 'rgba(80,96,120,0.22)';
      for (let i = 0; i < 4; i++) g.fillRect(i * 128, y, 2, 38);
    } else if (kind === 'grid') {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = pane();
        g.fillRect(i * 64 + 14, y + 30, 38, 66);
        g.fillStyle = 'rgba(20,32,50,0.5)';
        g.fillRect(i * 64 + 14, y + 30, 38, 7);
        g.fillStyle = 'rgba(255,255,255,0.8)';
        g.fillRect(i * 64 + 32, y + 37, 2, 59);
      }
    } else {
      for (let i = 0; i < 8; i++) { g.fillStyle = pane(); g.fillRect(i * 64 + 2, y + 3, 60, 104); }
      g.fillStyle = 'rgba(40,86,130,0.85)';
      for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 2, y + 109, 60, 16);
    }
  }
});

export interface Materials {
  roof: MeshStandardMaterial;
  white: MeshStandardMaterial;
  trim: MeshStandardMaterial;
  grey: MeshStandardMaterial;
  dark: MeshStandardMaterial;
  glassPane: MeshStandardMaterial;
  guide: MeshStandardMaterial;
  red: MeshStandardMaterial;
  yellow: MeshStandardMaterial;
  blue: MeshStandardMaterial;
  ribbon: MeshStandardMaterial;
  grid: MeshStandardMaterial;
  glass: MeshStandardMaterial;
}

export function createMaterials(): Materials {
  return {
    roof: boxMapped({ map: roofTexture(), roughness: 0.94 }, 12, 12),
    white: boxMapped({ map: panelTexture(), roughness: 0.8 }, 3, 3),
    trim: new MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.75 }),
    grey: new MeshStandardMaterial({ color: 0xa9b3bf, roughness: 0.6, metalness: 0.2 }),
    dark: new MeshStandardMaterial({ color: 0x333c49, roughness: 0.7, metalness: 0.2 }),
    glassPane: new MeshStandardMaterial({ color: 0x3f87b8, roughness: 0.08, metalness: 0.75 }),
    guide: guideRed({}),
    red: new MeshStandardMaterial({ color: RED, roughness: 0.55, emissive: new Color(0x3a0402) }),
    yellow: new MeshStandardMaterial({ color: 0xf4b41a, roughness: 0.7 }),
    blue: new MeshStandardMaterial({ color: 0x1769c4, roughness: 0.6 }),
    ribbon: boxMapped({ map: facadeTexture('ribbon'), roughness: 0.55, metalness: 0.05 }, 16, 14),
    grid: boxMapped({ map: facadeTexture('grid'), roughness: 0.6 }, 16, 14),
    glass: boxMapped({ map: facadeTexture('glass'), roughness: 0.12, metalness: 0.6 }, 16, 14),
  };
}
