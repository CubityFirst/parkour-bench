import * as THREE from 'three';

export interface Checkpoint {
  name: string;
  triggerZ: number;
  spawn: THREE.Vector3;
}

const point = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export class Checkpoints {
  readonly points: Checkpoint[] = [
    { name: 'STARTING ROOF', triggerZ: Infinity, spawn: point(0, 0.04, 10) },
    { name: 'ROOFTOP RHYTHM', triggerZ: -100, spawn: point(0, 1.29, -103) },
    { name: 'RED LINE', triggerZ: -178, spawn: point(0, 2.04, -181) },
    { name: 'WALL RUN CLEAR', triggerZ: -227, spawn: point(0, 2.04, -230) },
    { name: 'COMBINATION CLEAR', triggerZ: -323, spawn: point(0, 3.04, -326) },
    { name: 'FINAL SPRINT', triggerZ: -367, spawn: point(0, 2.04, -370) },
  ];
  current = 0;

  reset(): void {
    this.current = 0;
  }

  update(position: THREE.Vector3): Checkpoint | null {
    let activated: Checkpoint | null = null;
    for (let index = this.current + 1; index < this.points.length; index++) {
      const checkpoint = this.points[index];
      if (position.z <= checkpoint.triggerZ && position.y > checkpoint.spawn.y - 4) {
        this.current = index;
        activated = checkpoint;
      }
    }
    return activated;
  }

  get spawn(): THREE.Vector3 {
    return this.points[this.current].spawn;
  }

  get name(): string {
    return this.points[this.current].name;
  }
}
