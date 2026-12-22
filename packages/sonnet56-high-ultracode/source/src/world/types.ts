/**
 * Plain data types that describe a level. Nothing here depends on Three.js or the DOM,
 * so the whole course can be simulated and tested in Node.
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Axis-aligned box. */
export interface Box {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * How a collision solid should look. The mesh builder turns each style into geometry that
 * stays inside the solid's box, so what the player sees always matches what they collide with.
 */
export type SolidStyle =
  | 'tower' // a whole building: facade walls plus a white roof deck on top
  | 'deck' // raised concrete block or platform on a roof
  | 'redDuct' // red ventilation duct (slide gates, low barriers)
  | 'redBlock' // red crate or cabinet meant to be vaulted
  | 'redLedge' // white block with a red lip, meant to be climbed
  | 'wallTower' // tall glass tower with a painted red running band (wall-runnable)
  | 'ac' // air conditioning unit with fan grilles
  | 'hut' // stairwell housing with a red door
  | 'tank' // water tank
  | 'mast' // thin steel post
  | 'rail' // thin roof railing
  | 'pad' // red springboard
  | 'bridge' // narrow steel walkway between buildings
  | 'pylon'; // red lattice mast with an electrical cabinet

export interface Solid extends Box {
  id: number;
  style: SolidStyle;
  /** Collides but is not drawn, because a decor object already shows it. */
  hidden?: boolean;
  /** The player can wall-run along this solid's side faces. */
  runnable?: boolean;
  /** For 'pad': which horizontal direction the ramp climbs toward. */
  facing?: Heading;
}

/** Compass direction on the XZ plane. */
export type Heading = '+x' | '-x' | '+z' | '-z';

/** Visual-only objects. They never collide, so keep them out of the player's path. */
export type Decor =
  | { type: 'arrow'; x: number; y: number; z: number; heading: Heading }
  | { type: 'stripe'; x: number; y: number; z: number; w: number; d: number }
  | { type: 'flag'; x: number; y: number; z: number; height: number }
  | { type: 'crane'; x: number; z: number; baseY: number; height: number }
  | { type: 'billboard'; x: number; y: number; z: number; w: number; h: number; heading: Heading; variant: number }
  | { type: 'pipe'; from: Vec3; to: Vec3; radius: number; red: boolean }
  | { type: 'grate'; x: number; y: number; z: number; w: number; d: number }
  /** Upright board with chevrons pointing toward `heading`. */
  | { type: 'sign'; x: number; y: number; z: number; heading: Heading }
  | { type: 'finishGate'; x: number; y: number; z: number; width: number; heading: Heading };

export interface Zipline {
  /** Upper anchor, where the ride starts. */
  from: Vec3;
  /** Lower anchor, where the rider is released. */
  to: Vec3;
}

export interface Checkpoint {
  id: number;
  name: string;
  /** Standing inside this volume activates the checkpoint. */
  trigger: Box;
  /** Feet position on respawn. */
  spawn: Vec3;
  /** Camera yaw on respawn, radians. 0 looks toward -Z. */
  yaw: number;
}

export interface HintZone {
  id: string;
  zone: Box;
  text: string;
}

export interface LevelData {
  solids: Solid[];
  decor: Decor[];
  ziplines: Zipline[];
  checkpoints: Checkpoint[];
  hints: HintZone[];
  finish: Box;
  start: { pos: Vec3; yaw: number };
  /** Falling below this height (which varies along the course) respawns the player. */
  killHeight: (x: number, z: number) => number;
}
