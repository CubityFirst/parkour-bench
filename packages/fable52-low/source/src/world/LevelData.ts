/**
 * The course, described as plain data (no rendering). The route runs "forward"
 * along -Z; the helpers below take a forward distance `s` so the layout reads
 * in the order the player meets it.
 */
import type { Box } from './CollisionWorld.ts';

export interface Volume {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

export interface Checkpoint {
  name: string;
  trigger: Volume;
  spawn: { x: number; y: number; z: number; yaw: number };
}

export interface Hint {
  volume: Volume;
  text: string;
}

export interface Prop {
  type: 'tank' | 'mast';
  x: number; y: number; z: number;
  r: number; h: number;
}

export interface LevelData {
  /** Solid colliders (also rendered). */
  boxes: Box[];
  /** Render-only boxes. */
  decor: Box[];
  props: Prop[];
  spawn: { x: number; y: number; z: number; yaw: number };
  checkpoints: Checkpoint[];
  finish: Volume;
  hints: Hint[];
}

export function buildLevel(): LevelData {
  const boxes: Box[] = [];
  const decor: Box[] = [];
  const props: Prop[] = [];
  const checkpoints: Checkpoint[] = [];
  const hints: Hint[] = [];
  let nextId = 1;

  const make = (x0: number, x1: number, y0: number, y1: number, s0: number, s1: number, mat: string, kind?: string): Box => ({
    id: nextId++, minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: -s1, maxZ: -s0, mat, kind,
  });
  const solid = (x0: number, x1: number, y0: number, y1: number, s0: number, s1: number, mat: string, kind?: string) => {
    boxes.push(make(x0, x1, y0, y1, s0, s1, mat, kind));
  };
  const deco = (x0: number, x1: number, y0: number, y1: number, s0: number, s1: number, mat: string) => {
    decor.push(make(x0, x1, y0, y1, s0, s1, mat));
  };

  /** A building: a thin roof slab with a slightly inset body reaching down to the street. */
  const roof = (x0: number, x1: number, s0: number, s1: number, top: number, body = 'facade') => {
    solid(x0, x1, top - 0.5, top, s0, s1, 'roof');
    solid(x0 + 0.4, x1 - 0.4, top - 110, top - 0.5, s0 + 0.4, s1 - 0.4, body);
    deco(x0 - 0.12, x1 + 0.12, top - 0.75, top - 0.5, s0 - 0.12, s1 + 0.12, 'trim');
  };

  /** A low duct across a roof: slide under it. */
  const duct = (rx0: number, rx1: number, s0: number, s1: number, floor: number, painted: boolean) => {
    solid(rx0 - 0.6, rx1 + 0.6, floor + 1.05, floor + 2.1, s0, s1, painted ? 'signal' : 'metal');
    solid(rx0, rx0 + 0.5, floor, floor + 1.05, s0 + 0.3, s1 - 0.3, 'trim');
    solid(rx1 - 0.5, rx1, floor, floor + 1.05, s0 + 0.3, s1 - 0.3, 'trim');
    if (!painted) deco(rx0 - 0.6, rx1 + 0.6, floor + 1.05, floor + 1.3, s0 - 0.04, s0, 'signal');
  };

  /** Painted strip marking a take-off edge. */
  const marker = (x0: number, x1: number, s0: number, s1: number, top: number) => {
    deco(x0, x1, top, top + 0.025, Math.max(s0, s1 - 0.4), s1, 'signal');
  };

  const railing = (x0: number, x1: number, s0: number, s1: number, top: number) => {
    // Invisible-free: the collider matches the drawn rail (top bar, mid bar, posts).
    solid(x0, x1, top, top + 1.0, s0, s1, 'hidden', 'railing');
    deco(x0, x1, top + 0.93, top + 1.0, s0, s1, 'dark');
    deco(x0 + 0.02, x1 - 0.02, top + 0.45, top + 0.5, s0 + 0.02, s1 - 0.02, 'dark');
    deco(x0, x1, top, top + 0.08, s0, s1, 'dark');
    const alongS = s1 - s0 > x1 - x0;
    const len = alongS ? s1 - s0 : x1 - x0;
    const n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (len - 0.1);
      if (alongS) deco(x0, x1, top, top + 0.93, s0 + u, s0 + u + 0.1, 'dark');
      else deco(x0 + u, x0 + u + 0.1, top, top + 0.93, s0, s1, 'dark');
    }
  };

  const acUnit = (x0: number, x1: number, s0: number, s1: number, top: number, h: number) => {
    solid(x0, x1, top, top + h, s0, s1, 'metal');
    deco(x0 + 0.15, x1 - 0.15, top + h, top + h + 0.08, s0 + 0.15, s1 - 0.15, 'dark');
  };

  const checkpoint = (name: string, x0: number, x1: number, s0: number, s1: number, top: number) => {
    const x = (x0 + x1) / 2;
    checkpoints.push({
      name,
      trigger: { minX: x0, maxX: x1, minY: top - 0.5, maxY: top + 5, minZ: -s1, maxZ: -s0 },
      spawn: { x, y: top + 0.05, z: -(s0 + s1) / 2, yaw: 0 },
    });
    // Gate posts either side of the route with a dark threshold line.
    deco(x0 + 0.2, x1 - 0.2, top, top + 0.02, s0 + 0.9, s0 + 1.1, 'dark');
    for (const px of [x0 + 0.2, x1 - 0.5]) {
      deco(px, px + 0.3, top, top + 2.6, s0 + 0.85, s0 + 1.15, 'roof');
      deco(px - 0.03, px + 0.33, top + 2.2, top + 2.6, s0 + 0.82, s0 + 1.18, 'signal');
    }
  };

  const hint = (s0: number, s1: number, text: string) => {
    hints.push({ volume: { minX: -40, maxX: 40, minY: -40, maxY: 40, minZ: -s1, maxZ: -s0 }, text });
  };

  // ---------------------------------------------------------------- 1. Warm-up roof
  roof(-10, 10, -6, 36, 0);
  railing(-10, -9.9, -6, 36, 0);
  railing(9.9, 10, -6, 36, 0);
  railing(-10, 10, -6, -5.9, 0);
  // Stair hut behind the start, with a painted door.
  solid(-3, 3, 0, 3.1, -5.2, -2.2, 'roof');
  deco(-3.15, 3.15, 3.1, 3.3, -5.35, -2.05, 'trim');
  deco(-0.6, 0.6, 0, 2.15, -2.2, -2.15, 'signal');
  // Vault crate between two machine housings.
  solid(-3.6, 3.6, 0, 1.0, 13, 13.8, 'signal');
  acUnit(-9.6, -3.6, 12, 15, 0, 1.9);
  acUnit(3.6, 9.6, 12, 15, 0, 1.9);
  // First slide.
  duct(-10, 10, 24, 26, 0, true);
  marker(-2.5, 2.5, 35, 36, 0);
  hint(-6, 8, 'WASD to move  ·  hold SHIFT to sprint  ·  SPACE to jump');
  hint(8.5, 13.5, 'Press E to vault the crate');
  hint(16, 24, 'Hold CTRL or C while running to slide under');
  hint(29, 36.5, 'Sprint and jump the gap');

  // ---------------------------------------------------------------- 2. Rooftop jumps
  roof(-8, 8, 39.5, 60, 0);
  checkpoint('Rooftops', -8, 8, 40, 44, 0);
  acUnit(-7.5, -5, 47, 50, 0, 1.3);
  acUnit(5, 7.5, 52, 55, 0, 1.1);
  marker(0, 5, 59, 60, 0);

  roof(-3, 11, 64.5, 80, -1.5, 'glass');
  acUnit(8, 10.5, 70, 73, -1.5, 1.2);
  marker(1, 6, 79, 80, -1.5);

  roof(-6, 8, 84.5, 98, -0.7);
  acUnit(-5.5, -3, 88, 91, -0.7, 1.3);
  // Narrow girder bridge.
  solid(0, 1.4, -1.0, -0.7, 98, 110, 'signal');
  deco(0.55, 0.85, -1.6, -1.0, 98, 110, 'dark');

  // ---------------------------------------------------------------- 3. Slide run
  roof(-7, 7, 110, 150, -0.7);
  checkpoint('Vent row', -7, 7, 111, 115, -0.7);
  duct(-7, 7, 119, 121.5, -0.7, true);
  duct(-7, 7, 127, 129.5, -0.7, false);
  duct(-7, 7, 134, 140, -0.7, false);

  // ---------------------------------------------------------------- 4. Wall run
  // Glass tower standing beside (and partly on) the roof; its face carries the painted band.
  solid(3, 15, -110, 14, 143, 168, 'glass');
  deco(2.8, 15.2, 14, 14.4, 142.8, 168.2, 'trim');
  deco(2.95, 3, -0.4, 2.9, 145.5, 166.5, 'signal');
  props.push({ type: 'tank', x: 10, y: 14.4, z: -150, r: 1.8, h: 3.2 });
  props.push({ type: 'mast', x: 6, y: 14.4, z: -162, r: 0.12, h: 9 });
  marker(0.6, 2.9, 148.6, 150, -0.7);
  hint(140.5, 150, 'Jump beside the painted wall and hold W to run along it  ·  SPACE kicks off');

  roof(-7, 7, 162, 186, -1.7);
  checkpoint('Crossing', -7, 3, 163, 167, -1.7);

  // ---------------------------------------------------------------- 5. Combination
  solid(-7.3, 7.3, -1.7, -0.4, 174, 174.7, 'signal');
  acUnit(4, 6.5, 177, 180, -1.7, 1.2);
  marker(-6.5, -2, 185, 186, -1.7);
  hint(168, 174, 'Vault it with E — keep your speed');

  roof(-8, -1, 190.5, 199, -1.7, 'glass');
  marker(-7.9, -6, 197.6, 199, -1.7);
  // Second wall run, wall on the left this time.
  solid(-19, -8, -110, 12.3, 193, 214, 'facade');
  deco(-19.2, -7.8, 12.3, 12.7, 192.8, 214.2, 'trim');
  deco(-8, -7.95, -1.4, 1.9, 195, 212.5, 'signal');
  props.push({ type: 'tank', x: -14, y: 12.7, z: -203, r: 2, h: 3 });
  hint(187, 199, 'Wall run on the left');

  roof(-8, 6, 211, 240, -2.7);
  duct(-8, 6, 221, 224, -2.7, true);
  checkpoint('Halfway', -8, 6, 227, 231, -2.7);
  marker(-1, 4, 239, 240, -2.7);

  // Low wall to vault, then three ascending pads.
  roof(-4, 8, 245, 262, -3.4, 'glass');
  solid(-4.3, 8.3, -3.4, -2.3, 252, 252.7, 'signal');
  marker(0, 4, 261, 262, -3.4);
  const pad = (s0: number, top: number) => {
    solid(0, 4, top - 0.4, top, s0, s0 + 4, 'signal');
    solid(1.2, 2.8, top - 110, top - 0.4, s0 + 1.2, s0 + 2.8, 'facade');
  };
  pad(266.5, -2.8);
  pad(275, -2.2);
  pad(283.5, -1.6);
  hint(246, 252, 'Vault with E');

  // Vent roof ending in a climbable ledge.
  roof(-6, 8, 292, 320, -2.6);
  checkpoint('Step up', -6, 8, 293, 297, -2.6);
  duct(-6, 8, 303, 305.5, -2.6, false);
  duct(-6, 8, 311, 313.5, -2.6, true);
  roof(-6, 8, 320, 345, -0.8);
  deco(-6, 8, -1.3, -0.8, 319.95, 320, 'signal');
  acUnit(-5.5, -3, 326, 329, -0.8, 1.3);
  hint(314, 320, 'Jump at the ledge and keep holding W to pull yourself up');

  // Third wall run, on the right again but longer and higher above the street.
  solid(6, 18, -110, 13.5, 338, 362, 'glass');
  deco(5.8, 18.2, 13.5, 13.9, 337.8, 362.2, 'trim');
  deco(5.95, 6, -0.5, 2.8, 340.5, 360.5, 'signal');
  props.push({ type: 'mast', x: 12, y: 13.9, z: -350, r: 0.14, h: 11 });
  marker(3.6, 5.9, 343.6, 345, -0.8);
  roof(-6, 6, 357, 380, -2.0);
  checkpoint('Last leg', -6, 6, 358, 362, -2.0);
  acUnit(-5.5, -3, 368, 371, -2.0, 1.2);
  marker(-1, 4, 379, 380, -2.0);

  // ---------------------------------------------------------------- 6. Final sprint
  const o = 140;
  const h = 0.7;
  roof(-4, 8, o + 245, o + 256, h - 3.7, 'glass');
  marker(1, 6, o + 255, o + 256, h - 3.7);
  roof(-2, 10, o + 261.5, o + 271, h - 4.9);
  marker(1, 6, o + 270, o + 271, h - 4.9);
  const f = h - 6.1;
  roof(-8, 12, o + 276, o + 307, f);
  railing(-8, -7.9, o + 276, o + 307, f);
  railing(11.9, 12, o + 276, o + 307, f);
  railing(-8, 12, o + 306.9, o + 307, f);
  acUnit(8, 11, o + 279, o + 283, f, 1.4);
  // Finish gate.
  solid(-3.4, -3, f, f + 4.2, o + 292, o + 292.4, 'signal');
  solid(7, 7.4, f, f + 4.2, o + 292, o + 292.4, 'signal');
  deco(-3.6, 7.6, f + 3.8, f + 4.5, o + 291.9, o + 292.5, 'signal');
  deco(-3, 7, f, f + 0.025, o + 286, o + 298, 'signal');
  solid(-2, 6, f, f + 3.2, o + 301, o + 305, 'roof');
  deco(-2.15, 6.15, f + 3.2, f + 3.4, o + 300.85, o + 305.15, 'trim');
  deco(1.4, 2.6, f, f + 2.15, o + 300.95, o + 301, 'signal');
  props.push({ type: 'mast', x: 4.5, y: f + 3.4, z: -(o + 303), r: 0.1, h: 7 });

  return {
    boxes,
    decor,
    props,
    spawn: { x: 0, y: 0.05, z: 0, yaw: 0 },
    checkpoints,
    finish: { minX: -8, maxX: 12, minY: f - 0.5, maxY: f + 6, minZ: -(o + 294.5), maxZ: -(o + 292.4) },
    hints,
  };
}
