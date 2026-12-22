/** Proportions of the runner in metres. The geometry and the skeleton are both built from these. */
export const LENGTH = {
  upperArm: 0.285,
  forearm: 0.25,
  /** Wrist to knuckles, then knuckles to the middle joint of the fingers. */
  palm: 0.092,
  finger: 0.042,
  thigh: 0.45,
  shin: 0.43,
  /** The ankle joint above the sole, and the ball of the foot ahead of the ankle. */
  ankle: 0.095,
  ball: 0.125,
  /** Hips to the base of the neck. */
  spine: 0.5,
  /** Half the distance between the shoulder joints and between the hip joints. */
  shoulder: 0.172,
  hip: 0.088,
} as const;

/** Bones in skeleton order. Those of the limbs come in pairs: left, then right. */
export const BONE = {
  pelvis: 0,
  chest: 1,
  upperArm: 2,
  forearm: 4,
  /** Turns the lower half of the forearm along with the hand, as a real one does. */
  cuff: 6,
  hand: 8,
  /** Index and middle finger share a pair of joints, ring and little finger another. */
  fingers: 10,
  fingertips: 12,
  outerFingers: 14,
  outerFingertips: 16,
  thumb: 18,
  thumbTip: 20,
  thigh: 22,
  shin: 24,
  foot: 26,
  toes: 28,
  /** Not a bone at all: the handle for riding cables. */
  handle: 30,
} as const;

export const BONE_COUNT = 31;

/** Where the crossbar of the cable handle hangs: ahead of the middle of the body, and below the cable. */
export const HANDLE_AHEAD = 0.16;
export const HANDLE_DROP = 0.105;

/** Sides in the order their bones come in, and the sign of x on each. */
export const SIDES = [-1, 1] as const;

const WRIST = -LENGTH.upperArm - LENGTH.forearm;
const ANKLE = -LENGTH.thigh - LENGTH.shin;

/**
 * Where each joint sits while the body is being modelled. Every limb is modelled
 * hanging straight down from its own origin: x is to the right, -z the front of a
 * leg, the inside of an elbow and the palm of a hand.
 */
export const JOINT = {
  chest: [0, LENGTH.spine / 2, 0],
  elbow: [0, -LENGTH.upperArm, 0],
  wrist: [0, WRIST, 0],
  knuckles: [0, WRIST - LENGTH.palm, 0],
  fingerMiddle: [0, WRIST - LENGTH.palm - LENGTH.finger, 0],
  /** On the right hand; mirrored on the left. */
  thumb: [0.024, WRIST - 0.024, -0.005],
  thumbMiddle: [0.055, WRIST - 0.059, -0.011],
  knee: [0, -LENGTH.thigh, 0],
  ankle: [0, ANKLE, 0],
  ball: [0, ANKLE - LENGTH.ankle + 0.025, -LENGTH.ball],
} as const satisfies Record<string, readonly [number, number, number]>;
