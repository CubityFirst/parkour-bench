import * as THREE from 'three';
import { DEG, lerp, smoothstep } from '../util/math';
import type { Level } from '../world/Level';

/** Fly-over: metres per second, height above the route, how far ahead the camera looks. */
const FLY_SPEED = 5;
const FLY_HEIGHT = 9;
const LOOK_AHEAD = 42;
/** Distance between the samples of the smoothed flight path. */
const SAMPLE = 4;
/** The flight fades through white over this distance where it starts over. */
const LOOP_FADE = 9;
/** Where the flight stands still for players who asked for less motion. */
const STILL_DISTANCE = 118;

/** Finish shot: far enough back to hold the gate and the clock above it in one picture. */
const FINISH_DISTANCE = 50;

/** Centre of the picture area that is not covered by the menu page, as fractions of the view. */
export interface PictureFrame {
  x: number;
  y: number;
}

interface FlightSample {
  x: number;
  /** Height of the camera and of the route below it. */
  y: number;
  route: number;
  z: number;
}

/**
 * Camera work outside the actual run: the flight along the course behind the main menu, and the
 * view of the finish under the clock tower once a run is complete.
 */
export class ShowcaseCamera {
  private readonly flight: FlightSample[];
  private readonly target = new THREE.Vector3();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly level: Level,
  ) {
    this.flight = planFlight(level);
  }

  /** Poses the camera for the main menu. Returns how much the picture should fade to white (0..1). */
  fly(time: number, frame: PictureFrame, still: boolean): number {
    const length = (this.flight.length - 1) * SAMPLE - LOOK_AHEAD;
    const distance = still ? STILL_DISTANCE : (time * FLY_SPEED) % length;
    const at = this.sample(distance);
    const { x, y, z } = at;
    const ahead = this.sample(distance + LOOK_AHEAD);
    this.camera.position.set(x, y, z);
    this.target.set(ahead.x, ahead.route, ahead.z);
    this.aim(52, frame);
    return still ? 0 : 1 - smoothstep(Math.min(distance, length - distance), 0, LOOP_FADE);
  }

  /** Looks back at the finish gate with the clock tower behind it, drifting slowly to the side. */
  watchFinish(time: number, frame: PictureFrame, still: boolean): void {
    const { finish } = this.level;
    const angle = finish.yaw + 0.16 + (still ? 0 : 0.11 * Math.sin(time * 0.11));
    const x = finish.x + Math.sin(angle) * FINISH_DISTANCE;
    const z = finish.z + Math.cos(angle) * FINISH_DISTANCE;
    this.camera.position.set(x, finish.y + 5, z);
    this.target.set(finish.x, finish.y + 21, finish.z);
    this.aim(62, frame, true);
  }

  /**
   * Brings the target into the middle of the frame. The frame sits off the centre of the screen, and
   * turning the camera that far would skew everything in it, so the lens is shifted instead.
   * @param upright shift the lens up and down as well, which keeps all vertical lines vertical
   */
  private aim(fov: number, frame: PictureFrame, upright = false): void {
    const { camera, target } = this;
    const dx = target.x - camera.position.x;
    const dy = target.y - camera.position.y;
    const dz = target.z - camera.position.z;
    const slope = dy / Math.hypot(dx, dz);
    const half = Math.tan((fov * DEG) / 2);
    const down = frame.y * 2 - 1;
    camera.fov = fov;
    camera.rotation.set(upright ? 0 : Math.atan(slope) + Math.atan(down * half), Math.atan2(-dx, -dz), 0, 'YXZ');
    camera.updateProjectionMatrix();
    const { elements } = camera.projectionMatrix;
    elements[8] = 1 - frame.x * 2;
    if (upright) elements[9] = slope / half + down;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  private sample(distance: number): FlightSample {
    const f = Math.min(distance / SAMPLE, this.flight.length - 1.001);
    const a = this.flight[Math.floor(f)];
    const b = this.flight[Math.floor(f) + 1];
    const t = f - Math.floor(f);
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), route: lerp(a.route, b.route, t), z: lerp(a.z, b.z, t) };
  }
}

/** The running line, rounded off, and high enough to clear the towers of the wall runs. */
function planFlight(level: Level): FlightSample[] {
  const samples: FlightSample[] = [];
  const { path } = level;
  let carry = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    let d = carry;
    for (; d < length; d += SAMPLE) {
      const t = d / length;
      const x = lerp(a.x, b.x, t);
      const z = lerp(a.z, b.z, t);
      const route = lerp(a.y, b.y, t);
      let y = route + FLY_HEIGHT;
      for (const c of level.colliders) {
        const reach = Math.hypot(c.hw, c.hd) + 6;
        if (Math.hypot(c.x - x, c.z - z) < reach) y = Math.max(y, c.y1 + 3);
      }
      samples.push({ x, y, route, z });
    }
    carry = d - length;
  }
  // Two wide moving averages turn the corners of the line into gentle curves.
  return smooth(smooth(samples));
}

function smooth(samples: FlightSample[]): FlightSample[] {
  const reach = 4;
  return samples.map((_, i) => {
    const sum = { x: 0, y: 0, route: 0, z: 0 };
    for (let k = -reach; k <= reach; k++) {
      const s = samples[Math.min(samples.length - 1, Math.max(0, i + k))];
      sum.x += s.x;
      sum.y += s.y;
      sum.route += s.route;
      sum.z += s.z;
    }
    const n = reach * 2 + 1;
    return { x: sum.x / n, y: sum.y / n, route: sum.route / n, z: sum.z / n };
  });
}
