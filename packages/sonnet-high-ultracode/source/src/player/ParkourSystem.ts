import type { Box } from '../world/CollisionWorld';
import type { InputFrame } from './InputFrame';
import { PlayerPhysics, TUNING as T } from './PlayerPhysics';
import type { ClimbAnim, PlayerState, Vec3 } from './PlayerState';

export interface Wish {
  x: number;
  z: number;
  /** 0..1 input strength. */
  mag: number;
}

/** Convert strafe/forward input into a world-space horizontal direction. */
export function computeWish(s: PlayerState, input: InputFrame): Wish {
  let mx = input.moveX;
  let mz = input.moveZ;
  const len = Math.hypot(mx, mz);
  if (len < 0.001) return { x: 0, z: 0, mag: 0 };
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  const sin = Math.sin(s.yaw);
  const cos = Math.cos(s.yaw);
  // forward = (-sin, -cos), right = (cos, -sin)
  const x = cos * mx - sin * mz;
  const z = -sin * mx - cos * mz;
  const l = Math.hypot(x, z);
  return { x: x / l, z: z / l, mag: Math.min(1, len) };
}

interface LedgePlan {
  kind: 'vault' | 'mantle';
  box: Box;
  points: Vec3[];
  weights: number[];
  duration: number;
  dirX: number;
  dirZ: number;
}

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

/**
 * The "special" movement verbs: sliding, wall-running, vaulting and ledge
 * mantling. Each verb either takes over the player's velocity for a while
 * (slide, wall-run) or plays a short pre-validated procedural path (vault,
 * mantle). Normal running/jumping lives in PlayerController.
 */
export class ParkourSystem {
  private readonly ledgeHits: Box[] = [];

  constructor(private readonly physics: PlayerPhysics) {}

  // ---------------------------------------------------------------- Slide

  startSlide(s: PlayerState, boost: boolean): void {
    s.mode = 'slide';
    s.height = T.slideHeight;
    s.slideTime = 0;
    const speed = s.speed;
    if (boost && speed >= T.slideMinStartSpeed) {
      // A little push so the slide feels powerful, but never above the cap.
      const target = Math.min(speed + T.slideBoost, Math.max(speed, T.slideBoostCap));
      const k = target / speed;
      s.vel.x *= k;
      s.vel.z *= k;
    }
    s.events.push({ type: 'slideStart' });
  }

  endSlide(s: PlayerState): void {
    if (s.mode !== 'slide') return;
    s.height = T.standHeight;
    s.mode = s.grounded ? 'ground' : 'air';
    s.slideCooldown = 0.12;
    s.events.push({ type: 'slideEnd' });
  }

  /**
   * Slide: keep momentum, bleed it off with friction, allow gentle steering.
   * When the slide has slowed to a crouch the player can still crawl out, so
   * there is no way to get stuck under a low obstacle.
   */
  updateSlide(s: PlayerState, dt: number, wish: Wish): void {
    s.slideTime += dt;
    let speed = s.speed;
    let dx: number;
    let dz: number;
    if (speed > 0.05) {
      dx = s.vel.x / speed;
      dz = s.vel.z / speed;
    } else {
      dx = -Math.sin(s.yaw);
      dz = -Math.cos(s.yaw);
    }

    if (wish.mag > 0) {
      // Steer toward the wish direction at a limited angular rate.
      const cross = dx * wish.z - dz * wish.x;
      const dot = dx * wish.x + dz * wish.z;
      const ang = Math.atan2(cross, dot);
      const turn = Math.sign(ang) * Math.min(Math.abs(ang), T.slideSteer * dt);
      const c = Math.cos(turn);
      const sn = Math.sin(turn);
      const ndx = dx * c - dz * sn;
      const ndz = dx * sn + dz * c;
      dx = ndx;
      dz = ndz;
    }

    if (speed > T.crouchSpeed) {
      speed = Math.max(T.crouchSpeed, speed - T.slideFriction * dt);
      s.vel.x = dx * speed;
      s.vel.z = dz * speed;
    } else {
      // Crouch-walk: ordinary acceleration toward a slow wish speed.
      const tx = wish.x * T.crouchSpeed * wish.mag;
      const tz = wish.z * T.crouchSpeed * wish.mag;
      const ax = tx - s.vel.x;
      const az = tz - s.vel.z;
      const al = Math.hypot(ax, az);
      const step = T.groundAccel * dt;
      if (al <= step) {
        s.vel.x = tx;
        s.vel.z = tz;
      } else {
        s.vel.x += (ax / al) * step;
        s.vel.z += (az / al) * step;
      }
    }
  }

  // ------------------------------------------------------------- Wall run

  /** Try to latch onto a wall. Only while airborne, fast and moving forward. */
  tryStartWallRun(s: PlayerState, input: InputFrame): boolean {
    if (s.mode !== 'air' || s.grounded) return false;
    if (s.wallCooldown > 0 || s.wallRunBudget >= T.wallBudget) return false;
    if (input.moveZ < 0.1) return false;
    const sp = s.speed;
    if (sp < T.wallMinSpeed) return false;
    if (s.vel.y < -11) return false;

    const hit = this.physics.findWall(s, T.wallGrabReach);
    if (!hit) return false;
    const key = `${hit.box.id}${hit.face}`;
    if (s.usedWalls.has(key)) return false;

    const vdx = s.vel.x / sp;
    const vdz = s.vel.z / sp;
    const dotN = vdx * hit.nx + vdz * hit.nz; // negative when heading into the wall
    if (dotN > 0.25) return false; // moving away
    if (dotN < -0.93) return false; // (almost) head-on: just a collision, not a run

    // Tangent = velocity with the wall-normal component removed.
    let tx = s.vel.x - hit.nx * (s.vel.x * hit.nx + s.vel.z * hit.nz);
    let tz = s.vel.z - hit.nz * (s.vel.x * hit.nx + s.vel.z * hit.nz);
    const tl = Math.hypot(tx, tz);
    if (tl < 0.5) return false;
    tx /= tl;
    tz /= tl;
    // Right-hand vector of the travel direction is (-tz, tx).
    const wallDirX = -hit.nx;
    const wallDirZ = -hit.nz;
    const side: -1 | 1 = wallDirX * -tz + wallDirZ * tx > 0 ? 1 : -1;

    s.usedWalls.add(key);
    s.wall = { nx: hit.nx, nz: hit.nz, tx, tz, side, box: hit.box, face: hit.face, time: 0, lostTime: 0 };
    s.mode = 'wallrun';
    s.jumping = false;
    s.vel.y = Math.max(-1, Math.min(2.5, s.vel.y));
    const along = Math.max(T.wallSpeed, tl);
    s.vel.x = tx * along - hit.nx * T.wallStick;
    s.vel.z = tz * along - hit.nz * T.wallStick;
    s.events.push({ type: 'wallrunStart', side });
    return true;
  }

  endWallRun(s: PlayerState): void {
    if (s.mode !== 'wallrun') return;
    s.wall = null;
    s.mode = s.grounded ? 'ground' : 'air';
    s.wallCooldown = 0.3;
    s.events.push({ type: 'wallrunEnd' });
  }

  /** Returns true if a wall jump was performed (the caller must not also jump). */
  updateWallRun(s: PlayerState, input: InputFrame, dt: number): boolean {
    const w = s.wall;
    if (!w) {
      this.endWallRun(s);
      return false;
    }
    w.time += dt;
    s.wallRunBudget += dt;

    // Is the wall still beside us?
    const hit = this.physics.findWall(s, T.wallStayReach);
    const found = hit !== null && hit.box === w.box && hit.face === w.face;
    if (found) w.lostTime = 0;
    else w.lostTime += dt;
    // Pull toward the wall: gentle when touching, firm when we grabbed it from a distance.
    const stick = found ? Math.min(6, Math.max(T.wallStick, hit!.dist * 9)) : T.wallStick;

    // Wall jump: kick away from the wall while keeping the run's momentum.
    if (s.jumpBuffer > 0) {
      const along = Math.max(s.vel.x * w.tx + s.vel.z * w.tz, T.wallSpeed);
      s.vel.x = w.nx * T.wallJumpAway + w.tx * along * T.wallJumpForward;
      s.vel.z = w.nz * T.wallJumpAway + w.tz * along * T.wallJumpForward;
      s.vel.y = T.wallJumpUp;
      s.jumping = true;
      s.jumpBuffer = 0;
      s.coyote = 0;
      s.events.push({ type: 'wallJump' });
      this.endWallRun(s);
      return true;
    }

    const expired = w.time > T.wallMaxTime;
    const lost = w.lostTime > 0.14;
    const noForward = input.moveZ < 0.1;
    if (expired || lost || noForward || input.slidePressed || s.grounded) {
      this.endWallRun(s);
      return false;
    }

    // Glide along the wall with reduced gravity, held onto it by a gentle push.
    const along = Math.max(s.vel.x * w.tx + s.vel.z * w.tz, 0);
    const keep = Math.max(T.wallSpeed * 0.94, along - 0.4 * dt);
    s.vel.x = w.tx * keep - w.nx * stick;
    s.vel.z = w.tz * keep - w.nz * stick;
    s.vel.y += (T.wallSinkSpeed - s.vel.y) * Math.min(1, T.wallVyDamp * dt);
    return false;
  }

  // -------------------------------------------------------- Vault / mantle

  /**
   * Examine the space right in front of the player and plan a vault (hop over
   * a small obstacle) or a mantle (climb onto a ledge). Returns null if
   * nothing suitable is in reach. Never plans a move through large walls.
   */
  findLedge(s: PlayerState, inAir: boolean, allowVault: boolean): LedgePlan | null {
    const r = T.radius;
    const fx = -Math.sin(s.yaw);
    const fz = -Math.cos(s.yaw);
    const p = s.pos;
    const feet = p.y;

    // A thin slice of space in front of the knees: anything solid here is an obstacle.
    const qx = p.x + fx * (r + 0.32);
    const qz = p.z + fz * (r + 0.32);
    const hw = 0.28;
    // In the air the slice sits lower so a ledge just below the feet is still found.
    const sliceY = feet + (inAir ? 0.1 : 0.5);
    const boxes = this.physics.world.query(qx - hw, sliceY, qz - hw, qx + hw, sliceY + 0.02, qz + hw, this.ledgeHits);
    if (boxes.length === 0) return null;

    // Prefer the lowest valid obstacle.
    const sorted = boxes.slice().sort((a, b) => a.maxY - b.maxY);
    for (const b of sorted) {
      const h = b.maxY - feet;
      const minH = inAir ? T.mantleMinReach : T.vaultMinHeight;
      const maxH = inAir ? T.mantleMaxReach : T.vaultMaxHeight;
      if (h < minH || h > maxH) continue;

      // Where the player's forward ray enters and leaves the box (XZ slab test).
      // Using the ray rather than a projection of the whole box keeps wide
      // obstacles correct when the player approaches at an angle.
      let tMin = -Infinity;
      let tMax = Infinity;
      let miss = false;
      for (const axis of [0, 1] as const) {
        const o = axis === 0 ? p.x : p.z;
        const d = axis === 0 ? fx : fz;
        const lo = axis === 0 ? b.minX : b.minZ;
        const hi = axis === 0 ? b.maxX : b.maxZ;
        if (Math.abs(d) < 1e-6) {
          if (o < lo || o > hi) miss = true;
        } else {
          let t0 = (lo - o) / d;
          let t1 = (hi - o) / d;
          if (t0 > t1) [t0, t1] = [t1, t0];
          if (t0 > tMin) tMin = t0;
          if (t1 < tMax) tMax = t1;
        }
      }
      if (miss || tMax < tMin || tMax < 0) continue;
      if (tMin < 0) tMin = 0;
      if (tMin > r + 0.85) continue;
      const depth = tMax - tMin;
      const top = b.maxY;

      if (allowVault && depth <= T.vaultMaxDepth) {
        const plan = this.planVault(s, b, fx, fz, tMin, tMax, top);
        if (plan) return plan;
      }
      const plan = this.planMantle(s, b, fx, fz, tMin, top);
      if (plan) return plan;
    }
    return null;
  }

  private planVault(s: PlayerState, b: Box, fx: number, fz: number, tMin: number, tMax: number, top: number): LedgePlan | null {
    const r = T.radius;
    const p = s.pos;
    const world = this.physics.world;

    // Landing spot just beyond the far side.
    const tLand = tMax + r + 0.12;
    const lx = p.x + fx * tLand;
    const lz = p.z + fz * tLand;
    const floorY = world.floorHeightAt(lx, lz, top + 0.02, 3.4, r * 0.8);
    if (!Number.isFinite(floorY)) return null;
    if (floorY > top - 0.45) return null; // not a drop on the other side: that is a ledge
    if (floorY < p.y - 2.2) return null;
    if (!this.physics.fits(lx, floorY, lz, T.standHeight)) return null;

    // Clearance over the obstacle itself (body tucked to vaultClearHeight).
    const overY = top + 0.04;
    const tContact = Math.max(0, tMin - r - 0.01);
    const tOverEnd = tMax - 0.05;
    for (const t of [tContact, (tContact + tOverEnd) / 2, tOverEnd, tMax + r * 0.5]) {
      if (!this.physics.fits(p.x + fx * t, overY, p.z + fz * t, T.vaultClearHeight)) return null;
    }
    // Also need to be able to rise straight up from where we are.
    if (!this.physics.fits(p.x, overY, p.z, T.vaultClearHeight)) return null;

    const rise = top - p.y;
    const points = [
      v3(p.x, p.y, p.z),
      v3(p.x + fx * tContact, overY, p.z + fz * tContact),
      v3(p.x + fx * ((tContact + tOverEnd) / 2 + 0.2), overY, p.z + fz * ((tContact + tOverEnd) / 2 + 0.2)),
      v3(lx, floorY, lz),
    ];
    const total = 0.42 + rise * 0.1 + (tMax - tMin) * 0.045;
    return { kind: 'vault', box: b, points, weights: [0.38, 0.27, 0.35], duration: total, dirX: fx, dirZ: fz };
  }

  private planMantle(s: PlayerState, b: Box, fx: number, fz: number, tMin: number, top: number): LedgePlan | null {
    const r = T.radius;
    const p = s.pos;
    const world = this.physics.world;
    const overY = top + 0.04;
    const tContact = Math.max(0, tMin - r - 0.01);
    const tTarget = tMin + r + 0.3;

    // Space to hang above the edge and to stand on top.
    if (!this.physics.fits(p.x, overY, p.z, T.standHeight)) return null;
    if (!this.physics.fits(p.x + fx * tContact, overY, p.z + fz * tContact, T.standHeight)) return null;
    const tx = p.x + fx * tTarget;
    const tz = p.z + fz * tTarget;
    if (!this.physics.fits(tx, overY, tz, T.standHeight)) return null;
    // Something solid and roughly level to stand on.
    const floorY = world.floorHeightAt(tx, tz, top + 0.05, 0.3, r * 0.8);
    if (!Number.isFinite(floorY) || floorY < top - 0.05) return null;

    const rise = top - p.y;
    const points = [
      v3(p.x, p.y, p.z),
      v3(p.x + fx * tContact, overY, p.z + fz * tContact),
      v3(tx, top, tz),
    ];
    const total = 0.38 + rise * 0.12;
    return { kind: 'mantle', box: b, points, weights: [0.68, 0.32], duration: total, dirX: fx, dirZ: fz };
  }

  /** Try an explicit vault / climb (E key). */
  tryVault(s: PlayerState): boolean {
    if (s.climbCooldown > 0) return false;
    const plan = this.findLedge(s, !s.grounded, true);
    if (!plan) return false;
    this.startClimb(s, plan);
    return true;
  }

  /** Automatic ledge recovery while airborne and pushing forward. */
  tryAutoMantle(s: PlayerState, input: InputFrame): boolean {
    if (s.mode !== 'air' || s.grounded || s.climbCooldown > 0) return false;
    if (input.moveZ < 0.1 || input.slideHeld) return false;
    if (s.vel.y > 3) return false;
    const plan = this.findLedge(s, true, false);
    if (!plan) return false;
    this.startClimb(s, plan);
    return true;
  }

  private startClimb(s: PlayerState, plan: LedgePlan): void {
    const speed = s.speed;
    const exit =
      plan.kind === 'vault'
        ? Math.min(11, Math.max(5.4, speed))
        : Math.min(9, Math.max(3.8, speed * 0.85));
    const anim: ClimbAnim = {
      kind: plan.kind,
      t: 0,
      duration: plan.duration,
      points: plan.points,
      weights: plan.weights,
      dirX: plan.dirX,
      dirZ: plan.dirZ,
      exitSpeed: exit,
    };
    if (s.mode === 'slide') this.endSlide(s);
    if (s.mode === 'wallrun') this.endWallRun(s);
    s.climb = anim;
    s.mode = plan.kind;
    s.vaultBuffer = 0;
    s.jumpBuffer = 0;
    s.jumping = false;
    s.grounded = false;
    s.groundBox = null;
    s.height = T.standHeight;
    s.vel.x = s.vel.y = s.vel.z = 0;
    s.events.push({ type: plan.kind === 'vault' ? 'vault' : 'mantle' });
  }

  /** Advance the climb animation; finishes by handing momentum back. */
  updateClimb(s: PlayerState, dt: number): void {
    const a = s.climb;
    if (!a) {
      s.mode = 'air';
      return;
    }
    a.t += dt;
    const u = Math.min(1, a.t / a.duration);

    // Find the active segment.
    let acc = 0;
    let seg = 0;
    let local = 1;
    for (let i = 0; i < a.weights.length; i++) {
      if (u <= acc + a.weights[i] || i === a.weights.length - 1) {
        seg = i;
        local = a.weights[i] > 0 ? Math.min(1, (u - acc) / a.weights[i]) : 1;
        break;
      }
      acc += a.weights[i];
    }
    const p0 = a.points[seg];
    const p1 = a.points[seg + 1];
    // First segment rises quickly (ease-out vertically, ease-in-out sideways).
    const eH = local * local * (3 - 2 * local);
    const eV = seg === 0 ? 1 - (1 - local) * (1 - local) : eH;
    s.pos.x = p0.x + (p1.x - p0.x) * eH;
    s.pos.z = p0.z + (p1.z - p0.z) * eH;
    s.pos.y = p0.y + (p1.y - p0.y) * eV;

    if (u >= 1) {
      const end = a.points[a.points.length - 1];
      s.pos.x = end.x;
      s.pos.y = end.y;
      s.pos.z = end.z;
      s.vel.x = a.dirX * a.exitSpeed;
      s.vel.z = a.dirZ * a.exitSpeed;
      s.vel.y = 0;
      s.climb = null;
      s.mode = 'ground';
      s.grounded = true;
      s.coyote = T.coyoteTime;
      s.climbCooldown = 0.25;
      s.landGrace = 0.1;
    }
  }
}
