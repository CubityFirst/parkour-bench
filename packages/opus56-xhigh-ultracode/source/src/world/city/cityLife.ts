import * as THREE from 'three';
import { GeometryBatch } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import { PALETTE } from '../../render/palette';
import { createRandom, TAU } from '../../util/math';
import { Polyline, toLocal, toWorld } from './geometry2d';
import { type CityPlan, QUAY } from './plan';
import { capGeometry, wallGeometry } from './prism';
import { WATER_LEVEL } from './streets';

/** Anything that shuttles along a line: cars and boats. */
interface Vehicle {
  line: Polyline;
  /** Lane offset from the centre line; the sign is also the driving direction. */
  side: number;
  start: number;
  speed: number;
  from: number;
  span: number;
}

interface Bird {
  x: number;
  y: number;
  z: number;
  radius: number;
  phase: number;
  speed: number;
}

/** The little that moves: traffic far below, boats on the canal and a few gulls. */
export class CityLife {
  private readonly cars: Vehicle[] = [];
  private readonly birds: Bird[] = [];
  private readonly boats: Vehicle[] = [];
  private readonly carMesh: THREE.InstancedMesh;
  private readonly boatMesh: THREE.InstancedMesh;
  private readonly birdMesh: THREE.InstancedMesh;
  private readonly time = { value: 0 };
  private readonly matrix = new THREE.Matrix4();
  private readonly random = createRandom(97);

  constructor(plan: CityPlan, parent: THREE.Object3D, materials: Materials) {
    this.planTraffic(plan);
    this.carMesh = new THREE.InstancedMesh(carGeometry(materials.paint), materials.paint, this.cars.length);
    this.carMesh.name = 'city-traffic';
    const paints = [0xffffff, 0xf2f4f6, 0xd4dbe1, 0x9aa6b2, 0x46525f, PALETTE.yellow, 0x5b8fc4, 0xffffff];
    const color = new THREE.Color();
    this.cars.forEach((_, i) => this.carMesh.setColorAt(i, color.set(paints[Math.floor(this.random() * paints.length)])));

    const { frame } = plan.canal;
    const water = new Polyline([toWorld(frame, -330, 0), toWorld(frame, 330, 0)]);
    for (const [side, start, speed] of [[4.5, 210, 2.6], [5, 395, 2.6], [-4.5, 120, 2.2], [-5, 300, 2.2], [4.5, 590, 2.6]]) {
      this.boats.push({ line: water, side, start, speed, from: 0, span: water.length });
    }
    this.boatMesh = new THREE.InstancedMesh(boatGeometry(materials.paint), materials.paint, this.boats.length);
    this.boatMesh.name = 'city-boats';

    this.planBirds(plan);
    this.birdMesh = new THREE.InstancedMesh(birdGeometry(), this.birdMaterial(materials), this.birds.length);
    this.birdMesh.name = 'city-birds';
    for (const mesh of [this.carMesh, this.boatMesh, this.birdMesh]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // Both spread along the whole route, so culling them would never pay off.
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
    this.update(0);
  }

  update(time: number): void {
    this.time.value = time;
    const { matrix } = this;
    this.moveAlong(this.cars, this.carMesh, 0.6, time);
    this.moveAlong(this.boats, this.boatMesh, WATER_LEVEL, time);
    this.birds.forEach((bird, i) => {
      const angle = bird.phase + time * bird.speed;
      matrix
        .makeRotationY(-angle - Math.PI / 2 - Math.sign(bird.speed) * (Math.PI / 2))
        .setPosition(
          bird.x + Math.cos(angle) * bird.radius,
          bird.y + Math.sin(time * 0.4 + bird.phase * 3) * 2.2,
          bird.z + Math.sin(angle) * bird.radius * 0.7,
        );
      this.birdMesh.setMatrixAt(i, matrix);
    });
    this.birdMesh.instanceMatrix.needsUpdate = true;
  }

  private moveAlong(vehicles: readonly Vehicle[], mesh: THREE.InstancedMesh, y: number, time: number): void {
    const { matrix } = this;
    vehicles.forEach((vehicle, i) => {
      const travelled = (vehicle.start + time * vehicle.speed) % vehicle.span;
      const forward = vehicle.side > 0;
      const at = vehicle.line.at(vehicle.from + (forward ? travelled : vehicle.span - travelled), vehicle.side);
      matrix.makeRotationY(at.yaw + (forward ? 0 : Math.PI)).setPosition(at.x, y, at.z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  private planTraffic(plan: CityPlan): void {
    const { random } = this;
    const lane = (line: Polyline, side: number, from: number, to: number, every: number): void => {
      const span = to - from;
      const speed = 7 + random() * 3;
      const count = Math.floor(span / every);
      // One speed per lane: the cars drift past each other between lanes, never within one.
      for (let i = 0; i < count; i++) {
        this.cars.push({ line, side, from, span, speed, start: ((i + random() * 0.6) / count) * span });
      }
    };
    const { boulevard, course, streets, clearance, canal } = plan;
    for (const side of [15.3, 18.8, 22.2]) {
      lane(boulevard, side, course.from - 220, course.to + 8, 46);
      lane(boulevard, -side, course.from - 220, course.to + 8, 46);
    }
    for (const { line, width } of streets) {
      const near = clearance.route.distanceTo(line.at(line.length / 2)) < 260 || width >= 20;
      if (!near || crossesBoulevard(line, plan)) continue;
      // Avoid driving into the water at the end of a street.
      const wet = Math.abs(toLocal(canal.frame, line.at(0)).z) < QUAY.front ? 8 : 0;
      const lanes = width >= 20 ? [3, 7.6] : [3.2];
      for (const side of lanes) for (const sign of [-1, 1]) lane(line, side * sign, wet, line.length - 8, width >= 20 ? 90 : 170);
    }
  }

  private planBirds(plan: CityPlan): void {
    const { random } = this;
    const { boulevard, course } = plan;
    // Circling to the side of the route, never across it.
    const flocks: [number, number, number, number][] = [
      [course.from + 95, -62, 92, 9],
      [course.from + 400, 74, 78, 11],
      [course.to + 10, -52, 104, 10],
    ];
    for (const [s, side, y, count] of flocks) {
      const at = boulevard.at(s, side);
      for (let i = 0; i < count; i++) {
        this.birds.push({
          x: at.x + (random() - 0.5) * 12,
          y: y + (random() - 0.5) * 14,
          z: at.z + (random() - 0.5) * 12,
          radius: 13 + random() * 14,
          phase: random() * TAU,
          speed: 0.3 + random() * 0.12,
        });
      }
    }
  }

  private birdMaterial(materials: Materials): THREE.MeshStandardMaterial {
    // A little glow keeps the undersides pale against the sky.
    const material = materials.own(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, emissive: 0xdfeaf5, emissiveIntensity: 0.4 }));
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          vec3 transformed = position;
          float beat = uTime * 7.0 + float( gl_InstanceID ) * 1.9;
          // Gulls flap for a while, then glide.
          float effort = smoothstep( -0.2, 0.5, sin( uTime * 0.7 + float( gl_InstanceID ) ) );
          transformed.y += abs( position.x ) * ( 0.22 + sin( beat ) * 0.6 * effort );`,
        );
    };
    return material;
  }
}

/** Streets that cross the course are interrupted by its buildings; they carry no through traffic. */
function crossesBoulevard(line: Polyline, plan: CityPlan): boolean {
  for (let s = 0; s < line.length; s += 12) if (plan.boulevard.distanceTo(line.at(s)) < 30) return true;
  return false;
}

/** 4.4 m saloon, driving towards local -Z. */
function carGeometry(material: THREE.Material): THREE.BufferGeometry {
  const batch = new GeometryBatch();
  batch.box(material, { x: 0, y: 0.25, z: 0, w: 1.8, h: 0.6, d: 4.4, skip: 'b' });
  batch.box(material, { x: 0, y: 0.85, z: 0.25, w: 1.62, h: 0.5, d: 2.5, color: 0x2b3a4a, skip: 'bt' });
  batch.box(material, { x: 0, y: 1.35, z: 0.3, w: 1.5, h: 0.06, d: 2, skip: 'b' });
  return batch.build(new THREE.Group())[0].geometry;
}

/** 13 m river boat with a white wake, sailing towards local -Z. */
function boatGeometry(material: THREE.Material): THREE.BufferGeometry {
  const batch = new GeometryBatch();
  const hull = [{ x: -1.7, z: 6 }, { x: 1.7, z: 6 }, { x: 1.9, z: -2 }, { x: 0, z: -7 }, { x: -1.9, z: -2 }];
  const still = new THREE.Matrix4();
  batch.add(material, wallGeometry(hull, 0, 1.1), still, 0xffffff);
  batch.add(material, capGeometry(hull, 1.1), still, 0xd9c3a2);
  batch.box(material, { x: 0, y: 1.1, z: 1.6, w: 2.7, h: 1, d: 6, color: 0x2b3a4a, skip: 'bt' });
  batch.box(material, { x: 0, y: 2.1, z: 1.4, w: 3, h: 0.16, d: 6.8, color: 0xffffff, skip: 'b' });
  const wake = [{ x: -1.1, z: 13 }, { x: 1.1, z: 13 }, { x: 2, z: -1 }, { x: 0, z: -6.6 }, { x: -2, z: -1 }];
  batch.add(material, capGeometry(wake.map((p) => ({ x: p.x * 1.25, z: p.z * 1.05 })), 0.1), still, 0xbfe6e6);
  return batch.build(new THREE.Group())[0].geometry;
}

/** Two slim swept wings, 1.6 m across. */
function birdGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const wing = (s: number): number[] => [0, 0, -0.2, s * 0.32, 0, -0.16, 0, 0, 0.12, s * 0.32, 0, -0.16, s * 0.78, 0, 0.14, 0, 0, 0.12];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...wing(1), ...wing(-1)], 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 1, 0]).flat(), 3));
  return geometry;
}
