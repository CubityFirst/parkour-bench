import * as THREE from 'three';
import { InputManager } from '../core/InputManager';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem, ParkourFrameEvents, ParkourInput } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { MOVEMENT } from './MovementConfig';

const FIXED_DT = 1 / 120;
const MAX_ACCUMULATED_DT = 0.25;

export interface ControllerFrameEvents extends ParkourFrameEvents {
  fellOut: boolean;
  respawned: boolean;
}

function emptyControllerEvents(): ControllerFrameEvents {
  return {
    jumped: false,
    landed: false,
    slideStarted: false,
    slideEnded: false,
    wallRunStarted: false,
    wallRunEnded: false,
    vaultStarted: false,
    mantleStarted: false,
    fellOut: false,
    respawned: false,
  };
}

function mergeEvents(target: ControllerFrameEvents, src: ParkourFrameEvents): void {
  target.jumped ||= src.jumped;
  target.landed ||= src.landed;
  target.slideStarted ||= src.slideStarted;
  target.slideEnded ||= src.slideEnded;
  target.wallRunStarted ||= src.wallRunStarted;
  target.wallRunEnded ||= src.wallRunEnded;
  target.vaultStarted ||= src.vaultStarted;
  target.mantleStarted ||= src.mantleStarted;
}

export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly camera: FirstPersonCamera;

  private accumulator = 0;
  private readonly respawnPosition = new THREE.Vector3();
  private respawnYaw = 0;

  constructor(
    world: CollisionWorld,
    private readonly input: InputManager,
    aspect: number,
  ) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
    this.camera = new FirstPersonCamera(aspect);
  }

  spawnAt(position: THREE.Vector3, yaw: number): void {
    this.physics.teleport(position);
    this.parkour.reset();
    this.camera.yaw = yaw;
    this.camera.pitch = 0;
    this.accumulator = 0;
    this.respawnPosition.copy(position);
    this.respawnYaw = yaw;
  }

  setCheckpoint(position: THREE.Vector3, yaw: number): void {
    this.respawnPosition.copy(position);
    this.respawnYaw = yaw;
  }

  respawn(): void {
    this.physics.teleport(this.respawnPosition);
    this.parkour.reset();
    this.camera.yaw = this.respawnYaw;
    this.camera.pitch = 0;
  }

  update(renderDt: number): ControllerFrameEvents {
    const events = emptyControllerEvents();

    const { dx, dy } = this.input.consumeMouseDelta();
    this.camera.applyMouseDelta(dx, dy);

    const parkourInput = this.readParkourInput();

    if (this.input.wasJustPressed('KeyR')) {
      this.respawn();
      events.respawned = true;
    }

    this.accumulator = Math.min(this.accumulator + renderDt, MAX_ACCUMULATED_DT);
    while (this.accumulator >= FIXED_DT) {
      const stepEvents = this.parkour.update(FIXED_DT, parkourInput, this.camera.yaw);
      mergeEvents(events, stepEvents);
      this.accumulator -= FIXED_DT;

      if (this.physics.position.y < MOVEMENT.fallRespawnY) {
        this.respawn();
        events.fellOut = true;
        break;
      }
    }

    this.input.endFrame();

    this.camera.update(renderDt, this.physics.position, {
      grounded: this.physics.grounded,
      horizontalSpeed: this.parkour.horizontalSpeed(),
      strafeInput: parkourInput.right,
      wallRunSide: this.parkour.wallRunSide,
      state: this.parkour.state,
      scriptedType: this.parkour.scriptedType,
      scriptedProgress: this.parkour.scriptedProgress,
      bodyHeight: this.physics.height,
      events,
    });

    return events;
  }

  private readParkourInput(): ParkourInput {
    const forward = (this.input.isDown('KeyW') ? 1 : 0) - (this.input.isDown('KeyS') ? 1 : 0);
    const right = (this.input.isDown('KeyD') ? 1 : 0) - (this.input.isDown('KeyA') ? 1 : 0);
    const slideHeld = this.input.isDown('ControlLeft') || this.input.isDown('ControlRight') || this.input.isDown('KeyC');
    const slidePressed =
      this.input.wasJustPressed('ControlLeft') || this.input.wasJustPressed('ControlRight') || this.input.wasJustPressed('KeyC');

    return {
      forward,
      right,
      sprint: this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight'),
      jumpPressed: this.input.wasJustPressed('Space'),
      jumpHeld: this.input.isDown('Space'),
      slidePressed,
      slideHeld,
      interactPressed: this.input.wasJustPressed('KeyE'),
    };
  }
}
