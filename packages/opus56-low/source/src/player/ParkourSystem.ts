import { Vector3 } from 'three';
import type { Box, Cable } from '../world/CollisionWorld';
import type { PlayerPhysics } from './PlayerPhysics';
import { type PlayerInput, type PlayerState, TUNING } from './PlayerState';

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Hand height above the feet while hanging from a cable. */
const HANG = 2.1;

/**
 * Context moves: wall run, vault, ledge mantle and cable ride. Each `try…` method checks
 * whether a move can begin; `update` advances the active one.
 */
export class ParkourSystem {
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly dir = new Vector3();
  private duration = 1;
  private lift = 0;
  private exitSpeed = 0;

  private wallTime = 0;
  private lastWall: Box | null = null;
  private wallChain = 0;
  /** Time left in which a jump still counts as a wall jump after leaving the wall. */
  private wallCoyote = 0;

  private slipping = false;

  private cable: Cable | null = null;
  private cableT = 0;
  private cableSpeed = 0;
  private cableCooldown = 0;

  constructor(private readonly s: PlayerState, private readonly physics: PlayerPhysics) {}

  reset(): void {
    this.touchGround();
    this.cable = null;
    this.slipping = false;
    this.cableCooldown = 0;
    this.wallCoyote = 0;
  }

  /** Landing makes every wall available again. */
  touchGround(): void {
    this.lastWall = null;
    this.wallChain = 0;
    this.wallCoyote = 0;
  }

  tick(dt: number): void {
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.cableCooldown = Math.max(0, this.cableCooldown - dt);
  }

  /** Advances the active move. Returns false when no context move is running. */
  update(input: PlayerInput, wantsJump: boolean, dt: number): boolean {
    switch (this.s.mode) {
      case 'vault':
      case 'mantle': this.updateScripted(dt); return true;
      case 'wall': this.updateWall(input, wantsJump, dt); return true;
      case 'zip': this.updateCable(input, wantsJump, dt); return true;
      default: return false;
    }
  }

  // --- Vault -------------------------------------------------------------------------------

  tryVault(yaw: number): boolean {
    const { s, physics } = this;
    const p = s.pos;
    const h = TUNING.halfWidth;
    const dir = this.dominantDirection(yaw, s.speed > 3);
    const reach = 1.1 + s.speed * 0.12;
    const box = this.castForward(dir, reach, p.y + 0.42, p.y + 0.6);
    if (!box) return false;
    const height = box.maxY - p.y;
    if (height < 0.42 || height > TUNING.vaultMaxHeight) return false;

    const near = this.faceDistance(box, dir, false);
    const far = this.faceDistance(box, dir, true);
    const over = far + h + 0.12;
    const thick = far - near > 2.6;
    const landsBeyond = !thick && !physics.hitAt(p.x + dir.x * over, p.y, p.z + dir.z * over, TUNING.lowHeight);
    const dist = landsBeyond ? over : near + h + 0.25;
    const top = box.maxY + 0.04;
    // The whole path above the obstacle must be open, or this is a wall and not a vault.
    const ex = p.x + dir.x * dist;
    const ez = p.z + dir.z * dist;
    if (physics.hitBox(Math.min(p.x, ex) - h + 0.02, top, Math.min(p.z, ez) - h + 0.02,
      Math.max(p.x, ex) + h - 0.02, top + TUNING.lowHeight, Math.max(p.z, ez) + h - 0.02)) return false;

    this.from.copy(p);
    this.to.set(ex, landsBeyond ? p.y : box.maxY, ez);
    this.lift = height + 0.08;
    this.exitSpeed = Math.max(s.speed, 6);
    this.dir.copy(dir);
    this.duration = clamp(dist / Math.max(s.speed, 6.5), 0.26, 0.55);
    this.begin('vault');
    return true;
  }

  // --- Mantle ------------------------------------------------------------------------------

  tryMantle(input: PlayerInput, recentSpeed: number): boolean {
    const { s, physics } = this;
    if (input.forward <= 0 || s.vel.y > 4) return false;
    const p = s.pos;
    const h = TUNING.halfWidth;
    const dir = this.dominantDirection(input.yaw, false);
    const reach = 0.22 + Math.max(0, s.vel.dot(dir)) * 0.02;
    const box = this.castForward(dir, reach, p.y + 0.3, p.y + TUNING.mantleReach);
    if (!box) return false;
    const rise = box.maxY - p.y;
    if (rise < 0.25 || rise > TUNING.mantleReach) return false;
    // Still rising and about to clear the edge anyway: leave the jump alone.
    const apex = s.vel.y > 0 ? (s.vel.y * s.vel.y) / (2 * TUNING.gravityUp) : 0;
    if (apex > rise + 0.05) return false;

    const dist = this.faceDistance(box, dir, false) + h + 0.06;
    const tx = p.x + dir.x * dist;
    const tz = p.z + dir.z * dist;
    const standing = !physics.hitAt(tx, box.maxY, tz, TUNING.standHeight);
    if (!standing && physics.hitAt(tx, box.maxY, tz, TUNING.lowHeight)) return false;
    // Room to rise in place before moving over the edge.
    if (physics.hitAt(p.x, p.y, p.z, rise + TUNING.lowHeight)) return false;

    s.height = standing ? TUNING.standHeight : TUNING.lowHeight;
    this.from.copy(p);
    this.to.set(tx, box.maxY, tz);
    this.dir.copy(dir);
    this.exitSpeed = clamp(recentSpeed * 0.8, 3.5, 7.8);
    this.duration = 0.2 + rise * 0.13;
    this.begin('mantle');
    return true;
  }

  private begin(mode: 'vault' | 'mantle'): void {
    const s = this.s;
    s.mode = mode;
    s.grounded = false;
    s.actionProgress = 0;
    s.vel.set(this.dir.x * this.exitSpeed, 0, this.dir.z * this.exitSpeed);
    s.events.push({ type: mode });
    this.touchGround();
  }

  private updateScripted(dt: number): void {
    const s = this.s;
    s.actionProgress = Math.min(1, s.actionProgress + dt / this.duration);
    const t = s.actionProgress;
    const { from, to } = this;
    if (s.mode === 'vault') {
      s.height = TUNING.lowHeight;
      s.pos.lerpVectors(from, to, t);
      const settle = to.y > from.y ? 1 - smooth(clamp((t - 0.6) / 0.4, 0, 1)) * (this.lift - (to.y - from.y)) / this.lift : 1 - (2 * t - 1) ** 4;
      const rise = to.y > from.y ? smooth(Math.min(1, t * 2)) * settle : settle;
      s.pos.y = from.y + this.lift * rise;
    } else {
      const up = smooth(Math.min(1, t / 0.7));
      const across = smooth(clamp((t - 0.45) / 0.55, 0, 1));
      s.pos.set(from.x + (to.x - from.x) * across, from.y + (to.y - from.y) * up, from.z + (to.z - from.z) * across);
    }
    if (t >= 1) {
      s.pos.copy(to);
      // A hair above the surface; the next step settles the feet and reports a normal landing.
      s.mode = 'air';
      s.grounded = false;
      s.vel.set(this.dir.x * this.exitSpeed, -1, this.dir.z * this.exitSpeed);
    }
  }

  // --- Wall run ----------------------------------------------------------------------------

  tryWallRun(input: PlayerInput): boolean {
    const { s } = this;
    if (input.forward <= 0 || s.vel.y < -9 || this.wallChain >= 4) return false;
    const lookX = -Math.sin(input.yaw);
    const lookZ = -Math.cos(input.yaw);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const along = Math.abs(nx ? s.vel.z : s.vel.x);
      const into = s.vel.x * nx + s.vel.z * nz;
      const lookAlong = nx ? lookZ * Math.sign(s.vel.z) : lookX * Math.sign(s.vel.x);
      if (along < TUNING.wallMinSpeed || into > 0.6 || lookAlong < 0.45) continue;
      const wall = this.wallBeside(nx, nz, 0.95);
      if (!wall || wall === this.lastWall) continue;
      s.wallNormal.set(nx, 0, nz);
      s.mode = 'wall';
      s.vel.y = clamp(s.vel.y * 0.6, 1.2, 3.2);
      this.wallTime = 0;
      this.lastWall = wall;
      this.wallChain++;
      s.events.push({ type: 'wall' });
      return true;
    }
    return false;
  }

  private updateWall(input: PlayerInput, wantsJump: boolean, dt: number): void {
    const { s } = this;
    const n = s.wallNormal;
    this.wallTime += dt;
    if (wantsJump) {
      this.wallJump();
      return;
    }
    const tx = n.z !== 0 ? Math.sign(s.vel.x) : 0;
    const tz = n.x !== 0 ? Math.sign(s.vel.z) : 0;
    let speed = Math.abs(s.vel.x * tx + s.vel.z * tz);
    speed += clamp(TUNING.sprintSpeed - speed, -2 * dt, 9 * dt);
    s.vel.x = tx * speed - n.x * 4;
    s.vel.z = tz * speed - n.z * 4;
    // Gravity eases back in, so the run arcs and always ends.
    s.vel.y -= TUNING.wallGravity * (0.6 + this.wallTime * 0.6) * dt;
    this.physics.move(dt);
    // The push into the wall is only for contact; it is not real momentum.
    if (n.x) s.vel.x = 0; else s.vel.z = 0;

    if (s.grounded) {
      s.mode = 'ground';
      return;
    }
    // Slightly further than the reach that starts a run, so a loose grab is pulled in and not dropped.
    const lost = !this.wallBeside(n.x, n.z, 1.05);
    const blocked = Math.abs(n.x ? s.vel.z : s.vel.x) < 3;
    if (lost || blocked || input.forward <= 0 || this.wallTime > TUNING.wallMaxTime) {
      s.mode = 'air';
      s.vel.x += n.x * 0.8;
      s.vel.z += n.z * 0.8;
      this.wallCoyote = 0.18;
    }
  }

  /** Jump off the wall, either during the run or just after it. */
  tryLateWallJump(): boolean {
    if (this.wallCoyote <= 0) return false;
    this.wallJump();
    return true;
  }

  private wallJump(): void {
    const { s } = this;
    const n = s.wallNormal;
    s.vel.x = (n.x ? 0 : s.vel.x) + n.x * TUNING.wallJumpOut;
    s.vel.z = (n.z ? 0 : s.vel.z) + n.z * TUNING.wallJumpOut;
    // Later links in a chain give less height, so walls can't be climbed forever.
    s.vel.y = TUNING.wallJumpUp - (this.wallChain - 1) * 0.5;
    s.mode = 'air';
    this.wallCoyote = 0;
    s.events.push({ type: 'wallJump' });
  }

  /** A surface tall enough to run on, touching the body on the side opposite to normal (nx, nz). */
  private wallBeside(nx: number, nz: number, reach: number): Box | null {
    const p = this.s.pos;
    const h = TUNING.halfWidth - 0.02;
    const box = this.physics.hitBox(
      p.x - h - (nx > 0 ? reach : 0), p.y + 0.5, p.z - h - (nz > 0 ? reach : 0),
      p.x + h + (nx < 0 ? reach : 0), p.y + 1.5, p.z + h + (nz < 0 ? reach : 0));
    return box && box.minY <= p.y + 0.2 && box.maxY >= p.y + 1.7 ? box : null;
  }

  /**
   * Corner forgiveness: a fast jump that would only clip the edge of a tall wall is eased
   * sideways past it, keeping its speed. Without this, hugging a wall before running on it
   * would mean smacking into its end face.
   */
  slipCorner(): void {
    const { s, physics } = this;
    const alongX = Math.abs(s.vel.x) > Math.abs(s.vel.z);
    const [side, minSide, maxSide] = alongX ? (['z', 'minZ', 'maxZ'] as const) : (['x', 'minX', 'maxX'] as const);
    if (s.speed > TUNING.wallMinSpeed) {
      const p = s.pos;
      const dir = this.dominantDirection(0, true);
      const box = this.castForward(dir, TUNING.halfWidth + s.speed * 0.2, p.y + 0.3, p.y + 1.5);
      if (box && box.maxY > p.y + TUNING.mantleReach) {
        const towardMin = box[minSide] - (p[side] + TUNING.halfWidth);
        const towardMax = box[maxSide] - (p[side] - TUNING.halfWidth);
        const shift = Math.abs(towardMin) < towardMax ? towardMin - 0.02 : towardMax + 0.02;
        const x = p.x + (alongX ? 0 : shift), z = p.z + (alongX ? shift : 0);
        if (Math.abs(shift) < 0.75 && !physics.hitAt(x, p.y, z, s.height)) {
          const time = Math.max(0.03, (this.faceDistance(box, dir, false) - TUNING.halfWidth) / s.speed);
          s.vel[side] = clamp(shift / time, -8, 8);
          this.slipping = true;
          return;
        }
      }
    }
    // Past the corner: drop the sideways drift so the wall can be caught straight away.
    if (this.slipping) s.vel[side] = 0;
    this.slipping = false;
  }

  // --- Cable -------------------------------------------------------------------------------

  tryCable(pressed: boolean): boolean {
    const { s } = this;
    if (this.cableCooldown > 0 || (s.grounded && !pressed)) return false;
    for (const c of this.physics.world.cables) {
      const dx = c.bx - c.ax, dy = c.by - c.ay, dz = c.bz - c.az;
      const len = Math.hypot(dx, dy, dz);
      const t = clamp(((s.pos.x - c.ax) * dx + (s.pos.y + HANG - c.ay) * dy + (s.pos.z - c.az) * dz) / (len * len), 0, 1);
      if (t > 0.9) continue;
      const gx = c.ax + dx * t - s.pos.x;
      const gy = c.ay + dy * t - s.pos.y - HANG;
      const gz = c.az + dz * t - s.pos.z;
      if (Math.hypot(gx, gy, gz) > (pressed ? 1.7 : 1.05)) continue;
      this.cable = c;
      this.cableT = t;
      this.cableSpeed = Math.max(6, (s.vel.x * dx + s.vel.z * dz) / len);
      this.from.set(-gx, -gy, -gz);
      s.mode = 'zip';
      s.grounded = false;
      s.height = TUNING.standHeight;
      s.actionProgress = 0;
      this.touchGround();
      s.events.push({ type: 'zip' });
      return true;
    }
    return false;
  }

  private updateCable(input: PlayerInput, wantsJump: boolean, dt: number): void {
    const { s } = this;
    const c = this.cable!;
    const dx = c.bx - c.ax, dy = c.by - c.ay, dz = c.bz - c.az;
    const len = Math.hypot(dx, dy, dz);
    this.cableSpeed = Math.min(TUNING.zipSpeed, this.cableSpeed + 7 * dt);
    this.cableT += (this.cableSpeed * dt) / len;
    s.actionProgress += dt;
    const t = this.cableT;
    // `from` is the offset at the moment of the grab; it fades out so the grab never snaps.
    const ease = 1 - smooth(Math.min(1, s.actionProgress / 0.25));
    s.pos.set(c.ax + dx * t + this.from.x * ease, c.ay + dy * t - HANG + this.from.y * ease, c.az + dz * t + this.from.z * ease);
    s.vel.set(dx, dy, dz).multiplyScalar(this.cableSpeed / len);
    if (t >= 0.985 || (s.actionProgress > 0.4 && (wantsJump || input.slidePressed))) {
      s.mode = 'air';
      this.cable = null;
      this.cableCooldown = 0.7;
      const keep = Math.min(1, 11 / Math.max(1, s.speed));
      s.vel.x *= keep;
      s.vel.z *= keep;
      s.vel.y = wantsJump && t < 0.985 ? 4 : Math.max(-2, s.vel.y);
      s.events.push({ type: 'zipEnd' });
    }
  }

  // --- Helpers -----------------------------------------------------------------------------

  /** Obstacles are axis aligned, so moves snap to the axis closest to travel or view. */
  private dominantDirection(yaw: number, useVelocity: boolean): Vector3 {
    const x = useVelocity ? this.s.vel.x : -Math.sin(yaw);
    const z = useVelocity ? this.s.vel.z : -Math.cos(yaw);
    return Math.abs(x) > Math.abs(z) ? new Vector3(Math.sign(x), 0, 0) : new Vector3(0, 0, Math.sign(z) || -1);
  }

  /** Nearest box whose front face lies within `reach` ahead of the body. */
  private castForward(dir: Vector3, reach: number, minY: number, maxY: number): Box | null {
    const p = this.s.pos;
    const h = TUNING.halfWidth - 0.05;
    const ax = p.x + dir.x * reach, az = p.z + dir.z * reach;
    let best: Box | null = null;
    let bestDist = Infinity;
    for (const b of this.physics.near) {
      if (b.maxY <= minY || b.minY >= maxY) continue;
      if (Math.max(p.x, ax) + h + 0.05 <= b.minX || Math.min(p.x, ax) - h - 0.05 >= b.maxX) continue;
      if (Math.max(p.z, az) + h + 0.05 <= b.minZ || Math.min(p.z, az) - h - 0.05 >= b.maxZ) continue;
      const d = this.faceDistance(b, dir, false);
      if (d < 0.2 || d >= bestDist) continue;
      best = b;
      bestDist = d;
    }
    return best;
  }

  /** Distance from the body centre to the near or far face of a box along `dir`. */
  private faceDistance(b: Box, dir: Vector3, far: boolean): number {
    const p = this.s.pos;
    if (dir.x) return dir.x > 0 === far ? (b.maxX - p.x) * dir.x : (b.minX - p.x) * dir.x;
    return dir.z > 0 === far ? (b.maxZ - p.z) * dir.z : (b.minZ - p.z) * dir.z;
  }
}
