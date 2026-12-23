/**
 * The first-person arms: a view model hung on the camera.
 *
 * RIG SPACE. Poses are authored in the camera's own axes (x right, y up, -z ahead) as they look
 * through a 70 degree lens. The rig is then squashed along the view axis by the ratio of that lens
 * to the camera's current one, which makes every point project to the same place on screen
 * whatever the field of view is doing: the hands keep their place and their size in the frame
 * while the world around them widens with speed. Sideways and vertical distances stay in real
 * metres, so the arms stay inside the collision hull, and a wider lens only pulls them closer in
 * depth, never further across.
 *
 * THREE KINDS OF POSE, all mixed by the eased weights of BodyMotion:
 *  - Shown poses (sprint pump, air, fall, the free arm of a wall run) are fixed rig-space
 *    targets: they are composed for the frame and sit in the same place on screen at any pitch.
 *  - The resting pose belongs to the body, not to the view: the arm hangs from the shoulder by
 *    the hip and swings with the stride, wherever the player looks, which is what its shadow
 *    shows. The view itself never shows a resting arm: an arm is drawn only as far as a move has
 *    taken it over, so looking down finds the legs with nothing hanging in front of them.
 *  - Planted poses (wall run, vault, mantle, and the slide's hand on the thigh) start from a
 *    point on a real surface in world space, brought into rig space through the rig's full
 *    matrix, so the hand lies on the surface the player sees.
 *
 * Each arm is driven from the hand: a pose gives the wrist position, the direction of the
 * fingers, the direction the back of the hand faces and the direction of the forearm. The upper
 * arm only links the elbow to an unseen shoulder, and both arm bones stretch to span their joints.
 */
import * as THREE from 'three';
import { DEG2RAD, TAU, angleDelta, clamp, damp, lerp, smoothstep } from '../core/math';
import type { BodyAnchors } from './BodyAnchors';
import { orientForwardUp, spanLimb } from './BodyMath';
import type { BodyMotion } from './BodyMotion';
import { ARM, HIP_RADIUS, KNEE_RADIUS } from './BodyParts';
import type { BodyKit } from './BodyParts';
import type { PlayerState } from './PlayerTypes';

/** Tangent of half the vertical field of view the poses are authored for. */
const RIG_TAN = Math.tan(35 * DEG2RAD);
/** Limits of the depth squash, for lenses far outside the game's 70 to 110 degree range. */
const SQUASH_MIN = 0.42;
const SQUASH_MAX = 1.1;
/** Windows narrower than this aspect ratio pull the arms inward so the hands stay in frame. */
const FULL_WIDTH_ASPECT = 4 / 3;

type Triple = readonly [number, number, number];

interface ArmPose {
  wrist: THREE.Vector3;
  fingers: THREE.Vector3;
  back: THREE.Vector3;
  forearm: THREE.Vector3;
}

/** A pose of the right arm; the left arm is the same pose with x flipped. Directions are normalised here. */
function pose(wrist: Triple, fingers: Triple, back: Triple, forearm: Triple): ArmPose {
  return {
    wrist: new THREE.Vector3(...wrist),
    fingers: new THREE.Vector3(...fingers).normalize(),
    back: new THREE.Vector3(...back).normalize(),
    forearm: new THREE.Vector3(...forearm).normalize(),
  };
}

// ---- shown poses, in rig space

/** The two ends of the sprint swing: hand back by the hip, and hand driven up into the corner of the frame. */
const PUMP_BACK = pose([0.23, -0.45, -0.06], [0, -0.5, -0.87], [0.9, 0.4, 0], [0, -0.35, -0.94]);
const PUMP_FRONT = pose([0.24, -0.225, -0.42], [-0.12, 0.2, -0.97], [0.3, 0.85, 0.4], [-0.04, 0.42, -0.9]);
/** Jump: hands lifted and a little apart, palms down. Long fall: reaching further out. */
const AIR = pose([0.235, -0.225, -0.37], [0.1, 0.02, -0.99], [0.12, 0.98, 0.12], [0.05, 0.3, -0.95]);
const FALL = pose([0.235, -0.21, -0.46], [0.1, 0.02, -0.99], [0.1, 0.98, 0.15], [0.04, 0.36, -0.93]);
/** Wall run: the arm away from the wall, held out for balance. */
const WALL_FREE = pose([0.225, -0.205, -0.38], [0.15, 0, -0.99], [0.2, 0.97, 0.1], [0.12, 0.3, -0.95]);
/** Forward bulge of the sprint swing at its midpoint: the hand travels an arc, not a chord. */
const PUMP_ARC = 0.035;

// ---- the resting arm, in body space: from the eye, x right, y up, +z behind

/** Where the unseen upper arm starts, for the right arm. */
const SHOULDER: Triple = [0.2, -0.22, 0.03];
/** The hand hangs by the hip... */
const REST_WRIST: Triple = [0.235, -0.74, 0.03];
/** ...comes up as the elbow bends with pace, and swings this far either way with the stride. */
const REST_LIFT = 0.1;
const REST_SWING = 0.13;
/** Forearm of the hanging arm at a standstill, and bent for a run. */
const REST_FOREARM_STILL = new THREE.Vector3(0, -0.93, -0.36).normalize();
const REST_FOREARM_STRIDE = new THREE.Vector3(0, -0.5, -0.87).normalize();
/** An arm is drawn solid once this share of its pose comes from a move, and not at all at rest. */
const SHOWN_BY = 0.25;
/** The shoulder of an arm in view keeps this far under the frame's bottom edge (rig metres). */
const SHOULDER_TUCK = 0.08;

// ---- planted poses

/** Wall run: where the palm would like to be before it is moved onto the wall (right arm, rig space). */
const WALL_PALM: Triple = [0.27, -0.24, -0.47];
/** The wall hand points along the direction of travel, tipped up by this much. */
const WALL_FINGERS_ALONG = 0.94;
const WALL_FINGERS_UP = 0.34;
const WALL_FOREARM = new THREE.Vector3(0.42, 0.3, -0.86).normalize();

/** Mantle: the palms rest this far in from the ledge's edge and this far either side of the body. */
const MANTLE_INSET = 0.075;
const MANTLE_SPREAD = 0.17;
/** Planted fingers turn inward (mantle) or outward (vault) by this much, as a share of the forward direction. */
const MANTLE_TOE_IN = 0.18;
const VAULT_TOE_OUT = 0.25;

/**
 * Slide: the left hand rests on the left thigh, by the knee. Its place is given in the thigh's
 * own frame: how far along from the hip to the knee the palm lies, how far round from the front
 * of the thigh (its top, with the knee up) toward the outside of the leg, and how far its
 * underside is held off the cloth (the glove is arched, so this is what sets the heel of the
 * hand and the fingertips down on the leg).
 */
const THIGH_PALM_ALONG = 0.8;
const THIGH_PALM_ROUND = 6 * DEG2RAD;
const THIGH_PALM_LIFT = 0.03;
/** The fingers point at the knee, turned this far in toward the other leg, and dip this far over it. */
const THIGH_FINGERS_IN = 30 * DEG2RAD;
const THIGH_FINGERS_DIP = 6 * DEG2RAD;
/** The elbow hangs beside the hip: this share of the way along the thigh, this far in front of it and this far out from it. */
const THIGH_ELBOW_ALONG = 0.1;
const THIGH_ELBOW_FRONT = 0.1;
const THIGH_ELBOW_OUT = 0.13;
/**
 * The hand is on the thigh by the time the slide has come in this far, and stays on it until
 * the slide has gone out this far: it is there before the knee is up and leaves after it is down.
 */
const THIGH_HOLD_BY = 0.6;
/**
 * On its way there and back the palm is aimed this far off the thigh for each share of the way
 * still to go, so the hand comes down onto the leg and lifts off it in an arc (a quarter of this
 * at the halfway point) and does not cut through the knee that is coming up or going down.
 */
const THIGH_LIFT_OFF = 0.3;
const THIGH_ROUND_COS = Math.cos(THIGH_PALM_ROUND);
const THIGH_ROUND_SIN = Math.sin(THIGH_PALM_ROUND);
const THIGH_IN_COS = Math.cos(THIGH_FINGERS_IN);
const THIGH_IN_SIN = Math.sin(THIGH_FINGERS_IN);
const THIGH_DIP_COS = Math.cos(THIGH_FINGERS_DIP);
const THIGH_DIP_SIN = Math.sin(THIGH_FINGERS_DIP);

/** A hand on a ledge holds on while its spot is within this distance of the shoulder (metres, world)... */
const REACH = 0.85;
/** ...and has let go completely this much further out. */
const REACH_FADE = 0.3;
/** The vault hand pushes off once its spot is this far behind the shoulder, and may plant again once a spot is this far ahead. */
const VAULT_PASSED = 0.3;
const VAULT_AHEAD = 0.15;
const RELEASE_RATE = 14;

/**
 * A hand on a vault or a ledge is drawn on the line of sight to its spot, so it looks planted
 * there however far the spot is: no further from the eye than SIGHT_DISTANCE (rig metres), and,
 * once the spot has gone out of the frame, held at the frame's edge on the side it left by.
 * Limits are shares of the way from the middle of the frame to its bottom, top and (at 4:3) side.
 */
const SIGHT_DISTANCE = 0.6;
const SIGHT_MIN_DEPTH = 1e-3;
const SIGHT_LOW = 0.85;
const SIGHT_HIGH = 0.8;
const SIGHT_WIDE = 0.8;

/** Elbow of a planted arm: sag below the shoulder-to-wrist line, or hang under a hand held high. */
const ELBOW_SAG = 0.25;
const ELBOW_UNDER_HAND = new THREE.Vector3(-0.07, 0.96, -0.26).normalize();
const HIGH_HAND_FROM = -0.35;
const HIGH_HAND_TO = -0.05;

/** Share of the landing dip that also pulls the hands back toward the body. */
const DIP_PULL_BACK = 0.35;

/**
 * Nothing may show closer to the lens than this (rig depth; the squash halves it at the widest
 * lens). A joint that would is eased down below the bottom of the frame instead.
 */
const SAFE_DEPTH = 0.27;
const SAFE_FADE = 0.06;
const SAFE_MARGIN = 0.07;

/** Lag of the whole rig behind the view: seconds of turn it trails by, and its hard limits. */
const LAG_SECONDS = 0.018;
const LAG_MAX_ANGLE = 2 * DEG2RAD;
const LAG_MAX_OFFSET = 0.02;
const LAG_RATE = 16;
/** Sideways shift per radian of yaw lag, and share of the landing dip the rig sinks by. */
const LAG_SIDE_PER_ANGLE = 0.17;
const LAG_DROP_SHARE = 0.25;

const EPSILON = 1e-4;
const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class BodyArms {
  /** Child of the camera; everything inside is in rig space. */
  readonly root = new THREE.Group();

  private readonly rigToWorld = new THREE.Matrix4();
  private readonly worldToRig = new THREE.Matrix4();
  /** From the body's own frame (at the eye, turned with the view's yaw only) into rig space. */
  private readonly bodyToRig = new THREE.Matrix4();

  private lagYaw = 0;
  private lagPitch = 0;
  private lastYaw = 0;
  private lastPitch = 0;
  private snapPending = true;
  /** The simulation is in a slide this frame; the eased weight of the slide trails it both ways. */
  private sliding = false;
  /** The body has gone past the spot the vault hand was planted on. */
  private vaultPassed = false;
  /** Eased 0..1 version of `vaultPassed`: a hand that has pushed off does not reach forward again. */
  private vaultRelease = 0;

  // ---- the pose being mixed for the arm in hand
  private readonly wrist = new THREE.Vector3();
  private readonly fingers = new THREE.Vector3();
  private readonly back = new THREE.Vector3();
  private readonly forearm = new THREE.Vector3();
  private totalWeight = 0;
  private plantedWeight = 0;

  // ---- scratch
  private readonly shoulder = new THREE.Vector3();
  private readonly shoulderWorld = new THREE.Vector3();
  private readonly elbow = new THREE.Vector3();
  private readonly palmWorld = new THREE.Vector3();
  private readonly fingersWorld = new THREE.Vector3();
  private readonly normalWorld = new THREE.Vector3();
  private readonly poseWrist = new THREE.Vector3();
  private readonly poseFingers = new THREE.Vector3();
  private readonly poseBack = new THREE.Vector3();
  private readonly poseForearm = new THREE.Vector3();
  private readonly reachLine = new THREE.Vector3();
  private readonly thighAxis = new THREE.Vector3();
  private readonly thighFront = new THREE.Vector3();
  private readonly thighOut = new THREE.Vector3();
  private readonly thighOff = new THREE.Vector3();
  private readonly thighFlat = new THREE.Vector3();
  private readonly elbowSpot = new THREE.Vector3();
  private readonly bodyToWorld = new THREE.Matrix4();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly kit: BodyKit,
    private readonly motion: BodyMotion,
    private readonly anchors: BodyAnchors,
  ) {
    this.root.name = 'body:arms';
    for (const arm of kit.arms) this.root.add(arm.upper, arm.forearm, arm.hand);
    camera.add(this.root);
  }

  /** Drop all lag; the next update starts with the rig square to the view. */
  reset(): void {
    this.snapPending = true;
  }

  /** The camera's world matrix must be current. */
  update(state: Readonly<PlayerState>, dt: number): void {
    this.sliding = state.mode === 'slide';
    this.updateRoot(state, dt);
    this.updateVaultRelease(state, dt);
    this.solveArm(0, -1);
    this.solveArm(1, 1);
    this.snapPending = false;
  }

  // ------------------------------------------------------------------ the rig as a whole

  /** Squash for the current lens, the small lag behind the view, and the matrices to and from the world. */
  private updateRoot(state: Readonly<PlayerState>, dt: number): void {
    const camera = this.camera;
    const projection = camera.projectionMatrix.elements;
    // Read from the projection itself so zoom and any view offset are accounted for.
    const lensTan = 1 / projection[5];
    const aspect = projection[5] / projection[0];
    const squash = clamp(RIG_TAN / lensTan, SQUASH_MIN, SQUASH_MAX);
    const narrow = Math.min(1, aspect / FULL_WIDTH_ASPECT);

    if (this.snapPending) {
      this.lagYaw = 0;
      this.lagPitch = 0;
    } else if (dt > 0) {
      const yawRate = angleDelta(this.lastYaw, state.yaw) / dt;
      const pitchRate = (state.pitch - this.lastPitch) / dt;
      // Turning left leaves the arms a touch to the right; looking up leaves them a touch low.
      this.lagYaw = damp(this.lagYaw, clamp(-yawRate * LAG_SECONDS, -LAG_MAX_ANGLE, LAG_MAX_ANGLE), LAG_RATE, dt);
      this.lagPitch = damp(this.lagPitch, clamp(-pitchRate * LAG_SECONDS, -LAG_MAX_ANGLE, LAG_MAX_ANGLE), LAG_RATE, dt);
    }
    this.lastYaw = state.yaw;
    this.lastPitch = state.pitch;

    const drop = clamp(this.motion.landing.position * LAG_DROP_SHARE, -LAG_MAX_OFFSET, LAG_MAX_OFFSET);
    const root = this.root;
    root.position.set(-this.lagYaw * LAG_SIDE_PER_ANGLE, -drop, 0);
    root.rotation.set(this.lagPitch, this.lagYaw, 0);
    root.scale.set(narrow, 1, squash);
    root.updateMatrix();
    this.rigToWorld.multiplyMatrices(camera.matrixWorld, root.matrix);
    this.worldToRig.copy(this.rigToWorld).invert();

    const view = camera.matrixWorld.elements;
    this.bodyToWorld.makeRotationY(state.yaw).setPosition(view[12], view[13], view[14]);
    this.bodyToRig.multiplyMatrices(this.worldToRig, this.bodyToWorld);
  }

  /** Tracks whether the body has passed the spot the vault hand is planted on. */
  private updateVaultRelease(state: Readonly<PlayerState>, dt: number): void {
    const anchors = this.anchors;
    if (!anchors.vaultKnown) {
      this.vaultPassed = false;
      this.vaultRelease = 0;
      return;
    }
    this.shoulderWorld.set(-SHOULDER[0], SHOULDER[1], SHOULDER[2]).applyMatrix4(this.bodyToWorld);
    const ahead =
      (anchors.vaultPlant.x - this.shoulderWorld.x) * anchors.vaultDirX +
      (anchors.vaultPlant.z - this.shoulderWorld.z) * anchors.vaultDirZ;
    if (ahead < -VAULT_PASSED) this.vaultPassed = true;
    else if (ahead > VAULT_AHEAD && state.mode === 'vault') this.vaultPassed = false;
    const target = this.vaultPassed ? 1 : 0;
    this.vaultRelease = this.snapPending ? target : damp(this.vaultRelease, target, RELEASE_RATE, dt);
  }

  // ------------------------------------------------------------------ one arm

  private solveArm(index: 0 | 1, side: -1 | 1): void {
    const motion = this.motion;
    const anchors = this.anchors;
    this.wrist.set(0, 0, 0);
    this.fingers.set(0, 0, 0);
    this.back.set(0, 0, 0);
    this.forearm.set(0, 0, 0);
    this.totalWeight = 0;
    this.plantedWeight = 0;

    // The shoulder belongs to the body, wherever the view points.
    this.shoulderWorld.set(SHOULDER[0] * side, SHOULDER[1], SHOULDER[2]).applyMatrix4(this.bodyToWorld);
    this.shoulder.copy(this.shoulderWorld).applyMatrix4(this.worldToRig);

    if (motion.sprint > EPSILON) this.mixPump(side);
    this.mix(AIR, side, motion.armsAir * (1 - motion.fall));
    this.mix(FALL, side, motion.armsAir * motion.fall);

    const touching = side < 0 ? motion.wallLeft : motion.wallRight;
    const away = side < 0 ? motion.wallRight : motion.wallLeft;
    this.mix(WALL_FREE, side, away);
    if (touching > EPSILON && anchors.wallKnown) this.mixWallHand(side, touching);

    if (side < 0) {
      if (motion.vault > EPSILON && anchors.vaultKnown) this.mixVaultHand(side);
    } else {
      // The free arm of a vault swings out as it does in a jump.
      this.mix(AIR, side, motion.vault);
    }
    if (motion.mantle > EPSILON && anchors.mantleKnown) this.mixMantleHand(side);

    // Whatever weight the moves leave over belongs to the resting arm; too much is shared out.
    let shown = smoothstep(0, SHOWN_BY, this.totalWeight);
    const moves = Math.min(this.totalWeight, 1);
    if (this.totalWeight < 1 - EPSILON) this.mixRest(side, 1 - this.totalWeight);
    this.wrist.divideScalar(this.totalWeight);
    let planted = this.plantedWeight / this.totalWeight;
    if (this.fingers.lengthSq() < EPSILON) this.fingers.set(0, 0, -1);
    if (this.back.lengthSq() < EPSILON) this.back.set(0, 1, 0);
    if (this.forearm.lengthSq() < EPSILON) this.forearm.set(0, 0, -1);
    this.fingers.normalize();
    this.back.normalize();
    this.forearm.normalize();

    // A slide lays the left hand on the thigh. That takes the arm over from whatever else it was
    // doing: the other poses are made for the frame, and any share of them left in the mix pulls
    // the hand off the leg and into it. Only a move that follows the slide keeps a hand it has
    // put on the world.
    let onThigh = 0;
    if (side < 0 && anchors.thighKnown) {
      const hold = smoothstep(0, THIGH_HOLD_BY, motion.slide) * (this.sliding ? 1 : 1 - planted);
      if (hold > EPSILON) {
        // Shared out against the moves the hand comes from or goes to, not against the resting
        // arm: an arm that is not on show has no pose to go to, and the hand fades in and out
        // where it lies on the leg.
        onThigh = this.layThighHand(hold / (hold + (1 - hold) * moves));
        planted += (1 - planted) * onThigh;
        shown = Math.max(shown, smoothstep(0, SHOWN_BY, hold));
      }
    }

    // A landing knocks free hands down and in; a hand on a surface stays where it is.
    const dip = motion.landing.position * (1 - planted);
    this.wrist.y -= dip;
    this.wrist.z += dip * DIP_PULL_BACK;

    // An arm that lies on the body's own leg is as far from the lens as the leg is, and stays
    // where the leg is: eased down, its forearm would swing into the thigh it runs along.
    const free = 1 - onThigh;
    this.keepClearOfLens(this.wrist, free);
    this.elbow.copy(this.wrist).addScaledVector(this.forearm, -ARM.forearmLength);
    this.keepClearOfLens(this.elbow, free);

    // A steep look down would bring the shoulder of an arm on show into the frame from below.
    this.shoulder.y -= this.aboveFrameBottom(this.shoulder, SHOULDER_TUCK) * shown;
    this.kit.setArmOpacity(index, shown);

    const arm = this.kit.arms[index];
    arm.hand.position.copy(this.wrist);
    orientForwardUp(arm.hand.quaternion, this.fingers, this.back);
    spanLimb(arm.forearm, this.elbow, this.wrist, ARM.forearmLength);
    spanLimb(arm.upper, this.shoulder, this.elbow, ARM.upperLength);
  }

  /** Adds a fixed pose to the mix. */
  private mix(source: ArmPose, side: -1 | 1, weight: number): void {
    if (weight <= EPSILON) return;
    this.wrist.x += source.wrist.x * side * weight;
    this.wrist.y += source.wrist.y * weight;
    this.wrist.z += source.wrist.z * weight;
    this.fingers.x += source.fingers.x * side * weight;
    this.fingers.y += source.fingers.y * weight;
    this.fingers.z += source.fingers.z * weight;
    this.back.x += source.back.x * side * weight;
    this.back.y += source.back.y * weight;
    this.back.z += source.back.z * weight;
    this.forearm.x += source.forearm.x * side * weight;
    this.forearm.y += source.forearm.y * weight;
    this.forearm.z += source.forearm.z * weight;
    this.totalWeight += weight;
  }

  /** Adds the pose held in the `pose*` scratch vectors (already on the right side) to the mix. */
  private mixScratch(weight: number): void {
    this.wrist.addScaledVector(this.poseWrist, weight);
    this.fingers.addScaledVector(this.poseFingers, weight);
    this.back.addScaledVector(this.poseBack, weight);
    this.forearm.addScaledVector(this.poseForearm, weight);
    this.totalWeight += weight;
  }

  /** How far forward this arm is in its swing, -1..1: each hand goes forward with the opposite foot. */
  private swingOf(side: -1 | 1): number {
    return Math.cos(TAU * (this.motion.stride - (side > 0 ? 0.5 : 0)));
  }

  /**
   * The resting arm: hanging from the shoulder by the hip, the elbow bending and the hand
   * swinging with the stride as the pace picks up. Posed in body space, so it stays with the body
   * when the view pitches.
   */
  private mixRest(side: -1 | 1, weight: number): void {
    const gait = this.motion.gait;
    const swing = this.swingOf(side) * gait;
    this.poseWrist
      .set(REST_WRIST[0] * side, REST_WRIST[1] + REST_LIFT * gait, REST_WRIST[2] - REST_SWING * swing)
      .applyMatrix4(this.bodyToRig);
    this.poseForearm.lerpVectors(REST_FOREARM_STILL, REST_FOREARM_STRIDE, gait).transformDirection(this.bodyToRig);
    // A loose hand carries on along the forearm, thumb forward: its back faces away from the body.
    this.poseFingers.copy(this.poseForearm);
    this.poseBack.set(side, 0, 0).transformDirection(this.bodyToRig);
    this.mixScratch(weight);
  }

  /**
   * Sprint: each hand swings between the hip and the lower corner of the frame, opposite to its
   * own leg (the right hand is up as the left foot lands, at stride phase 0.5).
   */
  private mixPump(side: -1 | 1): void {
    const swing = 0.5 + 0.5 * this.swingOf(side);
    this.poseWrist.lerpVectors(PUMP_BACK.wrist, PUMP_FRONT.wrist, swing);
    this.poseWrist.z -= PUMP_ARC * Math.sin(Math.PI * swing);
    this.poseFingers.lerpVectors(PUMP_BACK.fingers, PUMP_FRONT.fingers, swing);
    this.poseBack.lerpVectors(PUMP_BACK.back, PUMP_FRONT.back, swing);
    this.poseForearm.lerpVectors(PUMP_BACK.forearm, PUMP_FRONT.forearm, swing);
    this.flipScratch(side);
    this.mixScratch(this.motion.sprint);
  }

  private flipScratch(side: -1 | 1): void {
    if (side > 0) return;
    this.poseWrist.x = -this.poseWrist.x;
    this.poseFingers.x = -this.poseFingers.x;
    this.poseBack.x = -this.poseBack.x;
    this.poseForearm.x = -this.poseForearm.x;
  }

  /** Wall run: the palm is moved straight onto the wall from where it would like to be. */
  private mixWallHand(side: -1 | 1, weight: number): void {
    const anchors = this.anchors;
    const palm = this.palmWorld.set(WALL_PALM[0] * side, WALL_PALM[1], WALL_PALM[2]).applyMatrix4(this.rigToWorld);
    const off = palm.x * anchors.wallNormalX + palm.z * anchors.wallNormalZ - anchors.wallOffset;
    palm.x -= anchors.wallNormalX * off;
    palm.z -= anchors.wallNormalZ * off;
    this.fingersWorld
      .set(anchors.wallAlongX * WALL_FINGERS_ALONG, WALL_FINGERS_UP, anchors.wallAlongZ * WALL_FINGERS_ALONG)
      .normalize();
    this.normalWorld.set(anchors.wallNormalX, 0, anchors.wallNormalZ);
    const hold = this.plantScratch();
    this.poseForearm.copy(WALL_FOREARM);
    this.poseForearm.x *= side;
    this.mixPlanted(weight * hold);
  }

  /**
   * Vault: the left hand goes to its spot on top of the obstacle as soon as the vault begins,
   * takes the body's weight there while it passes over, and pushes off once the spot is behind.
   */
  private mixVaultHand(side: -1 | 1): void {
    const anchors = this.anchors;
    this.palmWorld.copy(anchors.vaultPlant);
    // Fingers along the direction of travel, turned a little outward (to the left).
    this.fingersWorld
      .set(anchors.vaultDirX + anchors.vaultDirZ * VAULT_TOE_OUT, 0, anchors.vaultDirZ - anchors.vaultDirX * VAULT_TOE_OUT)
      .normalize();
    this.normalWorld.copy(WORLD_UP);
    this.plantScratch();
    this.keepInSight(this.poseWrist);
    this.aimForearmFromShoulder(side);
    this.mixPlanted(this.motion.vault * (1 - this.vaultRelease));
  }

  /** Mantle: both palms on the ledge, either side of the body, while it is within arm's reach. */
  private mixMantleHand(side: -1 | 1): void {
    const anchors = this.anchors;
    const inX = anchors.mantleInX;
    const inZ = anchors.mantleInZ;
    // Right of the direction into the ledge (dx, dz) is (-dz, dx).
    const across = side * MANTLE_SPREAD;
    this.palmWorld.set(
      anchors.mantleEdge.x + inX * MANTLE_INSET - inZ * across,
      anchors.mantleEdge.y,
      anchors.mantleEdge.z + inZ * MANTLE_INSET + inX * across,
    );
    this.fingersWorld.set(inX + inZ * side * MANTLE_TOE_IN, 0, inZ - inX * side * MANTLE_TOE_IN).normalize();
    this.normalWorld.copy(WORLD_UP);
    const hold = this.plantScratch();
    this.keepInSight(this.poseWrist);
    this.aimForearmFromShoulder(side);
    this.mixPlanted(this.motion.mantle * hold);
  }

  /**
   * Slide: lays the left hand on the left thigh, where the legs have just drawn it, over the
   * pose mixed so far. The spot belongs to the leg, not to the frame: in a slide the body keeps
   * its line while the head is free to turn, and a hand held in the frame is swept through the
   * knee by every turn of the view. `share` is how much of the pose the thigh takes, 0..1;
   * returns what it took.
   */
  private layThighHand(share: number): number {
    const anchors = this.anchors;
    const axis = this.thighAxis.subVectors(anchors.thighKnee, anchors.thighHip);
    const length = axis.length();
    if (length < EPSILON) return 0;
    axis.divideScalar(length);
    // The thigh's own frame: `out` is square to it and points away from the other leg, `front`
    // is square to both. The front of the thigh is its top once the knee is up, and it is the
    // same side of the leg however the leg is bent, so the hand has one place on it all the way
    // from a stride to a slide and back.
    const out = this.thighOut.set(anchors.thighOutX, 0, anchors.thighOutZ);
    out.addScaledVector(axis, -out.dot(axis));
    if (out.lengthSq() < EPSILON) return 0;
    out.normalize();
    const front = this.thighFront.crossVectors(axis, out);

    // Out of the cloth under the palm, and along the cloth the way the fingers lie.
    const off = this.thighOff.copy(front).multiplyScalar(THIGH_ROUND_COS).addScaledVector(out, THIGH_ROUND_SIN);
    const flat = this.thighFlat
      .copy(front)
      .multiplyScalar(THIGH_ROUND_SIN)
      .addScaledVector(out, -THIGH_ROUND_COS)
      .multiplyScalar(THIGH_IN_SIN)
      .addScaledVector(axis, THIGH_IN_COS);
    const radius = lerp(HIP_RADIUS, KNEE_RADIUS, THIGH_PALM_ALONG);
    this.palmWorld
      .copy(anchors.thighHip)
      .addScaledVector(axis, THIGH_PALM_ALONG * length)
      .addScaledVector(off, radius + THIGH_PALM_LIFT + THIGH_LIFT_OFF * (1 - share));
    this.fingersWorld.copy(flat).multiplyScalar(THIGH_DIP_COS).addScaledVector(off, -THIGH_DIP_SIN);
    this.normalWorld.copy(off).multiplyScalar(THIGH_DIP_COS).addScaledVector(flat, THIGH_DIP_SIN);
    this.plantScratch();

    // The forearm comes up from an elbow beside the hip, along the outside of the thigh.
    this.elbowSpot
      .copy(anchors.thighHip)
      .addScaledVector(axis, THIGH_ELBOW_ALONG * length)
      .addScaledVector(front, THIGH_ELBOW_FRONT)
      .addScaledVector(out, THIGH_ELBOW_OUT)
      .applyMatrix4(this.worldToRig);
    this.poseForearm.subVectors(this.poseWrist, this.elbowSpot).normalize();

    this.wrist.lerp(this.poseWrist, share);
    this.fingers.lerp(this.poseFingers, share).normalize();
    this.back.lerp(this.poseBack, share).normalize();
    this.forearm.lerp(this.poseForearm, share).normalize();
    return share;
  }

  /**
   * Turns a palm spot on a world surface (`palmWorld`, with `fingersWorld` along the surface and
   * `normalWorld` out of it) into a rig-space hand pose in the scratch vectors. Returns how
   * firmly an arm of ordinary length could hold on to it, 0..1.
   */
  private plantScratch(): number {
    const distance = this.reachLine.subVectors(this.palmWorld, this.shoulderWorld).length();

    // Directions along a surface transform like any direction; its normal has to go through the
    // transpose of the opposite matrix to stay square to the surface once the rig is squashed.
    this.poseFingers.copy(this.fingersWorld).transformDirection(this.worldToRig);
    const m = this.rigToWorld.elements;
    const n = this.normalWorld;
    this.poseBack
      .set(n.x * m[0] + n.y * m[1] + n.z * m[2], n.x * m[4] + n.y * m[5] + n.z * m[6], n.x * m[8] + n.y * m[9] + n.z * m[10])
      .normalize();
    // The glove's wrist sits behind the palm and a little above the surface.
    this.poseWrist
      .copy(this.palmWorld)
      .applyMatrix4(this.worldToRig)
      .addScaledVector(this.poseBack, ARM.palmDrop)
      .addScaledVector(this.poseFingers, -ARM.palmOffset);
    return 1 - smoothstep(REACH, REACH + REACH_FADE, distance);
  }

  private mixPlanted(weight: number): void {
    if (weight <= EPSILON) return;
    this.mixScratch(weight);
    this.plantedWeight += weight;
  }

  /**
   * Brings a planted wrist to where it is drawn (see SIGHT_DISTANCE). Within arm's length and
   * inside the frame this changes nothing: the hand is exactly on its surface.
   */
  private keepInSight(wrist: THREE.Vector3): void {
    const distance = Math.min(wrist.length(), SIGHT_DISTANCE);
    const depth = -wrist.z;
    const low = -RIG_TAN * SIGHT_LOW;
    const high = RIG_TAN * SIGHT_HIGH;
    const wide = RIG_TAN * FULL_WIDTH_ASPECT * SIGHT_WIDE;
    // The line of sight as slopes across and up the frame. A spot level with the eye or behind
    // it has left by the edge it was heading for: the huge slopes it gets here say which.
    const ahead = Math.max(depth, SIGHT_MIN_DEPTH);
    const across = clamp(wrist.x / ahead, -wide, wide);
    const up = clamp(wrist.y / ahead, low, high);
    const scale = distance / Math.hypot(across, up, 1);
    wrist.set(across * scale, up * scale, -scale);
  }

  /**
   * Forearm of a planted arm: along the line from the shoulder with the elbow sagging below it.
   * With the hand held high (a ledge at head height) the elbow hangs under the hand instead,
   * which keeps it well away from the lens.
   */
  private aimForearmFromShoulder(side: -1 | 1): void {
    const forearm = this.poseForearm.subVectors(this.poseWrist, this.shoulder).normalize();
    forearm.y += ELBOW_SAG;
    forearm.normalize();
    const high = smoothstep(HIGH_HAND_FROM, HIGH_HAND_TO, this.poseWrist.y);
    forearm.x = lerp(forearm.x, ELBOW_UNDER_HAND.x * side, high);
    forearm.y = lerp(forearm.y, ELBOW_UNDER_HAND.y, high);
    forearm.z = lerp(forearm.z, ELBOW_UNDER_HAND.z, high);
    forearm.normalize();
  }

  /** How far a rig-space point is above the line that keeps it `margin` under the frame's bottom edge (0 if it is below). */
  private aboveFrameBottom(point: THREE.Vector3, margin: number): number {
    const depth = -point.z;
    if (depth <= 0) return 0;
    return Math.max(point.y + RIG_TAN * depth + margin, 0);
  }

  /**
   * Keeps a joint from showing right in front of the lens, where the near plane would slice it
   * open: closer than the safe depth it is eased down below the bottom edge of the frame.
   * `share` is how much of the joint's place is free to be moved like that, 0..1.
   */
  private keepClearOfLens(point: THREE.Vector3, share = 1): void {
    const depth = -point.z;
    if (depth <= 0 || depth >= SAFE_DEPTH + SAFE_FADE) return;
    const limit = -RIG_TAN * depth - SAFE_MARGIN;
    if (point.y <= limit) return;
    point.y = lerp(point.y, limit, (1 - smoothstep(SAFE_DEPTH, SAFE_DEPTH + SAFE_FADE, depth)) * share);
  }
}
