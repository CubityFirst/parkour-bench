/**
 * ParkourSystem - the "special" moves layered on top of PlayerPhysics:
 *   - wall running (left/right), time-limited, one wall at a time until you land
 *   - vaulting low obstacles (E)
 *   - ledge recovery / mantling (automatic in the air, E on the ground)
 *
 * Vault and mantle are short scripted motions. Before starting one we sweep the whole path against
 * the collision world, so scripted motion can never clip the player into geometry.
 */
import { CollisionWorld, Box } from '../world/CollisionWorld';
import { PlayerPhysics, PlayerInput, TUNING } from './PlayerPhysics';

const WALL = {
  reach: 0.7, // how far from the body a wall can be and still be grabbed
  minSpeed: 6,
  entrySpeed: 8.5, // minimum speed along the wall once attached
  maxSpeed: 11.5,
  gravity: 3.0,
  maxFall: 5,
  maxTime: 2.3,
  stick: 0.8, // tiny push into the wall to keep contact
  decay: 0.8, // m/s lost per second while running
  jumpAway: 5.5,
  jumpUp: 7.6,
  grace: 0.12,
  minHeightAboveGround: 0.3,
} as const;

interface WallHit { box: Box; nx: number; nz: number; gap: number }

type ActionType = 'vault' | 'mantle';
interface Action {
  type: ActionType;
  t: number;
  dur: number;
  sx: number; sy: number; sz: number;
  ex: number; ey: number; ez: number;
  /** vault: y of obstacle top; mantle: same as ey */
  topY: number;
  riseFrac: number;
  fallFrac: number;
  dirX: number; dirZ: number;
  exitSpeed: number;
}

export class ParkourSystem {
  action: Action | null = null;
  /** 0..1 progress of the current vault/mantle (for camera + arms) */
  actionProgress = 0;
  wallSide = 0; // -1 left, +1 right (valid while mode === 'wallrun')
  wallTime = 0;
  private wallNx = 0;
  private wallNz = 0;
  private wallBox: Box | null = null;
  private lastWallId = -1;
  private wallGrace = 0;
  private wallSpeed = 0;
  private tmp: Box[] = [];

  constructor(private body: PlayerPhysics, private world: CollisionWorld) {}

  get actionType(): ActionType | null { return this.action ? this.action.type : null; }

  reset(): void {
    this.action = null;
    this.actionProgress = 0;
    this.wallSide = 0;
    this.wallTime = 0;
    this.wallBox = null;
    this.lastWallId = -1;
    this.wallGrace = 0;
  }

  /**
   * Called once per fixed step before PlayerPhysics.step. Returns true when parkour fully handled
   * this step (the regular physics step must be skipped).
   */
  update(dt: number, inp: PlayerInput): boolean {
    const b = this.body;
    if (b.onGround) this.lastWallId = -1;

    if (this.action) { this.advanceAction(dt); return true; }
    if (b.mode === 'wallrun') {
      if (this.updateWallRun(dt, inp)) return true;
      return false;
    }

    // ---- vault / ground mantle on E
    if (inp.vaultPressed && b.mode !== 'slide') {
      if (this.tryVault(inp) || this.tryMantle(inp, true)) return true;
    }
    if (b.mode === 'air') {
      // ---- wall run
      if (this.tryStartWallRun(inp)) {
        return this.updateWallRun(dt, inp);
      }
      // ---- ledge recovery (automatic while airborne and pushing forward)
      if (inp.moveZ > 0.1 && b.vy < 4 && this.tryMantle(inp, false)) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------------------------------
  // Wall run
  // ------------------------------------------------------------------------------------------

  /** Find the best runnable wall face near the body whose normal is roughly perpendicular to `dir`. */
  private findWall(dirX: number, dirZ: number, reach: number, requireAligned: boolean): WallHit | null {
    const b = this.body;
    const hw = TUNING.halfWidth;
    const list = this.world.query(
      b.x - hw - reach, b.y, b.z - hw - reach, b.x + hw + reach, b.y + b.height, b.z + hw + reach, this.tmp,
    );
    let best: WallHit | null = null;
    const yLo = b.y + 0.5, yHi = b.y + 1.5;
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (!w.wallRun) continue;
      if (w.minY > yLo || w.maxY < yHi) continue; // wall must span the body's torso
      const zOverlap = w.maxZ > b.z - hw + 0.02 && w.minZ < b.z + hw - 0.02;
      const xOverlap = w.maxX > b.x - hw + 0.02 && w.minX < b.x + hw - 0.02;
      const cands: [number, number, number, boolean][] = [
        // [nx, nz, gap, valid]  (normal points from the wall toward the player)
        [-1, 0, w.minX - (b.x + hw), zOverlap],
        [1, 0, (b.x - hw) - w.maxX, zOverlap],
        [0, -1, w.minZ - (b.z + hw), xOverlap],
        [0, 1, (b.z - hw) - w.maxZ, xOverlap],
      ];
      for (const [nx, nz, gap, valid] of cands) {
        if (!valid || gap < -0.06 || gap > reach) continue;
        if (requireAligned && Math.abs(nx * dirX + nz * dirZ) > 0.72) continue;
        if (!best || gap < best.gap) best = { box: w, nx, nz, gap };
      }
    }
    return best;
  }

  private tryStartWallRun(inp: PlayerInput): boolean {
    const b = this.body;
    const s = b.speed;
    if (s < WALL.minSpeed || inp.moveZ <= 0.1) return false;
    if (b.vy < -11) return false;
    // need to be a little above the ground (not just hopping beside a wall)
    if (this.world.floorAt(b.x, b.z, b.y + 0.001, WALL.minHeightAboveGround, 0.25) !== null) return false;
    const dx = b.vx / s, dz = b.vz / s;
    const w = this.findWall(dx, dz, WALL.reach, true);
    if (!w || w.box.id === this.lastWallId) return false;

    this.wallBox = w.box;
    this.wallNx = w.nx; this.wallNz = w.nz;
    // right-hand vector of the travel direction is (-dz, dx); wall is on the side of -n
    this.wallSide = (-w.nx * -dz + -w.nz * dx) > 0 ? 1 : -1;
    this.wallTime = 0;
    this.wallGrace = WALL.grace;
    this.wallSpeed = Math.min(WALL.maxSpeed, Math.max(s, WALL.entrySpeed));
    b.mode = 'wallrun';
    b.vy = Math.max(-1, Math.min(2.5, b.vy));
    b.jumping = false;
    b.events.push({ type: 'wallStart', side: this.wallSide });
    return true;
  }

  /** Returns true if still wall-running (step consumed), false if it ended and normal physics should run. */
  private updateWallRun(dt: number, inp: PlayerInput): boolean {
    const b = this.body;
    this.wallTime += dt;

    // current travel direction projected onto the wall plane
    let dx = b.vx, dz = b.vz;
    const along = dx * this.wallNx + dz * this.wallNz;
    dx -= along * this.wallNx; dz -= along * this.wallNz;
    let dl = Math.hypot(dx, dz);
    if (dl < 0.001) { this.endWallRun(); return false; }
    dx /= dl; dz /= dl;

    // keep contact: refresh the wall we are on
    const w = this.findWall(dx, dz, WALL.reach, false);
    if (w && w.box.id === this.wallBox?.id) {
      this.wallNx = w.nx; this.wallNz = w.nz;
      this.wallGrace = WALL.grace;
    } else {
      this.wallGrace -= dt;
    }

    // --- exits
    if (inp.jumpPressed) {
      // leap away from the wall
      const sp = Math.max(this.wallSpeed * 0.9, 7);
      b.vx = dx * sp + this.wallNx * WALL.jumpAway;
      b.vz = dz * sp + this.wallNz * WALL.jumpAway;
      b.vy = WALL.jumpUp;
      b.jumping = true;
      b.events.push({ type: 'wallJump' });
      this.endWallRun();
      return false;
    }
    if (this.wallGrace <= 0 || this.wallTime > WALL.maxTime || inp.moveZ <= 0.1 ||
        inp.slideHeld || b.onGround || this.wallSpeed < 4.5) {
      this.endWallRun();
      return false;
    }

    // --- motion along the wall
    this.wallSpeed = Math.max(0, this.wallSpeed - WALL.decay * dt);
    b.vx = dx * this.wallSpeed - this.wallNx * WALL.stick;
    b.vz = dz * this.wallSpeed - this.wallNz * WALL.stick;
    b.vy = Math.max(-WALL.maxFall, b.vy - WALL.gravity * dt);
    b.integrate(dt, false);
    // after collision the "into wall" component is removed; restore along-wall velocity for display
    b.vx = dx * this.wallSpeed;
    b.vz = dz * this.wallSpeed;
    if (b.onGround) { this.endWallRun(); return true; }
    return true;
  }

  private endWallRun(): void {
    const b = this.body;
    if (b.mode !== 'wallrun') return;
    this.lastWallId = this.wallBox ? this.wallBox.id : -1;
    this.wallBox = null;
    b.mode = b.onGround ? 'ground' : 'air';
    b.events.push({ type: 'wallEnd' });
  }

  // ------------------------------------------------------------------------------------------
  // Vault + mantle
  // ------------------------------------------------------------------------------------------

  private topAt(px: number, pz: number, feetY: number, maxAbove: number): number | null {
    // highest surface under the point that is no higher than feet+maxAbove
    return this.world.floorAt(px, pz, feetY + maxAbove, maxAbove + 0.2, 0.1);
  }

  private tryVault(inp: PlayerInput): boolean {
    const b = this.body;
    const fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw);
    const feet = b.y;
    // find the near face: first sample in front whose top is 0.4..1.35 above the feet
    let nearD = -1;
    let topY = 0;
    for (let s = 0.4; s <= 1.5; s += 0.1) {
      const t = this.topAt(b.x + fx * s, b.z + fz * s, feet, 1.35);
      if (t !== null && t - feet >= 0.4 && t - feet <= 1.35) { nearD = s; topY = t; break; }
    }
    if (nearD < 0) return false;
    // measure depth: walk forward until the surface falls away
    let farD = nearD;
    const limit = 3.2;
    let s = nearD;
    for (; s <= limit; s += 0.1) {
      const t = this.topAt(b.x + fx * s, b.z + fz * s, feet, 1.35);
      if (t === null || Math.abs(t - topY) > 0.25) break;
      farD = s;
    }
    if (farD - nearD > 2.4 || s > limit) return false; // too deep: that is a platform, not an obstacle
    // landing point: just beyond the far edge
    const landD = farD + 0.55;
    const lx = b.x + fx * landD, lz = b.z + fz * landD;
    const floor = this.world.floorAt(lx, lz, topY + 0.1, 2.5, 0.25);
    if (floor === null) return false;
    if (!b.fits(lx, floor, lz, TUNING.standHeight)) return false;
    // sweep the path above the obstacle with a crouched body
    for (let d = 0.3; d <= landD; d += 0.2) {
      if (!b.fits(b.x + fx * d, topY + 0.04, b.z + fz * d, 0.9)) return false;
    }
    const total = landD;
    const s0 = b.speed;
    const dur = Math.max(0.36, Math.min(0.62, total / Math.max(s0, 5.5)));
    this.beginAction({
      type: 'vault', t: 0, dur,
      sx: b.x, sy: b.y, sz: b.z,
      ex: lx, ey: floor, ez: lz,
      topY,
      riseFrac: Math.max(0.22, Math.min(0.45, (nearD - 0.15) / total)),
      fallFrac: Math.min(0.9, (farD + 0.1) / total),
      dirX: fx, dirZ: fz,
      exitSpeed: Math.min(11, Math.max(s0, 7)),
    });
    b.events.push({ type: 'vault' });
    return true;
  }

  private tryMantle(inp: PlayerInput, fromGround: boolean): boolean {
    const b = this.body;
    // face the direction of travel in the air (more forgiving), the camera direction otherwise
    let fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw);
    if (!fromGround && b.speed > 2) {
      const vx = b.vx / b.speed, vz = b.vz / b.speed;
      if (vx * fx + vz * fz > 0.5) { fx = vx; fz = vz; }
    }
    const feet = b.y;
    const minRise = fromGround ? 0.45 : 0.35;
    const maxRise = 1.75;
    let top: number | null = null;
    for (const s of [0.42, 0.55]) {
      const t = this.topAt(b.x + fx * s, b.z + fz * s, feet, maxRise);
      if (t !== null && t - feet >= minRise) { top = t; break; }
    }
    if (top === null) return false;
    // reject if something sits right in front of the ledge top (would be a wall, not a ledge)
    const tx = b.x + fx * 0.85, tz = b.z + fz * 0.85;
    const support = this.world.floorAt(tx, tz, top + 0.05, 0.12, 0.25);
    if (support === null || Math.abs(support - top) > 0.1) return false;
    if (!b.fits(tx, top, tz, TUNING.standHeight)) return false;
    // the climb path (straight up along the face) must be free as well
    if (!b.fits(b.x, top, b.z, TUNING.standHeight) && !b.fits(b.x, top, b.z, 0.9)) return false;
    const rise = top - feet;
    this.beginAction({
      type: 'mantle', t: 0, dur: 0.38 + 0.16 * Math.min(1, rise),
      sx: b.x, sy: b.y, sz: b.z,
      ex: tx, ey: top, ez: tz,
      topY: top,
      riseFrac: 0.62, fallFrac: 1,
      dirX: fx, dirZ: fz,
      exitSpeed: Math.min(6.5, Math.max(b.speed, 4)),
    });
    b.events.push({ type: 'mantle' });
    return true;
  }

  private beginAction(a: Action): void {
    const b = this.body;
    if (b.mode === 'slide') b.endSlide(true);
    this.action = a;
    this.actionProgress = 0;
    b.mode = a.type === 'vault' ? 'vault' : 'mantle';
    b.vy = 0;
    b.onGround = false;
    b.jumping = false;
  }

  private advanceAction(dt: number): void {
    const a = this.action!;
    const b = this.body;
    a.t += dt;
    const u = Math.min(1, a.t / a.dur);
    this.actionProgress = u;
    const ease = (x: number) => x * (2 - x); // ease-out
    if (a.type === 'vault') {
      // horizontal: linear from start to end; vertical: hop up, hold over the obstacle, drop down
      b.x = a.sx + (a.ex - a.sx) * u;
      b.z = a.sz + (a.ez - a.sz) * u;
      const clearY = a.topY + 0.04;
      if (u < a.riseFrac) b.y = a.sy + (clearY - a.sy) * ease(u / a.riseFrac);
      else if (u < a.fallFrac) b.y = clearY;
      else {
        const k = (u - a.fallFrac) / Math.max(0.001, 1 - a.fallFrac);
        b.y = clearY + (a.ey - clearY) * k * k;
      }
    } else {
      // mantle: climb up first, then step forward onto the ledge
      if (u < a.riseFrac) {
        const k = ease(u / a.riseFrac);
        b.y = a.sy + (a.ey - a.sy) * k;
        b.x = a.sx + (a.ex - a.sx) * 0.12 * k;
        b.z = a.sz + (a.ez - a.sz) * 0.12 * k;
      } else {
        const k = (u - a.riseFrac) / (1 - a.riseFrac);
        const e = k * k * (3 - 2 * k);
        b.y = a.ey;
        b.x = a.sx + (a.ex - a.sx) * (0.12 + 0.88 * e);
        b.z = a.sz + (a.ez - a.sz) * (0.12 + 0.88 * e);
      }
    }
    const v = a.type === 'vault' ? a.exitSpeed : 3;
    b.vx = a.dirX * v; b.vz = a.dirZ * v; b.vy = 0;
    if (u >= 1) {
      b.x = a.ex; b.y = a.ey; b.z = a.ez;
      b.vx = a.dirX * a.exitSpeed;
      b.vz = a.dirZ * a.exitSpeed;
      b.vy = 0;
      this.action = null;
      this.actionProgress = 0;
      b.mode = 'ground';
      b.onGround = true;
      b.coyote = TUNING.coyoteTime;
    }
  }
}
