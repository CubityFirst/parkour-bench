/** Every movement tunable lives here. Units: metres, seconds, radians. */
export const MOVE = {
  step: 1 / 120,
  gravity: 24,
  maxFall: 40,
  runSpeed: 6.2,
  sprintSpeed: 9.2,
  crawlSpeed: 3,
  speedCap: 12.5,
  groundAccel: 48,
  groundDecel: 40,
  /** how fast speed above the current target bleeds off on the ground (keeps momentum) */
  overspeedDecel: 5,
  airAccel: 12,
  airTurn: 2.2,
  jumpVelocity: 8.2,
  /** upward velocity is multiplied by this when jump is released early */
  jumpCut: 0.55,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  springVelocity: 11,

  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.95,
  standEye: 1.62,
  slideEye: 0.7,
  stepHeight: 0.36,

  slideMinSpeed: 4,
  slideEndSpeed: 2.8,
  slideBoost: 1.6,
  slideBoostCap: 11,
  slideBoostCooldown: 1.2,
  slideFriction: 3.6,
  /** a tapped slide lasts at least this long (a jump still cancels it) */
  slideMinTime: 0.55,

  wallMinSpeed: 5,
  wallReach: 1.2,
  /** speed at which a run that started short of the wall is eased onto it */
  wallSnapSpeed: 5,
  wallDuration: 1.65,
  wallStartLift: 2.6,
  wallGravityStart: 3,
  wallGravityEnd: 11,
  wallRunSpeed: 9.4,
  wallJumpUp: 7.8,
  wallJumpOut: 6,

  vaultMinHeight: 0.4,
  vaultMaxHeight: 1.35,
  vaultMaxDepth: 2.2,
  vaultReach: 1.7,
  vaultBuffer: 0.22,

  /** highest ledge (above the feet) the hands can catch while airborne */
  mantleReach: 2.15,
  mantleTime: 0.42,
  /** the same, after merely walking or falling off an edge: only a near miss is caught */
  ledgeCatch: 0.3,

  zipSpeed: 17,
  zipAccel: 11,
  zipHang: 2.05,
  zipGrabRadius: 1.5,
} as const;
