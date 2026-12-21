import * as THREE from 'three';
import type { BodyMaterials } from './BodyMaterials.ts';
import { createSkeleton, createSkinnedMesh, LimbSolver } from './Limb.ts';
import { FOOT } from './Pose.ts';
import type { LegPose } from './Pose.ts';
import { addShoe, ANKLE_HEIGHT, BALL_Z, shoeSkin } from './ShoeModel.ts';
import { SkinnedGeometryBuilder, stationsBetween } from './SkinnedGeometryBuilder.ts';
import type { SkinWeights } from './SkinnedGeometryBuilder.ts';

const THIGH = 0.435;
const SHIN = 0.42;
const ANKLE_Z = -(THIGH + SHIN);
/** Hip joints sit this far either side of the hip centre. */
const HIP_HALF_WIDTH = 0.088;

const BONE = { thigh: 0, knee: 1, shin: 2, foot: 3, toes: 4 } as const;
const BONE_COUNT = 5;

export const TROUSERS = new THREE.Color(0xc9cdd2);
const TROUSERS_FOLD = new THREE.Color(0x98a0aa);
const SOCK = new THREE.Color(0x23272d);

export interface LegGeometry {
  trousers: THREE.BufferGeometry;
  shoe: THREE.BufferGeometry;
}

const smoothstep = THREE.MathUtils.smoothstep;
const bump = (value: number, centre: number, width: number) => Math.exp(-(((value - centre) / width) ** 2));

const HEM_END = ANKLE_Z + 0.012;
const HEM_START = HEM_END + 0.036;

function trouserRadius(z: number, angle: number, target: { x: number; y: number }): void {
  const s = -z;
  const back = Math.max(0, Math.sin(angle));
  const front = Math.max(0, -Math.sin(angle));
  let radius = THREE.MathUtils.lerp(0.094, 0.069, smoothstep(s, 0.0, 0.42));
  radius = THREE.MathUtils.lerp(radius, 0.060, smoothstep(s, 0.52, 0.80));
  radius += 0.007 * back * bump(s, 0.56, 0.10);
  radius += 0.006 * front * bump(s, THIGH, 0.06);
  // Knee creases at the back, a long diagonal drape down the thigh and rolls of cloth over the hem.
  const partial = 0.5 + 0.5 * Math.sin(angle + z * 31 + 0.4);
  radius += 0.0055 * bump(s, THIGH, 0.075) * (0.15 + back) * Math.sin(z * 130 + 1.2 * Math.cos(angle * 2));
  radius += 0.0070 * bump(s, 0.765, 0.048) * (0.25 + 0.75 * partial) * Math.sin(z * 135 + 2.0 * Math.sin(angle + 0.5) + 0.8 * Math.cos(angle * 2));
  radius += 0.0036 * Math.sin(z * 27 + angle * 2 + 0.6) + 0.0024 * Math.sin(z * 49 - angle * 3 + 2);
  // Sewn seam around the lower thigh.
  radius -= 0.0030 * bump(z + 0.05 * Math.cos(angle) * 0.35, -0.335, 0.0032);
  const intoHem = smoothstep(s, -HEM_START - 0.012, -HEM_START + 0.004);
  radius = THREE.MathUtils.lerp(radius, 0.047, intoHem);
  radius -= 0.014 * smoothstep(s, -HEM_END - 0.007, -HEM_END) ** 2;
  target.x = radius;
  target.y = radius * 1.04;
}

const trouserSkin: SkinWeights = (_x, _y, z, weights) => {
  const s = -z;
  const pastStart = smoothstep(s, THIGH - 0.085, THIGH - 0.004);
  const pastEnd = smoothstep(s, THIGH + 0.004, THIGH + 0.085);
  weights[BONE.thigh] = 1 - pastStart;
  weights[BONE.knee] = pastStart * (1 - pastEnd);
  weights[BONE.shin] = pastEnd;
};

/** Shoe space (toes along -z, y up) to the straight rest leg, whose front faces -y. */
const SHOE_TO_LEG = new THREE.Matrix4().makeBasis(
  new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0),
).setPosition(0, 0, ANKLE_Z);

export function createLegGeometry(): LegGeometry {
  const seam = (z: number) => bump(z, -0.335, 0.006);
  const trousers = new SkinnedGeometryBuilder(BONE_COUNT).addTube({
    stations: [
      ...stationsBetween(0.03, -0.30, 18), ...stationsBetween(-0.304, -0.365, 20), ...stationsBetween(-0.373, HEM_START + 0.010, 46),
      ...stationsBetween(HEM_START + 0.007, HEM_END, 11),
    ],
    segments: 32,
    radius: trouserRadius,
    skin: trouserSkin,
    color: (x, y, z, target) => {
      const crease = 0.7 * bump(-z, THIGH, 0.05) * smoothstep(y, 0.02, 0.07)
        + 0.8 * bump(z, HEM_START + 0.004, 0.009)
        + 0.55 * seam(z + 0.05 * (x / 0.075) * 0.35);
      target.copy(TROUSERS).lerp(TROUSERS_FOLD, Math.min(1, crease));
    },
  });

  const shoe = new SkinnedGeometryBuilder(BONE_COUNT);
  addShoe(shoe, shoeSkin(BONE.foot, BONE.toes), SHOE_TO_LEG);
  shoe.addTube({
    stations: stationsBetween(ANKLE_Z + 0.11, ANKLE_Z - 0.02, 14),
    segments: 20,
    radius: (_z, _angle, target) => {
      target.x = 0.032;
      target.y = 0.036;
    },
    color: SOCK,
    skin: (_x, _y, z, weights) => {
      weights[BONE.shin] = smoothstep(z, ANKLE_Z + 0.005, ANKLE_Z + 0.06);
      weights[BONE.foot] = 1 - weights[BONE.shin];
    },
  });
  return { trousers: trousers.build(), shoe: shoe.build() };
}

/** One posable leg. Poses are for a right leg; the left one sits in a mirrored group. */
export class LegRig {
  readonly root = new THREE.Group();
  private readonly solver = new LimbSolver(THIGH, SHIN);
  private readonly skeleton: THREE.Skeleton;
  private readonly bones: THREE.Bone[];
  private readonly toeRest: THREE.Quaternion;
  private readonly hip = new THREE.Vector3();
  private readonly ankle = new THREE.Vector3();
  private readonly pole = new THREE.Vector3();
  private readonly foot = new THREE.Quaternion();
  private readonly toes = new THREE.Quaternion();
  private readonly angles = new THREE.Euler();

  constructor(geometry: LegGeometry, materials: BodyMaterials, side: -1 | 1) {
    this.root.scale.x = side;
    const knee = new THREE.Vector3(0, 0, -THIGH);
    const ankle = new THREE.Vector3(0, 0, ANKLE_Z);
    const shoeRotation = new THREE.Quaternion().setFromRotationMatrix(SHOE_TO_LEG);
    const skeleton = createSkeleton(this.root, [
      { position: new THREE.Vector3() }, { position: knee }, { position: knee },
      { position: ankle, quaternion: shoeRotation },
      { position: new THREE.Vector3(0, -ANKLE_HEIGHT + 0.02, BALL_Z).applyMatrix4(SHOE_TO_LEG), quaternion: shoeRotation, parent: BONE.foot },
    ]);
    this.skeleton = skeleton;
    this.bones = skeleton.bones;
    this.toeRest = this.bones[BONE.toes].quaternion.clone();
    this.root.add(
      createSkinnedMesh(geometry.trousers, materials.cloth, skeleton),
      createSkinnedMesh(geometry.shoe, materials.gear, skeleton),
    );
  }

  /** The hip centre and the pose are relative to the feet position, already mirrored for this side. */
  apply(pose: LegPose, hipX: number, hipY: number, hipZ: number): void {
    const { bones, solver, hip, ankle, foot } = this;
    foot.setFromEuler(this.angles.set(pose.foot[FOOT.pitch], -pose.foot[FOOT.yaw], pose.foot[FOOT.roll], 'YXZ'));
    ankle.set(0, ANKLE_HEIGHT, -BALL_Z).applyQuaternion(foot);
    ankle.x += pose.ball[0];
    ankle.y += pose.ball[1];
    ankle.z += pose.ball[2];
    hip.set(hipX + HIP_HALF_WIDTH, hipY, hipZ);
    solver.solve(hip, ankle, this.pole.fromArray(pose.pole));

    bones[BONE.thigh].position.copy(hip);
    bones[BONE.thigh].quaternion.copy(solver.upper);
    bones[BONE.knee].position.copy(solver.joint);
    bones[BONE.knee].quaternion.copy(solver.middle);
    bones[BONE.shin].position.copy(solver.joint);
    bones[BONE.shin].quaternion.copy(solver.lower);
    bones[BONE.foot].position.copy(solver.end);
    bones[BONE.foot].quaternion.copy(foot);
    this.toes.setFromEuler(this.angles.set(pose.foot[FOOT.toe], 0, 0));
    bones[BONE.toes].quaternion.copy(this.toeRest).multiply(this.toes);
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
