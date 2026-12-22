/**
 * All tunable movement values live here so the level can be authored against them.
 * Distances are metres, speeds metres per second.
 */
export const MOVE = {
  // Body
  radius: 0.3,
  standHeight: 1.8,
  slideHeight: 0.9,
  eyeStand: 1.62,
  eyeSlide: 0.7,

  // Ground movement
  walkSpeed: 6.4,
  sprintSpeed: 10.2,
  crouchSpeed: 3.2,
  groundAccel: 46, // getting up to walking pace, turning, strafing
  sprintAccel: 9.5, // building from a run into a full sprint
  brakeDecel: 40, // no input / reversing
  coastDecel: 6, // carrying more speed than the current target
  stepHeight: 0.4,

  // Air
  gravity: 27,
  fallGravityScale: 1.1,
  lowJumpGravityScale: 2.4, // applied while rising after the jump key is released
  jumpSpeed: 9,
  terminalSpeed: 46,
  airAccel: 15,
  airBaseSpeed: 5.2, // air steering can never push horizontal speed past max(this, takeoff speed)
  coyoteTime: 0.12,
  jumpBuffer: 0.14,

  // Slide
  slideMinSpeed: 4.4,
  slideBoost: 1.1,
  slideBoostCap: 12.6,
  slideFriction: 3.1,
  slideEndSpeed: 3.4,
  slideMinTime: 0.5,
  slideSteer: 1.1, // radians per second the slide direction may bend toward the look direction
  slideBoostCooldown: 0.9,

  // Wall run
  wallRunMinSpeed: 5.2,
  wallRunReach: 0.6,
  wallRunSpeed: 10.6,
  wallRunAccel: 7,
  wallRunMaxTime: 1.9,
  wallRunGravity: 3.5,
  wallRunLateGravity: 15, // extra gravity ramp per second once the run starts to fade
  wallRunFadeStart: 0.9,
  wallRunCooldown: 0.28,
  wallJumpUp: 8.6,
  wallJumpPush: 5.6,

  // Vault / climb
  vaultMaxHeight: 1.35,
  vaultMaxDepth: 2.4,
  climbMaxHeightGround: 2.25,
  climbMaxHeightAir: 1.9, // a ledge up to here above the feet can still be grabbed mid-air
  climbMinHeight: 0.42,
  vaultReach: 1.25,
  vaultReachPerSpeed: 0.04, // extra reach per m/s so sprinting vaults trigger in time
  vaultBuffer: 0.3, // an early E press is remembered this long
  hintReach: 3.4,
  mantleReach: 0.42,
} as const;

/** Physics runs at a fixed 120 Hz regardless of display refresh rate. */
export const FIXED_DT = 1 / 120;
