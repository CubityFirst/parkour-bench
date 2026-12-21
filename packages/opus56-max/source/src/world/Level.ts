import { Vector3 } from 'three';
import { saturate } from '../core/math.ts';
import type { PlayerEvent } from '../player/PlayerController.ts';
import { facade, LevelKit, type Area } from './LevelKit.ts';
import { Color, paint } from './palette.ts';

/** View directions, as yaw angles. */
const NORTH = 0;
const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const SOUTH_FACING = 0;
const NORTH_FACING = Math.PI;
const EAST_FACING = Math.PI / 2;
const WEST_FACING = -Math.PI / 2;

/** Light posts at both ends of a checkpoint line. */
export const CHECKPOINT_POST = { width: 0.2, height: 2.3 } as const;

/** The red gate at the end: centre, floor, clear opening, and its parts. */
export const FINISH_GATE = { x: -120, z: -264.5, floor: -36.2, halfWidth: 5.55, height: 6.4, pillar: 0.9, beam: 1.1 } as const;

export interface CheckpointSpec {
  /** Name of the section that starts here. */
  name: string;
  spawn: Vector3;
  yaw: number;
  /** Crossing any part of this area counts. */
  area: Area;
  floor: number;
  /** Ends of the painted line and its light posts. */
  line: readonly [x0: number, z0: number, x1: number, z1: number];
}

/** Something the player has done, which retires the matching hint. */
export type HintGoal = PlayerEvent | 'sprint';

export interface HintSpec {
  area: Area;
  keys: readonly string[];
  text: string;
  goal: HintGoal;
}

export interface Level {
  kit: LevelKit;
  spawn: CheckpointSpec;
  checkpoints: CheckpointSpec[];
  finish: { area: Area; floor: number; x: number; z: number };
  hints: HintSpec[];
  /** Centre line of the route along the floors, start to finish. */
  route: Vector3[];
}

/**
 * The course: six sections over the roofs of Port Calder, heading north, then
 * east, north again, and home to the west. Heights fall from 0 to -36 metres.
 */
export function buildLevel(): Level {
  const kit = new LevelKit();
  stairheadRoof(kit);
  steppingRoofs(kit);
  ductworks(kit);
  longWall(kit);
  theSlot(kit);
  lastLight(kit);

  const level: Level = {
    kit,
    spawn: {
      name: 'Stairhead',
      spawn: new Vector3(0, 0, -1.6),
      yaw: NORTH,
      area: [-15, 15, -6, 1],
      floor: 0,
      line: [0, 0, 0, 0],
    },
    checkpoints: [
      {
        name: 'Stepping Roofs',
        spawn: new Vector3(0, -0.9, -54.2),
        yaw: NORTH,
        area: [-13, 11, -62, -54.6],
        floor: -0.9,
        line: [-4.6, -55, 4.6, -55],
      },
      {
        name: 'Ductworks',
        spawn: new Vector3(69, -3, -108.5),
        yaw: EAST,
        area: [69.6, 77, -118, -98],
        floor: -3,
        line: [70, -112.6, 70, -104.4],
      },
      {
        name: 'Long Wall',
        spawn: new Vector3(134.2, -3, -108.5),
        yaw: EAST,
        area: [134.8, 150, -118, -98],
        floor: -3,
        line: [135.2, -112.6, 135.2, -104.4],
      },
      {
        name: 'Crossover',
        spawn: new Vector3(142.4, -4.6, -137.6),
        yaw: NORTH,
        area: [134, 150, -144, -138],
        floor: -4.6,
        line: [138.4, -138.4, 146.6, -138.4],
      },
      {
        name: 'The Slot',
        spawn: new Vector3(141.4, -5.4, -167.4),
        yaw: NORTH,
        area: [136, 154, -174, -167.8],
        floor: -5.4,
        line: [137.4, -168.2, 145.6, -168.2],
      },
      {
        name: 'Red Line',
        spawn: new Vector3(139.4, -6.7, -255.6),
        yaw: NORTH,
        area: [128, 156, -262, -256],
        floor: -6.7,
        line: [135.2, -256.4, 143.6, -256.4],
      },
      {
        name: 'Last Light',
        spawn: new Vector3(37.2, -29.2, -264.5),
        yaw: WEST,
        area: [28, 36.6, -275.5, -253.5],
        floor: -29.2,
        line: [36.2, -268.7, 36.2, -260.3],
      },
    ],
    finish: { area: [-145, FINISH_GATE.x, -280.5, -248.5], floor: FINISH_GATE.floor, x: FINISH_GATE.x, z: FINISH_GATE.z },
    hints: [
      { area: [-15, 15, -7.5, 1], keys: ['Shift'], text: 'Hold to sprint', goal: 'sprint' },
      { area: [-15, 15, -15.6, -7.5], keys: ['Space'], text: 'Jump the pipes', goal: 'jump' },
      { area: [-15, 15, -31, -18], keys: ['Ctrl', 'C'], text: 'Slide under the duct', goal: 'slide' },
      { area: [-15, 15, -48, -35], keys: ['Space'], text: 'Sprint and jump at the red edge', goal: 'jump' },
      { area: [33, 43.6, -118, -99], keys: ['Space'], text: 'Jump at the ledge, hold W to climb', goal: 'mantle' },
      { area: [137, 150, -118, -98], keys: ['Space'], text: 'Jump at the wall, hold W to run along it', goal: 'wallRun' },
      { area: [134, 150, -150, -137], keys: ['Space'], text: 'Wall run, then jump again to leap off', goal: 'wallJump' },
      { area: [136, 154, -179, -167], keys: ['E'], text: 'Vault the red lid', goal: 'vault' },
      { area: [128, 141, -276, -258], keys: ['Space'], text: 'Jump and catch the cable', goal: 'zipline' },
    ],
    route: [
      [0, 0, 0],
      [0, 0, -48],
      [0, -0.9, -52],
      [0, -0.9, -73],
      [0, -0.3, -78],
      [0, -0.3, -90],
      [0, -2.2, -96],
      [3, -2.2, -106],
      [15, -2.2, -108.5],
      [44, -2.2, -108.5],
      [46, 0.1, -108.5],
      [56, 0.6, -108.5],
      [64, -3, -108.5],
      [142, -3, -108.5],
      [146, -3, -118],
      [146, -4.6, -135],
      [137, -4.6, -149],
      [136, -5, -157],
      [140, -5.4, -164],
      [138, -5.4, -191],
      [138, -6.4, -208],
      [138, -8.8, -227],
      [139, -8.8, -247],
      [139, -6.7, -252],
      [137, -6.7, -263],
      [128, -6.7, -264.5],
      [41, -29.2, -264.5],
      [24, -29.2, -264.5],
      [-4, -30.4, -264.5],
      [-33, -31.4, -264.5],
      [-65, -32.8, -264.5],
      [-90, -33.6, -264.5],
      [-99, -36.2, -264.5],
      [-145, -36.2, -264.5],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  };
  for (const { line, floor } of level.checkpoints) {
    for (const [x, z] of [
      [line[0], line[1]],
      [line[2], line[3]],
    ] as const) {
      const half = CHECKPOINT_POST.width / 2;
      kit.collider([x - half, x + half, z - half, z + half], floor, floor + CHECKPOINT_POST.height, {
        surface: 'metal',
        runnable: false,
        climbable: false,
      });
      kit.contact([x - half, x + half, z - half, z + half], floor, 0.6, 0.5);
    }
  }
  return level;
}

/** Height below the nearest stretch of route at which a fall cannot be saved. */
const FALL_DEPTH = 11;

/** Lowest height at which somebody can still be on the route. */
export function fallLimit(level: Level, x: number, z: number): number {
  let nearest = Infinity;
  let height = 0;
  for (let i = 0; i < level.route.length - 1; i++) {
    const a = level.route[i] as Vector3;
    const b = level.route[i + 1] as Vector3;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = saturate(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1));
    const distance = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (distance < nearest) {
      nearest = distance;
      height = a.y + (b.y - a.y) * t;
    }
  }
  return height - FALL_DEPTH;
}

// ---------------------------------------------------------------- section 1

/** Run, sprint, hop, slide: one large roof with room to get it wrong. */
function stairheadRoof(kit: LevelKit): void {
  const y = 0;
  kit.building([-15, 15, -48, 6], y, facade.office(1), {
    open: { north: [[-5, 5]] },
    railed: ['west', 'east', 'south'],
  });
  kit.stairhead([-4.2, 4.2, 0.6, 5.6], y, 3.4, 'north', paint.red);
  kit.sign('one', 2.85, 1.75, 0.555, 1.9, 1.9, NORTH_FACING);
  kit.sign('roofAccess', -2.55, 2.1, 0.555, 1.6, 0.4, NORTH_FACING);
  kit.paintFloor([-1.7, 1.7, -48, 0], y, paint.paver);
  kit.flagPole(-3.6, 5.1, y + 3.6, 5.5, Color.orange, 1.2);
  kit.prop('mast', 3.1, y + 3.64, 4.2, 0, false);

  // Left: a bank of condensers. Right: water tank and skylights.
  for (const z of [-5.4, -8.6, -11.8]) kit.prop('fanUnit', -11.6, y, z);
  kit.prop('cabinet', -13.9, y, -2.2, Math.PI / 2);
  kit.prop('tank', 11.2, y, -6.6);
  kit.prop('acBox', 13.6, y, -11.4, WEST_FACING);
  kit.prop('gooseneck', 8.2, y, -2.6);

  // Pipes across the lane, running between two housings.
  kit.block([-9.9, -8, -16.9, -15.1], y, y + 1.45, paint.wall);
  kit.block([8, 9.9, -16.9, -15.1], y, y + 1.45, paint.wall);
  kit.hurdle([-8, 8, -16.17, -15.83], y);
  kit.prop('skylight', 11.6, y, -20.4, WEST_FACING);
  kit.prop('skylight', 11.6, y, -24.4, WEST_FACING);
  kit.prop('ductRun', -12.4, y, -21.6, WEST_FACING);
  kit.prop('mushroom', -9.6, y, -19.4);
  kit.prop('mushroom', -9.6, y, -21.4);

  // One low red duct between two plant rooms.
  kit.plenum([-14.4, -8.6, -35, -27.6], y, 3.3, { vents: 2 });
  kit.plenum([8.6, 14.4, -35, -27.6], y, 3.3, { vents: 2 });
  kit.lowDuct([-8.6, 8.6, -32.2, -30.6], y, 1.2, 1.15, paint.redDuct);
  kit.sign('lowDuct', -8.55, 2.75, -29.1, 1.6, 0.4, EAST_FACING);
  kit.steam.push(new Vector3(-11.5, 4.2, -30));

  kit.prop('fanUnit', -11.2, y, -40.4);
  kit.prop('acBox', -13.6, y, -44, EAST_FACING);
  kit.prop('dish', 12.6, y, -39.6, 2.6);
  kit.prop('hut', 11.4, y, -44.4, WEST_FACING);
  kit.chevrons(0, y, -41.6, NORTH, 3, 3);
}

// ---------------------------------------------------------------- section 2

/** Three gaps, a footbridge, a ledge and one big leap. */
function steppingRoofs(kit: LevelKit): void {
  const roofB = -0.9;
  kit.building([-13, 11, -73, -51.4], roofB, facade.punched(2), {
    open: { south: [[-5, 5]], north: [[-4.5, 4.5]] },
    railed: ['west', 'east'],
  });
  kit.stairhead([5.6, 10.2, -67.5, -61.6], roofB, 2.9, 'west', { color: 0x9fb0bb, gloss: 0.35 });
  kit.sign('two', 5.555, roofB + 1.75, -66.55, 1.6, 1.6, WEST_FACING);
  kit.sign('serviceOnly', 5.555, roofB + 2.1, -62.5, 1.6, 0.4, WEST_FACING);
  kit.billboard('tea', -8.2, -70.6, roofB, 1.5, 7.6, 3.8, SOUTH_FACING);
  kit.prop('acBox', -11.7, roofB, -54.4, EAST_FACING);
  kit.prop('acBox', -11.7, roofB, -56.2, EAST_FACING);
  kit.prop('fanUnit', -10.4, roofB, -62.4, EAST_FACING);
  kit.prop('gooseneck', 9.3, roofB, -55.6);
  kit.chevrons(0, roofB, -67.4, NORTH, 3, 2.8);

  const lantern = -0.3;
  kit.building([-9, 9, -90, -77.8], lantern, facade.curtain(3), {
    open: { south: [[-4.5, 4.5]], north: [[-4.5, 4.5]] },
    railed: ['west', 'east'],
  });
  kit.prop('skylight', -6.4, lantern, -82, WEST_FACING);
  kit.prop('skylight', -6.4, lantern, -86.2, WEST_FACING);
  kit.prop('skylight', 6.4, lantern, -82, WEST_FACING);
  kit.prop('skylight', 6.4, lantern, -86.2, WEST_FACING);

  // The arrow board turns the route east, towards the footbridge.
  const roofC = -2.2;
  kit.building([-9, 15, -117, -95.6], roofC, facade.office(4), {
    open: { south: [[-4.5, 4.5]], east: [[-110, -107]] },
    railed: ['west', 'north', 'east'],
  });
  kit.billboard('arrow', 2.4, -115, roofC, 0.8, 13, 6.5, SOUTH_FACING);
  kit.prop('tank', -6.4, roofC, -103.6);
  kit.prop('cabinet', -8.2, roofC, -108.8, EAST_FACING);
  kit.prop('fanUnit', 12, roofC, -98.6);
  kit.prop('mushroom', 9.2, roofC, -98);
  kit.prop('hut', 12.4, roofC, -113.6, SOUTH_FACING);
  kit.sign('mindTheEdge', 13.55, roofC + 1.75, -112.17, 1, 0.25, SOUTH_FACING);
  kit.chevrons(10.4, roofC, -108.5, EAST, 3, 2.4);
  kit.gantry(15, 32, -108.5, roofC, 1.8);

  // A storey up: the red ledge is the way on.
  const ledge = 0.1;
  kit.building([32, 44, -118, -99], roofC, facade.punched(5), {
    open: { west: [[-110, -107]] },
    bare: ['east'],
    railed: ['north', 'south'],
  });
  kit.building([44, 56, -118, -99], ledge, facade.punched(5), {
    open: { west: [[-112, -105]], east: [[-111.2, -105.8]] },
    railed: ['north', 'south'],
  });
  kit.trim([43.86, 43.93, -112, -105], ledge - 0.42, ledge, paint.red, { base: -1000 });
  // Panelling, because half a row of windows at knee height looks wrong.
  kit.trim([43.905, 44, -117.6, -99.4], roofC, ledge - 0.94, paint.wall);
  kit.sign('three', 43.88, roofC + 1.02, -102.2, 1.7, 1.7, WEST_FACING);
  kit.prop('acBox', 34.6, roofC, -116.4, SOUTH_FACING);
  kit.prop('acBox', 36.4, roofC, -116.4, SOUTH_FACING);
  kit.prop('fanUnit', 38.4, roofC, -101.4);
  kit.prop('mushroom', 34, roofC, -101.2);
  kit.prop('ductRun', 50, ledge, -116.4);
  kit.prop('dish', 47, ledge, -101.4, -0.6);
  kit.prop('mast', 53.8, ledge, -101.2);
  kit.launchRamp(53.7, -108.5, ledge, 3.4, 4.2, 0.9, EAST);
  kit.chevrons(48.6, ledge, -108.5, EAST, 2, 2.6);
}

// ---------------------------------------------------------------- section 3

/** A trench of ventilation plant. Stay low and keep the speed up. */
function ductworks(kit: LevelKit): void {
  const y = -3;
  kit.building([64, 150, -118, -98], y, facade.office(6), {
    open: { west: [[-113.4, -103.6]], north: [[139.4, 149.6]] },
    bare: ['east'],
    railed: ['north', 'south'],
  });
  const north = (x0: number, x1: number, height: number, vents = 0): void =>
    kit.plenum([x0, x1, -117.5, -113.5], y, height, { vents });
  const south = (x0: number, x1: number, height: number, vents = 0): void =>
    kit.plenum([x0, x1, -103.5, -98.5], y, height, { vents });

  north(77, 86.4, 3.1, 3);
  south(76, 85, 2.7, 2);
  kit.lowDuct([80, 81.6, -113.5, -103.5], y, 1.15, 1.35, paint.redDuct);

  north(88.8, 97.4, 2.5, 2);
  south(87.6, 98, 3.4, 3);
  kit.lowDuct([91.5, 94.1, -113.5, -103.5], y, 1.12, 1.6, paint.duct);

  north(100.4, 104.6, 1.9);
  south(100.4, 104.6, 1.9);
  kit.hurdle([102.33, 102.67, -113.5, -103.5], y);
  kit.prop('mushroom', 102.5, y + 1.9, -115.6, 0, false);

  // The long one: six metres under the main plant.
  north(111.6, 123, 3.6, 4);
  south(111.6, 123, 3.6, 4);
  kit.lowDuct([114.5, 120.5, -113.5, -103.5], y, 1.18, 2.3, paint.duct);
  for (const x of [114.44, 120.4]) {
    for (const z of [-113.5, -103.76]) {
      kit.trim([x, x + 0.16, z, z + 0.26], y, y + 1.18, paint.red, { base: y });
    }
  }

  north(125.6, 133.6, 2.9, 2);
  south(125.6, 132.6, 3.2, 2);
  kit.lowDuct([129, 130.6, -113.5, -103.5], y, 1.15, 1.35, paint.redDuct);
  kit.steam.push(new Vector3(81, 0.6, -115.5), new Vector3(118, 1, -101), new Vector3(129.6, 0.4, -115.4));

  kit.prop('fanUnit', 71.4, y, -100);
  kit.prop('fanUnit', 71, y, -116.2);
  kit.prop('tank', 143.6, y, -100.6);
  kit.prop('cabinet', 138.6, y, -98.9);
  kit.prop('acBox', 149.2, y, -105.4, WEST_FACING);
  kit.chevrons(145.4, y, -112.4, NORTH, 3, 2.8);
}

// ---------------------------------------------------------------- section 4

/** Two gaps too wide to jump. The first wall is enough; the second needs a leap. */
function longWall(kit: LevelKit): void {
  kit.building([150, 178, -156, -94], 11, facade.blank(7), { marked: false });
  kit.sign('four', 149.96, 4.6, -109.6, 5.6, 5.6, WEST_FACING);
  // The painted arc is the line a good run follows, at chest height.
  wallArc(kit, 150, -1, -113.5, -137.5, (t) => -0.55 - 2.9 * (Math.max(0, t - 0.3) / 0.7) ** 2);
  kit.prop('mast', 154, 11, -98, 0, false);
  kit.prop('tank', 168, 11, -120, 0, false);
  kit.prop('fanUnit', 155, 11, -128, WEST_FACING, false);

  const middle = -4.6;
  kit.building([134, 150, -150, -133.8], middle, facade.fins(8), {
    open: { south: [[138.6, 149.6]], north: [[134.4, 139.6]] },
    bare: ['east'],
  });
  kit.prop('fanUnit', 147.6, middle, -147.6);
  kit.prop('fanUnit', 144.4, middle, -147.6);
  kit.prop('acBox', 135.2, middle, -136.6, EAST_FACING);
  kit.chevrons(137, middle, -145.6, NORTH, 3, 2.6);

  // Mirrored: now the wall is on the left and the next roof lies to the right.
  kit.building([108, 133.4, -160, -141], 4, facade.blank(18), { marked: false });
  wallArc(kit, 133.4, 1, -148, -159.6, (t) => -2.5 - 0.9 * (Math.max(0, t - 0.4) / 0.6) ** 2);
}

/**
 * Red band painted along a north-south wall. `heightAt` gives its centre from
 * the start (0) to the end (1) of the band.
 */
function wallArc(
  kit: LevelKit,
  plane: number,
  facing: 1 | -1,
  from: number,
  to: number,
  heightAt: (t: number) => number,
): void {
  const pieces = 28;
  const half = 0.62;
  const at = plane + facing * 0.02;
  for (let i = 0; i < pieces; i++) {
    const t0 = i / pieces;
    const t1 = (i + 1) / pieces;
    const z0 = from + (to - from) * t0;
    const z1 = from + (to - from) * t1;
    const y0 = heightAt(t0);
    const y1 = heightAt(t1);
    kit.decals.quad(
      [at, y0 - half, z0],
      [at, y1 - half, z1],
      [at, y1 + half, z1],
      [at, y0 + half, z0],
      [facing, 0, 0],
      paint.redMatte,
    );
  }
}

// ---------------------------------------------------------------- section 5

/** Vault, wall to wall through the slot, slide, and climb out. */
function theSlot(kit: LevelKit): void {
  const entry = -5.4;
  kit.building([136, 154, -192.5, -162.4], entry, facade.punched(9), {
    open: { south: [[136.4, 146.4]], north: [[136.4, 141.2]] },
    railed: ['east'],
  });
  kit.vaultBox([136.4, 153.6, -180.2, -179.3], entry, 1.05);
  kit.prop('fanUnit', 151, entry, -166.6);
  kit.prop('hut', 151.4, entry, -174.6, WEST_FACING);
  kit.prop('fanUnit', 149.6, entry, -184);
  kit.prop('fanUnit', 149.6, entry, -187);
  kit.prop('cabinet', 145.4, entry, -191.6, SOUTH_FACING);
  kit.chevrons(138.7, entry, -186.6, NORTH, 3, 2.6);

  // Two facing walls, overlapping by a few strides.
  kit.building([110, 135.4, -207.5, -180.5], 5, facade.blank(19), { marked: false });
  kit.building([141, 164, -221.5, -194.5], 8, facade.blank(10), { marked: false });
  wallArc(kit, 135.4, 1, -189, -207.1, (t) => -3.3 - 2.2 * (Math.max(0, t - 0.35) / 0.65) ** 2);
  wallArc(kit, 141, -1, -203, -221.1, (t) => -4.1 - 2.6 * (Math.max(0, t - 0.25) / 0.75) ** 2);
  kit.sign('five', 140.96, 2.8, -199.6, 5, 5, WEST_FACING);
  kit.skybridge([135.4, 141, -206.6, -204.2], 0.9, 3.9, facade.link(21));

  const landing = -8.8;
  kit.building([130, 152, -247.5, -226], landing, facade.office(11), {
    open: { south: [[131.5, 144]], north: [[134.6, 144.2]] },
    railed: ['west', 'east'],
  });
  kit.plenum([130.5, 134.2, -240.7, -234.9], landing, 2.8, { vents: 1 });
  kit.plenum([144.6, 151.5, -240.9, -234.5], landing, 3.2, { vents: 2 });
  kit.lowDuct([134.2, 144.6, -238.9, -236.7], landing, 1.12, 1.5, paint.duct);
  kit.steam.push(new Vector3(148, -5.4, -237.5));
  kit.prop('fanUnit', 149, landing, -228.9);
  kit.prop('mushroom', 132, landing, -243.9);
  kit.prop('acBox', 149.6, landing, -245.1, WEST_FACING);

  // The next roof is a storey higher: jump, catch the lip, pull up.
  const summit = -6.7;
  kit.building([128, 156, -277.5, -252.1], summit, facade.punched(12), {
    open: { south: [[134.6, 144.2]], west: [[-267.9, -261.1]] },
    railed: ['north', 'east', 'west'],
  });
  kit.trim([134.6, 144.2, -252, -251.93], summit - 0.42, summit, paint.red, { base: -1000 });

  // Red mast that carries the cable.
  kit.block([142.7, 146.1, -266.2, -262.8], summit, summit + 0.22, paint.red, { bevel: 0.04, surface: 'metal' });
  kit.lattice(144.4, -264.5, summit + 0.2, 10, 1.15, 0.62, paint.red, { bays: 7, bar: 0.12, solid: true });
  kit.trim([143.2, 145.6, -263.52, -263.1], summit + 1, summit + 2.9, paint.red, { bevel: 0.03 });
  kit.sign('six', 144.4, summit + 2, -263.085, 1.5, 1.5, SOUTH_FACING);
  kit.trim([143.15, 143.4, -265.1, -263.9], -0.6, -0.05, paint.red, { base: -1000 });
  kit.zipline(new Vector3(143.2, -0.32, -264.5), new Vector3(41, -25.7, -264.5));

  kit.prop('tank', 152, summit, -257.5);
  kit.prop('hut', 152.6, summit, -272.1, WEST_FACING);
  kit.prop('fanUnit', 131.4, summit, -273.9);
  kit.prop('acBox', 130, summit, -254.9, EAST_FACING);
  kit.prop('ductRun', 140, summit, -275.5);
  kit.chevrons(134.6, summit, -264.5, WEST, 3, 2.8);
}

// ---------------------------------------------------------------- section 6

/** Down the cable and flat out for the red gate. */
function lastLight(kit: LevelKit): void {
  const mid = -264.5;
  const lane: readonly [number, number] = [mid - 4.6, mid + 4.6];

  const arrival = -29.2;
  kit.building([24, 56, mid - 11, mid + 11], arrival, facade.office(13), {
    open: { east: [lane], west: [lane] },
    railed: ['north', 'south'],
  });
  // Portal that ends the cable, wide and tall enough to run straight through.
  for (const z of [mid - 3.6, mid + 3.3]) {
    kit.block([40.7, 41.3, z, z + 0.3], arrival, arrival + 4.35, paint.red, { surface: 'metal' });
  }
  kit.trim([40.75, 41.25, mid - 3.6, mid + 3.6], arrival + 3.85, arrival + 4.35, paint.red, { bevel: 0.03 });
  kit.collider([40.75, 41.25, mid - 3.6, mid + 3.6], arrival + 3.85, arrival + 4.35, { climbable: false });
  kit.trim([40.9, 41.1, mid - 0.14, mid + 0.14], arrival + 3.38, arrival + 3.86, paint.red, { base: -1000 });
  kit.plenum([44, 52, mid - 10.4, mid - 6.6], arrival, 2.7, { vents: 2 });
  kit.prop('fanUnit', 49, arrival, mid + 8.6);
  kit.prop('fanUnit', 45.4, arrival, mid + 8.6);
  kit.prop('hut', 30.6, arrival, mid + 8.6, SOUTH_FACING);
  kit.prop('tank', 28.4, arrival, mid - 8.2);
  kit.chevrons(29.6, arrival, mid, WEST, 3, 3);

  // Hop.
  const second = -30.4;
  kit.building([-4, 18.5, mid - 9, mid + 9], second, facade.punched(14), {
    open: { east: [lane], west: [lane] },
    railed: ['north', 'south'],
  });
  kit.block([6.1, 7.9, mid - 8.4, mid - 5.6], second, second + 1.4, paint.wall);
  kit.block([6.1, 7.9, mid + 5.6, mid + 8.4], second, second + 1.4, paint.wall);
  kit.hurdle([6.83, 7.17, mid - 5.6, mid + 5.6], second);
  kit.prop('acBox', 15, second, mid - 7.6, SOUTH_FACING);
  kit.prop('acBox', 13.2, second, mid - 7.6, SOUTH_FACING);
  kit.prop('skylight', 14, second, mid + 7, SOUTH_FACING);
  kit.prop('mast', -1.6, second, mid + 7);

  // Vault.
  const third = -31.4;
  kit.building([-33, -10.4, mid - 10, mid + 10], third, facade.fins(20), {
    open: { east: [lane], west: [lane] },
    railed: ['north', 'south'],
  });
  kit.vaultBox([-22.4, -21.5, mid - 9.6, mid + 9.6], third, 1.05);
  kit.prop('fanUnit', -14, third, mid + 7.8);
  kit.prop('cabinet', -28.6, third, mid - 9, SOUTH_FACING);
  kit.prop('dish', -29, third, mid + 7.4, 2.2);

  // Slide.
  const fourth = -32.8;
  kit.building([-65, -39.2, mid - 10, mid + 10], fourth, facade.curtain(15), {
    open: { east: [lane], west: [lane] },
    railed: ['north', 'south'],
  });
  kit.plenum([-56, -47, mid - 9.4, mid - 5], fourth, 3, { vents: 3 });
  kit.plenum([-56, -47, mid + 5, mid + 9.4], fourth, 3, { vents: 3 });
  kit.lowDuct([-52.4, -50.8, mid - 5, mid + 5], fourth, 1.15, 1.35, paint.redDuct);
  kit.steam.push(new Vector3(-52, -29.4, mid - 7));
  kit.prop('fanUnit', -61.6, fourth, mid + 7.6);

  // And fly.
  const fifth = -33.6;
  kit.building([-90, -71.4, mid - 8, mid + 8], fifth, facade.office(16), {
    open: { east: [lane], west: [[mid - 3, mid + 3]] },
    railed: ['north', 'south'],
  });
  kit.launchRamp(-87.7, mid, fifth, 3.6, 4.2, 0.9, WEST);
  kit.chevrons(-81.8, fifth, mid, WEST, 2, 2.8);
  kit.prop('skylight', -76.5, fifth, mid - 6, SOUTH_FACING);
  kit.prop('skylight', -76.5, fifth, mid + 6, SOUTH_FACING);
  kit.prop('gooseneck', -83, fifth, mid - 6.6);

  finishRoof(kit, mid);
}

function finishRoof(kit: LevelKit, mid: number): void {
  const { floor: y, x: gateX, height, halfWidth, pillar } = FINISH_GATE;
  kit.building([-145, -98.6, mid - 16, mid + 16], y, facade.curtain(17), {
    open: { east: [[mid - 6, mid + 6]] },
    railed: ['north', 'south', 'west'],
  });
  const half = halfWidth + pillar / 2;
  for (const z of [mid - half, mid + half]) {
    kit.block([gateX - pillar / 2, gateX + pillar / 2, z - pillar / 2, z + pillar / 2], y, y + height, paint.red, {
      bevel: 0.05,
      surface: 'metal',
    });
  }
  const depth = FINISH_GATE.beam / 2;
  const beam: Area = [gateX - depth, gateX + depth, mid - half - pillar / 2, mid + half + pillar / 2];
  kit.trim(beam, y + height, y + height + 1.5, paint.red, { bevel: 0.06, base: -1000 });
  kit.collider(beam, y + height, y + height + 1.5);
  kit.sign('finish', gateX + depth + 0.02, y + height + 0.8, mid, 2.8, 1.4, EAST_FACING);
  kit.sign('finish', gateX - depth - 0.02, y + height + 0.8, mid, 2.8, 1.4, WEST_FACING);

  // Chequered line under the gate.
  for (let i = 0; i < 22; i++) {
    for (let row = 0; row < 2; row++) {
      const x = gateX - 0.5 + row * 0.5;
      const z = mid - half + 0.5 + i * 0.5;
      const color = (i + row) % 2 === 0 ? { color: 0xffffff } : paint.redMatte;
      kit.paintFloor([x, x + 0.5, z, z + 0.5], y, color);
    }
  }
  kit.chevrons(-112, y, mid, WEST, 3, 3.4);
  kit.ring(-131.5, y, mid, 6.1, 7, paint.redMatte);
  kit.ring(-131.5, y, mid, 5.3, 5.5, paint.redMatte);

  // The mast can be seen from the very first roof.
  const mastX = -139;
  const mastZ = mid - 11;
  kit.block([mastX - 2.4, mastX + 2.4, mastZ - 2.4, mastZ + 2.4], y, y + 0.5, paint.red, { surface: 'metal' });
  kit.lattice(mastX, mastZ, y + 0.5, 14, 2, 0.8, paint.red, { bays: 13, bar: 0.17, solid: true });
  for (const [platform, radius] of [
    [1, 1.8],
    [7, 1.55],
    [12.6, 1.35],
  ] as const) {
    kit.gloss.cylinder([mastX, platform, mastZ], [mastX, platform + 0.9, mastZ], radius, paint.red, { segments: 18 });
  }
  kit.gloss.cylinder([mastX, 14, mastZ], [mastX, 22, mastZ], 0.13, paint.red, { segments: 8, endRadius: 0.05 });

  for (const x of [-103, -109, -115]) {
    kit.flagPole(x, mid - 14.6, y, 6.5, Color.red, 1.15);
    kit.flagPole(x, mid + 14.6, y, 6.5, Color.red, 1.15);
  }
  kit.prop('fanUnit', -103.4, y, mid - 12.4);
  kit.prop('fanUnit', -103.4, y, mid + 12.4);
  kit.plenum([-144, -137.5, mid + 9.4, mid + 15], y, 3, { vents: 2 });
  kit.prop('hut', -129, y, mid + 13.4, SOUTH_FACING);
}
