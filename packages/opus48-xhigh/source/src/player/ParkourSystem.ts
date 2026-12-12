import { MathUtils, Vector3 } from 'three';
import { PHYS, moveAndCollide, areaClear } from './PlayerPhysics';
import type { PlayerController } from './PlayerController';

export enum Move {
  None = 'none',
  Slide = 'slide',
  WallRun = 'wallrun',
  Vault = 'vault',
  Mantle = 'mantle',
}

const _fwd = new Vector3();
const _right = new Vector3();
const _tangent = new Vector3();
const _tmp = new Vector3();

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * ParkourSystem - the slide / wall-run / vault / mantle state machine.
 * It reads and mutates the owning PlayerController's position & velocity.
 * The controller dispatches to the right update method based on `move`.
 */
export class ParkourSystem {
  move: Move = Move.None;

  // wall-run
  wallSide = 0; // -1 left, 1 right, 0 none
  private wallNormal = new Vector3();
  private wallTimer = 0;
  private wallCooldown = 0;

  // slide
  private slideTimer = 0;
  crouched = false; // held crouch when standing is blocked

  // scripted (vault / mantle)
  private sT = 0;
  private sDur = 0;
  private sStart = new Vector3();
  private sEnd = new Vector3();
  private sArc = 0;
  private sExit = new Vector3();
  reaching = 0; // for hands animation
  camExtraPitch = 0;

  constructor(private p: PlayerController) {}

  isScripted() {
    return this.move === Move.Vault || this.move === Move.Mantle;
  }

  tickTimers(dt: number) {
    if (this.wallCooldown > 0) this.wallCooldown -= dt;
  }

  reset() {
    this.move = Move.None;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = 0;
    this.slideTimer = 0;
    this.crouched = false;
    this.reaching = 0;
    this.camExtraPitch = 0;
  }

  // =========================================================================
  // SLIDE
  // =========================================================================
  startSlide() {
    const p = this.p;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    this.move = Move.Slide;
    this.slideTimer = 0;
    this.crouched = true;
    // Boost (capped) and preserve direction.
    const dir = speed > 0.1 ? _tmp.set(p.vel.x, 0, p.vel.z).multiplyScalar(1 / speed) : p.cam.forward(_tmp);
    const newSpeed = Math.min(PHYS.slideSpeedCap, speed + PHYS.slideBoost);
    p.vel.x = dir.x * newSpeed;
    p.vel.z = dir.z * newSpeed;
    p.audio.slide(true);
  }

  updateSlide(dt: number) {
    const p = this.p;
    this.slideTimer += dt;

    // Jump out of slide.
    if (p.input.consumePressed('jump')) {
      this.endSlide(true);
      p.vel.y = PHYS.jumpSpeed;
      p.grounded = false;
      p.audio.jump();
      return;
    }

    let speed = Math.hypot(p.vel.x, p.vel.z);

    // Friction.
    const drop = PHYS.slideFriction * dt;
    const newSpeed = Math.max(0, speed - drop * Math.max(1, speed * 0.15));
    if (speed > 0.001) {
      p.vel.x *= newSpeed / speed;
      p.vel.z *= newSpeed / speed;
    }
    speed = newSpeed;

    // Gentle steering (doesn't add speed).
    const mv = p.input.moveVector();
    if (mv.x !== 0) {
      p.cam.right(_right);
      p.vel.x += _right.x * mv.x * PHYS.slideSteer * dt;
      p.vel.z += _right.z * mv.x * PHYS.slideSteer * dt;
      // renormalise to keep speed from growing
      const s2 = Math.hypot(p.vel.x, p.vel.z);
      if (s2 > speed && s2 > 0.001) {
        p.vel.x *= speed / s2;
        p.vel.z *= speed / s2;
      }
    }

    // Gravity (so you can slide off ledges).
    p.vel.y -= PHYS.gravity * dt;

    p.height = PHYS.slideHeight;
    const res = moveAndCollide(p.world, p.pos, p.vel, p.radius, p.height, dt);
    p.applyMoveResult(res);

    // End conditions.
    const slideReleased = !p.input.isDown('slide');
    const tooSlow = speed < PHYS.slideMinSpeed;
    const expired = this.slideTimer > PHYS.slideMaxTime;
    if ((slideReleased || tooSlow || expired) && p.grounded) {
      this.endSlide(false);
    }
  }

  private endSlide(jumped: boolean) {
    const p = this.p;
    p.audio.slide(false);
    this.move = Move.None;
    this.slideTimer = 0;
    // Try to stand; if blocked, stay crouched until there's headroom.
    if (jumped) {
      this.crouched = false;
    } else {
      this.crouched = !areaClear(p.world, p.pos, p.radius, PHYS.standHeight);
    }
  }

  /** Called from normal locomotion each step to clear crouch when possible. */
  updateCrouch(p: PlayerController) {
    if (this.crouched && this.move === Move.None) {
      if (!p.input.isDown('slide') && areaClear(p.world, p.pos, p.radius, PHYS.standHeight)) {
        this.crouched = false;
      }
    }
  }

  // =========================================================================
  // WALL RUN
  // =========================================================================
  tryWallRun(): boolean {
    const p = this.p;
    if (this.wallCooldown > 0) return false;
    if (p.grounded) return false;
    if (p.vel.y > 3.2) return false; // still rising from a jump - wait
    const speed = Math.hypot(p.vel.x, p.vel.z);
    if (speed < PHYS.wallRunMinSpeed) return false;

    const center = _tmp.set(p.pos.x, p.pos.y + p.height * 0.5, p.pos.z);
    const half = p.height * 0.5;

    p.cam.right(_right);
    // right wall
    let hit = p.world.findWall(center, _right, PHYS.wallRunReach, half);
    let side = 1;
    if (!hit) {
      _right.multiplyScalar(-1);
      hit = p.world.findWall(center, _right, PHYS.wallRunReach, half);
      side = -1;
    }
    if (!hit) return false;

    // Must be moving roughly along the wall, not straight into it.
    p.cam.forward(_fwd);
    const intoWall = _fwd.x * -hit.normal.x + _fwd.z * -hit.normal.z; // >0 means facing wall
    if (intoWall > 0.85) return false;

    this.move = Move.WallRun;
    this.wallSide = side;
    this.wallNormal.copy(hit.normal);
    this.wallTimer = 0;
    // small upward kick so the run reads as "running up/along"
    if (p.vel.y < PHYS.wallRunUpImpulse) p.vel.y = PHYS.wallRunUpImpulse;
    p.audio.wall();
    return true;
  }

  updateWallRun(dt: number) {
    const p = this.p;
    this.wallTimer += dt;

    // Re-detect wall on the current side.
    const center = _tmp.set(p.pos.x, p.pos.y + p.height * 0.5, p.pos.z);
    p.cam.right(_right).multiplyScalar(this.wallSide);
    const hit = p.world.findWall(center, _right, PHYS.wallRunReach + 0.2, p.height * 0.5);

    const speedAlong = this.computeTangentSpeed();

    // End conditions ------------------------------------------------------
    if (p.input.consumePressed('jump')) {
      this.wallJump(speedAlong);
      return;
    }
    if (!hit || this.wallTimer > PHYS.wallRunMaxTime || speedAlong < PHYS.wallRunMinSpeed * 0.6) {
      this.detachWall();
      // still integrate one frame below so we don't freeze
    } else {
      this.wallNormal.copy(hit.normal);
    }

    const onWall = this.move === Move.WallRun;

    // Tangent along the wall in the forward-ish direction.
    p.cam.forward(_fwd);
    const dot = _fwd.x * this.wallNormal.x + _fwd.z * this.wallNormal.z;
    _tangent.set(_fwd.x - this.wallNormal.x * dot, 0, _fwd.z - this.wallNormal.z * dot);
    if (_tangent.lengthSq() < 1e-4) {
      // facing straight at/away from wall: use velocity direction
      _tangent.set(p.vel.x, 0, p.vel.z);
    }
    _tangent.normalize();

    if (onWall) {
      const target = Math.max(speedAlong, PHYS.wallRunMinSpeed);
      const runSpeed = MathUtils.damp(target, PHYS.wallRunSpeed, 4, dt);
      // move along wall + slight pull into it so we stay attached
      p.vel.x = _tangent.x * runSpeed - this.wallNormal.x * PHYS.wallRunStick;
      p.vel.z = _tangent.z * runSpeed - this.wallNormal.z * PHYS.wallRunStick;
      // reduced gravity
      p.vel.y -= PHYS.wallRunGravity * dt;
      p.vel.y = Math.max(p.vel.y, -7);
      p.wallSide = this.wallSide;
    }

    p.height = PHYS.standHeight;
    const res = moveAndCollide(p.world, p.pos, p.vel, p.radius, p.height, dt);
    p.applyMoveResult(res);

    if (res.grounded && this.move === Move.WallRun) {
      this.detachWall();
    }
  }

  private computeTangentSpeed(): number {
    const p = this.p;
    p.cam.forward(_fwd);
    const dot = _fwd.x * this.wallNormal.x + _fwd.z * this.wallNormal.z;
    _tangent.set(_fwd.x - this.wallNormal.x * dot, 0, _fwd.z - this.wallNormal.z * dot).normalize();
    return Math.abs(p.vel.x * _tangent.x + p.vel.z * _tangent.z);
  }

  private wallJump(speedAlong: number) {
    const p = this.p;
    p.cam.forward(_fwd);
    const dot = _fwd.x * this.wallNormal.x + _fwd.z * this.wallNormal.z;
    _tangent.set(_fwd.x - this.wallNormal.x * dot, 0, _fwd.z - this.wallNormal.z * dot).normalize();
    const fwdSpeed = Math.max(speedAlong, PHYS.wallRunSpeed * 0.8);
    p.vel.x = _tangent.x * fwdSpeed + this.wallNormal.x * PHYS.wallJumpOut;
    p.vel.z = _tangent.z * fwdSpeed + this.wallNormal.z * PHYS.wallJumpOut;
    p.vel.y = PHYS.wallJumpUp;
    this.detachWall();
    p.audio.jump();
  }

  private detachWall() {
    this.move = Move.None;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = PHYS.wallRunCooldown;
    this.p.wallSide = 0;
  }

  // =========================================================================
  // VAULT
  // =========================================================================
  tryVault(auto: boolean): boolean {
    const p = this.p;
    if (!p.grounded) return false;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    if (auto && speed < PHYS.sprintSpeed * 0.6) return false; // auto only at pace
    if (speed < 1.5) return false;

    p.cam.forward(_fwd);
    // Probe at waist height for an obstacle ahead.
    const origin = _tmp.set(p.pos.x, p.pos.y + 0.6, p.pos.z);
    const hit = p.world.raycast(origin, _fwd, PHYS.vaultReach, (c) => true);
    if (!hit) return false;

    const topY = hit.collider.box.max.y;
    const h = topY - p.pos.y;
    const vaultable = hit.collider.vault || (h >= PHYS.vaultMinHeight && h <= PHYS.vaultMaxHeight);
    if (!vaultable || h > PHYS.vaultMaxHeight || h < PHYS.vaultMinHeight) return false;

    // Landing spot: beyond the obstacle, on its far side.
    const clear = hit.distance + 1.1;
    const end = new Vector3(p.pos.x + _fwd.x * clear, p.pos.y, p.pos.z + _fwd.z * clear);
    // Make sure there's room to land (roughly) - check standing clearance a bit up.
    if (!areaClear(p.world, new Vector3(end.x, topY + 0.02, end.z), p.radius, 0.6)) {
      // can't vault cleanly; bail
      return false;
    }

    // Arc must rise clear of the obstacle top.
    const arc = Math.max(0.6, topY - p.pos.y + 0.3);
    this.beginScripted(Move.Vault, end, arc, PHYS.vaultDuration, PHYS.vaultExitSpeed);
    p.audio.vault();
    return true;
  }

  // =========================================================================
  // MANTLE (ledge recovery)
  // =========================================================================
  tryMantle(): boolean {
    const p = this.p;
    if (p.grounded) return false;
    if (p.vel.y > 1.5) return false; // only when roughly falling / level

    p.cam.forward(_fwd);
    // Probe forward around chest height.
    const origin = _tmp.set(p.pos.x, p.pos.y + 1.0, p.pos.z);
    const hit = p.world.raycast(origin, _fwd, PHYS.mantleReach, (c) => !c.noMantle);
    if (!hit) return false;

    const topY = hit.collider.box.max.y;
    const rel = topY - p.pos.y;
    if (rel < PHYS.mantleMinHeight || rel > PHYS.mantleMaxHeight) return false;

    // Target: just past the edge, on top.
    const dist = hit.distance + p.radius + 0.35;
    const end = new Vector3(p.pos.x + _fwd.x * dist, topY + 0.02, p.pos.z + _fwd.z * dist);
    if (!areaClear(p.world, end, p.radius, PHYS.standHeight * 0.9)) return false;

    this.beginScripted(Move.Mantle, end, rel + 0.35, PHYS.mantleDuration, PHYS.mantleExitSpeed);
    p.audio.vault();
    return true;
  }

  private beginScripted(type: Move, end: Vector3, arc: number, dur: number, exitSpeed: number) {
    const p = this.p;
    this.move = type;
    this.sT = 0;
    this.sDur = dur;
    this.sStart.copy(p.pos);
    this.sEnd.copy(end);
    this.sArc = arc;
    p.cam.forward(_fwd);
    this.sExit.set(_fwd.x * exitSpeed, 0, _fwd.z * exitSpeed);
    p.vel.set(0, 0, 0);
  }

  updateScripted(dt: number) {
    const p = this.p;
    this.sT += dt;
    const t = MathUtils.clamp(this.sT / this.sDur, 0, 1);
    const e = easeInOut(t);
    p.pos.lerpVectors(this.sStart, this.sEnd, e);
    p.pos.y += Math.sin(t * Math.PI) * this.sArc;

    this.reaching = Math.sin(t * Math.PI);
    this.camExtraPitch = (this.move === Move.Mantle ? -0.18 : -0.1) * Math.sin(t * Math.PI);

    if (t >= 1) {
      this.move = Move.None;
      p.vel.copy(this.sExit);
      p.grounded = this.sEnd.y >= this.sStart.y - 0.05; // mantle lands grounded
      this.reaching = 0;
    }
  }
}
