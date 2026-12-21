import type { PerspectiveCamera } from 'three';
import { DEG, easeInOut, lerp, smoothstep } from '../core/math.ts';

/** Position in metres, then yaw and pitch in degrees. */
type View = readonly [x: number, y: number, z: number, yaw: number, pitch: number];
interface Shot {
  from: View;
  to: View;
}

const SHOTS: readonly Shot[] = [
  { from: [-9.5, 4.6, 2.5, -13, -7], to: [-6.5, 3.4, -5, -9, -5] },
  { from: [124, 7.5, -120, -47, -13], to: [131, 5.5, -128, -38, -9] },
  { from: [151, 6, -243, 58, -16], to: [146, 3, -250, 72, -14] },
  { from: [-66, -24, -250, 60, -9], to: [-76, -27, -254, 66, -5] },
];
const SHOT_SECONDS = 15;
const FADE_SECONDS = 0.9;
const FIELD_OF_VIEW = 52;

/** Slow camera moves over the course, shown behind the main menu. */
export class MenuCamera {
  private time = 0;

  /** 0 clear .. 1 white, for the cut from one shot to the next. */
  get veil(): number {
    const at = this.time % SHOT_SECONDS;
    return 1 - smoothstep(0, FADE_SECONDS, Math.min(at, SHOT_SECONDS - at));
  }

  /** Starts again with the first shot, already faded in. */
  restart(): void {
    this.time = FADE_SECONDS;
  }

  /** @param covered share of the screen that the menu hides on the left */
  update(dt: number, camera: PerspectiveCamera, width: number, height: number, covered: number): void {
    this.time += dt;
    const shot = SHOTS[Math.floor(this.time / SHOT_SECONDS) % SHOTS.length] as Shot;
    const t = easeInOut((this.time % SHOT_SECONDS) / SHOT_SECONDS) * 0.5 + ((this.time % SHOT_SECONDS) / SHOT_SECONDS) * 0.5;
    const mix = (i: 0 | 1 | 2 | 3 | 4): number => lerp(shot.from[i], shot.to[i], t);
    camera.position.set(mix(0), mix(1), mix(2));
    camera.rotation.set(mix(4) * DEG, mix(3) * DEG, 0, 'YXZ');
    camera.fov = FIELD_OF_VIEW;
    // Centre the picture in the part of the screen that stays visible.
    camera.setViewOffset(width, height, (-covered * width) / 2, 0, width, height);
    camera.updateMatrixWorld();
  }
}
