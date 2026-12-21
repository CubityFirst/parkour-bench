/**
 * Every number that defines how movement feels. Units are metres and seconds.
 * The course in world/LevelLayout.ts is built around these values, so run
 * `npm test` after changing them: a scripted runner checks it can still finish.
 */
export const FIXED_DT = 1 / 120;

export const BODY = {
  halfWidth: 0.35,
  standHeight: 1.8,
  crouchHeight: 0.9,
  standEye: 1.64,
  crouchEye: 0.72,
  /** Hands above the feet when reaching for a cable. */
  handReach: 2.15,
};

export const MOVE = {
  walkSpeed: 5.2,
  sprintSpeed: 9.2,
  crouchSpeed: 3,
  /** Strong push off the mark, tapering towards top speed. */
  accelLow: 34,
  accelHigh: 9,
  brake: 38,
  reverseBrake: 55,
  /** How fast sideways drift is scrubbed off when changing direction. */
  turnGrip: 11,
  /** Speed above the current maximum bleeds off gently, so momentum is kept. */
  overspeedDrag: 3.2,

  gravityUp: 23,
  gravityDown: 28,
  /** Applied while rising with jump released: this gives variable jump height. */
  gravityCut: 58,
  terminalSpeed: 45,
  jumpSpeed: 8.3,
  coyoteTime: 0.13,
  jumpBuffer: 0.15,
  /** A press made during a vault, climb or under a duct waits this long. */
  jumpHold: 0.6,

  airAccel: 13,
  airMinSpeed: 4.5,

  stepHeight: 0.42,
  /** Landings harder than this cost some speed unless the player slides out. */
  hardLanding: 15,
  hardLandingKeep: 0.72,
};

export const SLIDE = {
  minStartSpeed: 5,
  boost: 1.6,
  boostMaxSpeed: 11,
  boostCooldown: 1.1,
  friction: 2.6,
  frictionGrowth: 2.2,
  endSpeed: 3.2,
  steer: 1.7,
  minTime: 0.28,
};

export const WALL = {
  minSpeed: 4.6,
  reach: 0.7,
  /** Shorter faces (vents, posts) are obstacles, not something to run on. */
  minLength: 6,
  /** In the air, steer gently on to a wall this close beside the runner. */
  pullRange: 1.6,
  pullAccel: 30,
  pullSpeed: 4.5,
  runSpeed: 9.6,
  accel: 7,
  maxTime: 1.55,
  /** Each run in one airborne chain lasts this fraction of the one before. */
  chainFade: 0.85,
  maxChain: 4,
  entryLiftMin: 1.6,
  entryLiftMax: 3.4,
  gravityEarly: 4,
  gravityLate: 13,
  lateAfter: 0.95,
  jumpUp: 7.7,
  jumpOut: 5.2,
  jumpLook: 3.2,
  coyoteTime: 0.16,
};

export const VAULT = {
  buffer: 0.32,
  minHeight: 0.43,
  maxHeight: 1.5,
  maxDepth: 2.6,
  reachBase: 0.85,
  reachPerSpeed: 0.13,
  minExitSpeed: 6.2,
};

export const MANTLE = {
  minHeight: 0.4,
  maxHeight: 2.3,
  maxFallSpeed: 15,
  baseTime: 0.17,
  timePerMetre: 0.13,
  minExitSpeed: 4.4,
  keepSpeed: 0.8,
  /** Speed lost to the wall this recently still counts. */
  speedMemory: 0.25,
};

export const ZIP = {
  grabRadius: 1.9,
  interactRadius: 2.1,
  accel: 9,
  maxSpeed: 17,
  exitSpeed: 10,
  jumpUp: 6,
};
