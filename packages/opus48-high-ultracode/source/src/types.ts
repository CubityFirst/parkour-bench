import * as THREE from 'three';

/**
 * Shared type definitions used across the game. Keeping these in one place
 * lets the physics, collision, world and player modules agree on contracts.
 */

/** Discrete player movement states. */
export type MovementState =
  | 'ground'
  | 'air'
  | 'slide'
  | 'wallrun'
  | 'vault'
  | 'mantle';

/** Which side a wall-run is happening on, relative to the player. */
export type WallSide = 'left' | 'right' | null;

/**
 * A solid axis-aligned box in the world used for collision.
 * `tag` lets gameplay systems reason about surfaces (e.g. wall-run eligibility),
 * but collision resolution treats every box as fully solid.
 */
export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** Semantic tag for gameplay logic. 'solid' is the generic default. */
  tag: 'solid' | 'wall' | 'wallrun' | 'floor';
}

/** Result of resolving a candidate player AABB against the world. */
export interface CollisionResult {
  /** Corrected position (feet / cylinder base center). */
  position: THREE.Vector3;
  /** True if the player is resting on a surface after resolution. */
  onGround: boolean;
  /** True if a ceiling was hit above the player this step. */
  hitCeiling: boolean;
  /** Horizontal wall normal of the most significant wall hit, or null. */
  wallNormal: THREE.Vector3 | null;
}

/** A near-wall probe result for wall-running. */
export interface WallProbe {
  side: WallSide;
  /** Outward normal of the wall (points away from the wall toward the player). */
  normal: THREE.Vector3;
  distance: number;
}

/** A checkpoint in the level. */
export interface Checkpoint {
  index: number;
  position: THREE.Vector3;
  /** Yaw (radians) the player should face when respawned here. */
  yaw: number;
  /** Trigger AABB — entering it activates this checkpoint. */
  trigger: CollisionBox;
  label: string;
}

/** Persisted/user settings. */
export interface GameSettings {
  mouseSensitivity: number;
  reduceMotion: boolean;
  masterVolume: number;
}

/** Keys the game cares about, normalised to actions. */
export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  /** True only on the frame jump was first pressed. */
  jumpPressed: boolean;
  sprint: boolean;
  slide: boolean;
  /** True only on the frame slide was first pressed. */
  slidePressed: boolean;
  interact: boolean;
  /** True only on the frame interact (E) was first pressed. */
  interactPressed: boolean;
}
