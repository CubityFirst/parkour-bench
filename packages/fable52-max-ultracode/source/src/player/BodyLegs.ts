/**
 * The legs, the hip piece, the top above it and the unseen torso: a body standing in the world
 * under the camera.
 *
 * Unlike the arms, the legs are not hung on the camera. They stand at the hull's feet and turn
 * with the body, so looking down shows them where a body has them, the feet meet the ground the
 * player runs on, and the sun throws their shadow from the right place.
 *
 * BODY SPACE. The root sits at the feet (the bottom centre of the collision hull) and is turned
 * about the vertical only: x is the body's right, y is up, -z is ahead. The hips hang from the
 * eye: their height follows the camera's real height above the feet, so a crouch, a slide, the
 * give of a landing and the dip of each stride all bend the knees without being told to.
 *
 * Each leg is driven from its ankle: every pose gives a place for the ankle, a direction for the
 * knee and a pitch for the shoe. The poses are mixed by the eased weights of BodyMotion and the
 * knee is then solved, so the bones keep their length whatever the mix asks for.
 */
import * as THREE from 'three';
import { DEG2RAD, TAU, angleDelta, clamp, lerp, saturate, smoothstep, yawFromDirection } from '../core/math';
import type { BodyAnchors } from './BodyAnchors';
import { orientForwardUp, solveTwoBone, spanLimb } from './BodyMath';
import type { BodyMotion } from './BodyMotion';
import { LEG, TORSO_LENGTH, TRUNK_LENGTH } from './BodyParts';
import type { BodyKit } from './BodyParts';
import type { PlayerState } from './PlayerTypes';
import { TUNING } from './Tuning';

type Triple = readonly [number, number, number];

interface LegPose {
  /** Ankle joint: x from the body's centre line, y above the feet, z from the hip line (-z ahead). */
  ankle: THREE.Vector3;
  /** Direction the knee points. */
  knee: THREE.Vector3;
  /** Shoe pitch in radians: positive lifts the toes. */
  pitch: number;
}

function legPose(ankle: Triple, knee: Triple, pitchDegrees: number): LegPose {
  return {
    ankle: new THREE.Vector3(...ankle),
    knee: new THREE.Vector3(...knee).normalize(),
    pitch: pitchDegrees * DEG2RAD,
  };
}

// ---- poses of the right leg; the left leg flips x unless the pose names a side

/** Jump: the leading leg drives its knee up, the other trails behind. */
const TUCK_LEAD = legPose([0.1, 0.34, -0.2], [0.1, 0.1, -1], -28);
const TUCK_TRAIL = legPose([0.1, 0.4, 0.16], [0.1, 0, -1], -35);
/** Coming down: both legs reach for the ground, one a little ahead of the other. */
const REACH_LEAD = legPose([0.1, 0.13, -0.12], [0.1, 0.1, -1], -14);
const REACH_TRAIL = legPose([0.1, 0.16, 0.06], [0.1, 0.1, -1], -18);
/**
 * Slide, on the left hip: the right leg leads, toes up; the left follows it bent, its knee up and
 * out to the side but well under the line of sight.
 */
const SLIDE_RIGHT = legPose([0.1, 0.15, -0.83], [0.1, 1, -0.3], 52);
const SLIDE_LEFT = legPose([-0.15, 0.12, -0.68], [-0.45, 1, -0.2], 18);
/** Vault, over the left hand: both knees swing through to the right, shins folded back. */
const VAULT_RIGHT = legPose([0.15, 0.14, 0.12], [0.12, -0.2, -1], -30);
const VAULT_LEFT = legPose([0, 0.19, 0.2], [0.12, -0.2, -1], -30);
/** Mantle: hanging from the ledge, toes pointed... */
const HANG = legPose([0.1, 0.15, 0.03], [0.1, 0, -1], -40);
/** ...then the right knee comes up to step onto it. */
const STEP_UP = legPose([0.1, 0.32, -0.2], [0.1, 0.2, -1], -10);

// ---- hips

/** Hip joints above the feet when standing tall, and how much a full stride lowers them. */
const HIP_HEIGHT = 0.965;
const HIP_STRIDE_DROP = 0.08;
/** With the low hull the knees fold under the body (crouch, vault); in a slide the hips skim the ground. */
const HIP_HEIGHT_LOW = 0.43;
const HIP_HEIGHT_SLIDE = 0.16;
/** Share of the landing spring's dip that the hips sink by, on top of what the camera gives. */
const HIP_LANDING_SHARE = 0.6;
/**
 * The hips sit behind the eye, which is over the centre of the hull (+z is behind): a little
 * when standing, more when leaning into a run or folded low, and ahead of it in a slide.
 */
const HIP_BACK = 0.12;
const HIP_BACK_STRIDE = 0.03;
const HIP_BACK_LOW = 0.2;
const HIP_BACK_SLIDE = -0.12;
/**
 * Looking down bows the body the way a person bends to see their own feet: between these angles
 * below the horizon the hips go this much further back while the feet stay where they stand, so
 * the view from above shows the length of the legs instead of only their tops, and the top above
 * them keeps to the bottom of the frame.
 */
const BOW_FROM = 25 * DEG2RAD;
const BOW_TO = 88 * DEG2RAD;
const HIP_BACK_BOW = 0.15;
/** The hips swing back about the ankles, so they come down by this much too and the legs keep their length. */
const HIP_BOW_DROP = 0.045;

// ---- the top

/** The chest end of the top that shows under the view: this far below the eye and behind it. */
const CHEST_DROP = 0.35;
const CHEST_BACK = 0.08;
/**
 * That end is never in the picture: it stays this far outside the frame's bottom edge, measured
 * as an angle at the eye, which is its own half depth as seen from there and a little over.
 */
const CHEST_UNDER_FRAME = 22 * DEG2RAD;

// ---- stride

/** Feet apart at rest, closer to the centre line in a run, toes turned out a little at rest. */
const FOOT_SPACING = 0.13;
const FOOT_SPACING_STRIDE = 0.08;
const TOE_OUT = 0.14;
/** The planted foot passes under the body this far ahead of the hip line. */
const STANCE_CENTRE = -0.1;
/** How far the ankle travels either side of that at a sprint, and how the reach grows with pace. */
const STRIDE_REACH = 0.42;
const STRIDE_REACH_POWER = 0.8;
/** Height of the swing: a shuffle at walking pace, a high heel recovery at a sprint. */
const SWING_LIFT_BASE = 0.04;
const SWING_LIFT_STRIDE = 0.3;
/** The swing peaks before its middle: the heel flicks up, then the foot reaches forward. */
const SWING_LIFT_SKEW = 0.8;
/**
 * Share of each stride cycle a foot spends on the ground. At running pace and above it is short
 * enough for the planted foot to travel back exactly as fast as the ground goes by; below that
 * the simulation's long, slow steps make a sliding foot unavoidable.
 */
const STANCE_SHARE_REST = 0.4;
const STANCE_SHARE_RUN = 0.185;
const RUN_GAIT = TUNING.RUN_SPEED / TUNING.SPRINT_SPEED;
/** The foot carries on back after toe-off and paws back before the strike (1 = stance speed matched). */
const SWING_FOLLOW_THROUGH = 2.5;
/** Shoe pitch through the stride, in radians at a sprint: toes up at the strike, down at toe-off, hanging in the swing. */
const STRIKE_PITCH = 0.22;
const TOE_OFF_PITCH = 0.4;
const SWING_PITCH = 0.5;
/** Sideways travel takes shorter steps than forward travel. */
const SIDE_STRIDE_SHARE = 0.5;
/** Wall run: the feet land this far toward the wall, a little apart, soles turned to it. */
const WALL_FOOT_REACH = 0.19;
const WALL_FOOT_SPREAD = 0.03;
const WALL_FOOT_ROLL = 0.6;

/** The mantle's step up starts and completes between these shares of the move. */
const STEP_UP_FROM = 0.5;
const STEP_UP_TO = 0.9;

/** The sole stays above the level of the feet: reach of the toe and of the heel from the ankle. */
const TOE_LENGTH = 0.2;
const HEEL_LENGTH = 0.084;

/** How quickly the body turns to face where the view (or the slide, or the wall run) points (1/s). */
const TURN_RATE = 30;

const KNEE_FORWARD = new THREE.Vector3(0.1, 0.1, -1).normalize();
const DOWN = new THREE.Vector3(0, -1, 0);
const EPSILON = 1e-4;

export class BodyLegs {
  /** Child of the scene; everything inside is in body space. */
  readonly root = new THREE.Group();

  private bodyYaw = 0;
  private snapPending = true;

  // ---- this frame, in body space
  private hipHeight = HIP_HEIGHT;
  private hipBack = HIP_BACK;
  /** How far the view is bowed down, 0..1, and how far that has taken the hips back from over the feet. */
  private bow = 0;
  private bowShift = 0;
  /** Unit direction of travel. */
  private travelX = 0;
  private travelZ = -1;
  /** Which side the wall being run is on: -1 left .. +1 right. */
  private wallSide = 0;
  private wallWeight = 0;
  /** How far the mantle's step up has come, 0..1. */
  private stepUp = 0;

  // ---- the pose being mixed for the leg in hand
  private readonly ankle = new THREE.Vector3();
  private readonly kneeAim = new THREE.Vector3();
  private pitch = 0;
  private toeOut = 0;
  /** Sideways lean of the shoe's top: negative leans it to the left. */
  private lean = 0;
  private totalWeight = 0;

  // ---- scratch
  private readonly eye = new THREE.Vector3();
  private readonly hip = new THREE.Vector3();
  private readonly knee = new THREE.Vector3();
  private readonly toes = new THREE.Vector3();
  private readonly shoeUp = new THREE.Vector3();
  private readonly spine = new THREE.Vector3();
  private readonly chest = new THREE.Vector3();

  constructor(
    scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly kit: BodyKit,
    private readonly motion: BodyMotion,
    private readonly anchors: BodyAnchors,
  ) {
    this.root.name = 'body:legs';
    for (const leg of kit.legs) this.root.add(leg.thigh, leg.shin, leg.shoe);
    this.root.add(kit.pelvis, kit.trunk, kit.shadowProxy);
    scene.add(this.root);
  }

  /** The next update starts with the body facing where it should, without turning there. */
  reset(): void {
    this.snapPending = true;
  }

  /** The camera's world matrix must be current. `alpha` places the feet between two simulation ticks. */
  update(state: Readonly<PlayerState>, alpha: number, dt: number): void {
    this.updateRoot(state, alpha, dt);
    this.updateHips();
    this.solveLeg(0, -1);
    this.publishThigh();
    this.solveLeg(1, 1);
    this.placeTorso();
    this.placeTrunk();
    this.snapPending = false;
  }

  // ------------------------------------------------------------------ the body as a whole

  /** Stands the root at the feet, turns it to face the right way, and brings what it needs into body space. */
  private updateRoot(state: Readonly<PlayerState>, alpha: number, dt: number): void {
    const motion = this.motion;
    const anchors = this.anchors;
    const blend = saturate(alpha);
    const root = this.root;
    root.position.set(
      lerp(state.prevPos.x, state.pos.x, blend),
      lerp(state.prevPos.y, state.pos.y, blend),
      lerp(state.prevPos.z, state.pos.z, blend),
    );

    // The body faces where the player looks, except in a slide or a wall run, which keep their
    // own line while the head is free to turn.
    this.wallWeight = Math.max(motion.wallLeft, motion.wallRight);
    const committed = Math.max(motion.slide, this.wallWeight);
    const travelYaw = yawFromDirection(motion.travelX, motion.travelZ);
    const facing = state.yaw + angleDelta(state.yaw, travelYaw) * committed;
    if (this.snapPending) this.bodyYaw = facing;
    else this.bodyYaw += angleDelta(this.bodyYaw, facing) * (1 - Math.exp(-TURN_RATE * dt));
    root.rotation.set(0, this.bodyYaw, 0);

    // World directions into body space: x = X cos - Z sin, z = X sin + Z cos.
    const cos = Math.cos(this.bodyYaw);
    const sin = Math.sin(this.bodyYaw);
    this.travelX = motion.travelX * cos - motion.travelZ * sin;
    this.travelZ = motion.travelX * sin + motion.travelZ * cos;
    // The wall is on the side its normal points away from.
    this.wallSide = anchors.wallKnown ? clamp(-(anchors.wallNormalX * cos - anchors.wallNormalZ * sin), -1, 1) : 0;

    const view = this.camera.matrixWorld.elements;
    const eyeX = view[12] - root.position.x;
    const eyeZ = view[14] - root.position.z;
    this.eye.set(eyeX * cos - eyeZ * sin, view[13] - root.position.y, eyeX * sin + eyeZ * cos);

    this.stepUp = smoothstep(STEP_UP_FROM, STEP_UP_TO, state.moveProgress);
    this.bow = smoothstep(BOW_FROM, BOW_TO, -state.pitch);
  }

  /** Hangs the hips from the eye: lower as the camera comes down, further back as the body folds. */
  private updateHips(): void {
    const motion = this.motion;
    const lowness = saturate((TUNING.EYE_HEIGHT - this.eye.y) / (TUNING.EYE_HEIGHT - TUNING.EYE_HEIGHT_LOW));
    const tall = HIP_HEIGHT - HIP_STRIDE_DROP * motion.gait;
    const low = lerp(HIP_HEIGHT_LOW, HIP_HEIGHT_SLIDE, motion.slide);
    // A mantle may run with the low hull, but the body hangs at full length under the ledge.
    const folded = lowness * (1 - motion.mantle);
    // Only a body standing tall has room to bow inside the hull.
    const bowing = this.bow * (1 - folded);
    this.hipHeight =
      lerp(tall, low, folded) - HIP_BOW_DROP * bowing - Math.max(motion.landing.position, 0) * HIP_LANDING_SHARE;
    const upright = lerp(HIP_BACK + HIP_BACK_STRIDE * motion.gait, HIP_BACK_LOW, folded);
    const bowed = upright + HIP_BACK_BOW * bowing;
    this.hipBack = lerp(bowed, HIP_BACK_SLIDE, motion.slide);
    this.bowShift = (bowed - upright) * (1 - motion.slide);

    this.kit.pelvis.position.set(0, this.hipHeight, this.hipBack);
  }

  /** The unseen torso and head: from the eye down to the hips, for the shadow only. */
  private placeTorso(): void {
    const proxy = this.kit.shadowProxy;
    const spine = this.spine.set(0, this.hipHeight, this.hipBack).sub(this.eye);
    const length = spine.length();
    proxy.position.copy(this.eye);
    if (length > EPSILON) proxy.quaternion.setFromUnitVectors(DOWN, spine.divideScalar(length));
    proxy.scale.set(1, Math.max(length, EPSILON) / TORSO_LENGTH, 1);
  }

  /**
   * The top, from the hips up to the chest. Its chest end is where a body has it for as long as
   * the view cannot catch it; a look further down swings that end back about the eye, so it stays
   * just outside the bottom of the frame at any pitch and any lens. The view then finds a body
   * that carries on out of the picture, never legs that stop at the hips, and the part of it in
   * the picture is always the far part, well away from the lens.
   */
  private placeTrunk(): void {
    const view = this.camera.matrixWorld.elements;
    const cos = Math.cos(this.bodyYaw);
    const sin = Math.sin(this.bodyYaw);
    // The chest's place relative to the eye, turned from body space into the world...
    const worldX = CHEST_BACK * sin;
    const worldZ = CHEST_BACK * cos;
    // ...and from there onto the camera's own axes: right, up and back.
    const across = worldX * view[0] - CHEST_DROP * view[1] + worldZ * view[2];
    let up = worldX * view[4] - CHEST_DROP * view[5] + worldZ * view[6];
    let back = worldX * view[8] - CHEST_DROP * view[9] + worldZ * view[10];

    // Angle below the line of sight, counted on past straight down and round behind.
    let below = Math.atan2(-up, -back);
    if (below < -Math.PI / 2) below += TAU;
    const frameBottom = Math.atan(1 / this.camera.projectionMatrix.elements[5]);
    const lowest = frameBottom + CHEST_UNDER_FRAME;
    if (below < lowest) {
      const distance = Math.hypot(up, back);
      up = -distance * Math.sin(lowest);
      back = -distance * Math.cos(lowest);
    }

    const offsetX = across * view[0] + up * view[4] + back * view[8];
    const offsetY = across * view[1] + up * view[5] + back * view[9];
    const offsetZ = across * view[2] + up * view[6] + back * view[10];
    this.chest.set(
      this.eye.x + offsetX * cos - offsetZ * sin,
      this.eye.y + offsetY,
      this.eye.z + offsetX * sin + offsetZ * cos,
    );
    spanLimb(this.kit.trunk, this.hip.set(0, this.hipHeight, this.hipBack), this.chest, TRUNK_LENGTH);
  }

  // ------------------------------------------------------------------ one leg

  private solveLeg(index: 0 | 1, side: -1 | 1): void {
    const motion = this.motion;
    this.ankle.set(0, 0, 0);
    this.kneeAim.set(0, 0, 0);
    this.pitch = 0;
    this.toeOut = 0;
    this.lean = 0;
    this.totalWeight = 0;

    const leads = side === motion.airLead;
    const tuck = motion.air * (1 - motion.descent);
    const reach = motion.air * motion.descent;
    this.mix(leads ? TUCK_LEAD : TUCK_TRAIL, side, tuck);
    this.mix(leads ? REACH_LEAD : REACH_TRAIL, side, reach);
    this.mix(side > 0 ? SLIDE_RIGHT : SLIDE_LEFT, 1, motion.slide);
    this.mix(side > 0 ? VAULT_RIGHT : VAULT_LEFT, 1, motion.vault);
    const stepping = side > 0 ? this.stepUp : 0;
    this.mix(HANG, side, motion.mantle * (1 - stepping));
    this.mix(STEP_UP, side, motion.mantle * stepping);

    // Whatever weight the moves leave over belongs to the stride; too much is shared out.
    this.mixStride(side, 1 - this.totalWeight);
    const scale = 1 / this.totalWeight;
    this.ankle.multiplyScalar(scale);
    this.pitch *= scale;
    this.toeOut *= scale;
    this.lean *= scale;
    if (this.kneeAim.lengthSq() < EPSILON) this.kneeAim.copy(KNEE_FORWARD);

    // Poses are given from the hip line; the sole never dips below the level of the feet.
    this.ankle.z += this.hipBack;
    const toeDrop = this.pitch < 0 ? TOE_LENGTH * Math.sin(-this.pitch) : HEEL_LENGTH * Math.sin(this.pitch);
    this.ankle.y = Math.max(this.ankle.y, LEG.ankleHeight * Math.cos(this.pitch) + toeDrop);

    this.hip.set(side * LEG.hipSpacing, this.hipHeight, this.hipBack);
    solveTwoBone(this.hip, this.ankle, this.kneeAim, LEG.thighLength, LEG.shinLength, this.knee);

    const leg = this.kit.legs[index];
    spanLimb(leg.thigh, this.hip, this.knee, LEG.thighLength);
    spanLimb(leg.shin, this.knee, this.ankle, LEG.shinLength);
    leg.shoe.position.copy(this.ankle);
    const level = Math.cos(this.pitch);
    this.toes.set(Math.sin(this.toeOut) * level, Math.sin(this.pitch), -Math.cos(this.toeOut) * level);
    this.shoeUp.set(this.lean, 1, 0);
    orientForwardUp(leg.shoe.quaternion, this.toes, this.shoeUp);
  }

  /**
   * Writes down where the leg just solved has its thigh, in the world, for the hand that rests
   * on it in a slide. Call straight after solving the left leg.
   */
  private publishThigh(): void {
    const anchors = this.anchors;
    const feet = this.root.position;
    const cos = Math.cos(this.bodyYaw);
    const sin = Math.sin(this.bodyYaw);
    // Body space into the world: X = x cos + z sin, Z = z cos - x sin.
    anchors.thighHip.set(
      feet.x + this.hip.x * cos + this.hip.z * sin,
      feet.y + this.hip.y,
      feet.z + this.hip.z * cos - this.hip.x * sin,
    );
    anchors.thighKnee.set(
      feet.x + this.knee.x * cos + this.knee.z * sin,
      feet.y + this.knee.y,
      feet.z + this.knee.z * cos - this.knee.x * sin,
    );
    // The body's left is (-1, 0, 0) in body space.
    anchors.thighOutX = -cos;
    anchors.thighOutZ = sin;
    anchors.thighKnown = true;
  }

  /** Adds a fixed pose to the mix. `flip` is -1 to put a right-leg pose onto the left leg. */
  private mix(source: LegPose, flip: -1 | 1, weight: number): void {
    if (weight <= EPSILON) return;
    this.ankle.x += source.ankle.x * flip * weight;
    this.ankle.y += source.ankle.y * weight;
    this.ankle.z += source.ankle.z * weight;
    this.kneeAim.x += source.knee.x * flip * weight;
    this.kneeAim.y += source.knee.y * weight;
    this.kneeAim.z += source.knee.z * weight;
    this.pitch += source.pitch * weight;
    this.totalWeight += weight;
  }

  /**
   * Standing, running and wall running: one stride cycle per leg, locked to the simulation's
   * stride phase (the right foot lands as the phase wraps, the left half a cycle later).
   *
   * On the ground the ankle travels straight back under the body; in the air it comes forward
   * again on an arc. With no pace at all both halves collapse onto the spot the foot stands on.
   */
  private mixStride(side: -1 | 1, weight: number): void {
    if (weight <= EPSILON) return;
    const motion = this.motion;
    const gait = motion.gait;
    const reach = STRIDE_REACH * Math.pow(gait, STRIDE_REACH_POWER);
    const stanceShare = lerp(STANCE_SHARE_REST, STANCE_SHARE_RUN, smoothstep(0.2, RUN_GAIT, gait));
    let phase = motion.stride - (side > 0 ? 0 : 0.5);
    phase -= Math.floor(phase);

    let along: number;
    let lift = 0;
    let pitch: number;
    if (phase < stanceShare) {
      const p = phase / stanceShare;
      along = reach * (1 - 2 * p);
      pitch = STRIKE_PITCH * (1 - smoothstep(0, 0.35, p)) - TOE_OFF_PITCH * smoothstep(0.55, 1, p);
    } else {
      const s = (phase - stanceShare) / (1 - stanceShare);
      // A cubic from the toe-off point to the strike point that leaves and arrives moving backward.
      along = reach * (-4 * s * s * s + 6 * s * s - 1 - SWING_FOLLOW_THROUGH * (2 * s * s * s - 3 * s * s + s));
      const height = (SWING_LIFT_BASE + SWING_LIFT_STRIDE * gait * gait) * saturate(gait * 6);
      lift = height * Math.sin(Math.PI * Math.pow(s, SWING_LIFT_SKEW));
      const hanging = lerp(-TOE_OFF_PITCH, -SWING_PITCH, smoothstep(0, 0.25, s));
      pitch = lerp(hanging, STRIKE_PITCH, smoothstep(0.3, 0.95, s));
    }

    const wall = this.wallWeight;
    const spacing = lerp(FOOT_SPACING, FOOT_SPACING_STRIDE, gait);
    const striding = side * spacing + along * this.travelX * SIDE_STRIDE_SHARE;
    const onWall = this.wallSide * WALL_FOOT_REACH + side * WALL_FOOT_SPREAD;
    this.ankle.x += lerp(striding, onWall, wall) * weight;
    this.ankle.y += (LEG.ankleHeight + lift) * weight;
    this.ankle.z += (STANCE_CENTRE - this.bowShift + along * this.travelZ) * weight;
    this.kneeAim.x += KNEE_FORWARD.x * side * weight;
    this.kneeAim.y += KNEE_FORWARD.y * weight;
    this.kneeAim.z += KNEE_FORWARD.z * weight;
    this.pitch += pitch * gait * weight;
    this.toeOut += side * TOE_OUT * (1 - gait) * (1 - wall) * weight;
    // A wall on the right turns the soles to the right, which leans the top of each shoe left.
    this.lean -= this.wallSide * Math.sin(WALL_FOOT_ROLL) * wall * weight;
    this.totalWeight += weight;
  }
}
