import * as THREE from 'three';

export interface ColliderBox {
  id: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRunnable: boolean;
  vaultable: boolean;
  climbable: boolean;
}

export interface RampCollider {
  id: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Y height at the low end of the ramp */
  yLow: number;
  /** Y height at the high end of the ramp */
  yHigh: number;
  /** Direction the ramp climbs toward: '-z' means higher as z decreases */
  slopeDir: '-z' | '+z' | '-x' | '+x';
}

export interface TriggerVolume {
  id: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
  type: 'checkpoint' | 'hint' | 'finish' | 'section';
  data?: Record<string, unknown>;
}

export class CollisionWorld {
  public readonly boxes: ColliderBox[] = [];
  public readonly ramps: RampCollider[] = [];
  public readonly triggers: TriggerVolume[] = [];
  private nextId = 1;

  public addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    options?: {
      wallRunnable?: boolean;
      vaultable?: boolean;
      climbable?: boolean;
    }
  ): ColliderBox {
    const box: ColliderBox = {
      id: this.nextId++,
      min: new THREE.Vector3(Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ)),
      max: new THREE.Vector3(Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ)),
      wallRunnable: options?.wallRunnable ?? false,
      vaultable: options?.vaultable ?? false,
      climbable: options?.climbable ?? true,
    };
    this.boxes.push(box);
    return box;
  }

  public addBoxFromCenter(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    options?: {
      wallRunnable?: boolean;
      vaultable?: boolean;
      climbable?: boolean;
    }
  ): ColliderBox {
    return this.addBox(
      cx - sx * 0.5,
      cy - sy * 0.5,
      cz - sz * 0.5,
      cx + sx * 0.5,
      cy + sy * 0.5,
      cz + sz * 0.5,
      options
    );
  }

  public addRamp(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    yLow: number,
    yHigh: number,
    slopeDir: '-z' | '+z' | '-x' | '+x'
  ): RampCollider {
    const ramp: RampCollider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      yLow,
      yHigh,
      slopeDir,
    };
    this.ramps.push(ramp);
    return ramp;
  }

  public addTrigger(trigger: TriggerVolume): void {
    this.triggers.push(trigger);
  }

  public getRampHeightAt(ramp: RampCollider, x: number, z: number): number {
    let t = 0;
    switch (ramp.slopeDir) {
      case '-z':
        t = (ramp.maxZ - z) / Math.max(0.001, ramp.maxZ - ramp.minZ);
        break;
      case '+z':
        t = (z - ramp.minZ) / Math.max(0.001, ramp.maxZ - ramp.minZ);
        break;
      case '-x':
        t = (ramp.maxX - x) / Math.max(0.001, ramp.maxX - ramp.minX);
        break;
      case '+x':
        t = (x - ramp.minX) / Math.max(0.001, ramp.maxX - ramp.minX);
        break;
    }
    t = Math.max(0, Math.min(1, t));
    return ramp.yLow + (ramp.yHigh - ramp.yLow) * t;
  }

  public containsPoint(min: THREE.Vector3, max: THREE.Vector3, p: THREE.Vector3): boolean {
    return (
      p.x >= min.x &&
      p.x <= max.x &&
      p.y >= min.y &&
      p.y <= max.y &&
      p.z >= min.z &&
      p.z <= max.z
    );
  }

  public clear(): void {
    this.boxes.length = 0;
    this.ramps.length = 0;
    this.triggers.length = 0;
    this.nextId = 1;
  }
}
