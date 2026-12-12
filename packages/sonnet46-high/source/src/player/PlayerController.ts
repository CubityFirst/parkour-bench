import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';

export class PlayerController {
  root = new THREE.Object3D();
  private keys = new Set<string>();
  private jumpPressedThisFrame = false;
  private slidePressedThisFrame = false;
  private vaultPressedThisFrame = false;
  private restartPressed = false;

  private runSpeed = 7;
  private sprintSpeed = 12;
  private acceleration = 50;
  private airAccel = 20;
  private onGround = false;
  private jumpPower = 10;

  fpCam: FirstPersonCamera;
  physics: PlayerPhysics;
  parkour: ParkourSystem;

  spawnPositions: THREE.Vector3[] = [];

  private gameState: GameState;
  private audio: AudioManager;

  constructor(world: CollisionWorld, gameState: GameState, audio: AudioManager) {
    this.gameState = gameState;
    this.audio = audio;
    this.fpCam = new FirstPersonCamera();
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.physics, world, audio);

    this.root.add(this.fpCam.camera);
    this.setupInput();
  }

  private setupInput() {
    window.addEventListener('keydown', e => {
      const k = e.code;
      if (!this.keys.has(k)) {
        if (k === 'Space') this.jumpPressedThisFrame = true;
        if (k === 'ControlLeft' || k === 'KeyC') this.slidePressedThisFrame = true;
        if (k === 'KeyE') this.vaultPressedThisFrame = true;
        if (k === 'KeyR') this.restartPressed = true;
      }
      this.keys.add(k);
    });
    window.addEventListener('keyup', e => {
      this.keys.delete(e.code);
    });
    window.addEventListener('mousemove', e => {
      if (document.pointerLockElement) {
        this.fpCam.applyMouseDelta(e.movementX, e.movementY);
      }
    });
  }

  get camera() { return this.fpCam.camera; }

  spawnAt(pos: THREE.Vector3) {
    this.physics.reset(pos);
    this.parkour.reset();
    this.root.position.copy(pos);
  }

  respawn() {
    const cp = this.gameState.checkpoints[this.gameState.currentCheckpoint];
    const spawnPos = cp
      ? new THREE.Vector3(cp.position.x, cp.position.y, cp.position.z)
      : (this.spawnPositions[0] || new THREE.Vector3(0, 2, 0));
    this.spawnAt(spawnPos);
  }

  get horizontalSpeed(): number {
    return Math.sqrt(this.physics.vel.x ** 2 + this.physics.vel.z ** 2);
  }

  update(dt: number) {
    if (this.gameState.phase !== 'playing') {
      this.clearFrameInputs();
      return;
    }

    // Restart
    if (this.restartPressed) {
      this.restartPressed = false;
      this.respawn();
      return;
    }

    // Fall detection
    if (this.physics.pos.y < -20) {
      this.respawn();
      return;
    }

    // Build movement input
    const forward = new THREE.Vector3(-Math.sin(this.fpCam.yaw), 0, -Math.cos(this.fpCam.yaw));
    const right = new THREE.Vector3(Math.cos(this.fpCam.yaw), 0, -Math.sin(this.fpCam.yaw));

    let wishDir = new THREE.Vector3();
    if (this.keys.has('KeyW')) wishDir.addScaledVector(forward, 1);
    if (this.keys.has('KeyS')) wishDir.addScaledVector(forward, -1);
    if (this.keys.has('KeyA')) wishDir.addScaledVector(right, -1);
    if (this.keys.has('KeyD')) wishDir.addScaledVector(right, 1);
    const hasInput = wishDir.lengthSq() > 0;
    if (hasInput) wishDir.normalize();

    const isSprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const targetSpeed = isSprinting ? this.sprintSpeed : this.runSpeed;

    const jumpPressed = this.jumpPressedThisFrame;
    const slidePressed = this.slidePressedThisFrame;
    const vaultPressed = this.vaultPressedThisFrame;

    // Apply gravity (reduced during wall run)
    const gravMult = this.parkour.isWallRunning ? 0.2 : 1;
    if (!this.parkour.isVaulting && !this.parkour.isMantling) {
      this.physics.applyGravity(dt, gravMult);
    }

    // Jump buffering
    if (jumpPressed) {
      this.physics.bufferJump();
    }

    // Parkour update
    this.parkour.update(dt, this.onGround, this.keys, forward,
      this.horizontalSpeed, jumpPressed, slidePressed, vaultPressed);

    // Handle jumping
    if (!this.parkour.isVaulting && !this.parkour.isMantling && !this.parkour.isWallRunning) {
      if ((jumpPressed || this.physics.consumeBufferedJump()) && this.physics.canJump() && !this.parkour.isSliding) {
        this.physics.doJump(this.jumpPower);
        this.audio.jump();
      }
    }

    // Ground movement
    if (!this.parkour.isVaulting && !this.parkour.isMantling) {
      if (this.onGround && !this.parkour.isSliding) {
        const accel = this.acceleration;
        const curH = new THREE.Vector3(this.physics.vel.x, 0, this.physics.vel.z);

        if (hasInput) {
          const proj = curH.dot(wishDir);
          const addSpeed = targetSpeed - proj;
          if (addSpeed > 0) {
            const a = Math.min(accel * dt, addSpeed);
            this.physics.vel.x += wishDir.x * a;
            this.physics.vel.z += wishDir.z * a;
          }
        }

        // Friction
        const frictionStrength = hasInput ? 8 : 15;
        const newH = new THREE.Vector3(this.physics.vel.x, 0, this.physics.vel.z);
        const newSpd = newH.length();
        if (newSpd > 0) {
          const frictionSpeed = Math.max(newSpd - frictionStrength * dt, 0);
          this.physics.vel.x = newH.x / newSpd * frictionSpeed;
          this.physics.vel.z = newH.z / newSpd * frictionSpeed;
        }
      } else if (!this.onGround) {
        // Air movement
        if (hasInput) {
          const a = this.airAccel * dt;
          this.physics.vel.x += wishDir.x * a;
          this.physics.vel.z += wishDir.z * a;
          // Cap air speed
          const h = new THREE.Vector3(this.physics.vel.x, 0, this.physics.vel.z);
          const maxAirSpeed = Math.max(targetSpeed, h.length());
          if (h.length() > maxAirSpeed) {
            h.normalize().multiplyScalar(maxAirSpeed);
            this.physics.vel.x = h.x;
            this.physics.vel.z = h.z;
          }
        }
      }
    }

    // Physics step
    const result = this.physics.integrate(dt);
    this.onGround = result.onGround;

    // Landing
    if (result.justLanded) {
      this.fpCam.triggerLand(result.landingSpeed);
      this.audio.land(result.landingSpeed > 10);
    }

    // Footsteps
    if (this.onGround && this.horizontalSpeed > 1 && !this.parkour.isSliding) {
      this.audio.footstep(dt, isSprinting);
    }

    // Wind
    this.audio.setWindLevel(this.horizontalSpeed, this.sprintSpeed);

    // Trigger handling
    if (result.checkpointIndex !== undefined) {
      const prev = this.gameState.currentCheckpoint;
      this.gameState.activateCheckpoint(result.checkpointIndex);
      if (this.gameState.currentCheckpoint > prev) {
        this.audio.checkpoint();
      }
    }
    if (result.isFinish && this.gameState.phase === 'playing') {
      this.gameState.finish();
      this.audio.finish();
    }

    // Update root position
    this.root.position.copy(this.physics.pos);

    // Camera
    const strafeDot = wishDir.dot(right);
    this.fpCam.sensitivity = this.gameState.mouseSensitivity;
    this.fpCam.reducedMotion = this.gameState.reducedMotion;
    this.fpCam.update(dt, this.horizontalSpeed, this.sprintSpeed, this.onGround, isSprinting,
      this.parkour.isSliding, this.parkour.wallRunSide, strafeDot);
    this.fpCam.applyToObject(this.root, this.physics.eyeHeight);

    this.clearFrameInputs();
  }

  private clearFrameInputs() {
    this.jumpPressedThisFrame = false;
    this.slidePressedThisFrame = false;
    this.vaultPressedThisFrame = false;
  }
}
