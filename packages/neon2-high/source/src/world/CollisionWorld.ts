import * as THREE from 'three';

export type SurfaceMaterial = 'concrete' | 'metal' | 'glass';

export interface BoxCollider {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  surface: SurfaceMaterial;
  vaultable: boolean;
  wallRun: boolean;
  /** Outward normal pointing toward playable space (for wall-run panels) */
  wallRunNormalX: number;
  wallRunNormalZ: number;
  /** Allow ledge recovery / mantling onto the top face */
  mantleable: boolean;
}

export interface RampCollider {
  id: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  topY: number;
  /** Direction toward which the ramp rises */
  riseDir: '-z' | '+z' | '-x' | '+x';
  /** Extra upward launch boost when jumping near the top of the ramp */
  launchBoost: number;
  surface: SurfaceMaterial;
}

export interface ZiplineDef {
  id: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  grabRadius: number;
}

export interface AddBoxOptions {
  surface?: SurfaceMaterial;
  vaultable?: boolean;
  wallRun?: boolean;
  wallRunNormal?: { x: number; z: number };
  mantleable?: boolean;
}

export class CollisionWorld {
  public readonly boxes: BoxCollider[] = [];
  public readonly ramps: RampCollider[] = [];
  public readonly ziplines: ZiplineDef[] = [];
  private nextId = 1;

  public clear(): void {
    this.boxes.length = 0;
    this.ramps.length = 0;
    this.ziplines.length = 0;
    this.nextId = 1;
  }

  public addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    options: AddBoxOptions = {},
  ): BoxCollider {
    const collider: BoxCollider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      surface: options.surface ?? 'concrete',
      vaultable: options.vaultable ?? false,
      wallRun: options.wallRun ?? false,
      wallRunNormalX: options.wallRunNormal?.x ?? 0,
      wallRunNormalZ: options.wallRunNormal?.z ?? 0,
      mantleable: options.mantleable ?? true,
    };
    this.boxes.push(collider);
    return collider;
  }

  public addBoxCentered(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    options: AddBoxOptions = {},
  ): BoxCollider {
    return this.addBox(
      cx - w * 0.5,
      cy - h * 0.5,
      cz - d * 0.5,
      cx + w * 0.5,
      cy + h * 0.5,
      cz + d * 0.5,
      options,
    );
  }

  public addRamp(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    topY: number,
    riseDir: '-z' | '+z' | '-x' | '+x',
    launchBoost = 1.4,
    surface: SurfaceMaterial = 'metal',
  ): RampCollider {
    const ramp: RampCollider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      baseY,
      topY,
      riseDir,
      launchBoost,
      surface,
    };
    this.ramps.push(ramp);
    return ramp;
  }

  public addZipline(start: THREE.Vector3, end: THREE.Vector3, grabRadius = 2.1): ZiplineDef {
    const zip: ZiplineDef = {
      id: this.nextId++,
      start: start.clone(),
      end: end.clone(),
      grabRadius,
    };
    this.ziplines.push(zip);
    return zip;
  }

  /**
   * Returns true if a player cylinder/AABB at (x, feetY, z) with given radius & height
   * has NO overlap with any solid box collider.
   */
  public hasSpace(
    x: number,
    feetY: number,
    z: number,
    radius: number,
    height: number,
    ignoreId = -1,
  ): boolean {
    const eps = 0.005;
    const pMinX = x - radius + eps;
    const pMaxX = x + radius - eps;
    const pMinY = feetY + eps;
    const pMaxY = feetY + height - eps;
    const pMinZ = z - radius + eps;
    const pMaxZ = z + radius - eps;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.id === ignoreId) continue;
      if (
        pMaxX > b.minX &&
        pMinX < b.maxX &&
        pMaxY > b.minY &&
        pMinY < b.maxY &&
        pMaxZ > b.minZ &&
        pMinZ < b.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Checks if there is headroom to stand up from a crouched/sliding height.
   */
  public hasHeadroom(
    x: number,
    feetY: number,
    z: number,
    radius: number,
    currentHeight: number,
    targetHeight: number,
  ): boolean {
    const eps = 0.015;
    const pMinX = x - radius + eps;
    const pMaxX = x + radius - eps;
    const pMinY = feetY + currentHeight - 0.05;
    const pMaxY = feetY + targetHeight - eps;
    const pMinZ = z - radius + eps;
    const pMaxZ = z + radius - eps;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        pMaxX > b.minX &&
        pMinX < b.maxX &&
        pMaxY > b.minY &&
        pMinY < b.maxY &&
        pMaxZ > b.minZ &&
        pMinZ < b.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Evaluates ramp surface height if (x, z) lies over a ramp.
   */
  public sampleRamp(
    x: number,
    z: number,
    radius: number,
  ): { y: number; ramp: RampCollider; progress: number } | null {
    const pad = radius * 0.55;
    let best: { y: number; ramp: RampCollider; progress: number } | null = null;

    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x < r.minX - pad || x > r.maxX + pad || z < r.minZ - pad || z > r.maxZ + pad) {
        continue;
      }

      let t = 0;
      if (r.riseDir === '-z') {
        t = (r.maxZ - z) / Math.max(0.01, r.maxZ - r.minZ);
      } else if (r.riseDir === '+z') {
        t = (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ);
      } else if (r.riseDir === '+x') {
        t = (x - r.minX) / Math.max(0.01, r.maxX - r.minX);
      } else {
        t = (r.maxX - x) / Math.max(0.01, r.maxX - r.minX);
      }

      const clamped = Math.max(0, Math.min(1, t));
      const y = r.baseY + (r.topY - r.baseY) * clamped;
      if (!best || y > best.y) {
        best = { y, ramp: r, progress: clamped };
      }
    }

    return best;
  }
}
