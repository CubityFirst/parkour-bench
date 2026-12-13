/**
 * Level - the one hand-designed rooftop course ("ROOFTOP FLOW").
 *
 * Layout in plan (north = -Z at the top of the page, one continuous route, no section overlaps):
 *
 *      S2 ------------------------> S3 (alley, slides) goes south
 *      ^                              |
 *      S1 (start)         S5 <-- S4 <-+   (wall runs head west)
 *                          |
 *                          +--> S6 (final sprint, south) -> FINISH
 *
 * Capability numbers used for design (measured with the real controller, see .scratch/phys-test.ts):
 *   - pure sprint jump reach, flat:   6.8 m at 10.5 m/s, 7.7 m with built-up momentum (12 m/s)
 *   - 1 m up: 5.5 m   |   2 m down: 8.4 m   |   walking jump: 4.0 m
 *   - the automatic ledge grab rescues jumps that fall short of a ledge by up to ~1.5 m
 *   - a 12-14 m gap is impossible without a wall run
 * Design rules: sprint gaps <= 5.6 m (<= 75% of capability), 6+ m run-ups before big jumps, landing roofs
 * >= 12 m deep, nothing lower than 2.4 m except the deliberate slide-unders (underside 1.05 m).
 */
import { Face, SurfaceFlag, type LevelData } from '../types';
import { HEADING_YAW, LevelBuilder, Roof, type LevelInfo, type RoofOpts, type ScatterKind } from './LevelBuilder';

const infoByLevel = new WeakMap<LevelData, LevelInfo>();

/** Construction details (roofs, gaps) of a level made by createLevel(). */
export function getLevelInfo(level: LevelData): LevelInfo | undefined {
  return infoByLevel.get(level);
}

const AC: ScatterKind = { kind: 'acUnit', w: 2.4, h: 1.3, d: 1.6 };
const VENT: ScatterKind = { kind: 'ventStack', w: 1.0, h: 3.0, d: 1.0 };
const CRATE: ScatterKind = { kind: 'crate', w: 1.2, h: 1.0, d: 1.2 };
const SKYLIGHT: ScatterKind = { kind: 'skylight', w: 3.0, h: 0.45, d: 2.0 };
const TANK: ScatterKind = { kind: 'tank', w: 3.0, h: 3.6, d: 3.0 };

const RED_BAND_BELOW = 3.6;
const RED_BAND_ABOVE = 2.4;

/** Yaw that makes a railing prop (local X) run along the roof's heading. */
const alongYaw = (r: Roof): number => Math.atan2(-r.fz, r.fx);

export function createLevel(): LevelData {
  const b = new LevelBuilder();
  b.begin(0, 30, 90, 0);

  /** A roof with side curbs, a red take-off cap on its front edge and scattered clutter. */
  const std = (o: RoofOpts & { cap?: boolean; curbs?: boolean; clutter?: number; lane?: number; kinds?: ScatterKind[]; frontWall?: boolean }): Roof => {
    const r = b.roof(o);
    if (o.curbs !== false) b.parapet(r, ['left', 'right'], { h: 0.28 });
    if (o.cap !== false && !o.exit) {
      const hw = r.width / 2;
      b.edgeCap(r, 'front', { from: hw - 6, to: hw + 6 });
    }
    if (o.frontWall) b.parapet(r, ['front'], { h: 1.1, t: 0.4 });
    const lane = o.lane ?? 6.5;
    b.scatter(r, { count: o.clutter ?? 3, kinds: o.kinds ?? [AC, VENT, SKYLIGHT, CRATE], laneHalf: lane, u0: 2.5, u1: r.len - 2.5 });
    return r;
  };
  const landWp = (r: Roof, u = 4.5, v = 0): void => b.wpAt(r, u, v);
  const takeoffWp = (r: Roof, v = 0, back = 0.6): void => b.wpAt(r, r.len - back, v, 'jump', { radius: 0.7 });

  /* ======================================================================================
   * SECTION 1 - MOVEMENT TUTORIAL (north)
   * Big start roof: run, sprint, vault a red block, slide under a red bar, short 3 m gap.
   * ==================================================================================== */
  b.beginSection(1, 'Movement tutorial');
  const r1a = b.roof({ len: 72, width: 40, name: 'start' });
  b.startSpawn = { x: r1a.x(7, 0), y: r1a.top, z: r1a.z(7, 0), yaw: r1a.yaw };
  b.parapet(r1a, ['back'], { h: 1.1, t: 0.4 });
  b.parapet(r1a, ['left', 'right'], { h: 0.28 });
  b.parapet(r1a, ['front'], { h: 0.28, skip: [[8, 32]] });
  b.edgeCap(r1a, 'front', { from: 12, to: 28 }); // red take-off marker for the 3 m gap

  // Scenery cluster: crane tower and cabinet are neutral (red is reserved for things you can use), the low red
  // ramp-block beside them is a vault / step-up practice obstacle. Orange flags are decoration.
  b.propAt(r1a, 'hut', 6, -15.5, 6, 3.2, 4.5, { solid: true, face: 'right' });
  b.propAt(r1a, 'crane', 43, -16.5, 3.2, 17, 3.2, { solid: true });
  b.propAt(r1a, 'cabinet', 39, -17.4, 1.8, 2.1, 0.9, { solid: true, face: 'right' });
  // (a plain box rather than the sloped 'ramp' prop: collision here is axis-aligned boxes, so what you see is what you hit)
  b.propAt(r1a, 'crate', 39.6, -13.4, 3.4, 1.0, 2.8, { solid: true, red: true, face: 'right' });
  b.propAt(r1a, 'billboard', 24, -18.4, 7.5, 3.8, 0.4, { solid: true, face: 'right' });
  b.propAt(r1a, 'flag', 70.8, -19, 0.3, 4.4, 0.3);
  b.propAt(r1a, 'flag', 70.8, 19, 0.3, 4.4, 0.3);
  b.propAt(r1a, 'lamp', 3, 18, 0.4, 6.0, 0.4);
  b.reserve(r1a, 2, 10, -19, -12);
  b.reserve(r1a, 40, 47, -19, -11);
  b.reserve(r1a, 21, 28, -19.5, -17);
  b.scatter(r1a, { count: 7, kinds: [AC, VENT, SKYLIGHT, CRATE, TANK], laneHalf: 9.5, u0: 14, u1: 66 });
  // a railing along part of the right edge
  b.addProp('railing', r1a.x(34, 19.3), r1a.top, r1a.z(34, 19.3), 24, 1.05, 0.12, alongYaw(r1a), { solid: true });

  // vault block (1.0 m) and slide bar (underside 1.05 m)
  b.vaultBlock(r1a, 36, 0.8, -7.5, 7.5, 1.0);
  b.addBox(r1a.box(52, 52.6, -7, 7, 1.05, 1.6), { top: 'red', side: 'red' }, SurfaceFlag.NO_GRAB);
  for (const v of [-8, 7]) b.addBox(r1a.box(51.85, 52.75, v, v + 1, 0, 3.4), { top: 'white', side: 'concrete', skip: Face.NY }, SurfaceFlag.NO_GRAB);
  b.chevrons(r1a, 44, 50.5, -4, 4, 2.2); // slide cue on the floor
  b.floorBar(r1a, 31, 0.5, -6, 6); // vault cue

  // hints
  // (a hint stays up at least ~1.6 s before the next one may replace it, so the boxes are spaced for a sprinting runner:
  // the next hint appears as soon as the current one has had its time, while the player is still inside its box)
  b.hint('move', 'Move with [W][A][S][D], look with the mouse and hold [SHIFT] to sprint', r1a, 0, 12, 6);
  b.hint('vault', 'Press [E] to vault low obstacles', r1a, 20, 35.2, 4.5);
  // (C is named first: browsers reserve Ctrl+W, so holding W + Ctrl can close the tab on some setups)
  b.hint('slide', 'Press [C] or [CTRL] while running to slide under the bar', r1a, 38, 49.5, 5);
  b.hint('jump', 'Press [SPACE] to jump - hold it for a higher jump', r1a, 54, 68, 5);

  // route
  b.wpAt(r1a, 10, 0, undefined, { note: 'start run' });
  b.wpAt(r1a, 24, 0);
  b.wpAt(r1a, 34.6, 0, 'vault', { radius: 0.5, note: 'vault block' });
  b.wpAt(r1a, 43, 0);
  b.wpAt(r1a, 49.4, 0, 'slide', { radius: 0.5, note: 'slide bar' });
  b.wpAt(r1a, 55.5, 0, 'stand', { radius: 0.7 });
  b.wpAt(r1a, 71.3, 0, 'jump', { radius: 0.7, note: '3 m gap' });

  b.gap(3.0);
  // (28 m long so that section 2 starts well away from the start roof: no diagonal shortcut)
  const r1b = b.roof({ len: 28, width: 26, exit: { side: 'right', at: 20 }, name: 's1end' });
  b.parapet(r1b, ['left'], { h: 0.28 });
  b.parapet(r1b, ['front'], { h: 1.1, t: 0.4 });
  b.parapet(r1b, ['right'], { h: 0.28, skip: [[10, 28]] });
  b.edgeCap(r1b, 'right', { from: 14, to: 26 });
  b.propAt(r1b, 'hut', 23, -9.5, 5, 3.2, 4, { solid: true, face: 'right' });
  b.reserve(r1b, 12, 27, 2, 13); // keep the exit corridor to the east edge clear
  b.scatter(r1b, { count: 2, kinds: [AC, VENT], laneHalf: 7, u0: 2, u1: 24 });
  b.checkpoint(r1b, 6, 'Tutorial complete', { spawnU: 13, spawnV: 4, yaw: HEADING_YAW[1] });
  landWp(r1b, 4.5, 0);
  b.wpAt(r1b, 20, 4);
  b.wpAt(r1b, 20, 12.3, 'jump', { radius: 0.7, note: 'turn east' });

  /* ======================================================================================
   * SECTION 2 - ROOFTOP JUMPS (east)
   * Flat gap, flat gap, a ledge you grab and climb, a big drop, a narrow bridge, a step up.
   * ==================================================================================== */
  b.beginSection(2, 'Rooftop jumps');
  b.gap(4.2);
  const r2a = std({ len: 16, width: 22, name: 's2a', clutter: 2, curbs: true });
  b.hint('gaps', 'Sprint and jump between the rooftops - red markers show the take-off', r2a, 0, 10, 5);
  landWp(r2a, 6, 0);
  takeoffWp(r2a);

  b.gap(5.0);
  const r2b = std({ len: 14, width: 20, name: 's2b', clutter: 2 });
  b.hint('ledge', 'Jump at the high ledge and hold [W] - you grab it and climb up', r2b, 0, 12, 5.5);
  landWp(r2b, 5, 0);
  takeoffWp(r2b);

  b.gap(3.6);
  const r2c = std({ len: 16, width: 20, dy: 1.7, name: 's2c', clutter: 2, glass: true });
  b.edgeCap(r2c, 'back', { from: 4, to: 16 }); // red cap on the ledge you climb
  landWp(r2c, 6, 0);
  takeoffWp(r2c);

  b.gap(5.4);
  const r2d = std({ len: 18, width: 22, dy: -2.5, name: 's2d', clutter: 3 });
  landWp(r2d, 6, 0);
  takeoffWp(r2d);

  b.gap(3.5);
  const bridge = b.bridge({ len: 14, width: 3.0, name: 's2bridge' });
  b.edgeCap(bridge, 'back', { from: 0, to: 3, w: 0.5 });
  b.floorBar(bridge, 1.2, 11.6, -0.12, 0.12); // red guide strip along the deck
  b.hint('bridge', 'Narrow bridge - stay centred and keep sprinting', bridge, 0, 8, 4);
  b.wpAt(bridge, 3, 0);
  b.wpAt(bridge, 13.2, 0, 'jump', { radius: 0.7 });

  b.gap(3.8);
  const r2e = std({ len: 20, width: 22, dy: 1.0, name: 's2e', clutter: 3 });
  landWp(r2e, 6, 0);
  takeoffWp(r2e);

  b.gap(5.0);
  const r2f = b.roof({ len: 28, width: 26, dy: -1.0, name: 's2end', exit: { side: 'right', at: 19 }, glass: true });
  b.parapet(r2f, ['left', 'front'], { h: 0.28 });
  b.parapet(r2f, ['back'], { h: 0.28, skip: [[0, 26]] });
  b.parapet(r2f, ['right'], { h: 0.28, skip: [[12, 26]] });
  b.edgeCap(r2f, 'right', { from: 14, to: 24 });
  b.propAt(r2f, 'hut', 4.5, -10, 5, 3.2, 4, { solid: true, face: 'right' });
  b.reserve(r2f, 12, 26, 0, 13); // exit corridor to the right edge
  b.scatter(r2f, { count: 2, kinds: [AC, TANK], laneHalf: 8, u0: 3, u1: 24 });
  b.checkpoint(r2f, 10, 'Rooftop jumps complete', { spawnU: 17, spawnV: 3, yaw: HEADING_YAW[2] });
  landWp(r2f, 5, 0);
  b.wpAt(r2f, 19, 3);
  b.wpAt(r2f, 19, 12.3, 'jump', { radius: 0.7, note: 'turn south' });

  /* ======================================================================================
   * SECTION 3 - SLIDING CHALLENGE (south)
   * A narrow alley roof full of low ducts. Slide under each one and re-sprint in between.
   * ==================================================================================== */
  b.beginSection(3, 'Sliding challenge');
  b.gap(4.4);
  const r3a = b.roof({ len: 120, width: 14, dy: -1.2, name: 's3alley' });
  b.parapet(r3a, ['left', 'right'], { h: 0.28 });
  b.edgeCap(r3a, 'front', { from: 2, to: 12 });
  // red guide pipes along the alley floor edges
  const zA = (u: number): number => r3a.z(u, 0);
  void zA;
  b.addVisual(r3a.box(1, 118, -6.9, -6.55, 0, 0.12), { top: 'red', side: 'red', skip: Face.NY, cast: false });
  b.addVisual(r3a.box(1, 118, 6.55, 6.9, 0, 0.12), { top: 'red', side: 'red', skip: Face.NY, cast: false });

  const ducts: { u: number; depth: number }[] = [
    { u: 20, depth: 2.0 }, // intro duct
    { u: 38, depth: 1.6 }, // double duct, part 1
    { u: 41.2, depth: 1.6 }, // double duct, part 2 (1.6 m apart: stay low)
    { u: 62, depth: 2.0 }, // after a funnel of AC units
    { u: 80, depth: 7.0 }, // long tunnel duct
    { u: 104, depth: 2.0 }, // last duct before the exit jump
  ];
  // Slide zones: one slide covers each zone (the double duct is one zone).
  const slideZones: { u0: number; u1: number }[] = [
    { u0: 20, u1: 22 },
    { u0: 38, u1: 42.8 },
    { u0: 62, u1: 64 },
    { u0: 80, u1: 87 },
    { u0: 104, u1: 106 },
  ];
  for (const d of ducts) b.duct(r3a, d.u, d.depth, -7, 7, { clear: 1.05, top: 2.7 });
  for (const z of slideZones) b.chevrons(r3a, z.u0 - 8.5, z.u0 - 2.2, -3.2, 3.2, 2.2);
  // funnel of AC units before the 4th duct (lane narrows 14 -> 6 m)
  for (let i = 0; i < 4; i++) {
    const u = 49 + i * 3.1;
    const inset = i * 0.7;
    b.propAt(r3a, 'acUnit', u, -(5.5 - inset), 2.4, 1.3, 1.6, { solid: true, face: 'right' });
    b.propAt(r3a, 'acUnit', u, 5.5 - inset, 2.4, 1.3, 1.6, { solid: true, face: 'left' });
  }
  // clutter along both sides between the ducts (outside the funnel)
  b.reserve(r3a, 47, 62, -7, 7);
  for (const d of ducts) b.reserve(r3a, d.u - 1, d.u + d.depth + 1, -7, 7);
  b.scatter(r3a, { count: 5, kinds: [VENT, AC], laneHalf: 4.6, u0: 6, u1: 112, margin: 0.9 });
  b.propAt(r3a, 'lamp', 8, -6.6, 0.4, 5.0, 0.4);
  b.propAt(r3a, 'lamp', 108, 6.6, 0.4, 5.0, 0.4);
  b.hint('slide3', 'Slide under the red ducts: tap [C] or [CTRL] just before each one and let go to stand', r3a, 2, 14, 6);
  b.hint('momentum', 'Sprint again after every duct - your speed carries the next jump', r3a, 44, 52, 4.5);

  b.wpAt(r3a, 8, 0);
  for (const z of slideZones) {
    b.wpAt(r3a, z.u0 - 2.6, 0, 'slide', { radius: 0.5, note: `slide @${z.u0}` });
    b.wpAt(r3a, z.u1 + 1.6, 0, 'stand', { radius: 0.7 });
  }
  takeoffWp(r3a, 0, 0.6);

  b.gap(4.4);
  const r3b = b.roof({ len: 30, width: 26, name: 's3end', exit: { side: 'right', at: 18 } });
  // (the south edge is the tower that carries the wall run - see below)
  b.parapet(r3b, ['left'], { h: 0.28 });
  b.parapet(r3b, ['right'], { h: 0.28, skip: [[14, 30]] });
  // red take-off lip: only the stretch of the west edge next to the wall, where the wall run actually catches you
  b.edgeCap(r3b, 'right', { from: 25, to: 29.7 });
  b.propAt(r3b, 'hut', 5, -10, 5, 3.2, 4, { solid: true, face: 'right' });
  b.reserve(r3b, 10, 31, -2, 13); // run-up corridor along the tower wall to the west edge
  b.scatter(r3b, { count: 2, kinds: [AC, VENT], laneHalf: 8, u0: 3, u1: 20 });
  // (the respawn is on the wall lane facing west: Space at the edge is all it takes to retry the wall run)
  b.checkpoint(r3b, 20, 'Slide alley complete', { spawnU: 29.1, spawnV: 6.5, yaw: HEADING_YAW[3] });
  landWp(r3b, 5, 0);

  /* ======================================================================================
   * SECTION 4 - WALL RUN (west). A 14 m gap that no jump can cross, with a long red wall on the left.
   * ==================================================================================== */
  b.beginSection(4, 'Wall run');
  const x0 = r3b.minX; // west edge of the take-off roof
  const zS = r3b.maxZ; // its south edge = the face of the tower
  const topT = r3b.top;
  const laneZ = zS - 0.8;
  // approach along the south edge, jump at the west edge
  b.wpAt(r3b, 22, 2);
  b.wp(r3b.x(29.2, 7), topT, laneZ, undefined, { note: 'wall lane' });
  b.wp(x0 + 1.0, topT, laneZ, 'jump', { radius: 0.6, note: 'wall run take-off' });
  b.hint('wall', 'Jump toward the red wall, hold [W] and run along it - press [SPACE] to jump off', r3b, 12, 30, 6.5);

  b.gap(14);
  const L = b.roof({ len: 52, width: 24, dy: -2, name: 's4land' });
  b.parapet(L, ['left'], { h: 0.28, skip: [[0, 3]] });
  b.parapet(L, ['right'], { h: 0.28 });
  // (no curb on the front edge: it is the take-off for the next jump, and a low curb there catches late jumps)
  // the tower: red-banded running face (flagged) + the rest of the same wall (not flagged)
  const towerTop = topT + 32;
  const wallFlag = SurfaceFlag.WALL_RUN | SurfaceFlag.NO_GRAB;
  const wallW = x0 - 16;
  b.building(wallW, x0 + 1.5, zS, zS + 24, towerTop, { side: 'concrete', flags: wallFlag });
  b.building(x0 + 1.5, x0 + 28, zS, zS + 24, towerTop - 8, { side: 'facade', flags: SurfaceFlag.NO_GRAB });
  // red band on the running face (decorative, flush) + end posts
  b.addVisual({ minX: wallW, maxX: x0 + 1.5, minY: topT - RED_BAND_BELOW, maxY: topT + RED_BAND_ABOVE, minZ: zS - 0.06, maxZ: zS }, { top: 'red', side: 'red', cast: false });
  b.addVisual({ minX: wallW - 0.1, maxX: wallW + 0.5, minY: topT - 8, maxY: topT + 9, minZ: zS - 0.1, maxZ: zS }, { top: 'red', side: 'red', cast: false });
  b.addVisual({ minX: x0 + 1.0, maxX: x0 + 1.5, minY: topT - 8, maxY: topT + 9, minZ: zS - 0.1, maxZ: zS }, { top: 'red', side: 'red', cast: false });
  b.pipe('x', (wallW + x0 + 1.5) / 2, topT + 4.2, zS - 0.2, x0 + 1.5 - wallW, 0.13);
  b.pipe('x', (wallW + x0 + 1.5) / 2, topT + 5.0, zS - 0.2, x0 + 1.5 - wallW, 0.13);
  // waypoints along the wall at 0.8 m from the face
  b.wp(x0 - 5, topT, laneZ, undefined, { radius: 1.5, note: 'wall run' });
  b.wp(x0 - 11, topT - 1.5, laneZ, undefined, { radius: 1.5 });
  b.wpAt(L, 8, -11.2, undefined, { note: 'landed on the lower roof' });
  b.checkpoint(L, 14, 'Wall run complete', { spawnU: 16, spawnV: 0, yaw: HEADING_YAW[3] });
  b.scatter(L, { count: 4, kinds: [AC, VENT, TANK, SKYLIGHT], laneHalf: 8, u0: 20, u1: 48 });
  b.propAt(L, 'hut', 30, 9, 5, 3.2, 4, { solid: true, face: 'left' });

  /* ======================================================================================
   * SECTION 5 - PARKOUR COMBINATION (west): jump, vault, jump, wall run on the OTHER side, slide, jump.
   * North edges of L, A, B and C are collinear so the wall-run lane runs straight along the north edge.
   * ==================================================================================== */
  b.beginSection(5, 'Parkour combination');
  b.hint('combo', 'Chain your moves - jump, vault, wall run, slide. Keep your speed up!', L, 17, 28, 6);
  // cross L diagonally from the south lane to the north edge lane
  b.wpAt(L, 24, 2);
  b.wpAt(L, 40, 10.6);
  b.wpAt(L, 51.4, 11.0, 'jump', { radius: 0.7, note: 'S5 first jump' });

  b.gap(5.0);
  const A = std({ len: 18, width: 22, lat: 1, name: 's5A', clutter: 2, cap: false });
  b.edgeCap(A, 'front', { from: 14, to: 22 });
  b.vaultBlock(A, 6.5, 0.5, -11, 11, 1.0); // full-width red barrier right after the landing
  b.floorBar(A, 3.4, 0.5, -11, 11, 'white');
  b.wpAt(A, 4.6, 10.2, 'vault', { radius: 0.5, note: 'vault wall' });
  b.wpAt(A, 17.4, 10.2, 'jump', { radius: 0.7 });

  b.gap(4.6);
  const B = b.roof({ len: 14, width: 20, dy: 1.0, lat: 1, name: 's5B' });
  b.parapet(B, ['left'], { h: 0.28 });
  b.edgeCap(B, 'front', { from: 16, to: 20 }); // red take-off lip beside the wall (the tower is on the right)
  b.hint('wall2', 'Wall run again: jump along the red wall on your RIGHT and hold [W]', B, 0, 12, 5);
  const zN = B.minZ; // north edge z (shared by L, A, B, C)
  const xB = B.minX; // west edge of B
  const topB = B.top;
  const laneN = zN + 0.8;
  b.wpAt(B, 4, 9.2);
  b.wp(xB + 1.0, topB, laneN, 'jump', { radius: 0.6, note: 'wall run #2 take-off' });
  // tower T2 on the RIGHT (north): flagged running face + the rest of the same wall along B
  const wall2W = xB - 14;
  const t2Top = topB + 30;
  b.building(wall2W, xB + 1.5, zN - 24, zN, t2Top, { side: 'concrete', flags: wallFlag });
  b.building(xB + 1.5, xB + 14, zN - 24, zN, t2Top - 10, { side: 'facade', flags: SurfaceFlag.NO_GRAB });
  b.addVisual({ minX: wall2W, maxX: xB + 1.5, minY: topB - RED_BAND_BELOW, maxY: topB + RED_BAND_ABOVE, minZ: zN, maxZ: zN + 0.06 }, { top: 'red', side: 'red', cast: false });
  b.addVisual({ minX: wall2W - 0.1, maxX: wall2W + 0.5, minY: topB - 8, maxY: topB + 9, minZ: zN, maxZ: zN + 0.1 }, { top: 'red', side: 'red', cast: false });
  b.addVisual({ minX: xB + 1.0, maxX: xB + 1.5, minY: topB - 8, maxY: topB + 9, minZ: zN, maxZ: zN + 0.1 }, { top: 'red', side: 'red', cast: false });
  b.pipe('x', (wall2W + xB + 1.5) / 2, topB + 4.0, zN + 0.2, xB + 1.5 - wall2W, 0.13);
  b.wp(xB - 6, topB - 0.8, laneN, undefined, { radius: 1.5, note: 'wall run #2' });

  b.gap(12);
  const C = b.roof({ len: 24, width: 20, dy: -1.5, name: 's5C' });
  b.parapet(C, ['left'], { h: 0.28 });
  b.parapet(C, ['right'], { h: 0.28, skip: [[0, 2]] });
  b.edgeCap(C, 'front', { from: 14, to: 20 });
  b.duct(C, 10, 2.0, -10, 10, { clear: 1.05, top: 2.7 });
  b.chevrons(C, 3.4, 9, -3.5, 3.5, 2.0);
  b.scatter(C, { count: 2, kinds: [AC, VENT], laneHalf: 4, u0: 14, u1: 22 });
  b.wpAt(C, 7.0, 9.2, 'slide', { radius: 0.6, note: 'slide after landing' });
  b.wpAt(C, 13.6, 9.2, 'stand', { radius: 0.7 });
  b.wpAt(C, 23.4, 9.2, 'jump', { radius: 0.7 });

  b.gap(4.6);
  const D = b.roof({ len: 30, width: 24, lat: -2, name: 's5end', exit: { side: 'left', at: 22 } });
  b.parapet(D, ['right'], { h: 0.28 });
  b.parapet(D, ['front'], { h: 1.1, t: 0.4 });
  b.parapet(D, ['left'], { h: 0.28, skip: [[14, 30]] });
  b.edgeCap(D, 'left', { from: 17, to: 27 });
  b.propAt(D, 'hut', 4, 9, 5, 3.2, 4, { solid: true, face: 'left' });
  b.reserve(D, 12, 29, -13, -2); // exit corridor to the left edge
  b.scatter(D, { count: 2, kinds: [AC, VENT], laneHalf: 7, u0: 3, u1: 26 });
  b.checkpoint(D, 10, 'Combination complete', { spawnU: 22, spawnV: -4, yaw: HEADING_YAW[2] });
  landWp(D, 4.5, 7);
  b.wpAt(D, 22, -5);
  b.wpAt(D, 22, -11.3, 'jump', { radius: 0.7, note: 'turn south' });

  /* ======================================================================================
   * SECTION 6 - FINAL SPRINT (south): seven roofs, each lower than the last, ending in a long runway
   * with a huge red gate. Gaps 5.0-5.6 m (<= 75% of capability), run-ups >= 8 m.
   * ==================================================================================== */
  b.beginSection(6, 'Final sprint');
  b.hint('final', 'Sprint to the red gate! Keep your speed up between the jumps', D, 20, 30, 5, -12, -2);
  const finalRoofs: { len: number; width: number; dy: number; gap: number }[] = [
    { len: 16, width: 20, dy: -1.0, gap: 5.0 },
    { len: 14, width: 18, dy: -1.5, gap: 5.2 },
    { len: 13, width: 16, dy: -1.0, gap: 5.4 },
    { len: 14, width: 18, dy: -1.5, gap: 5.4 },
    { len: 12, width: 16, dy: -1.0, gap: 5.5 },
    { len: 14, width: 18, dy: -2.0, gap: 5.6 },
  ];
  finalRoofs.forEach((f, i) => {
    b.gap(f.gap);
    const r = std({ len: f.len, width: f.width, dy: f.dy, name: `s6e${i + 1}`, clutter: 2, lane: 5, glass: i % 3 === 1 });
    b.chevrons(r, 2.5, Math.max(6, r.len - 3.2), -2.8, 2.8, 2.6);
    landWp(r, 4.5, 0);
    takeoffWp(r);
  });
  b.gap(5.5);
  const runway = b.roof({ len: 58, width: 26, dy: -1.0, name: 's6runway' });
  b.parapet(runway, ['left', 'right'], { h: 0.28 });
  b.parapet(runway, ['front'], { h: 1.1, t: 0.5 });
  b.chevrons(runway, 3, 44, -4, 4, 2.8);
  b.finishGate(runway, 48, 14);
  b.floorBar(runway, 47.4, 1.2, -13, 13); // red line under the gate
  b.scatter(runway, { count: 3, kinds: [AC, VENT, TANK], laneHalf: 8, u0: 8, u1: 54 });
  b.propAt(runway, 'flag', 46, -12.3, 0.3, 4.6, 0.3);
  b.propAt(runway, 'flag', 46, 12.3, 0.3, 4.6, 0.3);
  landWp(runway, 5, 0);
  b.wpAt(runway, 30, 0);
  b.wpAt(runway, 53, 0, undefined, { radius: 2.5, note: 'FINISH' });

  /* ----------------------------------------------------------------------------------
   * Landmark towers around the course (glass / white) - tall, 25+ m from any route element.
   * ---------------------------------------------------------------------------------- */
  const tower = (minX: number, maxX: number, minZ: number, maxZ: number, top: number, glass: boolean): void => {
    b.building(minX, maxX, minZ, maxZ, top, { glass, group: 'sL', flags: SurfaceFlag.NO_GRAB });
    b.addVisual({ minX: minX - 0.4, maxX: maxX + 0.4, minZ: minZ - 0.4, maxZ: maxZ + 0.4, minY: top - 1.5, maxY: top + 0.5 }, { top: 'white', side: 'white', group: 'sL' });
  };
  tower(r1a.minX - 62, r1a.minX - 30, r1a.minZ - 6, r1a.minZ + 30, 168, true);
  tower(r1a.maxX + 30, r1a.maxX + 62, r1a.minZ + 4, r1a.minZ + 40, 132, false);
  tower(r3a.maxX + 32, r3a.maxX + 66, r3a.minZ + 20, r3a.minZ + 58, 176, true);
  tower(r3a.minX - 70, r3a.minX - 36, r3a.minZ + 50, r3a.minZ + 86, 150, false);
  tower(runway.minX + 42, runway.maxX + 70, runway.minZ - 10, runway.minZ + 26, 150, true);

  const { level, info } = b.finish('ROOFTOP FLOW', {
    target: [r1a.x(40, -4), r1a.top + 7, r1a.z(40, -4)],
    radius: 58,
    height: 20,
  });
  infoByLevel.set(level, info);
  return level;
}
