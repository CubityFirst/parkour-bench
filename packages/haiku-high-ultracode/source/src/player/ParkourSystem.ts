import { type Box, type BodyShape, type CollisionWorld, type Vec3 } from '../world/CollisionWorld';
import { MOVE, type PlayerEvent, type PlayerPhysics } from './PlayerPhysics';

export interface ParkourCommand {
  vaultPressed: boolean;
  jumpPressed: boolean;
  /** Unit camera forward on the ground plane. */
  forwardX: number;
  forwardZ: number;
  wishX: number;
  wishZ: number;
}

interface Flat {
  x: number;
  z: number;
}

interface Anim {
  kind: 'vault' | 'mantle';
  from: Vec3;
  dir: Flat;
  /** Horizontal distance travelled. */
  dist: number;
  /** Distance from the body centre to the obstacle's near and far faces. */
  near: number;
  far: number;
  top: number;
  landY: number;
  duration: number;
  t: number;
  keepVel: Flat;
}

const STAND: BodyShape = { halfWidth: MOVE.halfWidth, height: MOVE.standHeight };
const VAULT_BUFFER = 0.15;
const VAULT_TIME = 0.42;
const MANTLE_TIME = 0.5;

const smooth = (u: number): number => u * u * (3 - 2 * u);

/** Snaps a direction to the nearest axis, for probes that only test along x or z. */
function dominantAxis(dir: Flat): Flat {
  return Math.abs(dir.x) > Math.abs(dir.z)
    ? { x: Math.sign(dir.x), z: 0 }
    : { x: 0, z: Math.sign(dir.z) };
}

/**
 * Parkour actions layered on top of PlayerPhysics:
 * - wall running along vertical surfaces marked wallRun (once per airtime, time-limited)
 * - vaulting low blocks with E, keeping forward momentum
 * - mantling a ledge when falling just below its top edge
 */
export class ParkourSystem {
  mode: 'normal' | 'wallrun' = 'normal';
  /** Unit normal from the wall toward the player while wall running. */
  wallNormal: Flat = { x: 0, z: 0 };
  /** Vault/mantle progress 0..1, or -1 when idle. */
  animProgress = -1;
  /** Set when the wall-jump consumed this step's jump press. */
  consumedJump = false;
  readonly events: PlayerEvent[] = [];

  private anim: Anim | null = null;
  private vaultBuffer = 0;
  private wallTimer = 0;
  private wallUsed = false;
  private wallDirZ = -1;

  constructor(
    private readonly world: CollisionWorld,
    private readonly phys: PlayerPhysics,
  ) {}

  reset(): void {
    this.mode = 'normal';
    this.anim = null;
    this.animProgress = -1;
    this.vaultBuffer = 0;
    this.wallTimer = 0;
    this.wallUsed = false;
    this.wallNormal = { x: 0, z: 0 };
    this.consumedJump = false;
    this.events.length = 0;
  }

  /** Returns true while a vault or mantle owns the body, in which case physics is skipped. */
  update(dt: number, cmd: ParkourCommand): boolean {
    this.consumedJump = false;
    if (cmd.vaultPressed) this.vaultBuffer = VAULT_BUFFER;
    else this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);

    if (this.anim) {
      this.advanceAnim(dt);
      return true;
    }

    if (this.mode === 'wallrun') {
      this.updateWallRun(dt, cmd);
      return false;
    }

    this.phys.gravityScale = 1;
    if (this.phys.onGround) this.wallUsed = false;
    if (this.tryVault(cmd) || this.tryMantle(cmd)) return true;
    this.tryWallRun();
    return false;
  }

  // ---- Wall run -----------------------------------------------------------------

  private probeWall(): Flat | null {
    const isWall = (b: Box): boolean => !!b.wallRun;
    const p = this.phys.pos;
    if (this.world.probe(p, this.phys.shape, { x: 1, z: 0 }, MOVE.wallProbe, isWall)) return { x: -1, z: 0 };
    if (this.world.probe(p, this.phys.shape, { x: -1, z: 0 }, MOVE.wallProbe, isWall)) return { x: 1, z: 0 };
    return null;
  }

  private tryWallRun(): void {
    const p = this.phys;
    if (p.onGround || this.wallUsed) return;
    if (p.horizontalSpeed() < MOVE.wallRunMinSpeed) return;
    // The player must travel roughly parallel to the wall face, not into it.
    if (Math.abs(p.vel.z) < Math.abs(p.vel.x) * 1.5) return;
    const side = this.probeWall();
    if (!side) return;
    this.wallDirZ = Math.sign(p.vel.z);
    this.mode = 'wallrun';
    this.wallUsed = true; // one wall run per airtime
    this.wallTimer = 0;
    this.wallNormal = side;
    this.events.push({ type: 'wallrun' });
  }

  private updateWallRun(dt: number, cmd: ParkourCommand): void {
    const p = this.phys;
    this.wallTimer += dt;
    const side = this.probeWall();
    if (p.onGround || !side || this.wallTimer > MOVE.wallRunMaxTime) {
      // The wall stick velocity must not carry on into open air, or the body drifts off the roof.
      p.vel.x = 0;
      this.endWallRun();
      return;
    }
    this.wallNormal = side;

    if (cmd.jumpPressed) {
      // Wall jump: push away from the wall and up, keeping the speed along it.
      p.vel.x = side.x * MOVE.wallJumpSide;
      p.vel.y = MOVE.wallJumpUp;
      p.onGround = false;
      this.consumedJump = true;
      this.endWallRun();
      this.events.push({ type: 'walljump' });
      return;
    }

    // Hold the body against the wall and keep it moving along the wall. Gravity is reduced,
    // so the player rises or glides instead of dropping straight down.
    p.vel.x = -side.x * MOVE.wallStick;
    p.vel.z = this.wallDirZ * Math.max(Math.abs(p.vel.z), MOVE.wallRunMinSpeed);
    if (p.vel.y < -2.5) p.vel.y = -2.5;
    p.gravityScale = MOVE.wallRunGravity;
  }

  private endWallRun(): void {
    this.mode = 'normal';
    this.phys.gravityScale = 1;
    this.wallTimer = 0;
  }

  // ---- Vault and mantle ------------------------------------------------------------

  /** Horizontal extent of a box along a forward direction, relative to the body. */
  private measure(b: Box, p: Vec3, f: Flat): { near: number; far: number; lmin: number; lmax: number } {
    let near = Infinity;
    let far = -Infinity;
    let lmin = Infinity;
    let lmax = -Infinity;
    const px = -f.z;
    const pz = f.x;
    for (const x of [b.minX, b.maxX]) {
      for (const z of [b.minZ, b.maxZ]) {
        const rx = x - p.x;
        const rz = z - p.z;
        const a = rx * f.x + rz * f.z;
        const l = rx * px + rz * pz;
        if (a < near) near = a;
        if (a > far) far = a;
        if (l < lmin) lmin = l;
        if (l > lmax) lmax = l;
      }
    }
    return { near, far, lmin, lmax };
  }

  private tryVault(cmd: ParkourCommand): boolean {
    if (this.vaultBuffer <= 0) return false;
    const p = this.phys.pos;
    const f = { x: cmd.forwardX, z: cmd.forwardZ };
    let best: { box: Box; near: number; far: number } | null = null;
    for (const b of this.world.boxes) {
      if (b.wallRun) continue; // walls are too thick and tall to vault
      const rel = b.maxY - p.y;
      if (rel < 0.45 || rel > 1.3) continue;
      const m = this.measure(b, p, f);
      const beside = m.lmax > -(MOVE.halfWidth + 0.15) && m.lmin < MOVE.halfWidth + 0.15;
      if (!beside) continue;
      if (m.near < 0.25 || m.near > 1.2 || m.far - m.near > 3.2) continue;
      if (!best || m.near < best.near) best = { box: b, near: m.near, far: m.far };
    }
    if (!best) return false;

    const dist = best.far + 0.55;
    const landY = this.surfaceHeightAt(p.x + f.x * dist, p.z + f.z * dist, p.y);
    if (!Number.isFinite(landY)) return false; // nothing to land on: do not vault into the void
    return this.startAnim('vault', best.box, best.near, best.far, dist, f, landY);
  }

  private tryMantle(cmd: ParkourCommand): boolean {
    const p = this.phys.pos;
    const v = this.phys.vel;
    if (this.phys.onGround || v.y > -0.8) return false; // only while falling

    const hs = Math.hypot(v.x, v.z);
    let dir: Flat;
    if (hs > 1.5) dir = { x: v.x / hs, z: v.z / hs };
    else {
      const wl = Math.hypot(cmd.wishX, cmd.wishZ);
      if (wl < 0.5) return false;
      dir = { x: cmd.wishX / wl, z: cmd.wishZ / wl };
    }
    const axis = dominantAxis(dir);
    const hit = this.world.probe(p, this.phys.shape, axis, MOVE.wallProbe, (b) => !b.wallRun);
    if (!hit) return false;

    // Feet must be just below the edge: a short climb, not a wall.
    const rel = hit.maxY - p.y;
    if (rel < 0.05 || rel > 0.95) return false;
    const m = this.measure(hit, p, axis);
    if (m.near > 0.8) return false;
    return this.startAnim('mantle', hit, m.near, m.far, m.near + 0.45, axis, hit.maxY);
  }

  /** Highest solid under a footprint that is no more than 1.5 m above the feet. */
  private surfaceHeightAt(x: number, z: number, feetY: number): number {
    const hw = MOVE.halfWidth;
    let best = -Infinity;
    for (const b of this.world.boxes) {
      if (b.maxX <= x - hw || b.minX >= x + hw || b.maxZ <= z - hw || b.minZ >= z + hw) continue;
      if (b.maxY > feetY + 1.5) continue;
      if (b.maxY > best) best = b.maxY;
    }
    return best;
  }

  private startAnim(
    kind: 'vault' | 'mantle',
    box: Box,
    near: number,
    far: number,
    dist: number,
    dir: Flat,
    landY: number,
  ): boolean {
    const p = this.phys.pos;
    const tx = p.x + dir.x * dist;
    const tz = p.z + dir.z * dist;
    if (this.world.isBlocked({ x: tx, y: landY, z: tz }, STAND)) return false;

    this.anim = {
      kind,
      from: { x: p.x, y: p.y, z: p.z },
      dir,
      dist,
      near,
      far,
      top: box.maxY,
      landY,
      duration: kind === 'vault' ? VAULT_TIME : MANTLE_TIME,
      t: 0,
      keepVel: { x: this.phys.vel.x, z: this.phys.vel.z },
    };
    this.phys.sliding = false;
    this.vaultBuffer = 0;
    this.events.push({ type: kind });
    this.animProgress = 0;
    return true;
  }

  private advanceAnim(dt: number): void {
    const a = this.anim;
    if (!a) return;
    a.t += dt;
    const u = Math.min(1, a.t / a.duration);
    const p = this.phys.pos;
    let s: number;
    let y: number;

    if (a.kind === 'vault') {
      // Rise before the obstacle, clear its top, then descend onto the landing surface.
      s = a.dist * smooth(u);
      const rise = Math.max(0.1, a.near - 0.42);
      const clearY = a.top + 0.15;
      if (s <= rise) y = a.from.y + (clearY - a.from.y) * (s / rise);
      else if (s <= a.far) y = clearY;
      else y = clearY + (a.landY - clearY) * Math.min(1, (s - a.far) / (a.dist - a.far));
    } else {
      // Mantle: lift straight up beside the ledge, then move forward onto the top.
      const split = 0.45;
      if (u < split) {
        s = 0;
        y = a.from.y + (a.top + 0.02 - a.from.y) * smooth(u / split);
      } else {
        s = a.dist * smooth((u - split) / (1 - split));
        y = a.top + 0.02;
      }
    }

    p.x = a.from.x + a.dir.x * s;
    p.z = a.from.z + a.dir.z * s;
    p.y = y;
    this.phys.vel.x = a.keepVel.x;
    this.phys.vel.z = a.keepVel.z;
    this.phys.vel.y = 0;
    this.phys.onGround = false;
    this.animProgress = u;

    if (u >= 1) {
      p.x = a.from.x + a.dir.x * a.dist;
      p.z = a.from.z + a.dir.z * a.dist;
      p.y = a.kind === 'vault' ? a.landY : a.top + 0.02;
      // Keep forward momentum: vaults never leave the player slower than a brisk run.
      const hs = Math.hypot(a.keepVel.x, a.keepVel.z);
      const carry = a.kind === 'vault' ? Math.max(hs, 5) : Math.min(hs, 6);
      this.phys.vel.x = a.dir.x * carry;
      this.phys.vel.z = a.dir.z * carry;
      this.phys.vel.y = 0;
      this.phys.onGround = a.kind === 'mantle';
      this.anim = null;
      this.animProgress = -1;
    }
  }
}
