import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { MOVE } from './PlayerPhysics';

const UP = new THREE.Vector3(0, 1, 0);

/**
 * First-person camera: pointer-lock look, speed FOV, head bob, strafing
 * roll, wall-run tilt, landing dip and vault animation.
 *
 * All "extra" motion (bob/roll/fov) scales with the user's
 * reduce-motion setting.
 */
export class FirstPersonCamera {
  public camera: THREE.PerspectiveCamera;

  public yaw = 0;
  public pitch = 0;

  private roll = 0;
  private bobPhase = 0;
  private baseFov = 78;

  /** 0..1 — scaled down when the user opts into reduced camera motion. */
  public motionScale = 1;

  private pitchLimit = THREE.MathUtils.degToRad(85);

  private fwd = new THREE.Vector3();
  private rightV = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.1, 1400);
    this.camera.rotation.order = 'YXZ';
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Apply mouse look deltas (already sensitivity-scaled, in radians). */
  public addLook(dx: number, dy: number): void {
    this.yaw -= dx;
    this.pitch -= dy;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -this.pitchLimit, this.pitchLimit);
  }

  public setYaw(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
  }

  /**
   * Per-frame update. `dt` is the render delta (not the fixed physics step).
   */
  public update(player: PlayerController, dt: number): void {
    const m = this.motionScale;
    const speed = player.speed;

    this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.rightV.crossVectors(this.fwd, UP); // right-hand vector

    // ---------------- roll: strafe tilt + wall-run tilt + vault tilt ----
    let targetRoll = -player.strafeAmount * 0.03 * m;

    if (player.parkour.wallRunning) {
      // tilt toward the wall: +1 when the wall is on the right
      const dot = this.rightV.dot(player.parkour.wallRunNormal);
      targetRoll += dot * 0.17 * m;
    }

    if (player.parkour.vaultActive) {
      targetRoll += player.parkour.vaultProgress * 0.06 * m;
    }

    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 9);

    // ---------------- head bob ------------------------------------------
    const grounded = player.physics.grounded;
    if (grounded && speed > 1) {
      this.bobPhase += speed * dt * 1.55;
    }
    const bobAmp = grounded ? Math.min(1, speed / MOVE.sprintSpeed) * 0.022 * m : 0;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * bobAmp;
    const bobX = Math.sin(this.bobPhase) * bobAmp * 0.6;

    // ---------------- position ------------------------------------------
    const p = player.physics.position;
    this.camera.position.set(
      p.x + this.rightV.x * bobX,
      p.y + player.eyeHeight + bobY - player.landingDip,
      p.z + this.rightV.z * bobX
    );

    // ---------------- rotation ------------------------------------------
    this.camera.rotation.set(this.pitch, this.yaw, this.roll);

    // vault: slight pitch-up while going over the obstacle
    if (player.parkour.vaultActive) {
      this.camera.rotation.x += player.parkour.vaultProgress * 0.12 * m;
    }

    // ---------------- FOV -------------------------------------------------
    const speedNorm = THREE.MathUtils.clamp(
      (speed - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed),
      0,
      1
    );
    let targetFov = this.baseFov + speedNorm * 9 * m;
    if (player.parkour.sliding) targetFov += 3 * m;
    if (player.parkour.wallRunning) targetFov += 3 * m;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
    this.camera.updateProjectionMatrix();
  }
}