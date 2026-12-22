import { NO_VAULT, NO_WALLRUN } from './CollisionWorld';
import { LevelBuilder, region } from './LevelBuilder';
import { FACE_ALL, FACE_NY } from './LevelTypes';
import type { Footprint, LevelDefinition } from './LevelTypes';
import { Palette } from './Palette';

const BASE_Y = -130;
const MIST_Y = -66;
const EAST = -Math.PI / 2;
const NORTH = 0;

/*
 * The course, top-down. North is -Z, east is +X. Roof heights fall slowly
 * from 0 at the start to -14 at the finish.
 *
 *   R1  tutorial roof: barrier to vault, duct to slide under, short gap
 *   R2-R6  open jumps, a narrow beam, a ledge to climb, then a right turn
 *   R7  three vents to slide under, heading east
 *   R8-R10  two wall runs across 12 m gaps (left wall, then right wall)
 *   R11-R12  combination: gap, vault, wall run, kick across, wall run, slide
 *   R13-RF  descending final sprint: hurdle, blade, one last slide, the gate
 *
 * Every gap was sized against the numbers in PlayerTuning.ts, and
 * `npm test` runs a scripted player over the whole route.
 */
const R1: Footprint = { x0: -10, z0: -46, x1: 10, z1: 9, top: 0 };
const R2: Footprint = { x0: -8, z0: -76, x1: 8, z1: -49, top: -0.6 };
const R3: Footprint = { x0: -10, z0: -98, x1: 5, z1: -80, top: -0.2 };
const R4: Footprint = { x0: -7, z0: -120, x1: 8, z1: -103.2, top: -1.6 };
const R5A: Footprint = { x0: -6, z0: -142, x1: 8, z1: -134, top: -1.6 };
const R5B: Footprint = { x0: -6, z0: -150, x1: 8, z1: -142, top: 0.2 };
const R6: Footprint = { x0: -8, z0: -172, x1: 14, z1: -154.5, top: -2.6 };
const R7: Footprint = { x0: 18, z0: -171, x1: 62, z1: -157, top: -3.4 };
const R8: Footprint = { x0: 66.2, z0: -170, x1: 82, z1: -156, top: -3.9 };
const R9: Footprint = { x0: 94, z0: -170, x1: 112, z1: -156, top: -4.4 };
const R10: Footprint = { x0: 124, z0: -170, x1: 142, z1: -156, top: -4.9 };
const R11: Footprint = { x0: 126, z0: -190, x1: 137, z1: -174, top: -4.5 };
const R12: Footprint = { x0: 128, z0: -236.5, x1: 140, z1: -214.5, top: -7.0 };
const R13: Footprint = { x0: 127, z0: -259.5, x1: 143, z1: -240.5, top: -7.6 };
const R14: Footprint = { x0: 122, z0: -280.5, x1: 137, z1: -264.5, top: -8.8 };
const R15: Footprint = { x0: 128, z0: -300.5, x1: 143, z1: -285, top: -9.6 };
const R16: Footprint = { x0: 125, z0: -322.5, x1: 140, z1: -306, top: -11.2 };
const R17: Footprint = { x0: 130.5, z0: -338.5, x1: 133.5, z1: -326.5, top: -11.6 };
const R18: Footprint = { x0: 126, z0: -361, x1: 141, z1: -343, top: -12.4 };
const R19: Footprint = { x0: 124, z0: -382, x1: 138, z1: -366, top: -13.6 };
const RF: Footprint = { x0: 120, z0: -420, x1: 144, z1: -388, top: -16.1 };

// Walls and neighbours that are part of the route.
const TN: Footprint = { x0: -14, z0: -206, x1: 16, z1: -172, top: 22 };
const T1: Footprint = { x0: 68, z0: -194, x1: 102, z1: -170, top: 26 };
const T2: Footprint = { x0: 103, z0: -156, x1: 135, z1: -134, top: 3.5 };
const T3: Footprint = { x0: 142, z0: -178.5, x1: 162, z1: -148, top: 6 };
const E1: Footprint = { x0: 137, z0: -203, x1: 147, z1: -179, top: 2.5 };
const E2: Footprint = { x0: 123, z0: -213, x1: 133.8, z1: -199, top: 2.5 };

const VENT_CLEARANCE = 1.12;

export function buildLevel(): LevelDefinition {
  const b = new LevelBuilder(BASE_Y, MIST_Y);

  buildTutorial(b);
  buildRooftopJumps(b);
  buildSlideRun(b);
  buildWallRuns(b);
  buildCombination(b);
  buildFinalSprint(b);
  buildNeighbours(b);
  buildRoute(b);

  return b.def;
}

// -----------------------------------------------------------------------------
// Section 1: tutorial roof
// -----------------------------------------------------------------------------
function buildTutorial(b: LevelBuilder): void {
  b.tower(R1, 'white');
  b.edges(R1, { n: [[-6, 6]] });
  b.hut(-2.6, 5.4, 2.6, 8.6, 0, 2.9, 'n');
  b.label('01', -5.6, 0, -8.5, 0, -1, 4);
  b.acUnit(-9.4, -4.6, -7.0, -1.2, 0, 1.3);
  b.acUnit(-9.4, 0.2, -7.6, 2.4, 0, 0.95);
  b.skylight(5.6, -11, 8.8, -3, 0);
  b.tank(7.3, 4.6, 0, 1.3, 2.0);
  b.mast(-8.7, -40.5, 0, 6.5);

  // The first obstacle: a capped barrier between two big air handlers.
  b.barrier(-4.5, -17, 4.5, -16.4, 0, 1.0);
  b.acUnit(-9.6, -18.4, -4.5, -15, 0, 1.75);
  b.acUnit(4.5, -18.4, 9.6, -15, 0, 1.75);

  // The first slide: a duct with a low slot.
  b.ventBridge('z', -31.5, -28.5, -10, 10, -5, 5, 0, VENT_CLEARANCE, 2.4);

  b.stripe(-6, -46, 6, -45.6, 0);
  b.chevrons(0, 0, -42.4, 0, -1);

  b.checkpoint('Start', 0, 0, 3, NORTH, region(0, 0, 0, 0, 0, 0), 0, 0);

  b.hint(region(-10, -1, -5, 10, 6, 9), ['W', 'A', 'S', 'D'], 'Move.  Mouse to look around');
  b.hint(region(-10, -1, -11.5, 10, 6, -5), ['SHIFT'], 'Hold to sprint');
  b.hint(region(-10, -1, -16.4, 10, 6, -11.5), ['E'], 'Vault the barrier');
  b.hint(region(-10, -1, -28.5, 10, 6, -19.5), ['CTRL', 'C'], 'Slide under while sprinting');
  b.hint(region(-10, -1, -46.5, 10, 6, -35), ['SPACE'], 'Jump the gap. Sprint for distance');
}

// -----------------------------------------------------------------------------
// Section 2: open jumps, the beam and the ledge
// -----------------------------------------------------------------------------
function buildRooftopJumps(b: LevelBuilder): void {
  b.tower(R2, 'white');
  b.edges(R2, { s: [[-6, 6]], n: [[-6.5, 3.5]] });
  b.label('02', 4.4, R2.top, -55.5, 0, -1, 3.2);
  b.acUnit(4.6, -67, 7.2, -62.5, R2.top, 1.25);
  b.skylight(-7.2, -70, -4.4, -60, R2.top);
  b.stripe(-6.5, -76, 3.5, -75.6, R2.top);
  b.chevrons(-1.6, R2.top, -72.4, -0.2, -0.98);
  b.checkpoint('Open Air', 0, R2.top, -53.5, NORTH, region(-8, R2.top - 0.5, -76, 8, R2.top + 6, -49.2), -5.6, -51.6);
  b.hint(region(-8, -2, -66, 8, 6, -54), [], 'Magenta marks the way');
  b.hint(region(-8, -2, -76.5, 8, 6, -66), ['SPACE'], 'Hold longer to jump higher');

  b.tower(R3, 'white');
  b.edges(R3, { s: [[-8.5, 3.5]], n: [[-5, 4.5]] });
  b.acUnit(2.2, -92.5, 4.4, -88.5, R3.top, 1.2);
  b.hut(-9.4, -96.6, -6.2, -92.4, R3.top, 2.7, 'e');
  b.label('03', -3.6, R3.top, -85.5, 0, -1, 3.2);
  b.stripe(-5, -98, 4.5, -97.6, R3.top);
  b.chevrons(0.2, R3.top, -94.4, 0.1, -0.99);

  b.tower(R4, 'white');
  b.edges(R4, { s: [[-5.5, 7]], n: [[-0.4, 2.2]] });
  b.acUnit(5, -113, 7.3, -108.5, R4.top, 1.3);
  b.skylight(-6.2, -112, -3.4, -105.5, R4.top);
  b.label('04', 1.6, R4.top, -107.6, 0, -1, 3.2);
  b.railing(-6.8, -119.85, -0.4, -119.85, R4.top);
  b.railing(2.2, -119.85, 7.8, -119.85, R4.top);
  b.chevrons(0.9, R4.top, -116.6, 0, -1, 1.8);

  // The beam: a single girder between two buildings.
  b.piece('slate', 0.2, R4.top - 0.5, -134, 1.6, R4.top - 0.06, -120, FACE_ALL, 0.1);
  b.piece('concrete', 0.14, R4.top - 0.06, -134, 1.66, R4.top, -120);
  b.piece('accent', 0.14, R4.top, -134, 0.24, R4.top + 0.012, -120, FACE_ALL & ~FACE_NY, 0, false);
  b.piece('accent', 1.56, R4.top, -134, 1.66, R4.top + 0.012, -120, FACE_ALL & ~FACE_NY, 0, false);
  b.solid(0.2, R4.top - 0.5, -134, 1.6, R4.top, -120);

  b.tower(R5A, 'white');
  b.edges(R5A, { s: [[-0.4, 2.2]], n: 'open' });
  b.railing(-5.8, -134.15, -0.4, -134.15, R5A.top);
  b.railing(2.2, -134.15, 7.8, -134.15, R5A.top);
  b.acUnit(5.2, -139.6, 7.4, -136.2, R5A.top, 1.1);
  b.hint(region(-6, -3, -142, 8, 4, -133), ['SPACE'], 'Jump at the ledge. You grab it and climb');

  // The ledge: 1.8 m of wall with a signal-colour lip.
  b.tower(R5B, 'panel');
  b.edges(R5B, { s: 'open', n: [[-4, 6]] });
  b.stripe(-6, -142.4, 8, -142, R5B.top);
  b.piece('accent', -6, R5B.top - 0.16, -142, 8, R5B.top, -141.955, FACE_ALL, 0, false);
  for (const x of [-0.6, 2.4]) {
    b.decal('chevron', x, R5A.top + 0.85, -141.94, 0.55, 0, 0, 0, 0.55, 0, Palette.accent, 0.95);
  }
  b.label('05', 2.4, R5B.top, -146.2, 0, -1, 2.8);
  b.mast(-4.9, -143.6, R5B.top, 5.5);
  b.stripe(-4, -150, 6, -149.6, R5B.top);

  // The corner roof: a tower blocks the way north and the route turns east.
  b.tower(R6, 'white');
  b.edges(R6, { s: [[-5, 7]], e: [[-169.5, -158.5]], n: 'open' });
  b.hut(-7.4, -170.8, -3.8, -166.4, R6.top, 2.8, 'e');
  b.acUnit(-7.3, -161.6, -5, -157.6, R6.top, 1.2);
  b.label('06', -0.5, R6.top, -167, 1, 0, 3.2);
  b.stripe(13.6, -169.5, 14, -158.5, R6.top);
  b.chevrons(9.6, R6.top, -164, 1, 0);
  b.checkpoint('Low Road', 2, R6.top, -160.5, EAST, region(-8, R6.top - 0.5, -172, 14, R6.top + 6, -154.7), 6.4, -156.2);
  b.hint(region(-8, -4, -172, 8, 4, -155), ['R'], 'Restart from the last checkpoint');

  b.tower(TN, 'glass', 'roofAlt', 4);
  // Turn sign on the tower: a panel of chevrons pointing east, and a pipe leading that way.
  b.piece('accent', -3, R6.top + 1.1, -172, 9, R6.top + 3.7, -171.95, FACE_ALL, 0, false);
  for (const x of [0, 3, 6]) {
    b.decal('chevron', x, R6.top + 2.4, -171.93, 0, -1.05, 0, 1.05, 0, 0, 0xffffff, 0.95);
  }
  b.pipe('x', -8, 15.5, -171.8, R6.top + 4.5, 0.13);
}

// -----------------------------------------------------------------------------
// Section 3: the vent run
// -----------------------------------------------------------------------------
function buildSlideRun(b: LevelBuilder): void {
  b.tower(R7, 'white');
  b.edges(R7, { w: [[-169.5, -158.5]], e: [[-168.5, -159.5]] });
  b.label('07', 21.2, R7.top, -164, 1, 0, 2.8);
  for (const [from, to] of [
    [25, 28],
    [36, 41],
    [50, 53],
  ]) {
    b.ventBridge('x', from, to, -171, -157, -168.5, -159.5, R7.top, VENT_CLEARANCE, 3.5);
  }
  b.stripe(61.6, -168.5, 62, -159.5, R7.top);
  b.chevrons(58.2, R7.top, -164, 1, 0);
  b.hint(region(18, -5, -171, 24.5, 3, -157), ['CTRL', 'C'], 'Slide under each vent. Keep your speed');
}

// -----------------------------------------------------------------------------
// Section 4: wall runs
// -----------------------------------------------------------------------------
function buildWallRuns(b: LevelBuilder): void {
  b.tower(T1, 'glass', 'roofAlt', 5);
  b.tower(T2, 'dark', 'roofAlt');
  b.tower(T3, 'white', 'roofAlt');

  b.tower(R8, 'white');
  b.edges(R8, { w: [[-168.5, -159.5]], n: [[68, 82]], e: [[-170, -164.5]] });
  b.acUnit(70.6, -159.8, 74, -157.1, R8.top, 1.2);
  b.label('08', 78, R8.top, -161.4, 1, 0, 2.8);
  b.wallBand('s', -170, 74, 99.5, R8.top, 1);
  b.chevrons(76.4, R8.top, -168.3, 1, 0, 1.8);
  b.stripe(81.6, -170, 82, -164.5, R8.top);
  b.railing(81.85, -164.2, 81.85, -156.3, R8.top);
  b.checkpoint('Glassline', 69.5, R8.top, -164, EAST, region(66.4, R8.top - 0.5, -170, 82, R8.top + 6, -156), 69.4, -158.4);
  b.hint(region(66.2, -5, -170, 82, 3, -156), ['SPACE'], 'Wall run: jump beside the wall and keep holding W');

  b.tower(R9, 'white');
  b.edges(R9, {
    n: [[94, 102]],
    w: [[-170, -163.5]],
    s: [[103, 112]],
    e: [[-161.5, -156]],
  });
  b.acUnit(107, -169.6, 110.4, -167.3, R9.top, 1.1);
  b.label('09', 99.6, R9.top, -159.4, 1, 0, 2.8);
  b.wallBand('n', -156, 105, 129.5, R9.top, 1);
  b.chevrons(104.4, R9.top, -161.2, 0.78, 0.62, 1.8);
  b.stripe(111.6, -161.5, 112, -156, R9.top);
  b.railing(111.85, -169.7, 111.85, -161.8, R9.top);
  b.checkpoint('Second Span', 98, R9.top, -165, EAST, region(94.2, R9.top - 0.5, -170, 112, R9.top + 6, -156), 97.6, -160.6);
  b.hint(region(94, -6, -170, 112, 3, -156), ['SPACE'], 'Jump mid-run to leap off the wall');

  b.tower(R10, 'white');
  b.edges(R10, {
    s: [[124, 135]],
    w: [[-161.5, -156]],
    e: 'open',
    n: [[126.5, 136.5]],
  });
  b.acUnit(138.4, -169.4, 141.2, -166.6, R10.top, 1.2);
  b.label('10', 128.6, R10.top, -165.2, 0, -1, 2.8);
  // Turn sign on the east wall: chevrons pointing north.
  b.piece('accent', 141.95, R10.top + 1.1, -166, 142, R10.top + 3.7, -158, FACE_ALL, 0, false);
  for (const z of [-160, -162, -164]) {
    b.decal('chevron', 141.93, R10.top + 2.4, z, 0, 1.05, 0, 0, 0, -1.05, 0xffffff, 0.95);
  }
  b.stripe(126.5, -170, 136.5, -169.6, R10.top);
  b.chevrons(131.5, R10.top, -166.6, 0, -1);
  b.checkpoint('Crosswind', 131.5, R10.top, -160.5, NORTH, region(124.2, R10.top - 0.5, -170, 142, R10.top + 6, -156), 136.6, -157.8);
}

// -----------------------------------------------------------------------------
// Section 5: combination
// -----------------------------------------------------------------------------
function buildCombination(b: LevelBuilder): void {
  b.tower(E1, 'panel', 'roofAlt');
  b.tower(E2, 'panel', 'roofAlt');

  b.tower(R11, 'white');
  b.edges(R11, { s: [[126.5, 136.5]], e: [[-190, -179]], n: [[133.6, 137]] });
  b.barrier(126, -181.3, 137, -180.7, R11.top, 1.0);
  b.acUnit(126.4, -188.6, 128.6, -185.6, R11.top, 1.1);
  b.label('11', 129.6, R11.top, -177.2, 0, -1, 2.4);
  b.wallBand('w', 137, -184.5, -202.5, R11.top, -1);
  b.wallBand('e', 133.8, -199.6, -212.6, R11.top, -1);
  b.chevrons(135.3, R11.top, -185.6, 0.16, -0.99, 1.6);
  b.stripe(133.9, -190, 137, -189.6, R11.top);
  b.railing(126.3, -189.85, 133.5, -189.85, R11.top);
  b.hint(region(126, -6, -190, 137, 3, -181.5), ['SPACE'], 'Wall to wall: jump mid-run to kick across');

  b.tower(R12, 'white');
  b.edges(R12, { s: [[129, 139.5]], n: [[130, 138]] });
  b.ventBridge('z', -228, -225, 128, 140, 130.5, 137.5, R12.top, VENT_CLEARANCE, 2.4);
  b.label('12', 131.6, R12.top, -232.6, 0, -1, 2.4);
  b.stripe(130, -236.5, 138, -236.1, R12.top);
  b.checkpoint('Undercut', 134.5, R12.top, -217.5, NORTH, region(128, R12.top - 0.5, -236.5, 140, R12.top + 6, -214.7), 129.6, -216.4);
}

// -----------------------------------------------------------------------------
// Section 6: final sprint
// -----------------------------------------------------------------------------
function buildFinalSprint(b: LevelBuilder): void {
  b.tower(R13, 'white');
  b.edges(R13, { s: [[129, 141]], n: [[127.5, 137]] });
  b.acUnit(139.6, -256, 142.2, -252, R13.top, 1.3);
  b.skylight(128, -257.5, 130.4, -250, R13.top);
  b.label('13', 137.4, R13.top, -245.6, 0, -1, 2.8);
  b.stripe(127.5, -259.5, 137, -259.1, R13.top);
  b.chevrons(131.6, R13.top, -256, -0.08, -1);
  b.checkpoint('Home Stretch', 134, R13.top, -243.5, NORTH, region(127, R13.top - 0.5, -259.5, 143, R13.top + 6, -240.7), 139.6, -242.4);
  b.hint(region(127, -9, -259.5, 143, 0, -244), [], 'Home stretch. Do not stop');

  b.tower(R14, 'white');
  b.edges(R14, { s: [[123, 136.5]], n: [[128, 136.8]] });
  b.hut(123, -279, 126.2, -275, R14.top, 2.7, 'e');
  b.label('14', 127.6, R14.top, -269.6, 0, -1, 2.8);
  b.stripe(128, -280.5, 136.8, -280.1, R14.top);

  b.tower(R15, 'white');
  b.edges(R15, { s: [[128.5, 142]], n: [[128.5, 140]] });
  // A low pipe across the roof: hurdle it or vault it.
  b.piece('accent', 128, R15.top + 0.14, -291.6, 143, R15.top + 0.72, -291, FACE_ALL, 0.1);
  for (const x of [129.5, 133.5, 137.5, 141.5]) {
    b.piece('dark', x - 0.12, R15.top, -291.5, x + 0.12, R15.top + 0.14, -291.1, FACE_ALL & ~FACE_NY, 0, false);
  }
  b.solid(128, R15.top, -291.6, 143, R15.top + 0.72, -291, NO_WALLRUN);
  b.contactShadow(128, -291.6, 143, -291, R15.top, 0.35);
  b.acUnit(139.8, -289.6, 142.4, -286.6, R15.top, 1.2);
  b.label('15', 139, R15.top, -296.6, 0, -1, 2.6);
  b.stripe(128.5, -300.5, 140, -300.1, R15.top);

  b.tower(R16, 'white');
  b.edges(R16, { s: [[125.5, 139.5]], n: [[129.5, 134.5]] });
  b.acUnit(126, -314, 128.8, -310, R16.top, 1.3);
  b.skylight(136, -318, 139, -310, R16.top);
  b.label('16', 132.4, R16.top, -312.6, 0, -1, 2.6);
  b.stripe(129.5, -322.5, 134.5, -322.1, R16.top);
  b.chevrons(132, R16.top, -319.2, 0, -1, 1.8);

  // A blade of a building, three metres wide.
  b.tower(R17, 'panel');
  b.stripe(130.5, -338.5, 130.62, -326.5, R17.top);
  b.stripe(133.38, -338.5, 133.5, -326.5, R17.top);
  b.stripe(130.62, -338.5, 133.38, -338.1, R17.top);

  // One last slide, then two long drops to the gate.
  b.tower(R18, 'white');
  b.edges(R18, { s: [[128, 139]], n: [[128.5, 137.5]] });
  b.ventBridge('z', -354, -351, 126, 141, 129.5, 137.5, R18.top, VENT_CLEARANCE, 2.4);
  b.label('17', 137.6, R18.top, -346.4, 0, -1, 2.4);
  b.stripe(128.5, -361, 137.5, -360.6, R18.top);
  b.checkpoint('Last Drop', 133.5, R18.top, -345.6, NORTH, region(126, R18.top - 0.5, -361, 141, R18.top + 6, -343.2), 128, -344.6);

  b.tower(R19, 'white');
  b.edges(R19, { s: [[126, 137.5]], n: [[126, 137]] });
  b.acUnit(124.6, -376, 127.2, -372, R19.top, 1.3);
  b.label('18', 134.4, R19.top, -370.4, 0, -1, 2.4);
  b.stripe(126, -382, 137, -381.6, R19.top);
  b.chevrons(132, R19.top, -378.6, 0, -1, 2);

  b.tower(RF, 'white');
  b.edges(RF, { s: [[122, 142]] });
  const y = RF.top;
  const gateZ = -401;
  b.block('accent', 126.2, y, gateZ - 0.4, 127, y + 5.2, gateZ + 0.4, NO_WALLRUN | NO_VAULT, 0.08);
  b.block('accent', 137, y, gateZ - 0.4, 137.8, y + 5.2, gateZ + 0.4, NO_WALLRUN | NO_VAULT, 0.08);
  b.block('accent', 127, y + 4.5, gateZ - 0.4, 137, y + 5.2, gateZ + 0.4, NO_WALLRUN | NO_VAULT, 0);
  b.contactShadow(126.2, gateZ - 0.4, 127, gateZ + 0.4, y, 0.4);
  b.contactShadow(137, gateZ - 0.4, 137.8, gateZ + 0.4, y, 0.4);
  b.stripe(127, gateZ - 0.3, 137, gateZ + 0.3, y);
  b.chevrons(132, y, -393.6, 0, -1, 2.4);
  b.chevrons(132, y, -397.2, 0, -1, 2.4);
  b.floorDecal('ring', 132, y, -408.5, 8.5, 8.5, 0, -1, Palette.accent, 0.9);
  b.hut(128.6, -419.1, 135.4, -414.9, y, 3.0, 's');
  b.acUnit(121, -418.9, 124.4, -415.1, y, 1.3);
  b.tank(140.4, -416.7, y, 1.4, 2.2);
  b.railing(120.5, -419.7, 128.2, -419.7, y);
  b.railing(135.8, -419.7, 143.5, -419.7, y);

  b.def.finish = region(127, y - 0.5, -420, 137, y + 6, gateZ);
}

// -----------------------------------------------------------------------------
// Hand-placed neighbours that frame the route
// -----------------------------------------------------------------------------
function buildNeighbours(b: LevelBuilder): void {
  b.tower({ x0: -38, z0: -36, x1: -17, z1: -6, top: 30 }, 'glass', 'roofAlt', 4);
  b.tower({ x0: 17, z0: -70, x1: 36, z1: -44, top: 9 }, 'white', 'roofAlt', 2.5);
  b.tower({ x0: 15, z0: -124, x1: 34, z1: -96, top: 18 }, 'glass', 'roofAlt', 3);
  b.tower({ x0: -32, z0: -150, x1: -13, z1: -122, top: 7 }, 'white', 'roofAlt');
  b.tower({ x0: 22, z0: -204, x1: 60, z1: -177, top: 9 }, 'white', 'roofAlt', 3);
  b.tower({ x0: 24, z0: -150, x1: 58, z1: -126, top: -1 }, 'dark', 'roofAlt');
  b.tower({ x0: 96, z0: -252, x1: 117, z1: -224, top: 20 }, 'glass', 'roofAlt', 4);
  b.tower({ x0: 151, z0: -300, x1: 172, z1: -262, top: 2 }, 'white', 'roofAlt', 2.5);
  b.tower({ x0: 96, z0: -330, x1: 114, z1: -296, top: -2 }, 'dark', 'roofAlt');
  b.tower({ x0: 152, z0: -410, x1: 172, z1: -376, top: -6 }, 'white', 'roofAlt');
  // The landmark beyond the finish: the tallest tower on the skyline.
  b.tower({ x0: 114, z0: -486, x1: 150, z1: -450, top: 48 }, 'glass', 'roofAlt', 7);
  b.mast(132, -468, 55, 16);
  b.mast(-27.5, -21, 34, 9);
  b.mast(85, -182, 31, 11);
}

// -----------------------------------------------------------------------------
// The line a clean run takes. Used by the route test and the dev tools.
// -----------------------------------------------------------------------------
function buildRoute(b: LevelBuilder): void {
  b.node(0, -8);
  b.node(0, -14.7, 'vault');
  b.node(0, -27.1, 'slideStart');
  b.node(0, -32.3, 'slideEnd');
  b.node(0, -45.6, 'jump');
  b.node(-1, -56);
  b.node(-1.8, -75.6, 'jump');
  b.node(-1.2, -86);
  b.node(0.4, -97.6, 'jump');
  b.node(0.9, -110);
  b.node(0.9, -121);
  b.node(0.9, -133);
  b.node(0.9, -140.9, 'jump');
  b.node(1, -146);
  b.node(1, -149.6, 'jump');
  b.node(3.5, -161.5);
  b.node(13.6, -164, 'jump');
  b.node(20.5, -164);
  b.node(23.8, -164, 'slideStart');
  b.node(28.9, -164, 'slideEnd');
  b.node(34.8, -164, 'slideStart');
  b.node(41.9, -164, 'slideEnd');
  b.node(48.8, -164, 'slideStart');
  b.node(53.9, -164, 'slideEnd');
  b.node(61.6, -164, 'jump');
  b.node(69, -165);
  b.node(76, -169.3);
  b.node(81.5, -169.6, 'jump');
  b.node(92.2, -169.7, 'jump');
  b.node(99, -166.5);
  b.node(107, -157.2);
  b.node(111.5, -156.45, 'jump');
  b.node(120.8, -156.3, 'jump');
  b.node(128, -159.5);
  b.node(131.5, -164);
  b.node(131.5, -169.6, 'jump');
  b.node(131.5, -178.9, 'vault');
  b.node(136.5, -186.5);
  b.node(136.62, -189.6, 'jump');
  b.node(136.7, -199.4, 'jump');
  b.node(134.1, -210.5, 'jump');
  b.node(134.6, -218);
  b.node(134, -223.6, 'slideStart');
  b.node(134, -228.8, 'slideEnd');
  b.node(134, -236.1, 'jump');
  b.node(132.5, -247.5);
  b.node(131.5, -259.1, 'jump');
  b.node(131, -267.5);
  b.node(131.5, -280.1, 'jump');
  b.node(134, -287);
  b.node(134, -289.5, 'vault');
  b.node(134, -300.1, 'jump');
  b.node(132.6, -309.5);
  b.node(132, -322.1, 'jump');
  b.node(132, -328.5);
  b.node(132, -338.1, 'jump');
  b.node(133.5, -345);
  b.node(133.5, -349.6, 'slideStart');
  b.node(133.5, -354.8, 'slideEnd');
  b.node(133, -360.6, 'jump');
  b.node(132, -369);
  b.node(132, -381.6, 'jump');
  b.node(132, -392);
  b.node(132, -405);
}
