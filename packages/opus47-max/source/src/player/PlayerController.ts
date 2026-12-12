import * as THREE from "three";
import { FirstPersonCamera } from "./FirstPersonCamera";
import { InputManager } from "./Input";
import { ParkourSystem } from "./ParkourSystem";
import { Player, PhysicsEvents, PlayerPhysics, PLAYER_EYE_STAND } from "./PlayerPhysics";
import { CollisionWorld } from "../world/CollisionWorld";

export class PlayerController {
  readonly player: Player;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly camera: FirstPersonCamera;

  constructor(
    world: CollisionWorld,
    aspect: number,
    events: PhysicsEvents,
    sensitivity: number,
    cameraMotion: boolean,
  ) {
    this.player = new Player();
    this.physics = new PlayerPhysics(this.player, world, events);
    this.parkour = new ParkourSystem(this.player, this.physics);
    this.camera = new FirstPersonCamera(this.player, aspect, {
      sensitivity,
      motionEnabled: cameraMotion,
    });
    // Initial position
    this.player.position.set(0, 0, 0);
    this.player.rebuildAABB();
    this.camera.snapToPlayer();
  }

  tickPhysics(dt: number, now: number, input: InputManager): void {
    const mouse = input.consumeMouse();
    this.camera.applyMouse(mouse.dx, mouse.dy);
    this.physics.tick(dt, input.state, now);
    this.parkour.tick(dt, input.state, now);
    input.consume();
  }

  updateFrame(dt: number): void {
    this.camera.update(dt);
  }

  respawnAt(position: THREE.Vector3, yaw: number): void {
    const p = this.player;
    p.position.copy(position);
    p.velocity.set(0, 0, 0);
    p.yaw = yaw;
    p.pitch = 0;
    p.standing = true;
    p.state = "ground";
    p.stateTime = 0;
    p.landImpact = 0;
    p.vaultStart = null;
    p.vaultEnd = null;
    p.jumpBufferedAt = -Infinity;
    p.lastGroundedAt = -Infinity;
    p.lastWallDetachAt = -Infinity;
    p.rebuildAABB();
    this.camera.snapToPlayer();
  }

  getEyeOffset(): number {
    return PLAYER_EYE_STAND; // static for UI use
  }
}
