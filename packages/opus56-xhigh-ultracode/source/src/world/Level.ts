import { LevelBuilder, SectionFrame, type PieceOptions } from './LevelBuilder';
import { DEG } from '../util/math';
import type { CheckpointDef, HintDef, LevelDefinition, Vec3, Zipline } from './types';

/**
 * The course: six sections, each laid out in its own (f, r) frame - f metres forward, r metres right.
 * All gaps are sized for the values in player/tuning.ts:
 *
 *   sprint jump, level        about 6.4 m of flight, 7 m edge to edge at best  -> gaps of 3.6 - 5.6 m
 *   run without sprint        about 4 m                                        -> sprint gaps start at 4.6 m
 *   wall run + wall jump      16 - 20 m                                        -> wall gaps of 15 - 16 m
 *
 * tests/route.test.ts runs the full course with a scripted runner after every change.
 */

/** Clearance under slide obstacles: comfortably above the 0.95 m sliding body. */
const SLIDE_GAP = 1.2;
/** Checkpoints span the whole roof, so nobody runs past one along the edge. */
const CHECKPOINT_WIDTH = 26;
/** The finish gate, measured along section 6. */
const FINISH_F = 205;
const RAILING = { h: 1.05, d: 0.08 };
const RED: PieceOptions = { route: true };

export interface Level extends LevelDefinition {
  /** Section frames, exposed for tests and debugging. */
  frames: SectionFrame[];
}

export function buildLevel(): Level {
  const b = new LevelBuilder();
  const ziplines: Zipline[] = [];
  const checkpoints: CheckpointDef[] = [];
  const hints: HintDef[] = [];
  const path: Vec3[] = [];

  /** Without a name it is only a place to respawn within a section. */
  const checkpoint = (
    frame: SectionFrame,
    f: number,
    r: number,
    y: number,
    name: string | null,
    killY: number,
    /** Heading of the respawn view if it differs from the section. */
    yaw = frame.yaw,
  ): void => {
    const p = frame.point(f, r, y);
    checkpoints.push({
      index: checkpoints.length,
      section: frame.section,
      name,
      spawn: { x: p.x, y, z: p.z },
      yaw,
      trigger: { x: p.x, y: y - 0.5, z: p.z, w: CHECKPOINT_WIDTH, h: 5, d: 3, yaw: frame.yaw },
      killY,
    });
  };
  const hint = (frame: SectionFrame, f: number, y: number, keys: string[], text: string, width = 14, depth = 9): void => {
    const p = frame.point(f, 0, y);
    hints.push({ keys, text, trigger: { x: p.x, y: y - 1, z: p.z, w: width, h: 5, d: depth, yaw: frame.yaw } });
  };
  const trace = (frame: SectionFrame, y: number, ...points: [number, number][]): void => {
    for (const [f, r] of points) path.push(frame.point(f, r, y));
  };
  /**
   * Red paint along a take-off edge plus chevrons leading up to it. Before a wall run, `aim` moves the
   * chevrons sideways and turns them (degrees, positive = right) so that they point at the wall.
   */
  const takeOff = (frame: SectionFrame, f: number, r: number, y: number, width: number, aim = { r: 0, turn: 0 }): void => {
    b.add(frame, 'edgeStrip', f - 0.3, r, y, { w: width, h: 0.02, d: 0.6 }, RED);
    b.add(frame, 'arrow', f - 4.2, r + aim.r, y, { w: 1.8, h: 0.02, d: 3.6 }, { ...RED, turn: -aim.turn });
  };
  /** Red band along the front of a ledge at height y: the strip on top of it cannot be seen from below. */
  const ledgeBand = (frame: SectionFrame, f: number, r: number, y: number, width: number): void => {
    b.add(frame, 'edgeStrip', f - 0.07, r, y - 0.52, { w: width, h: 0.4, d: 0.06 }, RED);
  };
  /** Railings along both sides of a deck, well clear of its take-off edge. */
  const deckRailings = (frame: SectionFrame, f0: number, f1: number, side: number, y: number): void => {
    for (const r of [-side, side]) {
      b.add(frame, 'railing', (f0 + f1) / 2, r, y, { w: f1 - f0, ...RAILING }, { turn: 90 });
    }
  };
  /** Duct across the route that has to be slid under, carried by slim posts. */
  const lowDuct = (frame: SectionFrame, f: number, r: number, y: number, w: number, d: number, h = 0.95): void => {
    b.add(frame, 'overheadDuct', f, r, y + SLIDE_GAP, { w, h, d }, RED);
    for (const side of [-1, 1]) {
      b.add(frame, 'post', f, r + side * (w / 2 - 0.15), y, { w: 0.3, h: SLIDE_GAP, d: Math.min(d, 0.5) }, RED);
    }
  };

  // ------------------------------------------------------------------ section 1: warm-up
  // One big roof that asks for every basic move once, with room to miss.
  const s1 = new SectionFrame(1, 0, 0, 0);
  {
    const y = 80;
    b.building(s1, -4, 44, -10, 10, y, 'sew', { facade: 'ribbon', accent: 'orange', variant: 0 });
    b.add(s1, 'stairhead', -1, 0, y, { w: 5, h: 3.1, d: 3.6 }, { accent: 'orange', variant: 0 });
    b.add(s1, 'door', 0.84, 0, y, { w: 1.3, h: 2.2, d: 0.08 }, RED);
    b.add(s1, 'waterTank', 1.5, -7, y, { w: 3.4, h: 4.6, d: 3.4 });
    b.add(s1, 'fanCluster', 1, 7, y, { w: 4, h: 1.7, d: 5 });
    b.add(s1, 'numeral', 9.5, -5.4, y, { w: 4, h: 0.02, d: 5.4 }, { text: '1' });
    b.add(s1, 'bannerFlag', 14, 9.2, y, { w: 1.6, h: 5, d: 0.12 }, { accent: 'orange' });

    // Jump: a knee-high pipe run between two condensers.
    b.add(s1, 'pipe', 19, 0, y, { w: 9, h: 0.55, d: 0.55 }, RED);
    b.add(s1, 'acUnit', 19, -6.4, y, { w: 3.6, h: 1.5, d: 2.2 });
    b.add(s1, 'acUnit', 19, 6.4, y, { w: 3.6, h: 1.5, d: 2.2 });

    // Slide: one duct between two plant rooms.
    b.add(s1, 'stairhead', 31, -7.3, y, { w: 4.6, h: 3, d: 5 }, { accent: 'graphite', variant: 1 });
    b.add(s1, 'stairhead', 31, 7.3, y, { w: 4.6, h: 3, d: 5 }, { accent: 'orange', variant: 2 });
    for (const r of [-7.3, 7.3]) b.add(s1, 'door', 28.46, r, y, { w: 1.3, h: 2.2, d: 0.08 }, { ...RED, turn: 180 });
    b.add(s1, 'overheadDuct', 31, 0, y + SLIDE_GAP, { w: 10, h: 1, d: 1.6 }, RED);

    takeOff(s1, 44, 0, y, 9);
    checkpoint(s1, 4.2, 0, y, 'Noon', 68);
    hint(s1, 5.5, y, ['W', 'A', 'S', 'D'], 'Run', 18, 6);
    hint(s1, 10.5, y, ['Shift'], 'Hold to sprint', 18, 4);
    hint(s1, 16, y, ['Space'], 'Jump over the pipe', 18, 7);
    hint(s1, 25, y, ['Ctrl', 'C'], 'Slide under the duct', 18, 11);
    hint(s1, 39, y, ['Space'], 'Sprint and jump the gap', 18, 9);
    trace(s1, y, [4, 0], [19, 0], [31, 0], [43, 0]);

    const y2 = 79.4;
    b.building(s1, 47.6, 70, -8, 8, y2, 'ew', { facade: 'grid', accent: 'teal', variant: 1 });
    b.add(s1, 'skylight', 52, -5, y2, { w: 3, h: 0.7, d: 4.4 });
    // Vault: the unit in the middle of a service duct that closes off the roof.
    b.add(s1, 'vaultBox', 58, 0, y2, { w: 5, h: 1.05, d: 0.95 }, RED);
    b.add(s1, 'duct', 58, -5.1, y2, { w: 5.1, h: 1.9, d: 1.5 });
    b.add(s1, 'duct', 58, 5.1, y2, { w: 5.1, h: 1.9, d: 1.5 });
    hint(s1, 53, y2, ['E'], 'Vault the red unit', 16, 9);
    trace(s1, y2, [49, 0], [58, 0], [62, 0]);
  }

  // ------------------------------------------------------------------ section 2: rooftop jumps
  const s2 = s1.branch(2, 63, 0, 22);
  {
    const y0 = 79.4;
    // Steel deck that turns the runner towards the next street.
    b.add(s2, 'platform', 7.2, 0, y0 - 0.32, { w: 6.4, h: 0.38, d: 10.4 }, { variant: 0 });
    b.add(s2, 'numeral', 3.4, -4.4, y0, { w: 2.6, h: 0.02, d: 3.6 }, { text: '2' });
    deckRailings(s2, 5, 9.4, 3.1, y0 + 0.06);
    takeOff(s2, 12.4, 0, y0 + 0.06, 6.4);
    checkpoint(s2, 1.5, 0, y0, 'The Gaps', 67);
    hint(s2, 6, y0, ['Shift', 'Space'], 'Sprint, jump at the red edge', 8, 8);

    const y1 = 79;
    b.building(s2, 17, 34, -8, 7, y1, 'ew', { facade: 'panel', accent: 'orange', variant: 2 });
    b.add(s2, 'fanCluster', 25, -5.4, y1, { w: 3.4, h: 1.6, d: 6 });
    b.add(s2, 'bannerFlag', 31.4, 6.2, y1, { w: 1.6, h: 5, d: 0.12 }, { accent: 'orange' });
    b.add(s2, 'crate', 21, 5.2, y1, { w: 1.4, h: 0.9, d: 1.4 });

    // Narrow bridge, a little off the centre line.
    b.add(s2, 'bridge', 39.6, 1.6, y1 - 0.44, { w: 1.5, h: 0.5, d: 12.4 }, RED);
    b.add(s2, 'arrow', 30.6, 1.6, y1, { w: 1.3, h: 0.02, d: 2.6 }, RED);
    b.building(s2, 45, 59, -5, 8, y1, 'ew', { facade: 'ribbon', accent: 'yellow', variant: 3 });
    b.add(s2, 'acUnit', 51, 5.6, y1, { w: 2.2, h: 1.5, d: 3.6 });
    takeOff(s2, 59, 1, y1, 8);

    const y3 = 77.4;
    b.building(s2, 64.2, 81, -8, 7, y3, 'ew', { facade: 'curtainBlue', accent: 'blue', variant: 4 });
    b.add(s2, 'skylight', 73, 4.6, y3, { w: 3.2, h: 0.7, d: 6 });
    b.add(s2, 'duct', 72.5, -5.6, y3, { w: 1.2, h: 1.1, d: 10 });
    takeOff(s2, 81, 0, y3, 9);
    hint(s2, 74, y3, ['Space', 'W'], 'Jump at the ledge and climb', 14, 8);

    // The climb: a roof 2.5 m higher.
    const y4 = 79.9;
    b.building(s2, 84.4, 101, -9, 9, y4, 'e', { facade: 'grid', accent: 'orange', variant: 5 });
    b.add(s2, 'edgeStrip', 84.7, 0, y4, { w: 18, h: 0.02, d: 0.6 }, RED);
    ledgeBand(s2, 84.4, 0, y4, 15);
    b.add(s2, 'waterTank', 97, 6, y4, { w: 3.4, h: 4.6, d: 3.4 });
    b.add(s2, 'antenna', 99, 2.6, y4, { w: 0.6, h: 7, d: 0.6 });
    trace(s2, y1, [2, 0], [12, 0], [18, 0], [32, 1.6], [46, 1.6], [58, 1], [66, 0.5], [80, 0]);
    trace(s2, y4, [86, 0]);
  }

  // ------------------------------------------------------------------ section 3: sliding
  const s3 = s2.branch(3, 91, -1, -18);
  {
    const y0 = 79.9;
    b.add(s3, 'platform', 7, 0, y0 - 0.32, { w: 6.4, h: 0.38, d: 11 }, { variant: 1 });
    b.add(s3, 'numeral', 1.4, 4.4, y0, { w: 2.6, h: 0.02, d: 3.6 }, { text: '3' });
    deckRailings(s3, 5.4, 9.4, 3.1, y0 + 0.06);
    takeOff(s3, 12.5, 0, y0 + 0.06, 6.4);
    checkpoint(s3, 1, 0, y0, 'Crawlspace', 66);

    const y = 78.4;
    b.building(s3, 16.4, 65, -7, 7, y, 'ew', { facade: 'curtainDark', accent: 'yellow', variant: 6 });
    hint(s3, 21, y, ['Ctrl', 'C'], 'Slide early and keep your speed', 14, 8);
    lowDuct(s3, 27.5, 0, y, 13.2, 1.4);
    b.add(s3, 'acUnit', 33, -4.9, y, { w: 2.6, h: 1.5, d: 3 });
    b.add(s3, 'acUnit', 33, 4.9, y, { w: 2.6, h: 1.5, d: 3 });
    // A deep plenum: a short tunnel.
    lowDuct(s3, 39.5, 0, y, 13.2, 3.6, 1.25);
    b.add(s3, 'fanCluster', 46, 4.4, y, { w: 3.4, h: 1.6, d: 3.4 });
    // Two in a row, close enough for one long slide.
    lowDuct(s3, 52, 0, y, 13.2, 1.2);
    lowDuct(s3, 56.2, 0, y, 13.2, 1.2);
    hint(s3, 47, y, ['Ctrl', 'C'], 'Hold to slide under both', 14, 8);
    takeOff(s3, 65, 0, y, 9);
    trace(s3, y0, [2, 0], [11, 0]);
    trace(s3, y, [18, 0], [27.5, 0], [39.5, 0], [52, 0], [56.2, 0], [64, 0]);

    const y2 = 77.8;
    b.building(s3, 69.8, 88, -8, 8, y2, 'e', { facade: 'ribbon', accent: 'blue', variant: 7 });
    b.add(s3, 'waterTank', 84.5, 5, y2, { w: 3.4, h: 4.6, d: 3.4 });
    b.add(s3, 'dish', 86, 1, y2, { w: 1.8, h: 2.2, d: 1.8 });
    trace(s3, y2, [71, 0], [77, 0]);
  }

  // ------------------------------------------------------------------ section 4: wall runs
  const s4 = s3.branch(4, 78, 0, -55);
  {
    const y0 = 77.8;
    b.add(s4, 'platform', 7.6, 0, y0 - 0.32, { w: 6, h: 0.38, d: 11.2 }, { variant: 2 });
    b.add(s4, 'numeral', 1, -4.2, y0, { w: 2.6, h: 0.02, d: 3.6 }, { text: '4' });
    takeOff(s4, 13.2, 0, y0 + 0.06, 6, { r: 0.5, turn: 10 });
    // Facing the wall a little: whoever simply runs and jumps from here catches it.
    checkpoint(s4, 0.5, 0.2, y0, 'Long Wall', 64, s4.yaw - 4 * DEG);
    hint(s4, 7.5, y0, ['Space'], 'Run at the red wall and jump', 8, 12);

    // First wall on the right: the flank of a taller building, faced with a red panel.
    b.building(s4, 12.6, 31, 2.35, 13, 88, '', { facade: 'curtainBlue', accent: 'blue', variant: 1 });
    b.add(s4, 'wallPanel', 21.8, 2.2, 75.6, { w: 0.3, h: 7, d: 18.4 }, RED);
    const y1 = 77.4;
    b.building(s4, 28.6, 45, -8, 2, y1, 'w', { facade: 'panel', accent: 'teal', variant: 2 });
    b.building(s4, 31, 45, 2, 8, y1, 'e', { facade: 'panel', accent: 'teal', variant: 2 });
    b.add(s4, 'crate', 34, 5.6, y1, { w: 1.6, h: 1, d: 1.6 });
    b.add(s4, 'acUnit', 38, 5.4, y1, { w: 2.2, h: 1.5, d: 3.4 });
    takeOff(s4, 45, 0, y1, 7, { r: -0.6, turn: -11 });
    hint(s4, 40, y1, ['Space'], 'Run at the red wall and jump', 14, 12);

    // Second wall on the left: a hoarding standing on a much lower roof.
    b.building(s4, 47, 60, -9, 5, 58, 'nsew', { facade: 'louvre', accent: 'graphite', variant: 3 });
    b.add(s4, 'wallPanel', 53, -2.35, 74.4, { w: 0.3, h: 8.2, d: 17 }, RED);
    for (const f of [48, 53, 58]) {
      b.add(s4, 'post', f, -2.75, 58, { w: 0.5, h: 24, d: 0.5 }, { variant: 1 });
    }
    b.building(s4, 61.5, 79, -8, 8, y1, 'n', { facade: 'ribbon', accent: 'orange', variant: 4 });
    b.add(s4, 'fanCluster', 75, -4.8, y1, { w: 4, h: 1.7, d: 4 });
    b.add(s4, 'bannerFlag', 63, 7.2, y1, { w: 1.6, h: 5, d: 0.12 }, { accent: 'orange' });
    trace(s4, y0, [2, 0], [12, 0.8]);
    trace(s4, 78.4, [21, 1.2], [30, 0]);
    trace(s4, y1, [44, -0.4]);
    trace(s4, 78.4, [53, -1.6]);
    trace(s4, y1, [62.5, 0], [69, 0]);
  }

  // ------------------------------------------------------------------ section 5: everything at once
  const s5 = s4.branch(5, 70, 0, -4);
  {
    const y0 = 77.4;
    b.add(s5, 'numeral', 2.4, -3.6, y0, { w: 2.6, h: 0.02, d: 3.6 }, { text: '5' });
    checkpoint(s5, 1, 0, y0, 'The Alley', 62);
    // Second narrow bridge, straight into the combination.
    b.add(s5, 'bridge', 12.6, 0, y0 - 0.44, { w: 1.7, h: 0.5, d: 14 }, RED);
    const y1 = 77;
    b.building(s5, 18.4, 45, -7, 7, y1, 'ew', { facade: 'grid', accent: 'yellow', variant: 5 });
    b.add(s5, 'vaultBox', 27, 0, y1, { w: 6, h: 1.1, d: 0.95 }, RED);
    b.add(s5, 'duct', 27, -4.8, y1, { w: 3.7, h: 2, d: 1.5 });
    b.add(s5, 'duct', 27, 4.8, y1, { w: 3.7, h: 2, d: 1.5 });
    lowDuct(s5, 36, 0, y1, 13.2, 1.4);
    takeOff(s5, 45, 0, y1, 6, { r: 0.3, turn: 9 });
    hint(s5, 22, y1, ['E'], 'Vault, then slide', 14, 8);
    hint(s5, 41, y1, ['Space'], 'Wall to wall: jump, run, jump', 14, 7);

    // The alley: run the right wall, spring to the left wall, run on.
    b.building(s5, 44.4, 64, 1.95, 12, 90, '', { facade: 'curtainDark', accent: 'graphite', variant: 6 });
    b.add(s5, 'wallPanel', 54.2, 1.8, 74, { w: 0.3, h: 8.6, d: 19.6 }, RED);
    b.building(s5, 54, 75, -12, -2.15, 86, '', { facade: 'panel', accent: 'orange', variant: 0 });
    b.add(s5, 'wallPanel', 64.5, -2, 73, { w: 0.3, h: 11, d: 21 }, RED);

    const y2 = 75.6;
    b.building(s5, 73.4, 102, -2, 10, y2, 'e', { facade: 'ribbon', accent: 'teal', variant: 1 });
    b.building(s5, 75, 102, -8, -2, y2, 'w', { facade: 'ribbon', accent: 'teal', variant: 1 });
    lowDuct(s5, 85, 1, y2, 17.2, 1.4);
    // Upper tier: the last climb, up to the cable.
    b.add(s5, 'ledge', 97.5, 1, y2, { w: 18, h: 2.5, d: 9 }, { accent: 'teal', variant: 0 });
    b.add(s5, 'edgeStrip', 93.3, 1, y2 + 2.5, { w: 17.2, h: 0.02, d: 0.6 }, RED);
    ledgeBand(s5, 93, 1, y2 + 2.5, 15);
    hint(s5, 89, y2, ['Space', 'W'], 'Jump at the ledge and climb', 18, 5);
    trace(s5, y0, [2, 0], [18, 0], [27, 0], [36, 0], [44, 0.4]);
    trace(s5, 77.6, [52, 0.9], [60, -0.4], [68, -1.1]);
    trace(s5, y2, [76, 0.6], [85, 1]);
    trace(s5, y2 + 2.5, [95, 1]);
  }

  // ------------------------------------------------------------------ section 6: cable and final sprint
  const s6 = s5.branch(6, 97, 1, 18);
  {
    const y0 = 78.1;
    b.add(s6, 'platform', 5, 0, y0 - 0.32, { w: 6, h: 0.38, d: 8 }, { variant: 0 });
    b.add(s6, 'edgeStrip', 8.7, 0, y0 + 0.06, { w: 6, h: 0.02, d: 0.6 }, RED);
    checkpoint(s6, -0.6, 0, y0, 'Last Line', 50);
    b.portal(s6, 'gantry', 4, 0, y0 + 0.06, { w: 5.9, h: 3.7, d: 0.4 }, 0.34);
    b.add(s6, 'mast', 1.5, 5.6, y0, { w: 1.7, h: 13, d: 1.7 }, RED);
    hint(s6, 3, y0, ['Space'], 'Jump off the end, the cable catches you', 9, 8);

    const y1 = 66;
    b.building(s6, 62, 92, -8, 8, y1, 'ew', { facade: 'panel', accent: 'orange', variant: 2 });
    b.portal(s6, 'gantry', 72.6, 0, y1, { w: 4.6, h: 3.4, d: 0.4 }, 0.34);
    const from = s6.point(4, 0, y0 + 0.06 + 3.36);
    const to = s6.point(72.6, 0, y1 + 3.06);
    ziplines.push({ from, to });
    b.add(s6, 'acUnit', 78, -5.4, y1, { w: 2.4, h: 1.5, d: 3.6 });
    b.add(s6, 'acUnit', 82.5, -5.4, y1, { w: 2.4, h: 1.5, d: 3.6 });
    b.add(s6, 'numeral', 80, 5, y1, { w: 3.4, h: 0.02, d: 4.6 }, { text: '6' });
    b.add(s6, 'arrow', 82, 0, y1, { w: 1.8, h: 0.02, d: 3.6 }, RED);
    // Nobody has to ride the cable again for a missed jump on the last roofs.
    checkpoint(s6, 76.5, 0, y1, null, 50);
    hint(s6, 82, y1, ['Shift', 'Space'], 'Sprint, jump at the top of the ramp', 14, 11);

    // Launch ramp over the widest gap of the course.
    b.add(s6, 'ramp', 89.6, 0, y1, { w: 4.4, h: 1.15, d: 4.8 }, RED);
    const y2 = 65.2;
    b.building(s6, 99, 118, -8, 8, y2, 'ew', { facade: 'curtainBlue', accent: 'blue', variant: 3 });
    b.add(s6, 'skylight', 109, -5, y2, { w: 3.2, h: 0.7, d: 7 });
    b.add(s6, 'bannerFlag', 102, 7.2, y2, { w: 1.6, h: 5, d: 0.12 }, { accent: 'yellow' });
    takeOff(s6, 118, 0, y2, 9);

    const y3 = 64.6;
    b.building(s6, 123, 141, -7, 9, y3, 'ew', { facade: 'grid', accent: 'yellow', variant: 4 });
    b.add(s6, 'pipe', 131.5, 1, y3, { w: 14.6, h: 0.55, d: 0.55 }, RED);
    b.add(s6, 'acUnit', 137, 6, y3, { w: 3, h: 1.5, d: 2.2 });
    takeOff(s6, 141, 0, y3, 9);

    const y4 = 64;
    b.building(s6, 146.2, 163, -9, 7, y4, 'ew', { facade: 'curtainDark', accent: 'teal', variant: 6 });
    b.add(s6, 'fanCluster', 154, -5.6, y4, { w: 3.6, h: 1.7, d: 5 });
    b.add(s6, 'antenna', 157, -7, y4, { w: 0.6, h: 7, d: 0.6 });
    takeOff(s6, 163, 0, y4, 9);

    const y5 = 63;
    b.building(s6, 168.4, 217, -11, 11, y5, 'ewn', { facade: 'ribbon', accent: 'orange', variant: 5 });
    b.add(s6, 'vaultBox', 179, 0, y5, { w: 6, h: 1.05, d: 0.95 }, RED);
    b.add(s6, 'planter', 179, -5.6, y5, { w: 3.4, h: 0.9, d: 1.6 });
    b.add(s6, 'planter', 179, 5.6, y5, { w: 3.4, h: 0.9, d: 1.6 });
    for (const f of [186, 191, 196]) b.add(s6, 'arrow', f, 0, y5, { w: 2.4, h: 0.02, d: 3.6 }, RED);
    for (const f of [185, 193, 201]) {
      for (const r of [-8.6, 8.6]) b.add(s6, 'bannerFlag', f, r, y5, { w: 1.6, h: 5, d: 0.12 }, { route: true });
    }
    b.add(s6, 'finishPad', FINISH_F, 0, y5, { w: 9, h: 0.02, d: 5 }, RED);
    b.portal(s6, 'finishGate', FINISH_F, 0, y5, { w: 9.6, h: 6, d: 1.2 }, 0.8);
    trace(s6, y0, [1, 0], [8, 0]);
    trace(s6, y1, [72, 0], [88, 0]);
    trace(s6, y2, [101, 0], [117, 0]);
    trace(s6, y3, [124, 0], [140, 0]);
    trace(s6, y4, [147, 0], [162, 0]);
    trace(s6, y5, [170, 0], [179, 0], [FINISH_F, 0], [FINISH_F + 6, 0]);
  }

  const goal = s6.point(FINISH_F, 0, 63);
  const tower = s6.point(FINISH_F + 40, 0);
  return {
    pieces: b.pieces,
    colliders: b.colliders,
    ziplines,
    checkpoints,
    hints,
    // As wide as the roof, and a step in front of the legs of the gate: nobody runs past the finish.
    finish: { x: goal.x, y: goal.y - 0.5, z: goal.z, w: 22, h: 6, d: 3, yaw: s6.yaw },
    path,
    clockTower: { x: tower.x, z: tower.z, yaw: s6.yaw },
    frames: [s1, s2, s3, s4, s5, s6],
  };
}
