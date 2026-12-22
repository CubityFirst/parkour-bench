/**
 * Pure data description of a course. The simulation reads the collision parts, the renderer
 * turns the same data into meshes, so what you see is what you collide with.
 * Units are metres, +Y is up, yaw 0 looks toward -Z.
 */

export type Vec3Tuple = [number, number, number];

/** Visual treatment of a solid box. The renderer must keep its mesh inside the box bounds. */
export type BoxStyle =
  /** Whole building: facade shader on the sides, roofing on the top face. */
  | 'tower-white'
  | 'tower-glass'
  | 'tower-stone'
  /** Plain materials. */
  | 'white'
  | 'concrete'
  | 'dark'
  | 'red'
  /** Rooftop machinery, drawn as detailed props that fill the box. */
  | 'ac'
  | 'tank'
  | 'stairwell'
  | 'skylight'
  /** Elevated ventilation run you slide under (bottom face is the clearance). */
  | 'duct-red'
  | 'duct-white'
  /** Low obstacle meant to be vaulted or jumped. */
  | 'barrier-red'
  | 'pipe-red'
  /** Large vertical panel that can be wall-run. */
  | 'wallrun'
  /** Narrow walkway between buildings. */
  | 'bridge'
  /** Low springboard; the renderer draws a red ramp wedge on it. */
  | 'spring'
  /** Thin guard rail: posts and two rails inside the box. Can be vaulted. */
  | 'railing'
  /** Thin support posts and masts. */
  | 'post'
  /** Collision only: the solid part of a piece of decor, which draws it. */
  | 'hidden';

export interface BoxDef {
  min: Vec3Tuple;
  max: Vec3Tuple;
  style: BoxStyle;
  /** Can be wall-run. */
  runnable?: boolean;
  /** Jump velocity multiplier while standing on this surface. */
  spring?: number;
}

/** Visual-only dressing. Never affects physics. */
export type DecorKind =
  /** Painted strip on a floor. `size` is [x, unused, z]. */
  | 'stripe'
  /** Painted arrow on a floor pointing along `yaw`. */
  | 'chevron'
  /** Banner on a pole. `pos` is the pole base, `size[1]` the pole height. */
  | 'flag'
  /** Thin antenna cluster. `size[1]` is the height. */
  | 'antenna'
  /** Framed sign with invented advertising text. `pos` is the bottom centre, `size` [width, height, depth]. */
  | 'billboard'
  /** Red rooftop access door set against a wall. `pos` is the bottom centre, facing `yaw`. */
  | 'door'
  /** Round pipe from `pos` to `to`. */
  | 'pipe'
  /** Tall red lattice mast with guy cables. `size[1]` is the height. */
  | 'mast'
  /** Tower crane in the middle distance. `size[1]` is the height. */
  | 'crane'
  /** The finish beacon: arch and light column. `pos` is floor centre, `size` [width, height, depth]. */
  | 'finish'
  /** Satellite dish. */
  | 'dish';

export interface DecorDef {
  kind: DecorKind;
  pos: Vec3Tuple;
  size?: Vec3Tuple;
  yaw?: number;
  to?: Vec3Tuple;
  text?: string;
  color?: 'red' | 'white' | 'dark' | 'blue';
}

export interface ZiplineDef {
  a: Vec3Tuple;
  b: Vec3Tuple;
}

export interface Volume {
  min: Vec3Tuple;
  max: Vec3Tuple;
}

export interface CheckpointDef {
  name: string;
  trigger: Volume;
  /** Feet position used when respawning here. */
  spawn: Vec3Tuple;
  yaw: number;
  /** Falling below this height while this is the latest checkpoint respawns the player. */
  killY: number;
}

export interface HintDef extends Volume {
  text: string;
}

export interface LevelData {
  name: string;
  boxes: BoxDef[];
  decor: DecorDef[];
  ziplines: ZiplineDef[];
  /** Index 0 is the start. */
  checkpoints: CheckpointDef[];
  finish: Volume;
  hints: HintDef[];
  /** Height of the city street far below the rooftops. */
  floorY: number;
}
