/**
 * The course, as data: solid boxes (used by physics and rendering) plus decorations.
 * Authoring uses `d` = distance travelled along the course (world z = -d).
 */
import { CollisionWorld } from './CollisionWorld.ts';
import type { Box } from './CollisionWorld.ts';
import type { Checkpoint } from './Checkpoints.ts';

export type Surface = 'roof' | 'white' | 'red' | 'duct' | 'gray' | 'glass' | 'facade';
export interface Solid { box: Box; surface: Surface; }
export interface Zipline { ax: number; ay: number; az: number; bx: number; by: number; bz: number; }
export interface Hint { z: number; text: string; }

export interface LevelData {
  world: CollisionWorld;
  solids: Solid[];
  /** Visual only, never collide. */
  decor: Solid[];
  checkpoints: Checkpoint[];
  zipline: Zipline;
  hints: Hint[];
  finishZ: number;
  finishY: number;
}

export function buildLevel(): LevelData {
  const world = new CollisionWorld();
  const solids: Solid[] = [];
  const decor: Solid[] = [];

  /** Extra distance applied to everything authored after an inserted stretch. */
  let o = 0;
  const make = (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number): Box =>
    ({ minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: -(d1 + o), maxZ: -(d0 + o) });
  const solid = (surface: Surface, x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, run = false) => {
    const box = make(x0, x1, y0, y1, d0, d1);
    box.run = run;
    world.add(box);
    solids.push({ box, surface });
  };
  const deco = (surface: Surface, x0: number, x1: number, y0: number, y1: number, d0: number, d1: number) =>
    decor.push({ box: make(x0, x1, y0, y1, d0, d1), surface });

  /** A rooftop: walkable slab, building body below and low side parapets. */
  const roof = (d0: number, d1: number, y: number, half = 8) => {
    solid('roof', -half, half, y - 1, y, d0, d1);
    deco('facade', -half + 0.15, half - 0.15, -70, y - 1, d0 + 0.15, d1 - 0.15);
    for (const s of [-1, 1]) solid('white', s * half - 0.25, s * half + 0.25, y, y + 0.3, d0, d1);
  };
  /** Red launch strip at the edge of a gap. */
  const mark = (y: number, d1: number, x = 0, half = 1.6) => deco('red', x - half, x + half, y, y + 0.02, d1 - 2.4, d1);
  /** Low barrier across the roof, meant to be vaulted. */
  const barrier = (y: number, d: number) => {
    solid('red', -2.5, 2.5, y, y + 1, d, d + 0.5);
    solid('gray', -8, -2.5, y, y + 1, d, d + 0.5);
    solid('gray', 2.5, 8, y, y + 1, d, d + 0.5);
  };
  /** Full-width duct with a gap underneath that only a slide fits through. */
  const duct = (y: number, d: number) => {
    solid('duct', -8, 8, y + 1.15, y + 4, d, d + 1.2);
    deco('red', -2.2, 2.2, y + 1.15, y + 1.5, d - 0.04, d);
    for (const x of [-7.6, -3.5, 3.5, 7.6]) deco('gray', x - 0.12, x + 0.12, y, y + 1.15, d + 0.5, d + 0.7);
  };
  const unit = (x: number, y: number, d: number, w = 2, h = 1.6) => {
    solid('gray', x - w / 2, x + w / 2, y, y + h, d, d + w);
    deco('duct', x - w / 2 + 0.2, x + w / 2 - 0.2, y + h, y + h + 0.25, d + 0.2, d + w - 0.2);
  };
  /** Tall red panel for wall running. */
  const runWall = (side: 1 | -1, y: number, d0: number, d1: number) => {
    const x0 = side > 0 ? 3 : -4;
    solid('red', x0, x0 + 1, y - 2, y + 4.6, d0, d1, true);
    deco('white', x0 - 0.02, x0 + 1.02, y + 4.6, y + 4.9, d0, d1);
    deco('gray', x0 + 0.3, x0 + 0.7, -70, y - 2, d0 + 1, d0 + 2);
    deco('gray', x0 + 0.3, x0 + 0.7, -70, y - 2, d1 - 2, d1 - 1);
  };

  const checkpoints: Checkpoint[] = [];
  const cp = (name: string, y: number, d: number, killY = y - 9) => checkpoints.push({ name, y, z: -(d + o), killY });
  const hints: Hint[] = [];
  const hint = (d: number, text: string) => hints.push({ z: -(d + o), text });

  /** Red lattice mast with a service cabinet, a landmark beside the route. */
  const mast = (x: number, y: number, d: number) => {
    for (const dx of [-0.6, 0.6]) for (const dd of [-0.6, 0.6]) deco('red', x + dx - 0.09, x + dx + 0.09, y, y + 9, d + dd - 0.09, d + dd + 0.09);
    for (const h of [3, 6, 9]) deco('red', x - 0.7, x + 0.7, y + h - 0.12, y + h, d - 0.7, d + 0.7);
    solid('red', x - 0.75, x + 0.75, y, y + 1.9, d - 0.75, d + 0.75);
  };
  /** Red pipe run along a roof edge. */
  const pipe = (x: number, y: number, d0: number, d1: number) => {
    deco('red', x - 0.18, x + 0.18, y + 0.35, y + 0.7, d0, d1);
    for (let d = d0 + 1; d < d1; d += 4) deco('gray', x - 0.1, x + 0.1, y, y + 0.35, d, d + 0.25);
  };
  const rail = (x: number, y: number, d0: number, d1: number) => {
    deco('white', x - 0.04, x + 0.04, y + 1.25, y + 1.33, d0, d1);
    for (let d = d0; d <= d1; d += 2) deco('gray', x - 0.03, x + 0.03, y + 0.3, y + 1.25, d, d + 0.06);
  };

  // 1: warm-up roof (vault + slide + short gap)
  cp('Start', 0, 0);
  hint(-6, 'W to run · hold SHIFT to sprint');
  hint(10, 'E to vault the red barrier (SPACE to jump it)');
  hint(22, 'Sprint, then tap C to slide under');
  hint(36, 'SPACE to jump the gap · hold for distance');
  roof(-6, 44, 0);
  mast(-6.2, 0, 24);
  pipe(7.1, 0, 4, 28);
  rail(-8, 0, -6, 44);
  // glass office tower beside the start
  deco('glass', 13, 25, -70, 9, 22, 40);
  for (let y = -12; y <= 9; y += 3.5) deco('white', 12.9, 25.1, y, y + 0.18, 21.9, 40.1);
  barrier(0, 16);
  duct(0, 30);
  mark(0, 44);
  unit(-6, 0, 2, 2.4);
  unit(5.5, 0, 7, 1.8, 1.2);
  solid('white', 5, 7.6, 0, 3.2, 36, 40);
  deco('red', 5.8, 6.8, 0, 2.2, 35.96, 36);

  // 2: rooftop jumps
  cp('Rooftop jumps', 0, 49);
  hint(52, 'Sprint and jump from the red strips');
  roof(47, 65, 0);
  mark(0, 65);
  unit(-5.5, 0, 55);
  roof(69, 84, 1, 6);
  mark(1, 84);
  deco('red', -1.6, 1.6, 0.2, 0.9, 68.95, 69);
  unit(4, 1, 73, 1.6, 1.4);

  // climb and narrow bridge
  cp('The climb', 0, 90);
  hint(96, 'Jump at the red edge and hold W to pull yourself up');
  hint(136, 'Narrow bridge — stay centred');
  roof(88.5, 108, 0);
  solid('white', -8, 8, -1, 2.4, 108, 128);
  deco('facade', -7.85, 7.85, -70, -1, 108.15, 127.85);
  deco('red', -2.5, 2.5, 2.1, 2.42, 107.96, 108.2);
  mark(2.4, 128);
  unit(-6, 2.4, 116);
  roof(132, 140, 2.4, 6);
  solid('white', -1.2, 1.2, 1.8, 2.4, 140, 166);
  for (const x of [-1.2, 1.15]) deco('red', x, x + 0.05, 2.4, 2.43, 140, 166);
  deco('gray', -0.4, 0.4, -70, 1.8, 152, 153);
  solid('red', -1.2, 1.2, 2.4, 3.4, 153, 153.5);
  roof(166, 183.5, 2.4, 6);
  cp('High point', 2.4, 169);
  hint(172, 'Leap down to the duct roof');
  mark(2.4, 183.5);

  // 3: ducts
  o = 100;
  cp('Duct alley', -0.5, 91);
  hint(94, 'Slide with C — keep your speed');
  roof(88.5, 134, -0.5);
  pipe(-7.1, -0.5, 90, 132);
  rail(8, -0.5, 88.5, 134);
  mast(6.4, -0.5, 129);
  duct(-0.5, 101);
  duct(-0.5, 110);
  duct(-0.5, 119);
  unit(-6, -0.5, 93);
  unit(5.8, -0.5, 105, 1.6, 1.1);
  unit(-5.8, -0.5, 114, 1.6, 1.1);

  // 4: first wall run over a 14 m gap
  cp('The red wall', -0.5, 123);
  hint(124, 'Sprint, jump along the red wall, hold W · SPACE to kick off');
  runWall(1, -0.5, 130, 152);
  mark(-0.5, 134, 1.4, 1);
  roof(148, 172, -0.5);
  unit(-6, -0.5, 153);

  // 5: combination
  cp('Combination', -0.5, 151);
  hint(153, 'Vault, leap, and use the next wall');
  barrier(-0.5, 162);
  mark(-0.5, 172);
  roof(176, 196, -0.5);
  barrier(-0.5, 183);
  pipe(7.1, -0.5, 177, 195);
  runWall(-1, -0.5, 192, 213);
  mark(-0.5, 196, -1.4, 1);
  roof(209, 236, -1);
  duct(-1, 219);
  unit(5.5, -1, 228);
  mark(-1, 236);

  // relay: slide, wall run, vault (authored in absolute distance)
  o = 0;
  cp('Relay', -1, 324, -16);
  roof(341, 365, -1);
  duct(-1, 352);
  mast(-6.2, -1, 357);
  pipe(-7.1, -1, 381, 397);
  runWall(1, -1, 361, 383);
  mark(-1, 365, 1.4, 1);
  roof(379, 398, -1);
  cp('Far side', -1, 382, -16);
  barrier(-1, 389);
  mark(-1, 398);
  roof(402, 416, -1.5, 6);
  mark(-1.5, 416);

  // 6: final sprint, cable and finish
  o = 180;
  cp('Final sprint', -1.5, 244, -16);
  hint(226, 'Flat out. Red strips mark the jumps');
  hint(262, 'Run into the cable to ride it · SPACE lets go');
  hint(304, 'Finish under the red gate');
  roof(241, 256, -1.5, 6);
  mark(-1.5, 256);
  roof(261, 275, -2, 6);
  roof(296, 332, -9);
  const zipline: Zipline = { ax: 0, ay: 0.8, az: -(273 + o), bx: 0, by: -6.6, bz: -(302 + o) };
  for (const [d, top, base] of [[273, 1.1, -2], [302, -6.3, -9]]) {
    for (const x of [-2.2, 2.2]) deco('red', x - 0.12, x + 0.12, base, top, d - 0.12, d + 0.12);
    deco('red', -2.2, 2.2, top - 0.15, top + 0.05, d - 0.08, d + 0.08);
  }
  mast(-6, -9, 327);
  solid('white', 4.6, 7.4, -9, -5.8, 310, 314);
  deco('red', 4.56, 4.6, -9, -6.8, 311.4, 312.6);
  // finish gate
  for (const x of [-3.5, 3.5]) solid('red', x - 0.3, x + 0.3, -9, -4.6, 321.7, 322.3);
  deco('red', -3.8, 3.8, -4.6, -3.8, 321.7, 322.3);
  deco('red', -3, 3, -9, -8.98, 320, 324);

  cp('Home stretch', -9, 303, -18);

  return { world, solids, decor, checkpoints, zipline, hints, finishZ: -(322 + o), finishY: -9 };
}
