import * as THREE from 'three';
import { PlayerPhysics, PlayerState } from './PlayerPhysics';
import { FirstPersonCamera } from './FirstPersonCamera';

export class ParkourSystem {
  private physics: PlayerPhysics;
  private camera: FirstPersonCamera;

  constructor(physics: PlayerPhysics, camera: FirstPersonCamera) {
    this.physics = physics;
    this.camera = camera;
  }

  public update(dt: number): void {
    // Parkour system handles input-based actions
    // Most logic is in PlayerPhysics fixedUpdate
  }

  public onJump(): void {
    this.physics.requestJump();
  }

  public onJumpRelease(): void {
    this.physics.releaseJump();
  }

  public onSlide(): void {
    this.physics.requestSlide();
  }

  public onVault(): void {
    this.physics.requestVault();
  }

  public onWallRunJump(): void {
    this.physics.requestWallRunJump();
  }

  public getPhysics(): PlayerPhysics {
    return this.physics;
  }

  public getCamera(): FirstPersonCamera {
    return this.camera;
  }
}