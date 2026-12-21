import * as THREE from 'three';
import { stepLength } from './PlayerController.ts';
import type { PlayerEvent, PlayerView } from './PlayerState.ts';
import { TUNING } from './Tuning.ts';

const DEG = Math.PI / 180;
const EYE_STANDING = 1.64;
const EYE_LOW = 0.72;
const EYE_VAULT = 1.32;

/** Second-order spring; settles on `target` without a hard stop. */
class Spring {
  value: number;
  velocity = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(value: number, frequency: number, dampingRatio: number) {
    this.value = value;
    this.stiffness = frequency * frequency;
    this.damping = 2 * dampingRatio * frequency;
  }

  update(target: number, dt: number): number {
    // Semi-implicit steps short enough to stay stable on slow frames.
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += (this.stiffness * (target - this.value) - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }

  reset(value: number): void {
    this.value = value;
    this.velocity = 0;
  }
}

/**
 * Places the camera at the runner's eyes and adds the motion that sells speed:
 * bob, lean, landing dip and field of view. None of it changes where the
 * player is aiming, and all of it fades out with the reduced-motion setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  baseFov = 72;
  reducedMotion = false;

  private readonly eye = new Spring(EYE_STANDING, 17, 1);
  private readonly dip = new Spring(0, 15, 0.62);
  private readonly roll = new Spring(0, 11, 0.95);
  private readonly tiltPitch = new Spring(0, 13, 0.85);
  private readonly fov = new Spring(72, 6, 1);
  private bobPhase = 0;
  private bobAmount = 0;
  private lastFeetY = 0;
  /** Left-over height of steps just climbed, eased out over a few frames. */
  private stepOffset = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 2400);
    this.camera.rotation.order = 'YXZ';
  }

  reset(view: PlayerView): void {
    this.eye.reset(EYE_STANDING);
    this.dip.reset(0);
    this.roll.reset(0);
    this.tiltPitch.reset(0);
    this.fov.reset(this.baseFov);
    this.bobAmount = 0;
    this.stepOffset = 0;
    this.lastFeetY = view.y;
  }

  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.dip.velocity -= 0.55;
        this.tiltPitch.velocity += 0.25;
        break;
      case 'land':
        this.dip.velocity -= Math.min(5.2, 0.5 + event.impact * 0.24);
        this.tiltPitch.velocity -= Math.min(1.1, event.impact * 0.055);
        break;
      case 'footstep':
        // Nudge the bob so its low point falls on the footstep.
        this.bobPhase += Math.sin(-2 * this.bobPhase) * 0.12;
        break;
      case 'mantle':
        this.dip.velocity -= 1.1;
        break;
      default:
        break;
    }
  }

  update(dt: number, view: PlayerView): void {
    const motion = this.reducedMotion ? 0 : 1;
    const softMotion = this.reducedMotion ? 0.25 : 1;

    const eyeTarget = view.mode === 'vault' ? EYE_VAULT : view.crouched ? EYE_LOW : EYE_STANDING;
    const eye = this.eye.update(eyeTarget, dt);

    // Small sudden changes in floor height are steps; hide them from the eye.
    const climbed = view.y - this.lastFeetY;
    this.lastFeetY = view.y;
    if (view.grounded && Math.abs(climbed) > 0.06 && Math.abs(climbed) < 0.5) this.stepOffset -= climbed;
    this.stepOffset *= Math.exp(-13 * dt);

    const onFoot = (view.mode === 'ground' && view.grounded) || view.mode === 'wallrun';
    const effort = Math.min(1, view.speed / TUNING.sprintSpeed);
    this.bobPhase = (this.bobPhase + view.speed * dt / stepLength(view.speed) * Math.PI) % (Math.PI * 2);
    this.bobAmount += ((onFoot ? effort : 0) - this.bobAmount) * (1 - Math.exp(-9 * dt));
    const bob = this.bobAmount * motion;
    const bobUp = (Math.abs(Math.sin(this.bobPhase)) - 0.6) * 0.052 * bob;
    const bobSide = Math.cos(this.bobPhase) * 0.026 * bob;

    const dip = Math.max(-0.42, this.dip.update(0, dt)) * softMotion;

    let rollTarget = -view.strafeSpeed * 0.0032;
    let pitchTarget = 0;
    if (view.mode === 'wallrun') rollTarget = view.wallSide * 8.5 * DEG;
    else if (view.mode === 'slide') rollTarget = 2.6 * DEG;
    else if (view.mode === 'vault') {
      rollTarget = -Math.sin(view.actionProgress * Math.PI) * 5 * DEG;
      pitchTarget = -Math.sin(view.actionProgress * Math.PI) * 5 * DEG;
    } else if (view.mode === 'mantle') {
      pitchTarget = (view.actionProgress < 0.45 ? 4 : -4) * DEG;
    }
    const roll = this.roll.update(rollTarget, dt) * softMotion + Math.cos(this.bobPhase) * 0.0035 * bob;
    const pitchKick = this.tiltPitch.update(pitchTarget, dt) * motion;

    const rush = smoothstep(TUNING.jogSpeed, TUNING.sprintSpeed + 1.5, view.speed);
    const zip = view.mode === 'zipline' ? 5 : 0;
    this.camera.fov = this.fov.update(this.baseFov + (rush * 9 + zip) * motion, dt);
    this.camera.updateProjectionMatrix();

    const { camera } = this;
    const sideX = Math.cos(view.yaw);
    const sideZ = -Math.sin(view.yaw);
    camera.position.set(
      view.x + sideX * bobSide,
      view.y + eye + this.stepOffset + bobUp + dip,
      view.z + sideZ * bobSide,
    );
    const limit = Math.PI / 2 - 0.01;
    camera.rotation.set(Math.min(limit, Math.max(-limit, view.pitch + pitchKick)), view.yaw, roll);
  }
}

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
