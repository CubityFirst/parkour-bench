import * as THREE from 'three';
import { PlayerBodyPhysics } from './PlayerPhysics';
import { detectMantle, detectVault, detectWallRun, type ScriptedMove } from './ParkourSystem';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { FirstPersonCamera } from './FirstPersonCamera';
import type { AudioManager } from '../audio/AudioManager';

export type PlayerState = 'ground' | 'air' | 'slide' | 'wallrun' | 'scripted';

export interface Intent {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  slidePressed: boolean;
  slideHeld: boolean;
  interactPressed: boolean;
}

/** Tuning. All values are metres / seconds and are what the level is designed around. */
export const TUNING = {
  gravity: 26,
  walkSpeed: 6.2,
  sprintSpeed: 11.2,
  crouchSpeed: 3.4,
  groundAccel: 75,
  airAccel: 26,
  groundFriction: 9.5,
  slideFriction: 1.55,
  slideSteer: 7,
  jumpVelocity: 9.25,
  jumpCut: 0.46,
  coyoteTime: 0.14,
  jumpBuffer: 0.16,
  standHeight: 1.82,
  slideHeight: 0.95,
  standEye: 1.64,
  slideEye: 0.72,
  slideMinSpeed: 4.3,
  slideExitSpeed: 3.5,
  slideMaxTime: 1.65,
  slideBoost: 1.22,
  slideBoostCap: 14.5,
  wallMinSpeed: 6.6,
  wallMaxTime: 1.55,
  wallJumpUp: 8.6,
  wallJumpOut: 6.3,
  wallStick: 1.6,
  terminalVelocity: -58,
};

/** Maximum horizontal distance a sprint jump covers — used when laying out gaps. */
export const SPRINT_JUMP_RANGE =
  (TUNING.sprintSpeed * 2 * TUNING.jumpVelocity) / TUNING.gravity;

const _f = new THREE.Vector3();
const _r = new THREE.Vector3();
const _wish = new THREE.Vector3();

export class PlayerController {
  readonly body = new PlayerBodyPhysics();
  state: PlayerState = 'air';
  grounded = false;
  wallSide = 0;
  /** Set for one frame when the player lands; read by the camera / audio. */
  landImpact = 0;
  /** Set for one frame when a parkour action starts. */
  lastAction: '' | 'vault' | 'mantle' | 'walljump' | 'wallrun' | 'slide' | 'jump' = '';
  airTime = 0;
  distanceTravelled = 0;

  private world: CollisionWorld;
  private cam: FirstPersonCamera;
  private audio: AudioManager;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpHolding = false;
  private slideTimer = 0;
  private slideCooldown = 0;
  private wallTimer = 0;
  private wallCooldown = 0;
  private wallNormal = new THREE.Vector3();
  private wallTangent = new THREE.Vector3();
  private wallId = -1;
  private lastWallId = -1;
  private scripted: ScriptedMove | null = null;
  private scriptedTime = 0;
  private probeTimer = 0;
  /** Horizontal speed ceiling while airborne, latched when the player leaves the ground. */
  private airSpeedCap = TUNING.sprintSpeed;
  private footstepAccum = 0;

  constructor(world: CollisionWorld, cam: FirstPersonCamera, audio: AudioManager) {
    this.world = world;
    this.cam = cam;
    this.audio = audio;
    this.body.height = TUNING.standHeight;
  }

  get position(): THREE.Vector3 { return this.body.position; }
  get velocity(): THREE.Vector3 { return this.body.velocity; }
  get horizontalSpeed(): number {
    return Math.hypot(this.body.velocity.x, this.body.velocity.z);
  }
  get eyeTarget(): number {
    return this.state === 'slide' ? TUNING.slideEye : TUNING.standEye;
  }
  get isSliding(): boolean { return this.state === 'slide'; }

  respawn(point: THREE.Vector3, yaw: number) {
    this.body.position.copy(point);
    this.body.velocity.set(0, 0, 0);
    this.body.height = TUNING.standHeight;
    this.state = 'air';
    this.grounded = false;
    this.scripted = null;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = 0;
    this.wallId = -1;
    this.lastWallId = -1;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHolding = false;
    this.airTime = 0;
    this.airSpeedCap = TUNING.sprintSpeed;
    this.probeTimer = 0;
    this.cam.reset(yaw);
  }

  /** Fixed-timestep update. `intent` edge flags are consumed on the first substep. */
  update(dt: number, intent: Intent) {
    this.lastAction = '';
    this.landImpact = 0;
    this.slideCooldown -= dt;
    this.wallCooldown -= dt;
    this.probeTimer -= dt;

    if (intent.jumpPressed) { this.jumpBuffer = TUNING.jumpBuffer; this.jumpHolding = true; }
    this.jumpBuffer -= dt;

    const prev = _tmpPrev.copy(this.body.position);

    if (this.scripted) {
      this.updateScripted(dt);
    } else {
      const fwd = this.cam.getForward(_f);
      const right = this.cam.getRight(_r);
      _wish.set(
        right.x * intent.moveX + fwd.x * intent.moveZ,
        0,
        right.z * intent.moveX + fwd.z * intent.moveZ,
      );
      if (_wish.lengthSq() > 1e-6) _wish.normalize();

      if (this.state === 'wallrun') this.updateWallRun(dt, intent, fwd, right);
      else this.updateFree(dt, intent, _wish, fwd, right);
    }

    this.distanceTravelled += Math.hypot(
      this.body.position.x - prev.x,
      this.body.position.z - prev.z,
    );

    // Consume one-shot inputs so repeated fixed steps in one frame don't re-fire them.
    intent.jumpPressed = false;
    intent.slidePressed = false;
    intent.interactPressed = false;

    this.updateFootsteps(dt);
  }

  // ----------------------------------------------------------------- free movement

  private updateFree(dt: number, intent: Intent, wish: THREE.Vector3, fwd: THREE.Vector3, right: THREE.Vector3) {
    const vel = this.body.velocity;
    const sliding = this.state === 'slide';

    // ---- slide lifecycle ----
    if (sliding) {
      this.slideTimer += dt;
      const slow = this.horizontalSpeed < TUNING.slideExitSpeed;
      const expired = this.slideTimer > TUNING.slideMaxTime;
      if (!this.grounded && this.slideTimer > 0.25) this.tryStand();
      else if (slow || expired || !intent.slideHeld) this.tryStand();
    } else if (
      intent.slidePressed && this.grounded &&
      this.horizontalSpeed > TUNING.slideMinSpeed && this.slideCooldown <= 0
    ) {
      this.enterSlide();
    }

    // When the slide is over but a low ceiling blocks standing up, the player keeps
    // the small collision box and crouch-walks out instead of getting stuck.
    const forcedCrouch =
      this.state === 'slide' &&
      (this.slideTimer > TUNING.slideMaxTime || !intent.slideHeld ||
        this.horizontalSpeed < TUNING.slideExitSpeed);
    const nowSliding = this.state === 'slide' && !forcedCrouch;
    const crouched = this.body.height < TUNING.standHeight - 0.1 && !nowSliding;

    // ---- friction ----
    if (this.grounded) {
      const speed = this.horizontalSpeed;
      let friction: number;
      if (nowSliding) friction = TUNING.slideFriction;
      else if (wish.lengthSq() > 0) friction = TUNING.groundFriction * 0.6;
      else friction = TUNING.groundFriction;

      if (speed > 0.01) {
        const drop = Math.max(speed, 4) * friction * dt;
        const scale = Math.max(0, speed - drop) / speed;
        vel.x *= scale;
        vel.z *= scale;
      }
    }

    // ---- acceleration ----
    if (wish.lengthSq() > 0) {
      if (nowSliding) {
        // Gentle steering while sliding: redirect without adding speed.
        this.accelerate(wish, this.horizontalSpeed, TUNING.slideSteer, dt);
      } else if (this.grounded) {
        const target = crouched
          ? TUNING.crouchSpeed
          : intent.sprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
        this.accelerate(wish, target, TUNING.groundAccel, dt);
      } else {
        // Air control redirects momentum but can never create it: the horizontal speed
        // is capped at whatever the player left the ground with. Without this clamp,
        // steering mid-air compounds into unbounded speed (classic air-strafe exploit).
        this.accelerate(wish, this.airSpeedCap, TUNING.airAccel, dt);
        const hs = this.horizontalSpeed;
        if (hs > this.airSpeedCap) {
          const scale = this.airSpeedCap / hs;
          vel.x *= scale;
          vel.z *= scale;
        }
      }
    }

    // ---- gravity ----
    vel.y -= TUNING.gravity * dt;
    if (vel.y < TUNING.terminalVelocity) vel.y = TUNING.terminalVelocity;

    // ---- variable jump height ----
    if (this.jumpHolding && !intent.jumpHeld) {
      if (vel.y > 0) vel.y *= TUNING.jumpCut;
      this.jumpHolding = false;
    }

    // ---- jump ----
    // Jumping out of a slide keeps all of the slide's momentum — but only when the
    // player actually has room to stand up.
    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
      if (this.state === 'slide') {
        if (this.tryStand()) this.doJump();
      } else {
        this.doJump();
      }
    }

    // ---- parkour probes (throttled; they are the only non-trivial queries) ----
    if (this.probeTimer <= 0) {
      this.probeTimer = 1 / 60;   // fast enough not to miss a narrow ledge-grab window
      this.tryParkour(intent, fwd, right, wish);
    } else if (intent.interactPressed) {
      this.tryParkour(intent, fwd, right, wish);
    }

    // A probe may have started a wall run or a vault this step — those own the player
    // from here, so the normal air/ground integrate must not run (or it would instantly
    // overwrite the new state).
    if (this.scripted || this.state === 'wallrun') return;

    // ---- integrate ----
    const res = this.body.move(this.world, dt, this.grounded || this.body.velocity.y <= 0);

    if (res.grounded) {
      if (!this.grounded) {
        this.landImpact = res.landingImpact;
        this.cam.onLand(res.landingImpact);
        this.audio.land(Math.min(1, -res.landingImpact / 18));
        this.airTime = 0;
      }
      this.grounded = true;
      this.coyote = TUNING.coyoteTime;
      this.lastWallId = -1;
      if (this.state === 'air') this.state = 'ground';
    } else {
      if (this.grounded) {
        this.coyote = TUNING.coyoteTime;
        this.latchAirSpeed();
      }
      this.grounded = false;
      this.coyote -= dt;
      this.airTime += dt;
      if (this.state === 'ground') this.state = 'air';
    }
    this.wallSide = 0;
  }

  /** Quake-style directional acceleration: preserves momentum, feels athletic. */
  private accelerate(dir: THREE.Vector3, targetSpeed: number, accel: number, dt: number) {
    const vel = this.body.velocity;
    const current = vel.x * dir.x + vel.z * dir.z;
    const add = targetSpeed - current;
    if (add <= 0) return;
    const amount = Math.min(accel * dt * Math.max(targetSpeed, 1), add);
    vel.x += dir.x * amount;
    vel.z += dir.z * amount;
  }

  /** Remembers the speed the player left the ground with; see the air-control clamp. */
  private latchAirSpeed() {
    this.airSpeedCap = Math.max(TUNING.sprintSpeed, this.horizontalSpeed);
  }

  private doJump() {
    const vel = this.body.velocity;
    this.latchAirSpeed();
    vel.y = TUNING.jumpVelocity;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.grounded = false;
    this.state = 'air';
    this.lastAction = 'jump';
    this.audio.jump();
  }

  private enterSlide() {
    const vel = this.body.velocity;
    const speed = this.horizontalSpeed;
    const boosted = Math.min(speed * TUNING.slideBoost, TUNING.slideBoostCap);
    const scale = boosted / Math.max(speed, 0.001);
    vel.x *= scale;
    vel.z *= scale;
    this.body.height = TUNING.slideHeight;
    this.state = 'slide';
    this.slideTimer = 0;
    this.lastAction = 'slide';
    this.audio.slideStart();
  }

  /** Returns to standing when there is headroom. Keeps crouching under low ceilings. */
  private tryStand(force = false): boolean {
    if (!force && !this.body.hasRoom(this.world, TUNING.standHeight)) return false;
    this.body.height = TUNING.standHeight;
    this.state = this.grounded ? 'ground' : 'air';
    this.slideCooldown = 0.18;
    this.audio.slideStop();
    return true;
  }

  // ----------------------------------------------------------------- parkour

  private tryParkour(intent: Intent, fwd: THREE.Vector3, right: THREE.Vector3, wish: THREE.Vector3) {
    const movingForward = wish.x * fwd.x + wish.z * fwd.z > 0.25;
    const speed = this.horizontalSpeed;

    // --- wall run attach ---
    if (
      !this.grounded && this.state === 'air' &&
      this.wallCooldown <= 0 && this.body.velocity.y < 7.5 &&
      this.body.velocity.y > -9.5   // cannot catch a wall while plummeting
    ) {
      const cand = detectWallRun(
        this.world, this.body.position, this.body.radius,
        this.body.velocity, fwd, right, TUNING.wallMinSpeed,
      );
      if (cand && cand.collider.id !== this.lastWallId) {
        this.state = 'wallrun';
        this.wallTimer = 0;
        this.wallNormal.copy(cand.normal);
        this.wallTangent.copy(cand.tangent);
        this.wallSide = cand.side;
        this.wallId = cand.collider.id;
        this.lastAction = 'wallrun';
        this.audio.wallRun();
        // A gentle approach gets a small upward kick; a fast fall is only damped, so
        // a wall can never be used to cancel a long drop.
        if (this.body.velocity.y < 1.4) {
          this.body.velocity.y =
            this.body.velocity.y > -2.5 ? 1.4 : this.body.velocity.y * 0.35;
        }
        return;
      }
    }

    // --- vault (E, or automatically when sprinting into a low obstacle) ---
    if ((intent.interactPressed || (this.grounded && speed > 5.4 && movingForward)) && this.state !== 'slide') {
      const plan = detectVault(
        this.world, this.body.position, fwd,
        this.body.radius, TUNING.standHeight, speed,
      );
      if (plan) { this.startScripted(plan, fwd); return; }
    }

    // --- ledge recovery ---
    // Works both in the air (a jump that fell short) and on the ground (running into a
    // waist-high ledge). The detector itself is strict — the ledge has to be directly
    // ahead with standing room on top — so making it automatic never fires by accident.
    if (
      (movingForward || intent.interactPressed) &&
      this.body.velocity.y < 2.2 && this.state !== 'slide'
    ) {
      const plan = detectMantle(
        this.world, this.body.position, fwd,
        this.body.radius, TUNING.standHeight, speed,
      );
      if (plan) { this.startScripted(plan, fwd); return; }
    }
  }

  private startScripted(plan: ScriptedMove, fwd: THREE.Vector3) {
    this.scripted = plan;
    this.scriptedTime = 0;
    this.state = 'scripted';
    this.scriptedDir.set(fwd.x, 0, fwd.z).normalize();
    this.body.velocity.set(0, 0, 0);
    this.body.height = TUNING.standHeight;
    this.wallSide = 0;
    this.lastAction = plan.kind;
    this.cam.onVault();
    if (plan.kind === 'vault') this.audio.vault(); else this.audio.mantle();
  }
  private scriptedDir = new THREE.Vector3();

  private updateScripted(dt: number) {
    const plan = this.scripted!;
    this.scriptedTime += dt;
    const t = Math.min(1, this.scriptedTime / plan.duration);
    // Quadratic Bézier through the apex: smooth arc over the obstacle.
    const s = t * t * (3 - 2 * t);
    const inv = 1 - s;
    const p = this.body.position;
    p.x = inv * inv * plan.start.x + 2 * inv * s * plan.apex.x + s * s * plan.end.x;
    p.y = inv * inv * plan.start.y + 2 * inv * s * plan.apex.y + s * s * plan.end.y;
    p.z = inv * inv * plan.start.z + 2 * inv * s * plan.apex.z + s * s * plan.end.z;

    if (t >= 1) {
      this.scripted = null;
      this.body.velocity.set(
        this.scriptedDir.x * plan.exitSpeed,
        plan.kind === 'vault' ? -0.5 : 0,
        this.scriptedDir.z * plan.exitSpeed,
      );
      this.state = 'air';
      this.grounded = false;
      this.coyote = TUNING.coyoteTime;
      this.latchAirSpeed();
    }
  }

  // ----------------------------------------------------------------- wall running

  private updateWallRun(dt: number, intent: Intent, fwd: THREE.Vector3, right: THREE.Vector3) {
    const vel = this.body.velocity;
    this.wallTimer += dt;

    // Re-probe to confirm the wall is still there and still the same surface.
    const hit = this.world.findWall(
      this.body.position.x, this.body.position.y, this.body.position.z,
      this.body.radius, 0.45, 1.55, 0.62, true,
    );
    const lost = !hit || hit.collider.id !== this.wallId;

    const tangentSpeed = vel.x * this.wallTangent.x + vel.z * this.wallTangent.z;
    const tooSlow = tangentSpeed < 4.6;
    const expired = this.wallTimer > TUNING.wallMaxTime;
    const lookedAway = fwd.x * this.wallTangent.x + fwd.z * this.wallTangent.z < -0.15;

    // Jump off the wall.
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      const speed = Math.max(tangentSpeed, 7.5);
      vel.x = this.wallTangent.x * speed * 0.86 + this.wallNormal.x * TUNING.wallJumpOut;
      vel.z = this.wallTangent.z * speed * 0.86 + this.wallNormal.z * TUNING.wallJumpOut;
      vel.y = TUNING.wallJumpUp;
      this.latchAirSpeed();
      this.detachWall(0.22);
      this.lastAction = 'walljump';
      this.jumpHolding = true;
      this.audio.wallJump();
      return;
    }

    if (lost || tooSlow || expired || lookedAway || intent.slidePressed) {
      this.detachWall(0.12);
      return;
    }

    // Keep the player glued to the wall and moving along it.
    const keep = Math.max(tangentSpeed, 6.2);
    vel.x = this.wallTangent.x * keep - this.wallNormal.x * TUNING.wallStick;
    vel.z = this.wallTangent.z * keep - this.wallNormal.z * TUNING.wallStick;

    // Gravity ramps back in so wall runs always end in a controlled arc.
    const g = TUNING.gravity * THREE.MathUtils.lerp(0.18, 0.85, this.wallTimer / TUNING.wallMaxTime);
    vel.y -= g * dt;
    if (vel.y < -7) vel.y = -7;

    this.wallSide = hit && right.x * hit.normal.x + right.z * hit.normal.z > 0 ? -1 : 1;

    const res = this.body.move(this.world, dt, false);
    if (res.grounded) {
      this.detachWall(0.1);
      this.grounded = true;
      this.state = 'ground';
      this.coyote = TUNING.coyoteTime;
      this.lastWallId = -1;
    }
  }

  private detachWall(cooldown: number) {
    this.latchAirSpeed();
    this.lastWallId = this.wallId;
    this.wallId = -1;
    this.wallCooldown = cooldown;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.state = 'air';
    this.grounded = false;
    this.audio.wallRunStop();
  }

  // ----------------------------------------------------------------- footsteps

  private updateFootsteps(dt: number) {
    if (this.state === 'slide') { this.audio.slideUpdate(this.horizontalSpeed); return; }
    if (!this.grounded) { this.footstepAccum = 1.2; return; }
    const speed = this.horizontalSpeed;
    if (speed < 1.2) return;
    this.footstepAccum += speed * dt;
    const stride = 2.1;
    if (this.footstepAccum > stride) {
      this.footstepAccum = 0;
      this.audio.footstep(Math.min(1, speed / TUNING.sprintSpeed));
    }
  }
}

const _tmpPrev = new THREE.Vector3();
