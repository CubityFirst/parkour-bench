/**
 * Parkour moves layered on top of PlayerPhysics: slide, wall run, vault and ledge mantle.
 * Pure logic: no DOM, no Three.js.
 *
 * The system owns a `mode`; while it is 'none' the normal ground/air step runs.
 * Vault and mantle are short scripted moves: the swept path over the obstacle and the
 * place they end are checked to be free BEFORE the move starts.
 */
import type { InputState } from '../core/types';
import type { CollisionWorld } from '../world/CollisionWorld';
import { PhysicsTuning, type MovementTuning, type PlayerEmit, type PlayerPhysics } from './PlayerPhysics';

export type ParkourMode = 'none' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Tuning private to the parkour implementation (not part of the level-design contract). */
export const ParkourTuning = {
  /** rad/s the slide direction can be steered toward the wish direction. */
  slideSteerRate: 1.1,
  /** A slide press is remembered this long (and for as long as the key stays held). */
  slideBufferTime: 0.25,

  /** Body band (above the feet) that must be covered by the wall-run surface. */
  wallBandLow: 0.5,
  wallBandHigh: 1.5,
  /** m/s^2 the along-wall speed is eased up toward wallRunSpeed. */
  wallRunAccel: 10,
  /** m/s^2 the along-wall speed decays when above wallRunSpeed. */
  wallRunOverspeedDecel: 2,
  /** Vertical speed is remapped on attach: vy * scale, clamped to [min, max]. */
  wallAttachVyScale: 0.5,
  wallAttachVyMin: -1.5,
  wallAttachVyMax: 2.5,
  /** Fastest descent while attached. */
  wallRunMaxFall: 3,
  /** Skip attaching when moving away from the wall faster than this. */
  wallMaxAwaySpeed: 2,
  /** Re-attaching to an already used wall without touching ground requires being this much LOWER than where it was left. */
  wallReattachDrop: 0.5,
  /** A wall jump is still allowed this long after running off the end of a wall. */
  wallJumpGrace: 0.14,

  /** Feet clearance above the obstacle during a vault. */
  vaultClearance: 0.1,
  /** Tucked body height used for the path check over the obstacle. */
  vaultTuckHeight: 0.9,
  vaultMinTime: 0.26,

  /** Automatic mantles are refused when falling faster than this (no saving hopeless jumps). */
  mantleMaxFallSpeed: 9.0,
  /** Airborne lips lower than mantleMinHeight are popped onto only when actually blocked by them. */
  mantleLipMinHeight: 0.05,
  mantleExitSpeedMin: 3.5,
  /** A slide must have lasted this long for a jump out of it to keep all of its speed. */
  slideJumpKeepTime: 0.15,
  /** Airborne vaults measure the obstacle from the ground found within this distance below the feet. */
  vaultGroundProbe: 4,
} as const;

const WALL_SLOTS = 4;
const VAULT_LANDING_EXTRAS = [0.08, 0.35, 0.7];

function smooth01(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

export class ParkourSystem {
  mode: ParkourMode = 'none';
  /** -1 = wall on the left, +1 = wall on the right, 0 = not wall running. */
  wallSide: -1 | 0 | 1 = 0;
  /** 0..1 progress of the current vault / mantle. */
  actionProgress = 0;

  // Slide
  private slideTime = 0;
  private slideCooldown = 0;
  private slideQueued = false;
  private slideQueueTimer = 0;

  // Wall run
  private wallAxis: 0 | 2 = 0; // axis of the wall normal
  private wallSign = 1; // direction from the player to the wall along wallAxis
  private wallCoord = 0; // plane coordinate of the wall face
  private wallDir = 1; // travel direction along the tangent axis
  private wallTime = 0;
  private wallGrace = 0;
  private graceAxis: 0 | 2 = 0;
  private graceSign = 1;
  // Recently used walls (plane = axis + side + coordinate) for the anti-chaining rules.
  private readonly usedAxis = new Int8Array(WALL_SLOTS).fill(-1);
  private readonly usedSign = new Int8Array(WALL_SLOTS);
  private readonly usedCoord = new Float64Array(WALL_SLOTS);
  private readonly usedTimer = new Float64Array(WALL_SLOTS);
  private readonly usedLeaveY = new Float64Array(WALL_SLOTS);
  private usedNext = 0;

  // Scripted move (vault / mantle)
  private sx0 = 0;
  private sy0 = 0;
  private sz0 = 0;
  private sx1 = 0;
  private sy1 = 0;
  private sz1 = 0;
  private sPeakY = 0;
  private sTime = 0;
  private sDuration = 1;
  private sExitVx = 0;
  private sExitVz = 0;
  private sEndGrounded = false;
  /** Mantle: fraction of the horizontal travel that happens before the climb (closing the gap to the wall). */
  private sApproach = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
    private readonly cfg: MovementTuning,
    private readonly emit: PlayerEmit,
  ) {}

  reset(): void {
    this.mode = 'none';
    this.wallSide = 0;
    this.actionProgress = 0;
    this.slideTime = 0;
    this.slideCooldown = 0;
    this.slideQueued = false;
    this.slideQueueTimer = 0;
    this.wallTime = 0;
    this.wallGrace = 0;
    this.usedAxis.fill(-1);
    this.usedTimer.fill(0);
    this.usedNext = 0;
    this.sTime = 0;
  }

  /** Timers and buffered presses. Call once at the start of every step. */
  tick(dt: number, input: InputState): void {
    if (this.slideCooldown > 0) this.slideCooldown -= dt;
    if (this.wallGrace > 0) this.wallGrace -= dt;

    if (input.slidePressed) {
      this.slideQueued = true;
      this.slideQueueTimer = ParkourTuning.slideBufferTime;
    } else if (this.slideQueued && !input.slideHeld) {
      this.slideQueueTimer -= dt;
      if (this.slideQueueTimer <= 0) this.slideQueued = false;
    }

    const grounded = this.physics.body.onGround;
    for (let i = 0; i < WALL_SLOTS; i++) {
      if (this.usedTimer[i] > 0) this.usedTimer[i] -= dt;
      // Touching the ground lifts the "must be lower than last time" rule.
      if (grounded) this.usedLeaveY[i] = Infinity;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Slide                                                               */
  /* ------------------------------------------------------------------ */

  tryStartSlide(): boolean {
    const b = this.physics.body;
    const c = this.cfg;
    if (!this.slideQueued || !b.onGround || this.slideCooldown > 0) return false;
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (speed < c.slideMinSpeed) return false;

    // Entry boost, never slower than what was carried in. It only tops speed up to
    // sprintSpeed + slideBoost: entering faster than that gains nothing, so chained
    // slide-hops cannot ratchet the speed up.
    let boosted = speed + c.slideBoost;
    const boostCap = c.sprintSpeed + c.slideBoost < c.slideMaxSpeed ? c.sprintSpeed + c.slideBoost : c.slideMaxSpeed;
    if (boosted > boostCap) boosted = boostCap;
    if (boosted > speed) {
      const k = boosted / speed;
      b.vx *= k;
      b.vz *= k;
    }
    this.physics.crouch();
    b.sprinting = false;
    this.mode = 'slide';
    this.slideTime = 0;
    this.slideQueued = false;
    this.emit('slideStart', {});
    return true;
  }

  private endSlide(): void {
    this.mode = 'none';
    this.slideCooldown = this.cfg.slideCooldown;
    this.emit('slideEnd', {});
  }

  updateSlide(dt: number, input: InputState, wishX: number, wishZ: number, wishMag: number): void {
    const physics = this.physics;
    const b = physics.body;
    const c = this.cfg;

    // Jump out of the slide (needs room to stand); horizontal momentum is untouched.
    if (b.jumpBuffer > 0 && physics.tryStand()) {
      b.jumpKeepSpeed = this.slideTime >= ParkourTuning.slideJumpKeepTime;
      this.endSlide();
      b.jumpFromSlide = true;
      physics.step(dt, input, wishX, wishZ, wishMag);
      return;
    }

    this.slideTime += dt;
    let speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (speed > 1e-4) {
      let dirX = b.vx / speed;
      let dirZ = b.vz / speed;
      if (wishMag > 0.1) {
        // Steer a little: rotate the slide direction toward the wish direction.
        const cross = dirX * wishZ - dirZ * wishX;
        const dot = dirX * wishX + dirZ * wishZ;
        let angle = Math.atan2(cross, dot);
        const maxTurn = ParkourTuning.slideSteerRate * dt;
        if (angle > maxTurn) angle = maxTurn;
        else if (angle < -maxTurn) angle = -maxTurn;
        const cs = Math.cos(angle);
        const sn = Math.sin(angle);
        const nx = dirX * cs - dirZ * sn;
        const nz = dirX * sn + dirZ * cs;
        dirX = nx;
        dirZ = nz;
      }
      speed -= c.slideFriction * dt;
      if (speed < 0) speed = 0;
      b.vx = dirX * speed;
      b.vz = dirZ * speed;
    }

    physics.applyGravity(dt, 1);
    physics.move(dt);

    if (!b.onGround) {
      // Slid off an edge: fall crouched; the normal step stands the body up when it can.
      this.endSlide();
      return;
    }

    speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (physics.hasHeadroom()) {
      if (speed < c.slideEndSpeed || this.slideTime >= c.slideMaxTime) {
        this.endSlide();
        if (!input.slideHeld) physics.tryStand();
      }
    } else if (speed <= PhysicsTuning.crawlSpeed) {
      // Ran out of speed under a low ceiling: keep crouching, the normal step crawls out.
      this.endSlide();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wall run                                                            */
  /* ------------------------------------------------------------------ */

  private findUsedWall(axis: number, sign: number, coord: number): number {
    for (let i = 0; i < WALL_SLOTS; i++) {
      if (this.usedAxis[i] === axis && this.usedSign[i] === sign && Math.abs(this.usedCoord[i] - coord) < 0.3) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Attach to a wallRun-flagged face on the left or right when airborne, fast enough,
   * high enough above the ground and travelling roughly along the wall.
   * (lookX, lookZ) is the horizontal look direction.
   */
  tryStartWallRun(input: InputState, lookX: number, lookZ: number): boolean {
    const b = this.physics.body;
    const c = this.cfg;
    if (b.onGround || b.crouched || input.moveZ <= 0) return false;
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (speed < c.wallRunMinSpeed) return false;

    let bestAlong = 0;
    let bestAxis: 0 | 2 = 0;
    let bestSign = 0;
    let bestCoord = 0;
    for (let k = 0; k < 4; k++) {
      const axis: 0 | 2 = k < 2 ? 0 : 2;
      const sign = (k & 1) === 0 ? 1 : -1;
      const toward = (axis === 0 ? b.vx : b.vz) * sign; // + = moving into the wall
      const along = axis === 0 ? b.vz : b.vx;
      const alongAbs = along < 0 ? -along : along;
      if (toward < -ParkourTuning.wallMaxAwaySpeed) continue;
      // Roughly along the wall: within ~60 degrees of it, and fast enough along it.
      if (alongAbs < c.wallRunMinSpeed * 0.85 || alongAbs < speed * 0.5 || alongAbs <= bestAlong) continue;
      // Must also be looking along the direction of travel.
      const lookAlong = (axis === 0 ? lookZ : lookX) * (along < 0 ? -1 : 1);
      if (lookAlong < 0.2) continue;
      const gap = this.world.probeSide(
        b.x,
        b.y + ParkourTuning.wallBandLow,
        b.y + ParkourTuning.wallBandHigh,
        b.z,
        c.radius,
        axis,
        sign,
        c.wallRunDetect,
      );
      if (gap < 0) continue;
      const wall = this.world.hit!;
      if (!wall.wallRun) continue;
      const coord = sign > 0 ? wall.b[axis] : wall.b[axis + 3];
      const used = this.findUsedWall(axis, sign, coord);
      if (used >= 0) {
        if (this.usedTimer[used] > 0) continue;
        if (b.y > this.usedLeaveY[used] - ParkourTuning.wallReattachDrop) continue;
      }
      bestAlong = alongAbs;
      bestAxis = axis;
      bestSign = sign;
      bestCoord = coord;
    }
    if (bestSign === 0) return false;

    // Not when skimming just above the ground.
    if (this.world.probeGround(b.x, b.y, b.z, c.radius, c.wallRunMinHeight) >= 0) return false;

    this.wallAxis = bestAxis;
    this.wallSign = bestSign;
    this.wallCoord = bestCoord;
    const along = bestAxis === 0 ? b.vz : b.vx;
    this.wallDir = along < 0 ? -1 : 1;
    this.wallTime = 0;
    this.wallGrace = 0;

    // Side relative to the direction of travel: right-of-travel = (-tz, tx).
    const tx = bestAxis === 0 ? 0 : this.wallDir;
    const tz = bestAxis === 0 ? this.wallDir : 0;
    const wx = bestAxis === 0 ? bestSign : 0;
    const wz = bestAxis === 0 ? 0 : bestSign;
    this.wallSide = -tz * wx + tx * wz >= 0 ? 1 : -1;

    let vy = b.vy * ParkourTuning.wallAttachVyScale;
    if (vy < ParkourTuning.wallAttachVyMin) vy = ParkourTuning.wallAttachVyMin;
    else if (vy > ParkourTuning.wallAttachVyMax) vy = ParkourTuning.wallAttachVyMax;
    b.vy = vy;
    b.jumpActive = false;
    b.coyote = 0;
    b.sprinting = false;
    this.mode = 'wallrun';
    this.emit('wallRunStart', { side: this.wallSide });
    return true;
  }

  private endWallRun(grace: boolean): void {
    const b = this.physics.body;
    // Remember this wall for the re-attach rules.
    let slot = this.findUsedWall(this.wallAxis, this.wallSign, this.wallCoord);
    if (slot < 0) {
      slot = this.usedNext;
      this.usedNext = (this.usedNext + 1) % WALL_SLOTS;
    }
    this.usedAxis[slot] = this.wallAxis;
    this.usedSign[slot] = this.wallSign;
    this.usedCoord[slot] = this.wallCoord;
    this.usedTimer[slot] = this.cfg.wallRunSameWallCooldown;
    this.usedLeaveY[slot] = b.y;

    if (grace) {
      this.wallGrace = ParkourTuning.wallJumpGrace;
      this.graceAxis = this.wallAxis;
      this.graceSign = this.wallSign;
    }
    this.mode = 'none';
    this.wallSide = 0;
    this.emit('wallRunEnd', {});
  }

  /**
   * Up + away from the wall, keeping the along-wall speed. The push away must not be a free
   * speed gain every time (air steering would turn it back into forward speed), so the
   * horizontal speed is limited to what was carried in, or one clean wall-run kick.
   */
  private wallJump(axis: 0 | 2, sign: number): void {
    const b = this.physics.body;
    const c = this.cfg;
    const before = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (axis === 0) b.vx = -sign * c.wallJumpAway;
    else b.vz = -sign * c.wallJumpAway;
    const kick = Math.sqrt(c.wallRunSpeed * c.wallRunSpeed + c.wallJumpAway * c.wallJumpAway);
    const cap = before > kick ? before : kick;
    const after = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (after > cap) {
      // Only the along-wall part gives way: the kick away always has its full strength.
      const alongMax = Math.sqrt(cap * cap - c.wallJumpAway * c.wallJumpAway);
      if (axis === 0) b.vz = b.vz < 0 ? -alongMax : alongMax;
      else b.vx = b.vx < 0 ? -alongMax : alongMax;
    }
    b.vy = c.wallJumpUp;
    b.jumpBuffer = 0;
    b.jumpActive = false;
    b.coyote = 0;
    b.onGround = false;
    this.emit('wallJump', {});
  }

  /** Jump shortly after running off the end of a wall still counts as a wall jump. */
  tryGraceWallJump(): boolean {
    const b = this.physics.body;
    if (this.wallGrace <= 0 || b.jumpBuffer <= 0 || b.onGround) return false;
    this.wallGrace = 0;
    this.wallJump(this.graceAxis, this.graceSign);
    return true;
  }

  /** Returns false when the run ended WITHOUT moving the body this step (caller runs the normal step). */
  updateWallRun(dt: number, input: InputState): boolean {
    const physics = this.physics;
    const b = physics.body;
    const c = this.cfg;
    const axis = this.wallAxis;
    const sign = this.wallSign;

    if (b.jumpBuffer > 0) {
      this.endWallRun(false);
      this.wallJump(axis, sign);
      physics.applyGravity(dt, 1);
      physics.move(dt);
      return true;
    }

    this.wallTime += dt;
    if (input.moveZ <= 0 || this.wallTime >= c.wallRunMaxTime) {
      this.endWallRun(false);
      return false;
    }

    // Ease the along-wall speed toward wallRunSpeed.
    let along = (axis === 0 ? b.vz : b.vx) * this.wallDir;
    if (along < c.wallRunSpeed) {
      along += ParkourTuning.wallRunAccel * dt;
      if (along > c.wallRunSpeed) along = c.wallRunSpeed;
    } else {
      along -= ParkourTuning.wallRunOverspeedDecel * dt;
      if (along < c.wallRunSpeed) along = c.wallRunSpeed;
    }
    // Gentle press into the wall keeps contact; the collision sweep stops it at the face.
    if (axis === 0) {
      b.vx = sign * 1.5;
      b.vz = along * this.wallDir;
    } else {
      b.vz = sign * 1.5;
      b.vx = along * this.wallDir;
    }
    physics.applyGravity(dt, c.wallRunGravityScale);
    if (b.vy < -ParkourTuning.wallRunMaxFall) b.vy = -ParkourTuning.wallRunMaxFall;

    physics.move(dt);

    // Never carry the "press into the wall" component out of the run.
    if (axis === 0) b.vx = 0;
    else b.vz = 0;

    if (b.onGround) {
      this.endWallRun(false);
      return true;
    }
    // Blocked along the direction of travel.
    if ((axis === 0 ? b.hitZ : b.hitX) !== 0) {
      this.endWallRun(false);
      return true;
    }
    // Wall ended (or is no longer a runnable surface).
    const gap = this.world.probeSide(
      b.x,
      b.y + ParkourTuning.wallBandLow,
      b.y + ParkourTuning.wallBandHigh,
      b.z,
      c.radius,
      axis,
      sign,
      c.wallRunDetect + 0.1,
    );
    if (gap < 0 || !this.world.hit!.wallRun) {
      this.endWallRun(true);
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Vault                                                               */
  /* ------------------------------------------------------------------ */

  /**
   * E: vault the low obstacle straight ahead along (dirX, dirZ) (normalised, horizontal).
   * Needs: top between vaultMinHeight..vaultMaxHeight above the feet, depth <= vaultMaxDepth,
   * a clear path over it and free standing room behind it.
   */
  tryVault(dirX: number, dirZ: number): boolean {
    const physics = this.physics;
    const b = physics.body;
    const c = this.cfg;
    const w = this.world;
    if (this.mode === 'vault' || this.mode === 'mantle') return false;
    // Sliding / crouched: only when there is room to stand up into the move.
    if (b.crouched && !physics.hasHeadroom()) return false;

    const r = c.radius;
    const reach = r + c.vaultReach;
    const sideX = -dirZ * 0.25;
    const sideZ = dirX * 0.25;

    // Nearest thing ahead: centre rays at shin and hip height, plus two shin rays to the sides.
    let tEnter = Infinity;
    let tExit = 0;
    let obstacle = null;
    for (let k = 0; k < 4; k++) {
      const ox = k === 2 ? b.x + sideX : k === 3 ? b.x - sideX : b.x;
      const oz = k === 2 ? b.z + sideZ : k === 3 ? b.z - sideZ : b.z;
      const oy = b.y + (k === 1 ? 0.8 : 0.3);
      const t = w.raycast(ox, oy, oz, dirX, 0, dirZ, reach);
      if (t >= 0 && t < tEnter) {
        tEnter = t;
        tExit = w.hitExit;
        obstacle = w.hit;
      }
    }
    if (obstacle === null || !obstacle.vaultable) return false;

    const top = obstacle.maxY;
    const h = top - b.y;
    if (h < c.vaultMinHeight || h > c.vaultMaxHeight) return false;
    if (tExit - tEnter > c.vaultMaxDepth) return false;
    if (!b.onGround) {
      // In the air the feet are not a fair reference: a jump must not turn a tall wall into a
      // vault. Measure from the ground below instead (none in reach = over a gap, feet it is).
      const below = w.probeGround(b.x, b.y, b.z, r, ParkourTuning.vaultGroundProbe);
      if (below >= 0 && h + below > c.vaultMaxHeight) return false;
    }

    const peakY = top + ParkourTuning.vaultClearance;
    const tuck = ParkourTuning.vaultTuckHeight;
    const pathStart = tEnter - r > 0 ? tEnter - r : 0;

    for (let e = 0; e < VAULT_LANDING_EXTRAS.length; e++) {
      const travel = tExit + r + VAULT_LANDING_EXTRAS[e];
      // Tucked body must pass freely over the obstacle...
      // Samples are at most one body half-width apart, so nothing thin can sit between two.
      const samples = Math.max(4, Math.ceil((travel - pathStart) / r));
      let clear = true;
      for (let i = 0; i <= samples && clear; i++) {
        const s = pathStart + ((travel - pathStart) * i) / samples;
        clear = w.isBodyFree(b.x + dirX * s, peakY, b.z + dirZ * s, r, tuck);
      }
      if (!clear) continue;
      // ...and there must be standing room where it comes down.
      const lx = b.x + dirX * travel;
      const lz = b.z + dirZ * travel;
      const drop = w.sweep(lx - r, peakY, lz - r, lx + r, peakY + tuck, lz + r, 1, -(peakY - b.y + 0.5));
      const grounded = w.hit !== null;
      const landY = grounded ? peakY + drop : b.y;
      if (!w.isBodyFree(lx, landY, lz, r, c.standHeight)) continue;

      let speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
      if (speed < c.vaultExitSpeedMin) speed = c.vaultExitSpeedMin;
      let duration = travel / speed;
      if (duration < ParkourTuning.vaultMinTime) duration = ParkourTuning.vaultMinTime;
      if (duration > c.vaultTime) duration = c.vaultTime;

      if (this.mode === 'slide') this.endSlide();
      else if (this.mode === 'wallrun') this.endWallRun(false);
      physics.tryStand();
      this.beginScripted('vault', lx, landY, lz, peakY, duration, dirX * speed, dirZ * speed, grounded, 0);
      this.emit('vault', {});
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* Ledge mantle                                                        */
  /* ------------------------------------------------------------------ */

  /**
   * Mantle onto a ledge in the direction (dirX, dirZ) (normalised, horizontal).
   * auto = airborne automatic grab (extra rules so it never interrupts a jump that will
   * clear the ledge anyway); otherwise an explicit E press.
   */
  tryMantle(dirX: number, dirZ: number, auto: boolean): boolean {
    const b = this.physics.body;
    if (this.mode === 'vault' || this.mode === 'mantle') return false;
    // Crouched: never automatically, and with E only when there is room to stand up.
    if (b.crouched && (auto || !this.physics.hasHeadroom())) return false;
    if (auto && b.vy < -ParkourTuning.mantleMaxFallSpeed) return false;
    const ax = dirX < 0 ? -dirX : dirX;
    const az = dirZ < 0 ? -dirZ : dirZ;
    if (ax >= az) {
      if (ax > 0.5 && this.attemptMantle(0, dirX > 0 ? 1 : -1, auto)) return true;
      if (az > 0.5 && this.attemptMantle(2, dirZ > 0 ? 1 : -1, auto)) return true;
    } else {
      if (az > 0.5 && this.attemptMantle(2, dirZ > 0 ? 1 : -1, auto)) return true;
      if (ax > 0.5 && this.attemptMantle(0, dirX > 0 ? 1 : -1, auto)) return true;
    }
    return false;
  }

  private attemptMantle(axis: 0 | 2, sign: number, auto: boolean): boolean {
    const b = this.physics.body;
    const c = this.cfg;
    const w = this.world;
    const r = c.radius;

    const dist = w.probeSide(b.x, b.y + 0.05, b.y + b.height, b.z, r, axis, sign, c.mantleReach);
    if (dist < 0) return false;
    const wall = w.hit!;
    if (wall.noMantle) return false;
    const top = wall.maxY;
    const h = top - b.y;
    if (h > c.mantleMaxHeight) return false;
    // E from the ground also takes the knee-high lips that are too tall to step up onto.
    const minHeight = auto || b.onGround ? ParkourTuning.mantleLipMinHeight : c.mantleMinHeight;
    if (h < minHeight) return false;

    if (auto && dist > 0.02) {
      // Not yet touching the wall: only grab proper ledges, and only when the current
      // jump is not going to carry the feet over the edge by itself.
      if (h < c.mantleMinHeight) return false;
      if (b.vy > 0 && b.y + (b.vy * b.vy) / (2 * c.gravity) >= top + 0.1) return false;
    }

    // Room to rise: the column above the head up to standing on the ledge, widened toward the
    // wall by the gap the body closes on the way up (so nothing overhanging the face is crossed).
    const lead = dist > 0.002 ? dist - 0.001 : 0;
    const leadX = axis === 0 ? sign * lead : 0;
    const leadZ = axis === 2 ? sign * lead : 0;
    if (
      !w.isFree(
        b.x - r + (leadX < 0 ? leadX : 0),
        b.y + b.height,
        b.z - r + (leadZ < 0 ? leadZ : 0),
        b.x + r + (leadX > 0 ? leadX : 0),
        top + c.standHeight,
        b.z + r + (leadZ > 0 ? leadZ : 0),
      )
    ) {
      return false;
    }

    // Standing room on top: fully onto the ledge, or (narrow ledges) just past the edge.
    for (let attempt = 0; attempt < 2; attempt++) {
      const shift = attempt === 0 ? dist + 2 * r + 0.04 : dist + r + 0.08;
      const tx = axis === 0 ? b.x + sign * shift : b.x;
      const tz = axis === 2 ? b.z + sign * shift : b.z;
      if (!w.isBodyFree(tx, top, tz, r, c.standHeight)) continue;

      // Exit speed: what was carried into the wall, within sane limits; small lips keep everything.
      const preAlong = (axis === 0 ? b.preVx : b.preVz) * sign;
      const curAlong = (axis === 0 ? b.vx : b.vz) * sign;
      let exit = preAlong > curAlong ? preAlong : curAlong;
      if (exit < ParkourTuning.mantleExitSpeedMin) exit = ParkourTuning.mantleExitSpeedMin;
      const isLedge = h >= c.mantleMinHeight;
      if (isLedge && exit > c.sprintSpeed * 0.8) exit = c.sprintSpeed * 0.8;
      const exitVx = axis === 0 ? sign * exit : b.vx;
      const exitVz = axis === 2 ? sign * exit : b.vz;

      let scale = h / 1.4;
      if (scale < 0.3) scale = 0.3;
      else if (scale > 1) scale = 1;

      if (this.mode === 'slide') this.endSlide();
      else if (this.mode === 'wallrun') this.endWallRun(false);
      this.physics.tryStand();
      this.beginScripted('mantle', tx, top, tz, top, c.mantleTime * scale, exitVx, exitVz, true, dist / shift);
      if (isLedge) this.emit('mantle', {});
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* Scripted moves                                                      */
  /* ------------------------------------------------------------------ */

  private beginScripted(
    mode: 'vault' | 'mantle',
    x1: number,
    y1: number,
    z1: number,
    peakY: number,
    duration: number,
    exitVx: number,
    exitVz: number,
    endGrounded: boolean,
    approach: number,
  ): void {
    const physics = this.physics;
    const b = physics.body;
    this.mode = mode;
    this.wallSide = 0;
    this.sx0 = b.x;
    this.sy0 = b.y;
    this.sz0 = b.z;
    this.sx1 = x1;
    this.sy1 = y1;
    this.sz1 = z1;
    this.sPeakY = peakY;
    this.sTime = 0;
    this.sDuration = duration;
    this.sExitVx = exitVx;
    this.sExitVz = exitVz;
    this.sEndGrounded = endGrounded;
    this.sApproach = approach;
    this.actionProgress = 0;

    b.vx = exitVx;
    b.vz = exitVz;
    b.vy = 0;
    b.onGround = false;
    b.ground = null;
    b.sprinting = false;
    b.jumpActive = false;
    b.coyote = 0;
    b.hitX = b.hitZ = 0;
  }

  /** Advances the vault / mantle. The body follows a pre-validated path, no collision needed. */
  updateScripted(dt: number): void {
    const b = this.physics.body;
    this.sTime += dt;
    let p = this.sTime / this.sDuration;
    if (p > 1) p = 1;
    this.actionProgress = p;

    if (this.mode === 'vault') {
      // Constant forward speed; rise onto the obstacle, skim it, drop behind it.
      b.x = this.sx0 + (this.sx1 - this.sx0) * p;
      b.z = this.sz0 + (this.sz1 - this.sz0) * p;
      if (p < 0.6) {
        b.y = this.sy0 + (this.sPeakY - this.sy0) * smooth01(p / 0.32);
      } else {
        const u = (p - 0.6) / 0.4;
        b.y = this.sPeakY + (this.sy1 - this.sPeakY) * u * u;
      }
    } else {
      // Close the gap to the wall while pulling up, then move over the edge.
      const k = this.sApproach;
      const hz = k * smooth01(p / 0.5) + (1 - k) * smooth01((p - 0.5) / 0.5);
      b.x = this.sx0 + (this.sx1 - this.sx0) * hz;
      b.z = this.sz0 + (this.sz1 - this.sz0) * hz;
      const u = p >= 0.62 ? 1 : p / 0.62;
      b.y = this.sy0 + (this.sy1 - this.sy0) * (1 - (1 - u) * (1 - u));
    }

    if (p >= 1) {
      b.x = this.sx1;
      b.y = this.sy1;
      b.z = this.sz1;
      b.vx = this.sExitVx;
      b.vz = this.sExitVz;
      b.vy = 0;
      b.onGround = this.sEndGrounded;
      b.ground = null;
      if (this.sEndGrounded) b.landingFriction = this.cfg.landingFrictionTime;
      this.mode = 'none';
      this.actionProgress = 0;
    }
  }
}
