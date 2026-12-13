/**
 * All movement tuning lives here so the feel can be adjusted in one place.
 * Units: metres, seconds. The level geometry in LevelData.ts is designed
 * against these numbers (see the "feasibility" notes next to the jumps).
 */
export const FIXED_STEP = 1 / 120;

export const PLAYER = {
  halfWidth: 0.3,
  standHeight: 1.8,
  slideHeight: 1.0,
  eyeStand: 1.62,
  eyeSlide: 0.7,
  stepHeight: 0.32, // auto step-up for low lips
};

export const MOVE = {
  runSpeed: 6.4,
  sprintSpeed: 9.6,
  backSpeedScale: 0.62,
  strafeSpeedScale: 0.9,
  groundAccel: 36,
  groundDecel: 46,
  groundTurnAccel: 70, // removes velocity perpendicular to the wish direction
  overspeedFriction: 7, // bleeds off momentum above target speed (slide exit, landings)
  airAccel: 11,
  airMaxSpeed: 14.5,
  gravityRise: 23,
  gravityRiseReleased: 52, // extra gravity when jump is released early -> variable jump height
  gravityFall: 32,
  terminalVelocity: 55,
  jumpVelocity: 8.6,
  coyoteTime: 0.12,
  jumpBuffer: 0.13,
  hardLandSpeed: 15, // vertical speed above which landing costs momentum
};

export const SLIDE = {
  minSpeed: 5.4,
  boost: 1.1,
  maxStartSpeed: 12.0,
  minTime: 0.5, // a tap on the slide key still slides at least this long
  friction: 5.2,
  endSpeed: 3.2,
  crawlSpeed: 3.2, // never get stuck under a low obstacle
  steer: 0.9,
  airGrace: 0.18,
  landBuffer: 0.25,
};

export const WALL = {
  reach: 0.9, // how far from the body a wall can be and still be latched
  minSpeed: 5.6,
  runSpeed: 9.0,
  maxSpeed: 11.5,
  maxTime: 2.6, // total wall-run time per airtime -> no infinite wall running
  maxRuns: 2,
  gravity: 2.9,
  maxFall: 3.5,
  stick: 2.0,
  jumpAway: 5.2,
  jumpUp: 8.0,
  cooldown: 0.4,
  minAirTime: 0.06,
};

export const VAULT = {
  reach: 1.35,
  minHeight: 0.3,
  maxHeight: 1.45,
  maxDepth: 2.6,
  buffer: 0.22,
  minDuration: 0.34,
  maxDuration: 0.6,
};

export const MANTLE = {
  minHeight: 0.55, // ledge top above feet
  maxHeight: 1.95,
  reach: 0.55, // must be basically touching the face
  duration: 0.5,
  minFallSpeed: -14,
};
