/**
 * Geometry helpers shared by the first-person arms and legs: placing limb meshes between joints,
 * solving a knee, and a small spring. Everything writes into caller-owned objects, so the
 * per-frame paths never allocate.
 */
import * as THREE from 'three';

const UNIT_Y = new THREE.Vector3(0, 1, 0);

const span = new THREE.Vector3();
const axisX = new THREE.Vector3();
const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();
const basis = new THREE.Matrix4();
const reachAxis = new THREE.Vector3();
const bend = new THREE.Vector3();

/**
 * Puts a limb mesh between two joints. The mesh is modelled from its origin along +Y over
 * `restLength`; it is stretched or shortened along its length to span the joints exactly, which
 * is what lets a hand stay on a surface the arm could not quite reach.
 */
export function spanLimb(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, restLength: number): void {
  span.subVectors(to, from);
  const length = span.length();
  mesh.position.copy(from);
  if (length > 1e-6) mesh.quaternion.setFromUnitVectors(UNIT_Y, span.divideScalar(length));
  mesh.scale.set(1, Math.max(length, 1e-3) / restLength, 1);
}

/**
 * Orientation of a part modelled with its length along -Z and its top along +Y (hand, shoe).
 * `forward` must be a unit vector; `up` only has to lean the right way.
 */
export function orientForwardUp(out: THREE.Quaternion, forward: THREE.Vector3, up: THREE.Vector3): THREE.Quaternion {
  axisZ.copy(forward).negate();
  axisX.crossVectors(up, axisZ);
  if (axisX.lengthSq() < 1e-10) {
    // `up` runs along `forward`: any sideways axis will do, the part just keeps its length.
    axisX.set(1, 0, 0).addScaledVector(axisZ, -axisZ.x);
    if (axisX.lengthSq() < 1e-10) axisX.set(0, 0, 1);
  }
  axisX.normalize();
  axisY.crossVectors(axisZ, axisX);
  basis.makeBasis(axisX, axisY, axisZ);
  return out.setFromRotationMatrix(basis);
}

/**
 * Finds the middle joint of a two-bone limb (the knee) from its end joints. `pole` is the
 * direction the joint bends toward. A tip that is out of reach is pulled in along the limb, and
 * one that is too close is pushed out, so the bones never have to change length.
 */
export function solveTwoBone(
  root: THREE.Vector3,
  tip: THREE.Vector3,
  pole: THREE.Vector3,
  upperLength: number,
  lowerLength: number,
  outJoint: THREE.Vector3,
): void {
  reachAxis.subVectors(tip, root);
  let distance = reachAxis.length();
  if (distance < 1e-6) {
    reachAxis.set(0, -1, 0);
    distance = 0;
  } else {
    reachAxis.divideScalar(distance);
  }
  const longest = (upperLength + lowerLength) * 0.999;
  const shortest = Math.abs(upperLength - lowerLength) + 1e-3;
  const reach = Math.min(Math.max(distance, shortest), longest);
  if (reach !== distance) tip.copy(root).addScaledVector(reachAxis, reach);

  // The joint sits on a circle around the root-to-tip line; the pole picks the point on it.
  const along = (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
  const height = Math.sqrt(Math.max(upperLength * upperLength - along * along, 0));
  bend.copy(pole).addScaledVector(reachAxis, -pole.dot(reachAxis));
  if (bend.lengthSq() < 1e-8) {
    bend.set(0, 0, -1).addScaledVector(reachAxis, reachAxis.z);
    if (bend.lengthSq() < 1e-8) bend.set(1, 0, 0);
  }
  bend.normalize();
  outJoint.copy(root).addScaledVector(reachAxis, along).addScaledVector(bend, height);
}

/** Longest step the spring integrates at once; longer frames are split so it stays stable. */
const SPRING_MAX_STEP = 1 / 120;

/** A value on a damped spring that rests at zero: kicked by events, it swings out and settles. */
export class DampedSpring {
  position = 0;
  velocity = 0;

  /**
   * @param frequency undamped angular frequency in rad/s
   * @param damping damping ratio (1 = no overshoot)
   */
  constructor(private readonly frequency: number, private readonly damping: number) {}

  kick(velocity: number): void {
    this.velocity += velocity;
  }

  step(dt: number): void {
    const stiffness = this.frequency * this.frequency;
    const drag = 2 * this.damping * this.frequency;
    let remaining = dt;
    while (remaining > 1e-6) {
      const h = Math.min(remaining, SPRING_MAX_STEP);
      this.velocity += (-stiffness * this.position - drag * this.velocity) * h;
      this.position += this.velocity * h;
      remaining -= h;
    }
  }

  reset(): void {
    this.position = 0;
    this.velocity = 0;
  }
}
