import * as THREE from 'three';

export type CardinalDir = '+x' | '-x' | '+z' | '-z';

export interface ColliderTags {
  solid?: boolean;
  wallRun?: boolean;
  wallRunFace?: CardinalDir | 'any';
  vaultable?: boolean;
  ledge?: boolean;
  noMantle?: boolean;
  slideRoof?: boolean;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tags: ColliderTags;
}

export interface RampVolume {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  topY: number;
  direction: CardinalDir; // direction going uphill
  launchBoostY: number;
  launchBoostForward: number;
}

export interface ZiplineDef {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  hangOffset: number;
}

export interface WallRunCandidate {
  collider: ColliderBox;
  side: -1 | 1; // -1 = wall is to player's left, +1 = wall is to player's right
  normalX: number;
  normalZ: number;
  tangentX: number;
  tangentZ: number;
  snapX: number | null;
  snapZ: number | null;
  distance: number;
}

export interface VaultCandidate {
  collider: ColliderBox;
  topY: number;
  apexX: number;
  apexZ: number;
  endX: number;
  endY: number;
  endZ: number;
  endGrounded: boolean;
  forwardX: number;
  forwardZ: number;
}

export interface LedgeMantleCandidate {
  collider: ColliderBox;
  ledgeY: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  normalX: number;
  normalZ: number;
}

export interface ZiplineMatch {
  zipline: ZiplineDef;
  t: number;
  point: THREE.Vector3;
}

export const PLAYER_RADIUS = 0.36;
export const PLAYER_STAND_HEIGHT = 1.8;
export const PLAYER_SLIDE_HEIGHT = 0.86;

const SKIN = 0.002;

/**
 * Lightweight, deterministic spatial collision world for rooftops, walls,
 * low ducts, sloped springboard ramps, ledges, and ziplines.
 */
export class CollisionWorld {
  public readonly boxes: ColliderBox[] = [];
  public readonly ramps: RampVolume[] = [];
  public readonly ziplines: ZiplineDef[] = [];

  public clear(): void {
    this.boxes.length = 0;
    this.ramps.length = 0;
    this.ziplines.length = 0;
  }

  public addBox(box: ColliderBox): ColliderBox {
    if (box.tags.solid === undefined) {
      box.tags.solid = true;
    }
    this.boxes.push(box);
    return box;
  }

  public addBoxFromCenter(
    id: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tags: ColliderTags = {}
  ): ColliderBox {
    return this.addBox({
      id,
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tags: { solid: true, ...tags },
    });
  }

  public addRamp(ramp: RampVolume): RampVolume {
    this.ramps.push(ramp);
    return ramp;
  }

  public addZipline(zipline: ZiplineDef): ZiplineDef {
    this.ziplines.push(zipline);
    return zipline;
  }

  /**
   * Returns true if a player cylinder/AABB at (x, feetY, z) with given height overlaps any solid box.
   */
  public overlapsSolid(
    x: number,
    feetY: number,
    z: number,
    height: number,
    radius = PLAYER_RADIUS,
    ignoreId?: string
  ): boolean {
    const pMinX = x - radius + SKIN;
    const pMaxX = x + radius - SKIN;
    const pMinY = feetY + SKIN;
    const pMaxY = feetY + height - SKIN;
    const pMinZ = z - radius + SKIN;
    const pMaxZ = z + radius - SKIN;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.tags.solid || b.id === ignoreId) continue;
      if (
        pMaxX > b.minX &&
        pMinX < b.maxX &&
        pMaxY > b.minY &&
        pMinY < b.maxY &&
        pMaxZ > b.minZ &&
        pMinZ < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks whether the player can safely expand from sliding to standing height at (x, feetY, z).
   */
  public hasStandingHeadroom(x: number, feetY: number, z: number): boolean {
    return !this.overlapsSolid(x, feetY + 0.04, z, PLAYER_STAND_HEIGHT - 0.04, PLAYER_RADIUS - 0.02);
  }

  /**
   * Returns the highest floor Y beneath (x, fromY, z) within maxDrop, or null if none.
   */
  public sampleFloorY(
    x: number,
    fromY: number,
    z: number,
    maxDrop: number,
    radius = PLAYER_RADIUS - 0.03
  ): number | null {
    const pMinX = x - radius;
    const pMaxX = x + radius;
    const pMinZ = z - radius;
    const pMaxZ = z + radius;

    let bestY: number | null = null;
    const minAcceptY = fromY - maxDrop;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.tags.solid) continue;
      if (pMaxX > b.minX && pMinX < b.maxX && pMaxZ > b.minZ && pMinZ < b.maxZ) {
        if (b.maxY <= fromY + 0.08 && b.maxY >= minAcceptY) {
          if (bestY === null || b.maxY > bestY) {
            bestY = b.maxY;
          }
        }
      }
    }

    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      const ry = this.getRampSurfaceY(r, x, z);
      if (ry !== null && ry <= fromY + 0.16 && ry >= minAcceptY) {
        if (bestY === null || ry > bestY) {
          bestY = ry;
        }
      }
    }

    return bestY;
  }

  public getRampSurfaceY(ramp: RampVolume, x: number, z: number): number | null {
    const pad = PLAYER_RADIUS * 0.55;
    if (
      x < ramp.minX - pad ||
      x > ramp.maxX + pad ||
      z < ramp.minZ - pad ||
      z > ramp.maxZ + pad
    ) {
      return null;
    }

    let t = 0;
    switch (ramp.direction) {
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
    const clampedT = Math.max(0, Math.min(1, t));
    return ramp.baseY + clampedT * (ramp.topY - ramp.baseY);
  }

  public getRampProgress(ramp: RampVolume, x: number, z: number): number {
    switch (ramp.direction) {
      case '-z':
        return Math.max(0, Math.min(1, (ramp.maxZ - z) / Math.max(0.001, ramp.maxZ - ramp.minZ)));
      case '+z':
        return Math.max(0, Math.min(1, (z - ramp.minZ) / Math.max(0.001, ramp.maxZ - ramp.minZ)));
      case '+x':
        return Math.max(0, Math.min(1, (x - ramp.minX) / Math.max(0.001, ramp.maxX - ramp.minX)));
      case '-x':
        return Math.max(0, Math.min(1, (ramp.maxX - x) / Math.max(0.001, ramp.maxX - ramp.minX)));
    }
  }

  public findActiveRamp(x: number, feetY: number, z: number): { ramp: RampVolume; y: number } | null {
    let best: { ramp: RampVolume; y: number } | null = null;
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      const ry = this.getRampSurfaceY(r, x, z);
      if (ry === null) continue;
      if (feetY >= ry - 0.55 && feetY <= ry + 0.24) {
        if (!best || ry > best.y) {
          best = { ramp: r, y: ry };
        }
      }
    }
    return best;
  }

  /**
   * Moves and resolves the player's AABB against all solid boxes and ramps in a sub-stepped pass.
   */
  public moveAndResolve(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    height: number,
    dt: number,
    wasGrounded: boolean
  ): {
    grounded: boolean;
    hitCeiling: boolean;
    activeRamp: RampVolume | null;
    groundBox: ColliderBox | null;
    steppedUp: boolean;
  } {
    const dx = vel.x * dt;
    const dz = vel.z * dt;

    // Subdivide large displacements to guarantee no tunneling at high sprint/launch speeds.
    const maxHoriz = Math.max(Math.abs(dx), Math.abs(dz));
    const substeps = Math.max(1, Math.ceil(maxHoriz / (PLAYER_RADIUS * 0.45)));
    const subDt = dt / substeps;

    let grounded = false;
    let hitCeiling = false;
    let activeRamp: RampVolume | null = null;
    let groundBox: ColliderBox | null = null;
    let steppedUp = false;

    for (let step = 0; step < substeps; step++) {
      const stepDx = vel.x * subDt;
      const stepDz = vel.z * subDt;
      const stepDy = vel.y * subDt;

      // 1. Horizontal X pass
      pos.x += stepDx;
      const xRes = this.resolveHorizontalAxis(pos, vel, height, 'x', wasGrounded || grounded);
      if (xRes.steppedUp) steppedUp = true;

      // 2. Horizontal Z pass
      pos.z += stepDz;
      const zRes = this.resolveHorizontalAxis(pos, vel, height, 'z', wasGrounded || grounded);
      if (zRes.steppedUp) steppedUp = true;

      // 3. Vertical Y pass
      const prevY = pos.y;
      pos.y += stepDy;

      const pMinX = pos.x - PLAYER_RADIUS + SKIN;
      const pMaxX = pos.x + PLAYER_RADIUS - SKIN;
      const pMinZ = pos.z - PLAYER_RADIUS + SKIN;
      const pMaxZ = pos.z + PLAYER_RADIUS - SKIN;

      grounded = false;
      groundBox = null;

      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!b.tags.solid) continue;
        if (pMaxX <= b.minX || pMinX >= b.maxX || pMaxZ <= b.minZ || pMinZ >= b.maxZ) {
          continue;
        }
        const pMinY = pos.y;
        const pMaxY = pos.y + height;
        if (pMaxY <= b.minY || pMinY >= b.maxY) {
          continue;
        }

        // Landing on top of box
        if (vel.y <= 0 && prevY >= b.maxY - 0.22) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
          groundBox = b;
        } else if (vel.y > 0 && prevY + height <= b.minY + 0.22) {
          // Hitting underside of low obstacle / ceiling
          pos.y = b.minY - height;
          vel.y = 0;
          hitCeiling = true;
        } else {
          // Penetration fallback: push along smallest vertical distance
          const pushUp = b.maxY - pMinY;
          const pushDown = pMaxY - b.minY;
          if (pushUp <= pushDown) {
            pos.y = b.maxY;
            if (vel.y < 0) vel.y = 0;
            grounded = true;
            groundBox = b;
          } else {
            pos.y = b.minY - height;
            if (vel.y > 0) vel.y = 0;
            hitCeiling = true;
          }
        }
      }

      // 4. Ramp surface resolution (elevates player cleanly along springboards & stairs)
      const rampHit = this.findActiveRamp(pos.x, pos.y, pos.z);
      if (rampHit && vel.y <= 3.0) {
        if (pos.y <= rampHit.y + 0.08) {
          pos.y = rampHit.y;
          if (vel.y < 0) vel.y = 0;
          grounded = true;
          activeRamp = rampHit.ramp;
        }
      }

      // 5. Ground probe when resting flush on a surface
      if (!grounded && vel.y <= 0.05) {
        const probeY = pos.y - 0.05;
        for (let i = 0; i < this.boxes.length; i++) {
          const b = this.boxes[i];
          if (!b.tags.solid) continue;
          if (pMaxX <= b.minX || pMinX >= b.maxX || pMaxZ <= b.minZ || pMinZ >= b.maxZ) {
            continue;
          }
          if (probeY <= b.maxY && pos.y >= b.maxY - 0.08) {
            pos.y = b.maxY;
            vel.y = 0;
            grounded = true;
            groundBox = b;
            break;
          }
        }
      }
    }

    return { grounded, hitCeiling, activeRamp, groundBox, steppedUp };
  }

  private resolveHorizontalAxis(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    height: number,
    axis: 'x' | 'z',
    allowStepUp: boolean
  ): { steppedUp: boolean } {
    const STEP_UP_MAX = 0.24;
    let steppedUp = false;

    const pMinY = pos.y + 0.03;
    const pMaxY = pos.y + height - 0.03;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.tags.solid) continue;
      if (pMaxY <= b.minY || pMinY >= b.maxY) continue;

      const pMinX = pos.x - PLAYER_RADIUS;
      const pMaxX = pos.x + PLAYER_RADIUS;
      const pMinZ = pos.z - PLAYER_RADIUS;
      const pMaxZ = pos.z + PLAYER_RADIUS;

      if (pMaxX <= b.minX || pMinX >= b.maxX || pMaxZ <= b.minZ || pMinZ >= b.maxZ) {
        continue;
      }

      // Smooth step-up for small rooftop curbs / lip transitions
      const stepDelta = b.maxY - pos.y;
      if (allowStepUp && stepDelta > 0 && stepDelta <= STEP_UP_MAX) {
        if (!this.overlapsSolid(pos.x, b.maxY + 0.01, pos.z, height - 0.02, PLAYER_RADIUS - 0.01, b.id)) {
          pos.y = b.maxY;
          steppedUp = true;
          continue;
        }
      }

      if (axis === 'x') {
        const penLeft = pMaxX - b.minX;
        const penRight = b.maxX - pMinX;
        if (penLeft < penRight) {
          pos.x = b.minX - PLAYER_RADIUS - SKIN;
          if (vel.x > 0) vel.x = 0;
        } else {
          pos.x = b.maxX + PLAYER_RADIUS + SKIN;
          if (vel.x < 0) vel.x = 0;
        }
      } else {
        const penNear = pMaxZ - b.minZ;
        const penFar = b.maxZ - pMinZ;
        if (penNear < penFar) {
          pos.z = b.minZ - PLAYER_RADIUS - SKIN;
          if (vel.z > 0) vel.z = 0;
        } else {
          pos.z = b.maxZ + PLAYER_RADIUS + SKIN;
          if (vel.z < 0) vel.z = 0;
        }
      }
    }

    return { steppedUp };
  }

  /**
   * Detects a runnable vertical wall face to the left or right of the airborne player.
   */
  public findWallRunCandidate(
    pos: THREE.Vector3,
    forwardX: number,
    forwardZ: number,
    velX: number,
    velZ: number,
    lastWallId: string | null,
    wallCooldown: number
  ): WallRunCandidate | null {
    // Player's right vector in XZ plane: (forwardX, 0, forwardZ) x (0, 1, 0) = (-forwardZ, 0, forwardX)
    const rightX = -forwardZ;
    const rightZ = forwardX;
    const reach = PLAYER_RADIUS + 0.88;
    const bodyMinY = pos.y + 0.2;
    const bodyMaxY = pos.y + PLAYER_STAND_HEIGHT - 0.15;

    let best: WallRunCandidate | null = null;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.tags.solid || !b.tags.wallRun) continue;
      if (b.id === lastWallId && wallCooldown > 0) continue;
      if (bodyMaxY <= b.minY + 0.1 || bodyMinY >= b.maxY - 0.25) continue;

      const allowed = b.tags.wallRunFace ?? 'any';

      // Evaluate each vertical face of the box that could be adjacent to the player
      const faces: Array<{
        dir: CardinalDir;
        nx: number;
        nz: number;
        dist: number;
        withinSpan: boolean;
        snapX: number | null;
        snapZ: number | null;
      }> = [
        {
          dir: '+x',
          nx: 1,
          nz: 0,
          dist: pos.x - b.maxX,
          withinSpan: pos.z >= b.minZ + 0.2 && pos.z <= b.maxZ - 0.2,
          snapX: b.maxX + PLAYER_RADIUS + 0.06,
          snapZ: null,
        },
        {
          dir: '-x',
          nx: -1,
          nz: 0,
          dist: b.minX - pos.x,
          withinSpan: pos.z >= b.minZ + 0.2 && pos.z <= b.maxZ - 0.2,
          snapX: b.minX - PLAYER_RADIUS - 0.06,
          snapZ: null,
        },
        {
          dir: '+z',
          nx: 0,
          nz: 1,
          dist: pos.z - b.maxZ,
          withinSpan: pos.x >= b.minX + 0.2 && pos.x <= b.maxX - 0.2,
          snapX: null,
          snapZ: b.maxZ + PLAYER_RADIUS + 0.06,
        },
        {
          dir: '-z',
          nx: 0,
          nz: -1,
          dist: b.minZ - pos.z,
          withinSpan: pos.x >= b.minX + 0.2 && pos.x <= b.maxX - 0.2,
          snapX: null,
          snapZ: b.minZ - PLAYER_RADIUS - 0.06,
        },
      ];

      for (const face of faces) {
        if (allowed !== 'any' && allowed !== face.dir) continue;
        if (!face.withinSpan) continue;
        if (face.dist < -0.15 || face.dist > reach) continue;

        // Check whether wall is primarily to player's left or right (not straight head-on)
        // Normal points FROM wall TOWARD player:
        // If wall is on right, normal points LEFT => dot(normal, right) < 0
        // If wall is on left, normal points RIGHT => dot(normal, right) > 0
        const sideDot = face.nx * rightX + face.nz * rightZ;
        if (Math.abs(sideDot) < 0.45) continue;

        const side: -1 | 1 = sideDot > 0 ? -1 : 1;

        // Compute tangent vector along wall aligned with player's forward look/velocity
        const t1x = -face.nz;
        const t1z = face.nx;
        const alignLook = t1x * forwardX + t1z * forwardZ;
        const alignVel = t1x * velX + t1z * velZ;
        const sign = alignLook * 0.6 + alignVel * 0.4 >= 0 ? 1 : -1;
        const tangentX = t1x * sign;
        const tangentZ = t1z * sign;

        // Player must be facing mostly along the wall (not backwards into it)
        const forwardAlongWall = forwardX * tangentX + forwardZ * tangentZ;
        if (forwardAlongWall < 0.25) continue;

        // Player must not be actively flying sharply away from the wall
        const velAway = velX * face.nx + velZ * face.nz;
        if (velAway > 4.2) continue;

        if (!best || face.dist < best.distance) {
          best = {
            collider: b,
            side,
            normalX: face.nx,
            normalZ: face.nz,
            tangentX,
            tangentZ,
            snapX: face.snapX,
            snapZ: face.snapZ,
            distance: face.dist,
          };
        }
      }
    }

    return best;
  }

  /**
   * Detects a small vaultable obstacle directly ahead of the player and validates clear headroom & landing space.
   */
  public findVaultCandidate(
    pos: THREE.Vector3,
    forwardX: number,
    forwardZ: number
  ): VaultCandidate | null {
    const len = Math.hypot(forwardX, forwardZ);
    if (len < 0.001) return null;
    const fx = forwardX / len;
    const fz = forwardZ / len;

    const probeDistances = [0.55, 0.95, 1.35, 1.75];

    for (let p = 0; p < probeDistances.length; p++) {
      const dist = probeDistances[p];
      const px = pos.x + fx * dist;
      const pz = pos.z + fz * dist;

      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!b.tags.solid) continue;

        const obstacleHeight = b.maxY - pos.y;
        // Must be a low/medium obstacle (never vault through tall walls)
        if (obstacleHeight < 0.42 || obstacleHeight > 1.52) continue;

        const isExplicitVault = Boolean(b.tags.vaultable);
        const widthX = b.maxX - b.minX;
        const widthZ = b.maxZ - b.minZ;
        const minHorizontalThickness = Math.min(widthX, widthZ);

        // Allow explicit vaultable obstacles or narrow low rails/blocks
        if (!isExplicitVault && minHorizontalThickness > 1.35) continue;

        // Check probe point intersects obstacle horizontally (with small radius tolerance)
        const pad = 0.22;
        if (px < b.minX - pad || px > b.maxX + pad || pz < b.minZ - pad || pz > b.maxZ + pad) {
          continue;
        }
        // Obstacle must intersect vertical zone near waist/knees
        if (b.minY > pos.y + 0.9) continue;

        // Calculate clean traversal across the box along forward direction
        const exitStep = this.computeExitDistanceAcrossBox(pos.x, pos.z, fx, fz, b);
        if (exitStep === null || exitStep > 3.6) continue;

        const apexDist = Math.max(0.5, exitStep * 0.5);
        const apexX = pos.x + fx * apexDist;
        const apexZ = pos.z + fz * apexDist;
        const topY = b.maxY + 0.14;

        const endX = pos.x + fx * (exitStep + PLAYER_RADIUS + 0.48);
        const endZ = pos.z + fz * (exitStep + PLAYER_RADIUS + 0.48);

        // Ensure nothing tall blocks the player over the obstacle (prevents vaulting through walls!)
        if (this.overlapsSolid(apexX, topY, apexZ, PLAYER_STAND_HEIGHT - 0.2, PLAYER_RADIUS - 0.04, b.id)) {
          continue;
        }

        // Check floor behind obstacle
        const floorBehind = this.sampleFloorY(endX, b.maxY + 0.1, endZ, 3.0);
        const endY = floorBehind !== null ? floorBehind : b.maxY + 0.08;
        const endGrounded = floorBehind !== null;

        // Ensure landing area is unobstructed
        if (this.overlapsSolid(endX, endY + 0.04, endZ, PLAYER_STAND_HEIGHT - 0.1, PLAYER_RADIUS - 0.03, b.id)) {
          continue;
        }

        return {
          collider: b,
          topY,
          apexX,
          apexZ,
          endX,
          endY,
          endZ,
          endGrounded,
          forwardX: fx,
          forwardZ: fz,
        };
      }
    }

    return null;
  }

  private computeExitDistanceAcrossBox(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    b: ColliderBox
  ): number | null {
    // Slab intersection in XZ plane to get far exit distance along (dx, dz)
    let tMin = -Infinity;
    let tMax = Infinity;

    if (Math.abs(dx) > 1e-5) {
      const tx1 = (b.minX - ox) / dx;
      const tx2 = (b.maxX - ox) / dx;
      tMin = Math.max(tMin, Math.min(tx1, tx2));
      tMax = Math.min(tMax, Math.max(tx1, tx2));
    } else if (ox < b.minX || ox > b.maxX) {
      return null;
    }

    if (Math.abs(dz) > 1e-5) {
      const tz1 = (b.minZ - oz) / dz;
      const tz2 = (b.maxZ - oz) / dz;
      tMin = Math.max(tMin, Math.min(tz1, tz2));
      tMax = Math.min(tMax, Math.max(tz1, tz2));
    } else if (oz < b.minZ || oz > b.maxZ) {
      return null;
    }

    if (tMax < Math.max(0, tMin)) return null;
    return tMax;
  }

  /**
   * Detects a reachable rooftop ledge directly in front of an airborne player for smooth recovery mantling.
   */
  public findLedgeMantleCandidate(
    pos: THREE.Vector3,
    forwardX: number,
    forwardZ: number
  ): LedgeMantleCandidate | null {
    const len = Math.hypot(forwardX, forwardZ);
    if (len < 0.001) return null;
    const fx = forwardX / len;
    const fz = forwardZ / len;

    const probeDist = PLAYER_RADIUS + 0.45;
    const px = pos.x + fx * probeDist;
    const pz = pos.z + fz * probeDist;

    let best: LedgeMantleCandidate | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.tags.solid || b.tags.noMantle) continue;

      // Rooftop ledge top must be reachable between knees and just above head
      const heightDiff = b.maxY - pos.y;
      if (heightDiff < 0.35 || heightDiff > 2.25) continue;

      // Must be horizontally inside the top surface at probe point
      if (px < b.minX || px > b.maxX || pz < b.minZ || pz > b.maxZ) continue;

      // Player must currently be outside the box horizontally (approaching the edge)
      const currentlyInside =
        pos.x > b.minX - 0.05 &&
        pos.x < b.maxX + 0.05 &&
        pos.z > b.minZ - 0.05 &&
        pos.z < b.maxZ + 0.05;
      if (currentlyInside) continue;

      // Target standing position slightly inward from the edge on top of the platform
      const inset = PLAYER_RADIUS + 0.22;
      const targetX = Math.max(b.minX + inset, Math.min(b.maxX - inset, px + fx * 0.28));
      const targetZ = Math.max(b.minZ + inset, Math.min(b.maxZ - inset, pz + fz * 0.28));
      const targetY = b.maxY;

      // Check standing clearance on top of the ledge
      if (this.overlapsSolid(targetX, targetY + 0.05, targetZ, PLAYER_STAND_HEIGHT - 0.05, PLAYER_RADIUS - 0.03, b.id)) {
        continue;
      }

      // Check vertical path up along the front of the ledge is clear
      if (this.overlapsSolid(pos.x, pos.y + 0.2, pos.z, heightDiff + 0.3, PLAYER_RADIUS - 0.04, b.id)) {
        continue;
      }

      // Approximate outward face normal
      let normalX = -fx;
      let normalZ = -fz;
      const distXMin = Math.abs(pos.x - b.minX);
      const distXMax = Math.abs(pos.x - b.maxX);
      const distZMin = Math.abs(pos.z - b.minZ);
      const distZMax = Math.abs(pos.z - b.maxZ);
      const minEdge = Math.min(distXMin, distXMax, distZMin, distZMax);
      if (minEdge === distXMin) {
        normalX = -1;
        normalZ = 0;
      } else if (minEdge === distXMax) {
        normalX = 1;
        normalZ = 0;
      } else if (minEdge === distZMin) {
        normalX = 0;
        normalZ = -1;
      } else {
        normalX = 0;
        normalZ = 1;
      }

      const score = Math.abs(heightDiff - 1.1);
      if (score < bestScore) {
        bestScore = score;
        best = {
          collider: b,
          ledgeY: b.maxY,
          targetX,
          targetY,
          targetZ,
          normalX,
          normalZ,
        };
      }
    }

    return best;
  }

  /**
   * Finds a nearby zipline cable the player can latch onto.
   */
  public findZiplineCandidate(
    pos: THREE.Vector3,
    eyeHeight: number,
    lastZiplineId: string | null,
    ziplineCooldown: number,
    maxDist = 2.4
  ): ZiplineMatch | null {
    const headX = pos.x;
    const headY = pos.y + eyeHeight + 0.45;
    const headZ = pos.z;

    const ab = new THREE.Vector3();
    const ap = new THREE.Vector3();
    const closest = new THREE.Vector3();

    for (let i = 0; i < this.ziplines.length; i++) {
      const z = this.ziplines[i];
      if (z.id === lastZiplineId && ziplineCooldown > 0) continue;

      ab.subVectors(z.end, z.start);
      const lenSq = ab.lengthSq();
      if (lenSq < 0.01) continue;

      ap.set(headX - z.start.x, headY - z.start.y, headZ - z.start.z);
      const rawT = ap.dot(ab) / lenSq;

      // Allow latching on the first 65% of the cable
      if (rawT < -0.02 || rawT > 0.65) continue;
      const t = Math.max(0.01, Math.min(0.65, rawT));

      closest.copy(z.start).addScaledVector(ab, t);
      const horizDist = Math.hypot(headX - closest.x, headZ - closest.z);
      const vertDist = Math.abs(headY - closest.y);

      if (horizDist <= maxDist && vertDist <= 2.65) {
        return { zipline: z, t, point: closest.clone() };
      }
    }
    return null;
  }
}
