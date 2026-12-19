export type SurfaceType = 'concrete' | 'metal' | 'red';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  surface: SurfaceType;
  vaultable?: boolean;
  ledgeable?: boolean;
  blocksHeadroom?: boolean; // default true
}

export interface RampCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Y height at maxZ edge (entry when running toward -Z) */
  yAtMaxZ: number;
  /** Y height at minZ edge (exit when running toward -Z) */
  yAtMinZ: number;
  thickness: number;
  surface: SurfaceType;
  isLaunchRamp?: boolean;
  launchVy?: number;
  launchMinSpeed?: number;
}

export interface WallRunPanel {
  id: string;
  /** Outward unit normal pointing toward the playable corridor */
  normalX: number;
  normalZ: number;
  /** Plane coordinate along the normal axis (e.g. X if normalX != 0) */
  planeCoord: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  minX: number;
  maxX: number;
  /** Preferred running tangent direction along the wall */
  forwardX: number;
  forwardZ: number;
}

export interface ZiplineCable {
  id: string;
  start: Vec3;
  end: Vec3;
  length: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  grabRadius: number;
  speedStart: number;
  speedMax: number;
}

export interface TriggerZone {
  id: string;
  kind: 'checkpoint' | 'finish' | 'hint';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  label?: string;
  section?: string;
  checkpointIndex?: number;
  spawnPos?: Vec3;
  spawnYaw?: number;
}

export interface HorizontalHit {
  box: BoxCollider;
  normalX: number;
  normalZ: number;
  penetration: number;
}

export class CollisionWorld {
  readonly boxes: BoxCollider[] = [];
  readonly ramps: RampCollider[] = [];
  readonly wallRunPanels: WallRunPanel[] = [];
  readonly ziplines: ZiplineCable[] = [];
  readonly triggers: TriggerZone[] = [];

  addBox(box: BoxCollider): BoxCollider {
    this.boxes.push(box);
    return box;
  }

  addRamp(ramp: RampCollider): RampCollider {
    this.ramps.push(ramp);
    return ramp;
  }

  addWallRunPanel(panel: WallRunPanel): WallRunPanel {
    this.wallRunPanels.push(panel);
    return panel;
  }

  addZipline(
    id: string,
    start: Vec3,
    end: Vec3,
    grabRadius = 2.3,
    speedStart = 13.5,
    speedMax = 21.5
  ): ZiplineCable {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dz = end.z - start.z;
    const length = Math.hypot(dx, dy, dz);
    const cable: ZiplineCable = {
      id,
      start,
      end,
      length,
      dirX: dx / length,
      dirY: dy / length,
      dirZ: dz / length,
      grabRadius,
      speedStart,
      speedMax,
    };
    this.ziplines.push(cable);
    return cable;
  }

  addTrigger(trigger: TriggerZone): TriggerZone {
    this.triggers.push(trigger);
    return trigger;
  }

  /**
   * Computes ramp surface elevation at (x, z), or null if outside ramp bounds.
   */
  getRampHeight(ramp: RampCollider, x: number, z: number): number | null {
    if (x < ramp.minX || x > ramp.maxX || z < ramp.minZ || z > ramp.maxZ) {
      return null;
    }
    const spanZ = ramp.maxZ - ramp.minZ;
    if (spanZ <= 1e-4) return Math.max(ramp.yAtMaxZ, ramp.yAtMinZ);
    const t = (ramp.maxZ - z) / spanZ; // 0 at maxZ (start), 1 at minZ (lip)
    return ramp.yAtMaxZ + (ramp.yAtMinZ - ramp.yAtMaxZ) * t;
  }

  /**
   * Checks whether a player standing at (x, z, footY) has clear headroom to targetHeight.
   */
  hasHeadroom(x: number, z: number, footY: number, radius: number, targetHeight: number): boolean {
    const r = radius - 0.03;
    const yBottom = footY + 0.25;
    const yTop = footY + targetHeight;
    for (const b of this.boxes) {
      if (b.blocksHeadroom === false) continue;
      if (
        x + r > b.minX &&
        x - r < b.maxX &&
        z + r > b.minZ &&
        z - r < b.maxZ &&
        yTop > b.minY &&
        yBottom < b.maxY
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Resolves horizontal player collision against solid boxes using minimal overlap separation.
   * Returns hit list so parkour systems can inspect wall normals or ledges.
   */
  resolveHorizontal(
    pos: Vec3,
    radius: number,
    height: number,
    stepTolerance = 0.09
  ): HorizontalHit[] {
    const hits: HorizontalHit[] = [];
    const yMin = pos.y + stepTolerance;
    const yMax = pos.y + height - 0.04;

    // Two passes cleanly resolve interior corners without snagging
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.boxes) {
        if (yMax <= b.minY || yMin >= b.maxY) continue;
        const overlapX = Math.min(pos.x + radius - b.minX, b.maxX - (pos.x - radius));
        const overlapZ = Math.min(pos.z + radius - b.minZ, b.maxZ - (pos.z - radius));
        if (overlapX <= 0 || overlapZ <= 0) continue;

        if (overlapX < overlapZ) {
          const cx = (b.minX + b.maxX) * 0.5;
          const nx = pos.x < cx ? -1 : 1;
          pos.x += nx * overlapX;
          if (pass === 0) hits.push({ box: b, normalX: nx, normalZ: 0, penetration: overlapX });
        } else {
          const cz = (b.minZ + b.maxZ) * 0.5;
          const nz = pos.z < cz ? -1 : 1;
          pos.z += nz * overlapZ;
          if (pass === 0) hits.push({ box: b, normalX: 0, normalZ: nz, penetration: overlapZ });
        }
      }
    }

    return hits;
  }

  /**
   * Finds the highest walkable floor directly under player footprint at current Y.
   */
  findGround(
    x: number,
    z: number,
    footY: number,
    radius: number,
    snapDown: number,
    snapUp: number
  ): { y: number; surface: SurfaceType; ramp: RampCollider | null } | null {
    const r = radius - 0.02;
    let bestY = -Infinity;
    let bestSurface: SurfaceType = 'concrete';
    let bestRamp: RampCollider | null = null;

    for (const b of this.boxes) {
      if (x + r <= b.minX || x - r >= b.maxX || z + r <= b.minZ || z - r >= b.maxZ) {
        continue;
      }
      if (b.maxY <= footY + snapUp && b.maxY >= footY - snapDown && b.maxY > bestY) {
        bestY = b.maxY;
        bestSurface = b.surface;
        bestRamp = null;
      }
    }

    for (const ramp of this.ramps) {
      // Slightly generous horizontal footprint for smooth ramp entry/exit
      if (
        x + r <= ramp.minX ||
        x - r >= ramp.maxX ||
        z + r <= ramp.minZ ||
        z - r >= ramp.maxZ
      ) {
        continue;
      }
      const clampedX = Math.max(ramp.minX, Math.min(ramp.maxX, x));
      const clampedZ = Math.max(ramp.minZ, Math.min(ramp.maxZ, z));
      const ry = this.getRampHeight(ramp, clampedX, clampedZ);
      if (ry !== null && ry <= footY + snapUp && ry >= footY - snapDown && ry > bestY) {
        bestY = ry;
        bestSurface = ramp.surface;
        bestRamp = ramp;
      }
    }

    if (bestY === -Infinity) return null;
    return { y: bestY, surface: bestSurface, ramp: bestRamp };
  }

  /**
   * Resolves upward head collision against box undersides.
   */
  resolveCeiling(pos: Vec3, radius: number, height: number): boolean {
    const r = radius - 0.03;
    let hitCeiling = false;
    const headY = pos.y + height;
    for (const b of this.boxes) {
      if (
        pos.x + r > b.minX &&
        pos.x - r < b.maxX &&
        pos.z + r > b.minZ &&
        pos.z - r < b.maxZ &&
        headY > b.minY &&
        pos.y < b.minY + 0.15
      ) {
        pos.y = b.minY - height;
        hitCeiling = true;
      }
    }
    return hitCeiling;
  }

  /**
   * Finds the nearest runnable wall panel adjacent to the player within reachDist.
   */
  findWallRunPanel(
    pos: Vec3,
    radius: number,
    height: number,
    reachDist: number,
    excludeId: string | null
  ): { panel: WallRunPanel; dist: number } | null {
    let best: { panel: WallRunPanel; dist: number } | null = null;
    const centerY = pos.y + height * 0.52;

    for (const p of this.wallRunPanels) {
      if (p.id === excludeId) continue;
      if (centerY < p.minY || centerY > p.maxY) continue;

      if (Math.abs(p.normalX) > 0.5) {
        if (pos.z < p.minZ - 0.25 || pos.z > p.maxZ + 0.25) continue;
        // Signed distance from wall plane toward corridor
        const signed = (pos.x - p.planeCoord) * p.normalX;
        const gap = signed - radius;
        if (gap >= -0.25 && gap <= reachDist) {
          if (!best || Math.abs(gap) < best.dist) {
            best = { panel: p, dist: Math.abs(gap) };
          }
        }
      } else {
        if (pos.x < p.minX - 0.25 || pos.x > p.maxX + 0.25) continue;
        const signed = (pos.z - p.planeCoord) * p.normalZ;
        const gap = signed - radius;
        if (gap >= -0.25 && gap <= reachDist) {
          if (!best || Math.abs(gap) < best.dist) {
            best = { panel: p, dist: Math.abs(gap) };
          }
        }
      }
    }

    return best;
  }

  /**
   * Finds a nearby vaultable obstacle along the horizontal facing/movement direction.
   */
  findVaultTarget(
    pos: Vec3,
    dirX: number,
    dirZ: number,
    maxDist: number,
    radius: number
  ): { box: BoxCollider; endPos: Vec3; apexY: number; dist: number } | null {
    const dirLen = Math.hypot(dirX, dirZ);
    if (dirLen < 0.01) return null;
    const fx = dirX / dirLen;
    const fz = dirZ / dirLen;

    let best: { box: BoxCollider; endPos: Vec3; apexY: number; dist: number } | null = null;

    for (const b of this.boxes) {
      if (!b.vaultable) continue;
      const heightAboveFeet = b.maxY - pos.y;
      // Only vault obstacles between shin and chest height
      if (heightAboveFeet < 0.35 || heightAboveFeet > 1.55) continue;

      const depthZ = b.maxZ - b.minZ;
      const widthX = b.maxX - b.minX;
      // Reject wide buildings/walls that cannot be vaulted cleanly across
      const spanAlong = Math.abs(fx) * widthX + Math.abs(fz) * depthZ;
      if (spanAlong > 2.8) continue;

      // Closest point on obstacle XZ rectangle to player
      const cx = Math.max(b.minX, Math.min(b.maxX, pos.x));
      const cz = Math.max(b.minZ, Math.min(b.maxZ, pos.z));
      const vx = cx - pos.x;
      const vz = cz - pos.z;
      const dist = Math.hypot(vx, vz);
      if (dist > maxDist) continue;

      // Require looking / moving toward the obstacle
      const dot = dist > 0.05 ? (vx * fx + vz * fz) / dist : 1;
      if (dot < 0.45) continue;

      // Compute clean landing spot just past the obstacle along primary axis
      let endX = pos.x;
      let endZ = pos.z;
      if (Math.abs(fz) >= Math.abs(fx)) {
        const sgn = fz < 0 ? -1 : 1;
        endZ = sgn < 0 ? b.minZ - (radius + 0.55) : b.maxZ + (radius + 0.55);
        endX = Math.max(b.minX + radius * 0.6, Math.min(b.maxX - radius * 0.6, pos.x + fx * 0.45));
      } else {
        const sgn = fx < 0 ? -1 : 1;
        endX = sgn < 0 ? b.minX - (radius + 0.55) : b.maxX + (radius + 0.55);
        endZ = Math.max(b.minZ + radius * 0.6, Math.min(b.maxZ - radius * 0.6, pos.z + fz * 0.45));
      }

      // Check headroom above apex so player never vaults into a low ceiling
      const midX = (pos.x + endX) * 0.5;
      const midZ = (pos.z + endZ) * 0.5;
      if (!this.hasHeadroom(midX, midZ, b.maxY + 0.05, radius * 0.7, 1.35)) continue;

      if (!best || dist < best.dist) {
        best = {
          box: b,
          endPos: { x: endX, y: b.maxY + 0.06, z: endZ },
          apexY: b.maxY + 0.42,
          dist,
        };
      }
    }

    return best;
  }

  /**
   * Finds a reachable rooftop/platform ledge in front of an airborne player for mantling.
   */
  findLedgeMantle(
    pos: Vec3,
    dirX: number,
    dirZ: number,
    radius: number
  ): { box: BoxCollider; endPos: Vec3 } | null {
    const dirLen = Math.hypot(dirX, dirZ);
    if (dirLen < 0.01) return null;
    const fx = dirX / dirLen;
    const fz = dirZ / dirLen;

    for (const b of this.boxes) {
      if (b.ledgeable === false || b.vaultable) continue;
      // Ledge top must be near player's waist-to-just-above-head height
      const deltaY = b.maxY - pos.y;
      if (deltaY < 0.2 || deltaY > 2.0) continue;

      const cx = Math.max(b.minX, Math.min(b.maxX, pos.x));
      const cz = Math.max(b.minZ, Math.min(b.maxZ, pos.z));
      const vx = cx - pos.x;
      const vz = cz - pos.z;
      const dist = Math.hypot(vx, vz);
      if (dist > radius + 0.58 || dist < 0.01) continue;

      const dot = (vx * fx + vz * fz) / dist;
      if (dot < 0.48) continue;

      // Determine landing spot slightly inward from the grabbed edge
      let endX = cx;
      let endZ = cz;
      const pushIn = radius + 0.32;
      if (Math.abs(vz) >= Math.abs(vx)) {
        endZ = vz < 0 ? b.maxZ - pushIn : b.minZ + pushIn;
        endX = Math.max(b.minX + radius + 0.05, Math.min(b.maxX - radius - 0.05, pos.x));
      } else {
        endX = vx < 0 ? b.maxX - pushIn : b.minX + pushIn;
        endZ = Math.max(b.minZ + radius + 0.05, Math.min(b.maxZ - radius - 0.05, pos.z));
      }

      // Ensure clear standing headroom on top of the ledge
      if (!this.hasHeadroom(endX, endZ, b.maxY + 0.02, radius * 0.85, 1.82)) {
        continue;
      }

      return {
        box: b,
        endPos: { x: endX, y: b.maxY + 0.01, z: endZ },
      };
    }

    return null;
  }

  /**
   * Checks whether player's grab zone (hands/head) intersects any zipline cable.
   */
  findZiplineGrab(
    pos: Vec3,
    eyeHeight: number,
    allowStartOnly = false,
    excludeId: string | null = null
  ): { cable: ZiplineCable; t: number; dist: number } | null {
    const gx = pos.x;
    const gy = pos.y + eyeHeight + 0.35;
    const gz = pos.z;

    let best: { cable: ZiplineCable; t: number; dist: number } | null = null;
    for (const c of this.ziplines) {
      if (c.id === excludeId) continue;
      const px = gx - c.start.x;
      const py = gy - c.start.y;
      const pz = gz - c.start.z;
      let t = (px * c.dirX + py * c.dirY + pz * c.dirZ) / c.length;
      if (t < -0.02 || t > 0.88) continue;
      if (allowStartOnly && t > 0.16) continue;
      t = Math.max(0, t);

      const closestX = c.start.x + c.dirX * (t * c.length);
      const closestY = c.start.y + c.dirY * (t * c.length);
      const closestZ = c.start.z + c.dirZ * (t * c.length);
      const dist = Math.hypot(gx - closestX, gy - closestY, gz - closestZ);

      if (dist <= c.grabRadius && (!best || dist < best.dist)) {
        best = { cable: c, t, dist };
      }
    }

    return best;
  }

  /**
   * Returns all triggers currently containing the player's center point.
   */
  queryTriggers(pos: Vec3, height: number): TriggerZone[] {
    const cy = pos.y + height * 0.5;
    const out: TriggerZone[] = [];
    for (const t of this.triggers) {
      if (
        pos.x >= t.minX &&
        pos.x <= t.maxX &&
        cy >= t.minY &&
        cy <= t.maxY &&
        pos.z >= t.minZ &&
        pos.z <= t.maxZ
      ) {
        out.push(t);
      }
    }
    return out;
  }
}
