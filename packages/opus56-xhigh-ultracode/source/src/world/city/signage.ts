import * as THREE from 'three';
import type { GeometryBatch } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import { canvasTexture } from '../../render/textures';
import { TAU } from '../../util/math';
import { bufferGeometry } from './prism';

/**
 * Advertising for a city that does not exist: abstract posters and signs in an invented script.
 * All graphics share one atlas, so every board in the city is part of the same mesh.
 */
const ATLAS = { w: 2048, h: 1024 };

interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Wide posters, 2:1. */
const POSTERS = 8;
/** Tall blade signs, 1:4. */
const BLADES = 4;

const posterCell = (i: number): Cell => ({ x: (i % 2) * 512, y: Math.floor(i / 2) * 256, w: 512, h: 256 });
const bladeCell = (i: number): Cell => ({ x: 1024 + i * 256, y: 0, w: 256, h: 1024 });

type Brush = CanvasRenderingContext2D;

const ORANGE = '#f57c14';
const YELLOW = '#f6b81c';
const BLUE = '#1c62c4';
const NAVY = '#12305e';
const TEAL = '#18a7a0';
const WHITE = '#fbfcfc';
const INK = '#262d36';

/** One character of the invented script: strokes on a 3 x 3 grid, always readable as "writing". */
function glyph(c: Brush, x: number, y: number, size: number, random: () => number): void {
  const step = size / 2.6;
  const at = (k: number): number => k * step;
  c.lineWidth = size * 0.13;
  c.lineCap = 'butt';
  c.beginPath();
  const spine = random() < 0.5 ? 0 : 2;
  c.moveTo(x + at(spine), y);
  c.lineTo(x + at(spine), y + at(2));
  const rungs = random() < 0.5 ? [0, 2] : [0, 1];
  for (const k of rungs) {
    c.moveTo(x - c.lineWidth / 2, y + at(k));
    c.lineTo(x + at(2) + c.lineWidth / 2, y + at(k));
  }
  if (random() < 0.6) {
    c.moveTo(x + at(1), y + at(random() < 0.5 ? 0 : 1));
    c.lineTo(x + at(1), y + at(2));
  } else {
    c.moveTo(x + at(2), y + at(1));
    c.lineTo(x + at(spine === 0 ? 1 : 0), y + at(2));
  }
  c.stroke();
}

function writing(c: Brush, x: number, y: number, size: number, count: number, color: string, random: () => number): void {
  c.strokeStyle = color;
  for (let i = 0; i < count; i++) glyph(c, x + i * size * 1.12, y, size, random);
}

function disc(c: Brush, x: number, y: number, r: number, color: string, from = 0, to = TAU): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, from, to);
  c.fill();
}

function block(c: Brush, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function band(c: Brush, points: [number, number][], color: string): void {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.fill();
}

/** Each poster is drawn in a 512 x 256 box. */
const POSTER_ART: readonly ((c: Brush, random: () => number) => void)[] = [
  // Noon: a rising disc cut by horizontal stripes.
  (c) => {
    block(c, 0, 0, 512, 256, ORANGE);
    disc(c, 256, 196, 138, WHITE, Math.PI, TAU);
    for (const y of [178, 154, 134, 118]) block(c, 100, y, 312, 9, ORANGE);
    block(c, 0, 196, 512, 60, WHITE);
    block(c, 0, 210, 512, 10, ORANGE);
  },
  // Quarter arcs on blue.
  (c, random) => {
    block(c, 0, 0, 512, 256, BLUE);
    [200, 158, 116, 74].forEach((r, i) => disc(c, 0, 256, r, i % 2 ? BLUE : WHITE, -Math.PI / 2, 0));
    writing(c, 262, 70, 46, 4, WHITE, random);
    block(c, 260, 150, 206, 12, YELLOW);
    block(c, 260, 176, 130, 12, WHITE);
  },
  // Two-tone notice board.
  (c, random) => {
    block(c, 0, 0, 512, 256, WHITE);
    block(c, 0, 138, 512, 118, ORANGE);
    writing(c, 38, 36, 68, 6, ORANGE, random);
    writing(c, 40, 170, 36, 7, WHITE, random);
    disc(c, 442, 196, 30, WHITE);
    disc(c, 442, 196, 15, ORANGE);
  },
  // Slow waves.
  (c) => {
    block(c, 0, 0, 512, 256, WHITE);
    [TEAL, '#6fcac5', NAVY].forEach((color, i) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, 256);
      for (let x = 0; x <= 512; x += 8) c.lineTo(x, 118 + i * 44 + Math.sin(x / 62 + i * 1.7) * 24);
      c.lineTo(512, 256);
      c.fill();
    });
    disc(c, 398, 62, 34, YELLOW);
  },
  // Big quarter turn on yellow.
  (c, random) => {
    block(c, 0, 0, 512, 256, YELLOW);
    disc(c, 356, 128, 104, INK);
    disc(c, 356, 128, 62, YELLOW);
    block(c, 356, 24, 110, 104, YELLOW);
    writing(c, 44, 52, 52, 3, INK, random);
    block(c, 42, 150, 150, 14, INK);
    block(c, 42, 178, 96, 14, INK);
  },
  // Calendar of coloured dots.
  (c) => {
    block(c, 0, 0, 512, 256, WHITE);
    const colors = [ORANGE, BLUE, YELLOW, TEAL, NAVY];
    for (let i = 0; i < 9; i++) {
      for (let k = 0; k < 4; k++) disc(c, 56 + i * 50, 53 + k * 50, (i * 3 + k * 5) % 4 === 0 ? 9 : 19, colors[(i + k * 2) % 5]);
    }
  },
  // Paper peaks.
  (c, random) => {
    block(c, 0, 0, 512, 256, NAVY);
    disc(c, 150, 92, 44, ORANGE);
    band(c, [[0, 256], [140, 96], [250, 256]], WHITE);
    band(c, [[140, 96], [190, 256], [250, 256]], '#a9c4de');
    band(c, [[170, 256], [288, 134], [400, 256]], '#dbe7f1');
    band(c, [[288, 134], [326, 256], [400, 256]], '#7f9fc2');
    writing(c, 330, 44, 42, 3, WHITE, random);
  },
  // Leaning bars.
  (c, random) => {
    block(c, 0, 0, 512, 256, INK);
    [ORANGE, YELLOW, WHITE, TEAL].forEach((color, i) => {
      const x = 50 + i * 54;
      band(c, [[x, 214], [x + 52, 42], [x + 86, 42], [x + 34, 214]], color);
    });
    writing(c, 338, 92, 40, 3, WHITE, random);
    block(c, 336, 160, 118, 10, ORANGE);
  },
];

const BLADE_COLORS: readonly [string, string][] = [[ORANGE, WHITE], [WHITE, BLUE], [NAVY, WHITE], [YELLOW, INK]];

/** Builds the boards. Frames and posts are drawn by whoever places the sign. */
export class Signage {
  private readonly material: THREE.MeshStandardMaterial;

  constructor(
    private readonly batch: GeometryBatch,
    materials: Materials,
  ) {
    const atlas = materials.track(
      canvasTexture(ATLAS.w, ATLAS.h, { x: 1, y: 1 }, 77, (c, _size, random) => {
        POSTER_ART.forEach((art, i) => {
          const cell = posterCell(i);
          c.save();
          c.beginPath();
          c.rect(cell.x, cell.y, cell.w, cell.h);
          c.clip();
          c.translate(cell.x, cell.y);
          art(c, random);
          c.restore();
        });
        BLADE_COLORS.forEach(([ground, ink], i) => {
          const cell = bladeCell(i);
          block(c, cell.x, cell.y, cell.w, cell.h, ground);
          block(c, cell.x + 22, cell.y + 22, cell.w - 44, 12, ink);
          block(c, cell.x + 22, cell.y + cell.h - 34, cell.w - 44, 12, ink);
          c.strokeStyle = ink;
          for (let k = 0; k < 5; k++) glyph(c, cell.x + 62, cell.y + 78 + k * 178, 164, random);
        });
      }),
    );
    // Printed film has a faint glow of its own, so the colours survive on the shaded side.
    this.material = materials.decal({ map: atlas, roughness: 0.55, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.5 });
  }

  /** Poster centred on (x, y, z), facing local +Z of `yaw`. */
  poster(index: number, x: number, y: number, z: number, w: number, h: number, yaw: number): void {
    this.face(posterCell(index % POSTERS), x, y, z, w, h, yaw);
  }

  blade(index: number, x: number, y: number, z: number, w: number, h: number, yaw: number): void {
    this.face(bladeCell(index % BLADES), x, y, z, w, h, yaw);
  }

  private face(cell: Cell, x: number, y: number, z: number, w: number, h: number, yaw: number): void {
    const inset = 3;
    const u0 = (cell.x + inset) / ATLAS.w;
    const u1 = (cell.x + cell.w - inset) / ATLAS.w;
    const v1 = 1 - (cell.y + inset) / ATLAS.h;
    const v0 = 1 - (cell.y + cell.h - inset) / ATLAS.h;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const position: number[] = [];
    for (const [lx, ly] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
      position.push(x + lx * cos, y + ly, z - lx * sin);
    }
    const normal = Array.from({ length: 4 }, () => [sin, 0, cos]).flat();
    const geometry = bufferGeometry(position, normal, [u0, v0, u1, v0, u1, v1, u0, v1], new Array<number>(12).fill(1), [0, 1, 2, 0, 2, 3]);
    this.batch.add(this.material, geometry, IDENTITY);
  }
}

const IDENTITY = new THREE.Matrix4();
