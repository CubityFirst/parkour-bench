import {
  FrontSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshLambertMaterial,
  SkinnedMesh,
  Vector3,
  type Skeleton,
} from 'three';
import { clamp, damp, DEG, lerp, saturate, smoothstep, wrapAngle } from '../core/math.ts';
import { SUN_DIRECTION } from '../world/atmosphere.ts';
import { GeometryBuilder } from '../world/GeometryBuilder.ts';
import { Color, paint } from '../world/palette.ts';
import {
  createShadowGeometry,
  createSkeleton,
  createVisibleGeometry,
  FINGER_COUNT,
  fingerJoint,
  Joint,
  LIMB,
  REST,
  thumbAxis,
  thumbJoint,
} from './BodyModel.ts';
import { EYE } from './FirstPersonCamera.ts';
import type { MoveState, PlayerController } from './PlayerController.ts';
import { RUN, ZIPLINE } from './tuning.ts';

/** Where a hand is and what it does. Directions are in world space. */
interface HandPose {
  readonly wrist: Vector3;
  /** Direction the fingers point. */
  readonly fingers: Vector3;
  /** Direction the palm faces. */
  readonly palm: Vector3;
  /** 0 flat .. 1 fist. */
  curl: number;
  /** 1 lets the hand simply continue the forearm. */
  loose: number;
}

interface FootPose {
  readonly ankle: Vector3;
  /** Toes up positive, in radians. */
  pitch: number;
  /** 0 knee straight ahead .. 1 knee out to the side. */
  splay: number;
}

interface Pose {
  readonly hands: readonly [HandPose, HandPose];
  readonly feet: readonly [FootPose, FootPose];
  /** Hips relative to the eyes. */
  hipsDown: number;
  hipsBack: number;
  hipsSide: number;
}

const newHand = (): HandPose => ({ wrist: new Vector3(), fingers: new Vector3(), palm: new Vector3(), curl: 0, loose: 0 });
const newFoot = (): FootPose => ({ ankle: new Vector3(), pitch: 0, splay: 0 });
const newPose = (): Pose => ({
  hands: [newHand(), newHand()],
  feet: [newFoot(), newFoot()],
  hipsDown: 0,
  hipsBack: 0,
  hipsSide: 0,
});

/** Runs share one pose; every other state has its own, and they cross-fade. */
type Stance = 'run' | 'air' | 'slide' | 'wall' | 'vault' | 'mantle' | 'cable';
const STANCES: readonly Stance[] = ['run', 'air', 'slide', 'wall', 'vault', 'mantle', 'cable'];
const STANCE_OF: Record<MoveState, Stance> = {
  ground: 'run',
  air: 'air',
  slide: 'slide',
  wallrun: 'wall',
  vault: 'vault',
  mantle: 'mantle',
  zipline: 'cable',
};
/** How quickly a stance takes over. Hands must be on the obstacle in time. */
const BLEND_RATE: Record<Stance, number> = { run: 13, air: 9, slide: 14, wall: 18, vault: 26, mantle: 28, cable: 15 };

/**
 * One running cycle of an ankle, from touchdown to touchdown: forward offset,
 * height and pitch of the foot. Read as a closed curve.
 */
const GAIT: readonly (readonly [forward: number, height: number, pitch: number])[] = [
  [0.4, 0.1, 0.12],
  [0.02, 0.09, 0],
  [-0.42, 0.15, -0.75],
  [-0.62, 0.42, -1.5],
  [-0.34, 0.62, -1.35],
  [0.16, 0.56, -0.7],
  [0.52, 0.36, -0.1],
  [0.56, 0.18, 0.2],
];

function sampleGait(cycle: number, out: [number, number, number]): void {
  const at = (((cycle % 1) + 1) % 1) * GAIT.length;
  const i = Math.floor(at);
  const t = at - i;
  const key = (k: number): readonly [number, number, number] =>
    GAIT[(i + k + GAIT.length) % GAIT.length] as readonly [number, number, number];
  const [a, b, c, d] = [key(-1), key(0), key(1), key(2)];
  for (let n = 0 as 0 | 1 | 2; n < 3; n++) {
    // Catmull-Rom: passes through every key without a corner.
    out[n] =
      0.5 *
      (2 * b[n] +
        (c[n] - a[n]) * t +
        (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
        (3 * b[n] - 3 * c[n] + d[n] - a[n]) * t * t * t);
  }
}

const UP = new Vector3(0, 1, 0);

/**
 * The runner's own arms and legs. Hands and feet are placed by hand-written
 * poses, some fixed to the world (a palm on a wall), and two-bone IK fills in
 * the rest. Nothing here feeds back into the simulation.
 */
export class PlayerBody {
  readonly group = new Group();

  private readonly player: PlayerController;
  private readonly skeleton: Skeleton = createSkeleton();
  private readonly shadowCaster = createShadowCaster();
  private readonly trolley: Mesh;
  private readonly poses = Object.fromEntries(STANCES.map((name) => [name, newPose()])) as Record<Stance, Pose>;
  private readonly weights: Record<Stance, number> = { run: 1, air: 0, slide: 0, wall: 0, vault: 0, mantle: 0, cable: 0 };
  private readonly blend = newPose();

  // The body's own directions this frame.
  private readonly right = new Vector3();
  private readonly ahead = new Vector3();
  private readonly eye = new Vector3();
  private readonly feet = new Vector3();
  private armPitch = 0;
  /** 0..1, how far the head is bent over to look at the ground. */
  private bowed = 0;
  private hipYaw = 0;
  private backwards = 1;
  private shoulderSwing = 0;
  private lean = 0;

  constructor(player: PlayerController) {
    this.player = player;
    this.group.name = 'player';

    const visible = new SkinnedMesh(createVisibleGeometry(), createSkinMaterial());
    const shade = new SkinnedMesh(
      createShadowGeometry(),
      new MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false, shadowSide: FrontSide }),
    );
    for (const mesh of [visible, shade]) {
      mesh.bind(this.skeleton, new Matrix4());
      mesh.castShadow = true;
      mesh.customDepthMaterial = this.shadowCaster;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    visible.receiveShadow = true;
    // Last of the solid things, so it costs nothing where it is hidden.
    visible.renderOrder = 5;

    this.trolley = createTrolley();
    this.group.add(this.trolley);
  }

  /** Drops every pose in progress, for a respawn. */
  reset(): void {
    for (const name of STANCES) this.weights[name] = name === 'run' ? 1 : 0;
    this.hipYaw = 0;
    this.lean = 0;
  }

  /**
   * @param eye the camera position without head bob
   * @param feet where the simulation says the player stands, for this frame
   * @param stride footstep counter for this frame
   */
  update(dt: number, eye: Vector3, feet: Vector3, yaw: number, pitch: number, stride: number): void {
    const { player } = this;
    this.eye.copy(eye);
    this.feet.copy(feet);
    this.right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    this.ahead.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    // The arms follow the view part of the way, or looking down a little would
    // fill the screen with them.
    this.armPitch = clamp(pitch * 0.6, -28 * DEG, 10 * DEG) * (1 - smoothstep(38 * DEG, 66 * DEG, -pitch) * 0.7);
    this.bowed = smoothstep(30 * DEG, 80 * DEG, -pitch);

    const speed = player.body.planarSpeed;
    this.turnHips(dt, yaw, speed);
    this.lean = damp(this.lean, player.state === 'ground' ? smoothstep(3, RUN.sprintSpeed, speed) : 0.35, 7, dt);

    const current = STANCE_OF[player.state];
    let total = 0;
    for (const name of STANCES) {
      this.weights[name] = damp(this.weights[name], name === current ? 1 : 0, BLEND_RATE[current], dt);
      if (this.weights[name] < 0.004) this.weights[name] = 0;
      total += this.weights[name];
    }
    const cycle = stride / 2;
    this.shoulderSwing = Math.cos(cycle * 2 * Math.PI) * this.weights.run * saturate(speed / RUN.sprintSpeed);
    if (this.weights.run > 0) this.poseRun(this.poses.run, cycle, speed);
    if (this.weights.air > 0) this.poseAir(this.poses.air, Math.floor(stride) % 2);
    if (this.weights.slide > 0) this.poseSlide(this.poses.slide);
    if (this.weights.wall > 0) this.poseWall(this.poses.wall, cycle);
    if (this.weights.vault > 0) this.poseVault(this.poses.vault);
    if (this.weights.mantle > 0) this.poseMantle(this.poses.mantle);
    if (this.weights.cable > 0) this.poseCable(this.poses.cable);
    this.mixPoses(total);
    this.placeBones();
  }

  /** Hips turn towards the direction of travel, up to a point. */
  private turnHips(dt: number, yaw: number, speed: number): void {
    const { velocity } = this.player.body;
    let turn = 0;
    if (speed > 0.8) {
      turn = wrapAngle(Math.atan2(-velocity.x, -velocity.z) - yaw);
      this.backwards = Math.abs(turn) > 100 * DEG ? -1 : 1;
      if (this.backwards < 0) turn = wrapAngle(turn + Math.PI);
    }
    this.hipYaw = damp(this.hipYaw, clamp(turn, -50 * DEG, 50 * DEG), 10, dt);
  }

  // ---------------------------------------------------------------- places

  /** A point given from the eyes, turned with the part of the pitch arms follow. */
  private fromEye(out: Vector3, side: number, up: number, forward: number): Vector3 {
    const cos = Math.cos(this.armPitch);
    const sin = Math.sin(this.armPitch);
    const y = up * cos + forward * sin;
    const f = forward * cos - up * sin;
    return out.copy(this.eye).addScaledVector(this.right, side).addScaledVector(this.ahead, f).addScaledVector(UP, y);
  }

  private fromFeet(out: Vector3, side: number, up: number, forward: number): Vector3 {
    return out.copy(this.feet).addScaledVector(this.right, side).addScaledVector(this.ahead, forward).addScaledVector(UP, up);
  }

  private direction(out: Vector3, side: number, up: number, forward: number): Vector3 {
    return out.set(0, up, 0).addScaledVector(this.right, side).addScaledVector(this.ahead, forward).normalize();
  }

  /** Puts a hand flat against something: the wrist sits behind the contact. */
  private plant(hand: HandPose, contact: Vector3): void {
    hand.wrist.copy(contact).addScaledVector(hand.fingers, -0.075).addScaledVector(hand.palm, -0.024);
  }

  // ----------------------------------------------------------------- poses

  private poseRun(pose: Pose, cycle: number, speed: number): void {
    const { player } = this;
    const run = smoothstep(2.4, RUN.sprintSpeed, speed);
    const moving = smoothstep(0.3, 2, speed);
    const low = player.crouched ? 1 : 0;
    for (const side of [0, 1] as const) {
      const sign = side === 0 ? -1 : 1;
      // Each arm swings with the opposite leg.
      const swing = Math.cos((cycle + (side === 0 ? 0.5 : 0) + 0.06) * 2 * Math.PI);
      const fore = (swing + 1) / 2;
      const hand = pose.hands[side];
      const idleUp = lerp(-0.76, -0.52, low);
      const drive = fore * fore * (3 - 2 * fore);
      this.fromEye(
        hand.wrist,
        sign * lerp(0.235, lerp(0.28, 0.215, fore), run),
        lerp(idleUp, lerp(-0.66, -0.31, drive), run) + swing * 0.03 * moving * (1 - run),
        lerp(0.03 + low * 0.25, lerp(-0.2, 0.41, fore), run) + swing * 0.16 * moving * (1 - run),
      );
      this.direction(hand.fingers, 0, lerp(-1, -0.2, run), lerp(0.1, 1, run));
      this.direction(hand.palm, -sign, -0.12, 0);
      hand.curl = lerp(0.3, 0.72, run);
      hand.loose = lerp(0.6, 0.92, run);
      this.placeStride(pose.feet[side], side, cycle, speed, 0);
    }
    pose.hipsDown = lerp(EYE.stand - REST.hips.y, 0.36, low);
    pose.hipsBack = lerp(0.09, 0.24, this.lean) + low * 0.1;
    pose.hipsSide = 0;
  }

  /** Puts a foot where the running cycle has it. */
  private placeStride(foot: FootPose, side: 0 | 1, cycle: number, speed: number, towardsWall: number): void {
    const sign = side === 0 ? -1 : 1;
    const run = smoothstep(1.5, RUN.sprintSpeed, speed);
    const moving = smoothstep(0.2, 1.4, speed);
    const step = GAIT_POINT;
    sampleGait((cycle + side * 0.5) * this.backwards, step);
    const forward = step[0] * lerp(0.42, 1, run) * moving;
    const height = LIMB.ankle + (step[1] - LIMB.ankle) * lerp(0.3, 1, run) * moving;
    const cos = Math.cos(this.hipYaw);
    const sin = Math.sin(this.hipYaw);
    const spread = sign * lerp(0.1, 0.075, run);
    // Turned with the hips, which face where the runner is going.
    this.fromFeet(foot.ankle, spread * cos - forward * sin + towardsWall, height, forward * cos + spread * sin);
    foot.pitch = step[2] * lerp(0.45, 1, run) * moving;
  }

  private poseAir(pose: Pose, lead: number): void {
    const { velocity } = this.player.body;
    const rising = saturate(velocity.y / 8);
    const falling = smoothstep(1, 11, -velocity.y);
    for (const side of [0, 1] as const) {
      const sign = side === 0 ? -1 : 1;
      const hand = pose.hands[side];
      const first = side === lead;
      this.fromEye(
        hand.wrist,
        sign * lerp(0.31, 0.42, falling),
        lerp(first ? -0.4 : -0.33, -0.3, falling) + rising * 0.05,
        lerp(first ? 0.3 : 0.4, 0.4, falling),
      );
      this.direction(hand.fingers, sign * 0.35, 0.25, 1);
      this.direction(hand.palm, -sign * 0.35, -1, 0.15);
      hand.curl = lerp(0.42, 0.22, falling);
      hand.loose = 0.35;

      const foot = pose.feet[side];
      const tuck = 1 - falling;
      this.fromFeet(
        foot.ankle,
        sign * 0.1,
        LIMB.ankle + (first ? 0.4 : 0.26) * tuck + 0.06,
        lerp(first ? 0.22 : 0.06, first ? 0.36 : -0.46, tuck),
      );
      foot.pitch = lerp(0.12, first ? -0.2 : -1, tuck);
    }
    pose.hipsDown = 0.68;
    pose.hipsBack = 0.17;
    pose.hipsSide = 0;
  }

  /** Down on one hip: right leg out in front, left leg folded flat beneath it. */
  private poseSlide(pose: Pose): void {
    const settle = smoothstep(0, 0.22, this.player.stateTime);
    const [left, right] = pose.hands;
    this.fromEye(left.wrist, -0.4, -0.4, -0.08);
    this.direction(left.fingers, -0.7, -0.25, -0.5);
    this.direction(left.palm, 0, -1, 0.1);
    left.curl = 0.12;
    left.loose = 0.3;
    this.fromEye(right.wrist, 0.35, -0.3, 0.38);
    this.direction(right.fingers, 0.25, 0.35, 1);
    this.direction(right.palm, -0.5, -0.8, 0);
    right.curl = 0.3;
    right.loose = 0.3;

    const [folded, stretched] = pose.feet;
    this.fromFeet(stretched.ankle, 0.13, LIMB.ankle + 0.03, lerp(0.7, 1.12, settle));
    stretched.pitch = 0.5;
    this.fromFeet(folded.ankle, -0.02, LIMB.ankle, lerp(0.5, 0.72, settle));
    folded.pitch = 0.1;
    folded.splay = 1;
    pose.hipsDown = 0.5;
    pose.hipsBack = -0.3;
    pose.hipsSide = 0;
  }

  /** Feet on the wall, near hand brushing along it, far arm out for balance. */
  private poseWall(pose: Pose, cycle: number): void {
    const { player } = this;
    const near = player.wallSide > 0 ? 1 : 0;
    const far = near === 1 ? 0 : 1;
    const outwards = player.wallNormal;
    const along = player.wallAlong;
    const brush = Math.sin(cycle * 2 * Math.PI);

    const touch = pose.hands[near];
    SCRATCH_A.copy(this.eye)
      .addScaledVector(outwards, -0.375)
      .addScaledVector(along, 0.5 + brush * 0.1)
      .addScaledVector(UP, -0.1 + brush * 0.03);
    touch.fingers.copy(UP).multiplyScalar(0.85).addScaledVector(along, 0.6).normalize();
    touch.palm.copy(outwards).negate();
    touch.curl = 0.06;
    touch.loose = 0;
    this.plant(touch, SCRATCH_A);

    const free = pose.hands[far];
    const sign = far === 0 ? -1 : 1;
    this.fromEye(free.wrist, sign * 0.44, -0.26, 0.3 - brush * 0.08);
    this.direction(free.fingers, sign * 0.8, 0.1, 0.7);
    this.direction(free.palm, 0, -1, 0.1);
    free.curl = 0.25;
    free.loose = 0.3;

    for (const side of [0, 1] as const) {
      this.placeStride(pose.feet[side], side, cycle, RUN.sprintSpeed, player.wallSide * 0.24);
    }
    pose.hipsDown = 0.68;
    pose.hipsBack = 0.2;
    pose.hipsSide = player.wallSide * 0.09;
  }

  /**
   * Left palm on the obstacle, both legs swinging past on the right. A palm
   * that really touched the top would be out of sight below, so it is held
   * just high enough to be seen pushing off.
   */
  private poseVault(pose: Pose): void {
    const { moveProgress } = this.player;
    const [left, right] = pose.hands;
    const push = smoothstep(0.12, 0.85, moveProgress);
    this.fromEye(left.wrist, -0.25, lerp(-0.36, -0.5, push), lerp(0.47, 0.02, push));
    this.direction(left.fingers, 0.25, -0.1, 1);
    left.palm.set(0, -1, 0);
    left.curl = 0.08;
    left.loose = 0;

    this.fromEye(right.wrist, 0.36, -0.34, 0.34);
    this.direction(right.fingers, 0.3, 0.1, 1);
    this.direction(right.palm, -0.4, -0.9, 0);
    right.curl = 0.4;
    right.loose = 0.4;

    const swing = smoothstep(0.1, 0.85, moveProgress);
    pose.feet.forEach((foot, side) => {
      this.fromFeet(foot.ankle, 0.22 + side * 0.17, 0.34 + 0.1 * Math.sin(Math.PI * swing), lerp(-0.45, 0.55, swing) - side * 0.12);
      foot.pitch = lerp(-0.9, 0.1, swing);
    });
    pose.hipsDown = 0.52;
    pose.hipsBack = 0.2;
    pose.hipsSide = 0.1;
  }

  /** Both palms on the ledge while the body comes up past them. */
  private poseMantle(pose: Pose): void {
    const { player } = this;
    const { handhold, moveDirection, moveProgress } = player;
    // On a low ledge the hands stay in sight until they have to push down.
    const lowest = this.eye.y - lerp(0.42, 1.1, smoothstep(0.35, 0.95, moveProgress));
    const acrossX = -moveDirection.z;
    const acrossZ = moveDirection.x;
    pose.hands.forEach((hand, side) => {
      const sign = side === 0 ? -1 : 1;
      SCRATCH_A.set(
        handhold.x + acrossX * sign * 0.23 + moveDirection.x * 0.09,
        Math.max(handhold.y, lowest),
        handhold.z + acrossZ * sign * 0.23 + moveDirection.z * 0.09,
      );
      hand.fingers.copy(moveDirection).addScaledVector(UP, -0.12).normalize();
      hand.fingers.x -= acrossX * sign * 0.2;
      hand.fingers.z -= acrossZ * sign * 0.2;
      hand.fingers.normalize();
      hand.palm.set(0, -1, 0);
      hand.curl = 0.16;
      hand.loose = 0;
      this.plant(hand, SCRATCH_A);
    });
    const up = smoothstep(0.35, 0.95, moveProgress);
    const [left, right] = pose.feet;
    this.fromFeet(left.ankle, -0.1, lerp(0.22, 0.16, up), lerp(0.12, 0.3, up));
    left.pitch = lerp(-0.5, 0, up);
    this.fromFeet(right.ankle, 0.1, lerp(0.1, 0.3, up), lerp(0.08, -0.3, up));
    right.pitch = lerp(-0.5, -1, up);
    pose.hipsDown = 0.62;
    pose.hipsBack = 0.2;
    pose.hipsSide = 0;
  }

  /** Hanging from the trolley with the knees drawn up. */
  private poseCable(pose: Pose): void {
    const sway = Math.sin(this.player.stateTime * 2.3);
    const settle = smoothstep(0, 0.5, this.player.stateTime);
    pose.hands.forEach((hand, side) => {
      const sign = side === 0 ? -1 : 1;
      this.fromFeet(hand.wrist, sign * 0.095, ZIPLINE.hangHeight - 0.215, 0.05);
      this.direction(hand.fingers, 0, 1, -0.12);
      this.direction(hand.palm, 0, 0.1, 1);
      hand.curl = 1;
      hand.loose = 0;
    });
    pose.feet.forEach((foot, side) => {
      const sign = side === 0 ? -1 : 1;
      this.fromFeet(
        foot.ankle,
        sign * 0.1 + sway * 0.05,
        lerp(0.2, side === 0 ? 0.84 : 0.76, settle) + sway * 0.03 * sign,
        lerp(0.1, side === 0 ? 0.93 : 0.86, settle),
      );
      foot.pitch = 0.3 + sway * 0.06 * sign;
    });
    pose.hipsDown = 0.62;
    pose.hipsBack = -0.17;
    pose.hipsSide = sway * 0.03;
  }

  // ------------------------------------------------------------- skeleton

  private mixPoses(total: number): void {
    const { blend } = this;
    for (const hand of blend.hands) {
      hand.wrist.setScalar(0);
      hand.fingers.setScalar(0);
      hand.palm.setScalar(0);
      hand.curl = 0;
      hand.loose = 0;
    }
    for (const foot of blend.feet) {
      foot.ankle.setScalar(0);
      foot.pitch = 0;
      foot.splay = 0;
    }
    blend.hipsDown = 0;
    blend.hipsBack = 0;
    blend.hipsSide = 0;
    for (const name of STANCES) {
      const share = this.weights[name] / total;
      if (share <= 0) continue;
      const pose = this.poses[name];
      for (const side of [0, 1] as const) {
        const hand = pose.hands[side];
        const intoHand = blend.hands[side];
        intoHand.wrist.addScaledVector(hand.wrist, share);
        intoHand.fingers.addScaledVector(hand.fingers, share);
        intoHand.palm.addScaledVector(hand.palm, share);
        intoHand.curl += hand.curl * share;
        intoHand.loose += hand.loose * share;
        const foot = pose.feet[side];
        blend.feet[side].ankle.addScaledVector(foot.ankle, share);
        blend.feet[side].pitch += foot.pitch * share;
        blend.feet[side].splay += foot.splay * share;
      }
      blend.hipsDown += pose.hipsDown * share;
      blend.hipsBack += pose.hipsBack * share;
      blend.hipsSide += pose.hipsSide * share;
    }
  }

  private placeBones(): void {
    const { blend, right, ahead, eye } = this;

    // A bowed head comes forward, so chest and shoulders do not hide the feet.
    const hips = HIPS.copy(eye)
      .addScaledVector(UP, -blend.hipsDown)
      .addScaledVector(ahead, -blend.hipsBack - this.bowed * 0.07)
      .addScaledVector(right, blend.hipsSide);
    const neck = NECK.copy(eye)
      .addScaledVector(UP, REST.shoulder.y - EYE.stand)
      .addScaledVector(ahead, -0.075 - this.bowed * 0.13);
    const spine = SPINE.subVectors(neck, hips).normalize();
    const back = BACK.copy(ahead).negate();
    this.setBone(Joint.hips, hips, SPINE_LOWER.copy(spine).lerp(UP, 0.4).normalize(), back);
    this.setBone(Joint.chest, SCRATCH_A.copy(neck).addScaledVector(spine, REST.chest.y - REST.shoulder.y), spine, back);
    const head = SCRATCH_A.copy(neck).addScaledVector(spine, REST.head.y - REST.shoulder.y);
    this.setBone(Joint.head, head, UP, back);

    for (const side of [0, 1] as const) {
      this.placeArm(side, neck);
      this.placeLeg(side, hips);
    }
    this.trolley.visible = this.weights.cable > 0.35 && this.player.state === 'zipline';
    if (this.trolley.visible) {
      this.fromFeet(this.trolley.position, 0, ZIPLINE.hangHeight, 0.05);
      this.trolley.rotation.y = Math.atan2(-ahead.x, -ahead.z);
    }
  }

  private placeArm(side: 0 | 1, neck: Vector3): void {
    const sign = side === 0 ? -1 : 1;
    const { right, ahead } = this;
    const hand = this.blend.hands[side];
    const shoulder = SHOULDER.copy(neck)
      .addScaledVector(right, sign * REST.shoulder.x)
      .addScaledVector(ahead, -sign * this.shoulderSwing * 0.045);
    // Elbows point down and back, and a little outwards.
    const pole = POLE.set(0, -0.62, 0).addScaledVector(ahead, -0.7).addScaledVector(right, sign * 0.38);
    const wrist = WRIST.copy(hand.wrist);
    const elbow = solveJoint(shoulder, wrist, LIMB.upperArm, LIMB.foreArm, pole, MIDDLE);

    const upward = UPWARD.subVectors(shoulder, elbow).normalize();
    this.setBone(Joint.upperArm(side), shoulder, upward, pole);
    const forearm = FOREARM.subVectors(wrist, elbow).normalize();

    const fingers = FINGERS_DIR.copy(hand.fingers).normalize().lerp(forearm, hand.loose).normalize();
    // The resting palm faces inwards, along -X on the right hand.
    const handX = HAND_X.copy(hand.palm).multiplyScalar(-sign);
    const handUp = HAND_UP.copy(fingers).negate();
    const handBack = HAND_BACK.crossVectors(handX, handUp);

    this.setBone(Joint.foreArm(side), elbow, SCRATCH_A.copy(forearm).negate(), SCRATCH_B.copy(pole).normalize().lerp(handBack, 0.5));
    const palm = this.setBone(Joint.hand(side), wrist, handUp, handBack);
    this.placeFingers(side, sign, palm, hand.curl);
  }

  private placeFingers(side: 0 | 1, sign: number, palm: Matrix4, curl: number): void {
    const bones = this.skeleton.bones;
    for (let finger = 0; finger < FINGER_COUNT; finger++) {
      // Fingers close one after the other, little finger first.
      const amount = clamp(curl * (0.94 + finger * 0.05) + 0.04, 0, 1.05);
      const spread = (finger - 1.4) * 0.07 * (1 - amount);
      let parent = palm;
      for (const part of [0, 1] as const) {
        const angle = -sign * (part === 0 ? 1.35 : 1.65) * amount;
        fingerJoint(finger, part, SCRATCH_A);
        if (part === 1) SCRATCH_A.sub(fingerJoint(finger, 0, SCRATCH_B));
        LOCAL.makeRotationZ(angle);
        if (part === 0) LOCAL.multiply(TURN.makeRotationX(spread));
        LOCAL.setPosition(SCRATCH_A);
        const bone = bones[Joint.finger(side, finger, part)];
        if (!bone) continue;
        bone.matrixWorld.multiplyMatrices(parent, LOCAL);
        parent = bone.matrixWorld;
      }
    }
    thumbAxis(side, SCRATCH_B);
    let parent = palm;
    for (const part of [0, 1] as const) {
      thumbJoint(side, part, SCRATCH_A);
      if (part === 1) SCRATCH_A.sub(thumbJoint(side, 0, SCRATCH_C));
      LOCAL.makeRotationAxis(SCRATCH_B, curl * (part === 0 ? 0.75 : 0.7));
      LOCAL.setPosition(SCRATCH_A);
      const bone = bones[Joint.thumb(side, part)];
      if (!bone) continue;
      bone.matrixWorld.multiplyMatrices(parent, LOCAL);
      parent = bone.matrixWorld;
    }
  }

  private placeLeg(side: 0 | 1, hips: Vector3): void {
    const sign = side === 0 ? -1 : 1;
    const foot = this.blend.feet[side];
    // Hips and feet share a facing that lags behind quick turns of the head.
    const cos = Math.cos(this.hipYaw);
    const sin = Math.sin(this.hipYaw);
    const forward = LEG_FORWARD.copy(this.ahead).multiplyScalar(cos).addScaledVector(this.right, -sin);
    const across = LEG_ACROSS.copy(this.right).multiplyScalar(cos).addScaledVector(this.ahead, sin);

    const hip = SHOULDER.copy(hips).addScaledVector(across, sign * REST.hip.x).addScaledVector(UP, REST.hip.y - REST.hips.y);
    const ankle = WRIST.copy(foot.ankle);
    const pole = POLE.copy(forward)
      .multiplyScalar(1 - foot.splay * 0.75)
      .addScaledVector(UP, 0.35 - foot.splay * 0.1)
      .addScaledVector(across, sign * lerp(0.1, 1, foot.splay));
    const knee = solveJoint(hip, ankle, LIMB.thigh, LIMB.shin, pole, MIDDLE);
    const back = LEG_BACK.copy(pole).negate();
    this.setBone(Joint.thigh(side), hip, UPWARD.subVectors(hip, knee).normalize(), back);
    this.setBone(Joint.shin(side), knee, UPWARD.subVectors(knee, ankle).normalize(), back);

    // Pitch turns the shoe around the ankle; the toes flatten against the floor.
    const pitch = foot.pitch;
    const shoeUp = UPWARD.copy(UP).multiplyScalar(Math.cos(pitch)).addScaledVector(forward, -Math.sin(pitch));
    const shoeBack = LEG_BACK.copy(forward).multiplyScalar(-Math.cos(pitch)).addScaledVector(UP, -Math.sin(pitch));
    const shoe = this.setBone(Joint.foot(side), ankle, shoeUp, shoeBack);
    const toe = this.skeleton.bones[Joint.toe(side)];
    if (toe) {
      const flex = clamp(-pitch * 0.55, 0, 0.5) * (1 - smoothstep(0.75, 1.2, -pitch) * 0.7);
      LOCAL.makeRotationX(flex).setPosition(0, 0.03 - LIMB.ankle, -LIMB.toe);
      toe.matrixWorld.multiplyMatrices(shoe, LOCAL);
    }
  }

  /** Gives a bone its place: `up` runs up the limb, `back` is only a hint. */
  private setBone(index: number, origin: Vector3, up: Vector3, back: Vector3): Matrix4 {
    const matrix = (this.skeleton.bones[index] as { matrixWorld: Matrix4 }).matrixWorld;
    BONE_X.crossVectors(up, back).normalize();
    BONE_Z.crossVectors(BONE_X, up);
    return matrix.makeBasis(BONE_X, up, BONE_Z).setPosition(origin);
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      object.material.dispose();
    });
    this.shadowCaster.dispose();
    this.skeleton.dispose();
  }
}

// Reused every frame, so posing allocates nothing.
const GAIT_POINT: [number, number, number] = [0, 0, 0];
const SCRATCH_A = new Vector3();
const SCRATCH_B = new Vector3();
const SCRATCH_C = new Vector3();
const HIPS = new Vector3();
const NECK = new Vector3();
const SPINE = new Vector3();
const SPINE_LOWER = new Vector3();
const BACK = new Vector3();
const SHOULDER = new Vector3();
const WRIST = new Vector3();
const POLE = new Vector3();
const MIDDLE = new Vector3();
const UPWARD = new Vector3();
const FOREARM = new Vector3();
const FINGERS_DIR = new Vector3();
const HAND_X = new Vector3();
const HAND_UP = new Vector3();
const HAND_BACK = new Vector3();
const LEG_FORWARD = new Vector3();
const LEG_ACROSS = new Vector3();
const LEG_BACK = new Vector3();
const BONE_X = new Vector3();
const BONE_Z = new Vector3();
const LINE = new Vector3();
const LOCAL = new Matrix4();
const TURN = new Matrix4();

/**
 * Two-bone inverse kinematics: finds the elbow or knee between `root` and
 * `tip`, bent towards `pole`. If the target is out of reach, `tip` is pulled in.
 */
function solveJoint(root: Vector3, tip: Vector3, upper: number, lower: number, pole: Vector3, out: Vector3): Vector3 {
  LINE.subVectors(tip, root);
  const wanted = LINE.length() || 1e-4;
  LINE.divideScalar(wanted);
  const distance = clamp(wanted, Math.abs(upper - lower) + 0.02, (upper + lower) * 0.998);
  tip.copy(root).addScaledVector(LINE, distance);
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const aside = Math.sqrt(Math.max(0, upper * upper - along * along));
  // Only the part of the pole at right angles to the limb matters.
  pole.addScaledVector(LINE, -pole.dot(LINE)).normalize();
  return out.copy(root).addScaledVector(LINE, along).addScaledVector(pole, aside);
}

/**
 * Lit like the rest of the world, with three changes. Depth is squeezed to just
 * in front of the lens, so an arm never pokes into a wall. Shade comes from the
 * city's fixed shadows, which do not contain the body, so limbs do not shade
 * themselves. And the white roofs all around throw some light back, which keeps
 * skin and cloth from going grey in the blue shade.
 */
function createSkinMaterial(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, shadowSide: FrontSide });
  material.onBeforeCompile = (shader) => {
    // A hand on a shaded wall is looked up just behind the wall's face.
    const { x, y, z } = SUN_DIRECTION.clone().multiplyScalar(-0.15);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        gl_Position.z = (gl_Position.z / gl_Position.w * 0.05 - 0.95) * gl_Position.w;`,
      )
      .replace(
        '#include <shadowmap_vertex>',
        `#include <shadowmap_vertex>
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
          vDirectionalShadowCoord[1] = directionalShadowMatrix[1] *
            (worldPosition + vec4(${x.toFixed(4)}, ${y.toFixed(4)}, ${z.toFixed(4)}, 0.0));
        #endif`,
      );
    shader.fragmentShader = `#define FIXED_SHADOWS_ONLY\n${shader.fragmentShader}`.replace(
      '#include <aomap_fragment>',
      `#include <aomap_fragment>
      {
        vec3 upward = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
        float below = 0.5 - 0.5 * dot(normal, upward);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.15, 0.14, 0.135) * mix(0.35, 1.0, below);
      }`,
    );
  };
  material.customProgramCacheKey = () => 'runner';
  return material;
}

/**
 * Draws the body into the shadow map a hand's breadth nearer to the sun than it
 * is. Surfaces are tested a few centimetres in front of themselves, and a palm
 * on a wall or a leg on the floor is closer than that: without the shift their
 * shadows would be full of gaps.
 */
function createShadowCaster(): MeshDepthMaterial {
  const material = new MeshDepthMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      gl_Position.z += 0.2 * projectionMatrix[2][2];`,
    );
  };
  material.customProgramCacheKey = () => 'runner-shadow';
  return material;
}

/** The little pulley with a grip bar that rides the cable. */
function createTrolley(): Mesh {
  const builder = new GeometryBuilder();
  const { red } = paint;
  const dark = { color: Color.graphite };
  builder.cylinder([-0.16, -0.14, 0], [0.16, -0.14, 0], 0.015, dark, { segments: 10 });
  builder.cylinder([-0.17, -0.14, 0], [-0.155, -0.14, 0], 0.022, red, { segments: 10 });
  builder.cylinder([0.155, -0.14, 0], [0.17, -0.14, 0], 0.022, red, { segments: 10 });
  builder.box(-0.012, -0.15, -0.045, 0.012, 0.03, 0.045, red);
  builder.cylinder([-0.02, 0.03, 0], [0.02, 0.03, 0], 0.045, dark, { segments: 16 });
  const mesh = new Mesh(builder.build(), new MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.visible = false;
  return mesh;
}
