import * as THREE from 'three';
import type { PlayerController } from './PlayerController';
import { PHYS } from './PlayerPhysics';

export type CameraMotion = 'full' | 'reduced' | 'off';

/**
 * Translates the physical player state into a first-person camera. All of the
 * "juice" lives here: speed FOV, footstep bob, strafe roll, wall-run tilt,
 * landing dip and vault pitch. Every effect is scaled by the motion setting.
 */
export class FirstPersonCamera {
  private currentFov: number;
  private roll = 0;
  private pitchOffset = 0;
  private yOffset = 0;
  private lastActionKind: string | null = null;
  private actionT = 0;

  motion: CameraMotion = 'full';

  constructor(
    public readonly camera: THREE.PerspectiveCamera,
    private readonly baseFov = 78,
  ) {
    this.currentFov = baseFov;
    camera.rotation.order = 'YXZ';
  }

  private get motionScale(): number {
    if (this.motion === 'off') return 0;
    if (this.motion === 'reduced') return 0.3;
    return 1;
  }

  update(dt: number, player: PlayerController, yaw: number, pitch: number): void {
    const s = this.motionScale;
    const speed = player.speed;
    const speedNorm = THREE.MathUtils.clamp((speed - 3) / (PHYS.sprintSpeed - 3), 0, 1);
    const onGround = player.grounded && !player.sliding;

    // ---- head bob: small, distance driven -------------------------------
    let bobY = 0;
    let bobX = 0;
    if (onGround && speed > 0.6) {
      const amp = (0.012 + speedNorm * 0.026) * s;
      bobY = Math.abs(Math.sin(player.bob)) * amp - amp * 0.5;
      bobX = Math.cos(player.bob * 0.5) * amp * 0.7;
    }

    // ---- landing dip ------------------------------------------------------
    const landDip = player.landingDip * s;
    // ---- slide crouch blur / vault lift -----------------------------------
    let vaultPitch = 0;
    if (player.action) {
      const p = player.actionProgress;
      if (player.action.kind === 'vault') {
        vaultPitch = -Math.sin(Math.PI * p) * 0.075 * s;
      } else {
        vaultPitch = -Math.sin(Math.PI * p) * 0.05 * s;
      }
      this.lastActionKind = player.action.kind;
      this.actionT = p;
    } else {
      this.lastActionKind = null;
    }

    this.pitchOffset = THREE.MathUtils.damp(this.pitchOffset, vaultPitch, 16, dt);
    this.yOffset = THREE.MathUtils.damp(this.yOffset, bobY - landDip * 0.35, 18, dt);

    // ---- roll: strafe lean + wall-run tilt --------------------------------
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const strafe = player.vel.x * rightX + player.vel.z * rightZ;
    const targetRoll =
      (THREE.MathUtils.clamp(-strafe * 0.004, -0.05, 0.05) + player.wallTilt) * s;
    this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 8, dt);

    // ---- position ---------------------------------------------------------
    const pos = player.pos;
    this.camera.position.set(pos.x + bobX, pos.y + player.eyeHeight + this.yOffset, pos.z);
    this.camera.rotation.set(pitch + this.pitchOffset, yaw, this.roll);

    // ---- fov ---------------------------------------------------------------
    const targetFov = this.baseFov + speedNorm * 16 * (this.motion === 'off' ? 0.5 : 1);
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 5, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  reset(): void {
    this.roll = 0;
    this.pitchOffset = 0;
    this.yOffset = 0;
    this.currentFov = this.baseFov;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  get debugState(): { roll: number; fov: number; kind: string | null; t: number } {
    return { roll: this.roll, fov: this.currentFov, kind: this.lastActionKind, t: this.actionT };
  }
}
