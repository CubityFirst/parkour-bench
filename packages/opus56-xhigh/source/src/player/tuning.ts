/**
 * Every number that shapes how the runner moves lives here.
 * Units are metres, seconds and radians.
 */
export const TUNING = {
  /** Physics runs at this fixed step, whatever the display refresh rate. */
  fixedStep: 1 / 120,

  body: {
    radius: 0.36,
    standHeight: 1.8,
    crouchHeight: 0.92,
    eyeStand: 1.65,
    eyeCrouch: 0.74,
    /** Lips up to this height are walked over without losing speed. */
    stepHeight: 0.45,
    /** How far the feet stay glued to the floor on ramps and small drops. */
    snapDown: 0.36,
  },

  ground: {
    runSpeed: 5.6,
    sprintSpeed: 8.8,
    /** Extra top speed earned by keeping momentum up. */
    momentumSpeed: 1.6,
    crouchSpeed: 2.9,
    backwardFactor: 0.62,
    strafeFactor: 0.86,
    /** Push-off acceleration from standstill and close to top speed. */
    accelLow: 46,
    accelHigh: 10,
    /** Sideways acceleration: high, so direction changes feel immediate. */
    turnAccel: 62,
    brake: 44,
    /** Gentle bleed when faster than the current top speed. */
    overspeedFriction: 3.4,
  },

  air: {
    gravityRise: 21,
    gravityFall: 25,
    /** Applied while rising once the jump key is released: short hop. */
    gravityCut: 52,
    terminalSpeed: 46,
    control: 11,
    controlMaxSpeed: 5.8,
  },

  jump: {
    speed: 8.25,
    coyoteTime: 0.13,
    bufferTime: 0.15,
  },

  landing: {
    /** Impacts below this speed cost nothing. */
    softSpeed: 13,
    hardSpeed: 21,
    /** Share of horizontal speed lost in the hardest survivable landing. */
    hardLoss: 0.45,
    /** Hitting anything faster than this counts as a fall. */
    fatalSpeed: 23,
  },

  slide: {
    minEntrySpeed: 4.4,
    boost: 1.3,
    boostMax: 11.4,
    boostCooldown: 1.1,
    friction: 2.5,
    lateFriction: 8,
    lateAfter: 0.75,
    minTime: 0.4,
    endSpeed: 3.2,
    steer: 1.7,
    bufferTime: 0.28,
    slopeAccel: 16,
  },

  wallRun: {
    reach: 0.55,
    minSpeed: 4.6,
    /** Cosine of the widest angle between travel direction and the wall. */
    minAlong: 0.5,
    speed: 9.0,
    maxSpeed: 11.6,
    accel: 9,
    maxTime: 1.65,
    /** Gravity while fresh on the wall, and once grip runs out. */
    gravityStart: 5.2,
    gravityEnd: 17,
    gripTime: 0.85,
    entryLift: 1.1,
    entryMinLift: 1.6,
    entryMaxLift: 3.4,
    jumpUp: 7.7,
    jumpOut: 4.1,
    jumpLook: 2.6,
    coyoteTime: 0.16,
    /** Different walls that may be used before touching the ground again. */
    maxChain: 3,
  },

  vault: {
    baseReach: 1.05,
    reachPerSpeed: 0.17,
    minHeight: 0.4,
    maxHeight: 1.5,
    maxDepth: 2.1,
    minSpeed: 6.4,
    boost: 0.5,
    bufferTime: 0.3,
  },

  mantle: {
    reach: 0.42,
    minHeight: 0.15,
    maxHeight: 2.2,
    baseTime: 0.13,
    timePerMetre: 0.155,
    exitSpeedLow: 0.92,
    exitSpeedHigh: 0.62,
    exitMin: 3.4,
  },

  zip: {
    /** Hands are this far above the feet while hanging. */
    hang: 2.12,
    grabRadius: 1.25,
    startSpeed: 8.5,
    accel: 7.5,
    maxSpeed: 19,
    exitKeep: 0.62,
    exitLift: 2.2,
  },

  momentum: {
    gainPerSecond: 0.05,
    lossPerSecond: 0.9,
    lossBelowSpeed: 5,
    vault: 0.1,
    wallRun: 0.12,
    slide: 0.06,
    zip: 0.15,
    hardLanding: -0.4,
  },
} as const;

/** Top sprint speed for a momentum value between 0 and 1. */
export function sprintSpeedFor(momentum: number): number {
  return TUNING.ground.sprintSpeed + TUNING.ground.momentumSpeed * momentum;
}
