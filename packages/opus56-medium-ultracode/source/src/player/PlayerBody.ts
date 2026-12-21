import { type PerspectiveCamera, type Scene, Vector3 } from 'three';
import { FIXED_DT, MANTLE, MOVE } from '../config';
import {
  type MoveContext, poseAir, poseCrouch, poseMantle, poseOnFeet, poseSlide, poseVault, poseWallRun, poseZip,
} from './bodyMoves';
import { Pose, PoseBlender } from './bodyPose';
import { BodyRig } from './BodyRig';
import { approach, clamp, smoothstep } from './motion';
import type { MoveMode, PlayerEvent, PlayerState } from './PlayerState';

const MOVES: Record<MoveMode, (pose: Pose, context: MoveContext) => void> = {
  ground: poseOnFeet,
  crouch: poseCrouch,
  slide: poseSlide,
  air: poseAir,
  wallrun: poseWallRun,
  vault: poseVault,
  mantle: poseMantle,
  zip: poseZip,
};

/** How quickly each move takes over from the previous one, per second. */
const BLEND_RATE: Record<MoveMode, number> = {
  ground: 13, crouch: 12, slide: 13, air: 9, wallrun: 14, vault: 20, mantle: 22, zip: 13,
};

/** How far the body may turn away from the view to face where it is going. */
const MAX_TURN: Record<MoveMode, number> = {
  ground: 0.45, crouch: 0.3, slide: 0.8, air: 0.4, wallrun: 0.9, vault: 0.6, mantle: 0, zip: 1.9,
};

/** Hands land halfway through a vault, and this far ahead of the feet in a mantle. */
const VAULT_PLANT = 0.5;
const MANTLE_PLANT = 0.78;

/**
 * The runner's own arms and legs, animated procedurally. Each frame picks a
 * target pose for the current move, blends into it and hands it to the rig.
 * The whole body hangs from the camera position, so it can never lag behind
 * the view, and stays upright while the head looks around.
 */
export class PlayerBody {
  private readonly rig: BodyRig;
  private readonly target = new Pose();
  private readonly blender = new PoseBlender();
  private readonly context: MoveContext = {
    floor: 0, stridePhase: 0, effort: 0, travel: new Vector3(0, 0, -1), slope: 0, fall: 0, leadLeg: 1,
    wallSide: 0, wallNormal: new Vector3(), progress: 0, modeTime: 0, ledge: new Vector3(), ledgeKnown: false,
  };
  /** World position of the edge under the hands. */
  private readonly ledge = new Vector3();
  private mode: MoveMode | null = null;
  private turn = 0;

  constructor(scene: Scene, private readonly camera: PerspectiveCamera) {
    this.rig = new BodyRig(scene);
  }

  setVisible(visible: boolean): void {
    this.rig.setVisible(visible);
  }

  reset(): void {
    this.mode = null;
    this.turn = 0;
    this.context.effort = 0;
    this.context.fall = 0;
    this.context.ledgeKnown = false;
  }

  handleEvent(event: PlayerEvent): void {
    // Leap from whichever foot touched the ground last.
    if (event.type === 'step') this.context.leadLeg = event.foot === 1 ? -1 : 1;
    else if (event.type === 'vault' || event.type === 'mantle') this.context.ledgeKnown = false;
  }

  update(state: PlayerState, yaw: number, _pitch: number, dt: number): void {
    const { context, target, blender, camera } = this;
    const changed = state.mode !== this.mode;
    const foundLedge = !context.ledgeKnown && this.findLedge(state, yaw);

    this.updateTurn(state, yaw, dt);
    const bodyYaw = yaw + this.turn;
    this.updateContext(state, bodyYaw, changed, dt);
    MOVES[state.mode](target, context);

    if (this.mode === null) blender.snap(target);
    else if (changed || foundLedge) blender.begin(target, BLEND_RATE[state.mode]);
    this.mode = state.mode;
    blender.update(target, dt);
    if (state.mode === 'mantle' && context.ledgeKnown) this.liftHandsOverLedge(state.modeTime);
    this.rig.apply(blender.output, camera.position, bodyYaw);
  }

  /**
   * Hands that start below the edge would blend straight through the solid
   * ledge and vanish in it, so they are brought over the top instead.
   */
  private liftHandsOverLedge(modeTime: number): void {
    const surface = this.context.ledge.y + PALM_CLEARANCE;
    const amount = smoothstep(0, 0.05, modeTime);
    for (const wrist of this.blender.output.wrist) wrist.y += Math.max(0, surface - wrist.y) * amount;
  }

  dispose(): void {
    this.rig.dispose();
  }

  /** Turns the body towards its path, except when running backwards. */
  private updateTurn(state: PlayerState, yaw: number, dt: number): void {
    const { velocity, mode } = state;
    let wanted = 0;
    if (state.horizontalSpeed > 1) {
      const offset = Math.atan2(-velocity.x, -velocity.z) - yaw;
      const angle = Math.atan2(Math.sin(offset), Math.cos(offset));
      // Past a right angle on foot the runner backs up instead of turning.
      const facing = mode === 'ground' || mode === 'crouch' || mode === 'air' ? smoothstep(-0.1, 0.4, Math.cos(angle)) : 1;
      wanted = clamp(angle, -MAX_TURN[mode], MAX_TURN[mode]) * facing;
    }
    this.turn = this.mode === null ? wanted : approach(this.turn, wanted, 11, dt);
  }

  private updateContext(state: PlayerState, bodyYaw: number, changed: boolean, dt: number): void {
    const { context, camera } = this;
    const { velocity } = state;
    // The simulated height is exact while grounded. Smoothed, so stepping onto
    // a kerb moves the feet without a jump; a new move blends in regardless.
    const floor = state.position.y - camera.position.y;
    context.floor = changed ? floor : approach(context.floor, floor, 28, dt);
    context.stridePhase = state.stridePhase;
    context.modeTime = state.modeTime;
    context.progress = state.actionProgress;
    context.wallSide = state.wallSide;

    const effort = clamp(state.horizontalSpeed / MOVE.sprintSpeed, 0, 1);
    context.effort = approach(context.effort, effort, 12, dt);
    context.fall = approach(context.fall, smoothstep(-1, 9, -velocity.y), 10, dt);

    if (state.horizontalSpeed > 0.5) {
      toBody(context.travel.set(velocity.x, 0, velocity.z).normalize(), bodyYaw);
      context.slope = velocity.y / state.horizontalSpeed;
    }
    toBody(context.wallNormal.copy(state.wallNormal), bodyYaw);
    toBody(context.ledge.subVectors(this.ledge, camera.position), bodyYaw);
  }

  /**
   * Works out where the obstacle's edge is from two early samples of a vault or
   * mantle, whose paths are known curves, so the hands land on the real surface
   * without the body having to query the collision world. The very first step
   * still contains some of the jump before it, so it is skipped.
   */
  private findLedge(state: PlayerState, yaw: number): boolean {
    const { mode, actionProgress: progress, position, previousPosition } = state;
    if ((mode !== 'vault' && mode !== 'mantle') || state.modeTime < FIXED_DT * 1.5) return false;
    const step = (progress * FIXED_DT) / state.modeTime;
    const climbed = climbCurve(mode, progress);
    const gained = climbed - climbCurve(mode, progress - step);
    if (gained < 1e-4) return false;

    const height = (position.y - previousPosition.y) / gained;
    const { ledge } = this;
    if (mode === 'vault') {
      const remaining = (VAULT_PLANT - progress) / step;
      ledge.subVectors(position, previousPosition).multiplyScalar(remaining).add(position);
    } else {
      ledge.set(position.x - Math.sin(yaw) * MANTLE_PLANT, 0, position.z - Math.cos(yaw) * MANTLE_PLANT);
    }
    ledge.y = position.y + height * (1 - climbed) - LEDGE_CLEARANCE;
    this.context.ledgeKnown = height < MANTLE.maxHeight + 1;
    return this.context.ledgeKnown;
  }
}

/** The scripted paths pass this far above the surface. */
const LEDGE_CLEARANCE = 0.05;
/** Wrist above the surface that a flat palm rests on. */
const PALM_CLEARANCE = 0.03;

/** Share of the climb done at a given progress, matching ParkourSystem. */
function climbCurve(mode: 'vault' | 'mantle', progress: number): number {
  if (mode === 'vault') return smoothstep(0, 0.3, progress);
  const left = 1 - clamp(progress / 0.62, 0, 1);
  return 1 - left * left;
}

/** Rotates a world direction into a frame turned by `yaw`. */
function toBody(vector: Vector3, yaw: number): void {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  vector.set(vector.x * cos - vector.z * sin, vector.y, vector.x * sin + vector.z * cos);
}
