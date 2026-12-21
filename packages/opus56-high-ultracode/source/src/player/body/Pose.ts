import * as THREE from 'three';

/**
 * A full body pose. Every limb is described as if it were on the right-hand
 * side (+x is outwards); left limbs are mirrored when they are drawn. All
 * numbers live in one array so whole poses can be blended channel by channel.
 */
export interface ArmPose {
  /** Wrist position relative to the eye, upright and turned by yaw only. */
  wrist: Float32Array;
  /** Direction the elbow points in. */
  pole: Float32Array;
  /** Shoulder position in camera space. */
  shoulder: Float32Array;
  /** Bend of the four knuckles and of the four middle joints, index finger first, radians. */
  knuckles: Float32Array;
  middles: Float32Array;
  /** See DIGITS. */
  digits: Float32Array;
  rotation: THREE.Quaternion;
}

export const DIGITS = { spread: 0, thumbFold: 1, thumbOut: 2, thumbBend: 3 } as const;

export interface LegPose {
  /** Ball of the foot relative to the feet position on the ground. */
  ball: Float32Array;
  /** Direction the kneecap points in. */
  pole: Float32Array;
  /** See FOOT: angles in radians. */
  foot: Float32Array;
}

/** Positive pitch lifts the toes, positive yaw turns them outwards, positive roll turns the sole outwards. */
export const FOOT = { pitch: 0, yaw: 1, roll: 2, toe: 3 } as const;

/** Offsets into `trunk`: hip centre, then how far the torso leans back. */
export const TRUNK = { hipX: 0, hipY: 1, hipZ: 2, lean: 3 } as const;

const ARM_CHANNELS = 3 + 3 + 3 + 4 + 4 + 4;
const LEG_CHANNELS = 3 + 3 + 4;
const TRUNK_CHANNELS = 4;
export const CHANNEL_COUNT = 2 * (ARM_CHANNELS + LEG_CHANNELS) + TRUNK_CHANNELS;

export class BodyPose {
  readonly channels = new Float32Array(CHANNEL_COUNT);
  /** Left, right. */
  readonly arms: readonly [ArmPose, ArmPose];
  readonly legs: readonly [LegPose, LegPose];
  readonly trunk: Float32Array;

  constructor() {
    let offset = 0;
    const take = (count: number) => this.channels.subarray(offset, (offset += count));
    const arm = (): ArmPose => ({
      wrist: take(3), pole: take(3), shoulder: take(3), knuckles: take(4), middles: take(4), digits: take(4),
      rotation: new THREE.Quaternion(),
    });
    const leg = (): LegPose => ({ ball: take(3), pole: take(3), foot: take(4) });
    this.arms = [arm(), arm()];
    this.legs = [leg(), leg()];
    this.trunk = take(TRUNK_CHANNELS);
  }

  copy(other: BodyPose): void {
    this.channels.set(other.channels);
    for (let side = 0; side < 2; side++) this.arms[side].rotation.copy(other.arms[side].rotation);
  }
}

const MAX_CARRIED_SPEED = 3;

/**
 * Carries the difference between the old and the new motion across a change of
 * state and lets it die away like a critically damped spring. The new motion
 * plays at full precision from its first frame, so feet stay in step and
 * planted hands stay planted while the rest of the body catches up.
 */
export class PoseBlender {
  readonly output = new BodyPose();
  private readonly previous = new Float32Array(CHANNEL_COUNT);
  private readonly velocity = new Float32Array(CHANNEL_COUNT);
  private readonly offset = new Float32Array(CHANNEL_COUNT);
  private readonly offsetVelocity = new Float32Array(CHANNEL_COUNT);
  private readonly offsetRotation = [new THREE.Quaternion(), new THREE.Quaternion()];
  private readonly rotation = new THREE.Quaternion();
  private elapsed = Infinity;
  private stiffness = 12;

  snap(target: BodyPose): void {
    this.elapsed = Infinity;
    this.output.copy(target);
    this.previous.set(target.channels);
    this.velocity.fill(0);
  }

  /** Call when `target` jumps to a different motion; `stiffness` is in 1/s, higher settles sooner. */
  startTransition(target: BodyPose, stiffness: number): void {
    const { output } = this;
    for (let i = 0; i < CHANNEL_COUNT; i++) {
      this.offset[i] = output.channels[i] - target.channels[i];
      this.offsetVelocity[i] = this.velocity[i] * 0.4;
    }
    for (let side = 0; side < 2; side++) {
      const offset = this.offsetRotation[side].copy(target.arms[side].rotation).invert();
      offset.premultiply(output.arms[side].rotation);
      if (offset.w < 0) offset.set(-offset.x, -offset.y, -offset.z, -offset.w);
    }
    this.elapsed = 0;
    this.stiffness = stiffness;
  }

  update(target: BodyPose, dt: number): void {
    const { output, previous, velocity } = this;
    this.elapsed += dt;
    output.copy(target);
    const settled = this.elapsed * this.stiffness;
    if (settled < 12) {
      const decay = Math.exp(-settled);
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        const drift = this.offsetVelocity[i] + this.stiffness * this.offset[i];
        output.channels[i] += (this.offset[i] + drift * this.elapsed) * decay;
      }
      const remaining = (1 + settled) * decay;
      for (let side = 0; side < 2; side++) {
        this.rotation.identity().slerp(this.offsetRotation[side], remaining);
        output.arms[side].rotation.premultiply(this.rotation);
      }
    }
    if (dt > 0) {
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        velocity[i] = THREE.MathUtils.clamp((output.channels[i] - previous[i]) / dt, -MAX_CARRIED_SPEED, MAX_CARRIED_SPEED);
      }
    }
    previous.set(output.channels);
  }
}
