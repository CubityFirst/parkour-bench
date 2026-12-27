import * as THREE from 'three';

export type ColliderTag = 'solid' | 'wallrun' | 'vaultable' | 'duct' | 'ramp';

export interface BoxCollider {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  tag: ColliderTag;
  surface: 'concrete' | 'metal' | 'red';
  /** For ramps: direction the ramp ascends toward ('-z' | '+z' | '-x' | '+x') */
  rampDir?: '-z' | '+z' | '-x' | '+x';
  /** For ramps: base Y at the low end */
  rampLowY?: number;
}

export interface ZiplineRail {
  id: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
}

export interface HintZone {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  text: string;
  sectionIndex: number;
  sectionName: string;
}

export class CollisionWorld {
  public readonly boxes: BoxCollider[] = [];
  public readonly ziplines: ZiplineRail[] = [];
  public readonly hintZones: HintZone[] = [];
  private nextId = 1;

  public addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tag: ColliderTag = 'solid',
    surface: 'concrete' | 'metal' | 'red' = 'concrete'
  ): BoxCollider {
    const col: BoxCollider = {
      id: this.nextId++,
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tag,
      surface,
    };
    this.boxes.push(col);
    return col;
  }

  public addRamp(
    cx: number,
    baseY: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    rampDir: '-z' | '+z' | '-x' | '+x',
    surface: 'concrete' | 'metal' | 'red' = 'red'
  ): BoxCollider {
    const col: BoxCollider = {
      id: this.nextId++,
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: baseY,
      maxY: baseY + sy,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tag: 'ramp',
      surface,
      rampDir,
      rampLowY: baseY,
    };
    this.boxes.push(col);
    return col;
  }

  public addZipline(start: THREE.Vector3, end: THREE.Vector3, speed = 16.5): ZiplineRail {
    const rail: ZiplineRail = {
      id: this.nextId++,
      start: start.clone(),
      end: end.clone(),
      speed,
    };
    this.ziplines.push(rail);
    return rail;
  }

  public addHintZone(zone: HintZone): void {
    this.hintZones.push(zone);
  }

  /** Computes the ramp top height at (x, z), clamped to [rampLowY, maxY]. */
  public getRampSurfaceY(ramp: BoxCollider, x: number, z: number): number {
    const low = ramp.rampLowY ?? ramp.minY;
    const high = ramp.maxY;
    let t = 0;
    switch (ramp.rampDir) {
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
      default:
        t = 1;
    }
    const clamped = Math.min(1, Math.max(0, t));
    return low + (high - low) * clamped;
  }

  /** Checks if an AABB intersects any solid (non-ramp) collider. */
  public overlapsSolid(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    ignoreId = -1
  ): boolean {
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.id === ignoreId || b.tag === 'ramp') continue;
      if (
        maxX > b.minX &&
        minX < b.maxX &&
        maxY > b.minY &&
        minY < b.maxY &&
        maxZ > b.minZ &&
        minZ < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  public getHintAt(pos: THREE.Vector3): HintZone | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      const z = this.hintZones[i];
      if (
        pos.x >= z.minX &&
        pos.x <= z.maxX &&
        pos.y >= z.minY &&
        pos.y <= z.maxY &&
        pos.z >= z.minZ &&
        pos.z <= z.maxZ
      ) {
        return z;
      }
    }
    return null;
  }
}
