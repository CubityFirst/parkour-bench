import * as THREE from 'three';
import { TUNING as T } from '../config';
import type { ICollisionWorld, IPlayerController, InputFrame, MoveMode, PlayerState } from '../types';
import { PlayerPhysics } from './PlayerPhysics';
import {
  ParkourSystem, VAULT_BODY_HEIGHT, createMovePlan, createWallInfo,
  type MovePlan, type WallInfo,
} from './ParkourSystem';

const PITCH_LIMIT = 1.55;
/** Speed kept while crouched under something too low to stand up in. */
const CREEP_SPEED = 3.0;
/** Sprint builds from walk speed to sprint speed at this fraction of groundAccel. */
const SPRINT_ACCEL_FACTOR = 0.3;
const STRIDE_WALK = 1.7;
const STRIDE_SPRINT = 2.3;
const STRIDE_WALL = 2.0;
/** Landings softer than this do not produce a 'land' event. */
const MIN_LAND_IMPACT = 1.0;
/** Auto-vault / auto-mantle only start this close to the obstacle. */
const AUTO_VAULT_GAP = 0.3;
/** The player is pressed against a wall-run surface with this speed. */
const WALL_STICK_SPEED = 1.5;

export class PlayerController implements IPlayerController {
  readonly state: PlayerState;

  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;

  // Timers (seconds remaining).
  private jumpBuffer = 0;
  private coyote = 0;
  private landingTimer = 0;
  private wallCooldown = 0;

  /** True while a jump can still be cut short by releasing the key. */
  private jumping = false;
  private stepDistance = 0;

  // Wish direction for the current step (unit, world space).
  private wishX = 0;
  private wishZ = 0;
  private hasWish = false;
  private fwdX = 0;
  private fwdZ = -1;

  // Slide.
  private slideDirX = 0;
  private slideDirZ = -1;
  private slideSpeed = 0;
  private slideBlockedTime = 0;

  // Wall run.
  private readonly wall: WallInfo = createWallInfo();
  private readonly wallProbe: WallInfo = createWallInfo();
  private wallSpeed = 0;

  // Vault / mantle.
  private readonly action: MovePlan = createMovePlan();
  private readonly probePlan: MovePlan = createMovePlan();

  constructor(world: ICollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
    this.state = {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      mode: 'ground',
      modeTime: 0,
      onGround: true,
      height: T.standHeight,
      speed: 0,
      sprinting: false,
      wallSide: 0,
      wallRunFraction: 1,
      actionProgress: 0,
      events: [],
      canVault: false,
    };
  }

  look(dYaw: number, dPitch: number): void {
    const s = this.state;
    s.yaw += dYaw;
    // Keep yaw bounded so long sessions do not lose float precision.
    if (s.yaw > Math.PI * 2 || s.yaw < -Math.PI * 2) s.yaw %= Math.PI * 2;
    s.pitch += dPitch;
    if (s.pitch > PITCH_LIMIT) s.pitch = PITCH_LIMIT;
    else if (s.pitch < -PITCH_LIMIT) s.pitch = -PITCH_LIMIT;
  }

  respawn(position: THREE.Vector3, yaw: number): void {
    const s = this.state;
    s.position.copy(position);
    s.velocity.set(0, 0, 0);
    s.yaw = yaw;
    s.pitch = 0;
    s.mode = 'ground';
    s.modeTime = 0;
    s.onGround = true;
    s.height = T.standHeight;
    s.speed = 0;
    s.sprinting = false;
    s.wallSide = 0;
    s.wallRunFraction = 1;
    s.actionProgress = 0;
    s.canVault = false;

    this.jumpBuffer = 0;
    this.coyote = 0;
    this.landingTimer = 0;
    this.wallCooldown = 0;
    this.jumping = false;
    this.stepDistance = 0;
    this.slideSpeed = 0;
    this.slideBlockedTime = 0;
    this.wallSpeed = 0;
    this.wall.collider = null;
    this.parkour.clearWallLocks();

    s.events.push({ type: 'respawn' });
  }

  fixedUpdate(dt: number, input: InputFrame): void {
    const s = this.state;
    s.modeTime += dt;

    this.jumpBuffer = input.jumpPressed ? T.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.landingTimer = Math.max(0, this.landingTimer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);

    // Wish direction from input and yaw (see types.ts for the convention).
    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    this.fwdX = -sin;
    this.fwdZ = -cos;
    let wx = this.fwdX * input.moveZ + cos * input.moveX;
    let wz = this.fwdZ * input.moveZ - sin * input.moveX;
    const wl = Math.sqrt(wx * wx + wz * wz);
    this.hasWish = wl > 1e-3;
    if (this.hasWish) { wx /= wl; wz /= wl; }
    this.wishX = wx;
    this.wishZ = wz;

    switch (s.mode) {
      case 'ground': this.updateGround(dt, input); break;
      case 'air': this.updateAir(dt, input); break;
      case 'slide': this.updateSlide(dt, input); break;
      case 'wallrun': this.updateWallRun(dt, input); break;
      case 'vault':
      case 'mantle': this.updateAction(); break;
    }

    // Derived state for camera / HUD / audio.
    const v = s.velocity;
    const mode: MoveMode = s.mode;
    s.speed = Math.sqrt(v.x * v.x + v.z * v.z);
    s.onGround = mode === 'ground' || mode === 'slide';
    if (mode === 'wallrun') {
      s.wallRunFraction = Math.min(1, Math.max(0, 1 - s.modeTime / T.wallRunMaxTime));
    } else {
      s.wallSide = 0;
      s.wallRunFraction = 1;
    }
    if (mode === 'vault' || mode === 'mantle') {
      s.actionProgress = Math.min(1, s.modeTime / this.action.duration);
      s.canVault = false;
    } else {
      s.actionProgress = 0;
      s.canVault = (mode === 'ground' || mode === 'air') && this.parkour.plan(
        s.position, s.height, this.fwdX, this.fwdZ,
        T.vaultReach, T.mantleMaxHeight, 0.5, T.vaultReach, true, this.probePlan,
      );
    }
  }

  // ------------------------------------------------------------------ ground

  private updateGround(dt: number, input: InputFrame): void {
    const s = this.state;
    const v = s.velocity;
    v.y = 0;

    if (input.vaultPressed && this.tryAction(this.fwdX, this.fwdZ, T.vaultReach, T.mantleMaxHeight, 0.5, T.vaultReach, true)) {
      return;
    }
    if (this.jumpBuffer > 0) {
      this.startJump();
      this.updateAir(dt, input);
      return;
    }

    let speed = Math.sqrt(v.x * v.x + v.z * v.z);
    if (input.slidePressed && speed >= T.slideMinSpeed) {
      this.startSlide();
      this.updateSlide(dt, input);
      return;
    }

    // Sprint only counts while moving mostly forward.
    const sprinting = input.sprint && input.moveZ > 0 && Math.abs(input.moveX) <= input.moveZ;
    s.sprinting = sprinting;

    // Friction is softer for a moment after touching down so a landing keeps its momentum.
    const friction = this.landingTimer > 0 ? T.landingFriction : T.groundFriction;

    if (!this.hasWish) {
      if (speed > 0) {
        const ns = Math.max(0, speed - friction * Math.max(speed, 2) * dt);
        const k = ns < 0.02 ? 0 : ns / speed;
        v.x *= k;
        v.z *= k;
      }
    } else {
      const target = sprinting ? T.sprintSpeed : T.walkSpeed;
      if (speed > target + 0.05) {
        // Faster than the run speed (slide exit, fast landing, vault): bleed the
        // excess with friction instead of clamping, and let input steer.
        const ns = Math.max(target, speed - friction * (speed - target + 1) * dt);
        this.moveVelocityToward(this.wishX * speed, this.wishZ * speed, T.groundAccel * dt);
        const len = Math.sqrt(v.x * v.x + v.z * v.z);
        if (len > 1e-4) {
          const k = Math.min(ns, len) / len;
          v.x *= k;
          v.z *= k;
        }
      } else {
        // Snappy up to walk speed (and for direction changes at any speed)...
        const base = Math.min(target, Math.max(speed, T.walkSpeed));
        this.moveVelocityToward(this.wishX * base, this.wishZ * base, T.groundAccel * dt);
        // ...then a slower build-up from walk speed to full sprint.
        if (target > T.walkSpeed) {
          const len = Math.sqrt(v.x * v.x + v.z * v.z);
          const along = v.x * this.wishX + v.z * this.wishZ;
          if (len >= T.walkSpeed - 0.3 && len < target && along > 0.9 * len) {
            const add = Math.min(target - len, T.groundAccel * SPRINT_ACCEL_FACTOR * dt);
            v.x += this.wishX * add;
            v.z += this.wishZ * add;
          }
        }
      }
    }

    // Sprinting straight into a low obstacle vaults it without pressing E.
    speed = Math.sqrt(v.x * v.x + v.z * v.z);
    if (sprinting && speed > T.walkSpeed * 0.8) {
      const dx = v.x / speed;
      const dz = v.z / speed;
      if (dx * this.wishX + dz * this.wishZ > 0.7 &&
        this.tryAction(dx, dz, AUTO_VAULT_GAP, T.vaultMaxHeight, 0.75, AUTO_VAULT_GAP, true)) {
        return;
      }
    }

    this.physics.move(s.position, v, s.height, dt, true, T.stepHeight);

    if (!this.physics.onGround) {
      // Walked off an edge: coyote time still allows a jump.
      this.setMode('air');
      this.coyote = T.coyoteTime;
      this.jumping = false;
      return;
    }

    speed = Math.sqrt(v.x * v.x + v.z * v.z);
    if (speed > 1) {
      this.stepDistance += speed * dt;
      const stride = sprinting ? STRIDE_SPRINT : STRIDE_WALK;
      if (this.stepDistance >= stride) {
        this.stepDistance -= stride;
        s.events.push({ type: 'footstep', sprint: sprinting && speed > T.walkSpeed + 0.5 });
      }
    }
  }

  /** Move the horizontal velocity toward (tx, tz) by at most maxDelta. */
  private moveVelocityToward(tx: number, tz: number, maxDelta: number): void {
    const v = this.state.velocity;
    const dx = tx - v.x;
    const dz = tz - v.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= maxDelta || d < 1e-9) {
      v.x = tx;
      v.z = tz;
    } else {
      const k = maxDelta / d;
      v.x += dx * k;
      v.z += dz * k;
    }
  }

  private startJump(): void {
    const s = this.state;
    s.velocity.y = T.jumpVelocity;
    this.jumping = true;
    this.jumpBuffer = 0;
    this.coyote = 0;
    s.events.push({ type: 'jump' });
    this.setMode('air');
  }

  // --------------------------------------------------------------------- air

  private updateAir(dt: number, input: InputFrame): void {
    const s = this.state;
    const v = s.velocity;
    const p = s.position;

    // Left the ground crouched (slid off an edge): stand up as soon as there is room.
    if (s.height < T.standHeight && this.physics.boxFree(p.x, p.y, p.z, T.standHeight)) {
      s.height = T.standHeight;
    }

    if (this.jumpBuffer > 0 && this.coyote > 0 && s.height >= T.standHeight) {
      this.startJump();
    }

    // Variable jump height: releasing the key while rising cuts the jump short.
    if (this.jumping) {
      if (v.y <= 0) this.jumping = false;
      else if (!input.jumpHeld) {
        v.y *= T.jumpCutMultiplier;
        this.jumping = false;
      }
    }

    v.y -= T.gravity * dt;
    if (v.y < -T.terminalVelocity) v.y = -T.terminalVelocity;

    // Air control. Input may add speed only up to airMaxSteerSpeed; a jump that
    // is already faster keeps its exact speed and is merely turned.
    let speed = Math.sqrt(v.x * v.x + v.z * v.z);
    if (this.hasWish) {
      if (speed > T.airMaxSteerSpeed) {
        // Fast jump: only the sideways part of the input acts, and the speed is
        // restored afterwards, so the jump is turned but never braked.
        const ux = v.x / speed;
        const uz = v.z / speed;
        const d = this.wishX * ux + this.wishZ * uz;
        const px = this.wishX - d * ux;
        const pz = this.wishZ - d * uz;
        const pl = Math.sqrt(px * px + pz * pz);
        if (pl > 1e-4) {
          const a = T.airAccel * dt * Math.min(1, pl * 2) / pl;
          v.x += px * a;
          v.z += pz * a;
          const k = speed / Math.sqrt(v.x * v.x + v.z * v.z);
          v.x *= k;
          v.z *= k;
        }
      } else {
        // Slow jump: accelerate toward the input, up to airMaxSteerSpeed.
        const along = v.x * this.wishX + v.z * this.wishZ;
        const room = T.airMaxSteerSpeed - along;
        if (room > 0) {
          const a = Math.min(T.airAccel * dt, room);
          v.x += this.wishX * a;
          v.z += this.wishZ * a;
          const len = Math.sqrt(v.x * v.x + v.z * v.z);
          const cap = Math.max(speed, T.airMaxSteerSpeed);
          if (len > cap) {
            const k = cap / len;
            v.x *= k;
            v.z *= k;
          }
        }
      }
    }
    speed = Math.sqrt(v.x * v.x + v.z * v.z);

    if (input.vaultPressed && this.tryAction(this.fwdX, this.fwdZ, T.vaultReach, T.mantleMaxHeight, 0.5, T.vaultReach, true)) {
      return;
    }

    // Wall run: airborne, fast enough, pressing forward, travelling along a
    // wall-run surface, and high enough above the ground.
    if (
      this.wallCooldown <= 0 && input.moveZ > 0 && !input.slideHeld &&
      s.height >= T.standHeight && speed >= T.wallRunMinSpeed && v.y > -14 &&
      this.parkour.findWall(p, v.x, v.z, this.wallProbe) &&
      !this.physics.groundWithin(p, T.wallRunMinHeight)
    ) {
      this.startWallRun();
      this.updateWallRun(dt, input);
      return;
    }

    // Automatic vault (hitting a low obstacle while moving forward) and ledge
    // recovery (pressing or drifting into a wall whose top edge is in reach).
    let dx = this.wishX;
    let dz = this.wishZ;
    let probe = this.hasWish;
    if (!probe && speed > 2) {
      dx = v.x / speed;
      dz = v.z / speed;
      probe = true;
    }
    if (probe && s.height >= T.standHeight) {
      const movingIn = v.x * dx + v.z * dz > 2;
      // Mantles wait until the jump has mostly played out, so the climb is as short as possible.
      const allowMantle = v.y <= 2.5;
      if ((movingIn || allowMantle) && this.tryAction(
        dx, dz, T.mantleReach, T.mantleMaxHeight, 0.5,
        movingIn ? AUTO_VAULT_GAP : -1, allowMantle,
      )) {
        return;
      }
    }

    // Lips lower than a mantle are simply stepped onto (no toe-catching on roof edges).
    this.physics.move(p, v, s.height, dt, false, T.mantleMinHeight);

    if (this.physics.onGround) this.land(input);
  }

  private land(input: InputFrame): void {
    const s = this.state;
    const v = s.velocity;
    const p = s.position;
    const impact = this.physics.landSpeed;
    if (impact >= MIN_LAND_IMPACT) s.events.push({ type: 'land', impact });

    v.y = 0;
    this.jumping = false;
    this.coyote = 0;
    this.landingTimer = T.landingFrictionTime;
    this.stepDistance = STRIDE_WALK * 0.5;
    this.parkour.clearWallLocks();

    const speed = Math.sqrt(v.x * v.x + v.z * v.z);
    const canStand = s.height >= T.standHeight || this.physics.boxFree(p.x, p.y, p.z, T.standHeight);
    if (!canStand) {
      // Landed under something low: stay crouched and creep out.
      this.enterSlide(speed, false);
      return;
    }
    s.height = T.standHeight;
    if (input.slideHeld && speed >= T.slideMinSpeed) this.startSlide();
    else this.setMode('ground');
  }

  // ------------------------------------------------------------------- slide

  private startSlide(): void {
    const v = this.state.velocity;
    const speed = Math.sqrt(v.x * v.x + v.z * v.z);
    // Small entry boost, never past slideMaxSpeed (but never slowing a faster entry).
    const boosted = speed >= T.slideMaxSpeed ? speed : Math.min(speed + T.slideBoost, T.slideMaxSpeed);
    this.enterSlide(boosted, true);
  }

  private enterSlide(speed: number, boosted: boolean): void {
    const s = this.state;
    const v = s.velocity;
    const len = Math.sqrt(v.x * v.x + v.z * v.z);
    if (len > 0.1) {
      this.slideDirX = v.x / len;
      this.slideDirZ = v.z / len;
    } else {
      this.slideDirX = this.fwdX;
      this.slideDirZ = this.fwdZ;
    }
    this.slideSpeed = speed;
    this.slideBlockedTime = 0;
    s.height = T.slideHeight;
    s.sprinting = false;
    v.x = this.slideDirX * speed;
    v.z = this.slideDirZ * speed;
    v.y = 0;
    if (boosted || s.mode !== 'slide') s.events.push({ type: 'slideStart' });
    this.setMode('slide');
  }

  private updateSlide(dt: number, input: InputFrame): void {
    const s = this.state;
    const v = s.velocity;
    const p = s.position;
    const headroom = this.physics.boxFree(p.x, p.y, p.z, T.standHeight);

    // Jump out of a slide keeps the slide's momentum.
    if (this.jumpBuffer > 0 && headroom) {
      s.height = T.standHeight;
      s.events.push({ type: 'slideEnd' });
      this.startJump();
      this.updateAir(dt, input);
      return;
    }

    this.slideSpeed = Math.max(0, this.slideSpeed - T.slideFriction * dt);
    const wantsEnd = !input.slideHeld || this.slideSpeed < T.slideEndSpeed || s.modeTime > T.slideMaxTime;
    let creeping = false;

    if (wantsEnd) {
      if (headroom) {
        s.height = T.standHeight;
        s.events.push({ type: 'slideEnd' });
        this.setMode('ground');
        this.updateGround(dt, input);
        return;
      }
      // No room to stand (still under a duct): stay low and keep moving so the
      // player always comes out the other side.
      creeping = true;
      if (this.slideSpeed < CREEP_SPEED) this.slideSpeed = CREEP_SPEED;
    }

    if (creeping && this.hasWish) {
      // While creeping the player may turn freely toward the input direction.
      this.steerSlideToward(this.wishX, this.wishZ, 5 * dt);
    } else if (input.moveX !== 0) {
      // Limited carving: rotate the slide direction (positive moveX = turn right).
      const a = -input.moveX * T.slideSteer * dt;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const x = this.slideDirX * c + this.slideDirZ * sn;
      const z = this.slideDirZ * c - this.slideDirX * sn;
      this.slideDirX = x;
      this.slideDirZ = z;
    }

    const wanted = this.slideSpeed;
    v.x = this.slideDirX * wanted;
    v.z = this.slideDirZ * wanted;
    v.y = 0;
    this.physics.move(p, v, s.height, dt, true, T.stepHeight);

    // Read back what collision left of the velocity (walls deflect or stop a slide).
    const actual = Math.sqrt(v.x * v.x + v.z * v.z);
    this.slideSpeed = actual;
    if (actual > 0.2) {
      this.slideDirX = v.x / actual;
      this.slideDirZ = v.z / actual;
    }
    if (creeping) {
      if (actual < wanted * 0.4) {
        // Blocked while crouched under something: turn around rather than get stuck.
        this.slideBlockedTime += dt;
        if (this.slideBlockedTime > 0.2 && !this.hasWish) {
          this.slideDirX = -this.slideDirX;
          this.slideDirZ = -this.slideDirZ;
          this.slideBlockedTime = 0;
        }
      } else {
        this.slideBlockedTime = 0;
      }
    }

    if (!this.physics.onGround) {
      // Slid off an edge. The collider stays low until there is room to stand.
      s.events.push({ type: 'slideEnd' });
      this.setMode('air');
      this.coyote = T.coyoteTime;
      this.jumping = false;
    }
  }

  private steerSlideToward(tx: number, tz: number, maxAngle: number): void {
    const cur = Math.atan2(this.slideDirX, this.slideDirZ);
    let diff = Math.atan2(tx, tz) - cur;
    if (diff > Math.PI) diff -= Math.PI * 2;
    else if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > maxAngle) diff = maxAngle;
    else if (diff < -maxAngle) diff = -maxAngle;
    const a = cur + diff;
    this.slideDirX = Math.sin(a);
    this.slideDirZ = Math.cos(a);
  }

  // ---------------------------------------------------------------- wall run

  private startWallRun(): void {
    const s = this.state;
    const v = s.velocity;
    const w = this.wall;
    const src = this.wallProbe;
    w.collider = src.collider;
    w.nx = src.nx; w.nz = src.nz; w.plane = src.plane;
    w.tx = src.tx; w.tz = src.tz;
    w.side = src.side;
    w.speed = src.speed;

    // Velocity is projected onto the wall; vertical speed is lifted to a small
    // hop (and capped) so every run follows the same shallow arc.
    this.wallSpeed = w.speed;
    v.x = w.tx * this.wallSpeed;
    v.z = w.tz * this.wallSpeed;
    if (v.y < T.wallRunEntryUpBoost) v.y = T.wallRunEntryUpBoost;
    else if (v.y > T.wallRunEntryUpBoost + 0.5) v.y = T.wallRunEntryUpBoost + 0.5;

    this.jumping = false;
    this.coyote = 0;
    this.stepDistance = 0;
    s.wallSide = w.side;
    s.sprinting = true;
    s.events.push({ type: 'wallRunStart', side: w.side });
    this.setMode('wallrun');
  }

  private endWallRun(): void {
    const s = this.state;
    // The wall just used stays locked until the next touchdown; other walls
    // can be grabbed after a short cooldown (wall-to-wall chains).
    this.parkour.lockWall(this.wall);
    this.wallCooldown = T.wallRunCooldown;
    s.wallSide = 0;
    s.events.push({ type: 'wallRunEnd' });
    this.setMode('air');
  }

  private updateWallRun(dt: number, input: InputFrame): void {
    const s = this.state;
    const v = s.velocity;
    const p = s.position;
    const w = this.wall;

    if (this.jumpBuffer > 0) {
      // Wall jump: kick away along the wall normal, keep the speed along the wall.
      v.x = w.tx * this.wallSpeed + w.nx * T.wallJumpOut;
      v.z = w.tz * this.wallSpeed + w.nz * T.wallJumpOut;
      v.y = T.wallJumpUp;
      this.jumpBuffer = 0;
      s.events.push({ type: 'wallJump' });
      this.endWallRun();
      this.jumping = true;
      this.updateAir(dt, input);
      return;
    }

    if (s.modeTime >= T.wallRunMaxTime || input.slideHeld || !this.parkour.continueWall(p, w)) {
      // Out of time, dropped on purpose, or the wall ended: fall away from it.
      v.x = w.tx * this.wallSpeed + w.nx * 1.0;
      v.z = w.tz * this.wallSpeed + w.nz * 1.0;
      this.endWallRun();
      this.updateAir(dt, input);
      return;
    }

    // Speed along the wall is pulled toward wallRunSpeed (quickly up, slowly down).
    if (this.wallSpeed < T.wallRunSpeed) {
      this.wallSpeed = Math.min(T.wallRunSpeed, this.wallSpeed + 10 * dt);
    } else {
      this.wallSpeed = Math.max(T.wallRunSpeed, this.wallSpeed - 3 * dt);
    }

    v.y -= T.wallRunGravity * dt;
    if (v.y < -8) v.y = -8;
    // Tangential travel plus a small push into the wall keeps the body stuck to it.
    v.x = w.tx * this.wallSpeed - w.nx * WALL_STICK_SPEED;
    v.z = w.tz * this.wallSpeed - w.nz * WALL_STICK_SPEED;

    this.physics.move(p, v, s.height, dt, false, 0);

    const along = v.x * w.tx + v.z * w.tz;
    v.x = w.tx * along;
    v.z = w.tz * along;

    if (this.physics.onGround) {
      s.wallSide = 0;
      s.events.push({ type: 'wallRunEnd' });
      this.land(input);
      return;
    }
    if (along < T.wallRunMinSpeed * 0.5) {
      // Ran into something.
      this.wallSpeed = Math.max(0, along);
      this.endWallRun();
      return;
    }
    this.wallSpeed = along;

    this.stepDistance += along * dt;
    if (this.stepDistance >= STRIDE_WALL) {
      this.stepDistance -= STRIDE_WALL;
      s.events.push({ type: 'footstep', sprint: true });
    }
  }

  // ---------------------------------------------------------- vault / mantle

  /** Plan and, if possible, start a vault or mantle in direction (dx, dz). */
  private tryAction(
    dx: number, dz: number, reach: number, maxH: number,
    minFacing: number, vaultGapMax: number, allowMantle: boolean,
  ): boolean {
    const s = this.state;
    if (!this.parkour.plan(s.position, s.height, dx, dz, reach, maxH, minFacing, vaultGapMax, allowMantle, this.action)) {
      return false;
    }
    const v = s.velocity;
    const a = this.action;
    const entrySpeed = Math.sqrt(v.x * v.x + v.z * v.z);

    if (a.kind === 'vault') {
      // The vault is never slower than the run that led into it, and the
      // player leaves it with at least the speed they entered with.
      a.exitSpeed = Math.max(entrySpeed, T.walkSpeed);
      a.duration = Math.min(T.vaultTime, Math.max(0.2, a.dist / a.exitSpeed));
      s.height = VAULT_BODY_HEIGHT;
      v.set(a.dirX * a.exitSpeed, 0, a.dirZ * a.exitSpeed);
      s.events.push({ type: 'vault' });
      this.setMode('vault');
    } else {
      s.height = T.standHeight;
      s.sprinting = false;
      v.set(0, 0, 0);
      s.events.push({ type: 'mantle' });
      this.setMode('mantle');
    }
    this.jumping = false;
    this.coyote = 0;
    s.wallSide = 0;
    return true;
  }

  /** Kinematic move along the planned curve; collision is not consulted (the plan was validated). */
  private updateAction(): void {
    const s = this.state;
    const a = this.action;
    const t = s.modeTime / a.duration;
    this.parkour.sample(a, t, s.position);
    if (t < 1) return;

    s.height = T.standHeight;
    s.velocity.set(a.dirX * a.exitSpeed, 0, a.dirZ * a.exitSpeed);
    this.landingTimer = T.landingFrictionTime;
    this.stepDistance = 0;
    if (a.kind === 'mantle') this.parkour.clearWallLocks();
    // 'ground' re-checks the floor on the next step and falls if there is none.
    this.setMode('ground');
  }

  private setMode(mode: MoveMode): void {
    this.state.mode = mode;
    this.state.modeTime = 0;
  }
}
