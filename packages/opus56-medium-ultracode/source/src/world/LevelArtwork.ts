import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { UvRect } from './LevelMeshBuilder';
import { PALETTE } from './Palette';

/** Everything on the course that is painted rather than modelled. */

/** A repeatable sequence, so the course looks the same on every visit. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pen = CanvasRenderingContext2D;

const INK = hex(PALETTE.dark);
const RED = hex(PALETTE.red);
const ORANGE = hex(PALETTE.orange);
const BLUE = hex(PALETTE.blue);
const WHITE = hex(PALETTE.white);
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function hex(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`;
}

function createPen(width: number, height: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

function toTexture(pen: Pen, repeat: boolean): CanvasTexture {
  const texture = new CanvasTexture(pen.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

function rect(pen: Pen, colour: string, x: number, y: number, width: number, height: number): void {
  pen.fillStyle = colour;
  pen.fillRect(x, y, width, height);
}

// ------------------------------------------------------------ concrete surfaces

/** One repeat of the roof texture covers this many metres. */
export const ROOF_METRES = 16;
/** One repeat of the plant room cladding covers this many metres. */
export const CLADDING_METRES = 8;

/** Soft stains that wrap around the texture edges so no repeat shows. */
function paintStains(pen: Pen, size: number, random: () => number, count: number, radius: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const r = radius * (0.35 + random());
    const cx = random() * size;
    const cy = random() * size;
    const strength = alpha * (0.4 + random() * 0.6);
    for (const x of [cx - size, cx, cx + size]) {
      for (const y of [cy - size, cy, cy + size]) {
        if (x + r < 0 || x - r > size || y + r < 0 || y - r > size) continue;
        const gradient = pen.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, `rgba(96,118,140,${strength})`);
        gradient.addColorStop(1, 'rgba(96,118,140,0)');
        pen.fillStyle = gradient;
        pen.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }
}

/** Sun-bleached roof slabs: thin joints, faint patches, a little dirt. */
export function paintRoof(): CanvasTexture {
  const size = 2048;
  const pen = createPen(size, size);
  const random = seededRandom(11);
  rect(pen, '#f8fafb', 0, 0, size, size);

  // Slabs are laid like bricks, each a hair different in tone.
  const columns = 4;
  const rows = 3;
  const w = size / columns;
  const h = size / rows;
  for (let column = 0; column < columns; column++) {
    const shift = column % 2 ? h * 0.5 : 0;
    for (let row = 0; row < rows; row++) {
      const tone = `rgba(120,142,164,${random() * 0.075})`;
      const y = row * h + shift;
      rect(pen, tone, column * w, y, w, h);
      if (y + h > size) rect(pen, tone, column * w, y - size, w, h);
      rect(pen, 'rgba(72,92,114,0.42)', column * w, y % size, w, 3);
      rect(pen, 'rgba(255,255,255,0.9)', column * w, (y % size) + 3, w, 2);
    }
    rect(pen, 'rgba(72,92,114,0.42)', column * w, 0, 3, size);
    rect(pen, 'rgba(255,255,255,0.9)', column * w + 3, 0, 2, size);
  }

  paintStains(pen, size, random, 46, 190, 0.075);
  for (let i = 0; i < 260; i++) {
    const length = 6 + random() * 46;
    pen.save();
    pen.translate(60 + random() * (size - 120), 60 + random() * (size - 120));
    pen.rotate(random() * Math.PI);
    rect(pen, `rgba(80,98,116,${0.06 + random() * 0.17})`, 0, 0, length, 1 + random() * 2.5);
    pen.restore();
  }
  return toTexture(pen, true);
}

/** Plant room cladding: two metre panels with bolted joints and light streaks. */
export function paintCladding(): CanvasTexture {
  const size = 1024;
  const pen = createPen(size, size);
  const random = seededRandom(23);
  rect(pen, '#f1f4f6', 0, 0, size, size);
  const panel = size / 4;
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      rect(pen, `rgba(110,132,154,${random() * 0.09})`, column * panel, row * panel, panel, panel);
      for (const [dx, dy] of [[12, 12], [panel - 14, 12], [12, panel - 14], [panel - 14, panel - 14]]) {
        rect(pen, 'rgba(70,88,106,0.45)', column * panel + dx, row * panel + dy, 4, 4);
      }
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = random() * (size - 12);
    const y = Math.floor(random() * 4) * panel;
    const length = 40 + random() * 150;
    const streak = pen.createLinearGradient(0, y, 0, y + length);
    streak.addColorStop(0, 'rgba(84,104,124,0.16)');
    streak.addColorStop(1, 'rgba(84,104,124,0)');
    pen.fillStyle = streak;
    pen.fillRect(x, y, 3 + random() * 9, length);
  }
  for (let i = 0; i < 4; i++) {
    rect(pen, 'rgba(66,86,106,0.6)', i * panel, 0, 3, size);
    rect(pen, 'rgba(66,86,106,0.6)', 0, i * panel, size, 3);
    rect(pen, '#ffffff', i * panel + 3, 0, 2, size);
    rect(pen, '#ffffff', 0, i * panel + 3, size, 2);
  }
  return toTexture(pen, true);
}

// ------------------------------------------------------------- equipment details

const DETAIL_CELL = 512;
const DETAIL_PAINTERS = {
  /** Fine cooling fins behind a frame. */
  coil(pen: Pen) {
    rect(pen, '#8d99a4', 0, 0, 512, 512);
    rect(pen, '#2c353f', 14, 14, 484, 484);
    for (let x = 18; x < 494; x += 10) rect(pen, '#7c8894', x, 14, 4, 484);
    for (const y of [130, 255, 380]) rect(pen, '#aab4bd', 14, y, 484, 7);
  },
  louvre(pen: Pen) {
    rect(pen, '#dbe1e6', 0, 0, 512, 512);
    rect(pen, '#39444f', 26, 26, 460, 460);
    for (let y = 30; y < 480; y += 38) {
      const slat = pen.createLinearGradient(0, y, 0, y + 27);
      slat.addColorStop(0, '#f6f8fa');
      slat.addColorStop(1, '#a3b0bb');
      pen.fillStyle = slat;
      pen.fillRect(30, y, 452, 27);
    }
  },
  hatch(pen: Pen) {
    rect(pen, '#7d8994', 0, 0, 512, 512);
    rect(pen, '#e4e9ed', 14, 14, 484, 484);
    rect(pen, '#b4bfc8', 44, 44, 424, 424);
    rect(pen, '#eef2f4', 50, 50, 412, 412);
    rect(pen, '#4c5863', 214, 400, 84, 26);
    rect(pen, '#8c98a3', 90, 14, 60, 22);
    rect(pen, '#8c98a3', 362, 14, 60, 22);
  },
  drain(pen: Pen) {
    rect(pen, '#c9d1d8', 0, 0, 512, 512);
    rect(pen, '#2b343d', 34, 34, 444, 444);
    for (let i = 0; i < 8; i++) rect(pen, '#8f9ba6', 34, 60 + i * 54, 444, 24);
  },
  /** Open steel deck for the walkway. */
  grating(pen: Pen) {
    rect(pen, '#3b4650', 0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) rect(pen, '#aeb8c1', x, 0, 9, 512);
    for (let y = 0; y < 512; y += 128) rect(pen, '#d5dce2', 0, y, 512, 11);
  },
  /** Dark rubber and glass-block skylight. */
  skylight(pen: Pen) {
    rect(pen, '#1b2229', 0, 0, 512, 512);
    const random = seededRandom(5);
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 8; column++) {
        const x = 24 + column * 59;
        const y = 24 + row * 59;
        const glow = pen.createRadialGradient(x + 25, y + 25, 3, x + 25, y + 25, 32);
        const light = 176 + Math.floor(random() * 60);
        glow.addColorStop(0, `rgb(${light},${light + 10},${light + 18})`);
        glow.addColorStop(1, '#4a5967');
        pen.fillStyle = glow;
        pen.fillRect(x, y, 50, 50);
      }
    }
  },
  /** Steel access panel with a lock and a small warning label. */
  access(pen: Pen) {
    rect(pen, '#a9b4be', 0, 0, 512, 512);
    rect(pen, '#e9edf0', 8, 8, 496, 496);
    rect(pen, '#c2cbd3', 40, 40, 432, 432);
    rect(pen, '#f0f3f5', 46, 46, 420, 420);
    for (let i = 0; i < 5; i++) rect(pen, '#6d7985', 120, 300 + i * 26, 272, 10);
    rect(pen, '#4a555f', 420, 230, 18, 52);
    rect(pen, ORANGE, 82, 92, 74, 52);
    rect(pen, INK, 92, 104, 54, 8);
    rect(pen, INK, 92, 120, 36, 8);
  },
  /** Repair membrane welded over old concrete. */
  patch(pen: Pen) {
    rect(pen, '#dfe5ea', 0, 0, 512, 512);
    rect(pen, '#c3cdd6', 0, 0, 512, 10);
    rect(pen, '#c3cdd6', 0, 502, 512, 10);
    for (let i = 1; i < 4; i++) rect(pen, '#cfd7de', i * 128, 0, 5, 512);
  },
} satisfies Record<string, (pen: Pen) => void>;

export type DetailName = keyof typeof DETAIL_PAINTERS;
const DETAIL_NAMES = Object.keys(DETAIL_PAINTERS) as DetailName[];
const DETAIL_COLUMNS = 4;
const DETAIL_ROWS = 2;

export function paintDetails(): CanvasTexture {
  const pen = createPen(DETAIL_COLUMNS * DETAIL_CELL, DETAIL_ROWS * DETAIL_CELL);
  DETAIL_NAMES.forEach((name, index) => {
    pen.save();
    pen.translate((index % DETAIL_COLUMNS) * DETAIL_CELL, Math.floor(index / DETAIL_COLUMNS) * DETAIL_CELL);
    DETAIL_PAINTERS[name](pen);
    pen.restore();
  });
  return toTexture(pen, false);
}

export function detailUv(name: DetailName): UvRect {
  const index = DETAIL_NAMES.indexOf(name);
  const x = (index % DETAIL_COLUMNS) * DETAIL_CELL;
  const y = Math.floor(index / DETAIL_COLUMNS) * DETAIL_CELL;
  return atlasUv(x, y, DETAIL_CELL, DETAIL_CELL, DETAIL_COLUMNS * DETAIL_CELL, DETAIL_ROWS * DETAIL_CELL);
}

/** A small inset stops neighbouring cells bleeding in at a distance. */
function atlasUv(x: number, y: number, width: number, height: number, atlasWidth: number, atlasHeight: number): UvRect {
  const inset = 3;
  return {
    left: (x + inset) / atlasWidth,
    right: (x + width - inset) / atlasWidth,
    top: 1 - (y + inset) / atlasHeight,
    bottom: 1 - (y + height - inset) / atlasHeight,
  };
}

// ------------------------------------------------------------- signs and numerals

const SIGN_ATLAS = 2048;

interface Sprite {
  x: number; y: number; width: number; height: number;
  paint: (pen: Pen, width: number, height: number) => void;
}

/** The mark of the game: a tern in flight, drawn from a few straight cuts. */
function paintTern(pen: Pen, x: number, y: number, scale: number, body: string, beak: string): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  const cut = (colour: string, points: ReadonlyArray<readonly [number, number]>): void => {
    pen.fillStyle = colour;
    pen.beginPath();
    for (const [px, py] of points) pen.lineTo(px, py);
    pen.closePath();
    pen.fill();
  };
  // Far wing, near wing, then body with its forked tail.
  cut(body, [[14, 4], [34, -46], [84, -68], [52, -34], [36, 6]]);
  cut(body, [[-18, 14], [-34, -34], [-104, -66], [-8, -46], [22, 6]]);
  cut(body, [[-30, 18], [8, 2], [46, -2], [62, 6], [54, 18], [16, 28], [-34, 30], [-108, 54], [-70, 32], [-112, 30]]);
  cut(beak, [[62, 5], [96, 17], [55, 17]]);
  pen.restore();
}

function text(pen: Pen, content: string, colour: string, px: number, x: number, y: number, weight = 800, align: CanvasTextAlign = 'left'): void {
  pen.font = `${weight} ${px}px ${FONT}`;
  pen.fillStyle = colour;
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.fillText(content, x, y);
}

function circle(pen: Pen, colour: string, x: number, y: number, radius: number): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
}

function numeral(value: number): Sprite {
  return {
    x: (value - 1) * 256, y: 1536, width: 256, height: 384,
    paint: (pen, width) => text(pen, String(value), INK, 430, width / 2, 344, 900, 'center'),
  };
}

const SPRITES = {
  /** Orange travel poster. */
  solvane: {
    x: 0, y: 0, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, ORANGE, 0, 0, width, height);
      circle(pen, '#ffd9a8', 800, 440, 190);
      rect(pen, ORANGE, 600, 340, 424, 14);
      rect(pen, ORANGE, 600, 386, 424, 22);
      rect(pen, WHITE, 0, 440, width, 72);
      text(pen, 'solvane', WHITE, 168, 48, 210);
      text(pen, 'Stay in the light', WHITE, 54, 56, 300, 500);
      text(pen, 'SOLVANE COAST RESORTS', '#d85c0a', 40, 56, 490, 700);
    },
  },
  /** Blue bank with a stepped mark. */
  meridel: {
    x: 1024, y: 0, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, BLUE, 0, 0, width, height);
      for (let i = 0; i < 4; i++) rect(pen, WHITE, 70 + i * 74, 300 - i * 62, 54, 90 + i * 62);
      text(pen, 'Meridel', WHITE, 146, 410, 300);
      text(pen, 'Private bank', '#a9c8f7', 62, 418, 386, 500);
    },
  },
  /** White airline board with a red bird, a nod to the title. */
  aerie: {
    x: 0, y: 512, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, WHITE, 0, 0, width, height);
      paintTern(pen, 238, 262, 1.75, INK, RED);
      text(pen, 'aerie', INK, 200, 446, 290, 900);
      text(pen, 'Pole to pole, daily', '#66737f', 54, 456, 372, 500);
      rect(pen, INK, 0, 0, width, 14);
      rect(pen, INK, 0, 498, width, 14);
    },
  },
  /** Near-black board with a concentric mark. */
  orbel: {
    x: 1024, y: 512, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, INK, 0, 0, width, height);
      for (let i = 0; i < 6; i++) circle(pen, i % 2 ? INK : WHITE, 240, 256, 180 - i * 30);
      text(pen, 'ORBEL', WHITE, 164, 470, 270, 900);
      text(pen, 'Sound systems', '#9fb0bf', 58, 478, 352, 500);
    },
  },
  /** Yellow and white grocer. */
  tavola: {
    x: 0, y: 1024, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, WHITE, 0, 0, width, height);
      rect(pen, hex(PALETTE.yellow), 0, 0, 400, height);
      circle(pen, ORANGE, 200, 256, 128);
      rect(pen, WHITE, 188, 60, 24, 392);
      text(pen, 'Távola', INK, 170, 450, 290, 900);
      text(pen, 'Open from first light', '#66737f', 52, 458, 372, 500);
    },
  },
  /** Pale blue board of drifting stripes. */
  nimbra: {
    x: 1024, y: 1024, width: 1024, height: 512,
    paint(pen, width, height) {
      rect(pen, '#2f9be0', 0, 0, width, height);
      pen.strokeStyle = 'rgba(255,255,255,0.4)';
      pen.lineWidth = 22;
      for (let i = 0; i < 9; i++) {
        pen.beginPath();
        pen.moveTo(-20, 60 + i * 62);
        pen.bezierCurveTo(320, -50 + i * 62, 640, 190 + i * 62, 1044, 20 + i * 62);
        pen.stroke();
      }
      text(pen, 'NIMBRA', WHITE, 190, 512, 296, 900, 'center');
      text(pen, 'CLEAR WATER', WHITE, 56, 512, 390, 700, 'center');
    },
  },
  '1': numeral(1),
  '2': numeral(2),
  '3': numeral(3),
  '4': numeral(4),
  '5': numeral(5),
  '6': numeral(6),
  /** Name of the game in plain black, for bare walls. */
  wordmark: {
    x: 1536, y: 1536, width: 512, height: 224,
    paint: (pen, width) => text(pen, 'TERN', INK, 170, width / 2, 172, 900, 'center'),
  },
  emblem: {
    x: 1536, y: 1770, width: 512, height: 278,
    paint: (pen, width) => paintTern(pen, width / 2 - 4, 148, 1.9, INK, RED),
  },
} satisfies Record<string, Sprite>;

export type SignName = keyof typeof SPRITES;

export function paintSigns(): CanvasTexture {
  const pen = createPen(SIGN_ATLAS, SIGN_ATLAS);
  for (const sprite of Object.values(SPRITES) as Sprite[]) {
    pen.save();
    pen.translate(sprite.x, sprite.y);
    pen.beginPath();
    pen.rect(0, 0, sprite.width, sprite.height);
    pen.clip();
    sprite.paint(pen, sprite.width, sprite.height);
    pen.restore();
  }
  return toTexture(pen, false);
}

export function signUv(name: SignName): UvRect {
  const { x, y, width, height } = SPRITES[name];
  return atlasUv(x, y, width, height, SIGN_ATLAS, SIGN_ATLAS);
}

/** Height divided by width. */
export function signAspect(name: SignName): number {
  return SPRITES[name].height / SPRITES[name].width;
}
