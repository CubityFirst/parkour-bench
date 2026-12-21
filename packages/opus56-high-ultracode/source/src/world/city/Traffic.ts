import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MaterialSet } from '../Materials.ts';
import type { Random } from './Random.ts';
import type { Road } from './StreetPlan.ts';
import { STREET_LEVEL } from './StreetPlan.ts';

const LANE_OFFSETS = [2, 4.8];
const METRES_PER_CAR = 52;
/** Cars shrink away over this distance where a road ends. */
const FADE_LENGTH = 8;
const PAINT = [0xffffff, 0xffffff, 0xe8ecef, 0x9aa7b3, 0x39434d, 0x1f5fb8, 0xf0b41c];

interface Car {
  road: Road;
  lane: number;
  direction: 1 | -1;
  start: number;
  speed: number;
  length: number;
}

function paintedBox(width: number, height: number, depth: number, y: number, z: number, shade: number): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(width, height, depth).translate(0, y, z);
  const colors = new Float32Array(box.getAttribute('position').count * 3).fill(shade);
  box.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return box;
}

/** Cars far below, drawn with one instanced mesh. */
export class Traffic {
  readonly mesh: THREE.InstancedMesh;
  private readonly cars: Car[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();

  constructor(roads: readonly Road[], materials: MaterialSet, random: Random) {
    for (const road of roads) {
      const length = road.to - road.from;
      for (let i = 0; i < Math.round(length / METRES_PER_CAR); i++) {
        this.cars.push({
          road, length: random.chance(0.12) ? 2 : 1,
          lane: random.pick(LANE_OFFSETS),
          direction: random.chance(0.5) ? 1 : -1,
          start: random.range(0, length),
          speed: random.range(6, 11),
        });
      }
    }
    const parts = [
      paintedBox(1.9, 0.8, 4.4, 0.75, 0, 1),
      paintedBox(1.6, 0.6, 2.3, 1.4, 0.2, 0.06),
      paintedBox(1.5, 0.08, 1.8, 1.72, 0.2, 1),
    ];
    const geometry = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    this.mesh = new THREE.InstancedMesh(geometry, materials.white, this.cars.length);
    this.mesh.name = 'traffic';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const color = new THREE.Color();
    this.cars.forEach((_, i) => this.mesh.setColorAt(i, color.set(random.pick(PAINT))));
    this.update(0);
  }

  update(time: number): void {
    this.cars.forEach((car, i) => {
      const { road, direction } = car;
      const length = road.to - road.from;
      const travelled = (car.start + time * car.speed) % length;
      const along = direction > 0 ? road.from + travelled : road.to - travelled;
      // Everyone keeps to the right-hand side of the road.
      const side = car.lane * direction * (road.axis === 'x' ? 1 : -1);
      const size = Math.min(1, travelled / FADE_LENGTH, (length - travelled) / FADE_LENGTH);
      if (road.axis === 'x') this.position.set(along, STREET_LEVEL, road.at + side);
      else this.position.set(road.at + side, STREET_LEVEL, along);
      const heading = road.axis === 'x' ? -direction * Math.PI / 2 : direction > 0 ? Math.PI : 0;
      this.rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
      this.scale.set(size * (car.length > 1 ? 1.25 : 1), size * (car.length > 1 ? 1.7 : 1), size * car.length);
      this.mesh.setMatrixAt(i, this.matrix.compose(this.position, this.rotation, this.scale));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
