import * as THREE from 'three';

/** Tags that mark a collider as supporting a particular parkour interaction. */
export interface ColliderTags {
  /** Can be wall-run along this surface. */
  wallRun?: boolean;
  /** Can be vaulted over with E (low obstacle). */
  vault?: boolean;
  /** Solid world geometry the player can mantle onto the top of. */
  mantle?: boolean;
}

/** An axis-aligned box collider in world space. */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  tags: ColliderTags;
}

export type PlayerMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Side relative to the player's facing while wall-running. */
export type WallSide = 'left' | 'right';

export interface WallRunState {
  side: WallSide;
  /** Outward surface normal (points away from the wall toward the player). */
  normal: THREE.Vector3;
  /** Forward tangent along the wall the player is moving along. */
  tangent: THREE.Vector3;
  timer: number;
}

/** Shared, mutable player state operated on by physics + parkour systems. */
export interface PlayerState {
  /** Feet position (bottom-centre of the capsule). */
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  radius: number;
  /** Current collision height. */
  height: number;
  standHeight: number;
  crouchHeight: number;

  grounded: boolean;
  wasGrounded: boolean;
  mode: PlayerMode;

  /** Yaw/pitch in radians owned by the look controller (needed for parkour direction). */
  yaw: number;
  pitch: number;

  /** Horizontal speed cached each tick (for HUD + camera FX). */
  speed: number;

  wallRun: WallRunState | null;
  /** Seconds remaining during which the player cannot re-grab the same wall. */
  wallCooldown: number;

  /** Timers for forgiving jumps. */
  coyote: number;
  jumpBuffer: number;

  /** Active mantle animation, if any. */
  mantle: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    t: number;
    duration: number;
  } | null;

  /** Active vault animation, if any. */
  vault: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    t: number;
    duration: number;
  } | null;

  slideTimer: number;
  /** Landing impact magnitude consumed by the camera for the landing dip. */
  landImpact: number;
  /** True on the exact tick the player left the ground by jumping. */
  jumpedThisTick: boolean;
}

export interface InputSnapshot {
  forward: number; // -1..1
  right: number; // -1..1
  jump: boolean;
  jumpPressed: boolean;
  sprint: boolean;
  slide: boolean;
  slidePressed: boolean;
  vault: boolean;
  restart: boolean;
}
