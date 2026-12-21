import * as THREE from 'three';
import { BodyPose, FOOT, TRUNK } from './Pose.ts';
import type { ArmPose, LegPose } from './Pose.ts';
import type { Stride } from './Stride.ts';
import { HANDLEBAR } from './Trolley.ts';

type Triple = readonly [number, number, number];
type Side = -1 | 1;

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const SIDES: readonly Side[] = [-1, 1];

interface HandShape {
  knuckles: readonly [number, number, number, number];
  middles: readonly [number, number, number, number];
  /** Spread, thumb fold, thumb out, thumb bend. */
  digits: readonly [number, number, number, number];
}

const RELAXED: HandShape = { knuckles: [0.32, 0.38, 0.45, 0.52], middles: [0.42, 0.50, 0.56, 0.60], digits: [-0.05, 0.12, 0, 0.18] };
const RUNNING: HandShape = { knuckles: [0.78, 0.90, 0.98, 1.05], middles: [1.10, 1.20, 1.25, 1.25], digits: [-0.09, 0.42, -0.10, 0.42] };
const OPEN: HandShape = { knuckles: [0.05, 0.10, 0.14, 0.12], middles: [0.24, 0.26, 0.30, 0.34], digits: [0.10, -0.10, 0.12, 0.10] };
const PLANTED: HandShape = { knuckles: [-0.04, 0.00, 0.00, -0.03], middles: [0.10, 0.09, 0.10, 0.12], digits: [0.09, -0.06, 0.16, 0.05] };
const LEDGE: HandShape = { knuckles: [0.42, 0.46, 0.48, 0.46], middles: [0.30, 0.32, 0.34, 0.34], digits: [0.02, 0.06, 0.05, 0.22] };
const BAR: HandShape = { knuckles: [1.12, 1.15, 1.18, 1.22], middles: [1.42, 1.45, 1.45, 1.40], digits: [-0.10, 0.62, -0.12, 0.62] };

const SHOULDER: Triple = [0.172, -0.205, 0.06];

/** Everything a pose may depend on, refreshed once per frame. */
export interface Motion {
  stride: Stride;
  /** Seconds since the body was created, for breathing and flailing. */
  clock: number;
  modeTime: number;
  /** 0..1 through a vault or mantle. */
  progress: number;
  /** 0 standing still, 1 moving at a jog or faster. */
  running: number;
  /** 0 jogging, 1 at a full sprint. */
  sprinting: number;
  crouching: number;
  /** Unit direction of travel relative to the view: +x right, -z ahead. */
  headingX: number;
  headingZ: number;
  verticalSpeed: number;
  /** Eye height above the feet, metres. */
  eyeHeight: number;
  wallSide: -1 | 0 | 1;
  /** Direction of the zipline relative to the view: turn to the left and climb, radians. */
  cableYaw: number;
  cableSlope: number;
  /** Alternates between vaults and jumps so that repeated moves differ. */
  leadSide: Side;
  /** Height of the surface under the hands relative to the eye, or null when unknown. */
  handSurface: number | null;
  /** Distance from the eye to the face of the wall during a wall run, metres. */
  wallDistance: number;
  /** 1 normally, smaller when the player asked for reduced motion. */
  liveliness: number;
}

const forward = new THREE.Vector3();
const axisX = new THREE.Vector3();
const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();
const basis = new THREE.Matrix4();
const cableTurn = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/** Aims a hand: where the fingers point and which way its back faces. */
function aimHand(arm: ArmPose, fingers: Triple, back: Triple): void {
  forward.fromArray(fingers).normalize();
  axisZ.copy(forward).negate();
  axisY.fromArray(back).addScaledVector(axisZ, -axisZ.dot(axisY)).normalize();
  axisX.crossVectors(axisY, axisZ);
  arm.rotation.setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ));
}

function shapeHand(arm: ArmPose, from: HandShape, to: HandShape = from, amount = 0): void {
  for (let i = 0; i < 4; i++) {
    arm.knuckles[i] = lerp(from.knuckles[i], to.knuckles[i], amount);
    arm.middles[i] = lerp(from.middles[i], to.middles[i], amount);
    arm.digits[i] = lerp(from.digits[i], to.digits[i], amount);
  }
}

function setArm(arm: ArmPose, x: number, y: number, z: number, pole: Triple, shoulder: Triple = SHOULDER): void {
  arm.wrist[0] = x;
  arm.wrist[1] = y;
  arm.wrist[2] = z;
  arm.pole.set(pole);
  arm.shoulder.set(shoulder);
}

function setLeg(leg: LegPose, x: number, y: number, z: number, pitch: number, pole: Triple = [0.12, 0, -1]): void {
  leg.ball[0] = x;
  leg.ball[1] = y;
  leg.ball[2] = z;
  leg.pole.set(pole);
  leg.foot[FOOT.pitch] = pitch;
  leg.foot[FOOT.yaw] = 0.1;
  leg.foot[FOOT.roll] = 0;
  leg.foot[FOOT.toe] = 0;
}

function setTrunk(pose: BodyPose, x: number, y: number, z: number, lean: number): void {
  pose.trunk[TRUNK.hipX] = x;
  pose.trunk[TRUNK.hipY] = y;
  pose.trunk[TRUNK.hipZ] = z;
  pose.trunk[TRUNK.lean] = lean;
}

/** Blends `pose` towards `other`. */
function mix(pose: BodyPose, other: BodyPose, amount: number): void {
  if (amount <= 0) return;
  for (let i = 0; i < pose.channels.length; i++) pose.channels[i] += (other.channels[i] - pose.channels[i]) * amount;
  for (let i = 0; i < 2; i++) pose.arms[i].rotation.slerp(other.arms[i].rotation, amount);
}

const scratchFingers: [number, number, number] = [0, 0, 0];
const scratchBack: [number, number, number] = [0, 0, 0];
const scratchPole: [number, number, number] = [0, 0, 0];

function mixTriple(target: [number, number, number], from: Triple, to: Triple, amount: number): Triple {
  for (let i = 0; i < 3; i++) target[i] = lerp(from[i], to[i], amount);
  return target;
}

/** The key poses. Each method writes a complete pose for one kind of movement. */
export class PoseLibrary {
  private readonly layer = new BodyPose();

  /** Standing, jogging, sprinting, crouching and the knee bend after a landing. */
  ground(pose: BodyPose, motion: Motion, landing: number): void {
    this.stand(pose, motion);
    if (motion.running > 0) {
      this.run(this.layer, motion);
      mix(pose, this.layer, motion.running);
    }
    if (motion.crouching > 0) {
      this.crouch(this.layer, motion);
      mix(pose, this.layer, motion.crouching);
    }
    if (landing > 0.001) this.absorbLanding(pose, landing * motion.liveliness);
  }

  private stand(pose: BodyPose, motion: Motion): void {
    const breath = Math.sin(motion.clock * 1.7) * 0.004 * motion.liveliness;
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      setArm(arm, 0.262, -0.70 + breath, 0.015, [0.35, 0, 1]);
      aimHand(arm, [-0.06, -1, -0.22], [1, 0, -0.12]);
      shapeHand(arm, RELAXED);
      setLeg(pose.legs[index], 0.105, 0, side === 1 ? -0.155 : -0.180, 0);
      pose.legs[index].foot[FOOT.yaw] = 0.14;
    }
    setTrunk(pose, 0, 0.900 + breath * 0.5, 0.150, 0.02);
  }

  private run(pose: BodyPose, motion: Motion): void {
    const { stride, sprinting, liveliness } = motion;
    const backwards = smoothstep(motion.headingZ, 0.2, 0.9);
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const swing = stride.armSwing(side) * lerp(0.55, 1, liveliness) * lerp(0.75, 1, sprinting) * (1 - 0.5 * backwards);
      const ahead = 0.5 + 0.5 * swing;
      setArm(
        arm,
        lerp(0.300, lerp(0.262, 0.240, sprinting), ahead),
        lerp(-0.47, lerp(-0.365, -0.305, sprinting), ahead) - 0.05 * (1 - swing * swing),
        lerp(0.13, lerp(-0.34, -0.395, sprinting), ahead),
        [0.42, -0.55, 0.8],
      );
      aimHand(arm,
        mixTriple(scratchFingers, [0.05, -0.35, -0.9], [-0.22, 0.42, -0.9], ahead),
        mixTriple(scratchBack, [1, 0.05, 0], [0.93, 0.38, 0.05], ahead));
      shapeHand(arm, RELAXED, RUNNING, lerp(0.6, 1, sprinting));
      this.runningLeg(pose.legs[index], motion, side);
    }
    setTrunk(pose, 0, lerp(0.870, 0.835, sprinting) + 0.012 * Math.cos(stride.phase * Math.PI * 4), 0.120, -0.03);
  }

  /** One foot through contact, roll-off, heel kick and reach. Planted feet move back exactly as fast as the ground. */
  private runningLeg(leg: LegPose, motion: Motion, side: Side): void {
    const { stride, sprinting, headingX, headingZ } = motion;
    const phase = stride.footPhase(side);
    const cycleLength = 2 * stride.stepLength;
    const contactShare = clamp(lerp(0.74, 0.88, sprinting) / cycleLength, 0.22, 0.6);
    const contactAt = lerp(0.20, 0.26, sprinting);
    const liftOffAt = contactAt - contactShare * cycleLength;
    const ahead = clamp(-headingZ, -1, 1);

    let reach: number;
    let height = 0;
    let pitch: number;
    let toe = 0;
    if (phase < contactShare) {
      const through = phase / contactShare;
      reach = contactAt - phase * cycleLength;
      pitch = 0.16 * (1 - smoothstep(through, 0, 0.18)) - 0.85 * smoothstep(through, 0.48, 1) ** 1.4;
      toe = Math.max(0, -pitch) * 0.85;
      if (pitch > 0) height = pitch * 0.02;
    } else {
      const swing = (phase - contactShare) / (1 - contactShare);
      const travel = swing * swing * (3 - 2 * swing);
      reach = lerp(liftOffAt, contactAt, travel) + 0.07 * Math.sin(Math.PI * swing) * swing;
      height = lerp(0.20, 0.34, sprinting) * Math.sin(Math.PI * swing ** 0.72);
      pitch = lerp(-0.85, 0.16, smoothstep(swing, 0.18, 0.92)) - lerp(0.30, 0.55, sprinting) * Math.sin(Math.PI * clamp(swing / 0.6, 0, 1));
      toe = 0.72 * (1 - smoothstep(swing, 0, 0.2));
    }
    const pitchShare = lerp(0.35, 1, clamp(ahead, 0, 1));
    setLeg(leg, lerp(0.092, 0.068, sprinting) + headingX * side * reach, height, headingZ * reach - 0.115, pitch * pitchShare);
    leg.foot[FOOT.toe] = toe * pitchShare;
    leg.foot[FOOT.yaw] = 0.06;
  }

  private crouch(pose: BodyPose, motion: Motion): void {
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const step = motion.stride.armSwing(side) * motion.running;
      setArm(arm, 0.395, -0.375, -0.02 - 0.10 * step, [0.7, -0.3, 0.7]);
      aimHand(arm, [0, -0.55, -0.85], [0.9, 0.4, 0]);
      shapeHand(arm, RELAXED);
      setLeg(pose.legs[index], 0.13, 0.05 * Math.max(0, step), (side === motion.leadSide ? -0.20 : 0.06) + 0.16 * step, side === motion.leadSide ? 0 : -0.45, [0.30, 0, -1]);
      pose.legs[index].foot[FOOT.toe] = side === motion.leadSide ? 0 : 0.42;
    }
    setTrunk(pose, 0, 0.40, 0.19, -0.12);
  }

  private absorbLanding(pose: BodyPose, amount: number): void {
    for (const arm of pose.arms) {
      const share = Math.min(1, amount * 0.9);
      arm.wrist[0] = lerp(arm.wrist[0], 0.335, share);
      arm.wrist[1] = lerp(arm.wrist[1], -0.335, share);
      arm.wrist[2] = lerp(arm.wrist[2], -0.37, share);
    }
    pose.trunk[TRUNK.hipY] -= 0.20 * amount;
    pose.trunk[TRUNK.hipZ] += 0.05 * amount;
  }

  air(pose: BodyPose, motion: Motion): void {
    const { verticalSpeed, clock, liveliness, leadSide } = motion;
    const falling = smoothstep(-verticalSpeed, -2.5, 4);
    const plunging = smoothstep(-verticalSpeed, 9, 17);
    const reachDown = smoothstep(-verticalSpeed, 2, 8) * (1 - plunging);
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      // The arm opposite the leading knee drives up on take-off, then both open out for balance.
      const drive = side === leadSide ? 0 : 1;
      const circle = clock * 6.5 + (side === 1 ? 0 : 1.9);
      const flail = plunging * liveliness;
      setArm(
        arm,
        lerp(lerp(0.36, 0.285, drive), lerp(0.445, 0.47, plunging), falling),
        lerp(lerp(-0.37, -0.275, drive), lerp(-0.255, -0.10, plunging), falling) + 0.045 * flail * Math.sin(circle),
        lerp(lerp(-0.22, -0.385, drive), lerp(-0.36, -0.34, plunging), falling) + 0.045 * flail * Math.cos(circle),
        mixTriple(scratchPole, [0.55, -0.6, 0.6], [0.55, -0.8, 0.45], falling),
      );
      aimHand(arm,
        mixTriple(scratchFingers, [-0.12, 0.40, -0.9], [0.30, 0.22, -0.9], falling),
        mixTriple(scratchBack, [0.80, 0.60, 0.1], [0.12, 0.96, 0.25], falling));
      shapeHand(arm, RELAXED, OPEN, falling);

      const leading = side === leadSide;
      const tuckZ = leading ? -0.30 : 0.36;
      const tuckY = leading ? 0.26 : 0.30;
      const pedal = 0.10 * flail * Math.sin(circle * 0.8 + (leading ? 0 : Math.PI));
      setLeg(
        pose.legs[index],
        0.095,
        lerp(tuckY, lerp(leading ? 0.13 : 0.19, 0.05, reachDown), falling),
        lerp(tuckZ, lerp(leading ? -0.24 : 0.10, leading ? -0.40 : -0.30, reachDown), falling) + pedal,
        lerp(leading ? -0.15 : -1.05, leading ? 0.12 : lerp(-0.45, 0.05, reachDown), falling),
      );
    }
    setTrunk(pose, 0, 0.90, lerp(0.06, 0.14, falling), 0.02);
  }

  slide(pose: BodyPose, motion: Motion): void {
    const { clock, liveliness, leadSide } = motion;
    const rattle = 0.004 * liveliness * Math.sin(clock * 47);
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const leading = side === leadSide;
      if (leading) {
        // The arm on the side of the straight leg floats up for balance.
        setArm(arm, 0.375, -0.265 + rattle, -0.375, [0.6, -0.75, 0.3]);
        aimHand(arm, [-0.02, 0.50, -0.86], [0.10, 0.70, 0.70]);
        shapeHand(arm, OPEN);
        arm.digits[0] = 0.2;
      } else {
        setArm(arm, 0.36, Math.max(-0.52, 0.045 - motion.eyeHeight), 0.20, [0.3, 0.2, 1]);
        aimHand(arm, [0.7, -0.05, 0.6], [0, 1, 0]);
        shapeHand(arm, PLANTED);
      }
      if (leading) setLeg(pose.legs[index], 0.085, 0.36 + rattle, -0.90, 0.95, [0.05, 1, -0.1]);
      else setLeg(pose.legs[index], 0.125, 0.155 + rattle, -0.66, 0.62, [0.35, 1, -0.2]);
      pose.legs[index].foot[FOOT.yaw] = leading ? 0.12 : 0.28;
    }
    setTrunk(pose, 0, 0.185, -0.03, 0.85);
  }

  wallRun(pose: BodyPose, motion: Motion): void {
    const { stride, headingX, headingZ, wallSide, liveliness } = motion;
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const near = side === wallSide;
      const swing = stride.armSwing(side) * liveliness;
      if (near) {
        // The wall lies along the direction of travel, an arm's width to this side.
        const wallX = -headingZ;
        const wallZ = headingX * side;
        const along = 0.435 + 0.045 * swing;
        const out = motion.wallDistance - 0.034;
        setArm(arm, headingX * side * along + wallX * out, -0.085 - 0.02 * swing, headingZ * along + wallZ * out, [0.35, -1, 0.35]);
        aimHand(arm, [headingX * side * 0.62 + wallX * 0.02, 0.78, headingZ * 0.62 + wallZ * 0.02], [-wallX, 0, -wallZ]);
        shapeHand(arm, PLANTED);
      } else {
        const ahead = 0.5 + 0.5 * swing;
        setArm(arm, lerp(0.40, 0.33, ahead), lerp(-0.40, -0.30, ahead), lerp(-0.10, -0.36, ahead), [0.7, -0.6, 0.4]);
        aimHand(arm, mixTriple(scratchFingers, [0.25, -0.1, -0.95], [0, 0.32, -0.95], ahead), [0.55, 0.83, 0.1]);
        shapeHand(arm, RELAXED, OPEN, 0.45);
      }
      const leg = pose.legs[index];
      this.runningLeg(leg, motion, side);
      const towardsWall = wallSide * side;
      leg.ball[0] += towardsWall * 0.27;
      leg.ball[1] += 0.10;
      leg.foot[FOOT.roll] = towardsWall * 0.65;
    }
    setTrunk(pose, -wallSide * 0.07, 0.90, 0.075, 0);
  }

  vault(pose: BodyPose, motion: Motion): void {
    const { progress, leadSide } = motion;
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const leading = side === leadSide;
      // The leading hand lands first; the obstacle then passes underneath while the arms push off.
      const plant = smoothstep(progress, 0, leading ? 0.16 : 0.24);
      const pass = smoothstep(progress, leading ? 0.30 : 0.38, 0.80);
      const release = smoothstep(progress, 0.66, 1);
      // Hands that really stayed on the obstacle would be out of sight at once, so they stay a little high.
      const surface = motion.handSurface === null ? lerp(-0.305, -0.60, pass) : clamp(motion.handSurface, lerp(-0.34, -0.62, pass), -0.26);
      const planted = lerp(-0.24, surface + 0.034, plant);
      const z = lerp(lerp(-0.42, -0.48, plant), 0.08, pass);
      setArm(arm, lerp(0.215, 0.26, pass) + (leading ? 0 : 0.03), lerp(planted, -0.44, release), lerp(z, -0.10, release), [0.75, -0.25, 0.6]);
      aimHand(arm,
        mixTriple(scratchFingers, [-0.18, 0.12 * (1 - plant), -1], [0.1, -0.35, -0.9], release),
        mixTriple(scratchBack, [0.10, 1, 0.05], [0.8, 0.6, 0], release));
      shapeHand(arm, PLANTED, RELAXED, release);

      const tuck = Math.sin(Math.PI * clamp(progress * 1.05, 0, 1));
      setLeg(pose.legs[index], lerp(0.09, 0.13, tuck), 0.46 * tuck, lerp(-0.02, leading ? -0.24 : -0.12, tuck), -0.35 * tuck, [0.35, 0.3, -1]);
    }
    setTrunk(pose, 0, 0.90, 0.10, -0.12);
  }

  mantle(pose: BodyPose, motion: Motion): void {
    const { progress, leadSide } = motion;
    const press = smoothstep(progress, 0.12, 0.5);
    const over = smoothstep(progress, 0.50, 0.88);
    const release = smoothstep(progress, 0.72, 1);
    const estimated = lerp(lerp(-0.10, -0.33, smoothstep(progress, 0, 0.42)), -0.62, smoothstep(progress, 0.40, 0.80));
    const surface = motion.handSurface === null ? estimated : clamp(motion.handSurface, -0.66, 0.25);
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      const wristAbove = lerp(-0.012, 0.034, press);
      setArm(
        arm,
        lerp(0.215, 0.25, press),
        lerp(surface + wristAbove, -0.50, release),
        lerp(lerp(-0.42, -0.45, press), 0.02, over),
        mixTriple(scratchPole, [0.45, -1, 0.1], [0.9, 0.1, 0.6], press),
      );
      aimHand(arm,
        mixTriple(scratchFingers, mixTriple(scratchPole, [-0.08, 0.42, -0.9], [-0.30, 0.0, -0.95], press), [0, -0.6, -0.7], release),
        mixTriple(scratchBack, mixTriple(scratchPole, [0.05, 0.9, 0.42], [0, 1, 0], press), [0.9, 0.4, 0], release));
      shapeHand(arm, LEDGE, PLANTED, press);

      const leading = side === leadSide;
      const knee = leading ? Math.sin(Math.PI * smoothstep(progress, 0.25, 1)) : 0;
      const settle = smoothstep(progress, 0.75, 1);
      setLeg(pose.legs[index], 0.10, lerp(0.10, 0, settle) + 0.44 * knee, lerp(0.05, -0.10, settle) - 0.22 * knee, lerp(-0.75, 0, Math.max(settle, knee)));
    }
    setTrunk(pose, 0, 0.90, 0.10, -0.06);
  }

  zipline(pose: BodyPose, motion: Motion): void {
    const { clock, liveliness, leadSide } = motion;
    const sway = liveliness * Math.sin(clock * 2.1);
    const kick = liveliness * Math.sin(clock * 3.3);
    for (const side of SIDES) {
      const index = side === 1 ? 1 : 0;
      const arm = pose.arms[index];
      // Overhand grip: the bar lies across the palm, 82 mm up the hand from the wrist.
      setArm(arm, 0.155, HANDLEBAR[1] - 0.070, HANDLEBAR[2] + 0.052, [1, 0.2, 0.6], [0.245, 0.005, 0.07]);
      aimHand(arm, [0, 0.94, -0.34], [0, 0.34, 0.94]);
      shapeHand(arm, BAR);
      // The trolley stays in line with the cable while the player looks around.
      arm.wrist[1] -= HANDLEBAR[2] * Math.tan(motion.cableSlope);
      cableTurn.setFromAxisAngle(UP, motion.cableYaw * side);
      forward.fromArray(arm.wrist).applyQuaternion(cableTurn).toArray(arm.wrist);
      arm.rotation.premultiply(cableTurn);

      const leading = side === leadSide;
      setLeg(
        pose.legs[index],
        (leading ? 0.125 : 0.155) + side * 0.02 * sway,
        (leading ? 1.10 : 1.00) + 0.018 * kick * (leading ? 1 : -1),
        leading ? -0.93 : -0.86,
        leading ? 0.42 : 0.30,
        [0.10, 1, -0.3],
      );
      pose.legs[index].foot[FOOT.yaw] = 0.12;
    }
    setTrunk(pose, 0.015 * sway, 0.93, -0.08, 0.32);
  }
}
