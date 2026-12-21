import {
  CanvasTexture, type InstancedMesh, InstancedBufferAttribute, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
} from 'three';
import { applyCityShading } from './CityShading';
import type { InstanceBatch } from './CityKit';

/**
 * Rooftop advertising for companies that do not exist. All posters share one
 * texture and one draw call: each instance picks its cell of the sheet.
 */
const COLUMNS = 2;
const ROWS = 4;
const CELL_WIDTH = 512;
const CELL_HEIGHT = 256;

export const BILLBOARD_COUNT = COLUMNS * ROWS;

type Poster = (c: CanvasRenderingContext2D) => void;

const word = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, weight = 800): void => {
  c.font = `${weight} ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  c.fillStyle = colour;
  c.fillText(text, x, y);
};

const disc = (c: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string): void => {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
};

const sheet = (c: CanvasRenderingContext2D, colour: string): void => {
  c.fillStyle = colour;
  c.fillRect(0, 0, CELL_WIDTH, CELL_HEIGHT);
};

const POSTERS: Poster[] = [
  (c) => {
    sheet(c, '#ff7a1a');
    for (let i = 0; i < 4; i++) disc(c, 400, 128, 104 - i * 26, i % 2 ? '#ff7a1a' : '#ffffff');
    word(c, 'ovelo', 28, 150, 92, '#ffffff');
  },
  (c) => {
    sheet(c, '#1c57c9');
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) c.fillRect(40 + i * 46, 60 + i * 18, 30, 136 - i * 18);
    word(c, 'STRATA', 248, 196, 64, '#ffffff');
  },
  (c) => {
    sheet(c, '#f7f9fb');
    c.fillStyle = '#ff7a1a';
    c.fillRect(0, 168, CELL_WIDTH, 88);
    word(c, 'Halden Kiosk', 30, 116, 72, '#ff7a1a');
    word(c, 'open until late', 32, 226, 42, '#ffffff', 600);
  },
  (c) => {
    sheet(c, '#15191e');
    c.strokeStyle = '#ffffff';
    c.lineWidth = 20;
    c.beginPath();
    c.arc(118, 128, 66, 0.6, Math.PI * 2 - 0.6);
    c.stroke();
    word(c, 'Corvane', 216, 152, 68, '#ffffff', 600);
  },
  (c) => {
    sheet(c, '#ffc21f');
    word(c, 'mm', 20, 190, 230, '#15191e', 900);
    word(c, 'morgen', 372, 210, 34, '#15191e', 700);
  },
  (c) => {
    sheet(c, '#2f9fe0');
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, 256);
    c.bezierCurveTo(140, 90, 230, 250, 512, 70);
    c.lineTo(512, 256);
    c.fill();
    word(c, 'Fjordline', 34, 92, 74, '#ffffff');
  },
  (c) => {
    sheet(c, '#eef2f5');
    disc(c, 118, 128, 78, '#1c57c9');
    c.fillStyle = '#eef2f5';
    c.fillRect(30, 118, 180, 20);
    word(c, 'NODUM', 226, 156, 74, '#15191e');
  },
  (c) => {
    sheet(c, '#ff7a1a');
    c.fillStyle = '#15191e';
    c.beginPath();
    c.moveTo(300, 256);
    c.lineTo(420, 0);
    c.lineTo(512, 0);
    c.lineTo(512, 256);
    c.fill();
    word(c, 'Tak&', 28, 118, 96, '#ffffff', 900);
    word(c, 'Sol', 28, 214, 96, '#ffffff', 900);
  },
];

export function createBillboardMaterial(): MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL_WIDTH;
  canvas.height = ROWS * CELL_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('A 2D canvas is needed to paint the city.');
  POSTERS.forEach((paint, i) => {
    context.save();
    context.translate((i % COLUMNS) * CELL_WIDTH, Math.floor(i / COLUMNS) * CELL_HEIGHT);
    context.beginPath();
    context.rect(0, 0, CELL_WIDTH, CELL_HEIGHT);
    context.clip();
    paint(context);
    context.restore();
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;

  const material = new MeshStandardMaterial({ map, roughness: 0.7 });
  material.name = 'city-billboards';
  material.onBeforeCompile = (shader) => {
    applyCityShading(shader);
    shader.vertexShader = `attribute float posterCell;\n${shader.vertexShader}`.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec2 posterAt = vec2(mod(posterCell, ${COLUMNS}.0), ${ROWS - 1}.0 - floor(posterCell / ${COLUMNS}.0));
      vMapUv = (posterAt + uv) / vec2(${COLUMNS}.0, ${ROWS}.0);`);
  };
  material.customProgramCacheKey = () => 'city-billboards';
  return material;
}

/** posters[i] is the sheet cell shown by the batch's i-th placement. */
export function buildBillboards(batch: InstanceBatch, posters: number[], material: MeshStandardMaterial): InstancedMesh {
  const geometry = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geometry.setAttribute('posterCell', new InstancedBufferAttribute(new Float32Array(posters), 1));
  return batch.build('billboards', geometry, material);
}
