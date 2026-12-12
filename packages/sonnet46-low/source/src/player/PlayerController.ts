import * as THREE from 'three';
import { PlayerPhysics, GRAVITY, type InputSnapshot } from './PlayerPhysics.js';
import { ParkourSystem } from './ParkourSystem.js';
import { FirstPersonCamera } from './FirstPersonCamera.js';
import type { CollisionWorld } from '../world/CollisionWorld.js';
import type { AudioManager } from '../audio/AudioManager.js';
import type { Settings } from '../game/GameState.js';

const PHYS_STEP = 1 / 60;

export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly fpCamera: FirstPersonCamera;

  private keys: Record<string, boolean> = {};
  private mouseDX = 0;
  private mouseDY = 0;
  private jumpPressedThisFrame = false;
  private vaultPressedThisFrame = false;
  private restartPressedThisFrame = false;

  private physAccum = 0;

  constructor(private world: CollisionWorld, private audio: AudioManager) {
    this.physics = new PlayerPhysics();
    this.physics.setWorld(world);
    this.parkour = new ParkourSystem();
    this.fpCamera = new FirstPersonCamera();

    this.parkour.onWallJump = () => audio.playJump();
    this.parkour.onVault = () => audio.playVault();
  }

  attachInputListeners(canvas: HTMLElement) {
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('keyup', e => this.onKeyUp(e));
    document.addEventListener('mousemove', e => this.onMouseMove(e));
  }

  private onKeyDown(e: KeyboardEvent) {
    this.keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); this.jumpPressedThisFrame = true; }
    if (e.code === 'KeyE') this.vaultPressedThisFrame = true;
    if (e.code === 'KeyR') this.restartPressedThisFrame = true;
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
  }

  private onMouseMove(e: MouseEvent) {
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  }

  update(dt: number, settings: Settings) {
    // Mouse look
    this.fpCamera.applyMouseDelta(this.mouseDX, this.mouseDY, settings);
    this.mouseDX = 0;
    this.mouseDY = 0;

    const fwd = this.fpCamera.getForward();
    const right = this.fpCamera.getRight();

    const input = this.buildInput();

    // Fixed physics timestep accumulator
    this.physAccum += dt;
    while (this.physAccum >= PHYS_STEP) {
      this.physStep(PHYS_STEP, input, fwd, right);
      this.physAccum -= PHYS_STEP;
    }

    // Audio
    const spd = this.physics.getSpeed();
    this.audio.updateFootsteps(dt, spd, this.physics.isGrounded);
    this.audio.updateWind(spd);

    if (this.physics.landImpact > 3) {
      this.audio.playLand(this.physics.landImpact);
    }

    // Camera update
    this.fpCamera.update(
      dt,
      this.physics.position,
      spd,
      this.physics.isGrounded,
      this.physics.isSliding,
      this.physics.isSprinting,
      this.parkour.isWallRunning,
      this.parkour.wallSide,
      this.physics.landImpact,
      this.parkour.isVaulting,
      settings
    );

    // Consume one-shot presses
    this.jumpPressedThisFrame = false;
    this.vaultPressedThisFrame = false;
    this.restartPressedThisFrame = false;
  }

  private physStep(dt: number, input: InputSnapshot, fwd: THREE.Vector3, right: THREE.Vector3) {
    // 1. Parkour checks (wall run detection, vault detection)
    this.parkour.update(dt, this.physics, this.world, input, fwd);

    // 2. Normal physics update
    this.physics.update(dt, input, this.world, fwd, right);

    // 3. Suppress downward velocity during wall run (after gravity was applied)
    if (this.parkour.isWallRunning && !this.physics.isGrounded) {
      const maxFall = 2.0;
      if (this.physics.velocity.y < -maxFall) {
        this.physics.velocity.y = -maxFall;
      }
    }
  }

  private buildInput(): InputSnapshot {
    const forward =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const right =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const sprintHeld = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const slideHeld = !!(this.keys['ControlLeft'] || this.keys['ControlRight'] || this.keys['KeyC']);
    const jumpHeld = !!this.keys['Space'];

    return {
      forward,
      right,
      jumpPressed: this.jumpPressedThisFrame,
      jumpHeld,
      sprintHeld,
      slideHeld,
      vaultPressed: this.vaultPressedThisFrame,
      restartPressed: this.restartPressedThisFrame,
    };
  }

  isRestartPressed() {
    return this.restartPressedThisFrame;
  }

  respawn(pos: THREE.Vector3) {
    this.physics.position.copy(pos);
    this.physics.velocity.set(0, 0, 0);
    this.physics.isGrounded = false;
    this.physics.isSliding = false;
    this.parkour.reset();
  }
}
