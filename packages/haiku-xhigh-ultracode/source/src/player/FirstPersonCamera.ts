import * as THREE from 'three';
import { CAMERA_FAR, CAMERA_NEAR, FOV_BASE, FOV_SPRINT_BONUS, SPRINT_SPEED, WALK_SPEED } from '../config';

/** Snapshot of the player state the camera reads each render frame. */
export interface CameraFeed {
  /** Interpolated feet position. */
  x: number;
  y: number;
  z: number;
  /** Collider height; the eye sits a fixed distance below the top, so slides lower the view. */
  bodyHeight: number;
  horizontalSpeed: number;
  grounded: boolean;
  /** -1..1 strafe input, used for camera roll. */
  strafe: number;
  wallSide: number;
  climbProgress: number;
  climbing: boolean;
  stride: number;
}

export interface CameraSettings {
  sensitivity: number;     // multiplier, 1 = default
  reducedMotion: boolean;
}

const LOOK_SCALE = 0.0021;     // radians per pixel at sensitivity 1
const PITCH_LIMIT = 1.45;
const EYE_BELOW_TOP = 0.18;    // eye height = collider height - this
const BOB_FREQ = 9.5;          // radians per metre of travel for the step cycle
const SETTLE_RATE = 10;        // per second, smoothing for roll and FOV

/**
 * First-person camera. Mouse look is applied immediately; movement feedback
 * (bob, roll, FOV, landing dip, vault dip) is derived from the player state.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  private yaw = 0;
  private pitch = 0;
  private settings: CameraSettings = { sensitivity: 1, reducedMotion: false };

  private roll = 0;
  private fov = FOV_BASE;
  private landingDip = 0;      // metres, decays
  private landingPitch = 0;    // radians, decays
  private takeoffPitch = 0;    // radians, decays

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(FOV_BASE, aspect, CAMERA_NEAR, CAMERA_FAR);
    this.camera.rotation.order = 'YXZ';
  }

  setSettings(settings: CameraSettings): void {
    this.settings = { ...settings };
  }

  setYaw(yaw: number): void {
    this.yaw = yaw;
  }

  /** Current heading, used by movement so that input is relative to the view. */
  get heading(): number {
    return this.yaw;
  }

  /** Applies a raw mouse delta in pixels. */
  addLook(dx: number, dy: number): void {
    const k = LOOK_SCALE * this.settings.sensitivity;
    this.yaw -= dx * k;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch - dy * k));
  }

  /** Subtle dip and pitch kick on touchdown; bigger falls hit harder. */
  onLanding(fallSpeed: number): void {
    const strength = Math.min(1, Math.max(0, (fallSpeed - 3) / 13));
    const s = this.motionScale();
    this.landingDip = Math.max(this.landingDip, strength * 0.16 * s);
    this.landingPitch = Math.max(this.landingPitch, strength * 0.05 * s);
  }

  /** Small upward nod on takeoff. */
  onJump(): void {
    this.takeoffPitch = Math.max(this.takeoffPitch, 0.025 * this.motionScale());
  }

  update(dt: number, feed: CameraFeed): void {
    const s = this.motionScale();
    const speedT = Math.min(1, Math.max(0, (feed.horizontalSpeed - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED)));

    // Head bob from the distance walked on the ground. Scaled down when reduced motion is on.
    const bobAmp = feed.grounded && !feed.climbing ? (0.02 + 0.022 * speedT) * s : 0;
    const phase = feed.stride * BOB_FREQ;
    const bobY = Math.abs(Math.sin(phase)) * bobAmp - bobAmp * 0.5;
    const bobX = Math.cos(phase) * bobAmp * 0.5;

    // Vault / mantle: the view dips and tilts through the climb, then returns.
    const climbCurve = feed.climbing ? Math.sin(feed.climbProgress * Math.PI) : 0;
    const climbDip = climbCurve * 0.1 * s;

    // Roll: strafe lean plus wall tilt. Targets are eased so the change never snaps.
    const strafeRoll = -feed.strafe * 0.028 * s;
    const wallRoll = -feed.wallSide * 0.13 * s;
    const climbRoll = climbCurve * 0.05 * s * (feed.climbProgress < 0.5 ? 1 : -1);
    const targetRoll = strafeRoll + wallRoll + climbRoll;
    this.roll += (targetRoll - this.roll) * Math.min(1, SETTLE_RATE * dt);

    // FOV grows with speed. Reduced motion halves the effect.
    const fovTarget = FOV_BASE + speedT * FOV_SPRINT_BONUS * (this.settings.reducedMotion ? 0.5 : 1) + (feed.wallSide !== 0 ? 2 : 0);
    this.fov += (fovTarget - this.fov) * Math.min(1, 6 * dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Decays for impacts.
    this.landingDip *= Math.exp(-9 * dt);
    this.landingPitch *= Math.exp(-10 * dt);
    this.takeoffPitch *= Math.exp(-12 * dt);

    const eyeY = feed.y + feed.bodyHeight - EYE_BELOW_TOP;
    this.camera.position.set(
      feed.x + bobX,
      eyeY + bobY - this.landingDip - climbDip,
      feed.z,
    );

    const pitch = this.pitch - this.landingPitch + this.takeoffPitch + (feed.climbing ? 0.04 * climbCurve * s : 0);
    this.camera.rotation.set(pitch, this.yaw, this.roll);
  }

  private motionScale(): number {
    return this.settings.reducedMotion ? 0.3 : 1;
  }
}
