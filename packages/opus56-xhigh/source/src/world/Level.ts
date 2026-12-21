import { Vector3 } from 'three';
import { LevelBuilder } from './LevelBuilder.ts';
import type { FacadeLook } from './GeometryBatcher.ts';
import { PAINT as P } from './palette.ts';
import * as prop from './Props.ts';
import type { Checkpoint, Zone } from './Checkpoints.ts';
import type { Zipline } from '../player/ParkourSystem.ts';

/** Headings, as yaw. Yaw 0 looks along -Z ("north" on the course map). */
export const NORTH = 0;
export const EAST = -Math.PI / 2;
export const WEST = Math.PI / 2;
export const SOUTH = Math.PI;

export interface Hint {
  id: string;
  /** Key caps to show, for example ["C"]. */
  keys: string[];
  text: string;
  zone: Zone;
}

export interface Level {
  builder: LevelBuilder;
  checkpoints: Checkpoint[];
  finish: Zone;
  /** Centre and size of the finish gate, for its animation. */
  finishGate: { x: number; y: number; z: number; yaw: number; width: number; height: number };
  hints: Hint[];
  ziplines: Zipline[];
}

/** Window patterns, matching the ids in the facade shader. */
export const STYLE = { ribbon: 0, grid: 1, glass: 2, fins: 3, panel: 4, lattice: 5 } as const;

const look = (style: number, seed: number, tint = 0xeef1f2, accent = 0): FacadeLook => ({ style, seed, tint, accent });
const zone = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Zone => ({ x0, x1, y0, y1, z0, z1 });

/**
 * The course, in running order. Distances were chosen from the numbers in
 * tuning.ts: a plain sprint jump covers about 6.6 m on the level, and every
 * required gap leaves at least a metre in hand without any momentum bonus.
 * tests/route.test.ts runs the whole thing with a scripted runner.
 */
export function buildLevel(): Level {
  const b = new LevelBuilder();
  const checkpoints: Checkpoint[] = [];
  const hints: Hint[] = [];
  const ziplines: Zipline[] = [];

  const checkpoint = (
    name: string, x: number, y: number, z: number, yaw: number, width: number, area: Zone, killY: number,
  ): void => {
    checkpoints.push({ name, spawn: { x, y, z }, yaw, zone: area, killY, gate: { x, y, z, yaw, width } });
    b.at(x, y, z, yaw, () => prop.gateLine(b, width));
  };

  // ======================================================================
  // Section 1: Depot roof. Run, sprint, hop, slide, first gap.
  // ======================================================================
  b.tower({
    x0: -13, x1: 13, z0: -44, z1: 13, top: 0, look: look(STYLE.ribbon, 0.12),
    openings: [{ side: 'n', from: -4.5, to: 4.5 }],
  });
  checkpoints.push({
    name: 'Start', spawn: { x: 0, y: 0, z: 5 }, yaw: NORTH, zone: zone(0, 0, 0, 0, 0, 0), killY: -11,
  });
  hints.push(
    { id: 'move', keys: ['W', 'A', 'S', 'D'], text: 'Move', zone: zone(-13, 13, -1, 3, 2.5, 13) },
    { id: 'sprint', keys: ['SHIFT'], text: 'Hold to sprint', zone: zone(-13, 13, -1, 3, -4.5, 2.5) },
    { id: 'hop', keys: ['SPACE'], text: 'Jump it, or press E to vault', zone: zone(-13, 13, -1, 3, -11.5, -4.5) },
    { id: 'slide', keys: ['C'], text: 'Slide under', zone: zone(-13, 13, -1, 3, -25, -13.5) },
    { id: 'gap', keys: ['SPACE'], text: 'Jump at the red edge', zone: zone(-13, 13, -1, 3, -44, -31) },
  );
  b.at(0, 0, 10, NORTH, () => prop.stairHut(b, 5.4, 4, 2.9, 'red'));
  // First obstacle: a low red duct between two plant units.
  b.at(0, 0, -11.5, 0, () => prop.duct(b, 8.4, 0, 0.82, 0.8, P.red));
  b.at(-6.9, 0, -11.5, 0, () => prop.acUnit(b, 4.6, 1.55, 2.1, 2));
  b.at(6.9, 0, -11.5, 0, () => prop.acUnit(b, 4.6, 1.55, 2.1, 2));
  // The slide: a supply duct that spans the lane at waist height.
  b.at(-9, 0, -25.5, 0, () => prop.plantBlock(b, 7.2, 2.7, 4.6));
  b.at(9, 0, -25.5, 0, () => prop.plantBlock(b, 7.2, 2.7, 4.6));
  b.at(0, 0, -25.5, 0, () => prop.duct(b, 10.8, 1.08, 1.15, 1.5, P.red, { legs: false }));
  b.at(-8.6, 0, -2.2, Math.PI / 2, () => prop.skylight(b, 7, 2.4));
  b.at(9.4, 0, 1.5, Math.PI / 2, () => prop.solarRow(b, 5));
  b.at(7.2, 0, 1.5, Math.PI / 2, () => prop.solarRow(b, 5));
  b.at(-9.4, 0, 8.6, 0, () => prop.waterTank(b, 1.7, 2.8, 1.6));
  b.at(9.8, 0, 9.4, 0, () => prop.mast(b, 11, 1.2, P.white));
  b.at(-10.4, 0, -36.5, 0, () => prop.acUnit(b, 2.6, 1.4, 2, 1));
  b.at(-10.4, 0, -33.6, 0, () => prop.acUnit(b, 2.6, 1.4, 2, 1));
  b.at(9.8, 0, -35, Math.PI / 2, () => prop.skylight(b, 8, 2.6));
  b.at(7.2, 0, -41.8, 0, () => prop.cowl(b));
  b.at(8.2, 0, -41.6, 0, () => prop.cowl(b, 0.6));
  b.at(-12, 0, -16.5, Math.PI / 2, () => prop.pipeRun(b, 9, 0.3, 2, 0.13, P.grey));
  b.at(0, 0, -44, NORTH, () => prop.launchEdge(b, 9));
  b.at(-5.2, 0, -43.2, 0, () => prop.windsock(b));

  // Gap of 4 m.
  b.tower({
    x0: -11, x1: 11, z0: -70, z1: -48, top: -0.6, look: look(STYLE.grid, 0.4, 0xf0f0ec, 0.5),
    openings: [{ side: 's', from: -5, to: 5 }, { side: 'n', from: -4.5, to: 5.5 }],
  });
  checkpoint('First gap', 0, -0.6, -53, NORTH, 8, zone(-11, 11, -1, 6, -57, -48), -14);

  // ======================================================================
  // Section 2: Rooftop jumps. Gap, ledge, long jump off a ramp, footbridge.
  // ======================================================================
  hints.push({ id: 'flow', keys: ['SHIFT', 'SPACE'], text: 'Run off the edge fast, jump late', zone: zone(-11, 11, -2, 3, -70, -58) });
  b.at(-8, -0.6, -61, Math.PI / 2, () => prop.skylight(b, 9, 2.6));
  b.at(8.2, -0.6, -63.5, 0, () => prop.stairHut(b, 4.2, 3.6, 2.8));
  b.at(8.3, -0.6, -55, Math.PI / 2, () => prop.acUnit(b, 3.4, 1.5, 2, 2));
  b.at(0.5, -0.6, -70, NORTH, () => prop.launchEdge(b, 10));
  b.at(6.4, -0.6, -69.2, 0, () => prop.windsock(b));

  // Gap of 5.5 m, slightly down.
  b.tower({
    x0: -9, x1: 13, z0: -96, z1: -75.5, top: -1.4, look: look(STYLE.fins, 0.7),
    openings: [{ side: 's', from: -6, to: 8 }, { side: 'n', from: 0, to: 9 }],
  });
  b.at(-6.4, -1.4, -84, Math.PI / 2, () => prop.acUnit(b, 5.4, 1.7, 2.2, 3));
  b.at(10.4, -1.4, -82, Math.PI / 2, () => prop.pipeRun(b, 11, 0.55, 3, 0.2, P.shade));
  b.at(-6.6, -1.4, -92.6, 0, () => prop.cowl(b, 1, 0.26));
  b.at(-5.2, -1.4, -93.2, 0, () => prop.cowl(b, 0.7, 0.2));
  b.at(11, -1.4, -93, 0, () => prop.aerial(b, 6));
  b.at(4.5, -1.4, -96, NORTH, () => prop.launchEdge(b, 9));
  hints.push({ id: 'ledge', keys: ['W'], text: 'Hold forward to climb a ledge', zone: zone(-9, 13, -2, 5, -99, -84) });

  // Gap of 4.5 m, up 1.9 m: a jump straight at the ledge, caught by the mantle.
  b.tower({
    x0: -5, x1: 19, z0: -122, z1: -100.5, top: 0.5, look: look(STYLE.ribbon, 0.33, 0xf2f3f1, 0.3),
    openings: [{ side: 's', from: 0, to: 9 }, { side: 'n', from: 6, to: 12 }],
  });
  b.at(4.5, 0.5, -100.5, NORTH, () => prop.climbEdge(b, 9));
  b.at(-1.6, 0.5, -113, 0, () => prop.waterTank(b, 1.9, 3, 1.9));
  b.at(15.6, 0.5, -110, Math.PI / 2, () => prop.plantBlock(b, 9, 2.1, 3.6));
  b.at(-1.4, 0.5, -105, 0, () => prop.acUnit(b, 3.4, 1.4, 2, 2));
  b.at(0.4, 0.5, -119.6, 0, () => prop.pipeRun(b, 8, 0.3, 2, 0.13, P.grey));
  // Long jump: a kicker ramp and an 8.5 m gap with a drop.
  b.ramp(P.red, 9, 0.5, -120.2, 2.6, 3.4, 0.72, SOUTH);
  b.at(12.6, 0.5, -121.2, 0, () => prop.windsock(b, 4));
  hints.push({ id: 'ramp', keys: ['SHIFT', 'SPACE'], text: 'Sprint up the ramp, jump at the top', zone: zone(3, 14, 0, 3, -120, -105) });

  b.tower({
    x0: 0, x1: 22, z0: -150, z1: -130.5, top: -2.2, look: look(STYLE.glass, 0.55, 0xdfe8ec),
    openings: [{ side: 's', from: 3, to: 16 }, { side: 'n', from: 9.1, to: 10.9 }],
  });
  b.at(3, -2.2, -141, Math.PI / 2, () => prop.solarRow(b, 7));
  b.at(18.6, -2.2, -138, 0, () => prop.stairHut(b, 4.6, 4.4, 3));
  b.at(18.4, -2.2, -146.2, 0, () => prop.acUnit(b, 4, 1.6, 2.2, 2));
  // Footbridge, 16 m.
  b.at(10, -2.2, -158, 0, () => prop.gantry(b, 16.1, 1.8));

  // ======================================================================
  // Section 3: Ventilation works. Three slides, eastbound.
  // ======================================================================
  b.tower({
    x0: 4, x1: 70, z0: -190, z1: -166, top: -2.2, look: look(STYLE.ribbon, 0.85, 0xeff1f0, 0.6),
    openings: [{ side: 's', from: 9.1, to: 10.9 }, { side: 'e', from: -183, to: -173 }],
  });
  checkpoint('Vent works', 14, -2.2, -178, EAST, 8, zone(4, 18, -3, 5, -190, -166), -16);
  hints.push({ id: 'vents', keys: ['C'], text: 'Slide, stand, sprint, repeat', zone: zone(12, 26, -3, 2, -190, -166) });
  b.at(8, -2.2, -186, 0, () => prop.waterTank(b, 1.7, 2.8, 1.6));
  b.at(17, -2.2, -169.3, 0, () => prop.acUnit(b, 5, 1.6, 2.4, 3));
  // Banks of plant leave an 8 m lane down the middle.
  const bank = (x: number, length: number, h: number): void => {
    b.at(x, -2.2, -186.1, 0, () => prop.plantBlock(b, length, h, 7));
    b.at(x, -2.2, -169.9, 0, () => prop.plantBlock(b, length, h, 7));
  };
  bank(27, 3.2, 2.5);
  b.at(27, -2.2, -178, Math.PI / 2, () => prop.duct(b, 9.4, 1.08, 1.2, 1.6, P.red, { legs: false }));
  bank(41, 5.4, 2.9);
  b.at(41, -2.2, -178, Math.PI / 2, () => {
    // A deep plenum: white, with red lips on the way in and out.
    b.at(0, 1.12, 0, 0, () => {
      b.solid(0, 0.8, 0, 9.4, 1.6, 3.6, { surface: 'metal', wallRun: false });
      b.batch.box('wall', P.white, 0, 0.8, 0, 9.4, 1.6, 3.6, 0.05);
      for (const s of [-1, 1]) {
        b.box(P.red, 0, 0.12, s * 1.82, 9.2, 0.26, 0.08, 0.02);
        for (let i = 0; i < 4; i++) b.box(P.shade, -3.45 + i * 2.3, 0.92, s * 1.81, 1.9, 0.9, 0.05, 0.015);
      }
    });
  });
  bank(55, 3.2, 2.3);
  b.at(55, -2.2, -178, Math.PI / 2, () => prop.pipeRun(b, 9.4, 1.38, 4, 0.27, P.red));
  b.at(33.8, -2.2, -187.2, 0, () => prop.cowl(b, 1.1, 0.3));
  b.at(35.4, -2.2, -187.2, 0, () => prop.cowl(b, 0.8, 0.22));
  b.at(48, -2.2, -168.6, 0, () => prop.skylight(b, 7, 2.4));
  b.at(48.4, -2.2, -186.8, 0, () => prop.solarRow(b, 4));
  b.at(64, -2.2, -169.6, 0, () => prop.stairHut(b, 5, 4, 2.9));
  b.at(64.5, -2.2, -187, 0, () => prop.mast(b, 13, 1.4, P.white));
  b.at(70, -2.2, -178, EAST, () => prop.launchEdge(b, 10));
  b.at(69.2, -2.2, -172, 0, () => prop.windsock(b));

  // ======================================================================
  // Section 4: Wall run. A 15.5 m gap with a red wall beside it.
  // ======================================================================
  b.tower({
    x0: 75, x1: 94, z0: -190, z1: -166, top: -2.8, look: look(STYLE.grid, 0.22, 0xf1f2f0),
    openings: [{ side: 'w', from: -183, to: -173 }, { side: 'e', from: -190, to: -183.5 }],
  });
  checkpoint('Red wall', 79, -2.8, -180, EAST, 9, zone(75, 83, -4, 5, -190, -166), -17);
  b.at(82, -2.8, -169.6, 0, () => prop.acUnit(b, 5.4, 1.7, 2.4, 3));
  b.at(90.4, -2.8, -172, Math.PI / 2, () => prop.skylight(b, 8, 2.6));
  b.at(90.6, -2.8, -180.4, Math.PI / 2, () => prop.railing(b, 5));
  // The neighbour whose south face carries the wall.
  b.tower({
    x0: 87, x1: 114, z0: -216, z1: -190.3, top: 9, look: look(STYLE.panel, 0.62, 0xeceff0),
  });
  b.at(101.2, 0, -190.28, 0, () => prop.wallPanels(b, 18.4, -3.5, 5.2));
  b.at(94, -2.8, -186.8, EAST, () => prop.launchEdge(b, 6.2));
  hints.push({ id: 'wall', keys: ['W', 'SPACE'], text: 'Jump along the red wall, jump again to kick off', zone: zone(80, 100, -5, 6, -190, -166) });
  b.at(100, 9, -203, 0, () => prop.billboard(b, 2, 14, 6, 1.6));
  b.at(109, 9, -196, 0, () => prop.acUnit(b, 4, 1.7, 2.2, 2));

  b.tower({
    x0: 109.5, x1: 134, z0: -190, z1: -167, top: -2.8, look: look(STYLE.ribbon, 0.5, 0xeef1f1, 0.4),
    openings: [{ side: 'w', from: -190, to: -180 }, { side: 'n', from: 114.2, to: 133.6 }],
  });
  b.tower({
    x0: 114.2, x1: 134, z0: -208, z1: -190, top: -2.8, look: look(STYLE.ribbon, 0.5, 0xeef1f1, 0.4),
    openings: [{ side: 's', from: 114.2, to: 133.6 }, { side: 'n', from: 118, to: 130 }],
  });
  checkpoint('Crosswind', 118.5, -2.8, -184.5, NORTH, 7, zone(110, 134, -4, 5, -196, -167), -17);
  b.at(129.6, -2.8, -172.4, 0, () => prop.stairHut(b, 5, 4.4, 3));
  b.at(117.5, -2.8, -171.4, 0, () => prop.waterTank(b, 1.7, 3, 1.8));
  b.at(131, -2.8, -184, Math.PI / 2, () => prop.acUnit(b, 5.2, 1.6, 2.2, 3));
  b.at(131.3, -2.8, -197, Math.PI / 2, () => prop.solarRow(b, 5));
  b.at(124, -2.8, -208, NORTH, () => prop.launchEdge(b, 12));
  b.at(117.2, -2.8, -207.2, 0, () => prop.windsock(b));

  // ======================================================================
  // Section 5: Combination. Jump, vault, vault, wall run, slide, climb, cable.
  // ======================================================================
  b.tower({
    x0: 114, x1: 130.9, z0: -240, z1: -213.5, top: -2.2, look: look(STYLE.fins, 0.15),
    openings: [{ side: 's', from: 117, to: 130 }, { side: 'n', from: 124.6, to: 130.5 }, { side: 'e', from: -240, to: -232 }],
  });
  hints.push({ id: 'vault', keys: ['E'], text: 'Vault', zone: zone(114, 131, -4, 2, -232.5, -214) });
  b.at(122.5, -2.2, -221.5, 0, () => {
    // Red crash barrier.
    b.solid(0, 0.55, 0, 9.4, 1.1, 0.42, { surface: 'metal', wallRun: false });
    b.box(P.red, 0, 0.82, 0, 9.4, 0.5, 0.4, 0.05);
    b.box(P.white, 0, 0.32, 0, 9.2, 0.14, 0.24, 0.03);
    for (let i = 0; i < 6; i++) b.box(P.slate, -4.4 + i * 1.76, 0.4, 0, 0.14, 0.8, 0.3, 0.02);
  });
  b.at(115.9, -2.2, -221.5, 0, () => prop.plantBlock(b, 3.4, 1.9, 2.6));
  b.at(129, -2.2, -221.5, 0, () => prop.plantBlock(b, 3.2, 1.9, 2.6));
  b.at(124.6, -2.2, -231, 0, () => prop.duct(b, 10.4, 0, 0.95, 1.1, P.red));
  b.at(116.7, -2.2, -231, 0, () => prop.acUnit(b, 4.6, 1.6, 2.2, 2));
  b.at(116.2, -2.2, -237, 0, () => prop.cowl(b, 0.9, 0.26));
  b.at(127.4, -2.2, -240, NORTH, () => prop.launchEdge(b, 6));
  // The wall-run neighbour, sunlit, on the right.
  b.tower({ x0: 131.2, x1: 152, z0: -264, z1: -234, top: 8, look: look(STYLE.panel, 0.28, 0xeceff0) });
  b.at(131.18, 0, -248, Math.PI / 2, () => prop.wallPanels(b, 17, -2.9, 5.2));
  b.at(141, 8, -248, -0.5, () => prop.billboard(b, 4, 12, 5.4, 1.4));
  hints.push({ id: 'wall2', keys: ['W', 'SPACE'], text: 'Wall on the right', zone: zone(120, 131, -4, 6, -246, -233) });

  b.tower({
    x0: 112, x1: 130.9, z0: -282, z1: -253.5, top: -3, look: look(STYLE.grid, 0.9, 0xf0f1ee, 0.5),
    openings: [{ side: 's', from: 118, to: 130.5 }, { side: 'n', from: 115, to: 127 }],
  });
  b.at(114.6, -3, -266.5, 0, () => prop.plantBlock(b, 4.6, 2.5, 4));
  b.at(128.5, -3, -266.5, 0, () => prop.plantBlock(b, 4.2, 2.5, 4));
  b.at(121.6, -3, -266.5, 0, () => prop.duct(b, 9.6, 1.08, 1.2, 1.5, P.red, { legs: false }));
  b.at(115, -3, -257.5, 0, () => prop.skylight(b, 4.4, 2.2));
  b.at(128.2, -3, -275.6, Math.PI / 2, () => prop.acUnit(b, 4.8, 1.6, 2.2, 3));
  b.at(121, -3, -282, NORTH, () => prop.launchEdge(b, 12));
  b.at(114.2, -3, -281.2, 0, () => prop.windsock(b));

  // Up 2 m, then two more red-edged steps to the cable.
  b.tower({
    x0: 108, x1: 134, z0: -314, z1: -287, top: -1, look: look(STYLE.ribbon, 0.66, 0xf1f2f1, 0.3),
    openings: [{ side: 's', from: 114, to: 128 }, { side: 'n', from: 116, to: 128 }],
  });
  b.at(121, -1, -287, NORTH, () => prop.climbEdge(b, 14));
  checkpoint('High wire', 121, -1, -291.5, NORTH, 9, zone(108, 134, -2, 8, -314, -287), -15);
  b.at(122, -1, -306, 0, () => {
    // Two-tier plant tower. The steps are 2.1 m, one mantle each.
    b.solid(0, 1.05, 3, 9, 2.1, 5);
    b.batch.box('wall', P.plaster, 0, 1.05, 3, 9, 2.1, 5, 0.05);
    b.solid(0, 2.1, -4, 9, 4.2, 9);
    b.batch.box('wall', P.plaster, 0, 2.1, -4, 9, 4.2, 9, 0.05);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) b.box(P.shade, s * 4.51, 2, 0.1 - i * 2.2, 0.05, 3, 1.8, 0.015);
    }
    b.at(0, 2.1, 5.5, NORTH, () => prop.climbEdge(b, 9));
    b.at(0, 4.2, 0.5, NORTH, () => prop.climbEdge(b, 9));
    b.at(4.35, 4.2, -4, Math.PI / 2, () => prop.railing(b, 8.6));
    b.at(-4.35, 4.2, -4, Math.PI / 2, () => prop.railing(b, 8.6));
    b.at(0, 4.2, -8.5, NORTH, () => prop.launchEdge(b, 6));
  });
  b.at(111.8, -1, -300, Math.PI / 2, () => prop.acUnit(b, 6, 1.7, 2.4, 3));
  b.at(130.8, -1, -297, 0, () => prop.stairHut(b, 4.4, 4, 2.9));
  b.at(112, -1, -309.5, 0, () => prop.mast(b, 16, 1.6, P.white));

  const wireTop = new Vector3(123.8, 6.75, -311.4);
  const wireEnd = new Vector3(86, -11.7, -384.5);
  const wireYaw = Math.atan2(wireTop.x - wireEnd.x, wireTop.z - wireEnd.z);
  ziplines.push({ a: wireTop, b: wireEnd, sag: 1.6 });
  b.at(wireTop.x, 3.2, wireTop.z, wireYaw, () => prop.cableMast(b, wireTop.y - 3.2 + 0.12));
  prop.cable(b, wireTop, wireEnd, 1.6, 0.02, P.red);
  hints.push({ id: 'zip', keys: ['SPACE'], text: 'Leap for the red cable', zone: zone(116, 128, 2.6, 8, -315, -305) });

  // ======================================================================
  // Section 6: Final sprint, westbound and downhill.
  // ======================================================================
  b.tower({
    x0: 64, x1: 99, z0: -408, z1: -376, top: -15, look: look(STYLE.glass, 0.18, 0xe4ebee),
    openings: [{ side: 'w', from: -398, to: -386 }],
  });
  b.at(wireEnd.x, -15, wireEnd.z, wireYaw + Math.PI, () => prop.cableMast(b, wireEnd.y + 15 + 0.12));
  checkpoint('Home straight', 85, -15, -392, WEST, 12, zone(70, 99, -16, -8, -400, -379), -29);
  b.at(94.6, -15, -382.5, 0, () => prop.stairHut(b, 5, 4.4, 3));
  b.at(94, -15, -402, 0, () => prop.waterTank(b, 1.8, 3, 1.8));
  b.at(78, -15, -404.6, 0, () => prop.acUnit(b, 6, 1.7, 2.4, 3));
  b.at(70, -15, -380.4, 0, () => prop.solarRow(b, 5));
  b.at(64, -15, -392, WEST, () => prop.launchEdge(b, 12));
  b.at(64.8, -15, -385.2, 0, () => prop.windsock(b));
  hints.push({ id: 'final', keys: ['SHIFT'], text: 'Flat out to the red gate', zone: zone(64, 92, -16, -8, -400, -383) });

  // Gap of 5.5 m.
  b.tower({
    x0: 36, x1: 58.5, z0: -406, z1: -380, top: -15.8, look: look(STYLE.fins, 0.42),
    openings: [{ side: 'e', from: -399, to: -385 }, { side: 'w', from: -395, to: -389 }],
  });
  b.at(49.5, -15.8, -392, Math.PI / 2, () => prop.duct(b, 11, 0, 0.8, 0.8, P.red));
  b.at(49.5, -15.8, -402, Math.PI / 2, () => prop.acUnit(b, 6, 1.6, 2.4, 3));
  b.at(49.5, -15.8, -383.4, Math.PI / 2, () => prop.acUnit(b, 4.6, 1.6, 2.4, 2));
  b.at(39.6, -15.8, -383.6, 0, () => prop.skylight(b, 4, 2.2));
  b.at(40, -15.8, -402.6, 0, () => prop.cowl(b, 1, 0.28));
  b.ramp(P.red, 37.8, -15.8, -392, 3.2, 3.4, 0.72, WEST + Math.PI);
  b.at(36.8, -15.8, -387.4, 0, () => prop.windsock(b, 4));

  // Ramp gap of 8.5 m, 2 m down.
  b.tower({
    x0: 5, x1: 27.5, z0: -406, z1: -378, top: -17.8, look: look(STYLE.ribbon, 0.77, 0xf0f2f1, 0.5),
    openings: [{ side: 'e', from: -400, to: -384 }, { side: 'w', from: -398, to: -386 }],
  });
  b.at(20, -17.8, -381.6, 0, () => prop.stairHut(b, 5, 4, 2.9));
  b.at(17, -17.8, -402.4, 0, () => prop.waterTank(b, 1.7, 2.8, 1.7));
  b.at(9, -17.8, -402.6, 0, () => prop.acUnit(b, 4, 1.6, 2.2, 2));
  b.at(5, -17.8, -392, WEST, () => prop.launchEdge(b, 12));
  b.at(5.8, -17.8, -385.4, 0, () => prop.windsock(b));

  // Gap of 6 m.
  b.tower({
    x0: -20, x1: -1, z0: -405, z1: -379, top: -18.6, look: look(STYLE.grid, 0.05, 0xf1f1ee, 0.6),
    openings: [{ side: 'e', from: -399, to: -385 }, { side: 'w', from: -398, to: -386 }],
  });
  b.at(-10, -18.6, -382.4, 0, () => prop.solarRow(b, 6));
  b.at(-8, -18.6, -402, 0, () => prop.skylight(b, 9, 2.4));
  b.at(-20, -18.6, -392, WEST, () => prop.launchEdge(b, 12));
  b.at(-19.2, -18.6, -385.4, 0, () => prop.windsock(b));

  // Gap of 6.5 m to the finish roof.
  b.tower({
    x0: -68, x1: -26.5, z0: -410, z1: -374, top: -20.2, look: look(STYLE.glass, 0.95, 0xe6edf0),
    openings: [{ side: 'e', from: -400, to: -384 }],
  });
  const gate = { x: -45, y: -20.2, z: -392, yaw: WEST, width: 11, height: 7.4 };
  b.at(gate.x, gate.y, gate.z, gate.yaw, () => {
    // Red lane, then a tall portal.
    b.box(P.red, 0, 0.008, 8, 4.4, 0.016, 13, 0);
    for (const s of [-1, 1]) {
      b.box(P.red, s * (gate.width / 2), gate.height / 2, 0, 1.1, gate.height, 1.1, 0.06);
      b.solid(s * (gate.width / 2), gate.height / 2, 0, 1.1, gate.height, 1.1, { mantle: false, vault: false, wallRun: false });
      b.box(P.white, s * (gate.width / 2), 0.2, 0, 1.7, 0.4, 1.7, 0.05);
    }
    b.box(P.red, 0, gate.height + 0.3, 0, gate.width + 2.6, 1.2, 1.1, 0.06);
    const p = b.locate(0, gate.height + 0.3, 0.57);
    b.signs.push({ poster: 7, x: p.x, y: p.y, z: p.z, yaw: p.yaw, width: gate.width - 1, height: 0.95 });
  });
  b.at(-61, -20.2, -402.5, 0, () => prop.mast(b, 34, 2.8, P.red));
  b.at(-58, -20.2, -380, 0, () => prop.stairHut(b, 6, 4.6, 3, 'red'));
  b.at(-33, -20.2, -405.4, 0, () => prop.acUnit(b, 6, 1.7, 2.4, 3));
  b.at(-33, -20.2, -378.2, 0, () => prop.acUnit(b, 6, 1.7, 2.4, 3));

  return {
    builder: b,
    checkpoints,
    finish: zone(-60, -45, -21, -8, -398, -386),
    finishGate: gate,
    hints,
    ziplines,
  };
}
