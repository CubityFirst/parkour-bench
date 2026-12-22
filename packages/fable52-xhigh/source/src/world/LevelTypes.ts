/**
 * Plain-data description of the level. Nothing in here touches Three.js or
 * the DOM, so the same data builds the collision world in the browser and in
 * the headless route test.
 */

export type MatKey =
  | 'roof'
  | 'roofAlt'
  | 'facade'
  | 'facadeDark'
  | 'glass'
  | 'panel'
  | 'concrete'
  | 'slate'
  | 'unit'
  | 'grille'
  | 'metal'
  | 'accent'
  | 'skylight'
  | 'dark';

/** Face bits for a box piece. */
export const FACE_PX = 1;
export const FACE_NX = 2;
export const FACE_PY = 4;
export const FACE_NY = 8;
export const FACE_PZ = 16;
export const FACE_NZ = 32;
export const FACE_SIDES = FACE_PX | FACE_NX | FACE_PZ | FACE_NZ;
export const FACE_ALL = 63;

/** A rendered box. Collision is listed separately, see `Solid`. */
export interface Piece {
  mat: MatKey;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  faces: number;
  /** 0..1 darkening towards the base of the side faces (cheap contact shading). */
  ao: number;
  shadow: boolean;
}

/** A collision box. */
export interface Solid {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  flags: number;
}

/** A rendered cylinder (pipes, masts, tanks). Never collides on its own. */
export interface Cylinder {
  mat: MatKey;
  /** Centre of the cylinder. */
  x: number;
  y: number;
  z: number;
  radius: number;
  length: number;
  axis: 'x' | 'y' | 'z';
}

export type DecalKind = 'chevron' | 'ao' | 'ring' | 'text' | 'dash';

/** A flat textured quad: centre plus half-extent vectors along texture U and V. */
export interface Decal {
  kind: DecalKind;
  cx: number;
  cy: number;
  cz: number;
  ux: number;
  uy: number;
  uz: number;
  vx: number;
  vy: number;
  vz: number;
  color: number;
  opacity: number;
  text?: string;
}

export interface Region {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

export interface CheckpointDef {
  index: number;
  name: string;
  /** Respawn position (feet) and facing. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Entering this region activates the checkpoint. */
  trigger: Region;
  /** Falling below this height respawns the player. */
  killY: number;
  /** Where the checkpoint beacon stands. */
  beaconX: number;
  beaconZ: number;
}

export interface HintDef {
  region: Region;
  keys: string[];
  text: string;
}

export type RouteAct = 'none' | 'jump' | 'tap' | 'vault' | 'slideStart' | 'slideEnd';

/** A waypoint for the scripted runner that proves the course can be finished. */
export interface RouteNode {
  x: number;
  z: number;
  act: RouteAct;
  /** How close (metres) counts as reached. */
  radius: number;
}

export interface Footprint {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  top: number;
}

/** A far-away building, drawn as one instance of a shared box. */
export interface SkylineBlock {
  x: number;
  z: number;
  width: number;
  depth: number;
  top: number;
  /** 0 pale, 1 glass, 2 dark. */
  tone: number;
}

export interface LevelDefinition {
  pieces: Piece[];
  skyline: SkylineBlock[];
  solids: Solid[];
  cylinders: Cylinder[];
  decals: Decal[];
  checkpoints: CheckpointDef[];
  hints: HintDef[];
  finish: Region;
  /** Footprints of everything hand placed, so the generated city keeps clear. */
  footprints: Footprint[];
  route: RouteNode[];
  /** Height of the mist layer the city rises out of. */
  mistY: number;
  /** Lowest point buildings extend down to. */
  baseY: number;
}
