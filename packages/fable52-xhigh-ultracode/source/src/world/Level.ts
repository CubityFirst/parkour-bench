/**
 * The playable level, described as pure data (parts, colliders, checkpoints, triggers).
 * No rendering or DOM code: the same blueprint drives the visuals, the collision world
 * and the headless route tests.
 *
 * THE ROUTE (north is -Z, east is +X; about 630 m, a flawless run takes a little over a minute)
 *
 *   1 Warm-up    start roof, heading north: vault a low duct, slide under a trunk, a short gap.
 *   2 Rooftops   yard -> corner roof (turn east) -> narrow bridge -> ledge climb onto a
 *                terrace -> long drop jump -> one more gap.
 *   3 Vent run   four ventilation trunks to slide under, the openings weaving left and right.
 *   4 Glass wall a 13 m gap that only the bronze tower's face carries you across.
 *   5 Gauntlet   turn south: gap, vault, wall run on the smoked tower, slide, stairs.
 *   6 Crossing   the long girder at a full sprint, a vault in stride, a drop jump into the
 *                court and the climb out of it.
 *   7 Last light turn west: six descending jumps to the finish pad.
 *
 * Every number the route depends on lives in the exported constants below, and
 * `tests/support/RouteGuide.ts` derives the intended line from the same constants.
 */
import type { AABB, CameraShot, CheckpointSpec, HintZone, LevelBlueprint, SpawnPoint } from './types';
import {
  LevelKit,
  PARAPET_HEIGHT,
  TREE_PLANTER,
  acUnit,
  antennaMast,
  bench,
  boundsOfParts,
  building,
  bulkhead,
  cableTray,
  coolingTower,
  deck,
  directionSign,
  duct,
  floorStripe,
  landingLip,
  launchPlate,
  lowWall,
  pad,
  parapet,
  paving,
  pipeRun,
  planter,
  railing,
  roofHatch,
  skylight,
  slideBeam,
  solarArray,
  stairs,
  tower,
  tree,
  turnStripe,
  vaultBlock,
  ventStack,
  wallRunPanel,
  waterTank,
} from './LevelKit';
import type { Axis, BuildingStyle, Facing, Rect } from './LevelKit';

/** A flat roof: its footprint and the height of its walking surface. */
export interface Roof extends Rect {
  y: number;
}

export const STREET_Y = 0;
/** Four metres below the finish pad, the lowest surface of the route. */
export const KILL_Y = 67.9;

/** Yaw values for the four directions the route runs in. */
export const HEADING = {
  north: 0,
  east: -Math.PI / 2,
  south: Math.PI,
  west: Math.PI / 2,
} as const;

/**
 * The roofs of the route, in order. Gaps between consecutive roofs:
 * start-yard 3.0 | yard-corner 4.2 | terrace-drop 5.4 | drop-vents 4.2 | vents-glass 4.0 |
 * glass-catch 13 (wall run) | catch-link 4.2 | link-gallery 13 (wall run) |
 * gallery-pier 16 (the long bridge) | pier-court 4.6 | court-turn 4.4 |
 * turn-step1 5.0 | step1-step2 4.4 | step2-step3 4.6 | step3-step4 4.4 | step4-step5 4.8 |
 * step5-finish 5.5.
 *
 * The wall-run gaps are 13 m because the longest jumps the movement allows onto a roof 0.4 m
 * lower (full flow, pressed on the last moment of coyote time, caught by a mantle) reach
 * 11.3 m, and 12.4 m when a slide boost is carried into the jump: tests/route/fairness.test.ts
 * measures both.
 */
export const ROOFS = {
  start: { minX: -11, maxX: 11, minZ: -40, maxZ: 32, y: 80 },
  yard: { minX: -8, maxX: 8, minZ: -63, maxZ: -43, y: 79.5 },
  corner: { minX: -9, maxX: 9, minZ: -85.2, maxZ: -67.2, y: 78.5 },
  ledgeLow: { minX: 18, maxX: 26, minZ: -85.2, maxZ: -72.8, y: 78.5 },
  ledgeHigh: { minX: 26, maxX: 40, minZ: -85.2, maxZ: -69.2, y: 80.7 },
  drop: { minX: 45.4, maxX: 61.4, minZ: -84.2, maxZ: -70.2, y: 78.7 },
  vents: { minX: 65.6, maxX: 146, minZ: -85.2, maxZ: -69.2, y: 78.7 },
  glass: { minX: 150, maxX: 171, minZ: -81.2, maxZ: -71.2, y: 78.2 },
  catch: { minX: 184, maxX: 202, minZ: -81.2, maxZ: -63.2, y: 77.8 },
  link: { minX: 188, maxX: 198, minZ: -59, maxZ: -30, y: 77.8 },
  galleryLow: { minX: 188, maxX: 198, minZ: -17, maxZ: 23, y: 77.4 },
  galleryHigh: { minX: 188, maxX: 198, minZ: 23, maxZ: 37, y: 79.4 },
  pier: { minX: 188, maxX: 198, minZ: 53, maxZ: 71, y: 79.4 },
  courtLow: { minX: 188, maxX: 198, minZ: 75.6, maxZ: 91.6, y: 77.2 },
  courtHigh: { minX: 188, maxX: 198, minZ: 91.6, maxZ: 105.6, y: 79.4 },
  turn: { minX: 179, maxX: 200, minZ: 110, maxZ: 126, y: 78.9 },
  step1: { minX: 156, maxX: 174, minZ: 110, maxZ: 126, y: 77.9 },
  step2: { minX: 133.6, maxX: 151.6, minZ: 111, maxZ: 125, y: 76.9 },
  step3: { minX: 111, maxX: 129, minZ: 111, maxZ: 125, y: 75.9 },
  step4: { minX: 88.6, maxX: 106.6, minZ: 111, maxZ: 125, y: 74.9 },
  step5: { minX: 65.8, maxX: 83.8, minZ: 111, maxZ: 125, y: 73.9 },
  finish: { minX: 48.3, maxX: 60.3, minZ: 112, maxZ: 124, y: 71.9 },
} as const satisfies Record<string, Roof>;

/** The glass towers. Two of them carry the wall runs; the others frame the views. */
export const TOWERS = {
  /** Bronze tower north of the glass and catch roofs: its south face is wall run 1. */
  bronze: { minX: 154, maxX: 203, minZ: -111.2, maxZ: -81.2, topY: 118 },
  /** Smoked tower inside the bend of the route: its east face is wall run 2. */
  smoke: { minX: 160, maxX: 188, minZ: -47, maxZ: -7, topY: 101 },
  /** Bronze tower west of the yard: frames the opening view. */
  west: { minX: -42, maxX: -18, minZ: -90, maxZ: -60, topY: 112 },
  /** Smoked tower north of the terrace: backdrop of the drop jump. */
  north: { minX: 30, maxX: 58, minZ: -119, maxZ: -95, topY: 106 },
} as const;

/** The four straight lines the route follows (the coordinate that stays constant on each). */
export const LINES = {
  /** Sections 1-2 run north along this X. */
  northX: 0,
  /** Sections 2-4 run east along this Z. */
  eastZ: -77.2,
  /** Sections 5-6 run south along this X. */
  southX: 193,
  /** Section 7 runs west along this Z. */
  westZ: 118,
} as const;

/** Half width of the parapet opening and teal plate at a take-off edge. */
export const LAUNCH_HALF_WIDTH = 3;
/** Half width of the parapet opening on the arrival side of a gap (wider than the launch: jumps drift). */
const ARRIVAL_HALF_WIDTH = 3.5;
const LAUNCH_PLATE_DEPTH = 1.4;
/**
 * Width of the paved lane, the launch plate and the parapet opening beside a wall-run wall.
 * The opening is the gate to the run: a body that fits through it is at most 0.9 m from the
 * glass, inside the reach from which a jump catches the wall (`PLAYER.wallRunProbe`).
 */
export const WALL_LANE_WIDTH = 1.5;
/**
 * Half the depth of the finish line. The line lies across the middle of the finish pad, under
 * the light curtain, so the run ends on the pad as the body meets the light: not in the air
 * above the pad's edge.
 */
const FINISH_LINE_HALF_DEPTH = 0.3;
/** The wall-run bands start this far above the take-off roof: hip to chest height, below the eye line. */
const WALL_BAND_LIFT = 0.7;
/** Parapets are this thick; walkable space ends this far inside a roof's footprint. */
const EDGE = 0.3;
/**
 * The railings above a ledge to climb start this far beyond the ends of its teal lip: half a
 * body's width (0.3 m) and a little. The ledge is then free to stand on wherever the middle of
 * the body faces the teal, so the whole lip keeps its promise, ends included.
 */
const LIP_SHOULDER = 0.35;
/**
 * The painted line of the two right-angled turns (corner roof, turn roof) leaves its first
 * straight this far before the corner and rejoins the second this far after it. The racing line
 * cuts the same corner from 4 m out (tests/support/RouteGuide.ts); half a metre less keeps the
 * diagonal on the pavers.
 */
const TURN_STRIPE_CUT = 3.5;
/**
 * The chevron sign at either turn hangs on the stair head beside its door, on the side the route
 * turns to, with its middle at the height of the eyes.
 */
const TURN_SIGN_OFFSET = 1.85;
const TURN_SIGN_HEIGHT = 1.1;

/** Section 1: the teal duct to vault, set in a low wall across the start roof. */
export const TUTORIAL_VAULT = { minX: -3.5, maxX: 3.5, minZ: -5.4, maxZ: -4.6, height: 0.75 } as const;

/** Clear height under every slide trunk. */
export const SLIDE_CLEARANCE = 1.2;
/**
 * Height of the trunks themselves. Their tops (2.9 m) are out of reach of a jump from
 * anything a player can get onto before them: those things stand about a metre (an AC unit
 * 1.00 m, the rain cap of an exhaust stack 1.06 m), and with a 1.36 m jump and the 0.35 m the
 * body steps up that comes to 2.77 m. The only way
 * past is underneath. Whatever is dressed onto a roof within a jump of a trunk has to keep to
 * that: lower than 1.19 m, or too tall and too smooth to be got onto at all
 * (tests/level/route.test.ts holds every solid to it).
 */
const SLIDE_TRUNK_HEIGHT = 1.7;
/** Exhaust stacks between the trunks: with its rain cap a stack stands 1.06 m, a parapet's height, and lends no more. */
const TRUNK_BAY_STACK_HEIGHT = 0.9;

/**
 * The straight run-up the route takes to every trunk (the slide's lead-in plus eight metres,
 * tests/support/RouteGuide.ts): a sideways step toward the next opening has to be over by then.
 */
const SLIDE_APPROACH = 9.7;

/** Section 1: the first trunk to slide under (travel along Z, toward -Z). */
export const TUTORIAL_SLIDE = { minZ: -25, maxZ: -22, openMinX: -2.5, openMaxX: 2.5 } as const;

/** Section 2: the narrow bridge from the corner roof to the ledge roof. */
export const BRIDGE = { minX: 9, maxX: 18, minZ: LINES.eastZ - 1, maxZ: LINES.eastZ + 1, y: 78.5 } as const;

/**
 * Section 6: the long girder from the upper gallery to the pier. As wide as the first bridge and
 * nearly twice as long, and met at a full sprint instead of out of a turn.
 */
export const LONG_BRIDGE = {
  minX: LINES.southX - 1,
  maxX: LINES.southX + 1,
  minZ: ROOFS.galleryHigh.maxZ,
  maxZ: ROOFS.pier.minZ,
  y: ROOFS.galleryHigh.y,
} as const;

/** Section 6: the teal block on the pier, met at the speed the bridge was crossed at. */
export const PIER_VAULT = { minX: LINES.southX - 2, maxX: LINES.southX + 2, minZ: 61.6, maxZ: 62.4, height: 1.0 } as const;

/**
 * Section 3: trunks on the vents roof (travel along X, toward +X). The second opening is
 * offset to the south and the fourth to the north, so the line weaves between them.
 */
export const VENT_SLIDES = [
  { minX: 79, maxX: 82, openMinZ: LINES.eastZ - 2, openMaxZ: LINES.eastZ + 2 },
  { minX: 96, maxX: 100, openMinZ: LINES.eastZ + 0.4, openMaxZ: LINES.eastZ + 4.4 },
  { minX: 114, maxX: 117, openMinZ: LINES.eastZ - 2, openMaxZ: LINES.eastZ + 2 },
  { minX: 131, maxX: 135, openMinZ: LINES.eastZ - 4.4, openMaxZ: LINES.eastZ - 0.4 },
] as const;

/** Section 4: wall run along the bronze tower's south face (the wall is on the runner's left). */
export const WALL_RUN_1 = {
  planeZ: TOWERS.bronze.maxZ,
  takeOffX: ROOFS.glass.maxX,
  landingX: ROOFS.catch.minX,
  bandFromX: ROOFS.glass.maxX - 9,
  bandToX: ROOFS.catch.minX + 9,
} as const;

/** Section 4: the teal pipe on the catch roof runs along this X, just east of the launch plate it leads to. */
export const CATCH_GUIDE_PIPE_X = LINES.southX + LAUNCH_HALF_WIDTH + 0.4;
/** Height of that pipe's axis above the roof: its crown (0.24 m) stays below the step-up height. */
const GUIDE_PIPE_LIFT = 0.17;

/** Section 5: the teal block to vault on the link roof. */
export const LINK_VAULT = { minX: LINES.southX - 2, maxX: LINES.southX + 2, minZ: -50, maxZ: -49.2, height: 1.0 } as const;

/** Section 5: wall run along the smoked tower's east face (the wall is on the runner's right). */
export const WALL_RUN_2 = {
  planeX: TOWERS.smoke.maxX,
  takeOffZ: ROOFS.link.maxZ,
  landingZ: ROOFS.galleryLow.minZ,
  bandFromZ: ROOFS.link.maxZ - 9,
  bandToZ: ROOFS.galleryLow.minZ + 9,
} as const;

/** Section 5: the trunk on the gallery roof (travel along Z, toward +Z). */
export const GALLERY_SLIDE = { minZ: 10, maxZ: 13, openMinX: LINES.southX - 4, openMaxX: LINES.southX } as const;

/** Section 5: the flight of steps from the lower gallery up to the upper one. */
export const GALLERY_STAIRS = { minZ: 18, maxZ: ROOFS.galleryHigh.minZ, rise: ROOFS.galleryHigh.y - ROOFS.galleryLow.y } as const;

const IVORY: BuildingStyle = { facade: 'facadeIvory', attic: 'plaster' };
const SAND: BuildingStyle = { facade: 'facadeSand', attic: 'sandstone' };
const CONCRETE: BuildingStyle = { facade: 'facadeConcrete', attic: 'concrete' };

/** The walkable rectangle of a roof: its footprint minus the parapets. */
function inner(roof: Rect): Rect {
  return { minX: roof.minX + EDGE, maxX: roof.maxX - EDGE, minZ: roof.minZ + EDGE, maxZ: roof.maxZ - EDGE };
}

/** A box spanning `rect` from a little below the floor to well above head height. */
function zone(rect: Rect, floorY: number, height = 5): AABB {
  return { minX: rect.minX, maxX: rect.maxX, minZ: rect.minZ, maxZ: rect.maxZ, minY: floorY - 0.5, maxY: floorY + height };
}

/**
 * A pair of hedges inside the parapet either side of a take-off, each reaching from near the
 * opening to the corner of the roof. From the far end of a roof the gap in the green is the way
 * off it, long before the teal plate between the two can be made out. Lower than the parapet
 * they stand against, so they lend no height.
 */
function launchHedges(kit: LevelKit, roof: Roof, edge: Facing, centre: number): void {
  const depth = 0.8;
  const offParapet = EDGE + 0.1;
  const fromOpening = LAUNCH_HALF_WIDTH + 0.4;
  const fromCorner = EDGE + 0.3;
  const alongX = edge === 'north' || edge === 'south';
  const spans: Array<[number, number]> = alongX
    ? [
        [roof.minX + fromCorner, centre - fromOpening],
        [centre + fromOpening, roof.maxX - fromCorner],
      ]
    : [
        [roof.minZ + fromCorner, centre - fromOpening],
        [centre + fromOpening, roof.maxZ - fromCorner],
      ];
  for (const [from, to] of spans) {
    switch (edge) {
      case 'north':
        planter(kit, { minX: from, maxX: to, minZ: roof.minZ + offParapet, maxZ: roof.minZ + offParapet + depth }, roof.y);
        break;
      case 'south':
        planter(kit, { minX: from, maxX: to, minZ: roof.maxZ - offParapet - depth, maxZ: roof.maxZ - offParapet }, roof.y);
        break;
      case 'west':
        planter(kit, { minX: roof.minX + offParapet, maxX: roof.minX + offParapet + depth, minZ: from, maxZ: to }, roof.y);
        break;
      case 'east':
        planter(kit, { minX: roof.maxX - offParapet - depth, maxX: roof.maxX - offParapet, minZ: from, maxZ: to }, roof.y);
        break;
    }
  }
}

// ---------------------------------------------------------------------------------- section 1

function buildStartRoof(kit: LevelKit): void {
  const roof = ROOFS.start;
  const y = roof.y;
  const walk = inner(roof);
  building(kit, roof, y, STREET_Y, IVORY);
  parapet(kit, roof, y, 'plaster', { north: [[-LAUNCH_HALF_WIDTH, LAUNCH_HALF_WIDTH]] });

  // The walkway runs from the stair door to the launch plate: the first thing the eye follows.
  paving(kit, { minX: -2, maxX: 2, minZ: roof.minZ + LAUNCH_PLATE_DEPTH, maxZ: 28.2 }, y);
  bulkhead(kit, { minX: -2.4, maxX: 2.4, minZ: 28.2, maxZ: 31.7 }, y, { doorFacing: 'north' });
  launchPlate(kit, { minX: -LAUNCH_HALF_WIDTH, maxX: LAUNCH_HALF_WIDTH, minZ: roof.minZ, maxZ: roof.minZ + LAUNCH_PLATE_DEPTH }, y, 'north');

  // Small obstacle: a teal duct in a low dividing wall. Vault it with E or simply jump it.
  vaultBlock(kit, TUTORIAL_VAULT, y, TUTORIAL_VAULT.height);
  lowWall(kit, { minX: walk.minX, maxX: TUTORIAL_VAULT.minX, minZ: TUTORIAL_VAULT.minZ + 0.1, maxZ: TUTORIAL_VAULT.maxZ - 0.1 }, y, 0.95, 'plaster');
  lowWall(kit, { minX: TUTORIAL_VAULT.maxX, maxX: walk.maxX, minZ: TUTORIAL_VAULT.minZ + 0.1, maxZ: TUTORIAL_VAULT.maxZ - 0.1 }, y, 0.95, 'plaster');

  // First slide: a ventilation trunk across the whole roof with one low opening.
  slideBeam(kit, {
    axis: 'z',
    from: TUTORIAL_SLIDE.minZ,
    to: TUTORIAL_SLIDE.maxZ,
    spanMin: walk.minX,
    spanMax: walk.maxX,
    openMin: TUTORIAL_SLIDE.openMinX,
    openMax: TUTORIAL_SLIDE.openMaxX,
    floorY: y,
    approachFrom: 1,
    clearance: SLIDE_CLEARANCE,
    reachMin: roof.minX,
    reachMax: roof.maxX,
    ductHeight: SLIDE_TRUNK_HEIGHT,
  });

  // --- dressing, kept clear of the walkway ---
  // Terrace by the door: decking, planters and a mast.
  deck(kit, { minX: 3.6, maxX: 10.2, minZ: 24.4, maxZ: 31.2 }, y);
  planter(kit, { minX: 3.6, maxX: 4.4, minZ: 24.4, maxZ: 29.2 }, y);
  planter(kit, { minX: 5.4, maxX: 10.2, minZ: 24.4, maxZ: 25.2 }, y);
  antennaMast(kit, -9.6, 30.6, y, 8);
  // West strip: photovoltaics angled at the low sun, and a roof light nearer the door.
  solarArray(kit, { minX: -10.2, maxX: -4.4, minZ: -3, maxZ: 8.2 }, y, 'x');
  skylight(kit, { minX: -9.2, maxX: -4.6, minZ: 11.8, maxZ: 18 }, y);
  // East strip: a rank of AC units on one pad, fed by one duct along the parapet.
  pad(kit, { minX: 6.5, maxX: 9.3, minZ: -2.2, maxZ: 17.2 }, y);
  for (const z of [16, 12.6, 9.2, 5.8, 2.4, -1]) acUnit(kit, 7.4, z, y, 'west');
  duct(kit, 'z', -3.2, 18, 9.7, y);
  // Between the two obstacles: a pair of roof lights flanking the walkway.
  skylight(kit, { minX: -9.2, maxX: -4.6, minZ: -17, maxZ: -10.8 }, y);
  skylight(kit, { minX: 4.6, maxX: 9.2, minZ: -17, maxZ: -10.8 }, y);
  // Beyond the trunk: tank and vents frame the opening in the parapet.
  waterTank(kit, 7.6, -35.4, y);
  for (const z of [-32.2, -34.6, -37]) ventStack(kit, -8.4, z, y, 1.25);
  pipeRun(kit, 'z', -38.6, -30.4, -10.3, y);
}

// ---------------------------------------------------------------------------------- section 2

function buildYardRoof(kit: LevelKit): void {
  const roof = ROOFS.yard;
  const y = roof.y;
  building(kit, roof, y, STREET_Y, SAND);
  parapet(kit, roof, y, 'sandstone', {
    south: [[-ARRIVAL_HALF_WIDTH, ARRIVAL_HALF_WIDTH]],
    north: [[-LAUNCH_HALF_WIDTH, LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'south', roof.maxZ, -LAUNCH_HALF_WIDTH, LAUNCH_HALF_WIDTH, y);
  paving(kit, { minX: -2, maxX: 2, minZ: roof.minZ + LAUNCH_PLATE_DEPTH, maxZ: roof.maxZ - 0.3 }, y);
  launchPlate(kit, { minX: -LAUNCH_HALF_WIDTH, maxX: LAUNCH_HALF_WIDTH, minZ: roof.minZ, maxZ: roof.minZ + LAUNCH_PLATE_DEPTH }, y, 'north');

  pad(kit, { minX: -6.9, maxX: -4.9, minZ: -55.4, maxZ: -46.2 }, y);
  for (const z of [-47.4, -50.8, -54.2]) acUnit(kit, -5.9, z, y, 'east');
  duct(kit, 'z', -56, -45.6, -7.3, y, { width: 0.5 });
  bulkhead(kit, { minX: 4.2, maxX: 7.4, minZ: -58.6, maxZ: -54.4 }, y, { doorFacing: 'west', mat: 'sandstone' });
  planter(kit, { minX: 4.4, maxX: 7.4, minZ: -50.6, maxZ: -49.8 }, y);
  ventStack(kit, 6.4, -46.2, y, 1.1);
}

function buildCornerRoof(kit: LevelKit): void {
  const roof = ROOFS.corner;
  const y = roof.y;
  building(kit, roof, y, STREET_Y, IVORY);
  parapet(kit, roof, y, 'plaster', {
    south: [[-ARRIVAL_HALF_WIDTH, ARRIVAL_HALF_WIDTH]],
    // Exactly as wide as the bridge: there is no strip of open edge beside it to run off.
    east: [[BRIDGE.minZ, BRIDGE.maxZ]],
  });
  landingLip(kit, 'south', roof.maxZ, -LAUNCH_HALF_WIDTH, LAUNCH_HALF_WIDTH, y);

  // The way north is closed by the stair bulkhead; pavers and a teal stripe turn the eye east.
  paving(kit, { minX: -2, maxX: 2, minZ: LINES.eastZ - 2, maxZ: roof.maxZ - 0.3 }, y);
  paving(kit, { minX: 2, maxX: roof.maxX, minZ: LINES.eastZ - 2, maxZ: LINES.eastZ + 2 }, y);
  // The Wayline stripe: straight on from the landing, then across the corner and right toward the bridge.
  turnStripe(kit, { x: LINES.northX, z: roof.maxZ - 4 }, { x: LINES.northX, z: LINES.eastZ }, { x: roof.maxX, z: LINES.eastZ }, y + 0.03, TURN_STRIPE_CUT);
  // The stair head looks back down the line, across the yard and the gap. Its door is a door and
  // nothing to run at: what is teal on this wall is the sign beside it, and that points east.
  const stairHead = { minX: -3, maxX: 3, minZ: -84.6, maxZ: -80.8 };
  bulkhead(kit, stairHead, y, { doorFacing: 'south', height: 3.1 });
  directionSign(kit, 'south', stairHead.maxZ, LINES.northX + TURN_SIGN_OFFSET, y + TURN_SIGN_HEIGHT, 1);
  waterTank(kit, -6.4, -82.2, y, 2.4, 2.3);
  for (const x of [4.6, 6.6]) ventStack(kit, x, -83.4, y, 1.2);
  pad(kit, { minX: -7.6, maxX: -5.6, minZ: -75, maxZ: -69.2 }, y);
  for (const z of [-70.4, -73.8]) acUnit(kit, -6.6, z, y, 'east');
  skylight(kit, { minX: 4.2, maxX: 7.8, minZ: -73.4, maxZ: -69 }, y);

  girderBridge(kit, BRIDGE, 'x', 0.55);
}

/** A narrow bridge: a steel girder, `depth` deep, with a teal line down each edge of its deck. */
function girderBridge(kit: LevelKit, span: Roof, axis: Axis, depth: number): void {
  const plate = 0.06;
  const line = 0.14;
  const bottom = span.y - depth;
  kit.box('metalDark', span.minX, bottom, span.minZ, span.maxX, span.y - plate, span.maxZ);
  kit.box('metal', span.minX, span.y - plate, span.minZ, span.maxX, span.y, span.maxZ);
  kit.solid(span.minX, bottom, span.minZ, span.maxX, span.y, span.maxZ);
  if (axis === 'x') {
    floorStripe(kit, { minX: span.minX, maxX: span.maxX, minZ: span.minZ, maxZ: span.minZ + line }, span.y);
    floorStripe(kit, { minX: span.minX, maxX: span.maxX, minZ: span.maxZ - line, maxZ: span.maxZ }, span.y);
  } else {
    floorStripe(kit, { minX: span.minX, maxX: span.minX + line, minZ: span.minZ, maxZ: span.maxZ }, span.y);
    floorStripe(kit, { minX: span.maxX - line, maxX: span.maxX, minZ: span.minZ, maxZ: span.maxZ }, span.y);
  }
}

function buildLedgeRoofs(kit: LevelKit): void {
  const low = ROOFS.ledgeLow;
  const high = ROOFS.ledgeHigh;
  building(kit, low, low.y, STREET_Y, SAND);
  building(kit, high, high.y, STREET_Y, SAND);
  parapet(kit, low, low.y, 'sandstone', {
    west: [[BRIDGE.minZ, BRIDGE.maxZ]],
    east: [[low.minZ, low.maxZ]],
  });
  // The terrace wall is the ledge to climb: 2.2 m, marked along the stretch facing the bridge.
  landingLip(kit, 'west', high.minX, LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH, high.y);
  floorStripe(kit, { minX: low.minX, maxX: low.maxX, minZ: LINES.eastZ - 0.15, maxZ: LINES.eastZ + 0.15 }, low.y);
  for (const x of [19.6, 21.6]) ventStack(kit, x, low.maxZ - 0.9, low.y, 1.1);
  acUnit(kit, 21, -83.4, low.y, 'south');

  // Above the climb the terrace edge carries a light railing instead of a parapet.
  parapet(kit, high, high.y, 'sandstone', {
    west: [[high.minZ, high.maxZ]],
    east: [[LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH]],
  });
  railing(kit, 'z', high.minZ + EDGE, LINES.eastZ - LAUNCH_HALF_WIDTH - LIP_SHOULDER, high.minX + 0.12, high.y);
  railing(kit, 'z', LINES.eastZ + LAUNCH_HALF_WIDTH + LIP_SHOULDER, high.maxZ - EDGE, high.minX + 0.12, high.y);
  paving(kit, { minX: high.minX + 0.3, maxX: high.maxX - LAUNCH_PLATE_DEPTH, minZ: LINES.eastZ - 2, maxZ: LINES.eastZ + 2 }, high.y);
  launchPlate(
    kit,
    { minX: high.maxX - LAUNCH_PLATE_DEPTH, maxX: high.maxX, minZ: LINES.eastZ - LAUNCH_HALF_WIDTH, maxZ: LINES.eastZ + LAUNCH_HALF_WIDTH },
    high.y,
    'east',
  );
  solarArray(kit, { minX: 28, maxX: 38.4, minZ: -84.6, maxZ: -80.6 }, high.y, 'x');
  skylight(kit, { minX: 28.4, maxX: 37.2, minZ: -73.4, maxZ: -70.6 }, high.y);
}

function buildDropRoof(kit: LevelKit): void {
  const roof = ROOFS.drop;
  const y = roof.y;
  building(kit, roof, y, STREET_Y, CONCRETE);
  parapet(kit, roof, y, 'concrete', {
    west: [[LINES.eastZ - ARRIVAL_HALF_WIDTH, LINES.eastZ + ARRIVAL_HALF_WIDTH]],
    east: [[LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'west', roof.minX, LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH, y);
  paving(kit, { minX: roof.minX + 0.3, maxX: roof.maxX - LAUNCH_PLATE_DEPTH, minZ: LINES.eastZ - 2, maxZ: LINES.eastZ + 2 }, y);
  launchPlate(
    kit,
    { minX: roof.maxX - LAUNCH_PLATE_DEPTH, maxX: roof.maxX, minZ: LINES.eastZ - LAUNCH_HALF_WIDTH, maxZ: LINES.eastZ + LAUNCH_HALF_WIDTH },
    y,
    'east',
  );
  // The cooling plant stands south of the line, where the low sun lays its shadow across the run-up.
  pad(kit, { minX: 53.1, maxX: 58.7, minZ: -74, maxZ: -71 }, y);
  for (const x of [54.6, 57.2]) coolingTower(kit, x, -72.5, y);
  pad(kit, { minX: 47.8, maxX: 53.6, minZ: -83.7, maxZ: -82.1 }, y);
  for (const x of [49, 52.4]) acUnit(kit, x, -82.9, y, 'south');
  ventStack(kit, 47.4, -72.2, y, 1.2);
  ventStack(kit, 49.2, -72.2, y, 1.2);
}

// ---------------------------------------------------------------------------------- section 3

function buildVentsRoof(kit: LevelKit): void {
  const roof = ROOFS.vents;
  const y = roof.y;
  const walk = inner(roof);
  building(kit, roof, y, STREET_Y, IVORY);
  parapet(kit, roof, y, 'plaster', {
    west: [[LINES.eastZ - ARRIVAL_HALF_WIDTH, LINES.eastZ + ARRIVAL_HALF_WIDTH]],
    east: [[LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'west', roof.minX, LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH, y);
  launchPlate(
    kit,
    { minX: roof.maxX - LAUNCH_PLATE_DEPTH, maxX: roof.maxX, minZ: LINES.eastZ - LAUNCH_HALF_WIDTH, maxZ: LINES.eastZ + LAUNCH_HALF_WIDTH },
    y,
    'east',
  );

  for (const trunk of VENT_SLIDES) {
    slideBeam(kit, {
      axis: 'x',
      from: trunk.minX,
      to: trunk.maxX,
      spanMin: walk.minZ,
      spanMax: walk.maxZ,
      openMin: trunk.openMinZ,
      openMax: trunk.openMaxZ,
      floorY: y,
      approachFrom: -1,
      clearance: SLIDE_CLEARANCE,
      reachMin: roof.minZ,
      reachMax: roof.maxZ,
      ductHeight: SLIDE_TRUNK_HEIGHT,
    });
  }

  // Feeder ducts run along both parapets and tie the trunks into one plant.
  for (let i = 1; i < VENT_SLIDES.length; i++) {
    const from = VENT_SLIDES[i - 1].maxX;
    const to = VENT_SLIDES[i].minX;
    duct(kit, 'x', from, to, walk.minZ + 0.5, y, { width: 0.7, height: 0.55 });
    duct(kit, 'x', from, to, walk.maxZ - 0.5, y, { width: 0.7, height: 0.55 });
  }
  // The service path: pavers from the landing to the launch plate, stepping sideways on a wider
  // pad after every trunk, so the floor shows the weave of the line before the trunks do. A little
  // narrower than the openings: its edges never lie in the plane of a housing.
  const pathHalf = 1.8;
  const centres = [...VENT_SLIDES.map((trunk) => (trunk.openMinZ + trunk.openMaxZ) / 2), LINES.eastZ];
  let pathFrom = roof.minX + EDGE;
  VENT_SLIDES.forEach((trunk, index) => {
    const here = centres[index];
    const next = centres[index + 1];
    const stepFrom = trunk.maxX + 1;
    const stepTo = index + 1 < VENT_SLIDES.length ? VENT_SLIDES[index + 1].minX - SLIDE_APPROACH : roof.maxX - 5;
    paving(kit, { minX: pathFrom, maxX: stepFrom, minZ: here - pathHalf, maxZ: here + pathHalf }, y);
    paving(kit, { minX: stepFrom, maxX: stepTo, minZ: Math.min(here, next) - pathHalf, maxZ: Math.max(here, next) + pathHalf }, y);
    pathFrom = stepTo;
  });
  paving(kit, { minX: pathFrom, maxX: roof.maxX - LAUNCH_PLATE_DEPTH, minZ: LINES.eastZ - pathHalf, maxZ: LINES.eastZ + pathHalf }, y);

  // A machine yard: every group of plant stands on its own pad against a feeder duct, the two
  // sides of a bay never alike, and nothing taller than a casing anywhere near a trunk.
  const northRow = walk.minZ + 1.8;
  const southRow = walk.maxZ - 2.1;
  const northPad = (minX: number, maxX: number): void => pad(kit, { minX, maxX, minZ: walk.minZ + 0.9, maxZ: walk.minZ + 2.7 }, y);
  const southPad = (minX: number, maxX: number): void => pad(kit, { minX, maxX, minZ: walk.maxZ - 2.9, maxZ: walk.maxZ - 0.9 }, y);
  // Arrival bay: the stair bulkhead, and the mast with its cable run to the first trunk. The
  // bulkhead is no ledge: from its top (3.06 m) the first trunk was one jump away.
  bulkhead(kit, { minX: 70.4, maxX: 74.6, minZ: -73.6, maxZ: -70.2 }, y, { doorFacing: 'north', unclimbable: true });
  antennaMast(kit, 67.4, -83.6, y, 7);
  cableTray(kit, 'x', 67.7, VENT_SLIDES[0].minX, -83.6, y);
  roofHatch(kit, 76.2, northRow + 0.5, y);
  // Bay 1: a rank of condensers south, exhaust stacks north.
  southPad(84.2, 93.4);
  for (const x of [85.4, 88.8, 92.2]) acUnit(kit, x, southRow, y, 'north');
  northPad(84.9, 91.9);
  for (const x of [86, 88.4, 90.8]) ventStack(kit, x, northRow, y, TRUNK_BAY_STACK_HEIGHT);
  cableTray(kit, 'x', 91.2, VENT_SLIDES[1].minX, northRow, y);
  // Bay 2: a chiller and a condenser north, a hatch and two stacks south.
  northPad(102.4, 111.4);
  acUnit(kit, 105, northRow, y, 'south', 3.2);
  acUnit(kit, 109.8, northRow, y, 'south');
  southPad(103.6, 110.4);
  roofHatch(kit, 104.6, southRow + 0.3, y);
  for (const x of [107, 109.4]) ventStack(kit, x, southRow + 0.3, y, TRUNK_BAY_STACK_HEIGHT);
  // Bay 3: two condensers of unequal length and a hatch south, stacks north with their cable run to the last trunk.
  southPad(119.4, 128.4);
  acUnit(kit, 121, southRow, y, 'north', 2.4);
  acUnit(kit, 124.6, southRow, y, 'north');
  roofHatch(kit, 127.4, southRow + 0.3, y);
  northPad(119.9, 126.9);
  for (const x of [121, 123.4, 125.8]) ventStack(kit, x, northRow, y, TRUNK_BAY_STACK_HEIGHT);
  cableTray(kit, 'x', 126.2, VENT_SLIDES[3].minX, northRow, y);
  // Exit bay: the last two stacks, clear of the run-up and more than four metres from the edge that faces the next roof.
  southPad(138.4, 142.2);
  for (const x of [139.4, 141.2]) ventStack(kit, x, southRow + 0.3, y, 1.2);
}

// ---------------------------------------------------------------------------------- section 4

function buildGlassRoof(kit: LevelKit): void {
  const roof = ROOFS.glass;
  const y = roof.y;
  const bronze = TOWERS.bronze;
  building(kit, roof, y, STREET_Y, CONCRETE);
  parapet(kit, roof, y, 'concrete', {
    west: [[LINES.eastZ - ARRIVAL_HALF_WIDTH, LINES.eastZ + ARRIVAL_HALF_WIDTH]],
    // The tower replaces the parapet along the north edge; the gate to the wall run is one lane wide.
    north: [[bronze.minX, roof.maxX]],
    east: [[roof.minZ, roof.minZ + WALL_LANE_WIDTH]],
  });
  landingLip(kit, 'west', roof.minX, LINES.eastZ - LAUNCH_HALF_WIDTH, LINES.eastZ + LAUNCH_HALF_WIDTH, y);
  // A paved lane hugs the tower and ends on the launch plate.
  paving(kit, { minX: bronze.minX + 2, maxX: roof.maxX - LAUNCH_PLATE_DEPTH, minZ: roof.minZ, maxZ: roof.minZ + WALL_LANE_WIDTH }, y);
  launchPlate(kit, { minX: roof.maxX - LAUNCH_PLATE_DEPTH, maxX: roof.maxX, minZ: roof.minZ, maxZ: roof.minZ + WALL_LANE_WIDTH }, y, 'east');
  // From the landing the pavers step across to the lane, one stride to the left at a time: the floor
  // makes the drift toward the glass before the band on the tower can be read.
  const laneZ = roof.minZ + WALL_LANE_WIDTH;
  const laneFromX = bronze.minX + 2;
  paving(kit, { minX: roof.minX + EDGE, maxX: bronze.minX, minZ: LINES.eastZ - 1.8, maxZ: LINES.eastZ + 1.8 }, y);
  paving(kit, { minX: bronze.minX, maxX: laneFromX, minZ: roof.minZ, maxZ: LINES.eastZ + 0.4 }, y);
  paving(kit, { minX: laneFromX, maxX: laneFromX + 1.5, minZ: laneZ, maxZ: LINES.eastZ + 0.4 }, y);
  paving(kit, { minX: laneFromX + 1.5, maxX: laneFromX + 5, minZ: laneZ, maxZ: laneZ + 1.5 }, y);

  duct(kit, 'x', 156, 170.2, -72, y, { width: 0.6, height: 0.5 });
  for (const x of [159.6, 162, 164.4]) ventStack(kit, x, -73.4, y, 1.15);
}

function buildCatchRoof(kit: LevelKit): void {
  const roof = ROOFS.catch;
  const y = roof.y;
  building(kit, roof, y, STREET_Y, IVORY);
  parapet(kit, roof, y, 'plaster', {
    north: [[roof.minX, roof.maxX]],
    west: [[roof.minZ, roof.minZ + 5]],
    south: [[LINES.southX - LAUNCH_HALF_WIDTH, LINES.southX + LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'west', roof.minX, roof.minZ, roof.minZ + 4, y);
  paving(kit, { minX: roof.minX + 0.3, maxX: LINES.southX + 2, minZ: roof.minZ, maxZ: roof.minZ + WALL_LANE_WIDTH }, y);
  paving(kit, { minX: LINES.southX - 2, maxX: LINES.southX + 2, minZ: roof.minZ + WALL_LANE_WIDTH, maxZ: roof.maxZ - LAUNCH_PLATE_DEPTH }, y);
  launchPlate(
    kit,
    { minX: LINES.southX - LAUNCH_HALF_WIDTH, maxX: LINES.southX + LAUNCH_HALF_WIDTH, minZ: roof.maxZ - LAUNCH_PLATE_DEPTH, maxZ: roof.maxZ },
    y,
    'south',
  );

  // The one turn without a painted stripe: a Wayline pipe comes out of the tower, crosses the end of
  // the lane and runs south to the launch plate. It lies low on its saddles, under the height a
  // stride steps over, because a wall run ridden to its end comes down on the far side of it.
  pipeRun(kit, 'z', roof.minZ, roof.maxZ - EDGE, CATCH_GUIDE_PIPE_X, y, 'accent', GUIDE_PIPE_LIFT);

  // The tank west of the line and the stair head east of it stand either side of the way off this
  // roof: from the end of the wall run the launch is the gap between the two. A bench by the door.
  waterTank(kit, roof.minX + 2.8, -66.4, y);
  pad(kit, { minX: roof.minX + 1.4, maxX: roof.minX + 3.4, minZ: -73.8, maxZ: -68.2 }, y);
  for (const z of [-72.6, -69.2]) acUnit(kit, roof.minX + 2.4, z, y, 'east');
  bulkhead(kit, { minX: roof.maxX - 3.6, maxX: roof.maxX - 0.4, minZ: -70.6, maxZ: -66 }, y, { doorFacing: 'west' });
  bench(kit, { minX: roof.maxX - 3.2, maxX: roof.maxX - 1.2, minZ: -65.2, maxZ: -64.7 }, y);
}

function buildTowers(kit: LevelKit): void {
  tower(kit, TOWERS.bronze, TOWERS.bronze.topY, STREET_Y, 'glassBronze');
  tower(kit, TOWERS.smoke, TOWERS.smoke.topY, STREET_Y, 'glassSmoke');
  tower(kit, TOWERS.west, TOWERS.west.topY, STREET_Y, 'glassBronze');
  tower(kit, TOWERS.north, TOWERS.north.topY, STREET_Y, 'glassSmoke');

  // The Wayline bands sit at body height for a runner leaving the take-off roof.
  wallRunPanel(kit, 'south', WALL_RUN_1.planeZ, WALL_RUN_1.bandFromX, WALL_RUN_1.bandToX, ROOFS.glass.y + WALL_BAND_LIFT);
  wallRunPanel(kit, 'east', WALL_RUN_2.planeX, WALL_RUN_2.bandFromZ, WALL_RUN_2.bandToZ, ROOFS.link.y + WALL_BAND_LIFT);
}

// ---------------------------------------------------------------------------------- section 5

function buildLinkRoof(kit: LevelKit): void {
  const roof = ROOFS.link;
  const y = roof.y;
  const walk = inner(roof);
  const smoke = TOWERS.smoke;
  building(kit, roof, y, STREET_Y, SAND);
  parapet(kit, roof, y, 'sandstone', {
    north: [[LINES.southX - ARRIVAL_HALF_WIDTH, LINES.southX + ARRIVAL_HALF_WIDTH]],
    west: [[smoke.minZ, roof.maxZ]],
    south: [[roof.minX, roof.minX + WALL_LANE_WIDTH]],
  });
  landingLip(kit, 'north', roof.minZ, LINES.southX - LAUNCH_HALF_WIDTH, LINES.southX + LAUNCH_HALF_WIDTH, y);

  vaultBlock(kit, LINK_VAULT, y, LINK_VAULT.height);
  lowWall(kit, { minX: walk.minX, maxX: LINK_VAULT.minX, minZ: LINK_VAULT.minZ + 0.1, maxZ: LINK_VAULT.maxZ - 0.1 }, y, LINK_VAULT.height, 'sandstone');
  lowWall(kit, { minX: LINK_VAULT.maxX, maxX: walk.maxX, minZ: LINK_VAULT.minZ + 0.1, maxZ: LINK_VAULT.maxZ - 0.1 }, y, LINK_VAULT.height, 'sandstone');

  paving(kit, { minX: roof.minX, maxX: roof.minX + WALL_LANE_WIDTH, minZ: smoke.minZ + 3, maxZ: roof.maxZ - LAUNCH_PLATE_DEPTH }, y);
  launchPlate(kit, { minX: roof.minX, maxX: roof.minX + WALL_LANE_WIDTH, minZ: roof.maxZ - LAUNCH_PLATE_DEPTH, maxZ: roof.maxZ }, y, 'south');

  // Pavers from the landing to the block, and beyond it three steps to the right, down to the lane.
  const pathHalf = 1.8;
  const laneX = roof.minX + WALL_LANE_WIDTH;
  paving(kit, { minX: LINES.southX - pathHalf, maxX: LINES.southX + pathHalf, minZ: roof.minZ + EDGE, maxZ: LINK_VAULT.minZ }, y);
  paving(kit, { minX: laneX, maxX: LINES.southX + pathHalf, minZ: LINK_VAULT.maxZ, maxZ: smoke.minZ + 0.4 }, y);
  paving(kit, { minX: roof.minX, maxX: LINES.southX - 0.4, minZ: smoke.minZ + 0.4, maxZ: smoke.minZ + 3 }, y);
  paving(kit, { minX: laneX, maxX: laneX + 1.5, minZ: smoke.minZ + 3, maxZ: smoke.minZ + 5.6 }, y);

  // All the plant stands in one line along the east parapet, on the far side of the wall from the
  // landing, and it begins well clear of that wall: a vault taken across the block at an angle
  // comes down behind the wall's east end, and what it needs there is open floor to the parapet.
  const plantFromZ = LINK_VAULT.maxZ + 3.3;
  duct(kit, 'z', plantFromZ, roof.maxZ - 1.4, walk.maxX - 0.5, y, { width: 0.6, height: 0.5 });
  pad(kit, { minX: roof.maxX - 2.9, maxX: roof.maxX - 1.3, minZ: plantFromZ, maxZ: -32.1 }, y);
  for (const z of [-45.4, -42.2, -39, -35.8]) ventStack(kit, roof.maxX - 2.4, z, y, 1.1);
  acUnit(kit, roof.maxX - 2, -33.2, y, 'west');
}

function buildGalleryRoofs(kit: LevelKit): void {
  const low = ROOFS.galleryLow;
  const high = ROOFS.galleryHigh;
  const walk = inner(low);
  const smoke = TOWERS.smoke;
  building(kit, low, low.y, STREET_Y, IVORY);
  building(kit, high, high.y, STREET_Y, IVORY);
  parapet(kit, low, low.y, 'plaster', {
    north: [[low.minX, low.minX + 5]],
    west: [
      [low.minZ, smoke.maxZ],
      [GALLERY_STAIRS.minZ, GALLERY_STAIRS.maxZ],
    ],
    east: [[GALLERY_STAIRS.minZ, GALLERY_STAIRS.maxZ]],
    south: [[low.minX, low.maxX]],
  });
  // Cheek walls rise with the stairs so the flight never stands above its own parapet.
  const cheekHeight = GALLERY_STAIRS.rise + PARAPET_HEIGHT;
  lowWall(kit, { minX: low.minX, maxX: walk.minX, minZ: GALLERY_STAIRS.minZ, maxZ: GALLERY_STAIRS.maxZ }, low.y, cheekHeight, 'plaster');
  lowWall(kit, { minX: walk.maxX, maxX: low.maxX, minZ: GALLERY_STAIRS.minZ, maxZ: GALLERY_STAIRS.maxZ }, low.y, cheekHeight, 'plaster');
  landingLip(kit, 'north', low.minZ, low.minX, low.minX + 4, low.y);
  paving(kit, { minX: low.minX, maxX: low.minX + WALL_LANE_WIDTH, minZ: low.minZ + 0.3, maxZ: smoke.maxZ }, low.y);

  slideBeam(kit, {
    axis: 'z',
    from: GALLERY_SLIDE.minZ,
    to: GALLERY_SLIDE.maxZ,
    spanMin: walk.minX,
    spanMax: walk.maxX,
    openMin: GALLERY_SLIDE.openMinX,
    openMax: GALLERY_SLIDE.openMaxX,
    floorY: low.y,
    approachFrom: -1,
    clearance: SLIDE_CLEARANCE,
    reachMin: low.minX,
    reachMax: low.maxX,
    ductHeight: SLIDE_TRUNK_HEIGHT,
  });
  stairs(kit, { minX: walk.minX, maxX: walk.maxX, minZ: GALLERY_STAIRS.minZ, maxZ: GALLERY_STAIRS.maxZ }, low.y, GALLERY_STAIRS.rise, 'south');

  // Where the tower ends the pavers widen to the left, then run straight through the opening of the
  // trunk and widen again toward the middle of the stairs: the two drifts of this roof, laid on its floor.
  const pathHalf = 1.8;
  const slideX = (GALLERY_SLIDE.openMinX + GALLERY_SLIDE.openMaxX) / 2;
  const straightFrom = GALLERY_SLIDE.minZ - SLIDE_APPROACH;
  paving(kit, { minX: walk.minX, maxX: slideX + pathHalf, minZ: smoke.maxZ, maxZ: straightFrom }, low.y);
  paving(kit, { minX: slideX - pathHalf, maxX: slideX + pathHalf, minZ: straightFrom, maxZ: GALLERY_SLIDE.maxZ + 1 }, low.y);
  paving(kit, { minX: slideX - pathHalf, maxX: LINES.southX + pathHalf, minZ: GALLERY_SLIDE.maxZ + 1, maxZ: GALLERY_STAIRS.minZ }, low.y);

  pad(kit, { minX: low.maxX - 2.7, maxX: low.maxX - 1.1, minZ: -14.2, maxZ: -8.4 }, low.y);
  for (const z of [-13, -9.6]) acUnit(kit, low.maxX - 1.8, z, low.y, 'west');
  duct(kit, 'z', -7, GALLERY_SLIDE.minZ - 0.2, walk.maxX - 0.5, low.y, { width: 0.6, height: 0.5 });
  planter(kit, { minX: low.maxX - 4, maxX: low.maxX - 1.2, minZ: -4.6, maxZ: -3.8 }, low.y);

  parapet(kit, high, high.y, 'plaster', {
    north: [[high.minX, high.maxX]],
    // Exactly as wide as the long bridge, like the opening onto the first one.
    south: [[LONG_BRIDGE.minX, LONG_BRIDGE.maxX]],
  });
  paving(kit, { minX: LINES.southX - 2, maxX: LINES.southX + 2, minZ: high.minZ + 0.2, maxZ: high.maxZ - EDGE }, high.y);
  paving(kit, { minX: LONG_BRIDGE.minX, maxX: LONG_BRIDGE.maxX, minZ: high.maxZ - EDGE, maxZ: high.maxZ }, high.y);
  planter(kit, { minX: high.minX + 0.5, maxX: high.minX + 1.3, minZ: high.maxZ - 6.6, maxZ: high.maxZ - 0.8 }, high.y);
  planter(kit, { minX: high.maxX - 1.3, maxX: high.maxX - 0.5, minZ: high.maxZ - 6.6, maxZ: high.maxZ - 0.8 }, high.y);
}

// ---------------------------------------------------------------------------------- section 6

function buildCrossing(kit: LevelKit): void {
  const pier = ROOFS.pier;
  const low = ROOFS.courtLow;
  const high = ROOFS.courtHigh;
  const line = LINES.southX;

  // Sixteen metres of girder over the street, taken at whatever speed the gallery left you with.
  girderBridge(kit, LONG_BRIDGE, 'z', 0.8);

  // The pier: the far end of the bridge, a block to vault in stride, and the take-off for the drop into the court.
  const walk = inner(pier);
  building(kit, pier, pier.y, STREET_Y, CONCRETE);
  vaultBlock(kit, PIER_VAULT, pier.y, PIER_VAULT.height);
  lowWall(kit, { minX: walk.minX, maxX: PIER_VAULT.minX, minZ: PIER_VAULT.minZ + 0.1, maxZ: PIER_VAULT.maxZ - 0.1 }, pier.y, PIER_VAULT.height, 'concrete');
  lowWall(kit, { minX: PIER_VAULT.maxX, maxX: walk.maxX, minZ: PIER_VAULT.minZ + 0.1, maxZ: PIER_VAULT.maxZ - 0.1 }, pier.y, PIER_VAULT.height, 'concrete');
  parapet(kit, pier, pier.y, 'concrete', {
    north: [[LONG_BRIDGE.minX, LONG_BRIDGE.maxX]],
    south: [[line - LAUNCH_HALF_WIDTH, line + LAUNCH_HALF_WIDTH]],
  });
  paving(kit, { minX: LONG_BRIDGE.minX, maxX: LONG_BRIDGE.maxX, minZ: pier.minZ, maxZ: pier.minZ + EDGE }, pier.y);
  paving(kit, { minX: line - 2, maxX: line + 2, minZ: pier.minZ + EDGE, maxZ: pier.maxZ - LAUNCH_PLATE_DEPTH }, pier.y);
  launchPlate(kit, { minX: line - LAUNCH_HALF_WIDTH, maxX: line + LAUNCH_HALF_WIDTH, minZ: pier.maxZ - LAUNCH_PLATE_DEPTH, maxZ: pier.maxZ }, pier.y, 'south');
  // The bridgehead: a stair tower marks the far end of the girder from across the street, with a long
  // roof light opposite. Beyond the wall two hedges run on to the launch, as they did at the other end.
  // They begin well clear of the wall: a vault taken across the block at an angle comes down behind
  // the wall's end, and what it needs there is open floor to the parapet, not the end of a hedge.
  bulkhead(kit, { minX: pier.maxX - 2.5, maxX: pier.maxX - 0.4, minZ: pier.minZ + 0.9, maxZ: pier.minZ + 4.7 }, pier.y, {
    doorFacing: 'south',
    mat: 'concrete',
    height: 3.1,
    unclimbable: true,
  });
  pad(kit, { minX: pier.maxX - 2.4, maxX: pier.maxX - 0.4, minZ: pier.minZ + 5.1, maxZ: PIER_VAULT.minZ - 0.1 }, pier.y);
  acUnit(kit, pier.maxX - 1.4, pier.minZ + 6.8, pier.y, 'west');
  skylight(kit, { minX: pier.minX + 0.8, maxX: pier.minX + 2.4, minZ: pier.minZ + 1.3, maxZ: pier.minZ + 7.7 }, pier.y);
  for (const x of [pier.minX + 0.5, pier.maxX - 1.3]) {
    planter(kit, { minX: x, maxX: x + 0.8, minZ: PIER_VAULT.maxZ + 3.3, maxZ: pier.maxZ - 1.7 }, pier.y);
  }

  // The court: a roof 2.2 m below its neighbours, walled by the next one. Down in one jump, out by the ledge.
  building(kit, low, low.y, STREET_Y, SAND);
  building(kit, high, high.y, STREET_Y, SAND);
  parapet(kit, low, low.y, 'sandstone', {
    north: [[line - ARRIVAL_HALF_WIDTH, line + ARRIVAL_HALF_WIDTH]],
    south: [[low.minX, low.maxX]],
  });
  landingLip(kit, 'north', low.minZ, line - LAUNCH_HALF_WIDTH, line + LAUNCH_HALF_WIDTH, low.y);
  // The stripe runs from the landing to the foot of the wall, under the lip to climb.
  floorStripe(kit, { minX: line - 0.15, maxX: line + 0.15, minZ: low.minZ + 4, maxZ: low.maxZ }, low.y);
  landingLip(kit, 'north', high.minZ, line - LAUNCH_HALF_WIDTH, line + LAUNCH_HALF_WIDTH, high.y);
  // A sunken garden: a boardwalk carries the stripe from the landing to the wall, and the far half,
  // beyond where a jump comes down, is planted. Two clipped trees stand either side of the climb.
  const stripeHalf = 0.15;
  deck(kit, { minX: line - 2, maxX: line - stripeHalf, minZ: low.minZ + 0.3, maxZ: low.maxZ }, low.y);
  deck(kit, { minX: line + stripeHalf, maxX: line + 2, minZ: low.minZ + 0.3, maxZ: low.maxZ }, low.y);
  deck(kit, { minX: line - stripeHalf, maxX: line + stripeHalf, minZ: low.minZ + 0.3, maxZ: low.minZ + 4 }, low.y);
  for (const x of [low.minX + 0.4, low.maxX - 1.2]) {
    planter(kit, { minX: x, maxX: x + 0.8, minZ: low.minZ + 8.2, maxZ: low.maxZ - TREE_PLANTER }, low.y);
  }
  bench(kit, { minX: low.minX + 1.45, maxX: low.minX + 1.95, minZ: low.minZ + 9.6, maxZ: low.minZ + 11.6 }, low.y);
  // The trees stand against the wall half a body's width outside the lip. Whoever slides along the
  // foot of the wall is stopped with their middle at the end of the teal, where the ledge above is
  // still free of the railing: all of the lip can be reached, and all of it can be climbed.
  const lipClear = LAUNCH_HALF_WIDTH + 0.3 + TREE_PLANTER / 2;
  for (const x of [line - lipClear, line + lipClear]) tree(kit, x, low.maxZ - TREE_PLANTER / 2, low.y);

  // Above the climb the edge carries a light railing, as on the terrace of section 2.
  parapet(kit, high, high.y, 'sandstone', {
    north: [[high.minX, high.maxX]],
    south: [[line - LAUNCH_HALF_WIDTH, line + LAUNCH_HALF_WIDTH]],
  });
  railing(kit, 'x', high.minX + EDGE, line - LAUNCH_HALF_WIDTH - LIP_SHOULDER, high.minZ + 0.12, high.y);
  railing(kit, 'x', line + LAUNCH_HALF_WIDTH + LIP_SHOULDER, high.maxX - EDGE, high.minZ + 0.12, high.y);
  paving(kit, { minX: line - 2, maxX: line + 2, minZ: high.minZ + 0.3, maxZ: high.maxZ - LAUNCH_PLATE_DEPTH }, high.y);
  launchPlate(kit, { minX: line - LAUNCH_HALF_WIDTH, maxX: line + LAUNCH_HALF_WIDTH, minZ: high.maxZ - LAUNCH_PLATE_DEPTH, maxZ: high.maxZ }, high.y, 'south');
  // The garden carries on up here: a hedge and a tree either side of the lane, the trees framing the launch.
  for (const x of [high.minX + 0.5, high.maxX - 1.3]) {
    planter(kit, { minX: x, maxX: x + 0.8, minZ: high.minZ + 6, maxZ: high.maxZ - 3.4 }, high.y);
  }
  for (const x of [high.minX + 1.05, high.maxX - 1.05]) tree(kit, x, high.maxZ - 2.2, high.y);
}

// ---------------------------------------------------------------------------------- section 7

function buildTurnRoof(kit: LevelKit): void {
  const roof = ROOFS.turn;
  const y = roof.y;
  building(kit, roof, y, STREET_Y, SAND);
  parapet(kit, roof, y, 'sandstone', {
    north: [[LINES.southX - ARRIVAL_HALF_WIDTH, LINES.southX + ARRIVAL_HALF_WIDTH]],
    west: [[LINES.westZ - LAUNCH_HALF_WIDTH, LINES.westZ + LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'north', roof.minZ, LINES.southX - LAUNCH_HALF_WIDTH, LINES.southX + LAUNCH_HALF_WIDTH, y);
  paving(kit, { minX: LINES.southX - 2, maxX: LINES.southX + 2, minZ: roof.minZ + 0.3, maxZ: LINES.westZ + 2 }, y);
  paving(kit, { minX: roof.minX + LAUNCH_PLATE_DEPTH, maxX: LINES.southX - 2, minZ: LINES.westZ - 2, maxZ: LINES.westZ + 2 }, y);
  // The same Wayline stripe as on the corner roof: on from the landing, then across the corner and right.
  turnStripe(
    kit,
    { x: LINES.southX, z: roof.minZ + 4 },
    { x: LINES.southX, z: LINES.westZ },
    { x: roof.minX + LAUNCH_PLATE_DEPTH, z: LINES.westZ },
    y + 0.03,
    TURN_STRIPE_CUT,
  );
  launchPlate(
    kit,
    { minX: roof.minX, maxX: roof.minX + LAUNCH_PLATE_DEPTH, minZ: LINES.westZ - LAUNCH_HALF_WIDTH, maxZ: LINES.westZ + LAUNCH_HALF_WIDTH },
    y,
    'west',
  );
  // The way south is closed by a bulkhead and a tank, so the line reads as a right turn; the sign
  // beside the stair door says so, as on the corner roof.
  const stairHead = { minX: LINES.southX - 3.2, maxX: LINES.southX + 3.2, minZ: roof.maxZ - 4.2, maxZ: roof.maxZ - 0.6 };
  bulkhead(kit, stairHead, y, { doorFacing: 'north', mat: 'sandstone', height: 3.1 });
  directionSign(kit, 'north', stairHead.minZ, LINES.southX - TURN_SIGN_OFFSET, y + TURN_SIGN_HEIGHT, -1);
  waterTank(kit, roof.minX + 3.8, roof.maxZ - 2.4, y, 2.2, 2.2);
  pad(kit, { minX: roof.maxX - 2.9, maxX: roof.maxX - 0.9, minZ: roof.minZ + 2, maxZ: roof.minZ + 7.8 }, y);
  for (const z of [roof.minZ + 3.2, roof.minZ + 6.6]) acUnit(kit, roof.maxX - 2, z, y, 'west');
  // The first of the six take-offs of the descent, each one framed by the same pair of hedges.
  launchHedges(kit, roof, 'west', LINES.westZ);
}

/** One of the descending roofs of the final sprint: arrive from the east, leave to the west. */
function buildStepRoof(kit: LevelKit, roof: Roof, style: BuildingStyle, parapetMat: 'plaster' | 'sandstone' | 'concrete'): void {
  const y = roof.y;
  building(kit, roof, y, STREET_Y, style);
  parapet(kit, roof, y, parapetMat, {
    east: [[LINES.westZ - ARRIVAL_HALF_WIDTH, LINES.westZ + ARRIVAL_HALF_WIDTH]],
    west: [[LINES.westZ - LAUNCH_HALF_WIDTH, LINES.westZ + LAUNCH_HALF_WIDTH]],
  });
  landingLip(kit, 'east', roof.maxX, LINES.westZ - LAUNCH_HALF_WIDTH, LINES.westZ + LAUNCH_HALF_WIDTH, y);
  paving(kit, { minX: roof.minX + LAUNCH_PLATE_DEPTH, maxX: roof.maxX - 0.3, minZ: LINES.westZ - 2, maxZ: LINES.westZ + 2 }, y);
  launchPlate(
    kit,
    { minX: roof.minX, maxX: roof.minX + LAUNCH_PLATE_DEPTH, minZ: LINES.westZ - LAUNCH_HALF_WIDTH, maxZ: LINES.westZ + LAUNCH_HALF_WIDTH },
    y,
    'west',
  );
  // The beat of the cascade: the same two hedges at every take-off, five times down toward the beam.
  launchHedges(kit, roof, 'west', LINES.westZ);
}

function buildFinalSprint(kit: LevelKit): void {
  // Dressing is placed relative to each roof's north-west corner, always clear of the line: one
  // strip of it along the north parapet and one along the south, different on every roof.
  const step1 = ROOFS.step1;
  buildStepRoof(kit, step1, IVORY, 'plaster');
  solarArray(kit, { minX: step1.minX + 2.4, maxX: step1.minX + 14.8, minZ: step1.minZ + 0.6, maxZ: step1.minZ + 4.2 }, step1.y, 'x');
  skylight(kit, { minX: step1.minX + 3.4, maxX: step1.minX + 13.4, minZ: step1.maxZ - 3.8, maxZ: step1.maxZ - 1 }, step1.y);

  const step2 = ROOFS.step2;
  buildStepRoof(kit, step2, CONCRETE, 'concrete');
  pad(kit, { minX: step2.minX + 3, maxX: step2.minX + 12.2, minZ: step2.minZ + 0.7, maxZ: step2.minZ + 2.5 }, step2.y);
  for (const offset of [4.2, 7.6, 11]) acUnit(kit, step2.minX + offset, step2.minZ + 1.6, step2.y, 'south');
  duct(kit, 'x', step2.minX + 2.4, step2.minX + 15.2, step2.maxZ - 1, step2.y, { width: 0.6, height: 0.5 });
  // Two cooling towers on the header duct, south of the line: their shadows lie across the run-up.
  pad(kit, { minX: step2.minX + 4.3, maxX: step2.minX + 10.1, minZ: step2.maxZ - 3.9, maxZ: step2.maxZ - 1.3 }, step2.y);
  for (const offset of [5.8, 8.6]) coolingTower(kit, step2.minX + offset, step2.maxZ - 2.55, step2.y);

  const step3 = ROOFS.step3;
  buildStepRoof(kit, step3, SAND, 'sandstone');
  // The roof garden of the descent. Somewhere to sit and watch the sun go down: a strip of decking
  // with two benches under two tall clipped trees, and two more trees against the north parapet.
  deck(kit, { minX: step3.minX + 1.5, maxX: step3.minX + 13.6, minZ: step3.maxZ - 3, maxZ: step3.maxZ - 0.5 }, step3.y);
  for (const offset of [3.6, 9.6]) {
    bench(kit, { minX: step3.minX + offset, maxX: step3.minX + offset + 2.2, minZ: step3.maxZ - 1.3, maxZ: step3.maxZ - 0.8 }, step3.y);
  }
  for (const offset of [2.4, 7.7]) tree(kit, step3.minX + offset, step3.maxZ - 1.15, step3.y, 4.2);
  for (const offset of [5, 9]) tree(kit, step3.minX + offset, step3.minZ + 1.15, step3.y);

  const step4 = ROOFS.step4;
  buildStepRoof(kit, step4, IVORY, 'plaster');
  // The stair head stands south of the line, the roof light north of it: the one long shadow of this roof falls on the pavers.
  bulkhead(kit, { minX: step4.minX + 4.4, maxX: step4.minX + 10, minZ: step4.maxZ - 3.8, maxZ: step4.maxZ - 0.6 }, step4.y, {
    doorFacing: 'west',
    unclimbable: true,
  });
  skylight(kit, { minX: step4.minX + 2.4, maxX: step4.minX + 10, minZ: step4.minZ + 0.6, maxZ: step4.minZ + 2.8 }, step4.y);

  const step5 = ROOFS.step5;
  buildStepRoof(kit, step5, CONCRETE, 'concrete');
  for (const offset of [5, 8.4]) acUnit(kit, step5.minX + offset, step5.maxZ - 1.6, step5.y, 'north');
  duct(kit, 'x', step5.minX + 3, step5.minX + 13.4, step5.minZ + 1, step5.y, { width: 0.6, height: 0.5 });
  antennaMast(kit, step5.maxX - 2.4, step5.minZ + 2.2, step5.y, 7);

  // The finish pad: a bare ivory platform with a teal frame painted on its floor.
  const finish = ROOFS.finish;
  const y = finish.y;
  building(kit, finish, y, STREET_Y, IVORY);
  parapet(kit, finish, y, 'plaster', { east: [[LINES.westZ - ARRIVAL_HALF_WIDTH, LINES.westZ + ARRIVAL_HALF_WIDTH]] });
  landingLip(kit, 'east', finish.maxX, LINES.westZ - LAUNCH_HALF_WIDTH, LINES.westZ + LAUNCH_HALF_WIDTH, y);
  deck(kit, { minX: finish.minX + 1.6, maxX: finish.maxX - 1.6, minZ: finish.minZ + 1.6, maxZ: finish.maxZ - 1.6 }, y);
  const frame = { minX: finish.minX + 1.2, maxX: finish.maxX - 1.2, minZ: finish.minZ + 1.2, maxZ: finish.maxZ - 1.2 };
  floorStripe(kit, { minX: frame.minX, maxX: frame.maxX, minZ: frame.minZ, maxZ: frame.minZ + 0.3 }, y);
  floorStripe(kit, { minX: frame.minX, maxX: frame.maxX, minZ: frame.maxZ - 0.3, maxZ: frame.maxZ }, y);
  floorStripe(kit, { minX: frame.minX, maxX: frame.minX + 0.3, minZ: frame.minZ + 0.3, maxZ: frame.maxZ - 0.3 }, y);
}

// ------------------------------------------------------------------------- triggers and hints

/** In front of the stair door on the start roof, looking north along the walkway. */
export const SPAWN: SpawnPoint = { x: LINES.northX, y: ROOFS.start.y, z: 26.6, yaw: HEADING.north };

/**
 * How far a checkpoint trigger and the finish line reach past the edges of their roof. The
 * triggers test the middle of the body, and a body balanced on a parapet can have its middle
 * up to its own radius (0.3 m) beyond the edge of the roof.
 */
const TRIGGER_OVERHANG = 0.5;

/** The span of a trigger that crosses `roof` along X: the whole roof, parapets and overhang included. */
function acrossX(roof: Rect): { minX: number; maxX: number } {
  return { minX: roof.minX - TRIGGER_OVERHANG, maxX: roof.maxX + TRIGGER_OVERHANG };
}

function acrossZ(roof: Rect): { minZ: number; maxZ: number } {
  return { minZ: roof.minZ - TRIGGER_OVERHANG, maxZ: roof.maxZ + TRIGGER_OVERHANG };
}

/**
 * The checkpoints. Every trigger crosses its roof from side to side and beyond, the tops of the
 * parapets included: a player who balances along a parapet past the gate has passed it too.
 */
function buildCheckpoints(): CheckpointSpec[] {
  const { yard, vents, glass, galleryHigh, courtHigh } = ROOFS;
  const catchRoof = ROOFS.catch;
  /** The inner face of the upper gallery's north parapet: its trigger is measured from where the floor begins. */
  const galleryFloorZ = galleryHigh.minZ + EDGE;
  return [
    {
      id: 'cp-1-warm-up',
      label: 'Warm-up',
      trigger: zone({ ...acrossX(yard), minZ: -50, maxZ: -47 }, yard.y),
      respawn: { x: LINES.northX, y: yard.y, z: -48.5, yaw: HEADING.north },
    },
    {
      id: 'cp-2-rooftops',
      label: 'Rooftops',
      trigger: zone({ minX: 67.6, maxX: 70.6, ...acrossZ(vents) }, vents.y),
      respawn: { x: 69.1, y: vents.y, z: LINES.eastZ, yaw: HEADING.east },
    },
    {
      id: 'cp-3-vent-run',
      label: 'Vent Run',
      // The north edge is the tower. The box reaches as far into its glass as it reaches past the
      // south parapet, so the gate, which stands at the middle of the box, stays in the middle of the floor.
      trigger: zone({ minX: glass.minX + 1.6, maxX: glass.minX + 4.6, minZ: glass.minZ - EDGE - TRIGGER_OVERHANG, maxZ: glass.maxZ + TRIGGER_OVERHANG }, glass.y),
      // On the diagonal the route takes toward the tower, so the wall is the obvious next thing.
      respawn: { x: glass.minX + 3.1, y: glass.y, z: -78, yaw: HEADING.east },
    },
    {
      id: 'cp-4-glass-wall',
      label: 'Glass Wall',
      trigger: zone({ ...acrossX(catchRoof), minZ: -76.6, maxZ: -73.6 }, catchRoof.y),
      respawn: { x: LINES.southX, y: catchRoof.y, z: -75.1, yaw: HEADING.south },
    },
    {
      id: 'cp-5-gauntlet',
      label: 'Gauntlet',
      trigger: zone({ ...acrossX(galleryHigh), minZ: galleryFloorZ + 1.3, maxZ: galleryFloorZ + 4.3 }, galleryHigh.y),
      respawn: { x: LINES.southX, y: galleryHigh.y, z: galleryFloorZ + 2.8, yaw: HEADING.south },
    },
    {
      // Above the climb out of the court: the last descent is retried from here, not from across the bridge.
      id: 'cp-6-crossing',
      label: 'Crossing',
      trigger: zone({ ...acrossX(courtHigh), minZ: courtHigh.minZ + 2, maxZ: courtHigh.minZ + 5 }, courtHigh.y),
      respawn: { x: LINES.southX, y: courtHigh.y, z: courtHigh.minZ + 3.5, yaw: HEADING.south },
    },
  ];
}

/**
 * The tutorial hints. The HUD shows the hint of the zone the player is in and swaps it the
 * moment the next zone begins, so a zone is the stretch over which its hint can be read. Each
 * one that teaches a key starts about 14 m before that key is needed (a second and a half at a
 * sprint) and ends where the move is made; the two that block the way (the duct, the trunk)
 * reach right up to their obstacle, so the hint stays up for a player standing in front of it.
 * tests/level/blueprint.test.ts measures the reading distances.
 */
function buildHints(): HintZone[] {
  const start = ROOFS.start;
  const yard = ROOFS.yard;
  const startStrip = (minZ: number, maxZ: number): AABB => zone({ minX: start.minX, maxX: start.maxX, minZ, maxZ }, start.y);
  /** Where the walk from the stair door turns into the first sprint. */
  const sprintFromZ = SPAWN.z - 6.6;
  /** The vault hint takes over this far before the duct. */
  const vaultFromZ = TUTORIAL_VAULT.maxZ + 15.6;
  return [
    { id: 'move', zone: startStrip(sprintFromZ, start.maxZ), keys: ['W', 'A', 'S', 'D'], text: 'Move - look around with the mouse' },
    { id: 'sprint', zone: startStrip(vaultFromZ, sprintFromZ), keys: ['Shift'], text: 'Hold to sprint' },
    {
      // Only as wide as the duct it points at. The low wall either side of it can be vaulted as
      // well, and the prompt at the crosshair says so there; across the whole roof the line was
      // also up at the solar array and at the roof-edge parapet, where the key does nothing.
      id: 'vault',
      zone: zone({ minX: TUTORIAL_VAULT.minX, maxX: TUTORIAL_VAULT.maxX, minZ: TUTORIAL_VAULT.maxZ, maxZ: vaultFromZ }, start.y),
      keys: ['E'],
      text: 'Vault over low obstacles',
    },
    { id: 'slide', zone: startStrip(TUTORIAL_SLIDE.minZ, TUTORIAL_VAULT.minZ - 0.9), keys: ['Ctrl', 'C'], text: 'Slide under while sprinting' },
    { id: 'jump', zone: startStrip(start.minZ, TUTORIAL_SLIDE.minZ), keys: ['Space'], text: 'Jump the gap - sprint for distance' },
    {
      // From the landing on, so it has been read by the time the next jump comes up.
      id: 'retry',
      zone: zone({ minX: yard.minX, maxX: yard.maxX, minZ: yard.maxZ - 9, maxZ: yard.maxZ }, yard.y),
      keys: ['R'],
      text: 'Restart from the last checkpoint',
    },
    {
      // The whole bridge: the terrace wall is in view from its first step.
      id: 'climb',
      zone: zone({ minX: BRIDGE.minX, maxX: ROOFS.ledgeLow.maxX, minZ: LINES.eastZ - 4, maxZ: LINES.eastZ + 4 }, ROOFS.ledgeLow.y, 2),
      keys: ['Space'],
      text: 'Jump at the ledge and hold W to climb',
    },
    {
      id: 'wall-run',
      zone: zone(ROOFS.glass, ROOFS.glass.y),
      keys: ['Space'],
      text: 'Wall run: jump beside the wall, hold W',
    },
    {
      // From the vault to the take-off. (A leap pressed too soon is held back by the controller, so the hint need not say when.)
      id: 'wall-jump',
      zone: zone({ minX: ROOFS.link.minX, maxX: ROOFS.link.maxX, minZ: LINK_VAULT.maxZ + 0.9, maxZ: ROOFS.link.maxZ }, ROOFS.link.y),
      keys: ['Space'],
      text: 'On the wall: jump again to leap off',
    },
  ];
}

/**
 * The title screen rests on these in turn. Its panel covers the left third of the picture, so
 * each shot keeps its subject right of that.
 */
const CAMERA_SHOTS: CameraShot[] = [
  // Menu backdrop: the start roof in the foreground, the route and the skyline receding north.
  { x: -19, y: 90.5, z: 27, lookX: 4, lookY: 78, lookZ: -52 },
  // The glass wall: the gap that only the tower face crosses. Seen at an angle, so the teal band
  // climbs across the picture instead of lying level with the panel's own teal button.
  { x: 162, y: 88.5, z: -55, lookX: 183.5, lookY: 79.5, lookZ: -84 },
  // The terrace, seen east along the route from over the corner: the painted line comes up from
  // the bottom of the picture to the lip of the climb, and the vent run goes on behind it. (From
  // its south-west side the terrace lay under the panel, with a bare facade left in the middle.)
  { x: 4, y: 87.5, z: -83, lookX: 72, lookY: 79.5, lookZ: -80 },
  // The finish pad and its beam against the sky, the roofs of the last descent stepping up behind
  // them. (It looks the way the shot before it does: a view back along the descent would have the
  // camera swing round over the streets on its way here.)
  { x: 16, y: 82, z: LINES.westZ + 16, lookX: 61, lookY: 74, lookZ: LINES.westZ - 15.5 },
];

/** Builds the level. Deterministic: every call returns an identical blueprint. */
export function buildLevel(): LevelBlueprint {
  const kit = new LevelKit();
  buildTowers(kit);
  buildStartRoof(kit);
  buildYardRoof(kit);
  buildCornerRoof(kit);
  buildLedgeRoofs(kit);
  buildDropRoof(kit);
  buildVentsRoof(kit);
  buildGlassRoof(kit);
  buildCatchRoof(kit);
  buildLinkRoof(kit);
  buildGalleryRoofs(kit);
  buildCrossing(kit);
  buildTurnRoof(kit);
  buildFinalSprint(kit);

  const finish = ROOFS.finish;
  const finishLineX = (finish.minX + finish.maxX) / 2;
  // Across the pad, over both parapets and far above any jump: nobody gets past the line without crossing it.
  const finishLine = { minX: finishLineX - FINISH_LINE_HALF_DEPTH, maxX: finishLineX + FINISH_LINE_HALF_DEPTH, ...acrossZ(finish) };
  return {
    cameraShots: CAMERA_SHOTS.map((shot) => ({ ...shot })),
    parts: kit.parts,
    colliders: kit.colliders,
    spawn: { ...SPAWN },
    checkpoints: buildCheckpoints(),
    finish: zone(finishLine, finish.y, 6),
    killY: KILL_Y,
    hints: buildHints(),
    buildings: kit.buildings,
    bounds: boundsOfParts(kit.parts),
    streetY: STREET_Y,
  };
}
