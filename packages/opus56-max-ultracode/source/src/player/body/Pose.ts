import { Vector3 } from 'three';

/**
 * One hand or foot in the runner's own space: metres, x to the right, y up, -z
 * ahead, with the origin on the ground below the eyes.
 */
export class LimbPose {
  /** Wrist or ankle. */
  readonly at = new Vector3();
  /** Roughly where the elbow or knee points. */
  readonly bend = new Vector3();
  /** Where the fingers or toes point, and where the palm or sole faces. */
  readonly aim = new Vector3();
  readonly face = new Vector3();
  /** Hands: 0 for flat to 1 for a fist. Feet: radians the toes are bent up. */
  curl = 0;

  clear(): void {
    this.at.set(0, 0, 0);
    this.bend.set(0, 0, 0);
    this.aim.set(0, 0, 0);
    this.face.set(0, 0, 0);
    this.curl = 0;
  }

  scale(factor: number): void {
    this.at.multiplyScalar(factor);
    this.bend.multiplyScalar(factor);
    this.aim.multiplyScalar(factor);
    this.face.multiplyScalar(factor);
    this.curl *= factor;
  }

  add(other: LimbPose, weight: number): void {
    this.at.addScaledVector(other.at, weight);
    this.bend.addScaledVector(other.bend, weight);
    this.aim.addScaledVector(other.aim, weight);
    this.face.addScaledVector(other.face, weight);
    this.curl += other.curl * weight;
  }
}

/**
 * Everything that shapes the body at one moment. It holds positions and
 * directions instead of joint angles, so a weighted sum of two poses is a
 * sensible pose in between and moves can simply be cross-faded.
 */
export class Pose {
  /** Torso, in radians: leaning ahead, leaning to the left, turned to the left. */
  lean = 0;
  tilt = 0;
  turn = 0;
  /** Hips turned to the left. */
  hipTurn = 0;
  /** Left, then right. */
  readonly hands: readonly [LimbPose, LimbPose] = [new LimbPose(), new LimbPose()];
  readonly feet: readonly [LimbPose, LimbPose] = [new LimbPose(), new LimbPose()];

  clear(): void {
    this.lean = 0;
    this.tilt = 0;
    this.turn = 0;
    this.hipTurn = 0;
    for (const limb of [...this.hands, ...this.feet]) limb.clear();
  }

  add(other: Pose, weight: number): void {
    this.lean += other.lean * weight;
    this.tilt += other.tilt * weight;
    this.turn += other.turn * weight;
    this.hipTurn += other.hipTurn * weight;
    for (let side = 0; side < 2; side++) {
      this.hands[side]!.add(other.hands[side]!, weight);
      this.feet[side]!.add(other.feet[side]!, weight);
    }
  }
}
