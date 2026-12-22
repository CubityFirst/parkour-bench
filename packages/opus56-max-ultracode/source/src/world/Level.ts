import { Zone, type Checkpoint } from './Checkpoints';
import type { CollisionWorld } from './CollisionWorld';
import { Pattern, type BoxFinish, type Finish } from './Kit';
import { COLOR, FINISH } from './palette';
import {
  acBank, acUnit, aerials, billboard, cabinet, cableTray, dishStand, finishGate, hatch, mast, overheadDuct, pipeRun, roofVent,
  skylight, springboard, stairhead, vaultWall, walkway, waterTank,
} from './props';
import { EDGE_WALL_WIDTH, Section, Site, type Range } from './Section';
import type { Zipline } from './Zipline';

/**
 * The course: one continuous line across the rooftops in six sections.
 *
 * Distances are in metres and are chosen against `player/tuning.ts`. A held
 * sprint jump covers about 6.6 m on the flat and 8.1 m with a 2 m drop, so
 * ordinary gaps stay near 5 to 6 m, while the wall-run gaps are 15 m and more,
 * well past anything a jump can reach. `npm test` runs the whole thing.
 */

export interface Hint {
  zone: Zone;
  /** Keys to show as key caps, then what they do. */
  keys: readonly string[];
  text: string;
}

export interface Level {
  site: Site;
  collision: CollisionWorld;
  ziplines: readonly Zipline[];
  checkpoints: readonly Checkpoint[];
  hints: readonly Hint[];
  finish: Zone;
  /** The four frames the six sections are laid out in, for tools and tests that work in local coordinates. */
  sections: Record<'start' | 'vents' | 'walls' | 'home', Section>;
  /** Base of the tall red mast that marks the end of the course. */
  landmark: { x: number; y: number; z: number };
}

const FACADE = {
  ribbon: { color: COLOR.white, pattern: Pattern.ribbon, a: 1.7, b: 3.6, seed: 1 },
  ribbonCool: { color: COLOR.chalk, pattern: Pattern.ribbon, a: 2.4, b: 3.9, seed: 2 },
  punched: { color: COLOR.white, pattern: Pattern.punched, a: 2.6, b: 3.4, seed: 3 },
  punchedTight: { color: COLOR.chalk, pattern: Pattern.punched, a: 1.9, b: 3.2, seed: 4 },
  curtain: { color: COLOR.glass, pattern: Pattern.curtain, a: 1.5, b: 3.7, seed: 5 },
  panel: { color: COLOR.white, pattern: Pattern.panel, a: 3.2, b: 2.8, seed: 6 },
} as const satisfies Record<string, Finish>;

const EVERY_HEIGHT: Range = [-200, 200];

export function buildLevel(): Level {
  const site = new Site();
  const checkpoints: Checkpoint[] = [];
  const hints: Hint[] = [];

  const checkpoint: AddCheckpoint = (s, name, r, f, y, zone, fallY, towards = [r, f + 1]) => {
    const { x, z } = s.at(r, f);
    const yaw = s.yaw - Math.atan2(towards[0] - r, towards[1] - f);
    checkpoints.push({ name, x, y, z, yaw, zone: new Zone(s, zone.r, zone.f, [y - 1.5, y + 7]), fallY });
  };
  const hint: AddHint = (s, r, f, keys, text, y = EVERY_HEIGHT) => {
    hints.push({ zone: new Zone(s, r, f, y), keys, text });
  };

  // Section 1 and 2 share a frame: straight ahead from the start.
  const start = new Section(site, 0, 0, 0);
  buildWarmUp(start, checkpoint, hint);
  buildGaps(start, checkpoint, hint);

  const vents = new Section(site, 6, -184, -Math.PI / 2);
  buildVents(vents, checkpoint, hint);

  const walls = new Section(site, 92, -184, 0);
  buildLongWall(walls, checkpoint, hint);

  const home = new Section(site, 172, -398, -Math.PI / 2);
  buildCrossing(walls, home, checkpoint, hint);
  const finish = buildHomeward(home, checkpoint, hint);

  const landmark = home.at(8, 142);
  return {
    site,
    collision: site.collision,
    ziplines: site.ziplines,
    checkpoints,
    hints,
    finish,
    sections: { start, vents, walls, home },
    landmark: { x: landmark.x, y: -20.4, z: landmark.z },
  };
}

/** `towards` is the point [r, f] a runner coming back here faces. Straight ahead unless given. */
type AddCheckpoint = (
  s: Section, name: string, r: number, f: number, y: number, zone: { r: Range; f: Range }, fallY: number, towards?: Range,
) => void;
/** `y` limits a hint to runners at those heights. */
type AddHint = (s: Section, r: Range, f: Range, keys: readonly string[], text: string, y?: Range) => void;

/** Red strip that says "jump from here". */
function takeOff(s: Section, r: Range, edge: number, y: number): void {
  s.marking(r, [edge - 1.7, edge - 0.02], y, FINISH.redChevron);
}


// --- 1. Warm-up: run, jump, slide, vault, and one short hop -----------------------

function buildWarmUp(s: Section, checkpoint: AddCheckpoint, hint: AddHint): void {
  s.building({ r: [-12, 12], f: [-13, 54], top: 0, facade: FACADE.ribbon, edges: { front: 'lip' } });
  stairhead(s, [-2.8, 2.8], [-12.4, -7], 0, 3.1, { red: true });
  checkpoint(s, 'Start', 0, -4, 0, { r: [-12, 12], f: [-13, 20] }, -13);

  hint(s, [-12, 12], [-13, 3], ['W', 'A', 'S', 'D'], 'move');
  hint(s, [-12, 12], [3, 9.5], ['SHIFT'], 'hold to sprint');

  // Jump: a pipe run from parapet to parapet.
  pipeRun(s, [-11.6, 11.6], 17, 0, FINISH.red, 0.62);
  hint(s, [-12, 12], [9.5, 17.5], ['SPACE'], 'jump');

  // Slide: a supply duct across the whole roof.
  overheadDuct(s, [-11.6, 11.6], [30, 31.8], 0, 1.18, 1.9);
  hint(s, [-12, 12], [21, 31], ['CTRL'], 'hold to slide');

  // Vault: a low wall between two plant enclosures.
  vaultWall(s, [-4.5, 4.5], [42, 42.7], 0, 1.0);
  for (const side of [-1, 1]) {
    const r: Range = side < 0 ? [-11.6, -4.5] : [4.5, 11.6];
    s.block({ r, f: [41, 44.4], y: [0, 2.5], finish: { side: FINISH.louver, top: FINISH.metal, bevel: 0.06 }, solid: { surface: 'metal' } });
    s.block({ r: [r[0] - 0.05, r[1] + 0.05], f: [40.9, 44.5], y: [2.5, 2.66], finish: { side: FINISH.plaster, bottom: true }, solid: false });
  }
  hint(s, [-12, 12], [33, 42.5], ['E'], 'vault');

  takeOff(s, [-2.2, 2.2], 54, 0);
  hint(s, [-12, 12], [46, 57], ['SHIFT', 'SPACE'], 'sprint and jump the gap');
  s.flag(-3.4, 53.4, 0, 3.4);
  s.flag(3.4, 53.4, 0, 3.4);

  skylight(s, [4.4, 9.4], [20.5, 27], 0);
  skylight(s, [-9.4, -4.4], [20.5, 27], 0);
  acBank(s, -9.4, 3, 0, 4);
  waterTank(s, 8.6, 1.5, 0);
  acUnit(s, 9.2, 10, 0);
  roofVent(s, -7.2, 12.4, 0);
  roofVent(s, -8.4, 35.5, 0);
  roofVent(s, 8.2, 36.5, 0, 1.1);
  aerials(s, -10.6, 51, 0, [4.6, 6.2, 3.4]);
  acUnit(s, 9.6, 49.5, 0);
  walkway(s, [-0.8, 0.8], [-6.8, 16], 0);
  walkway(s, [-0.8, 0.8], [18, 29.6], 0);
  walkway(s, [-0.8, 0.8], [32.2, 41.6], 0);
  walkway(s, [-0.8, 0.8], [43.2, 52], 0);
  cableTray(s, [-8.3, 5.8], [-8.3, 16.2], 0);
  cableTray(s, [6.4, 10], [8.2, 10], 0);
  hatch(s, 5.6, 14, 0);
  hatch(s, -5.4, 47.4, 0);
  cabinet(s, 7.4, 52.6, 0);
  dishStand(s, 10.2, 5.4, 0, 0.6, 2.4);
  billboard(s, 0, -7.6, 3.3, 7.2, 2.75, 'halyard', 0, 0.7);
}

// --- 2. Gaps: sprint jumps, a bridge, a climb and a springboard ----------------------

function buildGaps(s: Section, checkpoint: AddCheckpoint, hint: AddHint): void {
  // B: landing after the short hop.
  s.building({ r: [-9, 8], f: [57.2, 74.5], top: -0.7, facade: FACADE.punched, edges: { front: 'lip', back: 'lip' } });
  checkpoint(s, 'Rooftops', 0, 60, -0.7, { r: [-9, 8], f: [57, 74] }, -14);
  acBank(s, -7, 65.5, -0.7, 3);
  roofVent(s, 6.4, 62, -0.7);
  hatch(s, 5.6, 67.6, -0.7);
  cableTray(s, [-5.4, 58], [-5.4, 73.4], -0.7);
  takeOff(s, [-1.6, 2.8], 74.5, -0.7);
  s.flag(3.8, 74, -0.7, 3.2);
  s.flag(-2.6, 74, -0.7, 3.2);

  // C
  s.building({ r: [-6, 11], f: [79.4, 95], top: -1.4, facade: FACADE.ribbonCool, edges: { front: 'lip', back: 'lip' } });
  skylight(s, [5.5, 9.5], [83, 90], -1.4);
  acUnit(s, -4.4, 86, -1.4);
  acUnit(s, -4.4, 88, -1.4);
  dishStand(s, -4.6, 91.6, -1.4, 0.7, -0.9);
  takeOff(s, [0.4, 5], 95, -1.4);
  // The first gap too wide for anyone who is not sprinting.
  hint(s, [-6, 11], [80, 96], ['SHIFT', 'SPACE'], 'hold sprint and jump');
  s.flag(6, 94.5, -1.4, 3.2);

  // D, then a gantry far too long to jump.
  s.building({ r: [-3, 14], f: [100.6, 115], top: -1.4, facade: FACADE.punchedTight, edges: { front: 'rail', back: 'lip' }, gaps: { front: [5.7, 7.5] } });
  stairhead(s, [-2.6, 1.4], [106, 111.4], -1.4, 2.9, { red: false, door: 'back' });
  waterTank(s, 11.4, 105.5, -1.4, 1.3, 2.2);
  bridge(s, 6.6, 1.7, [114.6, 130.4], -1.4);
  hint(s, [-3, 14], [103, 116], [], 'take the bridge');

  // E
  s.building({ r: [-1, 15], f: [130, 144], top: -1.4, facade: FACADE.ribbon, edges: { front: 'lip', back: 'rail' }, gaps: { back: [5.7, 7.5] } });
  acBank(s, 12.6, 136, -1.4, 3);
  roofVent(s, 1.4, 134, -1.4);
  cableTray(s, [10.8, 131], [10.8, 143], -1.4);
  cabinet(s, 11.6, 141.6, -1.4);
  takeOff(s, [4, 9], 144, -1.4);

  // F stands a storey higher: catch the edge and climb.
  s.building({ r: [-3, 15], f: [148.2, 166], top: 0.8, facade: FACADE.curtain, edges: { front: 'lip', back: 'open' } });
  s.block({
    r: [2.4, 10.6], f: [148.02, 148.2], y: [0.36, 0.83], finish: { side: FINISH.red, top: FINISH.red, bevel: 0.02 }, solid: false,
  });
  hint(s, [-1, 15], [133, 149], ['SHIFT', 'SPACE'], 'jump and hold W to climb the ledge');
  acUnit(s, -1.2, 153, 0.8);
  acUnit(s, -1.2, 155, 0.8);
  hatch(s, 0.6, 160.4, 0.8);
  walkway(s, [5.4, 7], [149.6, 160.6], 0.8);
  aerials(s, 13, 152, 0.8, [5.2, 3.8]);
  billboard(s, 12.2, 160, 0.8, 7, 3, 'orbital', Math.PI * 0.62, 1.4);

  springboard(s, [4.6, 7.8], [161.6, 165.5], 0.8, 1.05, { up: 9.4, forward: 10.8 });
  s.flag(3.6, 165.2, 0.8, 3.6);
  s.flag(8.8, 165.2, 0.8, 3.6);
  hint(s, [-3, 15], [152, 167], ['SPACE'], 'jump off the red ramp');
}

/** Steel gantry between two roofs, with a red walkway. */
function bridge(s: Section, r: number, width: number, f: Range, y: number): void {
  const half = width / 2;
  s.block({
    r: [r - half, r + half], f, y: [y - 0.16, y + 0.02],
    finish: { side: FINISH.red, top: { color: COLOR.red, pattern: Pattern.ribbed, a: 0.42 }, bottom: FINISH.darkMetal },
    solid: { surface: 'metal' },
  });
  const bays = Math.round((f[1] - f[0]) / 2);
  const pitch = (f[1] - f[0]) / bays;
  for (const side of [-1, 1]) {
    const at = r + side * (half - 0.05);
    s.beam([at, y - 1.15, f[0]], [at, y - 1.15, f[1]], 0.07, FINISH.red, 6);
    for (let i = 0; i < bays; i++) {
      const a = f[0] + pitch * i;
      const flip = i % 2 === 0;
      s.beam([at, flip ? y - 0.1 : y - 1.15, a], [at, flip ? y - 1.15 : y - 0.1, a + pitch], 0.045, FINISH.red, 5);
    }
    s.block({
      r: [Math.min(at, at - side * 0.06), Math.max(at, at - side * 0.06)], f, y: [y, y + 0.1],
      finish: { side: FINISH.red }, solid: false,
    });
  }
}

// --- 3. Vents: stay low, stay fast ------------------------------------------------------

function buildVents(s: Section, checkpoint: AddCheckpoint, hint: AddHint): void {
  s.building({ r: [-9.6, 9.6], f: [-13, 52], top: 0, facade: FACADE.punched, edges: { front: 'lip', right: 'open' } });
  // The right edge is where the runner flies in from the springboard, so it is only walled further on.
  s.edge('wall', [9.28, 9.6], [9, 52], 0);
  checkpoint(s, 'Vent line', 0, 3, 0, { r: [-9.6, 9.6], f: [-13, 13] }, -14);
  // They come in at a right angle, with the way ahead out of sight.
  s.marking([-1.2, 1.2], [-3, 1.8], 0, FINISH.redChevron);
  hint(s, [-9.6, 9.6], [-13, 2], [], 'turn right');
  stairhead(s, [-8.8, -4.6], [-11.6, -6], 0, 3, { red: false });
  acBank(s, -8, 3, 0, 3);
  aerials(s, -8.2, -3.5, 0, [6.4, 4.2, 5.2]);
  walkway(s, [-0.8, 0.8], [2, 14.4], 0);
  walkway(s, [-0.8, 0.8], [17.4, 24.4], 0);
  walkway(s, [-0.8, 0.8], [28.6, 33.4], 0);
  walkway(s, [-0.8, 0.8], [35.4, 39.8], 0);
  cableTray(s, [-6.4, 7], [-6.4, 14.6], 0);
  hatch(s, 6.6, 11.4, 0);
  dishStand(s, -8.2, 8.8, 0, 0.75, -1.1);

  const full: Range = [-9.28, 9.28];
  overheadDuct(s, full, [15, 16.8], 0, 1.16, 2.0);
  hint(s, [-9.6, 9.6], [6, 17], ['CTRL'], 'hold to slide under the ducts');
  overheadDuct(s, full, [25, 28], 0, 1.16, 1.7, { red: true });
  roofVent(s, 6.8, 20.6, 0);
  roofVent(s, -6.8, 20.6, 0);
  pipeRun(s, full, 34.4, 0, FINISH.red, 0.62);
  // One long low plenum: only a slide carried in at speed comes out the other side quickly.
  overheadDuct(s, full, [40.5, 45.5], 0, 1.18, 1.3);
  acBank(s, 7.6, 49.4, 0, 1);
  acBank(s, -7.6, 49.4, 0, 1);

  // The atrium roof drops away: slide down the glass and carry the speed across.
  const top = 0;
  const foot = -5.2;
  // Counted down from two different roofs, storeys of this height still line up round the corner.
  const facade: Finish = { ...FACADE.curtain, b: 3.05 };
  s.ramp([-5, 5], [52, 70], foot - 24, top, foot, { side: facade, top: { ...FINISH.skylight, color: COLOR.glass, a: 1.25 } }, { surface: 'glass' });
  s.registerFootprint([-5, 5], [52, 70]);
  s.building({ r: [-5, 5], f: [70, 73], top: foot, facade, edges: { left: 'open', right: 'open', front: 'open', back: 'open' } });
  for (const side of [-1, 1]) {
    const r: Range = side < 0 ? [-5.3, -5] : [5, 5.3];
    s.ramp(r, [52, 70], foot - 1, top + 0.42, foot + 0.42, { side: FINISH.red, top: FINISH.red }, { wallRun: false, vault: false });
  }
  const slopeAt = (f: number): number => top + ((foot - top) * (f - 52)) / 18;
  s.block({
    r: [-5.3, 5.3], f: [60.6, 61.4], y: [slopeAt(61) + 1.35, slopeAt(61) + 2.3],
    finish: { side: FINISH.red, bottom: true, bevel: 0.05 }, solid: { surface: 'metal', wallRun: false },
  });
  hint(s, [-9.6, 9.6], [47, 62], ['CTRL'], 'hold to slide down the glass');
  takeOff(s, [-2.4, 2.4], 73, foot);
}

// --- 4. Long wall: two gaps that only a wall run will cross ---------------------------------

function buildLongWall(s: Section, checkpoint: AddCheckpoint, hint: AddHint): void {
  // Arrives from the left, out of the vents.
  s.building({ r: [-7.2, 11], f: [-9, 14], top: -5.6, facade: FACADE.ribbon, edges: { left: 'open', front: 'lip' } });
  checkpoint(s, 'Long wall', 3.2 - LANE, 3.4, -5.6, { r: [-7.2, 11], f: [-9, 14] }, -21);
  walkway(s, [-6.6, 1], [-0.8, 0.8], -5.6);
  s.marking([1.2, 3.6], [-1.8, 3], -5.6, FINISH.redChevron);
  hint(s, [-9, 11], [-9, 2], [], 'turn left');
  walkway(s, [1.6, 3.2], [3.2, 9.6], -5.6);
  acBank(s, 9, 3, -5.6, 3);
  cableTray(s, [7.6, -7.6], [7.6, 5], -5.6);
  roofVent(s, 8.6, -5.4, -5.6);
  stairhead(s, [4.6, 9.4], [8.4, 13], -5.6, 2.9, { red: false, door: 'back' });

  runnableWall(s, 'right', 3.2, [14, 33.5], [-46, 3.4], [-4.6, -2.2], 12, -5.6);
  hint(s, [-7.2, 11], [2, 15], ['SHIFT', 'SPACE'], 'jump at the red wall and hold W');
  // Kicking off any earlier falls short of the next roof. Whoever missed the wall is lower than this by now.
  hint(s, [-6, 6], [21, 29], ['SPACE'], 'jump off the wall', [-6.3, 4]);

  // The edges of this roof and the next carry on in line with the walls: whoever comes off one at full speed must not
  // run into the end of a parapet.
  const right = 3.2 + EDGE_WALL_WIDTH;
  s.building({ r: [-9, right], f: [30.5, 47], top: -6.2, facade: FACADE.punched, edges: { front: 'lip', back: 'lip', right: 'open' } });
  screen(s, [3.2, right], [33.5, 44], [-6.2, -2.2]);
  s.edge('wall', [3.2, right], [44, 47], -6.2);
  checkpoint(s, 'Crosswind', -1.6, 34, -6.2, { r: [-9, 3.2], f: [30.5, 47] }, -21, [-4.9 + LANE, 47]);
  acUnit(s, -7.2, 35, -6.2);
  acUnit(s, -7.2, 37, -6.2);
  hatch(s, 1.6, 42, -6.2);
  cableTray(s, [-5.6, 31], [-5.6, 45.6], -6.2);
  dishStand(s, -7.6, 40.6, -6.2, 0.7, -0.7);

  runnableWall(s, 'left', -4.9, [47, 66.5], [-46, 2.4], [-5.2, -2.8], 12, -6.2);
  hint(s, [-9, 3.2], [38, 48], ['SHIFT', 'SPACE'], 'jump at the red wall and hold W');
  hint(s, [-6, 6], [52, 61], ['SPACE'], 'jump off the wall', [-6.9, 4]);

  const left = -4.9 - EDGE_WALL_WIDTH;
  s.building({ r: [left, 9], f: [62.5, 86], top: -6.8, facade: FACADE.ribbonCool, edges: { front: 'lip', back: 'lip', left: 'open' } });
  screen(s, [left, -4.9], [66.5, 77], [-6.8, -2.8]);
  s.edge('wall', [left, -4.9], [77, 86], -6.8);
}

/** A parapet too tall to go over, for the end of a wall run: many still look towards the wall there, or steer into it. */
function screen(s: Section, r: Range, f: Range, y: Range): void {
  s.block({
    r, f, y, finish: { side: FINISH.parapet, top: FINISH.coping, bevel: 0.03 },
    solid: { wallRun: false, vault: false, mantle: false },
  });
}

/** From a runnable wall to the middle of the lane beside it. */
const LANE = 0.8;
/** How far the lane and the wing beside it reach back over the roof, and how thick the wing is. */
const LEAD = 4.4;
const WING = 0.3;

/**
 * A tall blank wall beside the route, with a red band at running height. Given the height of the roof in front of
 * it, the band starts back there as a freestanding wing with a painted lane beside it. Running along the wing, or
 * leaning on it, then leads straight on to the wall.
 */
function runnableWall(
  s: Section, side: 'left' | 'right', face: number, f: Range, y: Range, band: Range, depth: number, roof?: number,
): void {
  const right = side === 'right';
  /** A range given in metres behind the face; negative is in front of it. */
  const behind = (from: number, to: number): Range => (right ? [face + from, face + to] : [face - to, face - from]);
  const r = behind(0, depth);
  s.collider(r, f, y);
  // Drawn as three courses, one on top of the other, so the paint is part of the wall and cannot flicker.
  const course = (r: Range, f: Range, y: Range, finish: BoxFinish): void => {
    s.block({ r, f, y, finish, solid: false });
  };
  const chevrons: Finish = { color: COLOR.red, pattern: Pattern.chevron, a: 2.4, b: right ? -1 : 1 };
  const start = roof === undefined ? f[0] : f[0] - LEAD;
  course(r, f, [y[0], band[0]], { side: FACADE.panel });
  course(behind(0, WING), [start, f[1]], band, { side: FACADE.panel, [right ? 'left' : 'right']: chevrons });
  course(behind(WING, depth), f, band, { side: FACADE.panel });
  course(r, f, [band[1], y[1]], { side: FACADE.panel, top: FINISH.roof });
  s.block({
    r: [r[0] - 0.12, r[1] + 0.12], f: [f[0] - 0.12, f[1] + 0.12], y: [y[1], y[1] + 0.3],
    finish: { side: FINISH.plaster, bottom: true, bevel: 0.04 }, solid: { wallRun: false },
  });
  s.registerFootprint(r, f);

  if (roof === undefined) return;
  const along: Range = [start, f[0]];
  const top = band[1] + 0.14;
  course(behind(0, WING), along, [roof, band[0]], { side: FINISH.plaster });
  course(behind(-0.04, WING + 0.04), [start - 0.04, f[0]], [band[1], top], { side: FINISH.plaster, top: FINISH.coping, bottom: true, bevel: 0.03 });
  s.collider(behind(0, WING), along, [roof, top], { wallRun: false, vault: false, mantle: false });
  s.marking(behind(-LANE - 0.55, -LANE + 0.55), [start + 0.4, f[0] - 0.02], roof, FINISH.redChevron);
}

// --- 5. Crossing: everything at once, then the cable ------------------------------------------

function buildCrossing(s: Section, home: Section, checkpoint: AddCheckpoint, hint: AddHint): void {
  /** The face of the wall that leads to the landing roof, and of the parapet in line with it. */
  const left = -1.8;

  // J, the roof the last wall run lands on.
  vaultWall(s, [-4.9, 8.68], [73, 73.8], -6.8, 1.05);
  roofVent(s, 6.8, 78.5, -6.8);
  acUnit(s, 7, 69, -6.8);
  takeOff(s, [-1.8, 2.6], 86, -6.8);
  s.flag(3.6, 85.4, -6.8, 3.2);

  // K: slide straight into the approach for the double wall.
  s.building({ r: [-6.6, 7], f: [91.6, 113], top: -7.6, facade: FACADE.punchedTight, edges: { front: 'lip', back: 'lip' } });
  checkpoint(s, 'Crossing', 0, 93.6, -7.6, { r: [-6.6, 7], f: [91.6, 113] }, -23, [2.9 - LANE, 113]);
  overheadDuct(s, [-6.28, 6.68], [99.5, 101.7], -7.6, 1.18, 1.8);
  acUnit(s, -5, 106.5, -7.6);
  hatch(s, 5, 96.6, -7.6);
  walkway(s, [1.3, 2.9], [102.4, 108.4], -7.6);
  hint(s, [-6.6, 7], [102, 114], ['SHIFT', 'SPACE'], 'right wall, then left wall');
  hint(s, [-6, 6], [118, 127], ['SPACE'], 'jump to the left wall', [-7.6, 4]);

  runnableWall(s, 'right', 2.9, [113, 126], [-46, 1.2], [-6.6, -4.2], 11, -7.6);
  runnableWall(s, 'left', left, [119.5, 135.5], [-46, 0.2], [-7.2, -4.8], 11);

  // L: landing roof, with stepped plant decks up to the cable.
  const outside = left - EDGE_WALL_WIDTH;
  s.building({ r: [outside, 14], f: [132.5, 160], top: -9, facade: FACADE.ribbon, edges: { front: 'rail', back: 'lip', left: 'open' } });
  screen(s, [outside, left], [135.5, 145], [-9, -4.8]);
  s.edge('wall', [outside, left], [145, 160], -9);
  checkpoint(s, 'Cable', 3, 137.6, -9, { r: [left, 14], f: [132.5, 154] }, -23, [5.7, 145]);
  acBank(s, 12, 138, -9, 3);
  s.block({
    r: [left, 13.68], f: [145, 160], y: [-9, -6.9],
    finish: { side: FINISH.wall, top: FINISH.roof, bevel: 0.03 },
  });
  s.block({
    r: [2, 9.4], f: [144.82, 145], y: [-7.34, -6.87], finish: { side: FINISH.red, top: FINISH.red, bevel: 0.02 }, solid: false,
  });
  hint(s, [-2.2, 14], [135, 146], ['SPACE'], 'climb');
  // Stairs to the launch platform.
  stairs(s, [4, 7.4], [148.6, 154], -6.9, -4.4);
  s.block({
    r: [2.2, 9.2], f: [154, 159.6], y: [-6.9, -4.4],
    finish: { side: FINISH.ribbed, top: FINISH.roof, bevel: 0.03 },
  });
  // The way out narrows towards the cable, so whoever just runs on up the stairs is led to it and not over the edge.
  s.railing([2.3, 154.2], [2.3, 157.6], -4.4, COLOR.red);
  s.railing([2.3, 157.6], [5.75, 158.9], -4.4, COLOR.red);
  s.railing([9.1, 154.2], [9.1, 156.4], -4.4, COLOR.red);
  acBank(s, 12, 152, -6.9, 3);
  roofVent(s, 0.4, 150, -6.9);
  cabinet(s, 1.2, 156.4, -6.9);

  cableCrossing(s, [6.9, -1.55, 157.9], -4.4, home, [0, -13.6, -1], -16.4);
  // Shown only where it works, or will by the time they get there, because anyone told to press E has to get hold of it.
  hint(s, [4.9, 10], [152, 161], ['E'], 'grab the cable', [-5.5, 4]);
  hint(s, [-2.2, 14], [147, 160], [], 'up the stairs to the cable', [-7.2, 4]);
}

/** Steps to look at, a smooth ramp to run on. */
function stairs(s: Section, r: Range, f: Range, y0: number, y1: number): void {
  const steps = Math.round((y1 - y0) / 0.2);
  for (let i = 0; i < steps; i++) {
    const near = f[0] + ((f[1] - f[0]) * i) / steps;
    s.block({
      r, f: [near, f[1]], y: [y0 + ((y1 - y0) * i) / steps, y0 + ((y1 - y0) * (i + 1)) / steps],
      finish: { side: FINISH.plaster, top: FINISH.coping }, solid: false,
    });
  }
  const centre = s.at((r[0] + r[1]) / 2, (f[0] + f[1]) / 2);
  s.site.collision.addRamp(
    centre.x, centre.z, r[1] - r[0], f[1] - f[0], y0 - 0.5, y0 + 0.04, y1, { yaw: s.yaw },
  );
  for (const at of r) {
    s.beam([at, y0 + 1, f[0]], [at, y1 + 1, f[1]], 0.036, FINISH.red, 6);
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      const h = y0 + (y1 - y0) * t;
      s.beam([at, h, f[0] + (f[1] - f[0]) * t], [at, h + 1, f[0] + (f[1] - f[0]) * t], 0.03, FINISH.red, 5);
    }
  }
}

type Spot = readonly [r: number, y: number, f: number];

/** A cable to ride, strung between two red frames that both face along it. */
function cableCrossing(near: Section, from: Spot, nearRoof: number, far: Section, to: Spot, farRoof: number): void {
  const line = near.zipline(from, { section: far, at: to });
  const heading = Math.atan2(-line.dx, -line.dz);
  cableFrame(new Section(near.site, line.ax, line.az, heading), nearRoof, line.ay);
  cableFrame(new Section(far.site, line.bx, line.bz, heading), farRoof, line.by);
}

/** One of the frames, in its own axes: the cable leaves it straight ahead at height `cable`. */
function cableFrame(s: Section, roof: number, cable: number): void {
  const top = cable + 1.25;
  for (const side of [-1, 1]) {
    const post = side * 1.5;
    s.block({ r: [post - 0.11, post + 0.11], f: [-0.11, 0.11], y: [roof, top], finish: { side: FINISH.red } });
    s.block({ r: [post - 0.3, post + 0.3], f: [-0.3, 0.3], y: [roof, roof + 0.1], finish: { side: FINISH.red }, solid: false });
    // Struts lean out behind the frame, clear of the run-up.
    s.beam([post, top - 0.35, 0], [post + side * 0.55, roof, -1.5], 0.06, FINISH.red, 6);
    s.beam([side * 0.2, cable + 0.62, 0], [0, cable, 0], 0.035, FINISH.ink, 6);
  }
  for (const height of [top, cable + 0.62]) s.beam([-1.7, height, 0], [1.7, height, 0], 0.09, FINISH.red, 8);
}

// --- 6. Homeward: downhill, flat out --------------------------------------------------------------

function buildHomeward(s: Section, checkpoint: AddCheckpoint, hint: AddHint): Zone {
  s.building({ r: [-10, 10], f: [-12, 24], top: -16.4, facade: FACADE.ribbon, edges: { back: 'open', left: 'open', right: 'open', front: 'lip' } });
  s.edge('wall', [-10, -9.68], [6, 24], -16.4);
  s.edge('wall', [9.68, 10], [6, 24], -16.4);
  checkpoint(s, 'Homeward', 0, 5, -16.4, { r: [-10, 10], f: [-12, 24] }, -32);
  pipeRun(s, [-9.68, 9.68], 14.5, -16.4, FINISH.red, 0.62);
  // Left of where the cable comes in; to its right the roof stays clear.
  skylight(s, [-8.8, -4.8], [-10.6, -3.6], -16.4);
  roofVent(s, -7.4, 0.6, -16.4);
  acBank(s, -7.6, 9.4, -16.4, 2);
  roofVent(s, 7.6, 9, -16.4);
  walkway(s, [-0.8, 0.8], [6, 13.6], -16.4);
  walkway(s, [-0.8, 0.8], [15.6, 22.2], -16.4);
  hatch(s, 6.4, 19.4, -16.4);
  takeOff(s, [-2.2, 2.2], 24, -16.4);
  hint(s, [-10, 10], [2, 12], ['SHIFT'], 'final sprint');

  s.building({ r: [-7, 9], f: [29.6, 48], top: -17.2, facade: FACADE.curtain, edges: { back: 'lip', front: 'lip' } });
  overheadDuct(s, [-6.68, 8.68], [38, 40.2], -17.2, 1.18, 1.7);
  skylight(s, [4.9, 7.9], [31.4, 36.6], -17.2);
  acUnit(s, -5.2, 43.6, -17.2);
  acUnit(s, -5.2, 45.6, -17.2);
  roofVent(s, 7, 44, -17.2);
  walkway(s, [0.4, 2], [30.4, 37.8], -17.2);
  walkway(s, [0.4, 2], [40.4, 46.2], -17.2);
  takeOff(s, [-1, 3.4], 48, -17.2);
  s.flag(4.4, 47.4, -17.2, 3.2);

  s.building({ r: [-9, 8], f: [54, 72], top: -18.2, facade: FACADE.punched, edges: { back: 'lip', front: 'lip' } });
  vaultWall(s, [-8.68, 7.68], [62.5, 63.3], -18.2, 1.05);
  acBank(s, -7, 57.5, -18.2, 2);
  acUnit(s, 6, 68.6, -18.2);
  takeOff(s, [-2.6, 1.8], 72, -18.2);
  s.flag(-3.6, 71.4, -18.2, 3.2);

  s.building({ r: [-8, 9], f: [77.8, 97], top: -18.9, facade: FACADE.ribbonCool, edges: { back: 'lip', front: 'open' } });
  skylight(s, [-6, -2.4], [82, 90], -18.9);
  acUnit(s, 7, 84, -18.9);
  springboard(s, [-1.2, 2.4], [92.6, 96.5], -18.9, 1.05, { up: 9.4, forward: 11 });
  s.flag(-2.2, 96.2, -18.9, 3.6);
  s.flag(3.4, 96.2, -18.9, 3.6);

  // The finish roof, under the red mast.
  s.building({ r: [-12, 14], f: [106, 148], top: -20.4, facade: FACADE.punched, edges: { back: 'lip' } });
  s.marking([-1.8, 3], [108, 122], -20.4, { color: COLOR.red });
  finishGate(s, [-3.6, 4.8], 122, -20.4, 4.6);
  for (const at of [-7, 8.2]) {
    s.flag(at, 122, -20.4, 5.2, COLOR.red, 1.7);
    s.flag(at, 116, -20.4, 5.2, COLOR.red, 1.7);
  }
  mast(s, 8, 142, -20.4, 74, 4.2);
  stairhead(s, [-9, -3.6], [138, 144.6], -20.4, 3.2, { door: 'back', red: true });
  acBank(s, -10, 128, -20.4, 3);
  dishStand(s, -10, 134, -20.4, 0.9, -0.8);
  hatch(s, 11, 128, -20.4);
  // Past the gate or beside it: whoever crosses the line has made it.
  return new Zone(s, [-12, 14], [121, 148], [-21, -12]);
}
