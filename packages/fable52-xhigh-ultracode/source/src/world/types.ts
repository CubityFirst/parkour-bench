/**
 * Shared world data contracts.
 *
 * Everything in this file is plain data (no DOM, no WebGL), so level layouts and
 * collision can be built and simulated headlessly in Node as well as in the browser.
 */
import type { Group, Material, Texture } from 'three';

/** Axis-aligned box in world space (metres, Y up). */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * Surface looks. Every key is implemented by `Materials.ts`; the colours come from `Palette.ts`.
 * Textured materials tile in world space (see `MaterialLibrary.tileSize`).
 */
export type MaterialKey =
  // --- playable architecture ---
  | 'plaster' // smooth sun-bleached ivory render: the default wall surface
  | 'sandstone' // warmer honey-coloured stone blocks
  | 'concrete' // warm grey cast concrete (parapet copings, plinths, stairs)
  | 'roof' // pale roof membrane / fine gravel: the default floor surface
  | 'paver' // slightly darker walkway pavers
  | 'metal' // light brushed aluminium (ducts, AC casings, railings)
  | 'metalDark' // dark umber painted steel (frames, supports, machinery)
  | 'grate' // dark louvre / vent grille
  | 'solar' // deep blue-black photovoltaic panel
  | 'foliage' // muted olive rooftop planting
  | 'wood' // warm timber decking / planter cladding
  // --- wayfinding ("the Wayline") ---
  | 'accent' // saturated teal paint: marks every traversal affordance
  | 'accentGlow' // emissive teal for beacons, checkpoint and finish markers
  // --- towers / background city ---
  | 'glassBronze' // reflective bronze-gold curtain wall with a mullion grid
  | 'glassSmoke' // dark smoked-glass curtain wall
  | 'facadeIvory' // ivory tower with horizontal window bands
  | 'facadeSand' // sandstone tower with punched windows
  | 'facadeConcrete' // warm grey tower with a regular window grid
  | 'street'; // dark ground far below the rooftops

/** Bit flags stored on colliders. */
export const ColliderFlags = {
  None: 0,
  /** Never eligible for wall-running, even if tall enough (machinery, glass canopies...). */
  NoWallRun: 1,
  /** Cannot be vaulted or mantled (thin pipes, antennas, decorative spikes...). */
  NoLedge: 2,
} as const;

/**
 * One primitive of level geometry. The whole world (playable level and background city)
 * is described as a flat list of parts, which `LevelMeshBuilder` merges into a handful
 * of draw calls and `CollisionWorld` turns into static box colliders.
 */
export interface Part {
  shape: 'box' | 'cylinder';
  /** Centre of the primitive. */
  x: number;
  y: number;
  z: number;
  /** Full size. For cylinders `sy` is the length along the local Y axis, `sx`/`sz` the diameters. */
  sx: number;
  sy: number;
  sz: number;
  /** Visual-only rotation in radians (applied in Y, X, Z order). Colliding parts must be unrotated boxes. */
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  mat: MaterialKey;
  /** Linear-light RGB multiplier on the material's colour, baked into the vertex colours (default white). */
  tint?: readonly [number, number, number];
  /** When true an AABB collider matching the box is created. Only valid for unrotated boxes. */
  collide?: boolean;
  /** `ColliderFlags` for the collider. */
  flags?: number;
  /** Cast shadows (default true). */
  shadow?: boolean;
}

/** Collision-only box (no visual). Use only to simplify the collision of a multi-part prop. */
export interface ColliderSpec extends AABB {
  flags?: number;
}

/** A position + facing the player can be placed at. `y` is the feet height. */
export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  /** Radians. 0 looks toward -Z, +PI/2 looks toward -X (three.js `rotation.y` convention). */
  yaw: number;
}

export interface CheckpointSpec {
  id: string;
  /**
   * Short name of the section that ENDS at this checkpoint, e.g. "Vent Run": the HUD announces
   * it as cleared and the finish screen lists its split under this name.
   */
  label: string;
  /** The checkpoint activates when the player's feet centre enters this box. */
  trigger: AABB;
  respawn: SpawnPoint;
}

/** A tutorial / contextual hint shown while the player is inside `zone`. */
export interface HintZone {
  id: string;
  zone: AABB;
  /** Key caps to display, e.g. ["Shift"] or ["Ctrl", "C"]. */
  keys: string[];
  /** Hint text, e.g. "Sprint". */
  text: string;
}

/** XZ footprint of a building in the playable level (used to keep the background city clear). */
export interface Footprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

/** A fixed camera placement used for the menu backdrop and for beauty shots. */
export interface CameraShot {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
}

/** Everything needed to build, collide with and play the level. */
export interface LevelBlueprint {
  /** Scenic views of the level, first one is the main-menu backdrop. At least one. */
  cameraShots: CameraShot[];
  parts: Part[];
  /** Extra collision-only boxes. */
  colliders: ColliderSpec[];
  spawn: SpawnPoint;
  /** Ordered along the route. */
  checkpoints: CheckpointSpec[];
  /** Entering this box completes the level. */
  finish: AABB;
  /** Falling below this height respawns the player at the latest checkpoint. */
  killY: number;
  hints: HintZone[];
  buildings: Footprint[];
  /** Bounding box of the playable geometry. */
  bounds: AABB;
  /** Height of the street far below (y of the ground plane). */
  streetY: number;
}

/** Shared material registry implemented by `Materials.ts`. */
export interface MaterialLibrary {
  get(key: MaterialKey): Material;
  /**
   * A separate copy of a material that keeps following the library (environment, disposal).
   * For meshes the renderer compiles differently from the ones the shared material is on:
   * instanced meshes, or meshes that take no shadows. One material object on both kinds
   * makes three.js look its shader program up again at every switch, on every frame.
   */
  copy(key: MaterialKey): Material;
  /** Metres covered by one texture repeat on this material (world-scaled UVs). */
  tileSize(key: MaterialKey): number;
  /** Supplies the sky reflection map to the reflective materials. */
  setEnvironment(envMap: Texture | null): void;
  dispose(): void;
}

export interface MeshBuildOptions {
  /** Default true. Parts with `shadow: false` never cast regardless. */
  castShadow?: boolean;
  /** Default true. */
  receiveShadow?: boolean;
  /** Bake a subtle vertex-colour ambient-occlusion gradient into the geometry. Default true. */
  ambientOcclusion?: boolean;
  /** Name given to the returned group. */
  name?: string;
}

/** Signature of `buildMergedMeshes` in `LevelMeshBuilder.ts`. */
export type BuildMergedMeshes = (
  parts: readonly Part[],
  materials: MaterialLibrary,
  options?: MeshBuildOptions,
) => Group;
