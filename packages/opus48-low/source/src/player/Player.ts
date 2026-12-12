import * as THREE from "three";
import { CollisionWorld } from "../world/CollisionWorld";
import { Input } from "./Input";

export interface PlayerEvents {
  jump(): void;
  land(impact: number): void;
  slideStart(): void;
  wallRun(): void;
  vault(): void;
  footstep(): void;
  wind(speed: number): void;
}

type State = "ground" | "air" | "slide" | "wallrun";

const R = 0.35;
const STAND_H = 1.75;
const SLIDE_H = 0.95;
const EYE = 0.2; // eye below top of head

// Movement tuning
const GRAVITY = 24;
const WALK = 6.2;
const SPRINT = 10.6;
const GROUND_ACCEL = 70;
const GROUND_FRICTION = 11;
const AIR_ACCEL = 22;
const AIR_CONTROL = 0.55;
const JUMP_VEL = 8.8;
const JUMP_CUT = 0.45; // velocity multiplier when jump released early
const COYOTE = 0.12;
const JUMP_BUFFER = 0.12;
const SLIDE_BOOST = 3.0;
const SLIDE_MIN = 4.0;
const SLIDE_FRICTION = 3.2;
const WALLRUN_MAXT = 1.15;
const WALLRUN_GRAV = 4.2;
const WALLRUN_MINSPEED = 6.5;
const WALLRUN_STICK = 6;
const WALL_JUMP_OUT = 7.5;
const WALL_JUMP_UP = 7.8;

export class Player {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = -Math.PI / 2;
  pitch = 0;
  state: State = "air";
  height = STAND_H;
  grounded = false;
  reduceMotion = false;
  sensitivity = 1.0;

  private coyote = 0;
  private buffer = 0;
  private wallTime = 0;
  private wallNormal = new THREE.Vector3();
  private wallSide = 1;
  private jumpWasHeld = false;
  private lastGroundedY = 0;
  private fallStartY = 0;

  // camera effect state (smoothed)
  private bob = 0;
  private camRoll = 0;
  private camDip = 0; // landing dip
  private vaultAnim = 0;
  private fov = 75;
  private stepDist = 0;

  // body (hands) group
  readonly body = new THREE.Group();
  private handL!: THREE.Mesh;
  private handR!: THREE.Mesh;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private world: CollisionWorld,
    private input: Input,
    private events: PlayerEvents
  ) {
    this.buildHands();
  }

  private buildHands() {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf0f1f3, roughness: 0.9 });
    const geo = new THREE.BoxGeometry(0.12, 0.12, 0.42);
    this.handL = new THREE.Mesh(geo, mat);
    this.handR = new THREE.Mesh(geo, mat);
    this.handL.position.set(-0.28, -0.26, -0.5);
    this.handR.position.set(0.28, -0.26, -0.5);
    this.handL.rotation.x = 0.2;
    this.handR.rotation.x = 0.2;
    this.body.add(this.handL, this.handR);
    this.body.renderOrder = 999;
  }

  respawn(pos: THREE.Vector3, yaw: number) {
    this.pos.copy(pos);
    this.pos.y += 0.05;
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.state = "air";
    this.height = STAND_H;
    this.wallTime = 0;
    this.camRoll = 0;
    this.camDip = 0;
    this.bob = 0;
    this.fov = 75;
  }

  private horizForward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }
  private horizRight(): THREE.Vector3 {
    const f = this.horizForward();
    return new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  }

  get speed() {
    return Math.hypot(this.vel.x, this.vel.z);
  }
  get stateLabel() {
    if (this.state === "slide") return "SLIDE";
    if (this.state === "wallrun") return "WALL RUN";
    return this.grounded ? "RUN" : "AIR";
  }

  private look() {
    const d = this.input.consumeMouse();
    const s = 0.0022 * this.sensitivity;
    this.yaw -= d.x * s;
    this.pitch -= d.y * s;
    const lim = Math.PI / 2 - 0.05;
    this.pitch = Math.max(-lim, Math.min(lim, this.pitch));
  }

  /** Fixed-timestep update. */
  update(dt: number) {
    this.look();

    const inp = this.input;
    const wishDir = new THREE.Vector3();
    const f = this.horizForward();
    const r = this.horizRight();
    if (inp.forward) wishDir.add(f);
    if (inp.back) wishDir.sub(f);
    if (inp.right) wishDir.add(r);
    if (inp.left) wishDir.sub(r);
    const wishing = wishDir.lengthSq() > 0.0001;
    if (wishing) wishDir.normalize();

    // timers
    this.coyote -= dt;
    this.buffer -= dt;
    if (inp.jumpQueued) {
      this.buffer = JUMP_BUFFER;
      inp.jumpQueued = false;
    }

    // State machine
    if (this.state === "wallrun") {
      this.updateWallRun(dt, wishDir, wishing);
    } else if (this.state === "slide") {
      this.updateSlide(dt, wishDir);
    } else {
      this.updateWalkAir(dt, wishDir, wishing);
    }

    // Integrate + collide
    const res = this.world.move(this.pos, this.vel, R, this.height, dt);

    const wasGrounded = this.grounded;
    this.grounded = res.grounded;
    if (res.hitCeiling && this.vel.y > 0) this.vel.y = 0;

    // Landing
    if (this.grounded && !wasGrounded && this.state === "air") {
      const impact = Math.max(0, this.fallStartY - this.pos.y);
      this.state = "ground";
      this.camDip = Math.min(0.28, impact * 0.03 + 0.05);
      this.events.land(impact);
    }
    if (this.grounded) {
      this.coyote = COYOTE;
      this.lastGroundedY = this.pos.y;
      if (this.state === "air") this.state = "ground";
    } else {
      if (this.state === "ground") {
        this.state = "air";
        this.fallStartY = this.pos.y;
      }
      if (this.vel.y > 0) this.fallStartY = this.pos.y; // reset while ascending
    }

    // Jump (buffered) from ground / coyote
    if (this.buffer > 0 && (this.grounded || this.coyote > 0) && this.state !== "wallrun") {
      this.doJump();
    }
    // variable jump height
    if (!inp.jumpHeld && this.jumpWasHeld && this.vel.y > 0) {
      this.vel.y *= JUMP_CUT;
    }
    this.jumpWasHeld = inp.jumpHeld;

    // Slide enter
    if (inp.crouch && this.grounded && this.state === "ground" && this.speed > SPRINT * 0.55) {
      this.enterSlide();
    }
    // Vault / mantle
    if (inp.vaultQueued) {
      inp.vaultQueued = false;
      this.tryVault();
    }
    // automatic ledge mantle when hugging a ledge while falling
    if (!this.grounded && this.state === "air" && this.vel.y < 1) this.tryMantle();

    // Wall-run entry
    if (this.state === "air" && this.speed > WALLRUN_MINSPEED && this.vel.y < 3.5) {
      this.tryEnterWallRun(f);
    }

    // kill plane handled by Game
    this.updateCamera(dt, wishing);
    this.updateAudio(dt);
  }

  private doJump() {
    this.vel.y = JUMP_VEL;
    this.grounded = false;
    this.coyote = 0;
    this.buffer = 0;
    this.state = "air";
    this.fallStartY = this.pos.y;
    this.events.jump();
  }

  private updateWalkAir(dt: number, wishDir: THREE.Vector3, wishing: boolean) {
    // crouch while slow -> lower height but don't slide
    const crouching = this.input.crouch && this.grounded;
    const targetH = crouching ? SLIDE_H : STAND_H;
    this.adjustHeight(targetH, dt);

    if (!this.grounded) this.vel.y -= GRAVITY * dt;

    const maxSpeed = this.input.sprint && !crouching ? SPRINT : WALK;
    const horiz = new THREE.Vector3(this.vel.x, 0, this.vel.z);

    if (this.grounded) {
      // friction
      const sp = horiz.length();
      if (sp > 0) {
        const drop = sp * GROUND_FRICTION * dt;
        const ns = Math.max(0, sp - drop);
        horiz.multiplyScalar(sp > 0 ? ns / sp : 0);
      }
      if (wishing) {
        const current = horiz.dot(wishDir);
        const add = Math.min(GROUND_ACCEL * dt, Math.max(0, maxSpeed - current));
        horiz.add(wishDir.clone().multiplyScalar(add));
      }
    } else {
      // air control: accelerate but limited
      if (wishing) {
        const current = horiz.dot(wishDir);
        const add = Math.min(AIR_ACCEL * dt * AIR_CONTROL, Math.max(0, maxSpeed - current));
        horiz.add(wishDir.clone().multiplyScalar(add));
      }
    }
    this.vel.x = horiz.x;
    this.vel.z = horiz.z;
  }

  private enterSlide() {
    this.state = "slide";
    const horiz = new THREE.Vector3(this.vel.x, 0, this.vel.z);
    const sp = horiz.length();
    const dir = sp > 0.1 ? horiz.normalize() : this.horizForward();
    const newSp = Math.max(sp + SLIDE_BOOST, SPRINT);
    this.vel.x = dir.x * newSp;
    this.vel.z = dir.z * newSp;
    this.events.slideStart();
  }

  private updateSlide(dt: number, wishDir: THREE.Vector3) {
    this.adjustHeight(SLIDE_H, dt);
    if (!this.grounded) this.vel.y -= GRAVITY * dt;

    const horiz = new THREE.Vector3(this.vel.x, 0, this.vel.z);
    const sp = horiz.length();
    const drop = SLIDE_FRICTION * dt;
    const ns = Math.max(0, sp - drop);
    if (sp > 0) horiz.multiplyScalar(ns / sp);
    // slight steering
    if (wishDir.lengthSq() > 0) horiz.add(wishDir.clone().multiplyScalar(6 * dt));
    this.vel.x = horiz.x;
    this.vel.z = horiz.z;

    // exit conditions
    const wantUp = !this.input.crouch || ns < SLIDE_MIN;
    if (wantUp && this.canStand()) {
      this.state = this.grounded ? "ground" : "air";
      this.adjustHeight(STAND_H, dt);
    }
    // jump out of slide
    if (this.buffer > 0 && this.grounded) {
      if (this.canStand()) this.height = STAND_H;
      this.doJump();
    }
  }

  private canStand(): boolean {
    const test = this.pos.clone();
    return !this.world.collidesAt(test, R, STAND_H);
  }

  private adjustHeight(target: number, dt: number) {
    const rate = 8 * dt;
    if (Math.abs(this.height - target) < 0.001) {
      this.height = target;
      return;
    }
    this.height += (target - this.height) * Math.min(1, rate);
  }

  // ---------- Wall run ----------
  private tryEnterWallRun(forward: THREE.Vector3) {
    for (const side of [1, -1]) {
      const n = this.world.findWall(this.pos, forward, side, R, this.height);
      if (n) {
        this.state = "wallrun";
        this.wallTime = 0;
        this.wallNormal.copy(n);
        this.wallSide = side;
        if (this.vel.y < 0) this.vel.y *= 0.3;
        this.events.wallRun();
        return;
      }
    }
  }

  private updateWallRun(dt: number, wishDir: THREE.Vector3, wishing: boolean) {
    this.adjustHeight(STAND_H, dt);
    this.wallTime += dt;
    const forward = this.horizForward();

    // confirm wall still present
    const n = this.world.findWall(this.pos, forward, this.wallSide, R, this.height);
    if (!n || this.wallTime > WALLRUN_MAXT || !wishing) {
      this.exitWallRun(false);
      return;
    }
    this.wallNormal.copy(n);

    // direction along wall = forward projected onto wall plane
    const along = forward.clone().sub(this.wallNormal.clone().multiplyScalar(forward.dot(this.wallNormal)));
    along.y = 0;
    along.normalize();
    const sp = Math.max(this.speed, WALLRUN_MINSPEED);
    this.vel.x = along.x * sp;
    this.vel.z = along.z * sp;
    // stick to wall
    this.vel.x -= this.wallNormal.x * WALLRUN_STICK * dt;
    this.vel.z -= this.wallNormal.z * WALLRUN_STICK * dt;

    // reduced gravity
    this.vel.y -= WALLRUN_GRAV * dt;
    if (this.vel.y < -4) this.vel.y = -4;

    // wall jump
    if (this.buffer > 0) {
      this.vel.x = this.wallNormal.x * WALL_JUMP_OUT + along.x * sp * 0.7;
      this.vel.z = this.wallNormal.z * WALL_JUMP_OUT + along.z * sp * 0.7;
      this.vel.y = WALL_JUMP_UP;
      this.buffer = 0;
      this.exitWallRun(true);
      this.events.jump();
    }
  }

  private exitWallRun(jumped: boolean) {
    this.state = "air";
    this.wallTime = 0;
    if (!jumped) this.fallStartY = this.pos.y;
  }

  // ---------- Vault ----------
  private tryVault() {
    const forward = this.horizForward();
    const ahead = this.pos.clone().add(forward.clone().multiplyScalar(R + 0.6));
    // find an obstacle to vault: something solid ahead with a top between knee and chest
    const probeLow = ahead.clone();
    probeLow.y = this.pos.y + 0.2;
    // Only vault if blocked ahead at low height but clear above
    const blockedLow = this.world.collidesAt(ahead.clone().setY(this.pos.y + 0.2), R, 0.6);
    const topCandidate = this.pos.y + 1.3;
    const clearAbove = !this.world.collidesAt(ahead.clone().setY(topCandidate), R, STAND_H - 0.2);
    const landing = ahead.clone().add(forward.clone().multiplyScalar(0.9));
    if (blockedLow && clearAbove) {
      // move player over
      landing.y = this.pos.y + 0.0;
      // find landing surface height
      const g = this.world.groundBelow(landing.clone().setY(this.pos.y + 1.6), R, 2.2);
      this.pos.x = landing.x;
      this.pos.z = landing.z;
      if (g !== null) this.pos.y = g + 0.02;
      // preserve momentum
      const sp = Math.max(this.speed, WALK);
      this.vel.x = forward.x * sp;
      this.vel.z = forward.z * sp;
      this.vaultAnim = 1;
      this.events.vault();
    }
  }

  // ---------- Mantle / ledge recovery ----------
  private tryMantle() {
    const forward = this.horizForward();
    const front = this.pos.clone().add(forward.clone().multiplyScalar(R + 0.25));
    // ledge top should be between feet and chest
    for (let dyTop = 0.4; dyTop <= 1.6; dyTop += 0.2) {
      const checkPos = front.clone().setY(this.pos.y + dyTop);
      const standClear = !this.world.collidesAt(checkPos, R, STAND_H);
      const belowSolid = this.world.collidesAt(front.clone().setY(this.pos.y + dyTop - 0.25), R, 0.2);
      if (standClear && belowSolid && this.speed > 2.5) {
        // snap up onto ledge
        const g = this.world.groundBelow(checkPos.clone().setY(this.pos.y + dyTop + 0.2), R, 0.5);
        if (g !== null && g > this.pos.y + 0.1) {
          this.pos.x = front.x;
          this.pos.z = front.z;
          this.pos.y = g + 0.02;
          this.vel.y = 2.5;
          this.vaultAnim = 0.8;
          this.grounded = false;
          return;
        }
      }
    }
  }

  // ---------- Camera ----------
  private updateCamera(dt: number, moving: boolean) {
    const cam = this.camera;

    // head bob
    const sp = this.speed;
    if (this.grounded && moving && this.state !== "slide") {
      this.bob += dt * (6 + sp * 0.8);
    }
    const bobAmt = this.reduceMotion ? 0 : Math.min(sp / SPRINT, 1) * 0.06;
    const bobY = Math.sin(this.bob * 2) * bobAmt;
    const bobX = Math.cos(this.bob) * bobAmt * 0.5;

    // landing dip decay
    this.camDip *= Math.max(0, 1 - dt * 7);
    this.vaultAnim *= Math.max(0, 1 - dt * 5);

    // fov from speed
    const targetFov = 75 + Math.min(sp / SPRINT, 1.3) * 12;
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 6);
    cam.fov = this.fov;
    cam.updateProjectionMatrix();

    // roll: strafe + wall tilt
    let targetRoll = 0;
    if (!this.reduceMotion) {
      const r = this.horizRight();
      const strafeDot = this.vel.x * r.x + this.vel.z * r.z;
      targetRoll = -strafeDot * 0.012;
      if (this.state === "wallrun") targetRoll = this.wallSide * 0.22;
    }
    this.camRoll += (targetRoll - this.camRoll) * Math.min(1, dt * 8);

    // position eye
    const eyeY = this.pos.y + this.height - EYE - this.camDip + (this.reduceMotion ? 0 : bobY) - this.vaultAnim * 0.25;
    cam.position.set(
      this.pos.x + (this.reduceMotion ? 0 : bobX * (this.horizRight().x)),
      eyeY,
      this.pos.z + (this.reduceMotion ? 0 : bobX * (this.horizRight().z))
    );
    cam.rotation.order = "YXZ";
    cam.rotation.set(this.pitch - this.vaultAnim * 0.3, this.yaw, this.camRoll);

    // attach hands to camera
    this.body.position.copy(cam.position);
    this.body.rotation.copy(cam.rotation);
    const sway = Math.sin(this.bob) * 0.03 * (this.reduceMotion ? 0 : 1);
    this.handL.position.set(-0.28, -0.26 + sway, -0.5);
    this.handR.position.set(0.28, -0.26 - sway, -0.5);
  }

  private updateAudio(dt: number) {
    // footsteps based on distance travelled on ground
    if (this.grounded && this.state !== "slide") {
      this.stepDist += this.speed * dt;
      if (this.stepDist > 2.2) {
        this.stepDist = 0;
        if (this.speed > 1.5) this.events.footstep();
      }
    }
    this.events.wind(this.speed);
  }
}
