import * as THREE from "three";
import { Player, PLAYER_EYE_SLIDE, PLAYER_EYE_STAND, SPRINT_SPEED, WALK_SPEED } from "./PlayerPhysics";

const DEG = Math.PI / 180;

export interface CameraConfig {
  sensitivity: number;
  motionEnabled: boolean;
}

/**
 * Drives the THREE.PerspectiveCamera off the player's state:
 * - mouse look (pitch + yaw)
 * - speed-dependent FOV
 * - head bob at walk/sprint
 * - strafe roll
 * - wall-run tilt
 * - landing dip
 * - slide height easing
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  config: CameraConfig;

  // Smooth values
  private currentEyeHeight: number;
  private currentFov: number;
  private currentRoll = 0;
  private currentWallTilt = 0;
  private bobT = 0;
  private landDip = 0;
  private landDipVel = 0;
  private vaultSway = 0;

  constructor(private player: Player, aspect: number, config: CameraConfig) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.1, 1200);
    this.camera.rotation.order = "YXZ";
    this.config = config;
    this.currentEyeHeight = player.eyeHeight;
    this.currentFov = 78;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Apply accumulated mouse delta. */
  applyMouse(dx: number, dy: number): void {
    const s = 0.0022 * this.config.sensitivity;
    this.player.yaw -= dx * s;
    this.player.pitch -= dy * s;
    const maxPitch = Math.PI / 2 - 0.03;
    if (this.player.pitch > maxPitch) this.player.pitch = maxPitch;
    if (this.player.pitch < -maxPitch) this.player.pitch = -maxPitch;
  }

  /** Called each visual frame (not necessarily physics tick). */
  update(dt: number): void {
    const p = this.player;
    const motion = this.config.motionEnabled;

    // --- Eye height smoothing (slide crouch) ---
    const targetEye = p.eyeHeight;
    this.currentEyeHeight += (targetEye - this.currentEyeHeight) * Math.min(1, dt * 14);

    // --- FOV: linear from base at walk to boosted at sprint ---
    const sp = p.horizontalSpeed();
    const t = Math.max(0, Math.min(1, (sp - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED + 2)));
    const targetFov = 78 + t * 14; // up to 92
    const wallBoost = p.state === "wallrun" ? 4 : 0;
    this.currentFov += (targetFov + wallBoost - this.currentFov) * Math.min(1, dt * 6);
    if (Math.abs(this.currentFov - this.camera.fov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // --- Head bob ---
    const grounded = p.grounded && (p.state === "ground" || p.state === "slide");
    let bobOffY = 0, bobOffX = 0;
    if (motion && grounded && sp > 0.5) {
      const freq = 1.7 + (sp / SPRINT_SPEED) * 2.1; // 1.7..~4
      this.bobT += dt * freq * Math.PI * 2;
      const amp = 0.012 + (sp / SPRINT_SPEED) * 0.025; // 1.2..3.7 cm
      bobOffY = -Math.abs(Math.sin(this.bobT)) * amp;
      bobOffX = Math.cos(this.bobT) * amp * 0.5;
    } else {
      // Decay bob phase slowly
      this.bobT *= 0.98;
    }

    // --- Roll from strafing (based on lateral velocity relative to facing) ---
    const faceX = -Math.sin(p.yaw);
    const faceZ = -Math.cos(p.yaw);
    const rightX = -faceZ;
    const rightZ = faceX;
    const lateralVel = p.velocity.x * rightX + p.velocity.z * rightZ;
    const rollTarget = motion ? THREE.MathUtils.clamp(-lateralVel / SPRINT_SPEED, -1, 1) * 2 * DEG : 0;
    this.currentRoll += (rollTarget - this.currentRoll) * Math.min(1, dt * 7);

    // --- Wall tilt ---
    let wallTarget = 0;
    if (p.state === "wallrun" && motion) {
      wallTarget = p.wallSide * 14 * DEG;
    }
    this.currentWallTilt += (wallTarget - this.currentWallTilt) * Math.min(1, dt * 10);

    // --- Landing dip (spring) ---
    if (motion && p.landImpact > 0) {
      this.landDipVel -= p.landImpact * 3.0;
      p.landImpact = 0;
    }
    // Spring equation: f = -k*x - c*v
    const k = 60;
    const c = 10;
    const force = -k * this.landDip - c * this.landDipVel;
    this.landDipVel += force * dt;
    this.landDip += this.landDipVel * dt;
    if (Math.abs(this.landDip) < 0.0005 && Math.abs(this.landDipVel) < 0.01) {
      this.landDip = 0;
      this.landDipVel = 0;
    }

    // --- Vault sway ---
    if (p.state === "vault" || p.state === "mantle") {
      const d = p.vaultDuration || 0.4;
      const t2 = Math.min(1, p.stateTime / d);
      this.vaultSway = Math.sin(t2 * Math.PI) * (p.state === "mantle" ? -0.14 : -0.08);
    } else {
      this.vaultSway *= 0.85;
      if (Math.abs(this.vaultSway) < 0.001) this.vaultSway = 0;
    }

    // --- Compose camera transform ---
    this.camera.position.set(
      p.position.x + (motion ? bobOffX : 0),
      p.position.y + this.currentEyeHeight + bobOffY + this.landDip + this.vaultSway,
      p.position.z,
    );
    this.camera.rotation.set(
      p.pitch,
      p.yaw,
      this.currentRoll + this.currentWallTilt,
      "YXZ",
    );
  }

  /** Immediately snap current camera transform to the player (used after respawn). */
  snapToPlayer(): void {
    const p = this.player;
    this.currentEyeHeight = p.eyeHeight;
    this.currentRoll = 0;
    this.currentWallTilt = 0;
    this.landDip = 0;
    this.landDipVel = 0;
    this.vaultSway = 0;
    this.bobT = 0;
    this.camera.position.set(p.position.x, p.position.y + p.eyeHeight, p.position.z);
    this.camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
  }

  getEyeHeightSmoothed(): number {
    return this.currentEyeHeight;
  }

  getFacing(): THREE.Vector3 {
    const p = this.player;
    return new THREE.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
  }

  static defaultForEyeHeight(stand: boolean): number {
    return stand ? PLAYER_EYE_STAND : PLAYER_EYE_SLIDE;
  }
}
