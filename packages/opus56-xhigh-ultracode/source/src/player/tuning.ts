/**
 * Every number that shapes how the runner feels, in metres and seconds.
 *
 * The level is laid out against these values (tests/route.test.ts replays the whole course with them),
 * so run `npm test` after changing anything here.
 */
export const TUNING = {
  /** Simulation rate. Rendering interpolates between steps, so feel is identical at any frame rate. */
  fixedStep: 1 / 120,

  body: {
    radius: 0.35,
    standHeight: 1.8,
    slideHeight: 0.95,
    eyeStand: 1.66,
    eyeSlide: 0.72,
    /** Ledges up to this height are walked over without breaking stride. */
    stepHeight: 0.42,
    /** Same idea while airborne: clip a roof edge by a few centimetres and you still make it. */
    airStepHeight: 0.34,
  },

  /** A shoulder that would graze a corner by a few centimetres is steered around it. */
  slip: {
    minSpeed: 3,
    /** Widest overlap that is forgiven, and how quickly the body is moved aside. */
    maxShift: 0.3,
    speed: 3.6,
    /** Seconds of travel to look ahead. */
    lookAhead: 0.1,
  },

  ground: {
    runSpeed: 5.6,
    sprintSpeed: 9.4,
    crouchSpeed: 3.0,
    /** Multiplier when moving mostly sideways or backwards. */
    strafeFactor: 0.82,
    backFactor: 0.62,
    /** Snappy off the line, then a longer build-up to full sprint. */
    accelLow: 46,
    accelHigh: 6.5,
    accelKnee: 6.2,
    brake: 42,
    stopFriction: 34,
    /** Speed above the current maximum (slides, zip lines, vault exits) bleeds off gently. */
    overspeedFriction: 3.2,
    turnRateLow: 22,
    turnRateHigh: 7.5,
    /** Pushing into a wall steeper than this (as sin of the angle) starts to cost speed. */
    scrapeFree: 0.72,
  },

  air: {
    gravityUp: 23,
    gravityDown: 28,
    /** Applied while rising after the jump key was released early. */
    jumpCutGravity: 62,
    terminalSpeed: 48,
    steerAccel: 15,
    /** Air steering may build up to this speed from a standstill, but never adds to a faster jump. */
    steerSpeedCap: 6.2,
  },

  jump: {
    speed: 8.1,
    coyoteTime: 0.13,
    bufferTime: 0.16,
    /** Leaving a ramp adds this share of the ramp's upward speed to the jump. */
    rampCarry: 0.85,
  },

  land: {
    /** Impact speeds between these two scrub speed progressively. Landing in a slide avoids it. */
    softImpact: 11.5,
    hardImpact: 21,
    maxScrub: 0.45,
  },

  slide: {
    minEntrySpeed: 4.6,
    boost: 1.3,
    boostCap: 11.6,
    boostCooldown: 1.1,
    /** Friction ramps from low to high over the first moments, so a slide starts fast. */
    frictionStart: 1.6,
    frictionEnd: 8.5,
    frictionRamp: 1.1,
    endSpeed: 3.6,
    /** Never slower than this while there is no room to stand up, so nobody gets stuck. */
    tunnelSpeed: 5.2,
    minDuration: 0.32,
    steerRate: 2.1,
    bufferTime: 0.22,
  },

  wallRun: {
    minSpeed: 4.8,
    minAirTime: 0.06,
    /** Reach from the body axis to the wall: generous when moving or steering towards it. */
    reachToward: 1.45,
    reachParallel: 1.3,
    /**
     * Red panels are made to be caught: a runner who flies past one within this distance is drawn
     * sideways towards it, at this speed.
     */
    guideReach: 2.7,
    guideSpeed: 5,
    guideAccel: 40,
    /** Share of the speed that may go sideways; has to stay below maxApproach. */
    guideSlope: 0.6,
    /** The wall must reach at least this far above the feet. */
    minWallAbove: 1.5,
    /** Steepest approach, as sin(angle) between the velocity and the wall. */
    maxApproach: 0.77,
    /** The view may be turned this far off the wall when catching it, as cos(angle): 53 degrees. */
    minLookAlong: 0.6,
    speed: 9.6,
    accel: 9,
    entryLift: 2.7,
    /** Falls up to this speed are caught completely, faster ones only partly; past the last value not at all. */
    caughtFall: 6,
    maxFall: 13,
    gravity: 5.4,
    maxDuration: 1.65,
    /** Each further wall run without touching the ground is shorter and lifts less. */
    chainDurationFactor: 0.86,
    chainLiftFactor: 0.8,
    maxChain: 4,
    jumpUp: 7.7,
    /** From the third wall on, jumps get weaker: enough to cross, never enough to climb a shaft. */
    chainJumpFactor: 0.6,
    jumpAway: 4.6,
    /** How strongly a wall jump follows the look direction when looking away from the wall. */
    jumpLookBlend: 0.55,
    /** Grace period for a wall jump just after the wall has ended or the grip is gone. */
    coyoteTime: 0.2,
    regrabDelay: 0.22,
  },

  vault: {
    minHeight: 0.43,
    maxHeight: 1.4,
    maxDepth: 2.4,
    lookAhead: 0.13,
    /** Steepest angle to the obstacle, as cosine: 60 degrees off a head-on approach. */
    minFacing: 0.5,
    baseReach: 0.75,
    bufferTime: 0.42,
    minSpeed: 6.6,
    exitBoost: 0.5,
    clearHeight: 1.05,
    /** The way up takes at least this long, so a vault from a standstill is a climb and not a pop. */
    riseTimeBase: 0.07,
    riseTimePerMetre: 0.09,
    /** There has to be something to land on within this distance below the obstacle. */
    maxDrop: 7,
    /** Sideways corrections that are tried if the straight line is blocked. */
    shifts: [0, 0.25, -0.25, 0.5, -0.5],
  },

  /** Running into something knee-high without jumping: over it anyway, but clumsily. */
  stumble: {
    maxHeight: 0.62,
    /** Share of the speed that is left, and the least that is needed to get over at all. */
    keep: 0.55,
    minSpeed: 3.2,
    /** Only over things with a roof right behind them. */
    maxDrop: 1,
  },

  mantle: {
    minRise: 0.34,
    maxRise: 2.2,
    /** Limit for a runner who merely ran off the edge: gaps are meant to be jumped. */
    maxRiseUnjumped: 1.1,
    reach: 0.42,
    /** How far behind the edge the move ends. */
    inset: 0.2,
    /** Ledges up to this rise are a quick hop that keeps most of the speed. */
    quickRise: 1.05,
    quickDuration: 0.2,
    fullDuration: 0.42,
    quickKeep: 0.92,
    fullKeep: 0.7,
    minExitSpeed: 4.6,
    minAirTime: 0.02,
    /** Falling faster than this, the hands no longer hold. */
    maxFall: 24,
    /** Without any key held, the runner still grabs a ledge he is flying towards at this speed. */
    minDriftSpeed: 1.5,
  },

  zip: {
    /** The cable is caught anywhere across the width of the take-off deck. */
    grabSideways: 2.6,
    grabHeight: 1.3,
    /** Distance from the cable to the feet while hanging. */
    hang: 2.12,
    accel: 7.5,
    minSpeed: 7,
    maxSpeed: 17.5,
    regrabDelay: 0.6,
    exitKeep: 0.72,
    /** A second tap on the jump key while catching the cable does not let go of it again. */
    holdTime: 0.4,
    /** Letting go early needs a roof within this distance below the feet. */
    maxDrop: 14,
  },
} as const;
