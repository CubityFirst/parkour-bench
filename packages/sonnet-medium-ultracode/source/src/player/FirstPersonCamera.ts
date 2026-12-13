import * as THREE from 'three';
import { MOVE } from './Config';
import type { PlayerController } from './PlayerController';

const BASE_FOV = 76;

/**
 * FirstPersonCamera - mouse look plus every bit of camera feedback:
 * head bob, strafe roll, wall-run tilt, speed FOV, landing impact, slide
 * lowering and vault / mantle motion. Everything except mouse look scales with
 * `motionScale` so players can reduce camera motion.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private roll = 0;
  private fov = BASE_FOV;
  private eye = 1.62;
  private smoothFeetY = 0;
  private bobAmount = 0;
  private landOffset = 0;
  private landVel = 0;
  private takeoff = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private lookX = 0;
  private lookY = 0;

  /** world-space eye position this frame (used by the body renderer / audio) */
  readonly eyePosition = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 3500);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Called with raw mouse pixels each frame; light smoothing keeps fast flicks clean. */
  look(dx: number, dy: number, dt: number, sensitivity: number): void {
    this.lookX += dx; this.lookY += dy;
    const k = 1 - Math.exp(-dt / 0.012);
    const ax = this.lookX * k, ay = this.lookY * k;
    this.lookX -= ax; this.lookY -= ay;
    this.yaw -= ax * sensitivity;
    this.pitch -= ay * sensitivity;
    const lim = Math.PI / 2 - 0.02;
    this.pitch = Math.max(-lim, Math.min(lim, this.pitch));
  }

  /** Instantly face a direction (respawn). */
  setLook(yaw: number, pitch = 0): void {
    this.yaw = yaw; this.pitch = pitch; this.lookX = this.lookY = 0;
  }

  onLand(impact: number, motionScale: number): void {
    this.landVel -= Math.min(5.5, impact * 0.32) * motionScale;
  }

  onJump(motionScale: number): void {
    this.takeoff = 1 * motionScale;
  }

  snapTo(feetY: number): void {
    this.smoothFeetY = feetY;
    this.landOffset = this.landVel = 0;
  }

  update(dt: number, player: PlayerController, alpha: number, moveX: number, motionScale: number): void {
    const p = player.physics;
    const x = player.prevX + (p.x - player.prevX) * alpha;
    const yRaw = player.prevY + (p.y - player.prevY) * alpha;
    const z = player.prevZ + (p.z - player.prevZ) * alpha;

    // smooth out step-ups and small pops while standing on something
    const scripted = player.mode === 'vault' || player.mode === 'mantle';
    if (p.grounded && !scripted && Math.abs(yRaw - this.smoothFeetY) < 0.6) {
      this.smoothFeetY += (yRaw - this.smoothFeetY) * (1 - Math.exp(-26 * dt));
    } else {
      this.smoothFeetY = yRaw;
    }

    // stance height (slide lowers the eye smoothly)
    this.eye += (player.targetEyeHeight - this.eye) * (1 - Math.exp(-(player.mode === 'slide' ? 16 : 9) * dt));

    const speed = player.speed;
    const speed01 = Math.min(1, speed / MOVE.sprintSpeed);

    // head bob only while running on the ground
    const bobTarget = p.grounded && player.mode === 'normal' && speed > 1.2 ? speed01 : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * (1 - Math.exp(-8 * dt));
    const phase = player.stridePhase;
    const bobY = Math.sin(phase * 2) * 0.03 * this.bobAmount * motionScale;
    const bobX = Math.sin(phase) * 0.018 * this.bobAmount * motionScale;

    // landing / takeoff spring
    const k = 220, c = 17;
    this.landVel += (-k * this.landOffset - c * this.landVel) * dt;
    this.landOffset += this.landVel * dt;
    if (this.takeoff > 0) { this.landVel += this.takeoff * 0.9; this.takeoff = 0; }
    const landY = Math.max(-0.28, Math.min(0.12, this.landOffset));

    // roll: strafing lean + wall-run tilt (towards the wall)
    const strafeTarget = -moveX * 0.022 * speed01 * motionScale;
    this.strafeRoll += (strafeTarget - this.strafeRoll) * (1 - Math.exp(-7 * dt));
    const wallTarget = -player.wallSide * 0.13 * motionScale;
    this.wallRoll += (wallTarget - this.wallRoll) * (1 - Math.exp(-9 * dt));

    // vault / mantle procedural motion
    let scriptY = 0, scriptPitch = 0, scriptRoll = 0;
    if (scripted) {
      const u = player.scriptProgress;
      const s = Math.sin(Math.PI * u);
      if (player.mode === 'vault') {
        scriptY = -0.13 * s * motionScale;
        scriptPitch = -0.1 * s * motionScale;
        scriptRoll = Math.sin(u * Math.PI * 2) * 0.025 * motionScale;
      } else {
        scriptY = -0.08 * s * motionScale;
        scriptPitch = 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * motionScale;
      }
    }

    const slideRoll = player.mode === 'slide' ? 0.018 * motionScale : 0;

    this.roll = this.strafeRoll + this.wallRoll + scriptRoll + slideRoll;

    // FOV widens with speed (slide + wall-run get a little extra)
    const fovKick = (Math.max(0, (speed - 6) / (MOVE.sprintSpeed - 6)) * 13 + (player.mode === 'slide' ? 3 : 0) + (player.mode === 'wallrun' ? 3 : 0)) * motionScale;
    this.fov += (BASE_FOV + fovKick - this.fov) * (1 - Math.exp(-5 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw);
    // bobX is applied along the camera's right vector
    this.eyePosition.set(
      x + cosY * bobX,
      this.smoothFeetY + this.eye + bobY + landY + scriptY,
      z - sinY * bobX,
    );
    this.camera.position.copy(this.eyePosition);
    this.camera.rotation.set(this.pitch + scriptPitch + landY * 0.25, this.yaw, this.roll, 'YXZ');
  }
}
