/**
 * The player's own body as seen from inside it: two arms hung on the camera, legs standing in the
 * world under it, and a shadow that belongs to a whole person.
 *
 * What shows depends on what the body is doing. Standing or jogging, nothing is in view. A sprint
 * brings the forearms pumping into the bottom corners; a jump lifts them, a long fall reaches
 * them out, a landing knocks them down. A slide puts the legs out ahead, a wall run lays a hand
 * on the wall, a vault and a mantle plant hands on the thing being climbed. Looking down shows
 * the legs doing whatever the body is doing.
 *
 * The parts:
 *   BodyParts    the kit as meshes (one matte material, coloured per vertex from the palette)
 *   BodyMotion   what the body is doing, as eased weights, a stride phase and a landing spring
 *   BodyAnchors  where the surfaces being touched are, worked out from the simulation state
 *   BodyArms     the arms: a view model on the camera, kept in place on screen at any lens
 *   BodyLegs     the legs, hips, the top above them and the shadow-only torso: a model in the world at the feet
 *
 * The camera has to be part of the scene for the arms to be drawn; a camera that is not is put
 * there, and taken out again by `dispose()`.
 */
import * as THREE from 'three';
import { yawForwardX, yawForwardZ } from '../core/math';
import { BodyAnchors } from './BodyAnchors';
import { BodyArms } from './BodyArms';
import { BodyLegs } from './BodyLegs';
import { BodyMotion } from './BodyMotion';
import { BodyKit } from './BodyParts';
import type { PlayerEvent, PlayerState } from './PlayerTypes';
import { TUNING } from './Tuning';

/** Frames longer than this are treated as this long: every pose has long settled by then. */
const MAX_FRAME_TIME = 0.1;

export class PlayerBody {
  private readonly kit = new BodyKit();
  private readonly motion = new BodyMotion();
  private readonly anchors = new BodyAnchors();
  private readonly arms: BodyArms;
  private readonly legs: BodyLegs;
  /** True if the camera was an orphan and this body put it into the scene. */
  private readonly adoptedCamera: boolean;
  /** The simulation's live state, kept so that events can be read against it. */
  private state: Readonly<PlayerState> | null = null;
  private visible = true;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
  ) {
    this.adoptedCamera = camera.parent === null;
    if (this.adoptedCamera) scene.add(camera);
    this.arms = new BodyArms(camera, this.kit, this.motion, this.anchors);
    this.legs = new BodyLegs(scene, camera, this.kit, this.motion, this.anchors);
  }

  /** Feed of things the player did. Call for every event of every simulation tick. */
  onPlayerEvent(event: PlayerEvent): void {
    this.motion.onPlayerEvent(event);
    const state = this.state;
    if (!state) return;
    if (event.type === 'vault') {
      // Until the hull moves, the vault goes the way the simulation picks: along the run, or
      // from a standstill where the player looks.
      const running = this.motion.freeSpeed >= TUNING.INTERACT_LOOK_SPEED;
      this.anchors.beginVault(
        state,
        event.height,
        running ? this.motion.travelX : yawForwardX(state.yaw),
        running ? this.motion.travelZ : yawForwardZ(state.yaw),
      );
    } else if (event.type === 'mantle') {
      this.anchors.beginMantle(state, event.height, event.duration);
    }
  }

  /**
   * Pose the body for this rendered frame. Call after the camera has been placed for the frame,
   * with the same state, `alpha` and frame time the camera was given.
   */
  update(state: Readonly<PlayerState>, alpha: number, dt: number): void {
    this.state = state;
    if (!this.visible) return;
    const frameTime = dt > 0 ? Math.min(dt, MAX_FRAME_TIME) : 0;
    this.camera.updateWorldMatrix(true, false);
    this.motion.update(state, frameTime);
    this.anchors.update(state);
    // The legs first: a slide rests a hand on the thigh they have just placed.
    this.legs.update(state, alpha, frameTime);
    this.arms.update(state, frameTime);
  }

  /** Hides or shows the whole body, its shadow included. It comes back in the pose of the moment. */
  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.arms.root.visible = visible;
    this.legs.root.visible = visible;
    if (visible) this.reset();
  }

  /** Forget all motion (after a respawn or teleport): the next update snaps to the pose of its state. */
  reset(): void {
    this.motion.reset();
    this.anchors.reset();
    this.arms.reset();
    this.legs.reset();
  }

  dispose(): void {
    this.arms.root.removeFromParent();
    this.legs.root.removeFromParent();
    if (this.adoptedCamera && this.camera.parent === this.scene) this.scene.remove(this.camera);
    this.kit.dispose();
  }
}
