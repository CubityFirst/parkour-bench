/**
 * PlayerController — glue between input, the movement system and presentation.
 *
 * The simulation runs at a fixed 120 Hz (driven by Game) while the camera and
 * body animate on the render frame, which keeps movement identical regardless
 * of display refresh rate.
 */

import * as THREE from 'three';
import { PlayerState, TUNE } from './PlayerState';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem, MoveInput } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PlayerBody } from './PlayerBody';
import { Input } from '../game/Input';
import { CollisionWorld } from '../world/CollisionWorld';

export interface MoveEventSink {
  onFootstep(speed: number): void;
  onJump(): void;
  onLand(impact: number): void;
  onSlideStart(): void;
  onSlideEnd(): void;
  onWallRun(): void;
  onVault(): void;
  onMantle(): void;
}

export class PlayerController {
  readonly state = new PlayerState();
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly view: FirstPersonCamera;
  readonly body = new PlayerBody();

  private input: Input;
  private moveInput: MoveInput = {
    forward: 0, strafe: 0, sprint: false,
    jumpPressed: false, jumpHeld: false,
    crouchPressed: false, crouchHeld: false, vaultPressed: false,
  };
  /**
   * Button presses are latched rather than read straight from the frame.
   * A frame can run zero fixed steps (on a 240 Hz display, or any frame
   * shorter than the 1/120 s step) and a press read in that frame would
   * otherwise be thrown away — jumps and slides would silently drop.
   */
  private pending = { jump: false, crouch: false, vault: false };
  private wasSliding = false;
  sink: MoveEventSink | null = null;

  constructor(world: CollisionWorld, input: Input, aspect: number) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.physics);
    this.view = new FirstPersonCamera(aspect);
    this.input = input;
    this.view.camera.add(this.body.arms);
  }

  /** Called once per rendered frame, before the fixed steps. */
  beginFrame(): void {
    const i = this.input;
    this.view.look(i.mouseDX, i.mouseDY, this.state);

    const mi = this.moveInput;
    mi.forward = (i.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (i.isDown('KeyS', 'ArrowDown') ? 1 : 0);
    mi.strafe = (i.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (i.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    mi.sprint = i.isDown('ShiftLeft', 'ShiftRight');
    mi.jumpHeld = i.isDown('Space');
    mi.crouchHeld = i.isDown('ControlLeft', 'ControlRight', 'KeyC');

    if (i.wasPressed('Space')) this.pending.jump = true;
    if (i.wasPressed('ControlLeft', 'ControlRight', 'KeyC')) this.pending.crouch = true;
    if (i.wasPressed('KeyE')) this.pending.vault = true;
  }

  /** One fixed simulation step. */
  step(dt: number): void {
    const mi = this.moveInput;
    mi.jumpPressed = this.pending.jump;
    mi.crouchPressed = this.pending.crouch;
    mi.vaultPressed = this.pending.vault;
    this.pending.jump = this.pending.crouch = this.pending.vault = false;

    this.parkour.update(this.state, mi, dt);
    this.emitEvents();
  }

  /** Per-frame presentation update. */
  render(dt: number): void {
    this.view.update(this.state, this.moveInput.strafe, dt);
    this.body.update(this.state, dt);
  }

  private emitEvents(): void {
    const s = this.state;
    this.view.onMoveEvents(s);
    const sink = this.sink;
    if (sink) {
      if (s.footstepTick) sink.onFootstep(s.speed);
      if (s.justJumped) sink.onJump();
      if (s.justLanded) sink.onLand(s.landImpact);
      if (s.slideStarted) sink.onSlideStart();
      if (s.wallStarted) sink.onWallRun();
      if (s.justVaulted) sink.onVault();
      if (s.justMantled) sink.onMantle();
      const sliding = s.mode === 'slide';
      if (this.wasSliding && !sliding) sink.onSlideEnd();
      this.wasSliding = sliding;
    }
  }

  teleport(pos: THREE.Vector3, yaw: number): void {
    this.state.reset(pos.x, pos.y, pos.z, yaw);
    this.pending.jump = this.pending.crouch = this.pending.vault = false;
    this.wasSliding = false;
    this.view.snap(this.state);
    this.body.update(this.state, 0.016);
  }

  get camera(): THREE.PerspectiveCamera {
    return this.view.camera;
  }

  /** Short label describing what the player is doing, for the HUD badge. */
  get stateLabel(): string {
    const s = this.state;
    switch (s.mode) {
      case 'wallrun': return 'WALL RUN';
      case 'slide': return 'SLIDE';
      case 'vault': return 'VAULT';
      case 'mantle': return 'CLIMB';
      case 'air': return s.airTime > 0.45 ? 'AIRBORNE' : '';
      default: return s.speed > TUNE.sprintSpeed - 1.6 ? 'SPRINT' : '';
    }
  }
}
