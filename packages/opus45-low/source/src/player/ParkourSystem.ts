import { PlayerPhysics } from './PlayerPhysics';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';

export class ParkourSystem {
  private physics: PlayerPhysics;
  private collision: CollisionWorld;
  private camera: FirstPersonCamera;

  constructor(physics: PlayerPhysics, collision: CollisionWorld, camera: FirstPersonCamera) {
    this.physics = physics;
    this.collision = collision;
    this.camera = camera;
  }

  tryVault(): boolean {
    const state = this.physics.state;
    if (state.vaulting || state.mantling || state.wallRunning) return false;

    const forward = this.camera.getForward();
    const vaultTarget = this.collision.findVaultTarget(
      state.position,
      forward,
      this.physics.PLAYER_HEIGHT
    );

    if (vaultTarget) {
      this.physics.startVault(vaultTarget.max.y);
      return true;
    }
    return false;
  }

  tryLedgeGrab(): boolean {
    const state = this.physics.state;
    if (state.grounded || state.vaulting || state.mantling) return false;

    const ledge = this.collision.findLedge(
      state.position,
      state.velocity,
      this.physics.PLAYER_HEIGHT
    );

    if (ledge && state.velocity.y < 0) {
      this.physics.startMantle(ledge.ledgeY);
      return true;
    }
    return false;
  }

  update(_dt: number): void {
    const state = this.physics.state;

    if (!state.grounded && state.velocity.y < -2) {
      this.tryLedgeGrab();
    }
  }
}
