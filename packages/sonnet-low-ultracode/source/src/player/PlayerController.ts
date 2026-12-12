/**
 * PlayerController - glues input, physics, parkour moves, the first-person camera and the view model.
 *
 * Physics run in fixed steps (Game accumulates time); rendering interpolates between the last two
 * physics states so motion stays smooth at any display refresh rate.
 */
import * as THREE from 'three';
import type { Input } from '../input/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics, PlayerInput, BodyEvent, TUNING } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ViewModel } from './ViewModel';

export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly cam: FirstPersonCamera;
  readonly view = new ViewModel();

  onEvent: (e: BodyEvent) => void = () => {};
  onFootstep: (speed: number) => void = () => {};

  private prevX = 0; private prevY = 0; private prevZ = 0;
  private stepOffset = 0;
  private stepDist = 0;

  constructor(world: CollisionWorld, private input: Input, aspect: number) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.body, world);
    this.cam = new FirstPersonCamera(aspect);
  }

  get camera(): THREE.PerspectiveCamera { return this.cam.camera; }
  get speed(): number { return this.body.speed; }

  respawn(x: number, y: number, z: number, yaw: number): void {
    this.body.teleport(x, y, z);
    this.parkour.reset();
    this.prevX = x; this.prevY = y; this.prevZ = z;
    this.cam.setLook(yaw, 0);
    this.cam.reset();
    this.stepOffset = 0;
    this.stepDist = 0;
    this.input.clearLatched();
  }

  private buildInput(): PlayerInput {
    const i = this.input;
    const on = i.enabled;
    return {
      moveX: on ? (i.isDown('KeyD') ? 1 : 0) - (i.isDown('KeyA') ? 1 : 0) : 0,
      moveZ: on ? (i.isDown('KeyW') ? 1 : 0) - (i.isDown('KeyS') ? 1 : 0) : 0,
      yaw: this.cam.yaw,
      sprint: on && i.isDown('ShiftLeft', 'ShiftRight'),
      jumpHeld: on && i.isDown('Space'),
      jumpPressed: on && i.consume('Space'),
      slideHeld: on && i.isDown('ControlLeft', 'ControlRight', 'KeyC'),
      slidePressed: on && i.consume('ControlLeft', 'ControlRight', 'KeyC'),
      vaultPressed: on && i.consume('KeyE'),
    };
  }

  /** One fixed physics step. */
  fixedStep(dt: number): void {
    const b = this.body;
    this.prevX = b.x; this.prevY = b.y; this.prevZ = b.z;
    const inp = this.buildInput();
    if (!this.parkour.update(dt, inp)) b.step(dt, inp);

    this.stepOffset -= b.stepDy;
    b.stepDy = 0;

    // footsteps by distance travelled on the ground
    if (b.mode === 'ground' && b.onGround) {
      this.stepDist += b.speed * dt;
      const stride = b.speed > 8 ? 2.5 : 1.9;
      if (this.stepDist > stride) { this.stepDist = 0; this.onFootstep(b.speed); }
    } else if (b.mode !== 'slide') this.stepDist = 0;

    for (const e of b.events) {
      if (e.type === 'land') this.cam.kick(-Math.min(2.4, e.impact * 0.11));
      else if (e.type === 'jump' || e.type === 'wallJump') this.cam.kick(0.55);
      else if (e.type === 'slideStart') this.cam.kick(-0.5);
      this.onEvent(e);
    }
    b.events.length = 0;
  }

  /** Per-frame: look input, camera and view model. */
  frame(dt: number, alpha: number, aspect: number): void {
    const look = this.input.takeLook();
    if (this.input.enabled) this.cam.addLook(look.dx, look.dy);

    this.stepOffset *= Math.exp(-dt * 14);
    const b = this.body;
    const x = this.prevX + (b.x - this.prevX) * alpha;
    const y = this.prevY + (b.y - this.prevY) * alpha;
    const z = this.prevZ + (b.z - this.prevZ) * alpha;
    const yaw = this.cam.yaw;
    const lateral = b.vx * Math.cos(yaw) + b.vz * -Math.sin(yaw);
    const wall = this.parkour.wallSide;
    const actionProgress = this.parkour.actionProgress;

    this.cam.update(dt, {
      x, y, z, eyeHeight: b.eyeHeight, speed: b.speed, lateralSpeed: lateral,
      onGround: b.onGround, mode: b.mode, wallSide: wall, actionProgress, stepOffset: this.stepOffset,
    });
    this.view.update({
      dt, pitch: this.cam.effectivePitch, yaw, roll: this.cam.roll, fovAspect: aspect,
      eyeHeight: this.cam.camera.position.y - y, speed: b.speed, bobPhase: this.cam.bobPhase,
      mode: b.mode, wallSide: wall, actionProgress, vy: b.vy, motionScale: this.cam.motionScale,
    });
  }

  /** Spawn-style placement (menu camera etc.). */
  static get standHeight(): number { return TUNING.standHeight; }
}
