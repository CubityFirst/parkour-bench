import { BLOCK, FINE, ROUND, SERIF, drawCaption, drawWord } from './lettering';

/**
 * The posters: flat shapes in a handful of inks, each built around one idea.
 * Every advert is for an invented company. Red belongs to the course, so only
 * the course's own two boards use it.
 */

type Pen = CanvasRenderingContext2D;

export interface Artwork {
  /** Size the design is laid out at. Only the proportions matter to the sign. */
  width: number;
  height: number;
  /** Paint for the edge of the board. Left out, the board gets a metal frame. */
  edge?: string;
  /** Main colour, which also covers a margin all round so that nothing else shows at the edges. */
  ground: string;
  /** Draws over the ground. Shapes that touch the edge should carry on past it. */
  draw(g: Pen): void;
}

const INK = '#141b24';
const PAPER = '#f6f7f5';
const NAVY = '#0d2a55';
const COBALT = '#1450cc';
const SKY = '#58b5ee';
const MIST = '#cde5f4';
const ORANGE = '#f67c1c';
const YELLOW = '#ffc420';
const RED = '#e3121a';

const TURN = Math.PI * 2;

function rect(g: Pen, x: number, y: number, w: number, h: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function disc(g: Pen, x: number, y: number, r: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TURN);
  g.fill();
}

/** A circle drawn as a line, or part of one: angles run clockwise from three o'clock. */
function ring(g: Pen, x: number, y: number, r: number, width: number, color: string, from = 0, to = TURN): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'butt';
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.stroke();
}

/** Any outline, as an SVG path. */
function shape(g: Pen, path: string, color: string): void {
  g.fillStyle = color;
  g.fill(new Path2D(path));
}

// --- Landscape adverts, 1400 x 600 -----------------------------------------------------

/** Telecoms. A sun with satellites, each parting its own ring as it goes round. */
function orbital(g: Pen): void {
  const [x, y] = [1112, 300];
  const satellites = [[138, 0.7, 26, YELLOW], [244, 3.75, 34, PAPER], [350, 2.45, 40, ORANGE], [456, 4.15, 30, PAPER]] as const;
  for (const [orbit, angle, size, color] of satellites) {
    const clear = (size + 22) / orbit;
    ring(g, x, y, orbit, 30, PAPER, angle + clear, angle + TURN - clear);
    disc(g, x + Math.cos(angle) * orbit, y + Math.sin(angle) * orbit, size, color);
  }
  disc(g, x, y, 70, ORANGE);
  g.fillStyle = PAPER;
  drawWord(g, ROUND, 'orbital', { x: 84, y: 366, width: 520 });
  drawCaption(g, 'Every signal, everywhere', { x: 88, y: 450, width: 404 });
}

/** Lighting and energy. The whole advert is what the lamp shows you. */
function lumenor(g: Pen): void {
  shape(g, 'M604 168H796L1600 660H-200Z', YELLOW);
  rect(g, 694, -60, 12, 140, PAPER);
  shape(g, 'M604 168A96 96 0 0 1 796 168Z', PAPER);
  shape(g, 'M660 168A40 40 0 0 0 740 168Z', PAPER);
  g.fillStyle = INK;
  drawWord(g, BLOCK, 'LUMENOR', { x: 700, y: 476, width: 760, align: 'centre' });
  drawCaption(g, 'Tomorrow, switched on', { x: 700, y: 548, width: 424, align: 'centre' });
}

/** Sea freight. A loaded ship, low in the water, too long for its poster. */
function nordvik(g: Pen): void {
  const deck = 330;
  const stacks = [2, 3, 4, 4, 3, 4, 4, 4, 2, 3, 4];
  const paints = [PAPER, COBALT, YELLOW, NAVY, PAPER, SKY, COBALT];
  stacks.forEach((height, column) => {
    for (let row = 0; row < height; row++) {
      rect(g, 210 + column * 86, deck - 50 * (row + 1), 80, 44, paints[(column * 3 + row * 5) % paints.length]!);
    }
  });
  rect(g, 1180, 92, 120, 260, PAPER);
  rect(g, 1156, 92, 168, 26, PAPER);
  rect(g, 1180, 132, 120, 26, INK);
  rect(g, 1326, 190, 200, 160, PAPER);
  shape(g, 'M62 306H214V330H1500V560H176C130 480 92 400 62 306Z', INK);
  g.fillStyle = PAPER;
  drawWord(g, BLOCK, 'NORDVIK', { x: 250, y: 484, width: 640 });
  rect(g, -60, 514, 1520, 160, NAVY);
  g.fillStyle = PAPER;
  drawCaption(g, 'Sea freight to every coast', { x: 250, y: 570, width: 398 });
}

/** Private bank. An owl that has not missed a thing. */
function pallas(g: Pen): void {
  const x = 1090;
  shape(g, `M${x - 250} 660V250C${x - 250} 180 ${x - 262} 120 ${x - 290} 62C${x - 190} 92 ${x - 90} 118 ${x} 118S${x + 190} 92 ${x + 290} 62C${x + 262} 120 ${x + 250} 180 ${x + 250} 250V660Z`, PAPER);
  for (let row = 0; row < 4; row++) {
    for (let i = -3; i <= 3; i++) {
      const at = x + (i + (row % 2) / 2) * 84;
      if (Math.abs(at - x) > 215) continue;
      ring(g, at, 452 + row * 46, 34, 15, row % 2 ? SKY : COBALT, 0, Math.PI);
    }
  }
  for (const side of [-1, 1]) {
    disc(g, x + side * 118, 282, 128, NAVY);
    disc(g, x + side * 118, 282, 104, YELLOW);
    disc(g, x + side * 118, 282, 62, INK);
    disc(g, x + side * 118 + 24, 258, 17, PAPER);
  }
  shape(g, `M${x} 300 ${x + 40} 372 ${x} 452 ${x - 40} 372Z`, ORANGE);
  g.fillStyle = PAPER;
  drawWord(g, SERIF, 'PALLAS', { x: 92, y: 350, width: 600 });
  g.fillStyle = YELLOW;
  drawCaption(g, 'PRIVATE BANK', { x: 94, y: 440, width: 360, spacing: 0.24 });
}

/** Sparkling water. */
function solvane(g: Pen): void {
  shape(g, 'M900 172H1240L1204 660H936Z', PAPER);
  shape(g, 'M924 262H1216L1186 660H954Z', COBALT);
  const bubbles = [
    [1000, 540, 30], [1090, 584, 18], [1148, 508, 38], [1062, 462, 22], [986, 420, 16], [1118, 392, 26], [1024, 344, 34],
    [1168, 322, 16], [1092, 292, 12],
  ] as const;
  for (const [x, y, r] of bubbles) disc(g, x, y, r, r > 24 ? PAPER : SKY);
  for (const [x, y, r] of [[1010, 118, 24], [1084, 62, 36], [962, 44, 15], [1022, -6, 22]] as const) disc(g, x, y, r, PAPER);
  // A slice of orange on the rim.
  const [ox, oy] = [1226, 184];
  disc(g, ox, oy, 112, ORANGE);
  disc(g, ox, oy, 96, PAPER);
  for (let i = 0; i < 8; i++) {
    const [from, to] = [(i / 8) * TURN + 0.07, ((i + 1) / 8) * TURN - 0.07];
    const middle = (from + to) / 2;
    g.fillStyle = ORANGE;
    g.beginPath();
    g.moveTo(ox + Math.cos(middle) * 14, oy + Math.sin(middle) * 14);
    g.arc(ox, oy, 84, from, to);
    g.fill();
  }
  g.fillStyle = PAPER;
  drawWord(g, ROUND, 'solvane', { x: 86, y: 360, width: 640, pen: 14 });
  g.fillStyle = NAVY;
  drawCaption(g, 'Water with something to say', { x: 88, y: 446, width: 470 });
}

/** Harbour homes. The waterline runs through the skyline and through the name. */
function tidewater(g: Pen): void {
  const line = 300;
  rect(g, -60, line, 1520, 360, COBALT);
  shape(g, `M1010 ${line}A150 150 0 0 1 1310 ${line}Z`, ORANGE);
  const towers = [[900, 92, 150, NAVY], [1000, 74, 214, SKY], [1082, 110, 118, YELLOW], [1200, 84, 252, INK], [1292, 150, 168, NAVY]] as const;
  for (const [x, w, h, color] of towers) {
    rect(g, x, line - h, w, h, color);
    const glass = color === YELLOW || color === SKY ? INK : PAPER;
    for (let y = line - h + 20; y < line - 24; y += 26) rect(g, x + 12, y, w - 24, 8, glass);
    // Its reflection breaks up on the way down.
    for (let i = 0; i < 6; i++) {
      const depth = 14 + i * 24;
      if (depth > h * 0.8) break;
      rect(g, x + (i % 2 ? 10 : -6), line + depth, w - i * 5, 13 - i, color === NAVY || color === INK ? NAVY : color);
    }
  }
  g.fillStyle = NAVY;
  drawWord(g, BLOCK, 'TIDE', { x: 84, y: line - 24, width: 416 });
  g.fillStyle = PAPER;
  drawWord(g, BLOCK, 'WATER', { x: 80, y: line + 24 + 150, width: 688 });
  drawCaption(g, 'Homes on the harbour', { x: 86, y: 546, width: 350 });
}

// --- Portrait adverts, 600 x 1200 -------------------------------------------------------

/** Airline. The falcon the company is named after, crossing the sun. */
function kestrel(g: Pen): void {
  disc(g, 330, 372, 214, YELLOW);
  g.save();
  g.translate(322, 392);
  g.rotate(0.62);
  // Its trail, in the airline's stripes.
  [ORANGE, PAPER, NAVY].forEach((color, i) => rect(g, -42 + i * 28, 120, 28, 1400, color));
  const half = 'M0-122C16-120 25-108 26-88 60-112 100-126 136-124 214-118 288-66 336 4 268-32 204-40 152-28 104-14 58 10 30 44L46 168C32 178 14 182 0 182Z';
  const both = new Path2D(half);
  both.addPath(new Path2D(half), new DOMMatrix([-1, 0, 0, 1, 0, 0]));
  g.fillStyle = PAPER;
  g.fill(both);
  g.save();
  g.clip(both);
  for (const side of [-1, 1]) shape(g, `M${side * 214}-200H${side * 400}V200H${side * 262}Z`, INK);
  rect(g, -80, 138, 160, 18, INK);
  g.restore();
  disc(g, 0, -92, 27, ORANGE);
  shape(g, 'M-12-112 0-140 12-112Z', INK);
  g.restore();
  rect(g, -60, 860, 720, 400, NAVY);
  g.fillStyle = PAPER;
  drawWord(g, BLOCK, 'KESTREL', { x: 58, y: 1022, width: 470, slant: 0.2 });
  g.fillStyle = YELLOW;
  drawCaption(g, 'Above it all, every day', { x: 62, y: 1098, width: 336 });
}

/** Architects. A page of their favourite parts. */
function atelier(g: Pen): void {
  const M = 200;
  const tiles: readonly ((x: number, y: number) => void)[] = [
    // Arch, stair, quarter dome.
    (x, y) => shape(g, `M${x + 40} ${y + M}V${y + 100}A60 60 0 0 1 ${x + 160} ${y + 100}V${y + M}Z`, INK),
    (x, y) => shape(g, `M${x} ${y}h160v40h-40v40h-40v40h-40v40h-40Z`, INK),
    (x, y) => {
      rect(g, x, y, M + 80, M, YELLOW);
      shape(g, `M${x} ${y + M}V${y}A200 200 0 0 1 ${x + M} ${y + M}Z`, INK);
    },
    // Columns, gable, window.
    (x, y) => {
      rect(g, x - 80, y, M + 80, M, SKY);
      for (let i = 0; i < 4; i++) rect(g, x + 20 + i * 45, y + 34, 25, M - 34, PAPER);
      rect(g, x + 8, y + 14, M - 16, 22, PAPER);
    },
    (x, y) => shape(g, `M${x} ${y + M}V${y + 100}L${x + 100} ${y}L${x + M} ${y + 100}V${y + M}Z`, ORANGE),
    (x, y) => {
      rect(g, x, y, M + 80, M, INK);
      for (let i = 0; i < 9; i++) rect(g, x + 26 + (i % 3) * 53, y + 26 + Math.floor(i / 3) * 53, 42, 42, PAPER);
    },
    // Sunrise, spiral stair from above, saw-tooth roof.
    (x, y) => {
      rect(g, x - 80, y, M + 80, M, INK);
      shape(g, `M${x} ${y + M}A100 100 0 0 1 ${x + M} ${y + M}Z`, YELLOW);
    },
    (x, y) => {
      for (const r of [180, 130, 80, 30]) ring(g, x + M, y + M, r, 25, INK, Math.PI, Math.PI * 1.5);
    },
    (x, y) => {
      rect(g, x, y, M + 80, M, COBALT);
      shape(g, `M${x} ${y + M}V${y + 60}l100 70v-70l100 70V${y + M}Z`, PAPER);
    },
  ];
  tiles.forEach((tile, i) => tile((i % 3) * M, 60 + Math.floor(i / 3) * M));
  rect(g, -60, 40, 720, 20, INK);
  rect(g, -60, 660, 720, 20, INK);
  g.fillStyle = INK;
  drawWord(g, ROUND, 'atelier', { x: 52, y: 930, width: 496 });
  drawCaption(g, 'Architecture, drawn by hand', { x: 54, y: 1010, width: 400, weight: 400 });
}

/** Watches. Noon, when the sun crosses the meridian and both hands point straight at it. */
function meridian(g: Pen): void {
  const [x, y, radius] = [300, 470, 238];
  for (let i = 1; i < 60; i++) {
    const hour = i % 5 === 0;
    g.save();
    g.translate(x, y);
    g.rotate((i / 60) * TURN);
    rect(g, hour ? -7 : -2, -radius, hour ? 14 : 4, hour ? 46 : 20, PAPER);
    g.restore();
  }
  rect(g, x - 2, -60, 4, 240, YELLOW);
  disc(g, x, y - radius + 18, 46, YELLOW);
  shape(g, `M${x - 13} ${y + 44}V${y - 118}H${x + 13}V${y + 44}Z`, PAPER);
  shape(g, `M${x - 5} ${y - 118}V${y - 164}H${x + 5}V${y - 118}Z`, PAPER);
  g.save();
  g.translate(x, y);
  g.rotate(2.2);
  rect(g, -3, -200, 6, 262, ORANGE);
  g.restore();
  disc(g, x, y, 21, ORANGE);
  disc(g, x, y, 7, INK);
  g.fillStyle = PAPER;
  drawWord(g, FINE, 'MERIDIAN', { x, y: 906, width: 440, align: 'centre' });
  g.fillStyle = YELLOW;
  drawCaption(g, 'It is always noon somewhere', { x, y: 984, width: 340, align: 'centre', weight: 400 });
}

// --- The course's own boards --------------------------------------------------------------

/** Title board, 1680 x 640. The pennant is hoisted from the first letter. */
function halyard(g: Pen): void {
  const [left, foot, width] = [134, 540, 1412];
  rect(g, left, 72, 18, 260, INK);
  shape(g, `M${left + 18} 78 ${left + 338} 164 ${left + 18} 250Z`, RED);
  g.fillStyle = INK;
  drawWord(g, BLOCK, 'HALYARD', { x: left, y: foot, width });
}

/** Finish gate, 1560 x 285. */
function finish(g: Pen): void {
  const square = 95;
  for (const start of [0, 1560 - square * 3]) {
    for (let i = 0; i < 9; i++) {
      if (i % 2 === 0) rect(g, start + (i % 3) * square, Math.floor(i / 3) * square, square, square, PAPER);
    }
  }
  g.fillStyle = PAPER;
  drawWord(g, BLOCK, 'FINISH', { x: 780, y: 225, width: 800, align: 'centre', gap: 26 });
}

export const ARTWORK = {
  orbital: { width: 1400, height: 600, ground: COBALT, draw: orbital },
  lumenor: { width: 1400, height: 600, ground: INK, draw: lumenor },
  nordvik: { width: 1400, height: 600, ground: ORANGE, draw: nordvik },
  pallas: { width: 1400, height: 600, ground: NAVY, draw: pallas },
  solvane: { width: 1400, height: 600, ground: SKY, draw: solvane },
  tidewater: { width: 1400, height: 600, ground: MIST, draw: tidewater },
  kestrel: { width: 600, height: 1200, ground: SKY, draw: kestrel },
  atelier: { width: 600, height: 1200, ground: PAPER, draw: atelier },
  meridian: { width: 600, height: 1200, ground: INK, draw: meridian },
  halyard: { width: 1680, height: 640, ground: PAPER, draw: halyard },
  finish: { width: 1560, height: 285, ground: RED, edge: RED, draw: finish },
} as const satisfies Record<string, Artwork>;

export type ArtName = keyof typeof ARTWORK;
