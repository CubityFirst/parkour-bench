/**
 * PlayerController - owns the player's movement state machine.
 *
 * Modes:  ground | air | slide | crouch | wallrun | vault | mantle
 *
 * Everything here runs inside the fixed 120 Hz step (fixedUpdate), so jumps, slides and wall
 * runs are identical at 30, 60 or 240 fps. Rendering reads an interpolated PlayerView.
 *
 * Feel notes (see PLAYER in config.ts for the numbers):
 *  - Ground: velocity is driven toward the wish velocity with a firm acceleration; anything
 *    above the current max speed (slide exit, wall-run exit, landing) is *kept* and only bled
 *    off slowly, so momentum carries between moves. Holding sprint builds "momentum", which
 *    raises the top speed by up to ~1.2 m/s.
 *  - Air: gravity is stronger when falling than rising (snappy, not floaty); releasing jump
 *    early cuts the rise for variable jump height; coyote time + jump buffer forgive timing.
 *  - Slide: keeps entry speed (+ a small boost), bleeds it with friction, can be steered a
 *    little, can be jumped out of, and refuses to stand up under a low ceiling (the player
 *    simply crawls out - they can never get stuck).
 *  - Wall run: airborne + fast + forward input + a red-marked wall beside you. Gravity is
 *    reduced, speed is held, and the run is limited per wall and per airtime.
 *  - Vault / mantle are short validated kinematic paths (see ParkourSystem).
 */
import * as THREE from 'three';
import { PITCH_LIMIT, PLAYER, MOUSE_RADIANS_PER_PIXEL } from '../config';
import type { InputSnapshot, PlayerEvent, PlayerMode, PlayerView, SpawnPoint } from '../types';
import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, type Traversal, type WallContact } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);
const WRAP_PHASE = Math.PI * 2 * 200;

export class PlayerController {
  readonly phys: PlayerPhysics;
  readonly parkour: ParkourSystem;

  yaw = 0;
  pitch = 0;
  mode: PlayerMode = 'ground';
  /** Discrete events produced by fixed steps; the game drains this once per frame. */
  readonly events: PlayerEvent[] = [];
  /** True after the first deliberate movement of a run (starts the run timer). */
  hasMoved = false;

  readonly view: PlayerView;

  /* interpolation */
  private readonly prevPos = new THREE.Vector3();
  private readonly renderPos = new THREE.Vector3();

  /* timers & flags */
  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private slideCooldown = 0;
  private mantleCooldown = 0;
  private jumpCutPending = false;
  private sprinting = false;
  private momentum = 0;
  private crouchAmount = 0;
  private stridePhase = 0;

  /* wall run */
  private wallBox: WallContact['box'] | null = null;
  private wallNx = 0;
  private wallNz = 0;
  private wallDirX = 0;
  private wallDirZ = 0;
  private wallSpeed = 0;
  private wallSide: -1 | 0 | 1 = 0;
  private wallTime = 0;
  private wallLost = 0;
  private wallAirTime = 0;
  private readonly lockedWalls = new Set<number>();
  private readonly contacts: WallContact[] = [];

  /* traversal (vault / mantle) */
  private traversal: Traversal | null = null;
  private travT = 0;
  private readonly travPos = new THREE.Vector3();

  private input: InputSnapshot = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    jumpHeld: false,
    slideHeld: false,
    jumpPressed: false,
    slidePressed: false,
    vaultPressed: false,
  };

  constructor(world: CollisionWorld) {
    this.phys = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
    this.view = {
      mode: 'ground',
      position: new THREE.Vector3(),
      velocity: this.phys.vel,
      horizontalSpeed: 0,
      yaw: 0,
      pitch: 0,
      grounded: true,
      sprinting: false,
      wallSide: 0,
      actionProgress: 0,
      actionKind: null,
      crouchAmount: 0,
      stridePhase: 0,
      moveInput: { x: 0, y: 0 },
      momentum: 0,
      hullHeight: PLAYER.standHeight,
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Public API                                                                */
  /* ------------------------------------------------------------------------ */

  /** Put the player at a spawn point with ALL movement state reset. */
  respawn(spawn: SpawnPoint): void {
    const p = this.phys;
    p.vel.set(0, 0, 0);
    p.hullHeight = PLAYER.standHeight;
    p.setPosition(spawn.position[0], spawn.position[1], spawn.position[2]);
    // If the spawn point sits inside geometry, setPosition pushed us out; make sure the stand hull fits.
    if (!p.canFit(PLAYER.standHeight)) p.hullHeight = PLAYER.slideHeight;
    this.yaw = spawn.yaw;
    this.pitch = 0;
    this.mode = p.grounded ? 'ground' : 'air';
    this.coyote = p.grounded ? PLAYER.coyoteTime : 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.slideCooldown = 0;
    this.mantleCooldown = 0;
    this.jumpCutPending = false;
    this.sprinting = false;
    this.momentum = 0;
    this.crouchAmount = 0;
    this.endWallState();
    this.lockedWalls.clear();
    this.wallAirTime = 0;
    this.traversal = null;
    this.travT = 0;
    this.prevPos.copy(p.pos);
    this.events.push({ type: 'respawn' });
  }

  /** Apply accumulated mouse movement (pixels) with the given sensitivity multiplier. */
  applyLook(dx: number, dy: number, sensitivity: number): void {
    const k = MOUSE_RADIANS_PER_PIXEL * sensitivity;
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k, -PITCH_LIMIT, PITCH_LIMIT);
    // keep yaw bounded to avoid precision loss after long sessions
    if (this.yaw > Math.PI * 4 || this.yaw < -Math.PI * 4) this.yaw = this.yaw % (Math.PI * 2);
  }

  /** One fixed physics step. */
  fixedUpdate(dt: number, inp: InputSnapshot): void {
    this.prevPos.copy(this.phys.pos);
    this.input = inp;

    if (inp.moveX !== 0 || inp.moveY !== 0 || inp.jumpPressed) this.hasMoved = true;

    // Buffers & cooldowns
    this.jumpBuffer = inp.jumpPressed ? PLAYER.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = inp.slidePressed ? PLAYER.slideBuffer : Math.max(0, this.slideBuffer - dt);
    this.vaultBuffer = inp.vaultPressed ? 0.2 : Math.max(0, this.vaultBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.mantleCooldown = Math.max(0, this.mantleCooldown - dt);

    if (this.mode === 'vault' || this.mode === 'mantle') {
      this.stepTraversal(dt);
    } else {
      this.stepMovement(dt);
    }

    this.updateCrouchAmount(dt);
  }

  /** Interpolated, render-ready snapshot (the returned object is reused every call). */
  getView(alpha: number): PlayerView {
    const p = this.phys;
    const v = this.view;
    this.renderPos.copy(this.prevPos).lerp(p.pos, alpha);
    v.mode = this.mode;
    v.position.copy(this.renderPos);
    v.horizontalSpeed = Math.hypot(p.vel.x, p.vel.z);
    v.yaw = this.yaw;
    v.pitch = this.pitch;
    v.grounded = p.grounded && this.mode !== 'vault' && this.mode !== 'mantle';
    v.sprinting = this.sprinting && this.mode === 'ground';
    v.wallSide = this.mode === 'wallrun' ? this.wallSide : 0;
    v.actionKind = this.traversal ? this.traversal.kind : null;
    v.actionProgress = this.traversal ? clamp(this.travT, 0, 1) : 0;
    v.crouchAmount = this.crouchAmount;
    v.stridePhase = this.stridePhase;
    v.moveInput.x = this.input.moveX;
    v.moveInput.y = this.input.moveY;
    v.momentum = this.momentum;
    v.hullHeight = p.hullHeight;
    return v;
  }

  get position(): THREE.Vector3 {
    return this.phys.pos;
  }

  /* ------------------------------------------------------------------------ */
  /* Main movement step                                                         */
  /* ------------------------------------------------------------------------ */

  private stepMovement(dt: number): void {
    const p = this.phys;
    const inp = this.input;

    // Keep the mode consistent with what the world says about the ground.
    if ((this.mode === 'ground' || this.mode === 'crouch') && !p.grounded) this.mode = 'air';
    if (this.mode === 'slide' && !p.grounded) this.endSlide(true);

    // Coyote time: a short grace period after walking off an edge.
    if (p.grounded) this.coyote = PLAYER.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);

    // Wish direction in the XZ plane (yaw 0 faces -Z).
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const fx = -sinY;
    const fz = -cosY;
    const rx = cosY;
    const rz = -sinY;
    let wx = fx * inp.moveY + rx * inp.moveX;
    let wz = fz * inp.moveY + rz * inp.moveX;
    const wlen = Math.hypot(wx, wz);
    if (wlen > 1) {
      wx /= wlen;
      wz /= wlen;
    }
    const wishLen = Math.min(1, wlen);

    this.sprinting =
      inp.sprint && inp.moveY > 0.1 && this.mode !== 'slide' && this.mode !== 'crouch' && this.mode !== 'wallrun';

    const hSpeed = Math.hypot(p.vel.x, p.vel.z);
    this.updateMomentum(dt, hSpeed);

    switch (this.mode) {
      case 'ground':
      case 'crouch':
        this.stepGround(dt, wx, wz, wishLen, fx, fz, hSpeed);
        break;
      case 'slide':
        this.stepSlide(dt, wx, wz, wishLen, hSpeed);
        break;
      case 'wallrun':
        this.stepWallRun(dt);
        break;
      default:
        this.stepAir(dt, wx, wz, wishLen, fx, fz);
        break;
    }

    this.updateStride(dt);
  }

  /* ------------------------------------------------------------------------ */
  /* Ground                                                                     */
  /* ------------------------------------------------------------------------ */

  private stepGround(dt: number, wx: number, wz: number, wishLen: number, fx: number, fz: number, hSpeed: number): void {
    const p = this.phys;
    const inp = this.input;

    // Vault / mantle on E (buffered a little so pressing slightly early still works).
    if (this.vaultBuffer > 0 && this.tryTraversal(fx, fz, hSpeed, true)) return;

    // Slide: Ctrl/C pressed (or buffered) while moving fast enough. Crouch if held while slow.
    if (inp.slideHeld) {
      if (this.mode === 'ground') {
        if ((inp.slidePressed || this.slideBuffer > 0) && hSpeed >= PLAYER.slideMinSpeed && this.slideCooldown <= 0) {
          this.startSlide(fx, fz, hSpeed);
          this.stepSlide(dt, wx, wz, wishLen, Math.hypot(p.vel.x, p.vel.z));
          return;
        }
        if (hSpeed < PLAYER.slideMinSpeed) this.enterCrouch();
      }
    } else if (this.mode === 'crouch' && p.canFit(PLAYER.standHeight)) {
      this.leaveCrouch();
    } else if (this.mode === 'ground') {
      this.growHull();
    }

    // Jump (not out of a crouch under a low ceiling).
    if (this.jumpBuffer > 0 && this.mode === 'ground' && this.growHull()) {
      this.doJump(PLAYER.jumpSpeed);
      this.stepAir(dt, wx, wz, wishLen, fx, fz);
      return;
    }

    // Horizontal velocity.
    if (this.mode === 'crouch') {
      this.accelerateGround(dt, wx, wz, wishLen, PLAYER.crouchSpeed, hSpeed);
    } else {
      let maxSpeed = this.sprinting ? PLAYER.sprintSpeed + PLAYER.momentumBonus * this.momentum : PLAYER.runSpeed;
      // moving backwards is slower
      if (this.input.moveY < 0) maxSpeed *= PLAYER.backwardsFactor;
      this.accelerateGround(dt, wx, wz, wishLen, maxSpeed, hSpeed);
    }

    // Gravity keeps us pressed to the floor; collision zeroes it again every step.
    p.vel.y -= PLAYER.gravity * dt;
    p.move(dt, true);

    if (!p.grounded) this.mode = 'air';
  }

  private accelerateGround(dt: number, wx: number, wz: number, wishLen: number, maxSpeed: number, hSpeed: number): void {
    const v = this.phys.vel;
    if (wishLen > 0.001) {
      const dirX = wx / wishLen;
      const dirZ = wz / wishLen;
      const target = maxSpeed * wishLen;
      if (hSpeed > target + 0.05) {
        // Over the current limit (slide exit, wall-run exit, hard landing): keep the momentum,
        // bleed it slowly and let the player steer it.
        const newSpeed = Math.max(target, hSpeed - PLAYER.overspeedDecel * dt);
        const vx = v.x / hSpeed;
        const vz = v.z / hSpeed;
        const k = Math.min(1, 9 * dt);
        let nx = vx + (dirX - vx) * k;
        let nz = vz + (dirZ - vz) * k;
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl;
        nz /= nl;
        v.x = nx * newSpeed;
        v.z = nz * newSpeed;
      } else {
        const tx = dirX * target;
        const tz = dirZ * target;
        const dx = tx - v.x;
        const dz = tz - v.z;
        const dl = Math.hypot(dx, dz);
        const step = PLAYER.groundAccel * dt;
        if (dl <= step) {
          v.x = tx;
          v.z = tz;
        } else {
          v.x += (dx / dl) * step;
          v.z += (dz / dl) * step;
        }
      }
    } else if (hSpeed > 0) {
      const s = Math.max(0, hSpeed - PLAYER.groundDecel * dt);
      const k = s / hSpeed;
      v.x *= k;
      v.z *= k;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Air                                                                        */
  /* ------------------------------------------------------------------------ */

  private doJump(speed: number): void {
    const p = this.phys;
    p.vel.y = speed;
    p.grounded = false;
    this.mode = 'air';
    this.jumpCutPending = true;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.events.push({ type: 'jump' });
  }

  private stepAir(dt: number, wx: number, wz: number, wishLen: number, fx: number, fz: number): void {
    const p = this.phys;
    const inp = this.input;
    const v = p.vel;

    // Coyote jump right after leaving an edge.
    if (this.jumpBuffer > 0 && this.coyote > 0 && this.growHull()) {
      this.doJump(PLAYER.jumpSpeed);
    }

    // Variable jump height: letting go of the key early cuts the rise.
    if (this.jumpCutPending) {
      if (v.y <= 0) this.jumpCutPending = false;
      else if (!inp.jumpHeld) {
        v.y *= PLAYER.jumpCutMult;
        this.jumpCutPending = false;
      }
    }

    this.growHull();

    // Contextual moves: wall run first, then vault (E) / mantle (auto ledge recovery).
    if (this.tryStartWallRun(fx, fz)) {
      this.stepWallRun(dt);
      return;
    }
    const hSpeed = Math.hypot(v.x, v.z);
    if (this.vaultBuffer > 0 && this.tryTraversal(fx, fz, hSpeed, true)) return;
    if (this.mantleCooldown <= 0 && inp.moveY > 0.1 && v.y < 3.5 && this.tryTraversal(fx, fz, hSpeed, false)) return;

    // Air control: redirect, but never exceed max(current speed, run speed).
    if (wishLen > 0.001) {
      const cap = Math.max(hSpeed, PLAYER.runSpeed);
      v.x += (wx / wishLen) * PLAYER.airAccel * wishLen * dt;
      v.z += (wz / wishLen) * PLAYER.airAccel * wishLen * dt;
      const s = Math.hypot(v.x, v.z);
      if (s > cap) {
        v.x *= cap / s;
        v.z *= cap / s;
      }
    }

    // Gravity - heavier on the way down for a snappy arc.
    const g = v.y < 0 ? PLAYER.gravity * PLAYER.fallGravityMult : PLAYER.gravity;
    v.y = Math.max(v.y - g * dt, -PLAYER.terminalVelocity);

    p.move(dt, false);

    if (p.grounded && v.y <= 0) {
      this.land(p.landedImpact);
    }
  }

  private land(impact: number): void {
    const p = this.phys;
    const inp = this.input;
    this.mode = 'ground';
    this.jumpCutPending = false;
    this.wallAirTime = 0;
    this.lockedWalls.clear();
    this.events.push({ type: 'land', impact });

    // Controlled landing friction: hard landings bleed speed unless the player rolls into a slide.
    if (impact > PLAYER.landFrictionImpact) {
      const hardness = clamp((impact - PLAYER.landFrictionImpact) / 12, 0, 1);
      const rolling = inp.slideHeld || this.slideBuffer > 0;
      const keep = rolling ? PLAYER.landRollRetain : 1 - PLAYER.landFrictionMax * hardness;
      p.vel.x *= keep;
      p.vel.z *= keep;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Slide / crouch                                                             */
  /* ------------------------------------------------------------------------ */

  private startSlide(fx: number, fz: number, hSpeed: number): void {
    const p = this.phys;
    const v = p.vel;
    let dx = fx;
    let dz = fz;
    if (hSpeed > 0.5) {
      dx = v.x / hSpeed;
      dz = v.z / hSpeed;
    }
    const maxSlide = PLAYER.sprintSpeed + PLAYER.momentumBonus + 1.0;
    const speed = Math.min(hSpeed + PLAYER.slideBoost, Math.max(hSpeed, maxSlide));
    v.x = dx * speed;
    v.z = dz * speed;
    this.mode = 'slide';
    p.setHullHeight(PLAYER.slideHeight);
    this.slideBuffer = 0;
    this.sprinting = false;
    this.events.push({ type: 'slideStart' });
  }

  private stepSlide(dt: number, wx: number, wz: number, wishLen: number, hSpeed: number): void {
    const p = this.phys;
    const inp = this.input;
    const v = p.vel;

    // Jump out of the slide (needs headroom to stand).
    if (this.jumpBuffer > 0 && p.canFit(PLAYER.standHeight)) {
      this.endSlide(false);
      this.growHull();
      this.doJump(PLAYER.slideJumpSpeed);
      this.slideCooldown = PLAYER.slideCooldown;
      this.stepAir(dt, wx, wz, wishLen, -Math.sin(this.yaw), -Math.cos(this.yaw));
      return;
    }

    // Vault out of a slide is not supported; E near an obstacle simply ends the slide first.
    // Steering: rotate the velocity toward the wish direction without changing its magnitude.
    if (wishLen > 0.001 && hSpeed > 0.5) {
      const nx = v.x + wx * PLAYER.slideSteer * dt;
      const nz = v.z + wz * PLAYER.slideSteer * dt;
      const nl = Math.hypot(nx, nz) || 1;
      v.x = (nx / nl) * hSpeed;
      v.z = (nz / nl) * hSpeed;
    }
    // Friction.
    const s = Math.max(0, hSpeed - PLAYER.slideFriction * dt);
    if (hSpeed > 0) {
      v.x *= s / hSpeed;
      v.z *= s / hSpeed;
    }

    v.y -= PLAYER.gravity * dt;
    p.move(dt, true);

    const speedNow = Math.hypot(v.x, v.z);
    if (!p.grounded) {
      this.endSlide(true);
      this.mode = 'air';
      return;
    }
    if (!inp.slideHeld || speedNow < PLAYER.slideEndSpeed) {
      this.endSlide(false);
    }
  }

  /** Leave slide mode: stand up if there is headroom, otherwise keep crawling (crouch). */
  private endSlide(airborne: boolean): void {
    if (this.mode !== 'slide') return;
    this.events.push({ type: 'slideEnd' });
    this.slideCooldown = PLAYER.slideCooldown;
    if (airborne) {
      this.mode = 'air';
      return;
    }
    if (this.phys.canFit(PLAYER.standHeight)) {
      this.phys.setHullHeight(PLAYER.standHeight);
      this.mode = 'ground';
    } else {
      this.mode = 'crouch'; // under a low ceiling: crawl until there is room to stand
    }
  }

  private enterCrouch(): void {
    this.mode = 'crouch';
    this.phys.setHullHeight(PLAYER.slideHeight);
  }

  private leaveCrouch(): void {
    this.phys.setHullHeight(PLAYER.standHeight);
    this.mode = 'ground';
  }

  /** Grow the hull back to standing height if it fits. Returns true when standing height is available. */
  private growHull(): boolean {
    const p = this.phys;
    if (p.hullHeight >= PLAYER.standHeight - 1e-6) return true;
    if (this.mode === 'slide' || this.mode === 'crouch') return false;
    if (p.canFit(PLAYER.standHeight)) {
      p.setHullHeight(PLAYER.standHeight);
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------------ */
  /* Wall run                                                                   */
  /* ------------------------------------------------------------------------ */

  private tryStartWallRun(fx: number, fz: number): boolean {
    const p = this.phys;
    const inp = this.input;
    if (this.wallAirTime >= PLAYER.wallRunAirBudget) return false;
    if (inp.moveY <= 0.1) return false;
    if (p.distanceToGround(PLAYER.wallRunMinHeight) < PLAYER.wallRunMinHeight) return false;

    const contacts = this.parkour.findWallContacts(p, this.contacts);
    if (contacts.length === 0) return false;

    let best: WallContact | null = null;
    let bestScore = -Infinity;
    let bestTx = 0;
    let bestTz = 0;
    let bestSpeed = 0;
    const vx = p.vel.x;
    const vz = p.vel.z;
    for (const c of contacts) {
      if (this.lockedWalls.has(c.box.id)) continue;
      const dotN = vx * c.nx + vz * c.nz; // > 0 means moving away from the wall
      if (dotN > 2.0) continue;
      const tx = vx - dotN * c.nx;
      const tz = vz - dotN * c.nz;
      const ts = Math.hypot(tx, tz);
      if (ts < PLAYER.wallRunMinSpeed) continue;
      if (fx * tx + fz * tz <= 0) continue; // must be looking roughly along the run direction
      const score = ts - c.distance * 4;
      if (score > bestScore) {
        bestScore = score;
        best = c;
        bestTx = tx / ts;
        bestTz = tz / ts;
        bestSpeed = ts;
      }
    }
    if (!best) return false;

    this.wallBox = best.box;
    this.wallNx = best.nx;
    this.wallNz = best.nz;
    this.wallDirX = bestTx;
    this.wallDirZ = bestTz;
    this.wallSpeed = Math.max(bestSpeed, PLAYER.wallRunSpeed);
    // Wall on which side of the camera? right vector = (cos yaw, -sin yaw)
    const toWallX = -best.nx;
    const toWallZ = -best.nz;
    const side = toWallX * Math.cos(this.yaw) + toWallZ * -Math.sin(this.yaw);
    this.wallSide = side >= 0 ? 1 : -1;
    this.wallTime = 0;
    this.wallLost = 0;
    this.mode = 'wallrun';
    this.jumpCutPending = false;
    p.vel.y = Math.min(p.vel.y, PLAYER.wallRunMaxRise);
    this.events.push({ type: 'wallRunStart', side: this.wallSide as -1 | 1 });
    return true;
  }

  private stepWallRun(dt: number): void {
    const p = this.phys;
    const inp = this.input;
    const v = p.vel;

    this.wallTime += dt;
    this.wallAirTime += dt;

    // Still touching the same wall face?
    const contacts = this.parkour.findWallContacts(p, this.contacts);
    let touching = false;
    let wallGap = 0;
    for (const c of contacts) {
      if (c.box === this.wallBox && c.nx === this.wallNx && c.nz === this.wallNz) {
        touching = true;
        wallGap = c.distance;
        break;
      }
    }
    this.wallLost = touching ? 0 : this.wallLost + dt;

    // Jump off the wall.
    if (this.jumpBuffer > 0) {
      const away = PLAYER.wallJumpAway;
      const along = Math.max(this.wallSpeed, 8.5);
      v.x = this.wallDirX * along + this.wallNx * away;
      v.z = this.wallDirZ * along + this.wallNz * away;
      v.y = PLAYER.wallJumpUp;
      this.finishWallRun(true);
      this.jumpBuffer = 0;
      this.jumpCutPending = true;
      this.events.push({ type: 'wallJump' });
      return;
    }

    // End conditions.
    if (
      this.wallLost > PLAYER.wallRunDetachGrace ||
      this.wallTime > PLAYER.wallRunMaxTime ||
      this.wallAirTime >= PLAYER.wallRunAirBudget ||
      inp.moveY <= 0.1
    ) {
      this.finishWallRun(true);
      this.stepAirContinue(dt);
      return;
    }

    // Run along the wall: hold the speed and press into it - harder the further away we are, so
    // an attach from up to ~0.85 m settles against the wall within a fraction of a second.
    const stick = touching ? clamp((wallGap - 0.04) * 10, 0.4, 4) : 0;
    v.x = this.wallDirX * this.wallSpeed - this.wallNx * stick;
    v.z = this.wallDirZ * this.wallSpeed - this.wallNz * stick;
    v.y = clamp(v.y - PLAYER.wallRunGravity * dt, -PLAYER.wallRunMaxFall, PLAYER.wallRunMaxRise);

    p.move(dt, false);

    if (p.grounded && v.y <= 0.5) {
      this.finishWallRun(false);
      this.land(0);
      return;
    }
    // Hit something head-on: the wall run is over.
    if (p.blockedX || p.blockedZ) {
      const intoWall = Math.abs(p.blockedX ? this.wallDirX : this.wallDirZ) > 0.5;
      if (intoWall) this.finishWallRun(true);
    }
  }

  /** Falling-off-the-wall step: one normal air step so the player does not hang for a tick. */
  private stepAirContinue(dt: number): void {
    const v = this.phys.vel;
    const g = v.y < 0 ? PLAYER.gravity * PLAYER.fallGravityMult : PLAYER.gravity;
    v.y = Math.max(v.y - g * dt, -PLAYER.terminalVelocity);
    this.phys.move(dt, false);
    if (this.phys.grounded && v.y <= 0) this.land(this.phys.landedImpact);
  }

  private finishWallRun(toAir: boolean): void {
    if (this.mode !== 'wallrun') return;
    if (this.wallBox) this.lockedWalls.add(this.wallBox.id); // each wall once per airtime
    this.endWallState();
    this.events.push({ type: 'wallRunEnd' });
    if (toAir) this.mode = 'air';
  }

  private endWallState(): void {
    this.wallBox = null;
    this.wallSide = 0;
    this.wallTime = 0;
    this.wallLost = 0;
  }

  /* ------------------------------------------------------------------------ */
  /* Vault / mantle                                                             */
  /* ------------------------------------------------------------------------ */

  /**
   * Try to start a vault (E) or a mantle. `explicit` is true when triggered by the E key, in
   * which case vaulting over low obstacles is attempted first; the automatic ledge recovery
   * only considers mantles.
   */
  private tryTraversal(fx: number, fz: number, hSpeed: number, explicit: boolean): boolean {
    const p = this.phys;
    // Moves need the standing hull; a slider must have room to stand first.
    if (p.hullHeight < PLAYER.standHeight - 1e-6 && !this.growHull()) return false;

    let plan: Traversal | null = null;
    if (explicit) plan = this.parkour.findVault(p, fx, fz, hSpeed);
    if (!plan) plan = this.parkour.findMantle(p, fx, fz, hSpeed);
    if (!plan) return false;

    this.traversal = plan;
    this.travT = 0;
    this.mode = plan.kind;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.jumpCutPending = false;
    this.sprinting = false;
    p.vel.set(plan.exitVx * 0.6, 0, plan.exitVz * 0.6);
    this.events.push({ type: plan.kind });
    return true;
  }

  private stepTraversal(dt: number): void {
    const t = this.traversal;
    const p = this.phys;
    if (!t) {
      this.mode = 'air';
      return;
    }
    this.travT += dt / t.duration;
    const u = Math.min(1, this.travT);
    this.parkour.sampleTraversal(t, u, this.travPos);
    p.pos.copy(this.travPos);
    // Keep a plausible velocity for FOV / audio during the move.
    p.vel.set(t.exitVx * 0.6, 0, t.exitVz * 0.6);

    if (this.travT >= 1) {
      p.pos.set(t.ex, t.ey, t.ez);
      p.vel.set(t.exitVx, 0, t.exitVz);
      if (t.kind === 'mantle') this.mantleCooldown = PLAYER.mantleCooldown;
      this.traversal = null;
      this.travT = 0;
      p.setHullHeight(PLAYER.standHeight);
      p.updateGrounded();
      this.mode = p.grounded ? 'ground' : 'air';
      this.coyote = p.grounded ? PLAYER.coyoteTime : 0;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Bookkeeping                                                                */
  /* ------------------------------------------------------------------------ */

  private updateMomentum(dt: number, hSpeed: number): void {
    const building = this.sprinting && hSpeed > PLAYER.sprintSpeed - 1.0;
    if (building) this.momentum = Math.min(1, this.momentum + PLAYER.momentumBuildRate * dt);
    else if (this.mode === 'slide' || this.mode === 'wallrun' || this.mode === 'vault' || this.mode === 'mantle') {
      // keep it while performing moves
    } else if (this.mode === 'air' && hSpeed > PLAYER.sprintSpeed - 1.5) {
      // keep it through jumps
    } else if (hSpeed < PLAYER.runSpeed + 0.5 || !this.sprinting) {
      this.momentum = Math.max(0, this.momentum - PLAYER.momentumDecayRate * dt);
    }
  }

  private updateCrouchAmount(dt: number): void {
    const low = this.phys.hullHeight < PLAYER.standHeight - 0.01 && this.mode !== 'air';
    const target = low ? 1 : 0;
    const k = 1 - Math.exp(-(target > this.crouchAmount ? 18 : 11) * dt);
    this.crouchAmount += (target - this.crouchAmount) * k;
  }

  /** Advances the stride phase with distance travelled on the ground and emits footfalls. */
  private updateStride(dt: number): void {
    const p = this.phys;
    if (this.mode !== 'ground' || !p.grounded) return;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    if (speed < 0.6) return;
    const cycle = 1.6 + 0.32 * speed; // metres per full left+right stride
    const before = this.stridePhase;
    this.stridePhase += ((speed * dt) / cycle) * Math.PI * 2;
    if (Math.floor(this.stridePhase / Math.PI) !== Math.floor(before / Math.PI)) {
      this.events.push({ type: 'step', sprint: this.sprinting });
    }
    // Wrap by a whole number of full cycles so footfall parity is preserved.
    if (this.stridePhase > WRAP_PHASE) this.stridePhase -= WRAP_PHASE;
  }
}
