import { BoxGeometry, type BufferGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { merged, painted } from './CityKit';
import type { Landmark } from './CityPlan';
import { PALETTE } from './Palette';

/** Lattice steelwork that can be recognised from anywhere on the course. */

const Z_AXIS = new Vector3(0, 0, 1);

/** Collects straight steel members, then merges them into one geometry. */
class Steelwork {
  private readonly pieces: BufferGeometry[] = [];

  beam(a: Vector3, b: Vector3, thickness: number, colour: number): void {
    const along = b.clone().sub(a);
    const geometry = new BoxGeometry(thickness, thickness, along.length());
    geometry.applyMatrix4(new Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(Z_AXIS, along.normalize()), new Vector3(1, 1, 1)));
    this.pieces.push(painted(geometry, colour));
  }

  box(x: number, y: number, z: number, width: number, height: number, depth: number, colour: number): void {
    this.pieces.push(painted(new BoxGeometry(width, height, depth).translate(x, y, z), colour));
  }

  /** Dish or drum lying on its side, facing along x or z. */
  drum(x: number, y: number, z: number, radius: number, facingX: boolean, colour: number): void {
    const geometry = new CylinderGeometry(radius, radius, 1.2, 14);
    if (facingX) geometry.rotateZ(Math.PI / 2);
    else geometry.rotateX(Math.PI / 2);
    this.pieces.push(painted(geometry.translate(x, y, z), colour));
  }

  /** Four-legged lattice from the origin of 'place' along its y axis. */
  lattice(place: Matrix4, length: number, widthAt: (t: number) => number, bays: number, colourAt: (bay: number) => number, thickness: number): void {
    const corner = (bay: number, index: number): Vector3 => {
      const half = widthAt(bay / bays) / 2;
      const sx = index === 0 || index === 3 ? -half : half;
      const sz = index < 2 ? -half : half;
      return new Vector3(sx, (bay / bays) * length, sz).applyMatrix4(place);
    };
    for (let bay = 0; bay < bays; bay++) {
      const colour = colourAt(bay);
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        this.beam(corner(bay, i), corner(bay + 1, i), thickness, colour);
        this.beam(corner(bay + 1, i), corner(bay + 1, next), thickness * 0.7, colour);
        this.beam(corner(bay, bay % 2 ? i : next), corner(bay + 1, bay % 2 ? next : i), thickness * 0.6, colour);
      }
    }
  }

  build(): BufferGeometry {
    return merged(this.pieces);
  }
}

export function createLandmarks(landmarks: Landmark[]): BufferGeometry {
  return merged(landmarks.map((landmark) => {
    const steel = new Steelwork();
    if (landmark.kind === 'mast') buildMast(steel, landmark.height);
    else buildCrane(steel, landmark.height);
    return steel.build().rotateY(landmark.yaw).translate(landmark.x, landmark.base, landmark.z);
  }));
}

function buildMast(steel: Steelwork, height: number): void {
  steel.box(0, 1, 0, 13, 2, 13, PALETTE.concrete);
  steel.lattice(new Matrix4().makeTranslation(0, 2, 0), height, (t) => 9 - 5.6 * Math.min(1, t * 1.6), 20, () => PALETTE.red, 0.75);
  // Platforms carrying dishes, crowded towards the top.
  for (const t of [0.62, 0.8, 0.9]) {
    const y = 2 + height * t;
    steel.box(0, y, 0, 7, 0.7, 7, PALETTE.redDeep);
    steel.drum(3.6, y + 2.2, 0, 1.6, true, PALETTE.white);
    steel.drum(-3.6, y + 2.6, 0.6, 1.3, true, PALETTE.red);
    steel.drum(0.4, y + 2.3, 3.6, 1.5, false, PALETTE.white);
  }
  steel.beam(new Vector3(0, height, 0), new Vector3(0, height + 17, 0), 0.7, PALETTE.red);
}

/**
 * Tower crane. Its jib points along +X before it is turned. Yellow, because
 * cranes stand straight ahead of the runner and red would look like the route.
 */
function buildCrane(steel: Steelwork, height: number): void {
  const striped = (bay: number): number => (Math.floor(bay / 2) % 2 ? PALETTE.white : PALETTE.yellow);
  steel.lattice(new Matrix4(), height, () => 3.4, 22, striped, 0.6);
  steel.box(0, height + 1, 0, 5, 2, 5, PALETTE.dark);
  steel.box(3.2, height + 0.6, 2.6, 2.4, 3, 2.4, PALETTE.white);

  const jibBase = height + 3.2;
  const alongX = (x: number): Matrix4 => new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, jibBase, 0);
  steel.lattice(alongX(0), 58, (t) => 2.6 - t, 15, striped, 0.5);
  steel.lattice(alongX(-20), 20, () => 2.4, 5, () => PALETTE.yellow, 0.5);
  steel.box(-17, jibBase - 2.4, 0, 5, 4.6, 3, PALETTE.concreteShade);

  const peak = new Vector3(0, jibBase + 11, 0);
  steel.beam(new Vector3(0, height + 2, 0), peak, 1, PALETTE.yellow);
  steel.beam(peak, new Vector3(38, jibBase + 1, 0), 0.3, PALETTE.dark);
  steel.beam(peak, new Vector3(-18, jibBase + 1, 0), 0.3, PALETTE.dark);
  steel.beam(new Vector3(41, jibBase, 0), new Vector3(41, jibBase - 34, 0), 0.25, PALETTE.dark);
  steel.box(41, jibBase - 35, 0, 1.6, 2, 1.6, PALETTE.dark);
}
