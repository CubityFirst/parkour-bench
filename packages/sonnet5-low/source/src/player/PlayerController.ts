import * as THREE from 'three';
import { CollisionWorld, WorldBox } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { Settings } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export interface ControllerEvents {
  onCheckpoint?: (box: WorldBox) => void;
  onFinish?: () => void;
  onRespawn?: () => void;
}

const WALK_SPEED = 6.5;
const SPRINT_SPEED = 11.0;
const GROUND_ACCEL = 55;
const AIR_ACCEL = 18;
const GROUND_FRICTION = 9;
const GRAVITY = 30;
const JUMP_SPEED = 9.6;
const JUMP_CUT_MULT = 0.45;
const COYOTE_TIME = 0.14;
const JUMP_BUFFER = 0.14;
const SLIDE_MIN_SPEED = 3.5;
const SLIDE_BOOST = 1.08;
const SLIDE_FRICTION = 2.6;
const WALLRUN_SPEED = 10.5;
const WALLRUN_GRAVITY = 4.0;
const WALLRUN_MAX_TIME = 1.6;
const WALLRUN_MIN_SPEED = 4.5;
const VAULT_DURATION = 0.32;
const MANTLE_DURATION = 0.38;

export class PlayerController {
  physics = new PlayerPhysics();
  camera: FirstPersonCamera;
  armsGroup = new THREE.Group();

  private state: MoveState = 'air';
  private wishDir = new THREE.Vector2(); // x = right, y = forward, in input space
  private sprintHeld = false;
  private jumpHeld = false;
  private jumpQueuedTime = -1;
  private timeSinceGrounded = 0;
  private wasGrounded = false;

  private slideKeyHeld = false;
  private wallRunTime = 0;
  private wallRunSide = 0; // -1 left wall, +1 right wall
  private wallRunBox: WorldBox | null = null;

  private vaultTime = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();

  private mantleTime = 0;
  private mantleStart = new THREE.Vector3();
  private mantleEnd = new THREE.Vector3();

  private sprintArmTime = 0;
  private lastSpeedForLanding = 0;

  events: ControllerEvents = {};

  constructor(aspect: number, private audio: AudioManager, private settings: Settings) {
    this.camera = new FirstPersonCamera(aspect);
    this.buildArms();
  }

  private buildArms() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8a27a, roughness: 0.8 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.9 });

    const makeArm = (sign: number) => {
      const arm = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.38), sleeve);
      upper.position.set(sign * 0.16, -0.18, -0.32);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.14), skin);
      hand.position.set(sign * 0.16, -0.18, -0.52);
      arm.add(upper, hand);
      return arm;
    };

    this.armsGroup.add(makeArm(-1), makeArm(1));
    this.armsGroup.renderOrder = 10;
    // Arms are parented to the camera so they always stay fixed relative
    // to the view and can never obstruct the rest of the scene oddly.
    this.camera.camera.add(this.armsGroup);
  }

  spawn(position: THREE.Vector3, yaw: number) {
    this.physics.position.copy(position);
    this.physics.velocity.set(0, 0, 0);
    this.physics.currentHeight = this.physics.standHeight;
    this.camera.yaw = yaw;
    this.camera.pitch = 0;
    this.state = 'air';
    this.wallRunTime = 0;
    this.timeSinceGrounded = 0;
  }

  setInput(forward: number, right: number, sprint: boolean) {
    this.wishDir.set(right, forward);
    this.sprintHeld = sprint;
  }

  setSlideHeld(held: boolean) {
    this.slideKeyHeld = held;
  }

  requestJump() {
    this.jumpQueuedTime = performance.now() / 1000;
    this.jumpHeld = true;
  }

  releaseJump() {
    this.jumpHeld = false;
    // Variable jump height: cut upward velocity short if the player lets go early.
    if (this.physics.velocity.y > 0 && this.state !== 'wallrun') {
      this.physics.velocity.y *= JUMP_CUT_MULT;
    }
  }

  requestVault(world: CollisionWorld) {
    if (this.state === 'vault' || this.state === 'mantle') return;
    const forward = this.camera.getForward();
    const flatForward = new THREE.Vector3(forward.x, 0, forward.z).normalize();
    const candidate = ParkourSystem.findVaultObstacle(this.physics.position, flatForward, world, this.physics);
    if (candidate) {
      this.state = 'vault';
      this.vaultTime = 0;
      this.vaultStart.copy(this.physics.position);
      this.vaultEnd.copy(this.physics.position)
        .addScaledVector(flatForward, 1.4);
      this.vaultEnd.y = candidate.topY + 0.05;
      this.audio.vault();
      this.camera.triggerVaultKick();
    }
  }

  /** Fixed-timestep physics + parkour state machine update. */
  fixedUpdate(dt: number, world: CollisionWorld) {
    const now = performance.now() / 1000;

    if (this.state === 'vault') {
      this.updateVault(dt, world);
      return;
    }
    if (this.state === 'mantle') {
      this.updateMantle(dt, world);
      return;
    }

    const grounded = this.state === 'ground' || this.state === 'slide';
    if (grounded) this.timeSinceGrounded = 0;
    else this.timeSinceGrounded += dt;

    const forward = this.camera.getForward();
    const right = this.camera.getRight();
    const flatForward = new THREE.Vector3(forward.x, 0, forward.z).normalize();
    const flatRight = new THREE.Vector3(right.x, 0, right.z).normalize();

    const moveDir = new THREE.Vector3()
      .addScaledVector(flatForward, this.wishDir.y)
      .addScaledVector(flatRight, this.wishDir.x);
    if (moveDir.lengthSq() > 1) moveDir.normalize();

    // ---- Wall-run state handling ----
    if (this.state === 'wallrun') {
      this.handleWallRun(dt, world, moveDir);
    } else if (this.state === 'slide') {
      this.handleSlide(dt, world, moveDir);
    } else {
      this.handleGroundOrAir(dt, world, moveDir);
    }

    // ---- Jump (works from ground, coyote window, slide, or buffered) ----
    const canCoyoteJump = this.timeSinceGrounded <= COYOTE_TIME;
    const jumpBuffered = this.jumpQueuedTime > 0 && now - this.jumpQueuedTime <= JUMP_BUFFER;
    if (jumpBuffered && (this.state === 'ground' || this.state === 'slide' || canCoyoteJump) && this.state !== 'wallrun') {
      this.physics.velocity.y = JUMP_SPEED;
      this.jumpQueuedTime = -1;
      this.timeSinceGrounded = COYOTE_TIME + 1;
      if (this.state === 'slide') this.standUpIfPossible(world, true);
      this.state = 'air';
      this.audio.jump();
      this.camera.triggerLandingDip(-0.15);
    }

    // Jump off a wall-run.
    if (this.state === 'wallrun' && jumpBuffered) {
      this.jumpQueuedTime = -1;
      const away = this.wallRunBox?.normal ?? new THREE.Vector3(0, 0, 0);
      this.physics.velocity.y = JUMP_SPEED * 0.95;
      this.physics.velocity.x += away.x * 5;
      this.physics.velocity.z += away.z * 5;
      this.state = 'air';
      this.wallRunTime = 0;
      this.audio.jump();
    }

    // ---- Integrate + collide ----
    const result = this.physics.step(dt, world);

    if (result.hitCeiling && this.physics.velocity.y > 0) this.physics.velocity.y = 0;

    const horizSpeed = Math.hypot(this.physics.velocity.x, this.physics.velocity.z);

    if (result.grounded) {
      if (!this.wasGrounded && this.lastSpeedForLanding > 2) {
        this.audio.land(this.lastSpeedForLanding > 8);
        this.camera.triggerLandingDip(Math.min(1, this.lastSpeedForLanding / 14));
      }
      if (this.state === 'air' || this.state === 'wallrun') {
        this.state = this.slideKeyHeld && horizSpeed > SLIDE_MIN_SPEED ? 'slide' : 'ground';
      }
      this.wallRunTime = 0;
    } else if (this.state === 'ground' || this.state === 'slide') {
      // Walked off an edge.
      if (this.state === 'ground') this.state = 'air';
    }

    // Attempt to start a wall-run if airborne, moving fast, and a surface is nearby.
    if (!result.grounded && this.state !== 'wallrun') {
      if (horizSpeed > WALLRUN_MIN_SPEED && this.physics.velocity.y < 4) {
        const candidate = ParkourSystem.findWallRunSurface(this.physics.position, this.physics.currentHeight, flatForward, world);
        if (candidate) {
          this.state = 'wallrun';
          this.wallRunTime = 0;
          this.wallRunBox = candidate.box;
          this.wallRunSide = candidate.normal.x !== 0 ? Math.sign(-candidate.normal.x) : Math.sign(-candidate.normal.z);
        }
      }
    }

    // Mantle: if we hit a wall while airborne and a short ledge is reachable just above.
    if (result.hitWall && this.state === 'air' && this.physics.velocity.y < 2) {
      const ledge = ParkourSystem.findMantleLedge(this.physics.position, flatForward, world, this.physics);
      if (ledge) {
        this.state = 'mantle';
        this.mantleTime = 0;
        this.mantleStart.copy(this.physics.position);
        this.mantleEnd.copy(this.physics.position).addScaledVector(flatForward, 0.9);
        this.mantleEnd.y = ledge.topY + 0.05;
      }
    }

    this.wasGrounded = result.grounded;
    this.lastSpeedForLanding = horizSpeed;

    if (result.steppedOnCheckpoint) this.events.onCheckpoint?.(result.steppedOnCheckpoint);
    if (result.steppedOnFinish) this.events.onFinish?.();
    if (result.fellIntoVoid) this.events.onRespawn?.();

    // Camera follow targets.
    const eyeHeight = this.state === 'slide' ? this.physics.slideHeight - 0.25 : 1.6;
    this.camera.setEyeHeightTarget(eyeHeight);
    const wallTilt = this.state === 'wallrun' ? -this.wallRunSide * 0.12 : 0;
    this.camera.setWallTilt(wallTilt);
  }

  private handleGroundOrAir(dt: number, world: CollisionWorld, moveDir: THREE.Vector3) {
    const topSpeed = this.sprintHeld ? SPRINT_SPEED : WALK_SPEED;
    const grounded = this.state === 'ground';
    const accel = grounded ? GROUND_ACCEL : AIR_ACCEL;

    const vel = this.physics.velocity;
    const wishVel = moveDir.clone().multiplyScalar(topSpeed);

    if (grounded) {
      // Ground acceleration toward wish velocity, plus friction when no input.
      if (moveDir.lengthSq() > 0.001) {
        vel.x += (wishVel.x - vel.x) * Math.min(1, (accel / topSpeed) * dt);
        vel.z += (wishVel.z - vel.z) * Math.min(1, (accel / topSpeed) * dt);
      } else {
        const speed = Math.hypot(vel.x, vel.z);
        const drop = Math.min(speed, GROUND_FRICTION * dt);
        if (speed > 0.0001) {
          vel.x -= (vel.x / speed) * drop;
          vel.z -= (vel.z / speed) * drop;
        }
      }
      vel.y -= GRAVITY * dt;
    } else {
      // Limited air control: steer but don't fully overwrite momentum.
      vel.x += (wishVel.x - vel.x) * Math.min(1, (accel / topSpeed) * dt);
      vel.z += (wishVel.z - vel.z) * Math.min(1, (accel / topSpeed) * dt);
      vel.y -= GRAVITY * dt;
    }

    if (this.physics.currentHeight < this.physics.standHeight) {
      this.standUpIfPossible(world, false);
    }
  }

  private handleSlide(dt: number, world: CollisionWorld, moveDir: THREE.Vector3) {
    const vel = this.physics.velocity;
    vel.y -= GRAVITY * dt;

    const speed = Math.hypot(vel.x, vel.z);
    const drop = Math.min(speed, SLIDE_FRICTION * dt);
    if (speed > 0.0001) {
      vel.x -= (vel.x / speed) * drop;
      vel.z -= (vel.z / speed) * drop;
    }

    // Allow a little steering while sliding.
    vel.x += moveDir.x * 2 * dt;
    vel.z += moveDir.z * 2 * dt;

    const newSpeed = Math.hypot(vel.x, vel.z);
    if (!this.slideKeyHeld || newSpeed < SLIDE_MIN_SPEED * 0.6) {
      this.standUpIfPossible(world, true);
    }
  }

  private handleWallRun(dt: number, world: CollisionWorld, moveDir: THREE.Vector3) {
    this.wallRunTime += dt;
    const vel = this.physics.velocity;
    vel.y -= WALLRUN_GRAVITY * dt;
    vel.y = Math.max(vel.y, -2);

    if (this.wallRunBox) {
      const box = this.wallRunBox;
      const alongZ = Math.abs(box.normal?.x ?? 0) > Math.abs(box.normal?.z ?? 0);
      if (alongZ) {
        vel.z = Math.sign(vel.z || 1) * WALLRUN_SPEED;
        // Keep the player pinned at a fixed distance from the wall face.
        const wallX = (box.normal?.x ?? 0) > 0 ? box.min.x : box.max.x;
        const targetX = wallX + (box.normal?.x ?? 0) * (this.physics.halfWidth + 0.05);
        vel.x = (targetX - this.physics.position.x) * 8;
      } else {
        vel.x = Math.sign(vel.x || 1) * WALLRUN_SPEED;
        const wallZ = (box.normal?.z ?? 0) > 0 ? box.min.z : box.max.z;
        const targetZ = wallZ + (box.normal?.z ?? 0) * (this.physics.halfWidth + 0.05);
        vel.z = (targetZ - this.physics.position.z) * 8;
      }
    }

    if (this.wallRunTime > WALLRUN_MAX_TIME) {
      this.state = 'air';
      this.wallRunTime = 0;
    }

    // Lost the wall or landed -> handled by caller via result.grounded / no candidate next tick.
    if (this.wallRunBox) {
      const stillNear = ParkourSystem.findWallRunSurface(this.physics.position, this.physics.currentHeight, moveDir, world, 1.3);
      if (!stillNear) {
        this.state = 'air';
        this.wallRunTime = 0;
      }
    }
  }

  private standUpIfPossible(world: CollisionWorld, force: boolean) {
    if (this.physics.currentHeight >= this.physics.standHeight) return;
    if (this.physics.canStandAt(this.physics.position, this.physics.standHeight, world)) {
      this.physics.currentHeight = this.physics.standHeight;
      if (this.state === 'slide') this.state = 'ground';
    } else if (force) {
      // Keep sliding at reduced height until there's headroom.
      this.physics.currentHeight = this.physics.slideHeight;
    }
  }

  private updateVault(dt: number, world: CollisionWorld) {
    this.vaultTime += dt;
    const t = Math.min(1, this.vaultTime / VAULT_DURATION);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    this.physics.position.lerpVectors(this.vaultStart, this.vaultEnd, eased);
    if (t >= 1) {
      this.state = 'air';
      const forward = this.camera.getForward();
      this.physics.velocity.set(forward.x * 7, Math.max(this.physics.velocity.y, 1), forward.z * 7);
    }
  }

  private updateMantle(dt: number, world: CollisionWorld) {
    this.mantleTime += dt;
    const t = Math.min(1, this.mantleTime / MANTLE_DURATION);
    this.physics.position.lerpVectors(this.mantleStart, this.mantleEnd, t);
    if (t >= 1) {
      this.state = 'ground';
      this.physics.velocity.set(0, 0, 0);
    }
  }

  /** Per-render-frame visual update: camera effects + first-person arm sway. */
  renderUpdate(dt: number) {
    const vel = this.physics.velocity;
    const horizSpeed = Math.hypot(vel.x, vel.z);
    const maxSpeed = this.sprintHeld ? SPRINT_SPEED : WALK_SPEED;
    const grounded = this.state === 'ground' || this.state === 'slide';

    this.camera.update(dt, this.physics.position, horizSpeed, SPRINT_SPEED, grounded, this.wishDir.x, this.settings);

    const sprinting = this.sprintHeld && grounded && horizSpeed > 1;
    this.sprintArmTime += dt * (sprinting ? 9 : 3);
    const swayAmount = sprinting ? 0.05 : grounded && horizSpeed > 0.5 ? 0.02 : 0.008;
    const sway = Math.sin(this.sprintArmTime) * swayAmount;
    this.armsGroup.position.y = sway * 0.6;
    this.armsGroup.position.x = Math.cos(this.sprintArmTime * 0.5) * swayAmount * 0.5;
    this.armsGroup.rotation.z = sway * 0.4;

    this.audio.updateFootsteps(dt, grounded, horizSpeed / SPRINT_SPEED);
    this.audio.setWind(this.sprintHeld && horizSpeed > 6, Math.min(1, horizSpeed / SPRINT_SPEED));
  }

  getSpeedRatio(): number {
    const horizSpeed = Math.hypot(this.physics.velocity.x, this.physics.velocity.z);
    return Math.min(1, horizSpeed / SPRINT_SPEED);
  }

  getState(): MoveState {
    return this.state;
  }

  resetToCheckpoint(position: THREE.Vector3, yaw: number) {
    this.spawn(position, yaw);
  }
}
