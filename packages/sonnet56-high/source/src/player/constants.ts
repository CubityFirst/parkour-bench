// Movement tuning. Units are metres and seconds.
// The level is built around these numbers, so rerun `npm test` after changing them.

export const MOVE = {
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,
  eyeStand: 1.62,
  eyeSlide: 0.68,
  stepHeight: 0.4,

  walkSpeed: 5.4,
  sprintSpeed: 9,
  maxSpeed: 12,
  groundAccel: 34,
  groundDecel: 34,
  /** How fast speed above the sprint cap bleeds off while you keep running. */
  momentumDrag: 2.2,
  turnRate: 11,
  airAccel: 13,

  gravity: 22,
  fallGravity: 27,
  /** Extra gravity while rising with jump released: short hops. */
  cutGravity: 58,
  jumpSpeed: 7.6,
  springSpeed: 9.8,
  springForward: 10.2,
  terminalSpeed: 42,
  coyoteTime: 0.12,
  jumpBuffer: 0.15,

  slideMinEntry: 4.6,
  slideBoost: 1.7,
  slideBoostCap: 11,
  slideBoostCooldown: 1.2,
  slideFriction: 4,
  slideMinTime: 0.35,
  slideMaxTime: 1.5,
  crawlSpeed: 3.2,

  wallRunTime: 1.8,
  wallRunMinSpeed: 4.5,
  wallRunSpeed: 9.2,
  wallReach: 1.05,
  /** Sideways speed that eases the runner onto the wall they caught. */
  wallPull: 6,
  wallJumpUp: 7.4,
  wallJumpOut: 5,

  vaultReach: 1.5,
  vaultMaxHeight: 1.4,
  vaultMaxDepth: 2.5,
  interactBuffer: 0.3,

  mantleReach: 0.55,
  mantleMaxRise: 2.2,
  mantleTime: 0.42,

  zipMaxSpeed: 17,
  zipHang: 2.05,
} as const;

export const FIXED_STEP = 1 / 120;
