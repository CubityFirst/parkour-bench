/**
 * Rooftop billboards for invented Halden Reach businesses, painted on a canvas atlas and merged into a
 * single mesh.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Billboard } from './layout.ts';

const COLUMNS = 4;
const ROWS = 3;
const CELL_W = 512;
const CELL_H = 256;
/** The last cell is flat frame grey, used by the backs and edges of the panels. */
const FRAME_CELL = COLUMNS * ROWS - 1;

const FONT = '"Helvetica Neue", "Segoe UI", Arial, sans-serif';

type Draw = (g: CanvasRenderingContext2D) => void;

const fill = (g: CanvasRenderingContext2D, colour: string): void => {
  g.fillStyle = colour;
  g.fillRect(0, 0, CELL_W, CELL_H);
};

const text = (g: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, colour: string, weight = 800): void => {
  g.fillStyle = colour;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textBaseline = 'alphabetic';
  g.fillText(value, x, y, CELL_W - x - 18);
};

const ARTWORK: Draw[] = [
  (g) => {
    fill(g, '#f2860d');
    // Two white peaks and a rising sun.
    g.fillStyle = '#ffd9a3';
    g.beginPath();
    g.arc(414, 76, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(286, 232);
    g.lineTo(384, 96);
    g.lineTo(432, 164);
    g.lineTo(458, 134);
    g.lineTo(512, 214);
    g.lineTo(512, 232);
    g.fill();
    text(g, 'HIGHLINE', 34, 112, 66, '#ffffff');
    text(g, 'climbing hall', 36, 160, 34, '#fff2df', 600);
    text(g, 'open late', 36, 206, 30, '#7c3d00', 700);
  },
  (g) => {
    fill(g, '#1257a8');
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(300 + i * 24, 40 + i * 40);
      g.lineTo(512, 20 + i * 40);
      g.lineTo(512, 40 + i * 40);
      g.lineTo(320 + i * 24, 62 + i * 40);
      g.fill();
    }
    text(g, 'NORTHWIND', 34, 122, 62, '#ffffff');
    text(g, 'AIR', 34, 188, 62, '#9fd0ff');
    text(g, 'over the Reach in nine minutes', 34, 230, 24, '#cfe6ff', 500);
  },
  (g) => {
    fill(g, '#f4f6f8');
    g.strokeStyle = '#101820';
    g.lineWidth = 22;
    g.beginPath();
    g.arc(104, 128, 62, 0.3, Math.PI * 1.85);
    g.stroke();
    g.fillStyle = '#f2860d';
    g.beginPath();
    g.arc(104, 128, 20, 0, Math.PI * 2);
    g.fill();
    text(g, 'LUMEN', 196, 140, 80, '#101820');
    text(g, 'light for late shifts', 200, 188, 32, '#56606e', 500);
  },
  (g) => {
    fill(g, '#ef6a14');
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(108, 34);
    g.lineTo(178, 118);
    g.lineTo(108, 222);
    g.lineTo(38, 118);
    g.closePath();
    g.fill();
    g.strokeStyle = '#ef6a14';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(108, 34);
    g.lineTo(108, 222);
    g.moveTo(38, 118);
    g.lineTo(178, 118);
    g.stroke();
    text(g, 'KITE & CO', 208, 134, 64, '#ffffff');
    text(g, 'parcels by rooftop', 212, 180, 32, '#ffe9d6', 500);
  },
  (g) => {
    fill(g, '#0d2b4e');
    g.fillStyle = '#e8eef6';
    for (let i = 0; i < 4; i++) g.fillRect(34 + i * 40, 78, 22, 110);
    g.fillRect(24, 58, 162, 16);
    g.fillRect(24, 192, 162, 16);
    text(g, 'PILLAR', 214, 124, 72, '#ffffff');
    text(g, 'savings bank', 218, 172, 40, '#8fb8e8', 500);
  },
  (g) => {
    fill(g, '#0b7f8c');
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.16 + i * 0.08})`;
      g.lineWidth = 10;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16) g.lineTo(x, 160 + i * 20 + Math.sin(x / 44 + i) * 9);
      g.stroke();
    }
    text(g, 'HALDEN WATER', 34, 98, 56, '#ffffff');
    text(g, 'straight from the hills', 36, 138, 30, '#d5f4f6', 500);
  },
  (g) => {
    fill(g, '#f4f6f8');
    g.fillStyle = '#f2860d';
    for (let i = 0; i < 6; i++) g.fillRect(i * 96, 0, 48, 34);
    for (let i = 0; i < 6; i++) g.fillRect(i * 96 + 48, 222, 48, 34);
    text(g, 'LINE SEVEN', 40, 128, 74, '#101820');
    text(g, 'a train every four minutes', 44, 176, 32, '#c95f00', 600);
  },
  (g) => {
    fill(g, '#14324f');
    g.fillStyle = '#ffb12a';
    g.fillRect(0, 196, 512, 60);
    text(g, 'MOSS & MAPLE', 34, 104, 56, '#ffffff');
    text(g, 'coffee on every corner', 36, 152, 32, '#a9c6e0', 500);
    text(g, 'OPEN FROM FIVE', 36, 240, 34, '#14324f');
  },
  (g) => {
    fill(g, '#eef1f5');
    g.fillStyle = '#1b6ed0';
    g.fillRect(0, 0, 150, 256);
    g.fillStyle = '#ffffff';
    g.fillRect(58, 44, 34, 150);
    g.fillRect(40, 60, 70, 14);
    g.fillRect(46, 194, 58, 20);
    text(g, 'HALDEN', 184, 108, 66, '#14324f');
    text(g, 'TRANSIT', 184, 174, 66, '#1b6ed0');
    text(g, 'ride the whole city', 186, 214, 26, '#56606e', 500);
  },
];

/** The steelwork behind a panel, so that seen from the back it is not a featureless dark slab. */
function paintBack(g: CanvasRenderingContext2D): void {
  fill(g, '#8a94a5');
  const line = (x0: number, y0: number, x1: number, y1: number): void => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  g.strokeStyle = '#6a7486';
  g.lineWidth = 7;
  for (let x = 0; x < CELL_W; x += 128) {
    line(x, 0, x + 128, CELL_H);
    line(x + 128, 0, x, CELL_H);
  }
  g.strokeStyle = '#4c5668';
  g.lineWidth = 12;
  for (let x = 0; x <= CELL_W; x += 128) line(x, 0, x, CELL_H);
  for (let y = 0; y <= CELL_H; y += CELL_H / 2) line(0, y, CELL_W, y);
}

function paintAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL_W;
  canvas.height = ROWS * CELL_H;
  const g = canvas.getContext('2d')!;
  for (let cell = 0; cell < COLUMNS * ROWS; cell++) {
    g.save();
    g.translate((cell % COLUMNS) * CELL_W, Math.floor(cell / COLUMNS) * CELL_H);
    g.beginPath();
    g.rect(0, 0, CELL_W, CELL_H);
    g.clip();
    const art = ARTWORK[cell];
    if (art) {
      art(g);
      g.strokeStyle = 'rgba(20,28,40,0.55)';
      g.lineWidth = 10;
      g.strokeRect(0, 0, CELL_W, CELL_H);
    } else if (cell === FRAME_CELL) {
      paintBack(g);
    }
    g.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Remap the UVs of one box face (four vertices) into an atlas cell, inset to avoid bleeding. */
function setFaceCell(uv: THREE.BufferAttribute, face: number, cell: number): void {
  const column = cell % COLUMNS;
  const row = Math.floor(cell / COLUMNS);
  const inset = 2;
  const u0 = (column * CELL_W + inset) / (COLUMNS * CELL_W);
  const u1 = ((column + 1) * CELL_W - inset) / (COLUMNS * CELL_W);
  const v0 = 1 - ((row + 1) * CELL_H - inset) / (ROWS * CELL_H);
  const v1 = 1 - (row * CELL_H + inset) / (ROWS * CELL_H);
  for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
}

export function createBillboards(boards: Billboard[]): THREE.Mesh | null {
  if (boards.length === 0) return null;
  const texture = paintAtlas();
  const parts = boards.map((board) => {
    const geometry = new THREE.BoxGeometry(board.width, board.height, 0.3);
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    // BoxGeometry faces are ordered +X, -X, +Y, -Y, +Z, -Z.
    for (let face = 0; face < 6; face++) setFaceCell(uv, face, face === 4 ? board.art % ARTWORK.length : FRAME_CELL);
    geometry.rotateY(board.yaw).translate(board.x, board.y, board.z);
    return geometry;
  });
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.6,
    metalness: 0,
    // Printed panels stay legible when the sun is behind them.
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
