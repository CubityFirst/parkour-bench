import * as THREE from 'three';

/**
 * Two-bone inverse kinematics shared by arms and legs. Limb bones point along
 * their local -z; the joint hinges about local x and bends the outer bone
 * towards local +y, so the elbow or kneecap is on the -y side.
 */
export class LimbSolver {
  readonly joint = new THREE.Vector3();
  readonly end = new THREE.Vector3();
  readonly upper = new THREE.Quaternion();
  readonly lower = new THREE.Quaternion();
  /** Halfway between both bones, for a joint that keeps its volume when bent. */
  readonly middle = new THREE.Quaternion();

  private readonly upperLength: number;
  private readonly lowerLength: number;
  private readonly hinge = new THREE.Vector3(1, 0, 0);
  private readonly direction = new THREE.Vector3(0, 0, -1);
  private readonly bend = new THREE.Vector3();
  private readonly candidate = new THREE.Vector3();

  constructor(upperLength: number, lowerLength: number) {
    this.upperLength = upperLength;
    this.lowerLength = lowerLength;
  }

  /** `pole` is the direction the elbow or knee should point in. The end is pulled in when out of reach. */
  solve(root: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3): void {
    const { direction, hinge, bend, candidate, upperLength: a, lowerLength: b } = this;
    candidate.subVectors(target, root);
    let distance = candidate.length();
    if (distance > 1e-5) direction.copy(candidate).divideScalar(distance);
    distance = THREE.MathUtils.clamp(distance, Math.abs(a - b) + 0.04, (a + b) * 0.998);
    this.end.copy(root).addScaledVector(direction, distance);

    // A pole in line with the limb says nothing about the bend, so the previous hinge stays.
    candidate.crossVectors(pole, direction);
    if (candidate.lengthSq() > 1e-6) hinge.copy(candidate).normalize();
    else hinge.addScaledVector(direction, -hinge.dot(direction)).normalize();
    bend.crossVectors(direction, hinge).normalize();

    const along = (a * a - b * b + distance * distance) / (2 * distance);
    const outwards = Math.sqrt(Math.max(0, a * a - along * along));
    this.joint.copy(root).addScaledVector(direction, along).addScaledVector(bend, outwards);

    orient(candidate.subVectors(this.joint, root), hinge, this.upper);
    orient(candidate.subVectors(this.end, this.joint), hinge, this.lower);
    this.middle.slerpQuaternions(this.upper, this.lower, 0.5);
  }
}

const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();
const basis = new THREE.Matrix4();

function orient(boneDirection: THREE.Vector3, hinge: THREE.Vector3, target: THREE.Quaternion): void {
  axisZ.copy(boneDirection).normalize().negate();
  axisY.crossVectors(axisZ, hinge).normalize();
  target.setFromRotationMatrix(basis.makeBasis(hinge, axisY, axisZ));
}

/** Creates bones in a flat list under `parent`, bound at the given rest transforms. */
export function createSkeleton(parent: THREE.Object3D, rest: readonly { position: THREE.Vector3; quaternion?: THREE.Quaternion; parent?: number }[]): THREE.Skeleton {
  const bones: THREE.Bone[] = [];
  const inverses: THREE.Matrix4[] = [];
  for (const { position, quaternion = new THREE.Quaternion(), parent: parentIndex } of rest) {
    const bone = new THREE.Bone();
    const world = new THREE.Matrix4().compose(position, quaternion, new THREE.Vector3(1, 1, 1));
    const inverse = world.clone().invert();
    if (parentIndex === undefined) {
      parent.add(bone);
      world.decompose(bone.position, bone.quaternion, bone.scale);
    } else {
      bones[parentIndex].add(bone);
      world.premultiply(inverses[parentIndex]).decompose(bone.position, bone.quaternion, bone.scale);
    }
    bones.push(bone);
    inverses.push(inverse);
  }
  return new THREE.Skeleton(bones, inverses);
}

export function createSkinnedMesh(geometry: THREE.BufferGeometry, material: THREE.Material, skeleton: THREE.Skeleton): THREE.SkinnedMesh {
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.bind(skeleton, new THREE.Matrix4());
  // The rest-pose bounds say nothing about the posed limb, which is next to the camera anyway.
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
