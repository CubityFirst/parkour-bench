/**
 * Shared contracts between simulation (DOM-free, runs in Node for tests) and
 * presentation (Three.js / DOM). Coordinates: +Y up, yaw 0 looks toward -Z,
 * positive yaw turns left (Three.js convention), units are metres.
 */

export type Vec3 = [number, number, number];

/** Visual style of a solid box. The collision shape is always the box itself. */
export type BoxKind =
  /** A building mass: facade with window bands on the sides, pale roof on top. */
  | 'tower'
  /** A blue-tinted reflective glass building mass, pale roof on top. */
  | 'glass'
  /** Plain white render (walls, stairs, blocks, bridges). */
  | 'white'
  /** Grey concrete (wall-run slabs' backing, plinths). */
  | 'concrete'
  /** Brushed grey metal (beams, gantries). */
  | 'metal'
  /** Saturated vermilion: "use this" objects (vault blocks, wall-run panels). */
  | 'red'
  /** Rooftop air-conditioning unit: grey casing with louvres and a fan on top. */
  | 'ac'
  /** Low white parapet lip on roof edges. */
  | 'parapet'
  /** Ventilation duct, vermilion, with flange rings. Used for slide-under obstacles. */
  | 'duct';

export interface LevelBox {
  min: Vec3;
  max: Vec3;
  kind: BoxKind;
  /** False for purely visual boxes. Default true. */
  solid?: boolean;
  /** True if the player may wall-run on its vertical faces. */
  wallRun?: boolean;
}

/** Purely visual dressing. Never collides. */
export type Decor =
  | { type: 'pipe'; from: Vec3; to: Vec3; radius: number; color: 'red' | 'grey' }
  /** Red lattice mast with a red cabinet, standing on `pos`. */
  | { type: 'mast'; pos: Vec3; height: number }
  | { type: 'flag'; pos: Vec3; height: number; color: 'red' | 'orange' }
  /** Invented advertising sign. `rotY` 0 faces +Z. `pos` is the panel centre. */
  | { type: 'billboard'; pos: Vec3; width: number; height: number; rotY: number; title: string; subtitle: string; palette: 'orange' | 'blue' | 'red' }
  | { type: 'antenna'; pos: Vec3; height: number }
  | { type: 'waterTank'; pos: Vec3; radius: number; height: number }
  /** Red door frame on a wall. `pos` is the bottom centre, `rotY` 0 faces +Z. */
  | { type: 'door'; pos: Vec3; rotY: number }
  /** Painted vermilion chevron flat on a floor, pointing along `rotY` (0 = -Z). */
  | { type: 'chevron'; pos: Vec3; rotY: number }
  /** Painted vermilion strip flat on a floor. */
  | { type: 'paint'; pos: Vec3; width: number; depth: number }
  /** Dark square floor vent grille. */
  | { type: 'grate'; pos: Vec3; width: number; depth: number }
  /** Small static roof clutter: vent stacks and boxes. */
  | { type: 'vents'; pos: Vec3; count: number; spread: number }
  | { type: 'railing'; from: Vec3; to: Vec3 }
  /** Tall vermilion light beacon marking the finish. */
  | { type: 'beacon'; pos: Vec3; height: number };

/** A vermilion kicker ramp: jumping while over it launches higher. */
export interface Springboard {
  /** Trigger volume on the floor (player feet must be inside). */
  min: Vec3;
  max: Vec3;
  /** Direction of travel used to orient the visual wedge (0 = -Z). */
  rotY: number;
}

/** A taut cable the player can catch and ride from `from` down to `to`. */
export interface Zipline {
  from: Vec3;
  to: Vec3;
}

export interface Checkpoint {
  id: number;
  label: string;
  /** Trigger volume. */
  min: Vec3;
  max: Vec3;
  /** Respawn feet position and facing. */
  spawn: Vec3;
  yaw: number;
}

export interface HintZone {
  min: Vec3;
  max: Vec3;
  text: string;
}

export interface LevelData {
  name: string;
  boxes: LevelBox[];
  decor: Decor[];
  springboards: Springboard[];
  ziplines: Zipline[];
  checkpoints: Checkpoint[];
  hints: HintZone[];
  finish: { min: Vec3; max: Vec3 };
  start: { pos: Vec3; yaw: number };
  /** Falling below this height respawns the player. */
  killY: number;
}

export type MoveMode = 'ground' | 'air' | 'slide' | 'wall' | 'vault' | 'mantle' | 'zip';

/** Simulation state of the player. Presentation code only reads it. */
export interface PlayerState {
  /** Feet position. */
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  yaw: number;
  pitch: number;
  mode: MoveMode;
  /** Current collision height (standing 1.8, low 0.9). */
  height: number;
  /** -1 wall on the left, +1 wall on the right, 0 none. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress through vault or mantle, else 0. */
  moveT: number;
  /** Horizontal speed in m/s. */
  speed: number;
  /** Sideways input, -1..1. */
  strafe: number;
  sprinting: boolean;
}

export type GameEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'step'; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallStart'; side: -1 | 1 }
  | { type: 'wallEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipStart' }
  | { type: 'zipEnd' }
  | { type: 'spring' }
  | { type: 'checkpoint'; label: string; index: number }
  | { type: 'finish'; time: number }
  | { type: 'respawn'; fell: boolean };

/** One fixed step of player intent. `*Pressed` are edges consumed once. */
export interface InputFrame {
  forward: number; // -1..1
  strafe: number; // -1..1, +1 = right
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
}

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2..3. */
  sensitivity: number;
  reduceMotion: boolean;
  /** 0..1 */
  volume: number;
  /** Enter fullscreen on start so Ctrl+W can be captured by the game. */
  fullscreen: boolean;
}
