import * as THREE from 'three';
import { Kit } from '../Kit';
import { COLOR } from '../palette';
import { STREET_Y } from '../Section';
import type { Plot } from './plot';
import { Random } from './random';
import { AVENUES, GRID, STREETS, type Road } from './streets';

/**
 * Cars far below. The ones on the avenues move; the side streets only have parked
 * ones, so nothing ever has to give way at a crossing.
 */

/** Middle of each lane, measured from the middle of the road. */
const LANES = [1.7, 5.1] as const;
/** Pavement and half a car: how far a parked one stands from the edge of the road. */
const KERBSIDE = 4.05;
/** Beyond this many metres from the course the haze and the rooftops hide the streets. */
const VISIBLE = 260;
/** Cars come and go at the ends of an avenue by driving out of the ground. */
const EMERGE = 14;

const PAINTS = [
  COLOR.white, COLOR.white, COLOR.white, COLOR.chalk, COLOR.steel, COLOR.steel, COLOR.slate, COLOR.ink, COLOR.blue, COLOR.yellow, COLOR.orange,
] as const;

interface Car {
  x: number;
  z: number;
  /** -1 to drive north, 1 to drive south, 0 to stay put. */
  heading: -1 | 0 | 1;
  speed: number;
  /** Stands across the map rather than along it. */
  sideways: boolean;
  van: boolean;
  paint: number;
}

export class Traffic {
  private readonly moving: Car[] = [];
  private readonly parked: Car[] = [];
  private mesh: THREE.InstancedMesh | null = null;

  constructor(private readonly extent: Plot) {
    for (const road of AVENUES) {
      if (road.far < extent.x0 - VISIBLE || road.near > extent.x1 + VISIBLE) continue;
      // Avenues that end at a building have no through traffic.
      if (road.from === GRID.z0 && road.to === GRID.z1) this.drive(road);
    }
    for (const road of STREETS) {
      if (road.far > extent.z0 - VISIBLE && road.near < extent.z1 + VISIBLE) this.park(road);
    }
  }

  /** Two lanes each way, keeping to the right. Everyone in a lane goes at the same speed. */
  private drive(road: Road): void {
    const middle = (road.near + road.far) / 2;
    for (const heading of [-1, 1] as const) {
      for (const lane of LANES) {
        const random = Random.at(road.near, heading * lane * 10, 21);
        const speed = lane === LANES[0] ? 13 : 10.5;
        for (let z = GRID.z0 + random.range(8, 40); z < GRID.z1 - 8; z += random.range(11, 90)) {
          this.moving.push(car(random, { x: middle - heading * lane, z, heading, speed, sideways: false }));
        }
      }
    }
  }

  private park(road: Road): void {
    const { extent } = this;
    const from = Math.max(road.from, extent.x0 - VISIBLE);
    const to = Math.min(road.to, extent.x1 + VISIBLE);
    for (const z of [road.near + KERBSIDE, road.far - KERBSIDE]) {
      const random = Random.at(z, road.from, 22);
      for (let x = from + 6; x < to - 6; x += random.chance(0.72) ? 6 : random.range(9, 24)) {
        const atCrossing = AVENUES.some((a) => x > a.near - 9 && x < a.far + 9 && z > a.from && z < a.to);
        if (!atCrossing) this.parked.push(car(random, { x, z, heading: 0, speed: 0, sideways: true }));
      }
    }
  }

  build(material: THREE.Material): THREE.Object3D[] {
    const shape = carShape();
    const parked = fleet(shape, material, this.parked);
    parked.matrixAutoUpdate = false;
    this.mesh = fleet(shape, material, this.moving);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const mesh of [parked, this.mesh]) {
      // Too small to matter to the shadow maps, and always somewhere in view.
      mesh.userData.moving = true;
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
    }
    return [parked, this.mesh];
  }

  update(time: number): void {
    if (!this.mesh) return;
    const { array } = this.mesh.instanceMatrix;
    const length = GRID.z1 - GRID.z0;
    this.moving.forEach(({ z, heading, speed }, i) => {
      const travelled = (((z - GRID.z0 + heading * speed * time) % length) + length) % length;
      const toEnd = Math.min(travelled, length - travelled);
      array[i * 16 + 13] = STREET_Y - 2.4 * Math.max(0, 1 - toEnd / EMERGE);
      array[i * 16 + 14] = GRID.z0 + travelled;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function car(random: Random, place: Omit<Car, 'van' | 'paint'>): Car {
  const van = random.chance(0.16);
  return { ...place, van, paint: van ? random.pick([COLOR.white, COLOR.white, COLOR.chalk, COLOR.orange]) : random.pick(PAINTS) };
}

/** A body and a cabin with dark windows, facing north. From a rooftop that is all there is to see. */
function carShape(): THREE.BufferGeometry {
  const paint = { color: 0xffffff };
  // Built in the middle of a chunk, so that it comes out in one piece.
  const at = { x: 50, z: 50 };
  const kit = new Kit(100);
  kit.box({ ...at, w: 1.84, d: 4.5, y0: 0.22, y1: 0.92 }, { side: paint });
  kit.box({ x: at.x, z: at.z + 0.2, w: 1.6, d: 2.5, y0: 0.92, y1: 1.5 }, { side: { color: COLOR.ink }, top: paint });
  return kit.build()[0]!.translate(-at.x, 0, -at.z);
}

function fleet(shape: THREE.BufferGeometry, material: THREE.Material, cars: readonly Car[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(shape, material, cars.length);
  const place = new THREE.Object3D();
  const paint = new THREE.Color();
  cars.forEach((c, i) => {
    place.position.set(c.x, STREET_Y, c.z);
    place.rotation.y = c.sideways ? Math.PI / 2 : c.heading > 0 ? Math.PI : 0;
    if (c.van) place.scale.set(1.12, 1.55, 1.3);
    else place.scale.setScalar(1);
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    mesh.setColorAt(i, paint.setHex(c.paint));
  });
  return mesh;
}
