/**
 * The course, as pure data (no rendering or DOM), so it can be simulated headlessly.
 * The route starts heading -Z, turns to -X for the fifth section, then back to -Z to the finish.
 */
import { vec3, type Vec3 } from '../core/math.ts';
import type { Solid, SolidKind } from './CollisionWorld.ts';

export interface Checkpoint {
  id: number;
  name: string;
  /** respawn feet position and facing */
  spawn: Vec3;
  yaw: number;
  /** trigger volume */
  min: Vec3;
  max: Vec3;
}

export interface Zipline { start: Vec3; end: Vec3; }
export interface Hint { min: Vec3; max: Vec3; text: string; }
/** Non-colliding red guidance paint laid on a surface; yaw points along the route. */
export interface Marker { pos: Vec3; yaw: number; type: 'chevron' | 'edge' | 'flag'; width: number; }

export interface LevelData {
  solids: Solid[];
  checkpoints: Checkpoint[];
  ziplines: Zipline[];
  hints: Hint[];
  markers: Marker[];
  start: { pos: Vec3; yaw: number };
  finish: { min: Vec3; max: Vec3; yaw: number };
  /** falling below (current checkpoint height - fallDepth) respawns */
  fallDepth: number;
}

/** Height of the street far below; buildings extrude down to here. */
export const STREET_Y = -90;

export const YAW_NORTH = 0;            // facing -Z
export const YAW_WEST = Math.PI / 2;   // facing -X

export function buildLevel(): LevelData {
  const solids: Solid[] = [];
  const checkpoints: Checkpoint[] = [];
  const ziplines: Zipline[] = [];
  const hints: Hint[] = [];
  const markers: Marker[] = [];

  const box = (kind: SolidKind, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, red = false): void => {
    solids.push({
      id: solids.length, kind, red,
      min: vec3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
      max: vec3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
    });
  };
  const roof = (x0: number, x1: number, z0: number, z1: number, top: number): void =>
    box('roof', x0, x1, STREET_Y, top, z0, z1);
  const unit = (x: number, z: number, y: number, w = 2, h = 1.6, d = 2): void =>
    box('unit', x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
  /** Duct across a northbound path: slide under it (underside 1.12 m above the roof). */
  const ductZ = (x0: number, x1: number, z: number, y: number): void => {
    box('duct', x0, x1, y + 1.12, y + 2.9, z - 0.7, z + 0.7, true);
    box('post', x0, x0 + 0.3, y, y + 1.12, z - 0.3, z + 0.3);
    box('post', x1 - 0.3, x1, y, y + 1.12, z - 0.3, z + 0.3);
  };
  /** Same, for a westbound path. */
  const ductX = (z0: number, z1: number, x: number, y: number): void => {
    box('duct', x - 0.7, x + 0.7, y + 1.12, y + 2.9, z0, z1, true);
    box('post', x - 0.3, x + 0.3, y, y + 1.12, z0, z0 + 0.3);
    box('post', x - 0.3, x + 0.3, y, y + 1.12, z1 - 0.3, z1);
  };
  const paint = (type: Marker['type'], x: number, y: number, z: number, yaw = YAW_NORTH, width = 3): void => {
    markers.push({ type, pos: vec3(x, y, z), yaw, width });
  };
  const hint = (x0: number, x1: number, z0: number, z1: number, y: number, text: string): void => {
    hints.push({ min: vec3(x0, y - 1, Math.min(z0, z1)), max: vec3(x1, y + 5, Math.max(z0, z1)), text });
  };
  const checkpoint = (name: string, spawn: Vec3, yaw: number, halfX: number, halfZ: number): void => {
    checkpoints.push({
      id: checkpoints.length, name, spawn, yaw,
      min: vec3(spawn.x - halfX, spawn.y - 1, spawn.z - halfZ),
      max: vec3(spawn.x + halfX, spawn.y + 5, spawn.z + halfZ),
    });
  };

  // ── 1. Warm-up roof ────────────────────────────────────────────────────────
  roof(-10, 10, -40, 10, 0);
  checkpoint('Depot Roof', vec3(0, 0, 4), YAW_NORTH, 3, 3);
  box('parapet', -10, -9.6, 0, 0.3, -40, 10);
  box('parapet', 9.6, 10, 0, 0.3, -40, 10);
  box('parapet', -9.6, 9.6, 0, 0.9, 9.6, 10);
  hint(-10, 10, -6, 10, 0, 'WASD to run — hold SHIFT to sprint');
  box('vault', -5, 5, 0, 0.95, -14.5, -14, true);
  unit(-7.3, -14.2, 0, 4.2, 2.4, 2);
  unit(7.3, -14.2, 0, 4.2, 2.4, 2);
  hint(-10, 10, -13, -7, 0, 'Press E to vault the red barrier');
  ductZ(-5, 5, -26, 0);
  unit(-7.3, -26, 0, 4.6, 3.2, 1.4);
  unit(7.3, -26, 0, 4.6, 3.2, 1.4);
  hint(-10, 10, -23, -17, 0, 'Sprint, then C or CTRL to slide under');
  hint(-10, 10, -39, -30, 0, 'SPACE to jump the gap — hold for height');
  paint('chevron', 0, 0, -33, YAW_NORTH);
  paint('edge', 0, 0, -39.6, YAW_NORTH, 6);

  // ── 2. Rooftop jumps ───────────────────────────────────────────────────────
  roof(-7, 7, -58, -43, 0);
  checkpoint('Jump Line', vec3(0, 0, -46), YAW_NORTH, 7, 3);
  paint('edge', 0, 0, -57.6, YAW_NORTH, 6);
  unit(-5, -50, 0);
  roof(-6, 8, -76, -62, 0.8);
  paint('edge', 0, 0.8, -75.6, YAW_NORTH, 6);
  unit(6, -68, 0.8);
  roof(-8, 6, -96, -81.5, -0.5);
  paint('chevron', 0, -0.5, -90, YAW_NORTH);
  unit(-6, -86, -0.5, 2.4, 2, 3);
  unit(4.5, -91, -0.5);
  box('bridge', -0.9, 0.9, -0.9, -0.5, -108, -96, true);
  hint(-8, 6, -95, -88, -0.5, 'Cross the service bridge');

  // ── 3. Duct yard (slides) ──────────────────────────────────────────────────
  roof(-7, 7, -160, -108, -0.5);
  checkpoint('Duct Yard', vec3(0, -0.5, -111), YAW_NORTH, 7, 3);
  box('parapet', -7, -6.6, -0.5, -0.2, -160, -108);
  hint(-7, 7, -117, -110, -0.5, 'Keep your speed — slide the ducts');
  ductZ(-7, 7, -121, -0.5);
  unit(-3.5, -128, -0.5, 3, 1.8, 2);
  ductZ(-7, 7, -135, -0.5);
  unit(3, -141, -0.5, 3, 1.8, 2);
  unit(-5, -144, -0.5, 2, 1.8, 2);
  ductZ(-7, 7, -148, -0.5);
  checkpoint('Long Wall', vec3(-1, -0.5, -153), YAW_NORTH, 6, 2.5);
  paint('chevron', 2.75, -0.5, -154, YAW_NORTH);

  // ── 4. The long wall ───────────────────────────────────────────────────────
  box('wall', 3.6, 4.8, -14, 6.4, -181, -153, true);
  paint('edge', 2.75, -0.5, -159.6, YAW_NORTH, 3);
  hint(-7, 7, -159, -150, -0.5, 'Jump beside the red wall and hold W to run it');
  roof(-10, 3.6, -198, -176, -0.5);
  checkpoint('Far Side', vec3(-1, -0.5, -183), YAW_WEST, 4.6, 7);
  box('parapet', -10, 3.6, -0.5, 0.4, -198, -197.6);
  unit(1.5, -194, -0.5, 3, 2.2, 3);
  paint('chevron', -5, -0.5, -186, YAW_WEST);
  paint('edge', -9.6, -0.5, -186, YAW_WEST, 5);

  // ── 5. Combination (westbound) ─────────────────────────────────────────────
  roof(-38, -14, -195, -177, -0.5);
  box('vault', -24.5, -24, -0.5, 0.45, -190, -181, true);
  unit(-24.2, -193, -0.5, 1.6, 2.4, 6);
  unit(-24.2, -178.5, -0.5, 1.6, 2.4, 3);
  paint('chevron', -31, -0.5, -189.75, YAW_WEST);
  paint('edge', -37.6, -0.5, -189.75, YAW_WEST, 3);
  box('wall', -56, -33, -14, 6.4, -191.8, -190.6, true);
  roof(-80, -53, -196, -177, -0.5);
  ductX(-196, -177, -64, -0.5);
  hint(-60, -54, -192, -178, -0.5, 'Slide, then climb the ledge ahead');
  paint('chevron', -72, -0.5, -186, YAW_WEST);
  roof(-102, -80, -196, -177, 1.4);
  box('vault', -80.4, -80, 1.25, 1.4, -192, -181, true); // red lip on the climb

  // ── 6. Home stretch ────────────────────────────────────────────────────────
  checkpoint('Signal Tower', vec3(-91, 1.4, -182), YAW_NORTH, 10, 5);
  // the whole roof counts: every lane from the climb to the cable must register it
  Object.assign(checkpoints[checkpoints.length - 1]!, { min: vec3(-102, 0.4, -196), max: vec3(-80, 6.4, -177) });
  box('post', -93.7, -93.4, 1.4, 5.1, -193.15, -192.85);
  const zip = { start: vec3(-92, 4.0, -193), end: vec3(-92, 0.35, -233) };
  ziplines.push(zip);
  box('post', -93.7, -93.4, -2, 0.9, -235.6, -235.3);
  paint('chevron', -92, 1.4, -187, YAW_NORTH);
  hint(-97, -87, -195, -184, 1.4, 'Jump into the red cable to ride it down');
  roof(-101, -83, -254, -226, -2);
  checkpoint('Cable Landing', vec3(-92, -2, -236), YAW_NORTH, 9, 5);
  box('spring', -93.5, -90.5, -2, -1.75, -253.8, -250.8, true);
  hint(-101, -83, -248, -238, -2, 'Jump off the red springboard');
  roof(-100, -84, -278, -260.5, -1.4);
  paint('edge', -92, -1.4, -277.6, YAW_NORTH, 6);
  box('vault', -96, -88, -1.4, -0.5, -270.4, -270, true);
  roof(-99, -85, -312, -283, -2.4);
  unit(-96, -295, -2.4, 3, 2, 3);
  unit(-88, -303, -2.4, 3, 2, 3);
  paint('chevron', -92, -2.4, -300, YAW_NORTH);
  paint('edge', -92, -2.4, -311.6, YAW_NORTH, 6);
  roof(-102, -82, -350, -317, -2.8);
  checkpoint('Roofline', vec3(-92, -2.8, -321), YAW_NORTH, 10, 3);
  paint('chevron', -92, -2.8, -336, YAW_NORTH);
  paint('edge', -92, -2.8, -349.6, YAW_NORTH, 6);

  // ── 7. The left wall ───────────────────────────────────────────────────────
  roof(-102, -82, -390, -355, -2.8);
  box('vault', -97, -87, -2.8, -1.85, -366.4, -366, true);
  hint(-102, -82, -365, -357, -2.8, 'Vault, then slide');
  ductZ(-102, -82, -375, -2.8);
  checkpoint('Left Wall', vec3(-91, -2.8, -382), YAW_NORTH, 11, 2.5);
  box('wall', -96, -94.8, -16, 4.1, -411, -383, true);
  paint('chevron', -93.95, -2.8, -384, YAW_NORTH);
  paint('edge', -93.95, -2.8, -389.6, YAW_NORTH, 1.7);
  hint(-102, -82, -389, -380, -2.8, 'Wall on your left: jump beside it and hold W');

  // ── 8. High line (climb, slide, vault) ─────────────────────────────────────
  roof(-102, -80, -432, -406, -2.8);
  checkpoint('High Line', vec3(-91, -2.8, -412), YAW_NORTH, 11, 3);
  paint('chevron', -92, -2.8, -424, YAW_NORTH);
  hint(-102, -80, -431, -421, -2.8, 'Jump at the ledge ahead to climb it');
  roof(-102, -80, -468, -432, -0.9);
  box('vault', -97, -87, -1.05, -0.9, -432.4, -432, true); // red lip on the climb
  checkpoint('Upper Deck', vec3(-92, -0.9, -436), YAW_NORTH, 11, 3);
  ductZ(-102, -80, -446, -0.9);
  box('vault', -97, -87, -0.9, 0.05, -458.4, -458, true);
  hint(-102, -80, -444, -438, -0.9, 'Slide the duct, vault the barrier, jump');
  paint('edge', -92, -0.9, -467.6, YAW_NORTH, 6);
  roof(-101, -83, -502, -473, -1.7);
  checkpoint('Last Leap', vec3(-92, -1.7, -476), YAW_NORTH, 9, 2.5);
  ductZ(-101, -83, -486, -1.7);
  box('spring', -93.5, -90.5, -1.7, -1.45, -501.8, -498.8, true);
  paint('chevron', -92, -1.7, -495, YAW_NORTH);
  hint(-101, -83, -498, -489, -1.7, 'Jump off the red springboard');
  roof(-102, -82, -546, -509, -1.7);
  paint('chevron', -92, -1.7, -522, YAW_NORTH);
  paint('flag', -99, -1.7, -533);
  paint('flag', -85, -1.7, -533);
  paint('flag', -5, 0, -42.5);
  paint('flag', 5.5, 1 - 0.2, -63);
  paint('flag', -9, -0.5, -177);
  paint('flag', -100, -2, -228);

  return {
    solids, checkpoints, ziplines, hints, markers,
    start: { pos: vec3(0, 0, 4), yaw: YAW_NORTH },
    finish: { min: vec3(-102, -3, -541), max: vec3(-82, 9, -534), yaw: YAW_NORTH },
    fallDepth: 12,
  };
}
