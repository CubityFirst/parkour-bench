/**
 * Every number that shapes how the runner moves, in metres, seconds and m/s.
 *
 * The course in `world/Level.ts` is laid out against these values and
 * `npm test` replays it with a scripted runner, so change them together.
 *
 * Handy derived figures (sprinting at 8.8 m/s, jump button held):
 *   flat jump          ~0.75 s airborne, ~6.6 m between take-off and landing
 *   jump with 2 m drop ~0.92 s airborne, ~8.1 m
 *   jump apex          ~1.7 m above the take-off surface
 */
export const TUNING = {
  body: {
    radius: 0.34,
    standHeight: 1.8,
    /** Collision height while sliding, crouching or vaulting. */
    lowHeight: 0.92,
    eyeStand: 1.66,
    eyeLow: 0.66,
    /** Ledges up to this height are walked over without breaking stride. */
    stepHeight: 0.42,
    /** The same idea in the air: clip an edge by less than this and you land on it. */
    airStepHeight: 0.38,
  },

  run: {
    jogSpeed: 5.6,
    sprintSpeed: 8.8,
    /** Sprint cap once momentum is full. */
    flowSpeed: 10.2,
    crouchSpeed: 3.0,
    /** Acceleration up to jogging speed, then the slower build-up to a full sprint. */
    launchAccel: 30,
    sprintAccel: 6.5,
    flowAccel: 2.2,
    /** Deceleration with no input, and when moving faster than the current cap. */
    brakeDecel: 27,
    overspeedDecel: 3.2,
    /** How fast the heading follows the input, in rad/s, at low and at full speed. */
    turnRateSlow: 16,
    turnRateFast: 7.5,
    /** Fraction of speed lost per radian turned. */
    turnScrub: 0.1,
    /** Running along a wall costs speed only beyond a certain angle into it: about 40 degrees at this value. */
    wallEase: 1.3,
  },

  jump: {
    speed: 8.4,
    /** Gravity while rising with the button held, rising after release, and falling. */
    gravityRise: 21,
    gravityCut: 48,
    gravityFall: 27,
    maxFallSpeed: 42,
    coyoteTime: 0.13,
    bufferTime: 0.15,
  },

  air: {
    /** Steering acceleration. It can redirect speed but never add to it above `freeSpeed`. */
    accel: 15,
    freeSpeed: 5.0,
    /** Air drag, felt only by someone who lets go of the cable faster than they could ever run. */
    dragSpeed: 13.5,
    drag: 10,
  },

  land: {
    /** Impact speeds: below `soft` costs nothing, above `hard` is a stumble. */
    soft: 13,
    hard: 19.5,
    softLoss: 0.06,
    hardLoss: 0.4,
  },

  slide: {
    minSpeed: 4.2,
    boost: 1.4,
    maxBoostSpeed: 11.4,
    /** Seconds between slides before the speed boost is granted again. */
    boostCooldown: 0.9,
    frictionStart: 0.5,
    frictionEnd: 7.0,
    /** Friction ramps from start to end between these two moments. */
    glideTime: 0.6,
    rampTime: 1.1,
    minTime: 0.28,
    exitSpeed: 3.4,
    /** Top speed a downhill slide can build up to. */
    maxDownhillSpeed: 13.5,
    turnRate: 2.1,
    bufferTime: 0.22,
  },

  wallRun: {
    minSpeed: 5.2,
    /** The wall carries you at least this fast. */
    carrySpeed: 9.2,
    accel: 12,
    maxTime: 1.55,
    /** Reach from the body's surface to the wall. */
    reach: 0.7,
    /** Drifting away from the wall no faster than this still catches it. */
    maxDrift: 1.2,
    liftSpeed: 3.0,
    maxEntryRise: 4.6,
    maxEntryFall: 13,
    gravity: 5.4,
    /** After this moment the grip fades and gravity ramps up. */
    gripTime: 1.05,
    fadeGravity: 15,
    /** Largest angle between travel and wall, as sin(angle). */
    maxApproach: 0.82,
    jumpUp: 7.7,
    jumpOut: 5.8,
    /** A kick off the wall never leaves the runner faster than this, unless they already were. */
    maxKickSpeed: 11.5,
    coyoteTime: 0.17,
    /** After a kick, steering takes this long to come back, so that holding W does not undo it. */
    kickTime: 0.45,
    /** For whoever ran on to the wall without jumping: this long, Space is still that jump and not a kick. */
    lateJump: 0.22,
    /** Each extra wall used before touching ground gives this much less height. */
    chainFalloff: 0.72,
    maxChain: 4,
  },

  vault: {
    minHeight: 0.42,
    maxHeight: 1.42,
    maxDepth: 2.4,
    /**
     * Nobody vaults or climbs over an edge into the street. There has to be something to land on no deeper than this,
     * and it has to go on for at least this far. Anything narrower than the runner, like the top of a parapet, does
     * not count: at a shallow angle it goes on for metres.
     */
    maxDrop: 6,
    runOut: 1.4,
    reachBase: 0.75,
    /** Extra detection distance per m/s, so a fast runner can press E earlier. */
    reachPerSpeed: 0.2,
    bufferTime: 0.34,
    /** Seconds it takes to get the feet up: a fixed part plus some per metre of height. */
    riseBase: 0.05,
    risePerMetre: 0.045,
    minExitSpeed: 7.4,
    boost: 0.35,
    maxExitSpeed: 11,
  },

  mantle: {
    /** Highest ledge that can be caught, measured from the feet. */
    reach: 2.3,
    minHeight: 0.38,
    grabDistance: 0.36,
    quickTime: 0.2,
    slowTime: 0.46,
    exitSpeed: 5.4,
  },

  zipline: {
    /** Hands ride this far above the feet. */
    hang: 2.06,
    /** How close the hands have to come to catch it in the air, and to reach for it with E. */
    grabRadius: 2.2,
    useRadius: 2.4,
    /** An E pressed too early is remembered for this long, which is longer than for a vault. */
    bufferTime: 0.7,
    /** How quickly the body swings in below the cable, per second. */
    swingRate: 11,
    /** Shoes brush over a floor or an edge this far above them on the way. Anything higher is an obstacle. */
    brush: 0.2,
    minSpeed: 9,
    maxSpeed: 17,
    /** The last stretch slows riders down to this. */
    exitSpeed: 11,
    brake: 9,
    /** Seconds after letting go before the cable is caught again without pressing E. */
    restTime: 1,
  },

  momentum: {
    /** Seconds of clean sprinting to fill the meter from empty. */
    fillTime: 10,
    drainTime: 1.1,
    /** Meter gained by a clean parkour move. */
    move: 0.08,
  },
} as const;
