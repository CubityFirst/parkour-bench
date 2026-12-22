import * as THREE from 'three';

/** Index of a body side. The left foot is foot 0 of the step cycle. */
export type Side = 0 | 1;
export const LEFT: Side = 0;
export const RIGHT: Side = 1;
export const SIDES = [LEFT, RIGHT] as const;

/** -1 for the left, +1 for the right side: the direction of that side on the body's X axis. */
export function sideSign(side: Side): 1 | -1 {
  return side === LEFT ? -1 : 1;
}

export interface ArmPose {
  wrist: THREE.Vector3;
  /** Direction from the wrist to the knuckles. */
  fingers: THREE.Vector3;
  /** Direction the palm faces. */
  palm: THREE.Vector3;
  /** Rough direction in which the elbow points. */
  elbow: THREE.Vector3;
  /** x: finger curl, y: thumb curl (both 0 = straight, 1 = fist), z: spread. */
  grip: THREE.Vector3;
}

export interface LegPose {
  ankle: THREE.Vector3;
  /** Direction the toes point. */
  toes: THREE.Vector3;
  /** Direction from the sole up through the instep. */
  instep: THREE.Vector3;
  /** x: upward bend of the toes in radians, y: how far the knee opens to the body's right. */
  bend: THREE.Vector3;
}

/**
 * A full-body pose in the body's own frame: origin between the feet, +X right, +Y up, -Z forward.
 * Limbs are described by where hands and feet are; Rig works out elbows and knees. Everything is a
 * vector, so poses can be blended channel by channel without knowing what the channels mean.
 */
export class BodyPose {
  readonly pelvis = new THREE.Vector3();
  /** Pelvis pitch, yaw, roll in radians. */
  readonly pelvisTurn = new THREE.Vector3();
  /** x: twist of the shoulders about the spine, y: shrug, z: 0..1 trolley in the hands. */
  readonly chest = new THREE.Vector3();
  readonly arms: readonly [ArmPose, ArmPose] = [createArm(), createArm()];
  readonly legs: readonly [LegPose, LegPose] = [createLeg(), createLeg()];
  readonly channels: readonly THREE.Vector3[];

  constructor() {
    this.channels = [
      this.pelvis,
      this.pelvisTurn,
      this.chest,
      ...this.arms.flatMap((arm) => [arm.wrist, arm.fingers, arm.palm, arm.elbow, arm.grip]),
      ...this.legs.flatMap((leg) => [leg.ankle, leg.toes, leg.instep, leg.bend]),
    ];
  }

  copy(other: BodyPose): void {
    this.channels.forEach((channel, i) => channel.copy(other.channels[i]));
  }

  /** Moves this pose towards another one by `weight`. */
  mix(other: BodyPose, weight: number): void {
    if (weight <= 0) return;
    this.channels.forEach((channel, i) => channel.lerp(other.channels[i], weight));
  }
}

/** Blends one limb; for moves where only the arms or only the legs do something special. */
export function mixLimb<T extends ArmPose | LegPose>(limb: T, other: T, weight: number): void {
  if (weight <= 0) return;
  for (const key of Object.keys(limb) as (keyof T)[]) {
    (limb[key] as THREE.Vector3).lerp(other[key] as THREE.Vector3, weight);
  }
}

function createArm(): ArmPose {
  return {
    wrist: new THREE.Vector3(),
    fingers: new THREE.Vector3(0, -1, 0),
    palm: new THREE.Vector3(1, 0, 0),
    elbow: new THREE.Vector3(0, 0, 1),
    grip: new THREE.Vector3(),
  };
}

function createLeg(): LegPose {
  return {
    ankle: new THREE.Vector3(),
    toes: new THREE.Vector3(0, 0, -1),
    instep: new THREE.Vector3(0, 1, 0),
    bend: new THREE.Vector3(),
  };
}

/** How much of the limbs' momentum carries over into the next move. */
const FOLLOW_THROUGH = 0.55;

/**
 * Hides every switch between moves. Only the pose of the current move is ever computed; at a switch
 * the difference to what was on screen is remembered and then fades out like a damped spring, so
 * moves can interrupt each other at any time without a jump.
 */
export class PoseBlender {
  private readonly shown = new BodyPose();
  private readonly offsets = this.shown.channels.map(() => new THREE.Vector3());
  private readonly offsetVelocity = this.shown.channels.map(() => new THREE.Vector3());
  private readonly velocity = this.shown.channels.map(() => new THREE.Vector3());
  private frequency = 12;
  private started = false;

  /** The next pose is shown as it is. */
  reset(): void {
    this.started = false;
  }

  /** Call when `next` belongs to a different move than the pose shown last. */
  switchTo(next: BodyPose, frequency: number): void {
    if (!this.started) return;
    this.frequency = frequency;
    next.channels.forEach((channel, i) => {
      this.offsets[i].subVectors(this.shown.channels[i], channel);
      this.offsetVelocity[i].copy(this.velocity[i]).multiplyScalar(FOLLOW_THROUGH);
    });
  }

  /** Applies what is left of the offsets to `pose`, in place. */
  apply(pose: BodyPose, dt: number): void {
    if (!this.started) {
      this.offsets.forEach((offset) => offset.set(0, 0, 0));
      this.offsetVelocity.forEach((velocity) => velocity.set(0, 0, 0));
      this.velocity.forEach((velocity) => velocity.set(0, 0, 0));
      this.shown.copy(pose);
      this.started = true;
      return;
    }
    const decay = Math.exp(-this.frequency * dt);
    pose.channels.forEach((channel, i) => {
      const offset = this.offsets[i];
      const velocity = this.offsetVelocity[i];
      // Critically damped, in closed form (see DampedSpring).
      slope.copy(velocity).addScaledVector(offset, this.frequency);
      offset.addScaledVector(slope, dt).multiplyScalar(decay);
      velocity.addScaledVector(slope, -this.frequency * dt).multiplyScalar(decay);
      channel.add(offset);
      if (dt > 0) this.velocity[i].subVectors(channel, this.shown.channels[i]).divideScalar(dt);
    });
    this.shown.copy(pose);
  }
}

const slope = new THREE.Vector3();
