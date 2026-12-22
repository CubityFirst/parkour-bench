/**
 * Interfaces between the game loop and the presentation modules. The simulation never
 * imports anything from here.
 */
import type { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { PlayerState, SimEvent } from '../player/types.ts';

/** `buildLevelMeshes(level)` in world/LevelMeshes.ts */
export interface LevelView {
  group: Group;
  /** Animate flags, the finish beacon and other moving dressing. */
  update(time: number, playerPos: Vector3): void;
  /** `index` is the latest checkpoint reached. */
  setCheckpoint(index: number): void;
  dispose(): void;
}

/** `createCity(level)` in world/CityGenerator.ts: scenery outside the playable course. */
export interface CityView {
  group: Group;
  update(time: number): void;
  dispose(): void;
}

/** `createEnvironment(renderer, scene)` in render/Environment.ts: sky, sun, fog, reflections. */
export interface EnvironmentView {
  /** `focus` is the point the shadow frustum should follow. */
  update(focus: Vector3, time: number): void;
  dispose(): void;
}

/** `new FirstPersonCamera()` in player/FirstPersonCamera.ts */
export interface CameraRig {
  readonly camera: PerspectiveCamera;
  setAspect(aspect: number): void;
  /** Forget all smoothing state (spawn, respawn). */
  reset(state: PlayerState): void;
  onEvent(event: SimEvent): void;
  /** `alpha` interpolates from state.prevPos to state.pos. */
  update(state: PlayerState, alpha: number, dt: number, reducedMotion: boolean): void;
}

/** `new PlayerBody()` in player/PlayerBody.ts. Drawn over the world with a cleared depth buffer. */
export interface BodyView {
  /** Contains the arms and legs plus the lights that shade them. */
  readonly scene: Scene;
  reset(): void;
  onEvent(event: SimEvent): void;
  /** Called after the camera rig has been updated for this frame. */
  update(state: PlayerState, camera: PerspectiveCamera, dt: number, reducedMotion: boolean): void;
  dispose(): void;
}

/** `new AudioManager()` in audio/AudioManager.ts: every sound is synthesised. */
export interface AudioView {
  /** Create or resume the AudioContext. Must be safe to call from any user gesture. */
  unlock(): void;
  /** 0..1 */
  setVolume(volume: number): void;
  onEvent(event: SimEvent): void;
  /** Continuous layers (wind, slide scrape, cable hum). */
  update(state: PlayerState, dt: number): void;
  suspend(): void;
  resume(): void;
  /** Short interface blip for menu buttons. */
  click(): void;
  dispose(): void;
}
