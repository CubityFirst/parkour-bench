import { Quaternion, Vector3 } from 'three';

/**
 * One complete pose. Everything is measured from the eyes, in a frame that is
 * upright and turned with the runner: +X right, +Y up, -Z ahead. Pairs list the
 * left side first.
 */
export class Pose {
  readonly hip = new Vector3();
  readonly torso = new Quaternion();
  /** Extra shoulder height (y) and reach (z), for hanging and pulling. */
  readonly shrug = new Vector3();
  readonly wrist = [new Vector3(), new Vector3()] as const;
  readonly hand = [new Quaternion(), new Quaternion()] as const;
  /** Direction each elbow points to. */
  readonly elbow = [new Vector3(), new Vector3()] as const;
  readonly ankle = [new Vector3(), new Vector3()] as const;
  readonly foot = [new Quaternion(), new Quaternion()] as const;
  /** Direction each knee points to. */
  readonly knee = [new Vector3(), new Vector3()] as const;
  /** Finger curl of the left (x) and right (y) hand, and handle size (z). */
  readonly grip = new Vector3();
  /** Grip bar of the cable trolley. */
  readonly handle = new Vector3();

  readonly vectors: readonly Vector3[] = [
    this.hip, this.shrug, this.grip, this.handle, ...this.wrist, ...this.elbow, ...this.ankle, ...this.knee,
  ];
  readonly rotations: readonly Quaternion[] = [this.torso, ...this.hand, ...this.foot];

  copy(other: Pose): void {
    this.vectors.forEach((vector, i) => vector.copy(other.vectors[i]));
    this.rotations.forEach((rotation, i) => rotation.copy(other.rotations[i]));
  }
}

const IDENTITY = new Quaternion();

/**
 * Joins animations without popping or lag. When the move changes, the gap
 * between what was on screen and the new pose is remembered and then faded
 * out on top of it, so fast motion inside a move is never smoothed away.
 */
export class PoseBlender {
  /** What should be drawn this frame. */
  readonly output = new Pose();
  private readonly vectorGaps = this.output.vectors.map(() => new Vector3());
  private readonly rotationGaps = this.output.rotations.map(() => new Quaternion());
  private rate = 12;

  /** Shows the target as it is, with no memory of earlier poses. */
  snap(target: Pose): void {
    this.output.copy(target);
    for (const gap of this.vectorGaps) gap.set(0, 0, 0);
    for (const gap of this.rotationGaps) gap.identity();
  }

  /** Starts fading from the current output to a target of a new move. */
  begin(target: Pose, rate: number): void {
    this.rate = rate;
    this.vectorGaps.forEach((gap, i) => gap.subVectors(this.output.vectors[i], target.vectors[i]));
    this.rotationGaps.forEach((gap, i) => gap.copy(target.rotations[i]).invert().premultiply(this.output.rotations[i]));
  }

  update(target: Pose, dt: number): void {
    const keep = Math.exp(-this.rate * dt);
    this.vectorGaps.forEach((gap, i) => {
      this.output.vectors[i].addVectors(target.vectors[i], gap.multiplyScalar(keep));
    });
    this.rotationGaps.forEach((gap, i) => {
      gap.slerp(IDENTITY, 1 - keep);
      this.output.rotations[i].multiplyQuaternions(gap, target.rotations[i]);
    });
  }
}
