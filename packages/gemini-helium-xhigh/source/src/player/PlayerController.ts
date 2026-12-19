import { CollisionWorld, type Vec3 } from '../world/CollisionWorld';
import {
  createEmptyEvents,
  createPlayerState,
  PHYSICS_CONSTANTS,
  resetPlayerState,
  type PlayerEvents,
  type PlayerInputState,
  type PlayerState,
} from './PlayerPhysics';
import { stepParkour } from './ParkourSystem';

export class PlayerController {
  readonly state: PlayerState;
  private accumulator = 0;

  private keys = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private vaultEdge = false;
  private controlsEnabled = false;
  private sensitivity = 1.0;

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (!this.controlsEnabled) return;
    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ControlLeft' ||
      e.code === 'ControlRight'
    ) {
      e.preventDefault();
    }
    if (!e.repeat) {
      if (e.code === 'Space') this.jumpEdge = true;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
        this.slideEdge = true;
      }
      if (e.code === 'KeyE') this.vaultEdge = true;
    }
    this.keys.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent) => {
    if (!this.controlsEnabled) return;
    if (document.pointerLockElement === null) return;
    const scale = 0.0021 * this.sensitivity;
    this.state.yaw -= e.movementX * scale;
    this.state.pitch -= e.movementY * scale;
    const maxPitch = Math.PI * 0.485;
    if (this.state.pitch > maxPitch) this.state.pitch = maxPitch;
    if (this.state.pitch < -maxPitch) this.state.pitch = -maxPitch;
  };

  private readonly onBlur = () => {
    this.clearInput();
  };

  constructor(spawnPos: Vec3, spawnYaw = 0) {
    this.state = createPlayerState(spawnPos, spawnYaw);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  setEnabled(enabled: boolean): void {
    this.controlsEnabled = enabled;
    if (!enabled) this.clearInput();
  }

  setSensitivity(sens: number): void {
    this.sensitivity = sens;
  }

  clearInput(): void {
    this.keys.clear();
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
  }

  respawn(pos: Vec3, yaw: number): void {
    resetPlayerState(this.state, pos, yaw);
    this.accumulator = 0;
    this.clearInput();
  }

  /**
   * Advances player simulation using fixed timestep accumulation for rock-solid
   * consistency across 30Hz, 60Hz, 120Hz, and 144Hz monitors.
   */
  update(frameDt: number, world: CollisionWorld): PlayerEvents {
    const clampedDt = Math.min(frameDt, 0.05);
    this.accumulator += clampedDt;
    const merged = createEmptyEvents();

    const fixedDt = PHYSICS_CONSTANTS.FIXED_DT;
    while (this.accumulator >= fixedDt) {
      const input: PlayerInputState = {
        forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
        backward: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
        left: this.keys.has('KeyA') || this.keys.has('ArrowLeft'),
        right: this.keys.has('KeyD') || this.keys.has('ArrowRight'),
        sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
        jumpHeld: this.keys.has('Space'),
        slideHeld:
          this.keys.has('ControlLeft') ||
          this.keys.has('ControlRight') ||
          this.keys.has('KeyC'),
        jumpPressed: this.jumpEdge,
        slidePressed: this.slideEdge,
        vaultPressed: this.vaultEdge,
      };
      this.jumpEdge = false;
      this.slideEdge = false;
      this.vaultEdge = false;

      const stepEvents = createEmptyEvents();
      stepParkour(this.state, input, world, fixedDt, stepEvents);

      if (stepEvents.jumped) merged.jumped = true;
      if (stepEvents.landed > merged.landed) merged.landed = stepEvents.landed;
      if (stepEvents.footstep) merged.footstep = stepEvents.footstep;
      if (stepEvents.vaulted) merged.vaulted = true;
      if (stepEvents.mantled) merged.mantled = true;
      if (stepEvents.slideStarted) merged.slideStarted = true;
      if (stepEvents.wallRunStarted) merged.wallRunStarted = stepEvents.wallRunStarted;
      if (stepEvents.wallJumped) merged.wallJumped = true;
      if (stepEvents.ziplineStarted) merged.ziplineStarted = true;
      if (stepEvents.ziplineEnded) merged.ziplineEnded = true;
      if (stepEvents.launchRampBoosted) merged.launchRampBoosted = true;
      if (stepEvents.fell) merged.fell = true;

      this.accumulator -= fixedDt;
    }

    return merged;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }
}
