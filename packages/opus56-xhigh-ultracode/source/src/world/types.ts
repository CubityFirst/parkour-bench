/**
 * Data model of the course. Level.ts describes the course purely as data: the physics reads the
 * colliders, the art modules turn the same pieces into detailed meshes. Nothing here depends on
 * Three.js, so the whole route can be simulated in Node.
 *
 * Conventions
 *  - metres, Y up, street level at y = 0
 *  - yaw is a rotation about +Y exactly like Object3D.rotation.y; yaw 0 faces -Z
 *  - a piece's local axes: +X = right, -Z = forward (running direction of its section), +Y = up
 *  - (x, y, z) is the centre of the piece's footprint at its BOTTOM; w/h/d are full extents on local X/Y/Z
 */

export type SurfaceKind = 'concrete' | 'metal' | 'glass';

export type ColliderShape = 'box' | 'ramp';

export interface Collider {
  id: number;
  shape: ColliderShape;
  x: number;
  z: number;
  /** Bottom and top. For ramps, y1 is the high end. */
  y0: number;
  y1: number;
  /** Ramp only: top height at the low (local +Z) end. The surface climbs towards local -Z. */
  yLow: number;
  /** Half extents on local X / Z. */
  hw: number;
  hd: number;
  yaw: number;
  cos: number;
  sin: number;
  surface: SurfaceKind;
  /** False for surfaces that must not be wall-run / vaulted / mantled. */
  wallRun: boolean;
  climb: boolean;
  /** A panel made for wall runs: it guides runners who jump past it. */
  guide: boolean;
}

/** Everything the art modules know how to draw. */
export type PieceKind =
  // Buildings: full-height towers from the street up to a walkable roof.
  | 'building'
  // Red (route) or neutral traversal objects.
  | 'pipe' // low pipe run lying across the route, axis along local X
  | 'duct' // rectangular ventilation duct
  | 'overheadDuct' // duct carried above head height or slide height; legs are separate pieces
  | 'vaultBox' // waist-high unit made for vaulting
  | 'acUnit' // air-conditioning condenser with fan grille
  | 'fanCluster' // larger HVAC block with several fans
  | 'wallPanel' // slab for wall-running: large faces on local +-X, length along local Z
  | 'ledge' // block or stacked storey that is climbed
  | 'platform' // slab
  | 'bridge' // narrow truss bridge
  | 'ramp' // sloped launch ramp
  | 'stairhead' // roof-access hut
  | 'door' // door leaf, flush on another surface (no collider)
  | 'railing' // post-and-rail fence along local X
  | 'parapet' // raised roof edge
  | 'post' // vertical support
  | 'skylight' // low glass roof lantern
  | 'waterTank'
  | 'antenna'
  | 'dish'
  | 'mast' // red lattice tower
  | 'gantry' // portal frame (two legs + crossbeam) that holds a zip-line cable; run or ride through it
  | 'bannerFlag' // flag on a pole
  | 'crate'
  | 'planter'
  // Flat markings, no collider.
  | 'arrow' // painted chevrons pointing along local -Z
  | 'edgeStrip' // painted strip along a jump edge, along local X; a band on the wall if it is tall
  | 'numeral' // giant painted section number
  | 'finishGate' // the finish arch; run through along local -Z
  | 'finishPad';

export type FacadeStyle = 'ribbon' | 'grid' | 'curtainDark' | 'curtainBlue' | 'panel' | 'louvre';

export type AccentName = 'none' | 'orange' | 'yellow' | 'blue' | 'teal' | 'graphite';

export interface Piece {
  kind: PieceKind;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  /** True for traversal-critical objects: these are the ones painted red. */
  route: boolean;
  /** Section 1..6 the piece belongs to. */
  section: number;
  /** Free variation index, stable per piece. */
  variant: number;
  facade?: FacadeStyle;
  accent?: AccentName;
  /** Digit of a painted section number. */
  text?: string;
  /** Building only: which local edges get a parapet. n = local -Z, s = +Z, e = +X, w = -X. */
  parapet?: { n?: boolean; s?: boolean; e?: boolean; w?: boolean };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Zipline {
  /** Cable anchor points; the rider travels from `from` to `to`. */
  from: Vec3;
  to: Vec3;
}

export interface CheckpointDef {
  index: number;
  /** 1-based section it belongs to. */
  section: number;
  /** Name of the section that begins here; null for an extra respawn point within a section. */
  name: string | null;
  /** Respawn pose (feet position). */
  spawn: Vec3;
  yaw: number;
  /** Trigger volume: yaw-rotated box around (x, y bottom, z). */
  trigger: { x: number; y: number; z: number; w: number; h: number; d: number; yaw: number };
  /** Falling below this height while this checkpoint is active counts as a fall. */
  killY: number;
}

export interface HintDef {
  text: string;
  /** Keys rendered as key caps. */
  keys: string[];
  trigger: { x: number; y: number; z: number; w: number; h: number; d: number; yaw: number };
}

export interface FinishDef {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
}

export interface LevelDefinition {
  pieces: Piece[];
  colliders: Collider[];
  ziplines: Zipline[];
  /** checkpoints[0] is the start. */
  checkpoints: CheckpointDef[];
  hints: HintDef[];
  finish: FinishDef;
  /** Ideal running line, used by the menu fly-over, the placement of art and city, and random players in tests. */
  path: Vec3[];
  /** Landmark position: the clock tower the route heads towards. */
  clockTower: { x: number; z: number; yaw: number };
}
