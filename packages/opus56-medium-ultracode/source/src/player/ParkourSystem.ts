import { Vector3 } from 'three';
import { BODY, MANTLE, VAULT, WALL, ZIP } from '../config';
import type { Box } from '../world/CollisionWorld';
import type { PlayerPhysics } from './PlayerPhysics';
import type { PlayerEvent, PlayerInput, PlayerState } from './PlayerState';

export interface ZipLine {
  start: Vector3;
  end: Vector3;
}

/** A short scripted move along a pre-checked path. */
interface PathMove {
  from: Vector3;
  to: Vector3;
  /** Height above `from` that the feet must clear in the middle. */
  apex: number;
  duration: number;
  exitVelocity: Vector3;
}

const WALL_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Finds and drives the special moves: vault, mantle, wall run and cable ride.
 * Detection only ever asks the collision world, so any solid of the right
 * shape works and nothing depends on hand-placed triggers.
 */
export class ParkourSystem {
  private move: PathMove | null = null;

  /** Direction of travel along the wall being run. */
  private readonly wallTangent = new Vector3();
  private lastWall = '';
  private currentWall = '';
  private wallChain = 0;
  private wallTimeLimit = 0;
  private wallCoyote = 0;
  private wallCooldown = 0;

  /** Fastest recent horizontal speed, so a climb can give back what the wall took. */
  private recentSpeed = 0;
  private recentSpeedAge = 0;

  private zip: ZipLine | null = null;
  private zipDistance = 0;
  private zipSpeed = 0;
  private zipCooldown = 0;

  private readonly dir = new Vector3();
  private readonly scratch = new Vector3();
  private readonly probe: Box = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(
    private readonly state: PlayerState,
    private readonly physics: PlayerPhysics,
    private readonly zipLines: readonly ZipLine[],
    private readonly emit: (event: PlayerEvent) => void,
  ) {}

  reset(): void {
    this.move = null;
    this.zip = null;
    this.zipCooldown = 0;
    this.wallCoyote = 0;
    this.wallCooldown = 0;
    this.recentSpeed = 0;
    this.onGroundTouched();
  }

  tick(dt: number): void {
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.recentSpeedAge += dt;
    const speed = this.state.horizontalSpeed;
    if (speed >= this.recentSpeed || this.recentSpeedAge > MANTLE.speedMemory) {
      this.recentSpeed = speed;
      this.recentSpeedAge = 0;
    }
  }

  /** Touching the ground makes every wall available again. */
  onGroundTouched(): void {
    this.lastWall = '';
    this.wallChain = 0;
    this.wallCoyote = 0;
  }

  // ---------------------------------------------------------------- vaulting

  /** True when pressing the vault key right now would do something. */
  canVault(input: PlayerInput): boolean {
    return this.planVault(input) !== null;
  }

  tryVault(input: PlayerInput): boolean {
    const plan = this.planVault(input);
    if (!plan) return false;
    this.beginMove(plan, 'vault');
    return true;
  }

  private planVault(input: PlayerInput): PathMove | null {
    const { state, physics } = this;
    const { position } = state;
    const speed = state.horizontalSpeed;
    const dir = this.facing(input, speed > 2.5);
    if (speed > 2.5 && dir.x * -Math.sin(input.yaw) + dir.z * -Math.cos(input.yaw) < 0.3) return null;

    const reach = VAULT.reachBase + speed * VAULT.reachPerSpeed;
    const step = 0.08;
    const lane = 0.24;
    let top = -Infinity;
    let entry = -1;
    let exit = -1;

    // March a slim box ahead of the runner: first to the obstacle, then across.
    for (let d = BODY.halfWidth; d < reach + VAULT.maxDepth + 1; d += step) {
      const x = position.x + dir.x * d;
      const z = position.z + dir.z * d;
      const p = this.setProbe(x, z, lane, position.y + VAULT.minHeight - 0.03, position.y + VAULT.maxHeight + 0.3);
      const hits = physics.world.query(p);
      if (hits.length > 0) {
        if (entry < 0) {
          if (d > reach + BODY.halfWidth) return null;
          entry = d;
        }
        if (d - entry > VAULT.maxDepth) return null;
        for (const solid of hits) {
          if (solid.minY > position.y + 0.8) return null; // Overhead: slide, not vault.
          top = Math.max(top, solid.maxY);
        }
        if (top - position.y > VAULT.maxHeight) return null;
      } else if (entry >= 0) {
        exit = d;
        break;
      } else if (d > reach + BODY.halfWidth) {
        return null;
      }
    }
    if (entry < 0 || exit < 0) return null;

    const height = top - position.y;
    if (height < VAULT.minHeight) return null;

    // The body crosses tucked, so it only needs crouching room above the top.
    const landing = exit + BODY.halfWidth + 0.12;
    for (let d = entry - BODY.halfWidth; d <= exit + 0.1; d += 0.2) {
      const over = this.setProbe(position.x + dir.x * d, position.z + dir.z * d, BODY.halfWidth, top + 0.03, top + BODY.crouchHeight);
      if (!physics.world.isFree(over)) return null;
    }
    const to = new Vector3(position.x + dir.x * landing, position.y + height * 0.45, position.z + dir.z * landing);
    if (!physics.isFreeAt(to.x, to.y, to.z, BODY.standHeight)) return null;

    const exitSpeed = Math.max(speed, VAULT.minExitSpeed);
    return {
      from: position.clone(),
      to,
      apex: height + 0.06,
      duration: Math.min(0.55, Math.max(0.26, landing / Math.max(speed, 6.5))),
      exitVelocity: new Vector3(dir.x * exitSpeed, -1.5, dir.z * exitSpeed),
    };
  }

  // ---------------------------------------------------------------- mantling

  tryMantle(input: PlayerInput): boolean {
    const { state, physics } = this;
    const { position, velocity } = state;
    if (input.forward <= 0 || velocity.y < -MANTLE.maxFallSpeed) return false;
    // A clean jump may still clear the ledge, so wait. One the wall has already
    // stopped will not: climb straight away.
    const stopped = this.recentSpeed > 5 && state.horizontalSpeed < this.recentSpeed * 0.4;
    if (velocity.y > 3.4 && !stopped) return false;

    const dir = this.facing(input, false);
    const reach = BODY.halfWidth + 0.34;
    const ahead = this.setProbe(
      position.x + dir.x * reach, position.z + dir.z * reach, 0.12,
      position.y + MANTLE.minHeight, position.y + MANTLE.maxHeight,
    );
    let top = -Infinity;
    for (const solid of physics.world.query(ahead)) top = Math.max(top, solid.maxY);
    const height = top - position.y;
    if (height < MANTLE.minHeight || height > MANTLE.maxHeight) return false;

    // Room to rise straight up beside the ledge, then room to stand on it.
    if (!physics.isFreeAt(position.x, position.y, position.z, height + BODY.crouchHeight)) return false;
    const to = new Vector3(position.x + dir.x * 0.85, top + 0.01, position.z + dir.z * 0.85);
    let exitHeight = BODY.standHeight;
    if (!physics.isFreeAt(to.x, to.y, to.z, exitHeight)) {
      exitHeight = BODY.crouchHeight;
      if (!physics.isFreeAt(to.x, to.y, to.z, exitHeight)) return false;
    }

    const speed = Math.max(MANTLE.minExitSpeed, this.recentSpeed * MANTLE.keepSpeed);
    this.beginMove({
      from: position.clone(),
      to,
      apex: height + 0.04,
      duration: MANTLE.baseTime + height * MANTLE.timePerMetre,
      exitVelocity: new Vector3(dir.x * speed, 0, dir.z * speed),
    }, 'mantle');
    return true;
  }

  private beginMove(move: PathMove, mode: 'vault' | 'mantle'): void {
    const { state } = this;
    this.move = move;
    state.mode = mode;
    state.modeTime = 0;
    state.actionProgress = 0;
    state.grounded = false;
    state.groundSlope = 0;
    state.wallSide = 0;
    state.height = BODY.crouchHeight;
    this.emit({ type: mode });
  }

  /** Advances a vault or mantle. Returns false once it has finished. */
  updateMove(dt: number): boolean {
    const { move, state, physics } = this;
    if (!move) return false;
    const t = Math.min(1, state.actionProgress + dt / move.duration);
    state.actionProgress = t;

    let along: number;
    let y: number;
    if (state.mode === 'mantle') {
      // Up first, then over. The path hugs the outside of the ledge.
      const up = Math.min(1, t / 0.62);
      along = t < 0.55 ? 0 : smooth((t - 0.55) / 0.45);
      y = move.from.y + move.apex * (1 - (1 - up) * (1 - up));
      if (t === 1) y = move.to.y;
    } else {
      along = t;
      // Get above the obstacle early, stay level, and drop off the far side.
      const rise = Math.min(1, t / 0.3);
      const fall = Math.max(0, (t - 0.72) / 0.28);
      y = move.from.y + move.apex * smooth(rise);
      y += (move.to.y - y) * fall * fall;
    }

    const { position, velocity } = state;
    const fromX = position.x;
    const fromY = position.y;
    const fromZ = position.z;
    position.set(
      move.from.x + (move.to.x - move.from.x) * along,
      y,
      move.from.z + (move.to.z - move.from.z) * along,
    );
    velocity.set((position.x - fromX) / dt, (position.y - fromY) / dt, (position.z - fromZ) / dt);

    if (t < 1) return true;
    velocity.copy(move.exitVelocity);
    this.move = null;
    state.mode = 'air';
    state.modeTime = 0;
    physics.tryStand(state);
    return false;
  }

  // ------------------------------------------------------------ wall running

  tryWallRun(input: PlayerInput): boolean {
    const { state, physics } = this;
    const { position, velocity } = state;
    if (this.wallCooldown > 0 || this.wallChain >= WALL.maxChain) return false;
    if (input.forward <= 0 || state.airTime < 0.07 || velocity.y < -11) return false;
    if (state.height !== BODY.standHeight || state.horizontalSpeed < WALL.minSpeed) return false;
    // Needs real air underneath: brushing a wall during a hop does not count.
    if (!physics.world.isFree(physics.bodyAt(position.x, position.y - 0.35, position.z, 0.3))) return false;

    for (const [dx, dz] of WALL_DIRECTIONS) {
      const into = velocity.x * dx + velocity.z * dz;
      if (into < -1.2) continue;
      const along = dx !== 0 ? velocity.z : velocity.x;
      if (Math.abs(along) < WALL.minSpeed * 0.85) continue;
      const wall = this.findWall(dx, dz);
      if (!wall || wall.key === this.lastWall) continue;

      const tangent = this.scratch.set(dx !== 0 ? 0 : Math.sign(along), 0, dz !== 0 ? 0 : Math.sign(along));
      const look = tangent.x * -Math.sin(input.yaw) + tangent.z * -Math.cos(input.yaw);
      if (look < 0.35) continue;

      this.wallTangent.copy(tangent);
      this.currentWall = wall.key;
      state.wallNormal.set(-dx, 0, -dz);
      // The wall is on the right when it lies along tangent x up.
      state.wallSide = tangent.x * dz - tangent.z * dx > 0 ? 1 : -1;
      state.mode = 'wallrun';
      state.modeTime = 0;

      const speed = Math.max(Math.abs(along), state.horizontalSpeed * 0.94);
      velocity.set(tangent.x * speed, clamp(velocity.y, WALL.entryLiftMin, WALL.entryLiftMax), tangent.z * speed);
      this.wallTimeLimit = WALL.maxTime * Math.pow(WALL.chainFade, this.wallChain);
      this.wallChain++;
      this.emit({ type: 'wallStart', side: state.wallSide });
      return true;
    }
    return false;
  }

  /**
   * Helps a jump that runs beside a wall to reach it. Only acts when the runner
   * is already going the wall's way and is not steering off it.
   */
  pullTowardsWall(input: PlayerInput, dt: number): void {
    const { velocity } = this.state;
    if (input.forward <= 0 || this.wallChain >= WALL.maxChain || this.wallCooldown > 0) return;
    if (this.state.horizontalSpeed < WALL.minSpeed || velocity.y < -8) return;
    for (const [dx, dz] of WALL_DIRECTIONS) {
      const along = dx !== 0 ? velocity.z : velocity.x;
      if (Math.abs(along) < WALL.minSpeed) continue;
      const look = Math.sign(along) * -(dx !== 0 ? Math.cos(input.yaw) : Math.sin(input.yaw));
      if (look < 0.8) continue;
      const steer = input.strafe * (dx * Math.cos(input.yaw) - dz * Math.sin(input.yaw));
      const into = velocity.x * dx + velocity.z * dz;
      if (steer < -0.1 || into < -1.5 || into >= WALL.pullSpeed) continue;
      const wall = this.findWall(dx, dz, WALL.pullRange);
      if (!wall || wall.key === this.lastWall) continue;
      const push = Math.min(WALL.pullAccel * dt, WALL.pullSpeed - into);
      velocity.x += dx * push;
      velocity.z += dz * push;
      return;
    }
  }

  /** Steers velocity along the wall. Returns false when the run is over. */
  updateWallRun(input: PlayerInput, dt: number): boolean {
    const { state } = this;
    const { velocity, wallNormal } = state;
    const wall = this.findWall(-wallNormal.x, -wallNormal.z);
    const speedAlong = velocity.x * this.wallTangent.x + velocity.z * this.wallTangent.z;
    if (!wall || state.grounded || input.forward <= 0 || input.crouchPressed
      || state.modeTime > this.wallTimeLimit || speedAlong < WALL.minSpeed * 0.7) {
      this.endWallRun();
      return false;
    }

    // Stay in contact, whatever small gap the run started with.
    const axis = wallNormal.x !== 0 ? 'x' : 'z';
    this.physics.nudge(state, axis, -wallNormal[axis] * 3 * dt);

    const speed = speedAlong < WALL.runSpeed ? Math.min(WALL.runSpeed, speedAlong + WALL.accel * dt) : speedAlong - dt;
    const gravity = state.modeTime < WALL.lateAfter ? WALL.gravityEarly : WALL.gravityLate;
    velocity.set(this.wallTangent.x * speed, velocity.y - gravity * dt, this.wallTangent.z * speed);
    return true;
  }

  endWallRun(): void {
    this.lastWall = this.currentWall;
    this.wallCoyote = WALL.coyoteTime;
    this.wallCooldown = 0.12;
    this.state.wallSide = 0;
    this.state.mode = 'air';
    this.state.modeTime = 0;
    this.emit({ type: 'wallEnd' });
  }

  get canWallJump(): boolean {
    return this.state.mode === 'wallrun' || this.wallCoyote > 0;
  }

  wallJump(input: PlayerInput): void {
    const { state } = this;
    const { velocity, wallNormal } = state;
    const speed = Math.max(0, velocity.x * this.wallTangent.x + velocity.z * this.wallTangent.z);
    if (state.mode === 'wallrun') this.endWallRun();
    this.wallCoyote = 0;
    // Looking away from the wall kicks off harder, so aim decides the arc.
    const lookOut = Math.max(0, wallNormal.x * -Math.sin(input.yaw) + wallNormal.z * -Math.cos(input.yaw));
    const out = WALL.jumpOut + WALL.jumpLook * lookOut;
    velocity.set(
      this.wallTangent.x * speed + wallNormal.x * out,
      WALL.jumpUp,
      this.wallTangent.z * speed + wallNormal.z * out,
    );
    this.emit({ type: 'jump', from: 'wall' });
  }

  /** A tall flat face within reach in the given direction. */
  private findWall(dx: number, dz: number, reach = WALL.reach): { key: string } | null {
    const { position } = this.state;
    const p = this.probe;
    const half = BODY.halfWidth;
    p.minX = position.x + (dx > 0 ? half : dx < 0 ? -half - reach : -0.1);
    p.maxX = position.x + (dx > 0 ? half + reach : dx < 0 ? -half : 0.1);
    p.minZ = position.z + (dz > 0 ? half : dz < 0 ? -half - reach : -0.1);
    p.maxZ = position.z + (dz > 0 ? half + reach : dz < 0 ? -half : 0.1);
    p.minY = position.y + 0.4;
    p.maxY = position.y + 1.5;
    for (const solid of this.physics.world.query(p)) {
      if (solid.minY > p.minY || solid.maxY < p.maxY) continue;
      if ((dx !== 0 ? solid.maxZ - solid.minZ : solid.maxX - solid.minX) < WALL.minLength) continue;
      const plane = dx > 0 ? solid.minX : dx < 0 ? solid.maxX : dz > 0 ? solid.minZ : solid.maxZ;
      return { key: `${dx},${dz},${plane.toFixed(2)}` };
    }
    return null;
  }

  // --------------------------------------------------------------- cable ride

  /** Grabs a cable: automatically in the air, or with the interact key. */
  tryZip(interact: boolean): boolean {
    const { state } = this;
    if (this.zipCooldown > 0 || (state.grounded && !interact)) return false;
    const hand = this.scratch.copy(state.position);
    hand.y += BODY.handReach;
    for (const line of this.zipLines) {
      const t = closestOnLine(line, hand);
      if (t < 0 || t > 0.8) continue;
      const nearest = this.dir.copy(line.end).sub(line.start).multiplyScalar(t).add(line.start);
      if (nearest.distanceTo(hand) > (interact ? ZIP.interactRadius : ZIP.grabRadius)) continue;

      const length = line.start.distanceTo(line.end);
      const direction = this.dir.copy(line.end).sub(line.start).normalize();
      this.zip = line;
      this.zipDistance = t * length;
      this.zipSpeed = Math.max(5, state.velocity.dot(direction));
      state.mode = 'zip';
      state.modeTime = 0;
      state.grounded = false;
      state.groundSlope = 0;
      this.physics.tryStand(state);
      this.emit({ type: 'zipStart' });
      return true;
    }
    return false;
  }

  updateZip(input: PlayerInput, dt: number, jump: boolean): void {
    const { state, zip } = this;
    if (!zip) return;
    const direction = this.dir.copy(zip.end).sub(zip.start);
    const length = direction.length();
    direction.divideScalar(length);
    this.zipSpeed = Math.min(ZIP.maxSpeed, this.zipSpeed + ZIP.accel * dt);
    this.zipDistance += this.zipSpeed * dt;

    // Ease from wherever the cable was caught to hanging straight below it.
    const target = this.scratch.copy(direction).multiplyScalar(this.zipDistance).add(zip.start);
    target.y -= BODY.handReach;
    const pull = 1 - Math.exp(-14 * dt);
    const { position, velocity } = state;
    const x = position.x + (target.x - position.x) * pull + direction.x * this.zipSpeed * dt * (1 - pull);
    const y = position.y + (target.y - position.y) * pull + direction.y * this.zipSpeed * dt * (1 - pull);
    const z = position.z + (target.z - position.z) * pull + direction.z * this.zipSpeed * dt * (1 - pull);
    const blocked = !this.physics.isFreeAt(x, y, z, state.height);
    if (!blocked) position.set(x, y, z);
    velocity.copy(direction).multiplyScalar(this.zipSpeed);

    const atEnd = this.zipDistance >= length - 0.5;
    if (!atEnd && !blocked && !jump && !input.crouchPressed) return;

    const flat = Math.hypot(direction.x, direction.z);
    const speed = blocked ? 0 : Math.min(this.zipSpeed, ZIP.exitSpeed);
    velocity.set((direction.x / flat) * speed, jump ? ZIP.jumpUp : 1, (direction.z / flat) * speed);
    this.zip = null;
    this.zipCooldown = 0.6;
    state.mode = 'air';
    state.modeTime = 0;
    this.emit({ type: 'zipEnd' });
    if (jump) this.emit({ type: 'jump', from: 'zip' });
  }

  // ------------------------------------------------------------------ helpers

  /** Horizontal unit vector of travel, or of the view when asked or stopped. */
  private facing(input: PlayerInput, useVelocity: boolean): Vector3 {
    const { velocity } = this.state;
    if (useVelocity) return this.dir.set(velocity.x, 0, velocity.z).normalize();
    return this.dir.set(-Math.sin(input.yaw), 0, -Math.cos(input.yaw));
  }

  private setProbe(x: number, z: number, half: number, minY: number, maxY: number): Box {
    const p = this.probe;
    p.minX = x - half; p.maxX = x + half;
    p.minZ = z - half; p.maxZ = z + half;
    p.minY = minY; p.maxY = maxY;
    return p;
  }
}

/** Parameter 0..1 of the closest point on a cable. */
function closestOnLine(line: ZipLine, point: Vector3): number {
  const dx = line.end.x - line.start.x;
  const dy = line.end.y - line.start.y;
  const dz = line.end.z - line.start.z;
  const dot = (point.x - line.start.x) * dx + (point.y - line.start.y) * dy + (point.z - line.start.z) * dz;
  return clamp(dot / (dx * dx + dy * dy + dz * dz), 0, 1);
}

function smooth(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
