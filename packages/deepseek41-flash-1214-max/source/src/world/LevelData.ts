export interface RoofDef {
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
  section: number;
}

export interface SectionDef {
  number: number;
  name: string;
  tagline: string;
}

export interface CheckpointDef {
  index: number; // 1..4
  title: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  respawnX: number;
  respawnY: number;
  respawnZ: number;
  respawnYaw: number;
}

export interface HintZone {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  text: string;
}

export const START_POSITION = { x: 0, y: 60, z: 8, yaw: 0 };
export const FINISH_LINE_Z = -262.3;
export const FINISH_ROOF_ID = 'finish';
export const FALL_RESPAWN_Y = 40;

/**
 * The playable rooftop chain. The route travels toward -Z, starting at Z = +8
 * and ending at the finish arch on the last roof.
 */
export const ROOFS: RoofDef[] = [
  { id: 'start', x0: -8, x1: 8, z0: -14, z1: 14, top: 60.0, section: 1 },
  { id: 's2a', x0: -6, x1: 6, z0: -29.0, z1: -17.0, top: 59.2, section: 2 },
  { id: 's2b', x0: -2, x1: 10, z0: -42.5, z1: -33.4, top: 59.6, section: 2 },
  { id: 's2c', x0: -6, x1: 6, z0: -57.0, z1: -47.3, top: 60.0, section: 2 },
  { id: 's2d', x0: -3, x1: 9, z0: -71.5, z1: -62.2, top: 59.4, section: 2 },
  { id: 's3', x0: -7, x1: 7, z0: -104.5, z1: -74.3, top: 59.4, section: 3 },
  { id: 's4a', x0: -7, x1: 2.4, z0: -115.5, z1: -107.5, top: 59.4, section: 4 },
  { id: 's4b', x0: -6.5, x1: 2.4, z0: -143.5, z1: -130.0, top: 58.6, section: 4 },
  { id: 's5a', x0: -5, x1: 5, z0: -159.2, z1: -146.7, top: 58.4, section: 5 },
  { id: 's5b', x0: -4.4, x1: 4.8, z0: -169.9, z1: -163.4, top: 58.6, section: 5 },
  { id: 's5c', x0: -5.2, x1: 5.2, z0: -201.2, z1: -180.9, top: 58.6, section: 5 },
  { id: 'f1', x0: -3, x1: 5, z0: -216.4, z1: -204.4, top: 58.2, section: 6 },
  { id: 'f2', x0: -5, x1: 3, z0: -233.2, z1: -220.7, top: 57.6, section: 6 },
  { id: 'f3', x0: -3, x1: 5, z0: -250.7, z1: -237.7, top: 57.0, section: 6 },
  { id: 'finish', x0: -4, x1: 10, z0: -270.0, z1: -254.9, top: 56.4, section: 6 },
];

export const ROOF_BY_ID: Record<string, RoofDef> = Object.fromEntries(ROOFS.map((roof) => [roof.id, roof]));

export const SECTIONS: SectionDef[] = [
  { number: 1, name: 'FIRST STEPS', tagline: 'Find your stride on the sunlit roof.' },
  { number: 2, name: 'SKYLINE JUMPS', tagline: 'Trust your momentum across the skyline.' },
  { number: 3, name: 'LOW PROFILE', tagline: 'Stay low, stay fast.' },
  { number: 4, name: 'VERTICAL', tagline: 'Gravity is a suggestion.' },
  { number: 5, name: 'FLOW STATE', tagline: 'Vault. Wall. Slide. Repeat.' },
  { number: 6, name: 'FINAL SPRINT', tagline: 'Everything you have, all the way to the arch.' },
];

export const SECTION_BY_NUMBER: Record<number, SectionDef> = Object.fromEntries(
  SECTIONS.map((section) => [section.number, section]),
);

export const CHECKPOINTS: CheckpointDef[] = [
  {
    index: 1,
    title: 'SKYLINE JUMPS CLEAR',
    x: 3.0,
    y: 59.4,
    z: -66.8,
    radius: 3.2,
    respawnX: 3.0,
    respawnY: 59.4,
    respawnZ: -66.8,
    respawnYaw: 0,
  },
  {
    index: 2,
    title: 'LOW PROFILE CLEAR',
    x: 0.0,
    y: 59.4,
    z: -110.3,
    radius: 3.4,
    respawnX: 0.0,
    respawnY: 59.4,
    respawnZ: -110.3,
    respawnYaw: 0,
  },
  {
    index: 3,
    title: 'VERTICAL CLEAR',
    x: 0.0,
    y: 58.6,
    z: -139.2,
    radius: 3.2,
    respawnX: 0.0,
    respawnY: 58.6,
    respawnZ: -139.2,
    respawnYaw: 0,
  },
  {
    index: 4,
    title: 'FLOW STATE CLEAR',
    x: -1.0,
    y: 58.6,
    z: -196.6,
    radius: 3.6,
    respawnX: -1.0,
    respawnY: 58.6,
    respawnZ: -196.6,
    respawnYaw: 0,
  },
];

export const HINT_ZONES: HintZone[] = [
  // Section 1 — start roof
  { x0: -8, x1: 8, z0: 4.9, z1: 14, text: 'WASD move  ·  SHIFT sprint  ·  Mouse look' },
  { x0: -8, x1: 8, z0: 1.2, z1: 4.9, text: 'Press C or CTRL to slide under the red duct' },
  { x0: -8, x1: 8, z0: -3.5, z1: 1.2, text: 'Press E to vault the red barrier — or jump it' },
  { x0: -8, x1: 8, z0: -14, z1: -6.5, text: 'Hold SHIFT + SPACE to clear the gap ahead' },

  // Section 2 — rooftop jumps
  { x0: -6, x1: 6, z0: -29, z1: -17, text: 'Jump at the red edge — momentum carries across' },
  { x0: -2, x1: 10, z0: -42.5, z1: -33.4, text: 'Keep SHIFT held — chain your jumps at each red edge' },

  // Section 3 — low vents
  { x0: -7, x1: 7, z0: -104.5, z1: -74.3, text: 'Slide under the red ducts with C or CTRL' },

  // Section 4 — wall run
  { x0: -7, x1: 2.4, z0: -111.8, z1: -107.5, text: 'Stay right — the red wall is your runway' },
  { x0: -7, x1: 2.4, z0: -115.5, z1: -111.8, text: 'Jump beside the red wall and keep W held' },

  // Section 5 — flow state
  { x0: -5, x1: 5, z0: -159.2, z1: -146.7, text: 'Sprint, vault the red barrier with E, keep your speed' },
  { x0: -4.4, x1: 4.8, z0: -169.9, z1: -163.4, text: 'Jump onto the LEFT red wall — press SPACE to leap off' },
  { x0: -5.2, x1: 5.2, z0: -191.5, z1: -185.2, text: 'Slide under the red duct with C or CTRL' },

  // Section 6 — final sprint
  { x0: -3, x1: 5, z0: -216.4, z1: -204.4, text: 'Final sprint — jump on every red edge' },
  { x0: -5, x1: 3, z0: -233.2, z1: -220.7, text: 'Keep your rhythm — the red arch is close' },
  { x0: -3, x1: 5, z0: -250.7, z1: -237.7, text: 'Chase the red finish arch!' },
];

/** Overhead ducts that force a slide. */
export interface DuctDef {
  id: string;
  x0: number;
  x1: number;
  zCenter: number;
  depth: number;
  clearance: number;
  thickness: number;
  roofTop: number;
  label: string;
}

export const DUCTS: DuctDef[] = [
  { id: 'duct-s1', x0: -2.6, x1: 2.6, zCenter: 2.4, depth: 2.8, clearance: 1.12, thickness: 1.25, roofTop: 60.0, label: 'LOW CLEARANCE' },
  { id: 'duct-s3-1', x0: -2.25, x1: 6.25, zCenter: -81.2, depth: 2.6, clearance: 1.12, thickness: 1.25, roofTop: 59.4, label: 'DUCT 01' },
  { id: 'duct-s3-2', x0: -2.25, x1: 6.25, zCenter: -89.0, depth: 2.6, clearance: 1.12, thickness: 1.25, roofTop: 59.4, label: 'DUCT 02' },
  { id: 'duct-s3-3', x0: -2.25, x1: 6.25, zCenter: -95.6, depth: 2.6, clearance: 1.12, thickness: 1.25, roofTop: 59.4, label: 'DUCT 03' },
  { id: 'duct-s5c', x0: -4.2, x1: 4.2, zCenter: -190.8, depth: 2.6, clearance: 1.12, thickness: 1.25, roofTop: 58.6, label: 'LOW CLEARANCE' },
];

export interface BarrierDef {
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  roofTop: number;
  height: number;
  label: string;
}

export const BARRIERS: BarrierDef[] = [
  { id: 'barrier-s1', x0: -1.8, x1: 1.8, z0: -4.4, z1: -3.6, roofTop: 60.0, height: 1.0, label: 'VAULT' },
  { id: 'barrier-s5a', x0: -2.0, x1: 2.0, z0: -153.8, z1: -153.0, roofTop: 58.4, height: 1.05, label: 'VAULT' },
];

export interface WallRunDef {
  id: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  /** Which side of the wall the player runs on. */
  runSide: 'left' | 'right';
}

export const WALL_RUN_WALLS: WallRunDef[] = [
  { id: 'wall-run-right', x0: 2.4, x1: 3.2, y0: 51, y1: 67, z0: -134.0, z1: -114.5, runSide: 'right' },
  { id: 'wall-run-left', x0: -5.2, x1: -4.4, y0: 51, y1: 65.5, z0: -183.0, z1: -168.8, runSide: 'left' },
];
