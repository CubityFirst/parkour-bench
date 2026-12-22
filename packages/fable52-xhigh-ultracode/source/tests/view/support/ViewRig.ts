/**
 * Test support for the first-person view: runs a player through the same frame loop as the
 * game (fixed ticks inside rendered frames of any length, interpolated with alpha) and feeds
 * the real `FirstPersonCamera` and `PlayerBody`, so the view can be measured frame by frame
 * at any frame rate without a browser.
 */
import { Vector3 } from 'three';
import type { Mesh, Object3D, PerspectiveCamera } from 'three';
import { FirstPersonCamera } from '../../../src/player/FirstPersonCamera';
import { PlayerBody } from '../../../src/player/PlayerBody';
import type { InputFrame, PlayerState } from '../../../src/player/PlayerTypes';
import type { CollisionWorld } from '../../../src/world/CollisionWorld';
import type { KeySource, Sim } from '../../support/TestWorld';

export type InputSource = (state: PlayerState) => InputFrame;

/** One rendered frame as the player would see it. */
export interface ViewSample {
  /** Seconds of rendered time since the rig was created. */
  time: number;
  x: number;
  y: number;
  z: number;
  /** Radians. */
  pitch: number;
  roll: number;
  /** Degrees. */
  fov: number;
  /** Feet height and simulated eye height at the moment the frame shows. */
  feetY: number;
  eyeHeight: number;
  /** View height minus (feet + simulated eye): everything the camera adds on top of the simulation. */
  offset: number;
  mode: PlayerState['mode'];
  grounded: boolean;
  speed: number;
}

export class ViewRig {
  readonly camera: FirstPersonCamera;
  readonly body: PlayerBody;
  readonly state: PlayerState;
  readonly samples: ViewSample[] = [];
  /** Seconds of rendered time. */
  time = 0;
  alpha = 1;
  yaw = 0;
  pitch = 0;

  private accumulator = 0;

  constructor(
    readonly sim: Sim,
    aspect = 16 / 9,
  ) {
    this.state = sim.state;
    this.camera = new FirstPersonCamera(aspect, sim.world);
    this.body = new PlayerBody(aspect, sim.world);
    this.yaw = sim.yaw;
    sim.player.onEvent((event) => {
      this.camera.handlePlayerEvent(event);
      this.body.handlePlayerEvent(event);
    });
  }

  /** One rendered frame of `dt` seconds with keys held (see `Sim.step`). */
  frame(dt: number, keys: KeySource = {}): ViewSample {
    const sim = this.sim;
    return this.advance(dt, () => {
      sim.step(typeof keys === 'function' ? keys(sim) : keys);
      this.yaw = sim.yaw;
      this.pitch = sim.pitch;
    });
  }

  /** One rendered frame of `dt` seconds driven by an input source, as `Game` drives a pilot. */
  frameFrom(dt: number, source: InputSource): ViewSample {
    return this.advance(dt, () => {
      const input = source(this.state);
      this.yaw = input.yaw;
      this.pitch = input.pitch;
      this.sim.player.step(input);
    });
  }

  /** Runs frames at `rate` Hz for `seconds`, or until `until` returns true after a frame. */
  run(rate: number, seconds: number, keys: KeySource = {}, until?: (sample: ViewSample) => boolean): boolean {
    const frames = Math.round(seconds * rate);
    for (let i = 0; i < frames; i++) {
      const sample = this.frame(1 / rate, keys);
      if (until !== undefined && until(sample)) return true;
    }
    return false;
  }

  /** What `Game.placePlayer` does: a new position with a settled view. */
  respawn(x: number, y: number, z: number, yaw = 0): void {
    this.sim.respawn({ x, y, z, yaw });
    this.yaw = yaw;
    this.pitch = 0;
    this.accumulator = 0;
    this.alpha = 1;
    this.camera.reset();
    this.body.reset();
  }

  /** The frame loop of `Game.onFrame` / `advanceSimulation`. */
  private advance(dt: number, tick: () => void): ViewSample {
    const fixedDt = this.sim.config.fixedDt;
    this.accumulator += dt;
    while (this.accumulator >= fixedDt) {
      this.accumulator -= fixedDt;
      this.camera.beginTick(this.state);
      tick();
    }
    this.alpha = this.accumulator / fixedDt;
    this.time += dt;

    const state = this.state;
    this.camera.update(dt, state, this.yaw, this.pitch, this.alpha);
    this.body.update(dt, state, this.camera.camera, this.yaw, this.pitch, this.alpha);

    const camera = this.camera.camera;
    const feetY = state.prevPosition.y + (state.position.y - state.prevPosition.y) * this.alpha;
    const eyeHeight = state.prevEyeHeight + (state.eyeHeight - state.prevEyeHeight) * this.alpha;
    const sample: ViewSample = {
      time: this.time,
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      pitch: camera.rotation.x,
      roll: camera.rotation.z,
      fov: camera.fov,
      feetY,
      eyeHeight,
      offset: camera.position.y - feetY - eyeHeight,
      mode: state.mode,
      grounded: state.grounded,
      speed: state.speed,
    };
    this.samples.push(sample);
    return sample;
  }
}

const corner = new Vector3();

/**
 * True when a corner or an edge midpoint of the camera's near plane lies inside a collider:
 * the frame would show the inside of the level.
 */
export function nearPlaneInsideWorld(rig: ViewRig, world: CollisionWorld): boolean {
  const camera = rig.camera.camera;
  camera.updateMatrixWorld();
  const halfHeight = camera.near * Math.tan((camera.fov * Math.PI) / 360);
  const halfWidth = halfHeight * camera.aspect;
  const margin = 1e-4;
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      corner.set(ix * halfWidth, iy * halfHeight, -camera.near).applyMatrix4(camera.matrixWorld);
      if (
        world.overlapsBounds(
          corner.x - margin,
          corner.y - margin,
          corner.z - margin,
          corner.x + margin,
          corner.y + margin,
          corner.z + margin,
        )
      ) {
        return true;
      }
    }
  }
  return false;
}

/** Changes from one sample to the next of a value picked from each. */
export function steps(samples: readonly ViewSample[], pick: (sample: ViewSample) => number): number[] {
  const result: number[] = [];
  for (let i = 1; i < samples.length; i++) result.push(pick(samples[i]) - pick(samples[i - 1]));
  return result;
}

export interface ScreenPoint {
  /** Normalised device coordinates: -1..1 across the frame. */
  x: number;
  y: number;
  /** Distance in front of the lens in metres. */
  depth: number;
}

const vertex = new Vector3();

/** Calls `visit` with every mesh under `root` that is visible and writes colour (the shadow figure does not). */
export function forEachDrawnMesh(root: Object3D, visit: (mesh: Mesh) => void): void {
  const walk = (object: Object3D): void => {
    if (!object.visible) return;
    const mesh = object as Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material) && mesh.material.colorWrite) visit(mesh);
    for (const child of object.children) walk(child);
  };
  walk(root);
}

/**
 * Calls `visit` with every vertex of every drawn mesh under `root`, as `camera` sees it.
 * `local` is the same vertex in the mesh's own space.
 */
export function forEachVisibleVertex(
  root: Object3D,
  camera: PerspectiveCamera,
  visit: (point: ScreenPoint, mesh: Mesh, local: Vector3) => void,
): void {
  root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const point: ScreenPoint = { x: 0, y: 0, depth: 0 };
  const local = new Vector3();
  forEachDrawnMesh(root, (mesh) => {
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      local.fromBufferAttribute(position, i);
      vertex.copy(local).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      // Distance along the line of sight, before the projection squashes it.
      point.depth = -vertex.z;
      vertex.applyMatrix4(camera.projectionMatrix);
      point.x = vertex.x;
      point.y = vertex.y;
      visit(point, mesh, local);
    }
  });
}

const edgeStart = new Vector3();
const edgeEnd = new Vector3();

/**
 * How many triangle edges of the drawn meshes under `root` pass through the camera's near
 * plane inside the frame: each one is a place where the picture shows a limb cut open.
 */
export function nearPlaneCuts(root: Object3D, camera: PerspectiveCamera): number {
  root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const halfHeight = camera.near * Math.tan((camera.fov * Math.PI) / 360);
  const halfWidth = halfHeight * camera.aspect;
  let cuts = 0;
  forEachDrawnMesh(root, (mesh) => {
    // Most meshes are nowhere near the lens: their bounding sphere settles it.
    const geometry = mesh.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere;
    if (sphere) {
      const reach = sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis();
      edgeStart.copy(sphere.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      if (-edgeStart.z - reach > camera.near) return;
    }
    const position = geometry.getAttribute('position');
    const index = geometry.getIndex();
    const corners = index ? index.count : position.count;
    for (let first = 0; first < corners; first += 3) {
      for (let edge = 0; edge < 3; edge++) {
        const a = first + edge;
        const b = first + ((edge + 1) % 3);
        edgeStart.fromBufferAttribute(position, index ? index.getX(a) : a);
        edgeEnd.fromBufferAttribute(position, index ? index.getX(b) : b);
        edgeStart.applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        edgeEnd.applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const startDepth = -edgeStart.z - camera.near;
        const endDepth = -edgeEnd.z - camera.near;
        if (startDepth > 0 === endDepth > 0) continue;
        edgeStart.lerp(edgeEnd, startDepth / (startDepth - endDepth));
        if (Math.abs(edgeStart.x) <= halfWidth && Math.abs(edgeStart.y) <= halfHeight) cuts++;
      }
    }
  });
  return cuts;
}
