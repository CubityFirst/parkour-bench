import * as THREE from 'three';

export type SurfaceType = 'concrete' | 'metal' | 'grate' | 'red' | 'glass';

export type RampAxis = '-z' | '+z' | '+x' | '-x';

export interface SolidBox {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  surface: SurfaceType;
  wallRunnable: boolean;
  vaultable: boolean;
  mantleable: boolean;
  tag?: string;
}

export interface RampCollider {
  id: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  topY: number;
  axis: RampAxis; // direction in which elevation INCREASES
  surface: SurfaceType;
  isLaunchRamp: boolean;
  launchBoostY: number;
  launchMinSpeed: number;
}

export interface ZiplineDef {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  grabRadius: number;
  length: number;
  direction: THREE.Vector3;
}

export interface BoxOptions {
  surface?: SurfaceType;
  wallRunnable?: boolean;
  vaultable?: boolean;
  mantleable?: boolean;
  tag?: string;
}

export interface RampOptions {
  surface?: SurfaceType;
  isLaunchRamp?: boolean;
  launchBoostY?: number;
  launchMinSpeed?: number;
}

export interface WallProbeHit {
  box: SolidBox;
  normalX: number;
  normalZ: number;
  distance: number;
}

export interface VaultTarget {
  box: SolidBox;
  topY: number;
  landX: number;
  landY: number;
  landZ: number;
  forwardX: number;
  forwardZ: number;
}

export interface MantleTarget {
  box: SolidBox;
  ledgeY: number;
  landX: number;
  landZ: number;
}

export class CollisionWorld {
  public readonly boxes: SolidBox[] = [];
  public readonly ramps: RampCollider[] = [];
  public readonly ziplines: ZiplineDef[] = [];
  private nextId = 1;

  public addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    opts: BoxOptions = {}
  ): SolidBox {
    const box: SolidBox = {
      id: this.nextId++,
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      surface: opts.surface ?? 'concrete',
      wallRunnable: opts.wallRunnable ?? false,
      vaultable: opts.vaultable ?? false,
      mantleable: opts.mantleable ?? true,
      tag: opts.tag,
    };
    this.boxes.push(box);
    return box;
  }

  public addRamp(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    topY: number,
    axis: RampAxis,
    opts: RampOptions = {}
  ): RampCollider {
    const ramp: RampCollider = {
      id: this.nextId++,
      minX,
      maxX,
      minZ,
      maxZ,
      baseY,
      topY,
      axis,
      surface: opts.surface ?? 'red',
      isLaunchRamp: opts.isLaunchRamp ?? false,
      launchBoostY: opts.launchBoostY ?? 10.6,
      launchMinSpeed: opts.launchMinSpeed ?? 12.6,
    };
    this.ramps.push(ramp);
    return ramp;
  }

  public addZipline(
    id: string,
    start: THREE.Vector3,
    end: THREE.Vector3,
    speed = 19.0,
    grabRadius = 2.0
  ): ZiplineDef {
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    dir.normalize();
    const def: ZiplineDef = {
      id,
      start: start.clone(),
      end: end.clone(),
      speed,
      grabRadius,
      length,
      direction: dir,
    };
    this.ziplines.push(def);
    return def;
  }

  public getRampHeightAt(ramp: RampCollider, x: number, z: number): number {
    let t = 0;
    switch (ramp.axis) {
      case '-z':
        t = (ramp.maxZ - z) / Math.max(0.001, ramp.maxZ - ramp.minZ);
        break;
      case '+z':
        t = (z - ramp.minZ) / Math.max(0.001, ramp.maxZ - ramp.minZ);
        break;
      case '+x':
        t = (x - ramp.minX) / Math.max(0.001, ramp.maxX - ramp.minX);
        break;
      case '-x':
        t = (ramp.maxX - x) / Math.max(0.001, ramp.maxX - ramp.minX);
        break;
    }
    t = Math.max(0, Math.min(1, t));
    return ramp.baseY + (ramp.topY - ramp.baseY) * t;
  }

  /**
   * Check whether an AABB [x-r, x+r] x [y, y+h] x [z-r, z+r] overlaps any solid box.
   */
  public overlapsSolid(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    ignoreId = -1
  ): boolean {
    const minX = x - radius;
    const maxX = x + radius;
    const minY = y + 0.01;
    const maxY = y + height - 0.01;
    const minZ = z - radius;
    const maxZ = z + radius;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.id === ignoreId) continue;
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

  /**
   * Checks if there is headroom to expand from currentHeight to targetHeight.
   */
  public hasHeadroom(x: number, y: number, z: number, radius: number, targetHeight: number): boolean {
    return !this.overlapsSolid(x, y, z, radius - 0.02, targetHeight);
  }

  /**
   * Probes laterally in direction (dirX, dirZ) for a nearby wall-runnable vertical wall.
   */
  public probeWallRun(
    x: number,
    y: number,
    z: number,
    playerRadius: number,
    playerHeight: number,
    dirX: number,
    dirZ: number,
    maxDist: number
  ): WallProbeHit | null {
    const probeMinY = y + 0.3;
    const probeMaxY = y + playerHeight - 0.15;
    let best: WallProbeHit | null = null;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.wallRunnable) continue;
      // Vertical overlap check: wall must extend substantially alongside player's torso
      if (b.maxY < probeMinY + 0.4 || b.minY > probeMaxY - 0.3) continue;

      // Check closest point on box XZ to player center
      const clampedX = Math.max(b.minX, Math.min(x, b.maxX));
      const clampedZ = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - clampedX;
      const dz = z - clampedZ;
      const distSq = dx * dx + dz * dz;
      const limit = playerRadius + maxDist;
      if (distSq > limit * limit || distSq < 1e-6) continue;

      const dist = Math.sqrt(distSq);
      // Normal points from wall toward player
      const nx = dx / dist;
      const nz = dz / dist;

      // Make sure the wall is on the probed side (generous cone for angled jump-ins)
      const alignment = -(dirX * nx + dirZ * nz);
      if (alignment < 0.38) continue;

      // Ensure cardinal normal so corners don't produce weird diagonal normals
      let cardNX = 0;
      let cardNZ = 0;
      if (Math.abs(nx) >= Math.abs(nz)) {
        cardNX = nx > 0 ? 1 : -1;
      } else {
        cardNZ = nz > 0 ? 1 : -1;
      }

      const gap = dist - playerRadius;
      if (!best || gap < best.distance) {
        best = { box: b, normalX: cardNX, normalZ: cardNZ, distance: gap };
      }
    }

    return best;
  }

  /**
   * Detects a small vaultable obstacle directly ahead of the player.
   */
  public findVaultTarget(
    x: number,
    y: number,
    z: number,
    fwdX: number,
    fwdZ: number,
    playerRadius: number,
    standHeight: number
  ): VaultTarget | null {
    const sampleDists = [0.65, 1.05, 1.45, 1.85];
    let candidate: SolidBox | null = null;

    for (const d of sampleDists) {
      const px = x + fwdX * d;
      const pz = z + fwdZ * d;
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        // Check XZ hit with small horizontal margin
        if (px + 0.25 < b.minX || px - 0.25 > b.maxX || pz + 0.25 < b.minZ || pz - 0.25 > b.maxZ) {
          continue;
        }
        const obstacleTopRel = b.maxY - y;
        // Must be waist-to-chest height (not floor, not tall wall)
        if (obstacleTopRel < 0.42 || obstacleTopRel > 1.52) continue;
        // Must actually be in front vertically (bottom not way above head)
        if (b.minY > y + 1.15) continue;

        // Check thickness along forward direction so players can't vault through huge walls/buildings
        const spanX = b.maxX - b.minX;
        const spanZ = b.maxZ - b.minZ;
        const forwardDepth = Math.abs(fwdX) * spanX + Math.abs(fwdZ) * spanZ;
        if (!b.vaultable && forwardDepth > 1.85) continue;
        if (forwardDepth > 2.8) continue;

        candidate = b;
        break;
      }
      if (candidate) break;
    }

    if (!candidate) return null;

    // Determine clear landing point just past the obstacle (or on top if wider deck)
    const spanX = candidate.maxX - candidate.minX;
    const spanZ = candidate.maxZ - candidate.minZ;
    const depth = Math.abs(fwdX) * spanX + Math.abs(fwdZ) * spanZ;

    // Project cleanly past the far edge of the obstacle
    const clearDist = Math.min(2.6, Math.max(1.55, depth + 1.05));
    const landX = x + fwdX * clearDist;
    const landZ = z + fwdZ * clearDist;
    const topY = candidate.maxY;

    // Make sure headspace over the top of the obstacle AND at the exit is unobstructed
    const midX = x + fwdX * (clearDist * 0.5);
    const midZ = z + fwdZ * (clearDist * 0.5);
    if (this.overlapsSolid(midX, topY + 0.08, midZ, playerRadius * 0.85, standHeight * 0.72, candidate.id)) {
      return null;
    }

    // Find safe landing Y (either continuing at topY or dropping slightly toward floor height)
    const landY = Math.max(y, topY - 0.15);
    if (this.overlapsSolid(landX, landY + 0.1, landZ, playerRadius * 0.85, standHeight * 0.85, candidate.id)) {
      // Fallback: land directly on top of the obstacle if clear
      if (!this.overlapsSolid(midX, topY + 0.05, midZ, playerRadius * 0.9, standHeight, candidate.id)) {
        return {
          box: candidate,
          topY,
          landX: midX,
          landY: topY + 0.02,
          landZ: midZ,
          forwardX: fwdX,
          forwardZ: fwdZ,
        };
      }
      return null;
    }

    return {
      box: candidate,
      topY,
      landX,
      landY: topY + 0.02,
      landZ,
      forwardX: fwdX,
      forwardZ: fwdZ,
    };
  }

  /**
   * Detects a reachable ledge right in front of an airborne player for ledge recovery (mantling).
   */
  public findMantleTarget(
    x: number,
    y: number,
    z: number,
    fwdX: number,
    fwdZ: number,
    playerRadius: number,
    standHeight: number
  ): MantleTarget | null {
    const probeDist = playerRadius + 0.52;
    const px = x + fwdX * probeDist;
    const pz = z + fwdZ * probeDist;

    let best: MantleTarget | null = null;
    let bestDelta = Infinity;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.mantleable) continue;

      // Probe point must be horizontally inside the ledge box
      if (px < b.minX - 0.1 || px > b.maxX + 0.1 || pz < b.minZ - 0.1 || pz > b.maxZ + 0.1) {
        continue;
      }

      // Ledge top must be above player's feet by 0.25m .. 1.65m (reachable chest/head grab zone)
      const deltaY = b.maxY - y;
      if (deltaY < 0.22 || deltaY > 1.68) continue;

      // Compute landing point inset inside the platform top
      const insetX = Math.max(b.minX + playerRadius + 0.12, Math.min(b.maxX - playerRadius - 0.12, x + fwdX * (playerRadius + 0.45)));
      const insetZ = Math.max(b.minZ + playerRadius + 0.12, Math.min(b.maxZ - playerRadius - 0.12, z + fwdZ * (playerRadius + 0.45)));

      // Check that the standing spot on top of the ledge is completely clear
      if (this.overlapsSolid(insetX, b.maxY + 0.04, insetZ, playerRadius * 0.9, standHeight, b.id)) {
        continue;
      }

      if (deltaY < bestDelta) {
        bestDelta = deltaY;
        best = {
          box: b,
          ledgeY: b.maxY,
          landX: insetX,
          landZ: insetZ,
        };
      }
    }

    return best;
  }

  /**
   * Finds if the player is close enough to grab a zipline cable.
   */
  public findNearbyZipline(
    pos: THREE.Vector3,
    eyeHeight: number,
    ignoreId: string | null
  ): { zipline: ZiplineDef; t: number; distance: number } | null {
    // Check from upper chest/hand height
    const handY = pos.y + eyeHeight + 0.15;
    let best: { zipline: ZiplineDef; t: number; distance: number } | null = null;

    for (const z of this.ziplines) {
      if (z.id === ignoreId) continue;
      const vx = pos.x - z.start.x;
      const vy = handY - z.start.y;
      const vz = pos.z - z.start.z;

      const proj = vx * z.direction.x + vy * z.direction.y + vz * z.direction.z;
      const t = proj / z.length;
      // Only grab along the active span (not after the very end)
      if (t < -0.03 || t > 0.88) continue;
      const clampedT = Math.max(0, Math.min(0.88, t));

      const cx = z.start.x + z.direction.x * clampedT * z.length;
      const cy = z.start.y + z.direction.y * clampedT * z.length;
      const cz = z.start.z + z.direction.z * clampedT * z.length;

      const dx = pos.x - cx;
      const dy = handY - cy;
      const dz = pos.z - cz;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist <= z.grabRadius && (!best || dist < best.distance)) {
        best = { zipline: z, t: clampedT, distance: dist };
      }
    }

    return best;
  }
}
