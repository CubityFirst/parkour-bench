import * as THREE from 'three';
import { createState, PlayerState, STAND_HEIGHT, stepPhysics } from './PlayerPhysics';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { FirstPersonCamera } from './FirstPersonCamera';
import type { AudioManager } from '../audio/AudioManager';

export interface InputSnapshot {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  jumpHeld: boolean;
  slide: boolean;
  vault: boolean;
}

export class PlayerController {
  state: PlayerState;
  private pendingJump = false;
  private pendingSlide = false;
  private pendingVault = false;
  private prevMode = 'air';
  private footstepTimer = 0;
  private windLevel = 0;

  constructor(
    private world: CollisionWorld,
    private cam: FirstPersonCamera,
    private audio: AudioManager,
    spawnPos: THREE.Vector3,
    yaw = 0,
  ) {
    this.state = createState(spawnPos, yaw);
    this.cam.pitch = 0;
    this.prevMode = this.state.mode;
  }

  teleport(pos: THREE.Vector3, yaw: number): void {
    this.state.position.copy(pos);
    this.state.velocity.set(0, 0, 0);
    this.state.yaw = yaw;
    this.state.mode = 'air';
    this.state.height = STAND_HEIGHT;
    this.state.landingImpact = 0;
    this.state.cameraRoll = 0;
    this.state.wallTilt = 0;
    this.state.jumpBufferTimer = 0;
    this.state.coyoteTimer = 0;
    this.state.vaultTimer = 0;
    this.state.slideTimer = 0;
    this.state.wallRunTimer = 0;
    this.state.wallRunCooldown = 0;
    this.state.fellToDeath = false;
    this.state.topSpeed = 0;
    this.state.distanceTravelled = 0;
    this.cam.pitch = 0;
    this.pendingJump = this.pendingSlide = this.pendingVault = false;
    this.footstepTimer = 0;
    this.windLevel = 0;
    this.prevMode = 'air';
  }

  onJumpPressed(): void { this.pendingJump = true; }
  onSlidePressed(): void { this.pendingSlide = true; }
  onVaultPressed(): void { this.pendingVault = true; }

  // Called each fixed step with the current input snapshot. Reads it,
  // runs physics, then updates camera-derived state (handled externally).
  fixedStep(input: InputSnapshot, dt: number, deathY: number): void {
    const st = this.state;

    // Build forward/right from input bools.
    const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const r = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const mag = Math.hypot(f, r);
    st.inputForward = mag > 0 ? f / Math.max(mag, 1) : 0;
    st.inputRight = mag > 0 ? r / Math.max(mag, 1) : 0;

    st.wantSprint = input.sprint;
    st.jumpHeld = input.jumpHeld;

    if (this.pendingJump) {
      st.wantJump = true;
      this.pendingJump = false;
    }
    if (this.pendingSlide) {
      st.wantSlide = true;
      this.pendingSlide = false;
    }
    if (this.pendingVault) {
      st.wantVault = true;
      this.pendingVault = false;
    }

    const preMode = st.mode;
    stepPhysics(st, this.world, dt, deathY);

    // Audio hooks on state transitions.
    this.handleAudio(preMode, dt);
    this.prevMode = st.mode;
  }

  private handleAudio(preMode: string, dt: number): void {
    const st = this.state;

    // Jump sound: fired when leaving ground into air with upward velocity.
    if ((preMode === 'ground' || preMode === 'slide') && st.mode === 'air' && st.velocity.y > 4) {
      this.audio.playJump();
    }
    // Landing sound.
    if (preMode === 'air' && (st.mode === 'ground' || st.mode === 'slide') && st.landingImpact > 0.1) {
      this.audio.playLand(st.landingImpact);
    }
    // Wall-run start / end whoosh.
    if (preMode !== 'wallrun' && st.mode === 'wallrun') {
      this.audio.playWallStart();
    }
    if (preMode === 'wallrun' && st.mode !== 'wallrun') {
      this.audio.playWallEnd();
    }
    // Slide start whoosh.
    if (preMode !== 'slide' && st.mode === 'slide') {
      this.audio.playSlideStart();
    }

    // Footsteps while running on ground.
    if (st.grounded && st.mode === 'ground' && st.speed > 1.5) {
      const period = st.wantSprint ? 0.33 : 0.48;
      this.footstepTimer += dt;
      if (this.footstepTimer >= period) {
        this.footstepTimer = 0;
        this.audio.playFootstep(st.wantSprint ? 0.5 : 0.3);
      }
    } else {
      this.footstepTimer = Math.max(0, this.footstepTimer - dt * 0.5);
    }

    // Wind layer rises with horizontal speed.
    const target = Math.max(0, Math.min(1, (st.speed - 6) / 8));
    this.windLevel = this.windLevel + (target - this.windLevel) * Math.min(1, dt * 3);
    this.audio.setWind(this.windLevel);
  }
}
