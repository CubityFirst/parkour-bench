/**
 * Shared player data types. Pure data: no DOM, no Three.js, so the simulation can be stepped
 * headlessly by the course check as well as by the game.
 */
import type { Vec3 } from '../core/math';

/** One fixed tick of player intent. Built from the keyboard by `Input`, or by a scripted bot. */
export interface InputFrame {
  /** Strafe: -1 (left, A) .. +1 (right, D). */
  moveX: number;
  /** Forward: +1 (W) .. -1 (backward, S). */
  moveZ: number;
  /** Held states. */
  sprint: boolean;
  jump: boolean;
  slide: boolean;
  /** Edge states: true only on the first tick after the key went down. */
  jumpPressed: boolean;
  slidePressed: boolean;
  /** E: vault / climb. */
  interactPressed: boolean;
}

export function emptyInput(): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jump: false,
    slide: false,
    jumpPressed: false,
    slidePressed: false,
    interactPressed: false,
  };
}

/**
 * Movement modes.
 *  ground  - standing / running / sprinting on a surface
 *  air     - jumping or falling
 *  slide   - low hull, momentum carried, friction slowing it
 *  crouch  - low hull at walking pace (slide ran out of speed under something low)
 *  wallrun - running along a vertical surface with reduced gravity
 *  vault   - scripted move over a low obstacle (collision off, path pre-validated)
 *  mantle  - scripted pull-up onto a ledge (collision off, path pre-validated)
 */
export type MoveMode = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle';

/** What the feet are on / against. Drives footstep and landing sounds. */
export type SurfaceType = 'concrete' | 'metal' | 'glass' | 'gravel' | 'panel';

export interface PlayerState {
  /** Feet centre, world space. */
  pos: Vec3;
  /** Feet centre at the previous fixed tick (for render interpolation). */
  prevPos: Vec3;
  vel: Vec3;
  /** Look angles. Yaw 0 faces -Z; positive yaw turns left. Pitch positive looks up. */
  yaw: number;
  pitch: number;

  mode: MoveMode;
  /** Seconds spent in the current mode. */
  modeTime: number;
  grounded: boolean;
  /** Seconds since the feet last touched a surface (0 while grounded). */
  airTime: number;
  /** Current collision hull height: HULL_HEIGHT or HULL_HEIGHT_LOW. */
  hullHeight: number;
  /** Eye height above the feet that the camera should ease toward. */
  eyeHeightTarget: number;

  /** Horizontal speed, m/s. */
  speed: number;
  /** Momentum meter 0..1; raises the sprint cap. */
  flow: number;

  /** Wall run: -1 when the wall is on the player's left, +1 on the right, 0 otherwise. */
  wallSide: -1 | 0 | 1;
  /** Horizontal unit normal of the wall being run, pointing away from the wall. */
  wallNormalX: number;
  wallNormalZ: number;

  /** Scripted moves (vault / mantle): progress 0..1, total duration, and obstacle height above the start feet height. */
  moveProgress: number;
  moveDuration: number;
  moveHeight: number;

  /** Distance run on the ground since the last footstep cycle; `stridePhase` is 0..1 over two steps. */
  stridePhase: number;
  /** Surface currently under (or last under) the feet. */
  surface: SurfaceType;

  /**
   * Visual-only vertical offset (metres, usually negative) left behind when the hull is moved up or
   * down instantly by a step, a snap to lower ground or an edge catch. Decays to 0 within a few
   * frames; the camera adds it to the eye height so stairs and ramps feel smooth.
   */
  stepOffset: number;

  /** What pressing E would do right now (drives the contextual hint). */
  interactHint: InteractHint;
  /** Ticks simulated since the last respawn. */
  tick: number;
}

export type InteractHint = 'none' | 'vault' | 'climb';

export type WallRunEndReason = 'jump' | 'timeout' | 'wallEnd' | 'slow' | 'landed' | 'released' | 'blocked';

/** Things that happened during a tick. Consumed by audio, camera, body and HUD. */
export type PlayerEvent =
  | { type: 'jump'; fromSlide: boolean; fromCoyote: boolean }
  | { type: 'land'; impact: number; severity: 'soft' | 'medium' | 'hard'; surface: SurfaceType; intoSlide: boolean }
  | { type: 'footstep'; foot: -1 | 1; surface: SurfaceType; speed: number; onWall: boolean }
  | { type: 'slideStart'; speed: number }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd'; reason: WallRunEndReason }
  | { type: 'wallJump'; side: -1 | 1 }
  | { type: 'vault'; height: number; duration: number }
  | { type: 'mantle'; height: number; duration: number }
  | { type: 'airStep' }
  | { type: 'bonk'; speed: number };

export type PlayerEventType = PlayerEvent['type'];
