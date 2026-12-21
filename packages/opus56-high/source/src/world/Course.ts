import { CourseBuilder, type CourseData } from './CourseBuilder';

/**
 * The course, in running order. Distances are tuned against the values in
 * player/Tuning.ts: a sprinting jump clears roughly 7 m on the level, and
 * tests/route.test.ts runs the whole route to prove it can be finished.
 */
export function createCourse(): CourseData {
  const c = new CourseBuilder();
  warmUp(c);
  rooftopJumps(c);
  ductField(c);
  longWall(c);
  combination(c);
  finalSprint(c);
  return c.data;
}

/** Section 1: run, sprint, hop, slide, and a first short gap. */
function warmUp(c: CourseBuilder): void {
  c.frame(0, 0, 'north');
  const y = 0;
  c.roof(-10, 46, -11, 11, y, { style: 0 }, { front: [-4, 4] });
  c.checkpoint('Start', 0, 0, 2.6, y);
  c.hut(-9, -4.5, -4.5, 4.5, y, 3.2, false);
  c.tank(-4, -8, y, 1.5, 2.6);
  c.mast(-6.5, 7.8, y, 9);

  // Hurdle, with equipment either side so the line through the middle is obvious.
  c.lane(4, 13, 0, y);
  c.capped('red', 15, 15.9, -3.4, 3.4, y, y + 0.78);
  c.acUnit(15.4, -6.2, y, 3.4, 1.8, 1.5);
  c.acUnit(15.4, 6.2, y, 3.4, 1.8, 1.5);
  c.acUnit(9, -8.6, y, 2, 1.4);
  c.skylight(5, 10.2, 6, 9.9, y);

  c.overheadDuct(27.5, 29.1, -10.6, 10.6, y, { gap: [-3, 3] });
  c.lane(20, 27, 0, y);
  c.acUnit(33, 8, y, 2.6, 1.6);
  c.hut(33, 38, -10, -6, y, 2.8);
  c.railing(39.5, 4.6, 45.6, 4.6, y);
  c.railing(39.5, -4.6, 45.6, -4.6, y);
  c.lane(36, 44, 0, y);
  c.edgeMark(45.5, -4, 4, y);

  c.hint(-4, 6, -11, 11, y, ['W A S D', 'SHIFT'], 'Move, and hold Shift to sprint');
  c.hint(6.5, 16, -11, 11, y, ['SPACE'], 'Jump the hurdle, or press E to vault it');
  c.hint(18, 30, -11, 11, y, ['CTRL', 'C'], 'Slide under the duct');
  c.hint(34, 47, -11, 11, y, ['SPACE'], 'Sprint and jump at the red edge');
}

/** Section 2: gaps with drops, a ramp, a ledge climb and a narrow bridge. */
function rooftopJumps(c: CourseBuilder): void {
  // B: ramp take-off.
  let y = -0.8;
  c.roof(50, 75, -9, 9, y, { style: 1 }, { back: [-7, 7], front: [-3, 3] });
  c.checkpoint('Rooftops', 54, 0, 4, y);
  c.acUnit(60, -5.6, y, 2.4, 1.6);
  c.acUnit(63, -5.6, y, 2.4, 1.6);
  c.skylight(58, 64, 4.2, 8, y);
  c.hut(68, 73, 5, 8.6, y, 2.7);
  c.lane(58, 69, 0, y);
  c.ramp('red', 69.6, 74.6, -1.6, 1.6, y, 1.0);
  c.hint(56, 75, -9, 9, y, ['SHIFT', 'SPACE'], 'Hold sprint up the ramp and jump at the lip');

  // C: offset to the right.
  y = -2;
  c.roof(82, 102, -5, 13, y, { style: 3, shade: 0.35 }, { back: [-3.5, 8], front: [4, 11] });
  c.edgeMark(81.98, -3.5, 5, y, 0.4);
  c.acUnit(89, -2.2, y, 2.6, 1.8, 1.4);
  c.acUnit(92.5, -2.2, y, 2.6, 1.8, 1.4);
  c.tank(98, -2, y, 1.4, 2.2);
  c.lane(92, 100, 7, y);
  c.edgeMark(101.5, 4, 11, y);

  // D: bigger drop, then a ledge above head height.
  y = -4;
  c.roof(108, 128, 0, 16, y, { style: 0 }, { back: [2, 14], front: [5, 12] });
  c.skylight(113, 119, 11.2, 14.8, y);
  c.acUnit(121, 2.4, y, 2.6, 1.8);
  c.lane(118, 126, 8.5, y);
  c.edgeMark(127.5, 5, 12, y);
  c.hint(114, 129, 0, 16, y, ['SPACE'], 'Jump at the ledge and hold W to climb');

  y = -1.6;
  c.roof(130.6, 150, 0, 17, y, { style: 2, shade: 0.2 }, { back: [4, 13], front: [7.4, 9.8] });
  c.box('red', 130.5, 131, 4, 13, y - 0.34, y + 0.012, false);
  c.hut(136, 142, 1, 5, y, 2.9);
  c.acUnit(138, 14, y, 2.6, 1.8);
  c.acUnit(141.5, 14, y, 2.6, 1.8);
  c.lane(140, 149, 8.6, y);

  // Bridge: narrow, but wide enough to sprint if lined up.
  c.box('white', 149.6, 164.4, 7.85, 9.35, y - 0.3, y);
  c.box('red', 150, 164, 7.85, 7.99, y - 0.02, y + 0.012, false);
  c.box('red', 150, 164, 9.21, 9.35, y - 0.02, y + 0.012, false);
  c.box('steel', 150, 164, 8.3, 8.9, y - 0.75, y - 0.3, false);
  for (let s = 151; s < 164; s += 2.6) c.box('steel', s, s + 0.12, 7.9, 9.3, y - 0.52, y - 0.3, false);
}

/** Section 3: turn right into a field of low ducts. */
function ductField(c: CourseBuilder): void {
  // F is the corner roof: entered heading north, left heading east.
  let y = -1.6;
  c.roof(164, 187, -3, 22, y, { style: 1, shade: 0.1 }, { back: [7.4, 9.8], right: [171.5, 179.5] });
  c.hut(181, 186, 4, 12, y, 3.2);
  c.box('red', 180.94, 181, 4, 12, y + 2.5, y + 2.75, false);
  c.tank(172, 0.2, y, 1.6, 2.8);
  c.acUnit(168, 17.5, y, 2.6, 1.8);

  c.frame(8.6, -175.5, 'east');
  c.checkpoint('Duct field', 3, 0, 3.4, y);
  c.lane(5, 12.4, 0, y);
  c.edgeMark(12.9, -4, 4, y);

  y = -2.8;
  c.roof(18.6, 69, -8, 8, y, { style: 0 }, { back: [-6, 6], front: [-7.6, 3] });
  c.edgeMark(18.58, -5, 5, y, 0.4);
  c.overheadDuct(29, 30.8, -7.6, 7.6, y, { gap: [-3, 3] });
  // A long low run: the slide has to be started with speed.
  c.overheadDuct(39, 44.5, -7.6, 7.6, y, { gap: [-3.2, 3.2] });
  c.box('redDeep', 40.6, 40.75, -7.6, 7.6, y + 2.5, y + 2.62, false);
  c.box('redDeep', 42.8, 42.95, -7.6, 7.6, y + 2.5, y + 2.62, false);
  // The last opening is off to the left, between two plant units.
  c.overheadDuct(54.5, 56.1, -7.6, 7.6, y, { gap: [-6.4, 0.2] });
  c.box('plaster', 54.7, 55.9, 0.6, 7.6, y, y + 1.15);
  c.acUnit(35, 5.6, y, 2.6, 1.6);
  c.acUnit(49.6, 3.4, y, 4.4, 1.6, 1.4);
  c.lane(24, 28, 0, y);
  c.lane(33, 38, 0, y);
  c.lane(48, 54, -3.4, y);
  c.hint(20, 57, -8, 8, y, ['CTRL', 'C'], 'Keep your speed and slide. Space jumps out of it');
}

/** Section 4: a gap far too wide to jump, with a wall down its left side. */
function longWall(c: CourseBuilder): void {
  let y = -2.8;
  c.checkpoint('Long wall', 60, -3.4, 2.8, y);
  c.hut(62.5, 67, 3.6, 7.4, y, 2.7);
  c.lane(63, 68.4, -5.5, y);
  c.edgeMark(68.5, -7.6, 3, y);
  c.hint(59, 72, -10, 8, y, ['SPACE', 'W'], 'Jump alongside the red wall and hold W. Space again to leap off');

  // The wall is a neighbouring tower that rises well past the roofline.
  c.building(69.4, 86.6, -22, -6.6, 11, { style: 4, shade: 0 });
  c.runPanels(70, 86, -6.6, 1, y - 0.4, y + 3.3);
  c.box('white', 69.2, 86.8, -22.2, -6.4, 10.4, 11.1, false);

  y = -4.8;
  c.roof(87.4, 108, -14, 9, y, { style: 2, shade: 0.15 }, { back: [-6.5, 5], left: [91, 105] });
  c.edgeMark(87.38, -6.5, 3, y, 0.4);
  c.hut(103, 107.4, 2, 7.5, y, 3);
  c.acUnit(97, 6, y, 3.2, 1.8);
}

/** Section 5: every move in one flowing line, ending on a cable ride. */
function combination(c: CourseBuilder): void {
  c.frame(106.6, -175.5, 'north');
  let y = -4.8;
  c.checkpoint('Crossing', -1, 0, 3, y);
  // Vault, then straight into the gap.
  c.capped('red', 6, 6.9, -3.4, 3.4, y, y + 1.12);
  c.lane(1, 5.6, 0, y);
  c.edgeMark(13.5, -4, 4, y);
  c.hint(-2, 7, -8, 8, y, ['E'], 'Vault without breaking stride');

  y = -6.2;
  c.roof(19.8, 42, -7, 7, y, { style: 3, shade: 0.3 }, { back: [-5, 5], front: [-3, 3] });
  c.edgeMark(19.78, -5, 5, y, 0.4);
  c.overheadDuct(30, 31.7, -6.6, 6.6, y, { gap: [-3, 3] });
  c.acUnit(25.6, -5, y, 2.2, 1.5);
  c.acUnit(35.5, 5.2, y, 2.2, 1.5);
  c.lane(34, 41, 0.9, y);
  c.edgeMark(41.5, -3, 3, y);
  c.hint(32, 58, -8, 8, y, ['SPACE'], 'Right wall, leap, left wall');

  // Two offset towers: run the right one, leap across, run the left one.
  c.building(43, 56, 2.3, 16, 9, { style: 4, shade: 0.05 });
  c.runPanels(43.6, 55.4, 2.3, -1, y - 0.4, y + 3.3);
  c.building(56.4, 71, -17, -2.3, 7, { style: 4, shade: 0.05 });
  c.runPanels(57, 70.4, -2.3, 1, y - 0.9, y + 2.8);

  y = -8.4;
  c.roof(73, 101, -9, 9, y, { style: 1 }, { back: [-6, 6], front: false });
  c.checkpoint('Ascent', 76.5, 0, 4, y, 13);
  c.capped('red', 82, 82.9, -3.2, 3.2, y, y + 1.07);
  c.acUnit(82.4, 6, y, 3.2, 1.8, 1.5);
  c.acUnit(82.4, -6, y, 3.2, 1.8, 1.5);
  // Plant room to climb.
  c.capped('plaster', 90, 101, -9, 9, y, y + 2, 0.1);
  c.box('red', 89.86, 90.3, -3.4, 3.4, y + 1.6, y + 2.012, false);
  c.lane(94, 100, 0, y + 2);
  c.edgeMark(100.6, -4, 4, y + 2);
  c.acUnit(96, -6.2, y + 2, 2.6, 1.6);
  c.skylight(93, 98, 4.6, 7.8, y + 2);
  c.hint(84, 104, -9, 9, y, ['SPACE'], 'Climb: jump and hold W');

  y = -4.4;
  c.roof(104.2, 124, -10, 10, y, { style: 0 }, { back: [-5, 5], front: [-3, 3] });
  c.box('red', 104.1, 104.6, -5, 5, y - 0.34, y + 0.012, false);
  c.hut(110, 115, -9, -4.6, y, 2.8);
  c.tank(116, 6.6, y, 1.6, 2.8);
  c.ramp('red', 111, 117.4, -1.3, 1.3, y, 1.7);
  c.box('red', 117.4, 119.9, -1.3, 1.3, y + 1.5, y + 1.7);
  c.box('redDeep', 117.6, 119.7, -1.1, 1.1, y, y + 1.5);
  cableTower(c, 118.6, y);
  c.hint(106, 122, -10, 10, y, ['SPACE'], 'Jump to grab the cable');

  const [ax, az] = c.at(118.6, 0);
  const bx = 78;
  const bz = -378;
  const ay = y + 1.7 + 3;
  const by = -20.6 + 2.45;
  c.data.cables.push({ ax, ay, az, bx, by, bz, sag: 1.4, length: Math.hypot(bx - ax, by - ay, bz - az) });
}

/** Lattice tower that carries the upper end of the cable, straddling the platform. */
function cableTower(c: CourseBuilder, s: number, y: number): void {
  const w = 1.75;
  const top = y + 9;
  for (const ds of [-0.8, 0.8]) {
    for (const l of [-w, w]) {
      c.box('red', s + ds - 0.09, s + ds + 0.09, l - 0.09, l + 0.09, y, top);
    }
  }
  for (const h of [4.9, 6.9, 8.9]) {
    for (const ds of [-0.8, 0.8]) c.box('red', s + ds - 0.07, s + ds + 0.07, -w, w, y + h - 0.07, y + h + 0.07, h < 6);
    for (const l of [-w, w]) c.box('red', s - 0.8, s + 0.8, l - 0.07, l + 0.07, y + h - 0.07, y + h + 0.07, h < 6);
  }
  for (const l of [-w, w]) {
    c.tube('redDeep', [s - 0.8, l, y + 0.2], [s + 0.8, l, y + 4.8], 0.045);
    c.tube('redDeep', [s + 0.8, l, y + 4.9], [s - 0.8, l, y + 6.9], 0.045);
    c.tube('redDeep', [s - 0.8, l, y + 6.9], [s + 0.8, l, y + 8.9], 0.045);
  }
  c.tube('dark', [s, -w, y + 4.8], [s, w, y + 4.8], 0.08);
}

/** Section 6: downhill, wide and fast, to the finish deck. */
function finalSprint(c: CourseBuilder): void {
  c.frame(78, -378, 'west');
  let y = -20.6;
  c.roof(-13, 22, -16, 12, y, { style: 0 }, { left: [-10, 10], front: [-4, 4] });
  // Frame that holds the lower end of the cable.
  for (const s of [-1.5, 1.5]) c.box('red', s - 0.1, s + 0.1, 0.1, 0.3, y, y + 2.9);
  c.box('red', -1.6, 1.6, 0.1, 0.3, y + 2.7, y + 2.9);
  c.checkpoint('Final sprint', 6, 0, 3.6, y);
  c.acUnit(3, 8.6, y, 3.2, 1.8);
  c.acUnit(12, -9, y, 3.2, 1.8);
  c.skylight(10, 17, 6.4, 10.2, y);
  c.lane(9, 21, 0, y);
  c.edgeMark(21.5, -4, 4, y);
  c.hint(4, 22, -16, 12, y, ['SHIFT', 'SPACE'], 'Everything you have. Finish is straight ahead');

  y = -21.8;
  c.roof(28.2, 50, -7, 7, y, { style: 3, shade: 0.35 }, { back: [-5, 5], front: [-3, 3] });
  c.capped('red', 38, 38.9, -6.6, 6.6, y, y + 0.78);
  c.lane(41, 49, 0, y);
  c.edgeMark(49.5, -3, 3, y);
  c.edgeMark(28.18, -5, 5, y, 0.4);

  y = -23.4;
  c.roof(57, 81, -8, 8, y, { style: 1, shade: 0.05 }, { back: [-5, 5], front: [-3, 3] });
  c.edgeMark(56.98, -5, 5, y, 0.4);
  c.overheadDuct(66, 67.6, -7.6, 7.6, y, { gap: [-3, 3] });
  c.ramp('red', 75.6, 80.6, -1.6, 1.6, y, 1.0);
  c.lane(70, 75.4, 0, y);

  y = -25;
  c.roof(89.4, 108, -8, 8, y, { style: 2, shade: 0.2 }, { back: [-5.5, 5.5], front: [-4, 4] });
  c.edgeMark(89.38, -5.5, 5.5, y, 0.4);
  c.acUnit(97, -5.4, y, 2.6, 1.8);
  c.acUnit(97, 5.4, y, 2.6, 1.8);
  c.lane(98, 107, 0, y);
  c.edgeMark(107.5, -4, 4, y);

  y = -26.4;
  c.roof(114, 152, -13, 13, y, { style: 0 }, { back: [-6, 6] });
  c.edgeMark(113.98, -6, 6, y, 0.4);
  c.lane(118, 133, -2.2, y);
  c.lane(118, 133, 2.2, y);

  // Finish arch.
  const s = 134;
  for (const l of [-5, 5]) c.box('red', s - 0.45, s + 0.45, l - 0.45, l + 0.45, y, y + 6);
  c.box('red', s - 0.45, s + 0.45, -5.45, 5.45, y + 5.2, y + 6.1);
  c.box('white', s - 0.5, s - 0.44, -4.4, 4.4, y + 5.42, y + 5.52, false);
  c.box('white', s - 0.5, s - 0.44, -4.4, 4.4, y + 5.78, y + 5.88, false);
  c.box('red', s - 0.35, s + 0.35, -4.55, 4.55, y - 0.02, y + 0.012, false);
  c.hut(143, 151, -5, 5, y, 3.6);
  c.mast(147, 9, y, 11);
  c.tank(147, -9.4, y, 1.7, 3);
  c.data.finish = c.region(s - 0.2, s + 3, -4.6, 4.6, y - 1, y + 5.2);
  const [x, z] = c.at(s, 0);
  c.data.finishPoint = { x, y, z };
}
