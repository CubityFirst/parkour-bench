import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem, WallRunData } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';
import { CheckpointData } from '../game/GameState';

export enum PlayerState {
  GROUNDED,
  AIRBORNE,
  SLIDING,
  WALLRUNNING,
  VAULTING,
}

const WALK_SPEED = 6;
const SPRINT_SPEED = 10;
const JUMP_SPEED = 8.5;
const GROUND_ACCEL = 50;
const AIR_ACCEL = 15;
const GROUND_FRICTION = 12;
const SLIDE_FRICTION = 2.5;
const WALL_RUN_MAX = 2;
const WALL_JUMP_UP = 6;
const WALL_JUMP_AWAY = 6;
const VAULT_DURATION = 0.4;
const STANDING_EYE = 1.6;
const SLIDING_EYE = 0.65;

export class PlayerController {
  physics: PlayerPhysics;
  fpCamera: FirstPersonCamera;
  state = PlayerState.GROUNDED;

  private collision: CollisionWorld;
  private parkour: ParkourSystem;
  private audio: AudioManager;

  private keys: Record<string, boolean> = {};
  private prevKeys: Record<string, boolean> = {};
  private mouseDX = 0;
  private mouseDY = 0;

  // Wall run
  private wallRunTimer = 0;
  private wallRunSide: 'left' | 'right' | null = null;
  private wallRunNormal: THREE.Vector3 | null = null;
  private wallRunDir: THREE.Vector3 | null = null;
  private wallRunBox: { min: THREE.Vector3; max: THREE.Vector3 } | null = null;
  private wallRunSpeed = 0;

  // Vault
  private vaultTimer = 0;
  private vaultStartPos = new THREE.Vector3();
  private vaultTargetPos = new THREE.Vector3();
  private vaultPeakY = 0;

  // Tracking
  private justLanded = false;

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      e.preventDefault();
    }
  };
  private onKeyUp = (e: KeyboardEvent) => { this.keys[e.code] = false; };
  private onMouseMove = (e: MouseEvent) => {
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  constructor(
    fpCamera: FirstPersonCamera,
    collision: CollisionWorld,
    parkour: ParkourSystem,
    audio: AudioManager,
  ) {
    this.fpCamera = fpCamera;
    this.collision = collision;
    this.parkour = parkour;
    this.audio = audio;
    this.physics = new PlayerPhysics();
  }

  setupInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  teardownInput() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
  }

  private isDown(code: string): boolean { return !!this.keys[code]; }
  private justPressed(code: string): boolean { return !!this.keys[code] && !this.prevKeys[code]; }

  update(dt: number) {
    // Mouse look
    this.fpCamera.handleMouse(this.mouseDX, this.mouseDY);
    this.mouseDX = 0;
    this.mouseDY = 0;

    this.justLanded = false;

    switch (this.state) {
      case PlayerState.GROUNDED: this.updateGrounded(dt); break;
      case PlayerState.AIRBORNE: this.updateAirborne(dt); break;
      case PlayerState.SLIDING: this.updateSliding(dt); break;
      case PlayerState.WALLRUNNING: this.updateWallRunning(dt); break;
      case PlayerState.VAULTING: this.updateVaulting(dt); break;
    }

    this.updateCamera(dt);
    this.updateAudio(dt);

    this.prevKeys = { ...this.keys };
  }

  private getMovementInput(): { forward: THREE.Vector3; right: THREE.Vector3; inputF: number; inputR: number } {
    const inputF = (this.isDown('KeyW') ? 1 : 0) - (this.isDown('KeyS') ? 1 : 0);
    const inputR = (this.isDown('KeyD') ? 1 : 0) - (this.isDown('KeyA') ? 1 : 0);
    return {
      forward: this.fpCamera.getForward(),
      right: this.fpCamera.getRight(),
      inputF,
      inputR,
    };
  }

  private isSprinting(): boolean {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  private isSlidePressed(): boolean {
    return this.isDown('ControlLeft') || this.isDown('ControlRight') || this.isDown('KeyC');
  }

  // ════════ GROUNDED STATE ════════

  private updateGrounded(dt: number) {
    const { forward, right, inputF, inputR } = this.getMovementInput();
    const sprinting = this.isSprinting();
    const maxSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, inputF)
      .addScaledVector(right, inputR);
    const hasInput = moveDir.length() > 0.01;
    if (hasInput) moveDir.normalize();

    const desired = moveDir.clone().multiplyScalar(maxSpeed);
    this.physics.applyMovement(desired, GROUND_ACCEL, dt);

    if (!hasInput) {
      this.physics.applyFriction(GROUND_FRICTION, dt);
    }

    this.physics.applyGravity(dt);
    const result = this.physics.move(this.collision, dt);

    // Buffered jump
    if (this.physics.hasBufferedJump() && this.physics.canJump()) {
      this.doJump();
      return;
    }

    // Transitions
    if (this.justPressed('Space') && this.physics.canJump()) {
      this.doJump();
    } else if (this.isSlidePressed() && this.physics.getHorizontalSpeed() > 3) {
      this.startSlide();
    } else if (this.justPressed('KeyE')) {
      const vault = this.parkour.detectVault(
        this.physics.position, forward, true, this.physics.currentHeight, this.collision,
      );
      if (vault) this.startVault(vault);
    } else if (!result.grounded) {
      this.state = PlayerState.AIRBORNE;
    }
  }

  // ════════ AIRBORNE STATE ════════

  private updateAirborne(dt: number) {
    const { forward, right, inputF, inputR } = this.getMovementInput();
    const sprinting = this.isSprinting();
    const maxSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, inputF)
      .addScaledVector(right, inputR);
    if (moveDir.length() > 0.01) moveDir.normalize();

    const desired = moveDir.clone().multiplyScalar(maxSpeed);
    this.physics.applyMovement(desired, AIR_ACCEL, dt);

    // Variable jump height: cut short if button released
    if (!this.isDown('Space') && this.physics.velocity.y > 2) {
      this.physics.velocity.y -= 30 * dt;
      if (this.physics.velocity.y < 2) this.physics.velocity.y = 2;
    }

    this.physics.applyGravity(dt);
    const result = this.physics.move(this.collision, dt);

    if (result.grounded) {
      this.onLand();
      return;
    }

    // Buffer jump
    if (this.justPressed('Space')) {
      if (this.physics.canJump()) {
        this.doJump();
        return;
      }
      this.physics.bufferJump();
    }

    // Check wall-run
    const wallData = this.parkour.detectWallRun(
      this.physics.position, this.physics.velocity,
      this.fpCamera.getForward(), false, this.physics.currentHeight, this.collision,
    );
    if (wallData) {
      this.startWallRun(wallData);
    }
  }

  // ════════ SLIDING STATE ════════

  private updateSliding(dt: number) {
    this.physics.applyFriction(SLIDE_FRICTION, dt);
    this.physics.applyGravity(dt);
    const result = this.physics.move(this.collision, dt);

    const speed = this.physics.getHorizontalSpeed();
    const wantStand = !this.isSlidePressed();
    const canStand = this.collision.canStand(
      this.physics.position, this.physics.HALF_WIDTH, this.physics.STAND_HEIGHT,
    );

    if (this.justPressed('Space')) {
      if (canStand) {
        this.physics.setHeight(this.physics.STAND_HEIGHT);
        this.doJump();
        return;
      }
    }

    if ((wantStand && canStand) || (speed < 1.5 && canStand)) {
      this.physics.setHeight(this.physics.STAND_HEIGHT);
      this.state = PlayerState.GROUNDED;
      return;
    }

    if (!result.grounded) {
      if (canStand) this.physics.setHeight(this.physics.STAND_HEIGHT);
      this.state = PlayerState.AIRBORNE;
    }
  }

  // ════════ WALL RUNNING STATE ════════

  private updateWallRunning(dt: number) {
    this.wallRunTimer += dt;

    if (this.wallRunTimer > WALL_RUN_MAX) {
      this.exitWallRun();
      return;
    }

    // Move along wall
    const p = this.physics.position;
    p.x += this.wallRunDir!.x * this.wallRunSpeed * dt;
    p.z += this.wallRunDir!.z * this.wallRunSpeed * dt;

    // Gravity ramps up over time
    const gravMult = 0.05 + (this.wallRunTimer / WALL_RUN_MAX) * 0.3;
    this.physics.applyGravity(dt, gravMult);
    p.y += this.physics.velocity.y * dt;

    // Snap to wall
    if (this.wallRunNormal && this.wallRunBox) {
      const offset = this.physics.HALF_WIDTH + 0.08;
      if (Math.abs(this.wallRunNormal.x) > 0.5) {
        const sx = this.wallRunNormal.x > 0 ? this.wallRunBox.max.x : this.wallRunBox.min.x;
        p.x = sx + this.wallRunNormal.x * offset;
      } else {
        const sz = this.wallRunNormal.z > 0 ? this.wallRunBox.max.z : this.wallRunBox.min.z;
        p.z = sz + this.wallRunNormal.z * offset;
      }
    }

    // Check bounds
    const b = this.wallRunBox!;
    if (p.z < b.min.z - 0.5 || p.z > b.max.z + 0.5) {
      this.exitWallRun();
      return;
    }

    // Jump off wall
    if (this.justPressed('Space')) {
      this.wallJump();
      return;
    }
  }

  // ════════ VAULTING STATE ════════

  private updateVaulting(dt: number) {
    this.vaultTimer += dt;
    const t = Math.min(this.vaultTimer / VAULT_DURATION, 1);

    const p = this.physics.position;
    p.lerpVectors(this.vaultStartPos, this.vaultTargetPos, t);
    const arcHeight = this.vaultPeakY - this.vaultStartPos.y;
    p.y = this.vaultStartPos.y + arcHeight * Math.sin(t * Math.PI);

    if (t >= 1) {
      p.copy(this.vaultTargetPos);
      const fwd = this.fpCamera.getForward();
      this.physics.velocity.set(fwd.x * 6, 0, fwd.z * 6);
      this.physics.grounded = true;
      this.state = PlayerState.GROUNDED;
    }
  }

  // ════════ TRANSITIONS ════════

  private doJump() {
    this.physics.jump(JUMP_SPEED);
    this.state = PlayerState.AIRBORNE;
    this.audio.playJump();
  }

  private startSlide() {
    this.state = PlayerState.SLIDING;
    this.physics.setHeight(this.physics.SLIDE_HEIGHT);
    this.audio.playSlide();
  }

  private startWallRun(data: WallRunData) {
    this.state = PlayerState.WALLRUNNING;
    this.wallRunTimer = 0;
    this.wallRunSide = data.side;
    this.wallRunNormal = data.normal.clone();
    this.wallRunDir = data.runDirection.clone();
    this.wallRunBox = data.box;
    this.wallRunSpeed = Math.max(this.physics.getHorizontalSpeed(), SPRINT_SPEED);
    this.physics.velocity.y = 2;
    this.audio.playWallRun();
  }

  private exitWallRun() {
    this.state = PlayerState.AIRBORNE;
    this.wallRunSide = null;
    this.wallRunNormal = null;
    this.wallRunDir = null;
    this.wallRunBox = null;
    this.fpCamera.setWallRunTilt(null);
  }

  private wallJump() {
    const n = this.wallRunNormal!;
    const d = this.wallRunDir!;
    this.physics.velocity.set(
      n.x * WALL_JUMP_AWAY + d.x * 4,
      WALL_JUMP_UP,
      n.z * WALL_JUMP_AWAY + d.z * 4,
    );
    this.audio.playJump();
    this.exitWallRun();
  }

  private startVault(data: { obstacleTop: number; targetPosition: THREE.Vector3 }) {
    this.state = PlayerState.VAULTING;
    this.vaultTimer = 0;
    this.vaultStartPos.copy(this.physics.position);
    this.vaultTargetPos.copy(data.targetPosition);
    this.vaultPeakY = data.obstacleTop + 0.3;
    this.fpCamera.triggerVault();
  }

  private onLand() {
    const impact = this.physics.lastImpactSpeed;
    this.justLanded = true;
    this.audio.playLand(impact);
    this.fpCamera.triggerLandImpact(impact);

    if (this.physics.hasBufferedJump()) {
      this.doJump();
      return;
    }

    this.state = PlayerState.GROUNDED;
    this.physics.grounded = true;
  }

  // ════════ CAMERA ════════

  private updateCamera(dt: number) {
    const speed = this.physics.getHorizontalSpeed();
    const grounded = this.physics.grounded;
    const sprinting = this.isSprinting() && speed > 7;

    if (this.state === PlayerState.SLIDING) {
      this.fpCamera.setTargetHeight(SLIDING_EYE);
    } else {
      this.fpCamera.setTargetHeight(STANDING_EYE);
    }

    if (this.state === PlayerState.WALLRUNNING) {
      this.fpCamera.setWallRunTilt(this.wallRunSide);
    } else {
      this.fpCamera.setWallRunTilt(null);
      const { inputR } = this.getMovementInput();
      this.fpCamera.setStrafeTilt(inputR);
    }

    this.fpCamera.update(this.physics.position, speed, grounded, sprinting, dt);
  }

  // ════════ AUDIO ════════

  private updateAudio(dt: number) {
    const speed = this.physics.getHorizontalSpeed();
    this.audio.updateWind(speed);
    this.audio.updateFootsteps(
      speed,
      this.physics.grounded && this.state === PlayerState.GROUNDED,
      this.state === PlayerState.SLIDING,
      dt,
    );
  }

  // ════════ RESPAWN ════════

  respawn(cp: CheckpointData) {
    this.physics.reset(cp.position.clone());
    this.fpCamera.yaw = cp.yaw;
    this.fpCamera.pitch = 0;
    this.fpCamera.roll = 0;
    this.fpCamera.targetRoll = 0;
    this.state = PlayerState.GROUNDED;
    this.wallRunSide = null;
    this.wallRunNormal = null;
    this.wallRunDir = null;
    this.wallRunBox = null;
    this.vaultTimer = 0;
    this.keys = {};
    this.prevKeys = {};
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  getSpeed(): number {
    return this.physics.getHorizontalSpeed();
  }
}
