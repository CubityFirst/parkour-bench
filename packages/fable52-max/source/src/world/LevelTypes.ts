/**
 * Plain-data description of a level. Nothing here depends on Three.js, so the same
 * data drives the renderer, the collision world and the headless course tests.
 */

export type MaterialId =
  | 'roof'
  | 'roofGray'
  | 'wall'
  | 'concrete'
  | 'trim'
  | 'glass'
  | 'ribbon'
  | 'grid'
  | 'red'
  | 'metal'
  | 'dark'
  | 'unit'
  | 'solar'
  | 'hedge'
  | 'planter'
  | 'yellow'
  | 'grate'
  | 'door';

/** Facade styles for buildings (sides); the top always uses a roof material. */
export type FacadeStyle = 'wall' | 'glass' | 'ribbon' | 'grid' | 'concrete';

export interface BoxVisual {
  kind: 'box';
  mat: MaterialId;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Material for the top face when it differs from the sides (buildings). */
  topMat?: MaterialId;
  /** Fake ambient occlusion gradient at the base of the side faces. */
  ao?: boolean;
  /** Skip the bottom face (it is never visible). */
  noBottom?: boolean;
  /** Anchor facade UVs to the top of the box (window rows hang from the roof line). */
  facade?: boolean;
  /** 0..1 brightness multiplier baked into vertex colours. */
  tint?: number;
}

export interface CylinderVisual {
  kind: 'cylinder';
  mat: MaterialId;
  /** Centre of the cylinder. */
  x: number;
  y: number;
  z: number;
  radius: number;
  length: number;
  axis: 'x' | 'y' | 'z';
  segments?: number;
  caps?: boolean;
}

export type DecalKind =
  | 'arrow'
  | 'chevrons'
  | 'stripe'
  | 'edge'
  | 'text'
  | 'ring'
  | 'pad'
  | 'finish'
  | 'shadow'
  | 'panel'
  | 'gravel'
  | 'poster';

export interface DecalVisual {
  kind: 'decal';
  decal: DecalKind;
  /** Centre of the quad. */
  x: number;
  y: number;
  z: number;
  /** Size along the quad's local U and V axes, in metres. */
  w: number;
  h: number;
  /** Which way the quad faces. */
  facing: 'up' | 'north' | 'south' | 'east' | 'west';
  /** Rotation around the facing normal, in quarter turns (0-3). */
  turns?: number;
  color: string;
  opacity?: number;
  text?: string;
  /** Free-form variant index (poster designs etc.). */
  variant?: number;
}

export type Visual = BoxVisual | CylinderVisual | DecalVisual;

export interface SolidDef {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
}

export interface Checkpoint {
  index: number;
  /** Section of the course this checkpoint belongs to (1-based). */
  section: number;
  /** Section label shown in the HUD. */
  name: string;
  /** True for the first checkpoint of a section (used for split times). */
  startsSection: boolean;
  /** Trigger volume. */
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Respawn pose. */
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  spawnYaw: number;
  /** Falling below this height while this checkpoint is active respawns the player. */
  killY: number;
}

export interface HintZone {
  id: string;
  /** Text with keys in [brackets], e.g. "[SHIFT] Sprint". */
  text: string;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface ZipLine {
  /** High end (where the ride starts). */
  ax: number;
  ay: number;
  az: number;
  /** Low end. */
  bx: number;
  by: number;
  bz: number;
  /** Mid-span sag in metres. */
  sag: number;
}

/** Tall column of light above the finish gate. */
export interface Beacon {
  x: number;
  y: number;
  z: number;
  height: number;
  radius: number;
}

/** Glowing timing line across the lane at a checkpoint (axis aligned, flush with the roof). */
export interface CheckpointLine {
  index: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
}

export interface FinishZone {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface CourseBounds {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  topY: number;
}

export interface LevelData {
  name: string;
  solids: SolidDef[];
  visuals: Visual[];
  checkpoints: Checkpoint[];
  hints: HintZone[];
  ziplines: ZipLine[];
  beacons: Beacon[];
  checkpointLines: CheckpointLine[];
  finish: FinishZone;
  /** Footprints of every playable roof, used to keep the background city out of the way. */
  courseRoofs: CourseBounds[];
  /** Camera fly-through path for the menu backdrop (x, y, z triples). */
  flyPath: number[];
  /** Direction *towards* the sun (normalised). */
  sunDir: [number, number, number];
}

// ------------------------------------------------------------------ zip line helpers

export function zipLength(line: ZipLine): number {
  return Math.hypot(line.bx - line.ax, line.by - line.ay, line.bz - line.az);
}

/** Point on the cable at normalised parameter t (0 = high end, 1 = low end). */
export function zipPoint(line: ZipLine, t: number, out: { x: number; y: number; z: number }): void {
  out.x = line.ax + (line.bx - line.ax) * t;
  out.z = line.az + (line.bz - line.az) * t;
  out.y = line.ay + (line.by - line.ay) * t - line.sag * 4 * t * (1 - t);
}
