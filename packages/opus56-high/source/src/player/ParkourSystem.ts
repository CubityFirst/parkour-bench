import { CollisionWorld, type Solid, type WallContact } from '../world/CollisionWorld';
import { wishDirection } from './PlayerPhysics';
import type { Cable, MoveIntent, PlayerState } from './PlayerState';
import { TUNING } from './Tuning';

/**
 * Wall runs, vaults, ledge climbs and cable rides. Each move detects its own
 * opportunity, takes over from PlayerPhysics while active, and hands momentum back.
 */
export class ParkourSystem {
  constructor(
    private readonly world: CollisionWorld,
    private readonly cables: readonly Cable[],
  ) {}

  /** Starts any move that is available this step. */
  tryStart(p: PlayerState, intent: MoveIntent): void {
    if (p.mode === 'scripted' || p.mode === 'cable') return;
    if (this.tryCable(p)) return;
    if (p.useBuffered > 0 && p.mode !== 'wallrun' && this.tryVault(p, intent)) return;
    if (p.mode === 'air') {
      if (this.tryMantle(p, intent, false)) return;
      this.tryWallRun(p, intent);
    } else if (p.mode === 'ground' && p.useBuffered > 0) {
      this.tryMantle(p, intent, true);
    }
  }

  /** Advances an active move. Returns false when ordinary physics should run instead. */
  step(p: PlayerState, intent: MoveIntent, dt: number): boolean {
    p.wallCooldown = Math.max(0, p.wallCooldown - dt);
    p.cableCooldown = Math.max(0, p.cableCooldown - dt);
    switch (p.mode) {
      case 'scripted':
        this.stepScript(p, dt);
        return true;
      case 'cable':
        this.stepCable(p, dt);
        return true;
      case 'wallrun':
        return this.stepWallRun(p, intent, dt);
      default:
        // A wall jump is still allowed for a moment after running off the end of a wall.
        p.wallCoyote = Math.max(0, p.wallCoyote - dt);
        if (p.mode === 'air' && p.wallCoyote > 0 && p.jumpBuffered > 0) this.wallJump(p, intent);
        return false;
    }
  }

  // ---------------------------------------------------------------- wall run

  private tryWallRun(p: PlayerState, intent: MoveIntent): void {
    if (p.wallCooldown > 0 || intent.forward <= 0 || p.airTime < 0.1 || p.vy > 5.5 || p.vy < -13) return;
    if (p.speed < TUNING.wallMinSpeed) return;
    const wall = this.world.findWall(p, TUNING.wallReach, 1.5);
    if (!wall || this.isLastWall(p, wall)) return;

    const outward = p.vx * wall.nx + p.vz * wall.nz;
    const along = Math.abs(p.vx * wall.nz - p.vz * wall.nx);
    if (outward > 1.6 || along < TUNING.wallMinSpeed || along < -outward * 0.8) return;
    // Needs some height below, otherwise the player should simply be running.
    if (this.world.supportBelow(p.x, p.y, p.z, 0.35)) return;
    // The view must point roughly along the wall, not into or away from it.
    const [dirX, dirZ] = tangent(wall.nx, wall.nz, p.vx, p.vz);
    if (-Math.sin(intent.yaw) * dirX - Math.cos(intent.yaw) * dirZ < 0.4) return;

    const fade = Math.pow(0.8, p.wallChain);
    p.mode = 'wallrun';
    p.wallTime = 0;
    p.wallNx = wall.nx;
    p.wallNz = wall.nz;
    p.wallSpeed = Math.max(along, Math.min(p.speed, TUNING.wallRunSpeed + p.flow));
    p.vy = Math.max(Math.min(p.vy, 4) * 0.6, TUNING.wallEntryLift * fade);
    p.lastWall = { nx: wall.nx, nz: wall.nz, plane: wall.plane };
    p.wallChain++;
    p.jumpRising = false;
    p.strideDistance = 0;
    p.addFlow(0.15);
    // Positive side: the wall is on the runner's right.
    const side = Math.sign(dirX * wall.nz - dirZ * wall.nx) || 1;
    p.events.push({ type: 'wallStart', side });
  }

  private isLastWall(p: PlayerState, wall: WallContact): boolean {
    const last = p.lastWall;
    return !!last && last.nx === wall.nx && last.nz === wall.nz && Math.abs(last.plane - wall.plane) < 0.6;
  }

  private stepWallRun(p: PlayerState, intent: MoveIntent, dt: number): boolean {
    if (p.jumpBuffered > 0) {
      this.wallJump(p, intent);
      return false;
    }
    p.wallTime += dt;
    p.airTime += dt;
    const maxTime = TUNING.wallMaxTime * Math.pow(0.85, p.wallChain - 1);
    const wall = this.world.findWall(p, TUNING.wallReach + 0.1, 1.0);
    const sameWall = wall && wall.nx === p.wallNx && wall.nz === p.wallNz;
    if (!sameWall || p.wallTime > maxTime || intent.forward <= 0) {
      this.leaveWall(p, p.wallTime > maxTime || intent.forward <= 0 ? 1.6 : 0.4);
      return false;
    }

    const [dirX, dirZ] = tangent(p.wallNx, p.wallNz, p.vx, p.vz);
    p.wallSpeed += (Math.max(p.wallSpeed, TUNING.wallRunSpeed) - p.wallSpeed) * Math.min(1, dt * 4);
    // Ease the body flush with the wall while carrying all speed along it.
    const pull = Math.min(7, wall.gap * 12);
    p.vx = dirX * p.wallSpeed - p.wallNx * pull;
    p.vz = dirZ * p.wallSpeed - p.wallNz * pull;

    // Gravity returns gradually, giving a rise, a float and then a drop.
    const t = p.wallTime / maxTime;
    const gravity = TUNING.wallGravityStart + (TUNING.wallGravityEnd - TUNING.wallGravityStart) * t * t;
    p.vy = Math.max(-7, p.vy - gravity * dt);

    const move = this.world.moveHorizontal(p, p.vx * dt, p.vz * dt, p.height, 0);
    const blocked = p.wallNx !== 0 ? move.hitZ : move.hitX;
    const contact = this.world.moveVertical(p, p.vy * dt, p.height);
    if (contact === 'ceiling') p.vy = 0;
    if (contact && contact !== 'ceiling') {
      p.mode = 'ground';
      p.vx = dirX * p.wallSpeed;
      p.vz = dirZ * p.wallSpeed;
      p.vy = 0;
      p.wallChain = 0;
      p.lastWall = null;
      p.supportY = p.y;
      p.events.push({ type: 'land', impact: 3, heavy: false });
    } else if (blocked) {
      this.leaveWall(p, 1);
    }

    p.strideDistance += p.wallSpeed * dt;
    if (p.strideDistance > 2.1) {
      p.strideDistance = 0;
      p.foot = 1 - p.foot;
      p.events.push({ type: 'step', foot: p.foot, speed: p.wallSpeed, surface: 'wall' });
    }
    return true;
  }

  private leaveWall(p: PlayerState, push: number): void {
    const [dirX, dirZ] = tangent(p.wallNx, p.wallNz, p.vx, p.vz);
    p.mode = 'air';
    p.vx = dirX * p.wallSpeed + p.wallNx * push;
    p.vz = dirZ * p.wallSpeed + p.wallNz * push;
    p.wallCoyote = TUNING.wallCoyote;
    p.wallCooldown = 0.15;
  }

  private wallJump(p: PlayerState, intent: MoveIntent): void {
    const [dirX, dirZ] = tangent(p.wallNx, p.wallNz, p.vx, p.vz);
    // Looking away from the wall trades a little forward speed for a wider jump.
    const away = Math.max(0, -Math.sin(intent.yaw) * p.wallNx - Math.cos(intent.yaw) * p.wallNz);
    const out = TUNING.wallJumpOut + away * 1.8;
    const forward = p.wallSpeed * (1 - away * 0.2) + 0.4;
    const fade = p.wallChain > 3 ? Math.pow(0.8, p.wallChain - 3) : 1;
    p.vx = dirX * forward + p.wallNx * out;
    p.vz = dirZ * forward + p.wallNz * out;
    p.vy = TUNING.wallJumpUp * fade;
    p.mode = 'air';
    p.airTime = 0;
    p.jumpRising = true;
    p.jumpBuffered = 0;
    p.wallCoyote = 0;
    p.wallCooldown = 0.2;
    p.addFlow(0.12);
    p.events.push({ type: 'jump', fromWall: true });
  }

  // ------------------------------------------------------------------- vault

  private tryVault(p: PlayerState, intent: MoveIntent): boolean {
    const [dirX, dirZ] = this.travelDirection(p, intent);
    const reach = TUNING.vaultReach + p.speed * 0.13;
    const hit = this.findObstacle(p, dirX, dirZ, reach);
    if (!hit) return false;
    const rise = hit.top - p.y;
    if (rise < TUNING.vaultMinHeight || rise > TUNING.vaultMaxHeight) return false;
    if (hit.depth > TUNING.vaultMaxDepth) return false;

    const r = TUNING.radius;
    const total = hit.distance + hit.depth + r * 2 + 0.25;
    const toX = p.x + dirX * total;
    const toZ = p.z + dirZ * total;
    // The whole passage above the obstacle has to be clear, so walls behind it stop the vault.
    for (let d = Math.max(0, hit.distance); d <= total; d += 0.25) {
      if (!this.world.fits(p.x + dirX * d, hit.top + 0.02, p.z + dirZ * d, TUNING.slideHeight)) return false;
    }
    const landing = this.world.supportBelow(toX, hit.top, toZ, rise + 1);
    const toY = landing ? Math.max(landing.height, p.y) : p.y;
    if (!this.world.fits(toX, toY, toZ, TUNING.slideHeight)) return false;

    const speed = Math.max(p.speed, TUNING.vaultMinSpeed);
    p.script = {
      kind: 'vault',
      time: 0,
      duration: total / speed,
      fromX: p.x,
      fromY: p.y,
      fromZ: p.z,
      toX,
      toY,
      toZ,
      crestY: hit.top + 0.06,
      crestStart: Math.max(0.12, hit.distance / total),
      crestEnd: (hit.distance + hit.depth + r) / total,
      exitSpeed: Math.min(speed + 0.5, 11.5),
      dirX,
      dirZ,
    };
    this.beginScript(p);
    p.addFlow(0.2);
    p.events.push({ type: 'vault' });
    return true;
  }

  // ------------------------------------------------------------------ mantle

  private tryMantle(p: PlayerState, intent: MoveIntent, requested: boolean): boolean {
    if (!requested && (intent.forward <= 0 || p.vy > 5 || p.airTime < 0.08)) return false;
    const lookX = -Math.sin(intent.yaw);
    const lookZ = -Math.cos(intent.yaw);
    // Climb square to the face the player is looking at.
    const facesX = Math.abs(lookX) > Math.abs(lookZ);
    const dirX = facesX ? Math.sign(lookX) : 0;
    const dirZ = facesX ? 0 : Math.sign(lookZ);

    const reach = TUNING.mantleReach + Math.max(0, p.vx * dirX + p.vz * dirZ) * 0.03;
    const hit = this.findObstacle(p, dirX, dirZ, reach);
    if (!hit || hit.solid.ramp) return false;
    const rise = hit.top - p.y;
    if (rise < 0.05 || rise > TUNING.mantleMaxHeight) return false;

    const inset = hit.distance + TUNING.radius * 2 + 0.1;
    const toX = p.x + dirX * inset;
    const toZ = p.z + dirZ * inset;
    if (!this.world.fits(toX, hit.top + 0.01, toZ, TUNING.standHeight)) return false;
    // Head room directly above the player, so the climb cannot pass through an overhang.
    if (!this.world.fits(p.x, p.y, p.z, rise + 1.2)) return false;

    const speed = p.speed;
    const quick = rise < 0.6;
    p.script = {
      kind: 'mantle',
      time: 0,
      duration: quick ? 0.13 : 0.2 + rise * 0.13,
      fromX: p.x,
      fromY: p.y,
      fromZ: p.z,
      toX,
      toY: hit.top,
      toZ,
      crestY: hit.top + 0.03,
      crestStart: 0.6,
      crestEnd: 1,
      exitSpeed: quick ? Math.max(speed * 0.95, 4) : Math.max(speed * 0.72, 5),
      dirX,
      dirZ,
    };
    this.beginScript(p);
    p.events.push({ type: 'mantle', height: rise });
    return true;
  }

  private beginScript(p: PlayerState): void {
    p.mode = 'scripted';
    p.useBuffered = 0;
    p.jumpRising = false;
    p.crouched = false;
    p.height = TUNING.slideHeight;
    p.rampRise = 0;
  }

  private stepScript(p: PlayerState, dt: number): void {
    const s = p.script!;
    s.time += dt;
    const t = Math.min(1, s.time / s.duration);
    if (s.kind === 'vault') {
      p.x = s.fromX + (s.toX - s.fromX) * t;
      p.z = s.fromZ + (s.toZ - s.fromZ) * t;
      if (t < s.crestStart) p.y = mix(s.fromY, s.crestY, easeOut(t / s.crestStart));
      else if (t < s.crestEnd) p.y = s.crestY;
      else p.y = mix(s.crestY, Math.max(s.toY, s.crestY - 0.35), (t - s.crestEnd) / (1 - s.crestEnd));
    } else {
      // Up first, then over the lip, so the body never cuts the corner.
      p.y = mix(s.fromY, s.crestY, easeOut(Math.min(1, t / s.crestStart)));
      const over = smooth(Math.max(0, (t - 0.35) / 0.65));
      p.x = mix(s.fromX, s.toX, over);
      p.z = mix(s.fromZ, s.toZ, over);
    }
    p.vx = s.dirX * s.exitSpeed;
    p.vz = s.dirZ * s.exitSpeed;
    p.vy = 0;
    if (t < 1) return;

    p.script = null;
    p.airTime = 0;
    p.wallChain = 0;
    p.lastWall = null;
    const standing = this.world.fits(p.x, p.y, p.z, TUNING.standHeight);
    p.crouched = !standing;
    p.height = standing ? TUNING.standHeight : TUNING.slideHeight;
    const support = this.world.supportBelow(p.x, p.y, p.z, 0.12);
    if (support) {
      p.y = support.height;
      p.supportY = p.y;
      p.coyote = TUNING.coyoteTime;
      p.mode = 'ground';
    } else {
      p.mode = 'air';
      p.vy = -0.5;
      // A jump may be chained off the far side of a vault.
      p.coyote = TUNING.coyoteTime;
    }
  }

  /** First solid ahead whose top is above the feet, with its extent along the path. */
  private findObstacle(
    p: PlayerState,
    dirX: number,
    dirZ: number,
    reach: number,
  ): { solid: Solid; distance: number; depth: number; top: number } | null {
    const r = TUNING.radius;
    let best: { solid: Solid; distance: number; depth: number; top: number } | null = null;
    const x2 = p.x + dirX * (reach + r);
    const z2 = p.z + dirZ * (reach + r);
    const candidates = this.world.query(
      Math.min(p.x, x2) - r,
      Math.max(p.x, x2) + r,
      Math.min(p.z, z2) - r,
      Math.max(p.z, z2) + r,
    );
    for (const solid of candidates) {
      const top = CollisionWorld.topAt(solid, x2, z2);
      if (top <= p.y + 0.03 || solid.minY > p.y + 0.5) continue;
      const span = slab(p.x, p.z, dirX, dirZ, solid, r * 0.6);
      if (!span || span.exit <= 0) continue;
      const distance = span.enter - r;
      if (distance > reach) continue;
      if (!best || distance < best.distance) {
        best = { solid, distance: Math.max(0, distance), depth: span.exit - Math.max(0, span.enter), top };
      }
    }
    return best;
  }

  private travelDirection(p: PlayerState, intent: MoveIntent): [number, number] {
    const speed = p.speed;
    if (speed > 2) return [p.vx / speed, p.vz / speed];
    const [wx, wz, amount] = wishDirection(intent);
    if (amount > 0) return [wx, wz];
    return [-Math.sin(intent.yaw), -Math.cos(intent.yaw)];
  }

  // ------------------------------------------------------------------- cable

  private tryCable(p: PlayerState): boolean {
    if (p.cableCooldown > 0) return false;
    // On foot the player has to ask for it; jumping at the cable grabs it.
    if (p.mode === 'ground' && p.useBuffered <= 0) return false;
    const handY = p.y + TUNING.cableHang;
    for (const cable of this.cables) {
      const dx = cable.bx - cable.ax;
      const dz = cable.bz - cable.az;
      const t = ((p.x - cable.ax) * dx + (p.z - cable.az) * dz) / (dx * dx + dz * dz);
      if (t < 0.004 || t > 0.8) continue;
      const point = cablePoint(cable, t);
      const sideways = Math.hypot(point.x - p.x, point.z - p.z);
      if (sideways > TUNING.cableGrabRadius || Math.abs(point.y - handY) > TUNING.cableGrabRadius) continue;

      const flat = Math.hypot(dx, dz);
      p.mode = 'cable';
      p.cable = cable;
      p.cableT = t;
      p.cableBlend = 0;
      p.cableSpeed = Math.max(TUNING.cableMinSpeed, (p.vx * dx + p.vz * dz) / flat);
      p.useBuffered = 0;
      p.crouched = false;
      p.height = TUNING.standHeight;
      p.wallChain = 0;
      p.lastWall = null;
      p.addFlow(0.3);
      p.events.push({ type: 'cableStart' });
      return true;
    }
    return false;
  }

  private stepCable(p: PlayerState, dt: number): void {
    const cable = p.cable!;
    p.cableSpeed = Math.min(TUNING.cableMaxSpeed, p.cableSpeed + TUNING.cableAccel * dt);
    p.cableT += (p.cableSpeed * dt) / cable.length;
    p.cableBlend = Math.min(1, p.cableBlend + dt * 6);

    const t = Math.min(1, p.cableT);
    const point = cablePoint(cable, t);
    const ahead = cablePoint(cable, Math.min(1, t + 0.01));
    const behind = cablePoint(cable, Math.max(0, t - 0.01));
    const len = Math.hypot(ahead.x - behind.x, ahead.y - behind.y, ahead.z - behind.z) || 1;
    // Swing in under the cable rather than snapping to it.
    const k = p.cableBlend >= 1 ? 1 : 1 - Math.exp(-14 * dt * (1 + p.cableBlend * 3));
    p.x += (point.x - p.x) * k;
    p.y += (point.y - TUNING.cableHang - p.y) * k;
    p.z += (point.z - p.z) * k;
    p.vx = ((ahead.x - behind.x) / len) * p.cableSpeed;
    p.vy = ((ahead.y - behind.y) / len) * p.cableSpeed;
    p.vz = ((ahead.z - behind.z) / len) * p.cableSpeed;
    p.supportY = p.y;

    const dropped = p.jumpBuffered > 0 || p.slideBuffered > 0;
    const grazed = this.world.supportBelow(p.x, p.y + 0.3, p.z, 0.3);
    if (!dropped && t < 0.985 && !grazed) return;

    const flat = Math.hypot(p.vx, p.vz) || 1;
    const exit = Math.min(flat, 11);
    p.vx *= exit / flat;
    p.vz *= exit / flat;
    p.vy = p.jumpBuffered > 0 ? 5 : 1;
    if (grazed) p.y = Math.max(p.y, grazed.height + 0.001);
    p.mode = 'air';
    p.airTime = 0.1;
    p.jumpRising = false;
    p.jumpBuffered = 0;
    p.cable = null;
    p.cableCooldown = 0.8;
    p.events.push({ type: 'cableEnd' });
  }
}

/** Point on a slack cable; `t` runs from the upper anchor (0) to the lower one (1). */
export function cablePoint(c: Cable, t: number): { x: number; y: number; z: number } {
  return {
    x: c.ax + (c.bx - c.ax) * t,
    y: c.ay + (c.by - c.ay) * t - c.sag * 4 * t * (1 - t),
    z: c.az + (c.bz - c.az) * t,
  };
}

/** Horizontal direction along a wall that best matches the given velocity. */
function tangent(nx: number, nz: number, vx: number, vz: number): [number, number] {
  const tx = -nz;
  const tz = nx;
  return vx * tx + vz * tz >= 0 ? [tx, tz] : [-tx, -tz];
}

/** Ray against a box footprint grown by `grow`; returns entry and exit distances. */
function slab(x: number, z: number, dx: number, dz: number, s: Solid, grow: number) {
  let enter = -Infinity;
  let exit = Infinity;
  const axes: [number, number, number, number][] = [
    [x, dx, s.minX, s.maxX],
    [z, dz, s.minZ, s.maxZ],
  ];
  for (let i = 0; i < 2; i++) {
    const [origin, d, lo, hi] = axes[i];
    if (Math.abs(d) < 1e-3) {
      if (origin < lo - grow || origin > hi + grow) return null;
      continue;
    }
    const a = (lo - origin) / d;
    const b = (hi - origin) / d;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  }
  return exit > enter ? { enter, exit } : null;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const smooth = (t: number) => t * t * (3 - 2 * t);
