import type { Vector3 } from 'three';
import { TUNING } from '../tuning';
import { HANDLE_AHEAD, HANDLE_DROP, LENGTH, SIDES } from './anatomy';
import { LimbPose, type Pose } from './Pose';

const DEG = Math.PI / 180;
/** Workspace for the hands on the cable. */
const grip = new LimbPose();

/** What the runner is doing, expressed in their own space, for the poses below to follow. */
export interface Motion {
  /** The eyes. Hands are mostly placed from here, so that they keep their place in the view. */
  eye: Vector3;
  /** Looking up or down, in radians. */
  pitch: number;
  speed: number;
  /** Direction of travel on the ground plane, x to the right and -z ahead. */
  travelX: number;
  travelZ: number;
  /** Vertical speed, and free height below the feet when in the air. */
  rise: number;
  clearance: number;
  /** Running cycle in radians: the left foot lands on even multiples of pi, the right foot on odd ones. */
  stride: number;
  /** Seconds the game has been running, for small idle movements. */
  time: number;
  /** The leg that goes first in jumps and slides: 0 left, 1 right. */
  lead: 0 | 1;
  /** The hand that takes the weight in a vault, -1 left or 1 right, and where it takes hold. */
  support: -1 | 1;
  grip: Vector3;
  /** Side the wall is on, the direction along it, and how far it is from the middle of the body. */
  wall: -1 | 1;
  wallX: number;
  wallZ: number;
  wallDistance: number;
  /** Seconds spent on the cable so far, the direction it leads in, and how far the body is from hanging below it. */
  cableTime: number;
  cable: Vector3;
  swing: Vector3;
  /** How far the left and the right hand have let go of the cable, 0 to 1. */
  free: [number, number];
  /** Height of the ground at a spot around the runner. */
  groundAt(x: number, z: number): number;
}

type PoseFunction = (pose: Pose, motion: Motion) => void;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** 0 below `from`, 1 above `to`, and smooth in between. */
export function smooth(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * Places a foot by the ball it stands on, with the heel raised by an angle.
 * `ahead` and `out` are measured along and across the way the toes point.
 */
function plant(foot: LimbPose, x: number, y: number, z: number, heading: number, heelUp: number, toes = Math.max(0, heelUp)): void {
  const aheadX = -Math.sin(heading);
  const aheadZ = -Math.cos(heading);
  const sin = Math.sin(heelUp);
  const cos = Math.cos(heelUp);
  const back = LENGTH.ball * cos - (LENGTH.ankle - 0.025) * sin;
  foot.at.set(x - aheadX * back, y + 0.025 + (LENGTH.ankle - 0.025) * cos + LENGTH.ball * sin, z - aheadZ * back);
  foot.aim.set(aheadX * cos, -sin, aheadZ * cos);
  foot.face.set(-aheadX * sin, -cos, -aheadZ * sin);
  foot.curl = Math.min(toes, 0.9);
}

/** Places a hand relative to the eyes. The palm faces `(px, py, pz)`, the fingers point along `(ax, ay, az)`. */
function hold(
  hand: LimbPose, eye: Vector3, x: number, y: number, z: number,
  [ax, ay, az]: readonly [number, number, number], [px, py, pz]: readonly [number, number, number], curl: number,
): void {
  hand.at.set(eye.x + x, eye.y + y, eye.z + z);
  hand.aim.set(ax, ay, az);
  hand.face.set(px, py, pz);
  hand.curl = curl;
}

/** Lets a hand rise and sink partly with the view, so that it stays in the corner of the eye. Fades out when looking at the feet. */
function followView(hand: LimbPose, { eye, pitch }: Motion): void {
  const angle = pitch * 0.62 * (1 - smooth(0.35, 1.05, -pitch));
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const turn = (v: Vector3, originY: number, originZ: number) => {
    const y = v.y - originY;
    const z = v.z - originZ;
    v.y = originY + y * cos - z * sin;
    v.z = originZ + y * sin + z * cos;
  };
  turn(hand.at, eye.y, eye.z);
  turn(hand.aim, 0, 0);
  turn(hand.face, 0, 0);
}

/** Standing, walking and running, all one motion that grows with speed. */
export const run: PoseFunction = (pose, m) => {
  const { eye, speed, stride } = m;
  const moving = smooth(0.4, 1.8, speed);
  const effort = clamp01(speed / TUNING.run.sprintSpeed);
  const backwards = m.travelZ > 0.25;
  // The hips turn with the way the feet are going; going backwards they face away from it.
  const heading = Math.atan2(backwards ? m.travelX : -m.travelX, Math.abs(m.travelZ));
  const hips = Math.min(0.9, Math.max(-0.9, heading)) * moving;
  const swing = Math.cos(stride + 0.3);
  // Arms kept lower leave the view of the feet clear.
  const looking = smooth(0.4, 1, -m.pitch);

  pose.lean = mix(2, 11, effort) * DEG * (backwards ? -0.5 : 1);
  pose.tilt = 0;
  pose.turn = (0.35 * hips) + swing * 9 * DEG * effort * moving;
  pose.hipTurn = hips - swing * 8 * DEG * moving;

  // Ground covered in one full cycle of two steps, and by a foot while it is planted.
  const cycle = Math.max(0.2, speed / ((1.55 + 0.29 * speed) / 2));
  const contact = Math.min(0.6 * cycle, 0.56 + 0.042 * speed);
  const duty = contact / cycle;
  const front = contact * 0.4;
  const kick = mix(0.07, 0.34, effort);

  for (const [index, side] of SIDES.entries()) {
    const foot = pose.feet[index]!;
    const turns = (stride - index * Math.PI) / (Math.PI * 2);
    const u = turns - Math.floor(turns);
    let ahead: number;
    let height = 0;
    let heelUp: number;
    if (u < duty) {
      // Planted: moves back exactly as fast as the body moves on, and rolls off the toes at the end.
      const t = u / duty;
      ahead = front - contact * t;
      heelUp = mix(-6, 0, smooth(0, 0.25, t)) * DEG + smooth(0.45, 1, t) * 48 * DEG;
    } else {
      const t = (u - duty) / (1 - duty);
      const pass = t * t * (3 - 2 * t);
      ahead = front - contact + contact * pass - 0.16 * effort * Math.sin(Math.PI * clamp01(t * 2.2)) + 0.14 * effort * Math.sin(Math.PI * clamp01(t * 2 - 1));
      height = kick * Math.sin(Math.PI * t ** 0.8) ** 0.9;
      heelUp = mix(48, -6, smooth(0.35, 0.95, t)) * DEG + 34 * DEG * effort * Math.sin(Math.PI * clamp01(t * 1.8));
    }
    const width = side * mix(0.1, 0.065, effort);
    const x = mix(side * 0.105, width + m.travelX * ahead, moving);
    const z = mix(index === 0 ? -0.09 : -0.02, m.travelZ * ahead + 0.06, moving) - (1 - moving) * 0.05;
    const toe = hips + side * -7 * DEG;
    plant(foot, x, m.groundAt(x, z) + height * moving, z, toe, heelUp * moving, heelUp * moving * (height > 0.02 ? 0.3 : 1));
    foot.bend.set(-Math.sin(hips) + side * 0.12, 0.15, -Math.cos(hips));

    const hand = pose.hands[index]!;
    // Arms swing against the legs: 1 all the way ahead, -1 all the way back.
    const c = (index === 0 ? -swing : swing) * smooth(0.6, 5, speed);
    const pump = smooth(2.5, 8.6, speed);
    const reach = mix(0.3, 1, pump) * mix(1, 0.7, looking);
    hold(
      hand, eye,
      side * (mix(0.265, 0.25, pump) - 0.055 * c * reach),
      mix(-0.84, mix(-0.5, -0.62, looking), pump) + (0.17 * c + 0.06 * c * c) * reach,
      mix(0.0, -0.17, pump) - 0.27 * c * reach,
      [side * -0.12, mix(-1, 0.35 + 0.5 * c, pump), mix(-0.15, -1, pump)],
      [-side, mix(0, -0.25, pump), mix(0.1, 0, pump)],
      mix(0.42, 0.8, pump),
    );
    hand.bend.set(side * 0.45, -0.25, 1);
    followView(hand, m);
  }
};

/** Bent low under something, on bent knees. */
export const crouch: PoseFunction = (pose, m) => {
  run(pose, m);
  const { eye } = m;
  const sway = Math.sin(m.stride) * smooth(0.4, 1.8, m.speed);
  pose.lean = 62 * DEG;
  pose.turn *= 0.4;
  for (const [index, side] of SIDES.entries()) {
    const foot = pose.feet[index]!;
    foot.at.z += 0.3;
    foot.at.x += side * 0.05;
    foot.bend.set(side * 0.5, 0.7, -1);
    const hand = pose.hands[index]!;
    hold(hand, eye, side * 0.27, -0.46, -0.26 - 0.1 * sway * side, [side * -0.2, -0.45, -1], [-side * 0.3, -1, 0.2], 0.35);
    hand.bend.set(side, -0.1, 0.8);
  }
};

/** Off the ground: a long stride on the way up, legs gathering on the way over, feet reaching for the landing. */
export const air: PoseFunction = (pose, m) => {
  const { eye, rise, clearance, time } = m;
  const falling = smooth(4, -8, rise);
  const over = clamp01((4 - rise) / 12);
  const plunge = clamp01((-rise - 9) / 14);
  // The last stretch before touching down, when there is ground right below.
  const landing = rise < 0 ? 1 - smooth(0.05, 1.1, clearance) : 0;

  pose.lean = mix(mix(12, 3, over), 9, landing) * DEG;
  pose.tilt = 0;
  pose.turn = (m.lead === 1 ? 1 : -1) * 7 * DEG * (1 - over);
  pose.hipTurn = -pose.turn;

  for (const [index, side] of SIDES.entries()) {
    const first = index === m.lead;
    const foot = pose.feet[index]!;
    const x = side * mix(0.09, 0.12, over);
    const upZ = first ? -0.42 : 0.5;
    const upY = first ? 0.42 : 0.3;
    const overZ = first ? -0.3 : 0.1;
    const overY = first ? 0.27 : 0.36;
    const z = mix(mix(upZ, overZ, over), first ? -0.24 : 0.02, landing);
    // Straighten out towards the ground, never through it.
    const y = mix(mix(upY, overY, over), first ? 0.02 : 0.12, landing);
    const heelUp = mix(mix(first ? 8 : 62, first ? 2 : 38, over), first ? -8 : 12, landing) * DEG;
    plant(foot, x + 0.02 * side * Math.sin(time * 5 + index) * plunge, y, z, side * -6 * DEG, heelUp, 0.1);
    foot.bend.set(side * 0.16, 0.2, -1);

    const hand = pose.hands[index]!;
    // The arm opposite the leading leg is ahead.
    const ahead = first ? 0 : 1;
    const flail = Math.sin(time * 9 + index * 2.4) * 0.035 * (0.35 + plunge);
    hold(
      hand, eye,
      side * mix(0.3 + 0.06 * (1 - ahead), 0.42, falling),
      mix(mix(-0.42, -0.31, ahead), -0.3 + 0.1 * plunge, falling) + flail,
      mix(mix(-0.16, -0.4, ahead), -0.33, falling),
      [side * mix(0.1, 0.45, falling), mix(0.25, 0.1, falling), -1],
      [-side * mix(0.8, 0.25, falling), -1, mix(0, -0.25, falling)],
      mix(0.5, 0.16, falling),
    );
    hand.bend.set(side * 0.9, -0.55, 0.6);
    followView(hand, m);
  }
};

/** Feet first along the ground, one leg stretched out and the other tucked under. */
export const slide: PoseFunction = (pose, m) => {
  const { eye, time } = m;
  const heading = Math.atan2(-m.travelX, -m.travelZ);
  const turn = Math.min(0.8, Math.max(-0.8, heading));
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  /** From along and across the slide to the runner's space. */
  const place = (v: Vector3, across: number, y: number, ahead: number) => v.set(across * cos - ahead * sin, y, -across * sin - ahead * cos);
  const buzz = Math.sin(time * 47) * 0.004 * clamp01(m.speed / 8);

  pose.lean = -50 * DEG;
  pose.tilt = (m.lead === 1 ? -1 : 1) * 7 * DEG;
  pose.turn = turn * 0.5;
  pose.hipTurn = turn;

  for (const [index, side] of SIDES.entries()) {
    const first = index === m.lead;
    const foot = pose.feet[index]!;
    if (first) {
      place(foot.at, side * 0.12, 0.13 + buzz, 1.12);
      foot.aim.set(-sin * 0.55 + side * 0.12, 0.84, -cos * 0.55);
      foot.face.set(-sin * 0.84, -0.55, -cos * 0.84);
      place(foot.bend, side * 0.25, 1, 0.3);
      foot.curl = 0.1;
    } else {
      place(foot.at, side * 0.02, 0.115 + buzz, 0.62);
      foot.aim.set(-sin * 0.8 - side * 0.35, 0.35, -cos * 0.8);
      foot.face.set(-sin * 0.3, -1, -cos * 0.3);
      place(foot.bend, side * 0.95, 0.8, 0.4);
      foot.curl = 0;
    }
    const hand = pose.hands[index]!;
    if (first) {
      // Balancing, low in the corner of the view.
      hold(hand, eye, side * 0.36, -0.22, -0.42, [side * 0.35, 0.3, -1], [-side * 0.35, -1, -0.2], 0.22);
      hand.bend.set(side, -0.6, 0.3);
    } else {
      // Trailing along the ground beside the hips.
      hold(hand, eye, side * 0.47, 0.055 - eye.y + buzz, 0.06, [side * 0.5, -0.25, 0.75], [side * 0.1, -1, 0], 0.1);
      hand.bend.set(side * 0.7, 0.5, 0.8);
    }
  }
};

/** Running along a wall: the near hand brushes it while the feet step on it. */
export const wallRun: PoseFunction = (pose, m) => {
  const { eye, wall, wallDistance, stride } = m;
  // Along the wall, and from the body straight to it.
  const alongX = m.wallX;
  const alongZ = m.wallZ;
  const heading = Math.atan2(-alongX, -alongZ);
  const outX = -alongZ * wall;
  const outZ = alongX * wall;
  const swing = Math.cos(stride + 0.3);
  const turn = Math.min(1, Math.max(-1, heading));

  pose.lean = 8 * DEG;
  pose.tilt = wall * 17 * DEG;
  pose.turn = turn * 0.4 + swing * 5 * DEG;
  pose.hipTurn = turn - swing * 9 * DEG;

  for (const [index, side] of SIDES.entries()) {
    const near = side === wall;
    const foot = pose.feet[index]!;
    const turns = (stride - index * Math.PI) / (Math.PI * 2);
    const u = turns - Math.floor(turns);
    const duty = 0.27;
    let ahead: number;
    let off = 0;
    let heelUp: number;
    if (u < duty) {
      const t = u / duty;
      ahead = 0.4 - 0.95 * t;
      heelUp = smooth(0.4, 1, t) * 0.8;
    } else {
      const t = (u - duty) / (1 - duty);
      ahead = -0.55 + 0.95 * t * t * (3 - 2 * t);
      off = 0.2 * Math.sin(Math.PI * t);
      heelUp = mix(0.8, 0, smooth(0.3, 0.9, t)) + 0.4 * Math.sin(Math.PI * clamp01(t * 1.8));
    }
    // The soles are on the wall, toes along it and a little up.
    const reach = wallDistance - 0.085 - off;
    const height = (near ? 0.34 : 0.14) + 0.1 * ahead;
    foot.at.set(outX * reach + alongX * ahead, height, outZ * reach + alongZ * ahead);
    const sin = Math.sin(heelUp);
    const cos = Math.cos(heelUp);
    foot.aim.set(alongX * cos + outX * sin, 0.3, alongZ * cos + outZ * sin);
    foot.face.set(outX * cos - alongX * sin, -0.55, outZ * cos - alongZ * sin);
    foot.curl = heelUp * 0.8;
    foot.bend.set(alongX - outX * 0.5, 0.5, alongZ - outZ * 0.5);

    const hand = pose.hands[index]!;
    if (near) {
      const out = wallDistance - 0.022;
      const sweep = 0.4 + 0.05 * swing;
      hand.at.set(outX * out + alongX * sweep, eye.y - 0.17 + 0.02 * swing, outZ * out + alongZ * sweep);
      hand.aim.set(alongX * 0.75, 0.8, alongZ * 0.75);
      hand.face.set(outX, 0, outZ);
      hand.curl = 0.07;
      hand.bend.set(-outX * 0.2 - alongX * 0.5, -1, -outZ * 0.2 - alongZ * 0.5);
    } else {
      hold(
        hand, eye, side * 0.4, -0.36 + 0.05 * swing, -0.3 - 0.06 * swing * side,
        [side * 0.4, 0.2, -1], [-side * 0.5, -1, 0], 0.4,
      );
      hand.bend.set(side, -0.6, 0.5);
    }
  }
};

/** Over an obstacle on one hand, legs swinging past on the other side. */
export const vault: PoseFunction = (pose, m) => {
  const { eye, support, grip } = m;
  // How far the hips are past the hand: 0 on the way in, 1 on the way out.
  const past = smooth(0.35, -0.55, -grip.z);
  pose.lean = mix(36, 14, past) * DEG;
  pose.tilt = -support * 16 * DEG;
  // The shoulder over the supporting hand comes forward first, then the body turns past it.
  pose.turn = support * mix(28, -14, past) * DEG;
  pose.hipTurn = support * mix(-8, -22, past) * DEG;

  for (const [index, side] of SIDES.entries()) {
    const foot = pose.feet[index]!;
    const first = side !== support;
    // Both feet pass beside the hand, knees up, at the height of the hips.
    const away = -support * (first ? 0.42 : 0.24);
    const ahead = mix(first ? 0.1 : -0.18, first ? 0.62 : 0.4, past);
    foot.at.set(away, eye.y - mix(first ? 0.86 : 0.98, first ? 0.92 : 0.84, past), -ahead);
    foot.aim.set(-support * 0.25, mix(-0.25, 0.25, past), -1);
    foot.face.set(-support * 0.3, -1, mix(0.35, -0.25, past));
    foot.bend.set(-support * 0.3, 1, -0.7);
    foot.curl = 0;

    const hand = pose.hands[index]!;
    if (!first) {
      hand.at.set(support * 0.17, grip.y + 0.035, grip.z);
      hand.aim.set(support * 0.45, -0.12, -0.9);
      hand.face.set(0, -1, 0.1);
      hand.curl = 0.06;
      hand.bend.set(support, 0.1, 0.45);
    } else {
      hold(hand, eye, side * 0.34, -0.3, -0.4, [side * 0.25, 0.15, -1], [-side * 0.4, -1, 0], 0.35);
      hand.bend.set(side, -0.5, 0.5);
    }
  }
};

/** Up over a ledge: both hands on the edge, then pushing down past the hips. */
export const climb: PoseFunction = (pose, m) => {
  const { eye, grip } = m;
  const past = smooth(0.4, -0.35, -grip.z);
  pose.lean = mix(6, 34, past) * DEG;
  pose.tilt = 0;
  pose.turn = 0;
  pose.hipTurn = 0;
  for (const [index, side] of SIDES.entries()) {
    const first = index === m.lead;
    const foot = pose.feet[index]!;
    foot.at.set(side * 0.13, eye.y - mix(first ? 1.05 : 1.45, first ? 0.95 : 1.15, past), mix(-0.12, first ? -0.34 : 0.2, past));
    foot.aim.set(0, first ? 0.1 : -0.5, -1);
    foot.face.set(0, -1, first ? -0.1 : 0.5);
    foot.bend.set(side * 0.3, 0.6, -1);
    foot.curl = first ? 0 : 0.4;
    const hand = pose.hands[index]!;
    hand.at.set(side * 0.21, grip.y + 0.04, grip.z);
    hand.aim.set(side * -0.12, -0.18, -1);
    hand.face.set(0, -1, 0.15);
    hand.curl = 0.2;
    hand.bend.set(side * 0.8, mix(-0.6, 0.5, past), 0.6);
  }
};

/** Where the crossbar of the handle is: on the cable, while the body may still be swinging in below it. */
export function handleAt(out: Vector3, { cable, swing }: Motion): Vector3 {
  return out.set(0, TUNING.zipline.hang - HANDLE_DROP, 0).addScaledVector(cable, HANDLE_AHEAD).sub(swing);
}

/**
 * Hanging from the cable, knees drawn up and shoes out in front. Both hands hold on, but one that has let go, or that
 * would have to reach across the view for its end of the handle while the body is still swinging in, is at the side.
 */
export const cable: PoseFunction = (pose, m) => {
  const { eye, time, cable: ahead, swing } = m;
  const heading = Math.min(0.9, Math.max(-0.9, Math.atan2(-ahead.x, -ahead.z)));
  const settled = smooth(0, 0.6, m.cableTime);
  const sway = Math.sin(time * 1.7) * 0.03;
  pose.lean = -14 * DEG * settled;
  pose.tilt = Math.sin(time * 1.25) * 2.5 * DEG;
  pose.turn = heading;
  pose.hipTurn = heading * 0.9 + sway;
  const sin = Math.sin(pose.hipTurn);
  const cos = Math.cos(pose.hipTurn);
  for (const [index, side] of SIDES.entries()) {
    const first = index === 0;
    const foot = pose.feet[index]!;
    const reach = mix(first ? 0.1 : -0.3, first ? 0.8 : 0.56, settled) + sway * side;
    const apart = side * 0.12;
    foot.at.set(apart * cos - reach * sin, eye.y - mix(1.45, first ? 0.52 : 0.64, settled) + sway * side * 0.7, -apart * sin - reach * cos);
    foot.aim.set(-sin * 0.8, 0.42, -cos * 0.8);
    foot.face.set(-sin * 0.42, -0.9, -cos * 0.42);
    foot.bend.set(side * 0.25 - sin * 0.4, 1, -0.4 * cos);
    foot.curl = 0;
    const hand = pose.hands[index]!;
    // Knuckles over the crossbar.
    handleAt(grip.at, m);
    grip.at.x += -ahead.z * side * 0.112 - ahead.x * 0.02;
    grip.at.y -= LENGTH.palm + 0.004;
    grip.at.z += ahead.x * side * 0.112 - ahead.z * 0.02;
    grip.aim.set(0, 1, 0);
    grip.face.copy(ahead);
    grip.curl = 0.93;
    // Elbows down and back, or the upper sleeves hang into the top corners of the view.
    grip.bend.set(side * 0.6, -0.6, 1);
    hold(hand, eye, side * 0.44, -0.3, -0.06, [side * 0.35, 0.5, -0.8], [-side * 0.4, -0.6, -0.7], 0.25);
    hand.bend.set(side, -0.6, 0.6);
    const across = smooth(0, 0.1, (eye.x - grip.at.x) * side);
    const away = Math.max(m.free[index]!, across * smooth(0.02, 0.1, swing.length()));
    hand.scale(away);
    hand.add(grip, 1 - away);
    // It goes up and down beside the head, just out of sight.
    hand.at.z += 0.2 * Math.sin(Math.PI * away);
  }
};

/** Hands thrown out in front to catch a heavy landing or a wall. Only the arms count. */
export const brace: PoseFunction = (pose, m) => {
  for (const [index, side] of SIDES.entries()) {
    const hand = pose.hands[index]!;
    hold(hand, m.eye, side * 0.24, -0.33, -0.4, [side * -0.1, 0.45, -1], [-side * 0.25, -1, -0.55], 0.12);
    hand.bend.set(side, -0.45, 0.7);
  }
};
