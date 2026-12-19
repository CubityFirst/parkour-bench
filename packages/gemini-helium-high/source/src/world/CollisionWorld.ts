import * as THREE from 'three';

export interface SolidBox {
  id: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
  vaultable?: boolean;
  isWallRun?: boolean;
  wallNormal?: THREE.Vector3; // outward horizontal normal for wall-running
  noMantle?: boolean;
}

export interface RampSurface {
  id: string;
  minX: number;
  maxX: number;
  zStart: number; // world Z where height = yStart
  zEnd: number;   // world Z where height = yEnd
  yStart: number;
  yEnd: number;
  thickness: number;
}

export interface ZiplineDef {
  id: string;
  start: THREE.Vector3; // cable attachment point near launch tower
  end: THREE.Vector3;   // cable release point near landing rooftop
  launchSpeed: number;
  maxSpeed: number;
  captureRadius: number;
  exitForwardBoost: THREE.Vector3;
}

export interface CheckpointDef {
  index: number;
  name: string;
  position: THREE.Vector3; // feet position on spawn
  yaw: number;             // facing direction (radians, 0 = -Z)
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
}

export interface HintZone {
  id: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
  text: string;
}

export interface FinishZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/**
 * Lightweight deterministic collision world using AABBs, linear ramps along Z,
 * wall-runnable vertical surfaces, vaultable obstacles, and zipline cables.
 */
export class CollisionWorld {
  public readonly solids: SolidBox[] = [];
  public readonly ramps: RampSurface[] = [];
  public readonly wallRuns: SolidBox[] = [];
  public readonly vaultables: SolidBox[] = [];
  public readonly ziplines: ZiplineDef[] = [];
  public readonly checkpoints: CheckpointDef[] = [];
  public readonly hintZones: HintZone[] = [];
  public finishZone: FinishZone | null = null;
  public killY = 12;

  public addBox(
    id: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    options?: {
      vaultable?: boolean;
      isWallRun?: boolean;
      wallNormal?: THREE.Vector3;
      noMantle?: boolean;
    },
  ): SolidBox {
    const box: SolidBox = {
      id,
      min: new THREE.Vector3(cx - sx * 0.5, cy - sy * 0.5, cz - sz * 0.5),
      max: new THREE.Vector3(cx + sx * 0.5, cy + sy * 0.5, cz + sz * 0.5),
      vaultable: options?.vaultable,
      isWallRun: options?.isWallRun,
      wallNormal: options?.wallNormal?.clone().normalize(),
      noMantle: options?.noMantle,
    };
    this.solids.push(box);
    if (box.isWallRun) {
      this.wallRuns.push(box);
    }
    if (box.vaultable) {
      this.vaultables.push(box);
    }
    return box;
  }

  public addBoxMinMax(
    id: string,
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    options?: {
      vaultable?: boolean;
      isWallRun?: boolean;
      wallNormal?: THREE.Vector3;
      noMantle?: boolean;
    },
  ): SolidBox {
    const box: SolidBox = {
      id,
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      vaultable: options?.vaultable,
      isWallRun: options?.isWallRun,
      wallNormal: options?.wallNormal?.clone().normalize(),
      noMantle: options?.noMantle,
    };
    this.solids.push(box);
    if (box.isWallRun) {
      this.wallRuns.push(box);
    }
    if (box.vaultable) {
      this.vaultables.push(box);
    }
    return box;
  }

  public addRamp(ramp: RampSurface): void {
    this.ramps.push(ramp);
  }

  public addZipline(zip: ZiplineDef): void {
    this.ziplines.push(zip);
  }

  public addCheckpoint(cp: CheckpointDef): void {
    this.checkpoints.push(cp);
  }

  public addHintZone(id: string, min: THREE.Vector3, max: THREE.Vector3, text: string): void {
    this.hintZones.push({ id, min, max, text });
  }

  /**
   * Sample the highest walkable ramp surface directly under (x, z)
   * if the player's feet are reasonably close to it.
   */
  public sampleRampHeight(x: number, z: number): number | null {
    let best: number | null = null;
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x < r.minX || x > r.maxX) continue;
      const zMin = Math.min(r.zStart, r.zEnd);
      const zMax = Math.max(r.zStart, r.zEnd);
      if (z < zMin || z > zMax) continue;
      const span = r.zEnd - r.zStart;
      const t = Math.abs(span) > 1e-5 ? (z - r.zStart) / span : 0;
      const clampedT = Math.max(0, Math.min(1, t));
      const y = r.yStart + (r.yEnd - r.yStart) * clampedT;
      if (best === null || y > best) {
        best = y;
      }
    }
    return best;
  }

  /**
   * Returns true if a standing cylinder centered at (pos.x, pos.y..pos.y+height, pos.z)
   * would intersect any solid box (used to ensure player has headroom to stand from a slide).
   */
  public hasHeadroom(pos: THREE.Vector3, radius: number, standHeight: number): boolean {
    const r = radius * 0.9;
    const minY = pos.y + 0.15;
    const maxY = pos.y + standHeight;
    for (let i = 0; i < this.solids.length; i++) {
      const b = this.solids[i];
      if (b.max.y <= minY || b.min.y >= maxY) continue;
      const closestX = Math.max(b.min.x, Math.min(pos.x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(pos.z, b.max.z));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      if (dx * dx + dz * dz < r * r) {
        return false;
      }
    }
    return true;
  }

  public getHintAt(pos: THREE.Vector3): string | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      const h = this.hintZones[i];
      if (
        pos.x >= h.min.x &&
        pos.x <= h.max.x &&
        pos.y >= h.min.y &&
        pos.y <= h.max.y &&
        pos.z >= h.min.z &&
        pos.z <= h.max.z
      ) {
        return h.text;
      }
    }
    return null;
  }

  public isInsideFinish(pos: THREE.Vector3): boolean {
    if (!this.finishZone) return false;
    const f = this.finishZone;
    return (
      pos.x >= f.min.x &&
      pos.x <= f.max.x &&
      pos.y >= f.min.y &&
      pos.y <= f.max.y &&
      pos.z >= f.min.z &&
      pos.z <= f.max.z
    );
  }
}
