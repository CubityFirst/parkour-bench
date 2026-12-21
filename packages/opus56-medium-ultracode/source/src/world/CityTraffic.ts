import { type InstancedMesh, type Material, Matrix4 } from 'three';
import { createCar, InstanceBatch } from './CityKit';
import { type CityPlan, createRandom, pick } from './CityPlan';
import { PALETTE } from './Palette';

const CARS = 260;
const PAINT = [0xf4f6f8, 0xf4f6f8, 0xd5dbe1, 0x2a3038, 0x8c98a4, PALETTE.orange, PALETTE.yellow, PALETTE.blue];

interface Car { alongX: boolean; lane: number; at: number; speed: number }

/** Cars crawling along the streets, about a hundred metres below. */
export class CityTraffic {
  readonly mesh: InstancedMesh;
  private readonly cars: Car[] = [];
  private readonly matrix = new Matrix4();

  constructor(private readonly plan: CityPlan, private readonly streetY: number, material: Material) {
    const random = createRandom(515);
    const batch = new InstanceBatch();
    const { extent } = plan;
    for (let i = 0; i < CARS; i++) {
      const alongX = random() < 0.4;
      const street = pick(alongX ? plan.streets : plan.avenues, random);
      // Traffic keeps right: heading +X is the +Z lane, heading +Z the -X lane.
      const direction = random() < 0.5 ? 1 : -1;
      const side = (alongX ? 1 : -1) * direction;
      this.cars.push({
        alongX,
        lane: street.at + side * street.width * 0.22,
        at: alongX ? extent.minX + random() * (extent.maxX - extent.minX) : extent.minZ + random() * (extent.maxZ - extent.minZ),
        speed: direction * (8 + random() * 6),
      });
      batch.add(0, streetY, 0, 1, 1, 1, pick(PAINT, random));
    }
    this.mesh = batch.build('traffic', createCar(), material);
    // The cars move, so a bounding sphere made now would soon be wrong.
    this.mesh.frustumCulled = false;
    this.update(0);
  }

  update(dt: number): void {
    const { extent } = this.plan;
    this.cars.forEach((car, i) => {
      const min = car.alongX ? extent.minX : extent.minZ;
      const length = (car.alongX ? extent.maxX : extent.maxZ) - min;
      car.at = min + ((car.at - min + car.speed * dt + length) % length);
      const heading = car.speed > 0 ? 0 : Math.PI;
      this.matrix.makeRotationY(car.alongX ? heading + Math.PI / 2 : heading);
      this.matrix.setPosition(car.alongX ? car.at : car.lane, this.streetY, car.alongX ? car.lane : car.at);
      this.mesh.setMatrixAt(i, this.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
