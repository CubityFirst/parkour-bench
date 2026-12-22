/**
 * The course: "Meridian Heights", one continuous rooftop run in six sections.
 *
 *   1  WARM-UP       start roof: sprint, vault the unit bank, slide the first rack, short gap
 *   2  ROOFTOPS      running jumps, a steel beam between two buildings, a ledge to pull up on
 *   3  UNDERPASS     five pipe racks to slide under without losing speed
 *   4  THE WALL      a 13 m gap that can only be crossed by wall running (wall on the right)
 *   5  CROSSFLOW     slide - jump - vault - wall run (wall on the left) - slide - ledge
 *   6  HOME RUN      zip line across the avenue, four jumps, the finish gate
 *
 * Coordinates: metres, +Y up, north is -Z, east is +X. The route heads north, turns west,
 * turns north again and comes back east, so the finish beacon is visible from the start.
 *
 * Every gap is sized against `player/Tuning.ts` (the numbers are next to each roof) and
 * the headless tests in `tests/` run the whole route with the real controller.
 *
 * Sprint jump reach at 9 m/s (centre of the body, level ground): 5.7 m, plus 0.68 m of
 * footprint overhang, plus whatever the ledge grab forgives. The two wall-run gaps are
 * 13 m and 12 m: out of reach for any jump, comfortable for a wall run.
 *
 * Decal sizes are given in the decal's own frame (w across, h along the direction it
 * points or reads) and then rotated by `turns` quarter turns.
 */
import { SolidFlags } from './CollisionWorld.ts';
import { LevelBuilder } from './LevelBuilder.ts';
import type { Side } from './LevelBuilder.ts';
import type { LevelData } from './LevelTypes.ts';

const RED = '#e0242c';
const MARK = '#9aa3ad';
const INK = '#2b323b';
const WHITE = '#ffffff';
const GLASS_STRIP = '#33475c';
const LOUVRE = '#39424d';

const PROP = SolidFlags.NoWallRun;
const HALF_PI = Math.PI / 2;

/** Yaw values for the four compass directions (0 = north, positive = turn left). */
const FACE = { north: 0, west: HALF_PI, south: Math.PI, east: -HALF_PI } as const;

/**
 * Painted take-off marking: a red band on the edge plus chevrons leading into it.
 * `dir` is the direction of the jump; (x, z) is the centre of the lane at the roof edge.
 */
function jumpMark(L: LevelBuilder, x: number, z: number, y: number, width: number, dir: Side): void {
  const turns = dir === 'north' ? 0 : dir === 'west' ? 1 : dir === 'south' ? 2 : 3;
  const dx = dir === 'east' ? 1 : dir === 'west' ? -1 : 0;
  const dz = dir === 'south' ? 1 : dir === 'north' ? -1 : 0;
  L.decal('edge', x - dx * 0.55, y + 0.014, z - dz * 0.55, width, 1.1, 'up', RED, { turns });
  L.decal('chevrons', x - dx * 3.6, y + 0.014, z - dz * 3.6, Math.min(width * 0.5, 3.2), 4.2, 'up', RED, { turns });
}

/** Landing pad marking on the far side of a jump. */
function landMark(L: LevelBuilder, x: number, z: number, y: number, w: number, d: number): void {
  L.decal('pad', x, y + 0.013, z, w, d, 'up', MARK, { opacity: 0.6 });
}

/** Low wall with a red cap: the vault obstacle. */
function vaultWall(L: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, h = 1.06): void {
  L.box('wall', x0, y, z0, x1, y + h, z1, { ao: true, solid: false });
  L.deco('red', Math.min(x0, x1) - 0.03, y + h, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y + h + 0.07, Math.max(z0, z1) + 0.03);
  L.solid(x0, y, z0, x1, y + h + 0.07, z1, PROP);
  L.contactShadow(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y);
}

/** Portal frame that carries one end of a zip line. The player passes between the posts. */
function gantry(L: LevelBuilder, x: number, z: number, y: number, height: number, halfSpan: number): void {
  const t = 0.12;
  for (const s of [-1, 1]) {
    const pz = z + s * (halfSpan + t);
    L.box('red', x - t, y, pz - t, x + t, y + height, pz + t, { flags: PROP | SolidFlags.NoClimb });
    L.deco('dark', x - t - 0.06, y, pz - t - 0.06, x + t + 0.06, y + 0.08, pz + t + 0.06);
  }
  L.deco('red', x - t, y + height - 0.2, z - halfSpan - t * 2, x + t, y + height, z + halfSpan + t * 2);
  // Pulley block under the beam.
  L.deco('dark', x - 0.14, y + height - 0.36, z - 0.1, x + 0.14, y + height - 0.2, z + 0.1);
}

export function createLevel(): LevelData {
  const L = new LevelBuilder();

  // Roof heights.
  const yA = 0;
  const yB = -1.2;
  const yB2 = -2.0;
  const yC = -1.2;
  const yD = -1.2;
  const yE = -3.4;
  const yF = -1.4;
  const yG = -2.2;
  const yH = -3.6;
  const yI = -3.6;
  const yJ = -2.0;
  const yK = -11.8;
  const yL = -13.3;
  const yM = -15.3;
  const yO = -14.7;
  const yN = -18.1;

  // ====================================================================== SECTION 1
  // Roof A: the start. Everything here can be taken slowly; nothing is lethal except
  // the last short gap (3.2 m with a 1.2 m drop - clears even at walking speed).
  const A = L.building(-12, -50, 12, 12, yA, 'ribbon', { course: true });
  L.parapets(A, [['north', -4.5, 4.5]]);

  // Stairwell the runner has just come out of.
  L.hut(-2.6, 6.4, 2.6, 11.7, yA, 3.0, { side: 'north' });
  L.box('trim', -1.4, yA + 2.3, 5.5, 1.4, yA + 2.42, 6.4, { flags: PROP });
  L.decal('text', 0, yA + 0.013, -3.4, 6.4, 3.6, 'up', MARK, { text: '01', opacity: 0.6 });
  L.decal('stripe', 0, yA + 0.013, -7.4, 6.4, 0.16, 'up', RED);

  // Roof furniture off the running line.
  L.solarTable(6.2, -9.5, 10.6, -6.6, yA);
  L.solarTable(6.2, -5.6, 10.6, -2.7, yA);
  L.solarTable(6.2, -1.7, 10.6, 1.2, yA);
  L.planter(-10.9, -8.5, -9.3, 2.5, yA);
  L.ventCap(-7.6, 3.4, yA);
  L.ventCap(-6.4, 4.6, yA);
  L.waterTank(8.6, 7.6, yA, 1.5, 2.3);

  // The first obstacle: a bank of units. The middle one is capped in red: vault it [E],
  // or just jump it, or walk around the ends.
  L.acUnit(-7.2, -15.2, -2.7, -14, yA, 1.02);
  L.acUnit(-2.3, -15.2, 2.3, -14, yA, 1.02, true);
  L.acUnit(2.7, -15.2, 7.2, -14, yA, 1.02);
  L.decal('chevrons', 0, yA + 0.013, -11.4, 2.6, 3.4, 'up', RED);

  // The first slide: two plant rooms with a pipe rack bridging the lane between them.
  L.hut(-11.7, -33, -3.4, -27, yA, 3.8, null, 'concrete');
  L.hut(3.4, -33, 11.7, -27, yA, 3.8, { side: 'south', offset: 1.4, mat: 'door' }, 'concrete');
  L.pipeRack('z', -30.9, -29.3, -3.4, 3.4, yA);
  L.decal('chevrons', 0, yA + 0.013, -25.2, 2.6, 3.4, 'up', RED);
  L.decal('panel', -7.6, yA + 2.0, -26.99, 5.4, 1.5, 'south', LOUVRE, { variant: 1 });

  L.ventCap(-9.6, -38.5, yA);
  L.ventCap(-8.4, -40.1, yA);
  L.acUnit(7.4, -42.6, 10.4, -39.6, yA, 1.3);
  L.skylight(-10.2, -47.2, -6.2, -43.6, yA);
  jumpMark(L, 0, -50, yA, 8, 'north');

  L.hint('move', '[W][A][S][D] move   ·   [MOUSE] look   ·   hold [SHIFT] to sprint', -12, -9, 12, 12, yA);
  L.hint('vault', '[E] vault low obstacles   ·   [SPACE] jump', -12, -14, 12, -9, yA);
  L.hint('slide', 'Sprint, then [C] or [CTRL] to slide under', -12, -27, 12, -17, yA);
  L.hint('gap', '[SPACE] jump the gap   ·   hold it for a longer jump', -12, -50, 12, -36, yA);

  L.checkpoint(1, 'WARM-UP', { x0: -12, z0: -2, x1: 12, z1: 12, y: yA }, { x: 0, z: 4.6, yaw: FACE.north }, -16.2);

  // ====================================================================== SECTION 2
  // Roof B: 3.2 m gap, 1.2 m down.
  const B = L.building(-9, -71, 9, -53.2, yB, 'grid', { course: true });
  L.parapets(B, [
    ['south', -5, 5],
    ['north', -4.5, 4.5],
  ]);
  landMark(L, 0, -57, yB, 7, 5);
  L.decal('text', 0, yB + 0.013, -62.6, 6.4, 3.6, 'up', MARK, { text: '02', opacity: 0.6 });
  L.waterTank(5.9, -63.5, yB, 1.45, 2.5);
  L.acUnit(-8.2, -67.6, -5.6, -63.2, yB, 1.25);
  L.floorPipe('red', -4.4, -56.2, -4.4, -69.4, yB);
  L.antenna(7.9, -56.4, yB, 5.5);
  jumpMark(L, 0, -71, yB, 8, 'north');
  L.checkpoint(2, 'ROOFTOPS', { x0: -9, z0: -62, x1: 9, z1: -53.2, y: yB }, { x: 0, z: -56.8, yaw: FACE.north }, -17);
  L.hint('sprintjump', 'Sprint + [SPACE] for the long gaps. Red marks the way.', -9, -71, 9, -58, yB);

  // Roof B2: 5 m gap, 0.8 m down. Railings instead of parapets on the long sides.
  const B2 = L.building(-8, -92, 8, -76, yB2, 'ribbon', { course: true });
  L.parapets(B2, [
    ['south', -5, 5],
    ['north', -4.5, 4.5],
    ['east', -92, -76],
    ['west', -92, -76],
  ]);
  L.railing(7.9, -91.6, 7.9, -76.4, yB2);
  L.railing(-7.9, -91.6, -7.9, -76.4, yB2);
  landMark(L, 0, -80, yB2, 7, 5);
  L.skylight(3.4, -88.4, 6.6, -82.4, yB2);
  L.ventCap(-5.8, -79.4, yB2);
  L.ventCap(-6.4, -86.8, yB2);
  jumpMark(L, 0, -92, yB2, 8, 'north');

  // Roof C: 4.5 m gap, 0.8 m up (a sprint jump lands clean; anything slower needs the ledge).
  const C = L.building(-8, -114.5, 10, -96.5, yC, 'ribbon', { course: true });
  L.parapets(C, [
    ['south', -5, 5],
    ['west', -108.4, -105.6],
  ]);
  L.deco('red', -4.6, yC - 0.3, -96.5, 4.6, yC + 0.012, -96.455);
  landMark(L, 0, -100, yC, 7, 5);
  // A penthouse closes the roof to the north; its wall carries the turn sign.
  L.hut(-2.4, -114.2, 9.7, -105.8, yC, 4.2, { side: 'west', offset: -1.2, mat: 'door' }, 'wall');
  L.decal('arrow', 3.4, yC + 2.25, -105.79, 2.3, 5.4, 'south', RED, { turns: 1 });
  L.decal('chevrons', -4.6, yC + 0.013, -107, 2.2, 4.4, 'up', RED, { turns: 1 });
  L.acUnit(6.2, -101.4, 9.2, -98.4, yC, 1.2);
  L.ventCap(-6.6, -99.2, yC);
  L.checkpoint(2, 'ROOFTOPS', { x0: -8, z0: -105.6, x1: 10, z1: -96.5, y: yC }, { x: 0, z: -99.4, yaw: FACE.north }, -17);

  // The beam: 13 m of red steel, one metre wide.
  L.box('red', -21, yC - 0.42, -107.5, -8, yC, -106.5, { flags: PROP | SolidFlags.Metal });
  L.deco('red', -21, yC - 0.5, -107.62, -8, yC - 0.42, -106.38);
  for (let i = 0; i <= 6; i++) {
    const x = -20.6 + (12.2 * i) / 6;
    L.deco('dark', x - 0.05, yC - 0.42, -107.6, x + 0.05, yC - 0.02, -107.5);
    L.deco('dark', x - 0.05, yC - 0.42, -106.5, x + 0.05, yC - 0.02, -106.4);
  }

  // Roof D.
  const D = L.building(-39, -117, -21, -99, yD, 'grid', { course: true });
  L.parapets(D, [
    ['east', -108.4, -105.6],
    ['west', -111.5, -102.5],
  ]);
  L.solarTable(-36.5, -116, -31.5, -113.2, yD);
  L.solarTable(-30.5, -116, -25.5, -113.2, yD);
  L.skylight(-35.5, -102.8, -29.5, -100.6, yD);
  L.acUnit(-25.6, -103, -22.4, -100.4, yD, 1.2);
  jumpMark(L, -39, -107, yD, 8, 'west');
  L.checkpoint(2, 'ROOFTOPS', { x0: -28, z0: -117, x1: -21.3, z1: -99, y: yD }, { x: -24, z: -107, yaw: FACE.west }, -18.4);
  L.hint('longjump', 'Big gap: full sprint, jump at the red edge', -39, -117, -28, -99, yD);

  // Roof E: 6 m gap, 2.2 m down. Needs the sprint.
  const E = L.building(-63, -118, -45, -98, yE, 'ribbon', { course: true });
  L.parapets(E, [
    ['east', -114, -100],
    ['west', -115, -101],
  ]);
  landMark(L, -49.5, -107, yE, 6, 8);
  L.acUnit(-52, -101.6, -47.6, -99.4, yE, 1.25);
  L.planter(-59.5, -117.2, -50.5, -115.8, yE);
  L.ventCap(-47.4, -115.4, yE);
  // The ledge up to roof F (2.0 m): a red lip and a drain pipe show where to climb.
  L.deco('red', -63, yF - 0.3, -113.6, -62.955, yF + 0.012, -102.4);
  L.cyl('red', -62.9, (yE + yF) / 2, -101.9, 0.07, yF - yE, 'y', 8, false);
  L.decal('chevrons', -59.4, yE + 0.013, -108, 2.6, 4.2, 'up', RED, { turns: 1 });
  L.hint('ledge', 'Jump at the ledge and hold [W] to pull up   ·   or press [E]', -63, -118, -52, -98, yE);

  // ====================================================================== SECTION 3
  // Roof F: the slide run, then the wall. 72 m long, 14 m wide.
  const F = L.building(-135, -115, -63, -101, yF, 'grid', { course: true });
  const racks: Array<[number, number]> = [
    [-78.2, -77],
    [-91.5, -88.5],
    [-103.2, -102],
    [-108.2, -107],
    [-123.5, -118],
  ];
  const fOpen: Array<[Side, number, number]> = [
    ['east', -115, -101],
    ['west', -115, -110],
    ['north', -135, -122], // tower T4 stands on this stretch
  ];
  for (const [a, b] of racks) {
    fOpen.push(['north', a, b], ['south', a, b]);
    L.pipeRack('x', a, b, -115, -101, yF);
  }
  for (const x of [-73.6, -85.1, -98.6, -114.6]) {
    L.decal('chevrons', x, yF + 0.013, -108, 2.6, 3.4, 'up', RED, { turns: 1 });
  }
  L.parapets(F, fOpen);
  L.decal('text', -69.8, yF + 0.013, -108, 6.4, 3.6, 'up', MARK, { text: '03', opacity: 0.6, turns: 1 });
  L.ventCap(-83.5, -103.2, yF);
  L.ventCap(-84.8, -112.6, yF);
  L.ventCap(-96.4, -113.2, yF);
  L.acUnit(-97.6, -104, -94.4, -102, yF, 1.05);
  L.ventCap(-113.2, -103, yF);
  L.checkpoint(3, 'UNDERPASS', { x0: -70, z0: -115, x1: -63.3, z1: -101, y: yF }, { x: -66.4, z: -108, yaw: FACE.west }, -17);
  L.hint('racks', 'Slide under the racks - keep your speed', -77, -115, -64, -101, yF);

  // ====================================================================== SECTION 4
  // Tower T4 flanks the north side of roof F's last 13 m, the 13 m gap, and roof G.
  // Its sunlit south face is the wall-run surface (wall on the player's right).
  L.building(-160, -139, -122, -115, 26, 'wall', { course: true });
  L.deco('red', -150.6, yF + 0.22, -115, -132.6, yF + 2.9, -114.965);
  L.decal('chevrons', -141.6, yF + 1.56, -114.96, 2.2, 15, 'south', WHITE, { turns: 1, opacity: 0.9 });
  L.decal('panel', -141, 13, -114.99, 30, 1.7, 'south', GLASS_STRIP, { variant: 2 });
  L.decal('panel', -141, 18.4, -114.99, 30, 1.7, 'south', GLASS_STRIP, { variant: 2 });
  L.decal('text', -128, 7.6, -114.99, 7, 4.2, 'south', MARK, { text: '04', opacity: 0.75 });

  L.decal('text', -127.2, yF + 0.013, -105.4, 6.4, 3.6, 'up', MARK, { text: '04', opacity: 0.6, turns: 1 });
  L.decal('chevrons', -130.4, yF + 0.013, -112.4, 2.2, 5.6, 'up', RED, { turns: 1 });
  L.decal('edge', -134.45, yF + 0.014, -112.5, 5, 1.1, 'up', RED, { turns: 1 });
  L.checkpoint(4, 'THE WALL', { x0: -131, z0: -115, x1: -124.5, z1: -101, y: yF }, { x: -127.4, z: -112.2, yaw: FACE.west }, -17.2);
  L.hint('wallrun', 'Wall run: jump at the red wall and hold [W]   ·   [SPACE] to leap off', -135, -115, -124, -101, yF);

  // ====================================================================== SECTION 5
  // Roof G: landing from the wall run (0.8 m lower than F), then a rack and a right turn.
  const G = L.building(-184, -115, -148, -101, yG, 'ribbon', { course: true });
  L.parapets(G, [
    ['east', -115, -101],
    ['north', -160, -148], // tower T4
    ['north', -181, -167], // jump lane to roof H
    ['north', -165.2, -164],
    ['south', -165.2, -164],
  ]);
  landMark(L, -153, -111.4, yG, 8, 6);
  L.decal('text', -157.4, yG + 0.013, -105.8, 6.4, 3.6, 'up', MARK, { text: '05', opacity: 0.6, turns: 1 });
  L.pipeRack('x', -165.2, -164, -115, -101, yG);
  L.decal('chevrons', -160.4, yG + 0.013, -108, 2.6, 3.4, 'up', RED, { turns: 1 });
  L.hut(-183.7, -113.4, -181.2, -106, yG, 3.1, { side: 'east' });
  L.decal('arrow', -174, yG + 0.013, -107.6, 3.4, 5, 'up', RED, { turns: 0 });
  L.acUnit(-180, -103.6, -175.4, -101.5, yG, 1.2);
  jumpMark(L, -174, -115, yG, 10, 'north');
  L.checkpoint(5, 'CROSSFLOW', { x0: -161, z0: -115, x1: -148.3, z1: -101, y: yG }, { x: -153.4, z: -111.6, yaw: FACE.west }, -18.6);
  L.hint('combo', 'Chain it: slide, jump, [E] vault, wall run', -164, -115, -149, -101, yG);

  // Roof H: 5 m gap, 1.4 m down. A vault wall, then the second wall run (wall on the left).
  const H = L.building(-184, -153, -166, -120, yH, 'grid', { course: true });
  L.parapets(H, [
    ['south', -182.5, -166.5],
    ['west', -153, -146], // tower T5
    ['north', -184, -178.6],
  ]);
  landMark(L, -174, -123.6, yH, 9, 5);
  vaultWall(L, -183.7, -131.4, -166.3, -130.4, yH);
  L.decal('chevrons', -178.6, yH + 0.013, -142, 2.2, 6, 'up', RED, { turns: 0 });
  L.decal('edge', -181.3, yH + 0.014, -152.45, 4.6, 1.1, 'up', RED);
  L.acUnit(-170.4, -151.6, -167, -148.4, yH, 1.3);
  L.ventCap(-168.2, -136.6, yH);
  L.planter(-171.4, -128.4, -166.6, -127, yH);

  // Tower T5 flanks the west side of roof H's last 7 m, the 12 m gap, and roof I.
  L.building(-206, -171, -184, -146, 24, 'wall', { course: true });
  L.deco('red', -184, yH + 0.22, -167.6, -183.965, yH + 2.9, -150.6);
  L.decal('chevrons', -183.96, yH + 1.56, -159.2, 2.2, 14, 'east', WHITE, { turns: 3, opacity: 0.9 });
  L.decal('panel', -183.99, 11, -158.5, 20, 1.7, 'east', GLASS_STRIP, { variant: 2 });
  L.decal('panel', -183.99, 16.4, -158.5, 20, 1.7, 'east', GLASS_STRIP, { variant: 2 });

  // Roof I: land, then slide straight away.
  const I = L.building(-184, -195, -166, -165, yI, 'ribbon', { course: true });
  L.parapets(I, [
    ['south', -184, -166],
    ['west', -171, -165], // tower T5
    ['north', -181.5, -168.5],
    ['east', -178.6, -177.2],
    ['west', -178.6, -177.2],
  ]);
  landMark(L, -178.5, -169.6, yI, 8, 6);
  L.pipeRack('z', -178.6, -177.2, -184, -166, yI);
  L.decal('chevrons', -175, yI + 0.013, -174, 2.6, 3.4, 'up', RED);
  L.ventCap(-168, -185.4, yI);
  L.skylight(-183, -192.8, -181, -186.6, yI);
  L.acUnit(-170.6, -193.6, -167, -190.6, yI, 1.2);
  jumpMark(L, -175, -195, yI, 10, 'north');
  L.checkpoint(5, 'CROSSFLOW', { x0: -184, z0: -174.5, x1: -166, z1: -165.2, y: yI }, { x: -179, z: -169, yaw: FACE.north }, -18.6);

  // ====================================================================== SECTION 6
  // Roof J: 4.5 m gap, 1.6 m up (jump + pull up). The zip line launch.
  const J = L.building(-188, -221, -162, -199.5, yJ, 'grid', { course: true });
  L.parapets(J, [
    ['south', -183, -167],
    ['east', -213, -209],
  ]);
  L.deco('red', -182.4, yJ - 0.3, -199.5, -167.6, yJ + 0.012, -199.455);
  L.decal('text', -180.4, yJ + 0.013, -205.6, 6.4, 3.6, 'up', MARK, { text: '06', opacity: 0.6 });
  // The launch lane: a flush red runway under the cable, straight off the east edge.
  L.decal('stripe', -169, yJ + 0.014, -211, 2.6, 14, 'up', RED, { turns: 3 });
  L.decal('chevrons', -168.6, yJ + 0.016, -211, 1.5, 9, 'up', WHITE, { turns: 3, opacity: 0.9 });
  gantry(L, -163, -211, yJ, 2.75, 1.5);
  L.hut(-187.7, -220.7, -182.4, -215.4, yJ, 3.1, { side: 'east' });
  L.billboard(-172, -219.6, yJ, 9, 3.4, 'x', 0);
  L.acUnit(-167.4, -205.2, -164, -202, yJ, 1.25);
  L.checkpoint(6, 'HOME RUN', { x0: -188, z0: -206, x1: -162, z1: -199.8, y: yJ }, { x: -175, z: -202.6, yaw: FACE.north }, -26.8);
  L.hint('zip', 'Run off the red lane to ride the line   ·   or press [E]', -188, -221, -162, -200, yJ);

  // The zip line: 68 m across the avenue, dropping almost 10 m. The gantry stands one
  // metre from the edge, so the cable is still above head height where the roof ends:
  // running off the lane puts it in the hands, and nobody is dragged through the roof.
  L.ziplines.push({ ax: -163, ay: yJ + 2.55, az: -211, bx: -95, by: yK + 2.7, bz: -215, sag: 1.2 });

  // Roof K: zip line landing.
  const K = L.building(-100, -225, -64, -205, yK, 'ribbon', { course: true });
  L.parapets(K, [
    ['west', -220, -210],
    ['east', -219.5, -210.5],
  ]);
  gantry(L, -95, -215, yK, 2.9, 1.3);
  L.decal('chevrons', -84, yK + 0.013, -215, 2.6, 4.4, 'up', RED, { turns: 3 });
  L.acUnit(-82, -208.6, -77, -206, yK, 1.25);
  L.ventCap(-90.5, -222.4, yK);
  L.waterTank(-69, -221.4, yK, 1.4, 2.4);
  L.solarTable(-80, -224, -74, -221.4, yK);
  jumpMark(L, -64, -215, yK, 8, 'east');
  L.checkpoint(6, 'HOME RUN', { x0: -99, z0: -225, x1: -84, z1: -205, y: yK }, { x: -91, z: -215, yaw: FACE.east }, -33.1);
  L.hint('final', 'Final sprint - do not stop', -98, -225, -66, -205, yK);

  // Roof L: 5.5 m gap, 1.5 m down.
  const Lr = L.building(-58.5, -225, -40, -207, yL, 'grid', { course: true });
  L.parapets(Lr, [
    ['west', -221, -209],
    ['east', -219.5, -210.5],
  ]);
  landMark(L, -54.4, -215, yL, 6, 8);
  L.acUnit(-51, -210, -46.6, -207.9, yL, 1.2);
  L.solarTable(-55, -224, -50, -221.4, yL);
  jumpMark(L, -40, -215, yL, 8, 'east');

  // Roof M: 6 m gap, 2 m down.
  const M = L.building(-34, -225, -18, -207, yM, 'ribbon', { course: true });
  L.parapets(M, [
    ['west', -221, -209],
    ['east', -219.5, -210.5],
  ]);
  landMark(L, -30, -215, yM, 6, 8);
  L.ventCap(-28.4, -222.6, yM);
  L.ventCap(-26.8, -221.2, yM);
  L.acUnit(-24.6, -210.4, -20.4, -208, yM, 1.2);
  jumpMark(L, -18, -215, yM, 8, 'east');

  // Roof O: 5 m gap, 0.6 m up - the one step back up before the last drop.
  const O = L.building(-13, -225, 3, -207, yO, 'grid', { course: true });
  L.parapets(O, [
    ['west', -221, -209],
    ['east', -219.5, -210.5],
  ]);
  L.deco('red', -13.045, yO - 0.3, -219.6, -13, yO + 0.012, -210.4);
  landMark(L, -9, -215, yO, 6, 8);
  L.skylight(-9.6, -224, -3.6, -221.6, yO);
  L.ventCap(0.6, -208.6, yO);
  jumpMark(L, 3, -215, yO, 8, 'east');

  // Roof N: 7 m gap, 3.4 m down. The finish.
  const N = L.building(10, -231, 42, -201, yN, 'wall', { course: true });
  L.parapets(N, [['west', -225, -205]]);
  landMark(L, 15.2, -215, yN, 8, 12);
  // Finish gate.
  for (const z of [-222.3, -207.7]) {
    L.box('red', 26.6, yN, z - 0.3, 27.4, yN + 6, z + 0.3, { flags: PROP | SolidFlags.NoClimb });
    L.contactShadow(26.6, z - 0.3, 27.4, z + 0.3, yN, 0.5, 0.45);
  }
  L.deco('red', 26.5, yN + 5.1, -222.6, 27.5, yN + 6.2, -207.4);
  L.decal('text', 26.49, yN + 5.65, -215, 9.2, 0.8, 'west', WHITE, { text: 'FINISH' });
  L.decal('text', 27.51, yN + 5.65, -215, 9.2, 0.8, 'east', WHITE, { text: 'FINISH' });
  L.decal('finish', 27, yN + 0.014, -215, 14, 2.2, 'up', INK, { turns: 1 });
  L.decal('ring', 35.2, yN + 0.013, -215, 10.4, 10.4, 'up', RED, { opacity: 0.9 });
  L.decal('text', 35.2, yN + 0.014, -215, 4.2, 3.4, 'up', RED, { text: 'H', turns: 3, opacity: 0.9 });
  L.hut(36, -230.7, 41.7, -225.4, yN, 3.1, { side: 'west' });
  L.acUnit(11.4, -205.4, 15.4, -202.6, yN, 1.25);
  L.billboard(34, -202.4, yN, 10, 3.6, 'x', 2);
  L.railing(41.6, -224.6, 41.6, -202, yN);
  L.beacons.push({ x: 27, y: yN + 6.2, z: -215, height: 130, radius: 1.1 });
  L.finish = { minX: 26.6, minY: yN - 0.5, minZ: -231, maxX: 30, maxY: yN + 12, maxZ: -201 };

  // Checkpoint timing lines: flush with the roof, at the threshold of each checkpoint.
  L.checkpointLines.push({ index: 1, x0: -5, z0: -55.6, x1: 5, z1: -55.6, y: yB });
  L.checkpointLines.push({ index: 2, x0: -5, z0: -98.4, x1: 5, z1: -98.4, y: yC });
  L.checkpointLines.push({ index: 3, x0: -22.4, z0: -110.6, x1: -22.4, z1: -103.4, y: yD });
  L.checkpointLines.push({ index: 4, x0: -65.2, z0: -114.4, x1: -65.2, z1: -101.6, y: yF });
  L.checkpointLines.push({ index: 5, x0: -125.6, z0: -114.6, x1: -125.6, z1: -101.6, y: yF });
  L.checkpointLines.push({ index: 6, x0: -148.8, z0: -114.6, x1: -148.8, z1: -101.6, y: yG });
  L.checkpointLines.push({ index: 7, x0: -183.6, z0: -165.8, x1: -166.4, z1: -165.8, y: yI });
  L.checkpointLines.push({ index: 8, x0: -182.6, z0: -202.8, x1: -167.4, z1: -202.8, y: yJ });
  L.checkpointLines.push({ index: 9, x0: -92.6, z0: -220, x1: -92.6, z1: -210, y: yK });

  // ============================================================== NEARBY LANDMARKS
  // Hand-placed towers that frame the course. All of them are far taller than anything
  // the player can reach, and solid, so the play space has no invisible edges.
  L.building(-16, 24, 16, 54, 36, 'glass', { course: true });
  L.building(28, -126, 54, -88, 62, 'glass', { course: true });
  L.building(-52, -44, -28, -8, 28, 'ribbon', { course: true });
  L.building(-110, -86, -78, -62, 44, 'glass', { course: true });
  L.building(-140, -192, -108, -160, 52, 'glass', { course: true });
  L.building(-62, -180, -32, -150, 34, 'grid', { course: true });
  L.building(60, -245, 86, -195, 40, 'glass', { course: true });
  L.building(-228, -236, -204, -200, 30, 'ribbon', { course: true });
  // Keep the zip line corridor free of generated buildings.
  L.courseRoofs.push({ minX: -164, minZ: -221, maxX: -98, maxZ: -205, topY: yK });

  // Fly-through for the menu backdrop: a lazy closed loop over the whole route and back
  // down the street between the course and the glass tower to the east.
  // prettier-ignore
  const flyPath = [
    20, 8, 16,       8, 6, -30,       2, 5, -64,       4, 4, -88,       -14, 4, -104,
    -52, 3, -106,    -100, 5, -107,   -142, 6, -109,   -174, 5, -112,   -177, 5, -140,
    -175, 4, -182,   -172, 5, -211,   -130, 2, -216,   -84, -5, -218,   -26, -9, -217,
    2, -11.4, -216.5, 27, -15.5, -216, 48, -10, -200,  36, 0, -160,     19, 7, -128,
    18, 8, -90,      20, 9, -40,
  ];

  return L.build('MERIDIAN HEIGHTS', flyPath, [0.4, 0.74, 0.54]);
}
