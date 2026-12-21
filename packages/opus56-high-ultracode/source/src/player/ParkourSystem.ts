import type { BoxCollider, CollisionWorld, RayHit } from '../world/CollisionWorld.ts';
import type { PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING } from './Tuning.ts';

export interface Zipline {
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
}

/** Horizontal unit vector. */
interface Heading {
  x: number;
  z: number;
}

interface WallRun {
  side: -1 | 1;
  normalX: number;
  normalZ: number;
  /** Unit direction of travel along the wall. */
  alongX: number;
  alongZ: number;
  time: number;
}

/** A vault or mantle in progress: a short scripted path with collisions off. */
interface Traversal {
  kind: 'vault' | 'mantle';
  time: number;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  /** Extra height at the middle of a vault, above the straight line. */
  arc: number;
  direction: Heading;
  exitSpeed: number;
}

interface TraversalPlan extends Omit<Traversal, 'time' | 'startX' | 'startY' | 'startZ'> {}

interface Ride {
  line: Zipline;
  length: number;
  distance: number;
  speed: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

const wallRunnable = (box: BoxCollider) => box.wallRun;

/**
 * Finds and runs the special moves: wall runs, vaults, mantles and ziplines.
 * The controller decides when to try one; this class checks whether the world
 * allows it and then moves the body until the move is over.
 */
export class ParkourSystem {
  wallRun: WallRun | null = null;
  traversal: Traversal | null = null;
  ride: Ride | null = null;

  private readonly body: PlayerPhysics;
  private readonly world: CollisionWorld;
  private readonly ziplines: readonly Zipline[];
  /** Walls already used since the feet last touched a floor; each works once. */
  private readonly usedWalls = new Set<string>();
  /** The wall most recently run on, for late jumps. */
  private lastWall: { normalX: number; normalZ: number; alongX: number; alongZ: number; age: number } | null = null;
  private rideCooldown = 0;

  constructor(body: PlayerPhysics, ziplines: readonly Zipline[]) {
    this.body = body;
    this.world = body.world;
    this.ziplines = ziplines;
  }

  reset(): void {
    this.wallRun = null;
    this.traversal = null;
    this.ride = null;
    this.lastWall = null;
    this.rideCooldown = 0;
    this.usedWalls.clear();
  }

  /** Call every step, whatever the mode. */
  tick(dt: number): void {
    if (this.lastWall) this.lastWall.age += dt;
    this.rideCooldown = Math.max(0, this.rideCooldown - dt);
  }

  touchedGround(): void {
    this.usedWalls.clear();
    this.lastWall = null;
  }

  // ---------------------------------------------------------------- wall run

  /** Starts a wall run if a suitable wall is beside the airborne runner. */
  tryWallRun(look: Heading): boolean {
    const body = this.body;
    const speed = body.speed;
    if (speed < TUNING.wallMinSpeed || body.vy < -11) return false;
    const heading = { x: body.vx / speed, z: body.vz / speed };
    const hit = this.findWall(heading, 1) ?? this.findWall(heading, -1);
    if (!hit) return false;

    const { normalX, normalZ } = hit.ray;
    let alongX = -normalZ;
    let alongZ = normalX;
    if (alongX * heading.x + alongZ * heading.z < 0) {
      alongX = -alongX;
      alongZ = -alongZ;
    }
    const alignment = alongX * heading.x + alongZ * heading.z;
    const leaving = body.vx * normalX + body.vz * normalZ;
    // Too head-on, already moving off the wall, or looking somewhere else.
    if (alignment < 0.5 || leaving > 1 || look.x * alongX + look.z * alongZ < 0.15) return false;
    const key = wallKey(hit.ray);
    if (this.usedWalls.has(key)) return false;

    this.usedWalls.add(key);
    // The wall is on the right when its normal points left of the travel direction.
    const side = normalX * -alongZ + normalZ * alongX < 0 ? 1 : -1;
    this.wallRun = { side, normalX, normalZ, alongX, alongZ, time: 0 };
    const along = Math.max(speed * (0.55 + 0.45 * alignment), TUNING.wallMinSpeed + 2);
    body.vx = alongX * along;
    body.vz = alongZ * along;
    // Catch a fall and turn a jump into a gentle rise along the wall.
    body.vy = body.vy < 0
      ? Math.max(body.vy * 0.25, -1.5) + TUNING.wallEntryLift
      : Math.min(body.vy * 0.25 + TUNING.wallEntryLift, 2.9);
    return true;
  }

  /** Advances the wall run. Returns false when it is over. */
  updateWallRun(dt: number, look: Heading, holdingForward: boolean): boolean {
    const run = this.wallRun;
    const body = this.body;
    if (!run) return false;
    run.time += dt;
    const progress = run.time / TUNING.wallMaxTime;

    let along = body.vx * run.alongX + body.vz * run.alongZ;
    along = approach(along, Math.max(TUNING.wallSpeed, along - 1.5 * dt), 7 * dt);
    const gravity = lerp(TUNING.wallGravityStart, TUNING.wallGravityEnd, progress * progress);
    body.vy -= gravity * dt;
    // Close the last bit of distance quickly, then a light push keeps contact.
    const gap = this.wallGap(run);
    const push = gap !== null && gap > TUNING.radius + 0.06 ? 4.5 : 1.2;
    body.vx = run.alongX * along - run.normalX * push;
    body.vz = run.alongZ * along - run.normalZ * push;
    const landed = body.move(dt);
    const actual = body.vx * run.alongX + body.vz * run.alongZ;
    // Drop the push again so it does not leak into the next move.
    body.vx = run.alongX * actual;
    body.vz = run.alongZ * actual;

    const contact = this.wallGap(run) !== null;
    const lookingAway = look.x * run.normalX + look.z * run.normalZ > 0.85;
    const over = landed || !contact || !holdingForward || lookingAway || progress >= 1 || actual < TUNING.wallMinSpeed - 1;
    if (over) this.endWallRun();
    return !over;
  }

  /** Jumps off the current wall, or off one that was left a moment ago. */
  tryWallJump(look: Heading): boolean {
    const wall = this.wallRun ?? (this.lastWall && this.lastWall.age < TUNING.wallCoyote ? this.lastWall : null);
    if (!wall) return false;
    const body = this.body;
    const speed = Math.max(body.speed, TUNING.wallSpeed * 0.9);
    // Mostly keep running direction, bent towards where the player looks.
    const awayLook = Math.max(0, look.x * wall.normalX + look.z * wall.normalZ);
    const alongLook = Math.max(0.35, look.x * wall.alongX + look.z * wall.alongZ);
    const along = speed * lerp(0.55, 0.92, alongLook);
    const out = TUNING.wallJumpOut + awayLook * 2.2;
    body.vx = wall.alongX * along + wall.normalX * out;
    body.vz = wall.alongZ * along + wall.normalZ * out;
    body.vy = TUNING.wallJumpUp;
    this.wallRun = null;
    this.lastWall = null;
    return true;
  }

  /** Distance to the wall beside the runner, or null when it has run out. */
  private wallGap(run: WallRun): number | null {
    const { x, y, z } = this.body;
    const reach = TUNING.radius + TUNING.wallReach + 0.4;
    // The later probes look ahead, for runs that start just before the wall does.
    for (const ahead of [0, 1, 2]) {
      const hit = this.world.raycast(
        x + run.alongX * ahead, y + 0.9, z + run.alongZ * ahead, -run.normalX, -run.normalZ, reach, wallRunnable);
      if (hit) return hit.distance;
    }
    return null;
  }

  private endWallRun(): void {
    const run = this.wallRun;
    if (!run) return;
    this.lastWall = { normalX: run.normalX, normalZ: run.normalZ, alongX: run.alongX, alongZ: run.alongZ, age: 0 };
    this.wallRun = null;
  }

  private findWall(heading: Heading, side: -1 | 1): { ray: RayHit } | null {
    const body = this.body;
    // Right of the heading is (-z, x).
    const sideX = -heading.z * side;
    const sideZ = heading.x * side;
    // Looking diagonally ahead catches walls that start just past the take-off.
    for (const forward of [0, 0.7, 1.6]) {
      const length = Math.hypot(1, forward);
      const dirX = (sideX + heading.x * forward) / length;
      const dirZ = (sideZ + heading.z * forward) / length;
      const reach = (TUNING.radius + TUNING.wallReach) * length;
      const chest = this.world.raycast(body.x, body.y + 1.2, body.z, dirX, dirZ, reach, wallRunnable);
      // Skip the narrow end of a wall that is met head-on.
      if (!chest || Math.abs(heading.x * chest.normalX + heading.z * chest.normalZ) > 0.86) continue;
      const gap = -chest.distance * (dirX * chest.normalX + dirZ * chest.normalZ);
      if (gap > TUNING.radius + TUNING.wallReach) continue;
      const feet = this.world.raycast(body.x, body.y + 0.3, body.z, dirX, dirZ, reach, wallRunnable);
      if (feet) return { ray: chest };
    }
    return null;
  }

  // ------------------------------------------------------- vault and mantle

  /** What pressing the action key would do right now; used for the HUD too. */
  findVault(look: Heading): TraversalPlan | null {
    const body = this.body;
    const speed = body.speed;
    let direction = look;
    if (speed > 2.5) {
      const heading = { x: body.vx / speed, z: body.vz / speed };
      if (heading.x * look.x + heading.z * look.z > 0.4) direction = heading;
    }
    const reach = TUNING.radius + TUNING.vaultReach + speed * TUNING.vaultReachPerSpeed;
    const hit = this.castForObstacle(direction, reach);
    if (!hit) return null;
    const box = hit.box;
    const rise = box.maxY - body.y;
    if (rise < TUNING.vaultMinHeight || rise > TUNING.vaultMaxHeight) return null;
    if (direction.x * hit.normalX + direction.z * hit.normalZ > -0.55) return null;

    const crouched = TUNING.crouchHeight;
    const top = box.maxY;
    const slim = TUNING.radius - 0.05;
    const depth = hit.exitDistance - hit.distance;
    const exitSpeed = Math.max(speed, TUNING.vaultMinSpeed);

    if (depth <= TUNING.vaultMaxDepth) {
      const travel = hit.exitDistance + TUNING.radius + 0.15;
      const middle = hit.distance + depth / 2;
      const endX = body.x + direction.x * travel;
      const endZ = body.z + direction.z * travel;
      const floor = this.world.groundAt(endX, endZ, TUNING.footRadius, body.y - 0.7, top - 0.2);
      // Nothing to land on: this is the outer edge of a roof, not an obstacle.
      if (!floor) return null;
      const endY = floor.y;
      const clear =
        this.world.isFree(endX, endZ, slim, endY + 0.05, endY + crouched) &&
        this.world.isFree(body.x + direction.x * middle, body.z + direction.z * middle, slim, top + 0.02, top + crouched);
      if (clear) {
        const straight = (body.y + endY) / 2;
        return {
          kind: 'vault', direction, exitSpeed, endX, endY, endZ,
          duration: Math.max(0.27, travel / exitSpeed),
          // The body tucks over the top, so the feet path only needs part of the height.
          arc: Math.max(0.25, (top - straight) * 0.72),
        };
      }
    }

    // Too deep to clear in one go, or no landing behind it: hop on top.
    const travel = hit.distance + TUNING.radius + 0.25;
    const endX = body.x + direction.x * travel;
    const endZ = body.z + direction.z * travel;
    if (!this.world.isFree(endX, endZ, slim, top + 0.02, top + crouched)) return null;
    if (!this.world.isFree(body.x, body.z, slim, body.y + body.height, top + crouched)) return null;
    return {
      kind: 'vault', direction, endX, endZ, endY: top, arc: 0.12,
      duration: 0.2 + rise * 0.1,
      exitSpeed: Math.max(speed * 0.92, 5),
    };
  }

  /** Finds a ledge in front that can be reached with the hands. */
  findMantle(look: Heading, recentSpeed: number): TraversalPlan | null {
    const body = this.body;
    const reach = TUNING.radius + TUNING.mantleReach + Math.min(0.25, body.speed * 0.03);
    const apex = body.y + (body.vy > 0 ? body.vy * body.vy / (2 * TUNING.gravityRise) : 0);
    // Scan upwards: the first open ledge wins, so stacked boxes work too.
    for (let height = 0.15; height < TUNING.mantleMaxHeight; height += 0.3) {
      const hit = this.world.raycast(body.x, body.y + height, body.z, look.x, look.z, reach);
      if (!hit || look.x * hit.normalX + look.z * hit.normalZ > -0.5) continue;
      const top = hit.box.maxY;
      const rise = top - body.y;
      if (rise < TUNING.mantleMinHeight || rise > TUNING.mantleMaxHeight) continue;
      // The jump will clear this ledge by itself.
      if (body.vy > 0.5 && apex > top + 0.12) continue;

      const travel = hit.distance + TUNING.radius + 0.12;
      const endX = body.x + look.x * travel;
      const endZ = body.z + look.z * travel;
      const slim = TUNING.radius - 0.05;
      if (!this.world.isFree(endX, endZ, slim, top + 0.02, top + TUNING.crouchHeight)) continue;
      if (!this.world.isFree(body.x, body.z, slim - 0.05, body.y + body.height, top + TUNING.crouchHeight)) continue;
      // Climbing the outer parapet would only carry the runner off the building.
      const beyond = travel + 1;
      const floor = this.world.groundAt(
        body.x + look.x * beyond, body.z + look.z * beyond, TUNING.footRadius, top - 1.5, top + 0.5);
      if (!floor) continue;
      return {
        kind: 'mantle', direction: look, endX, endY: top, endZ, arc: 0,
        duration: 0.17 + 0.15 * rise,
        exitSpeed: Math.min(9, Math.max(4.2, recentSpeed * (rise < 0.9 ? 0.85 : 0.68))),
      };
    }
    return null;
  }

  startTraversal(plan: TraversalPlan): void {
    const { x, y, z } = this.body;
    this.traversal = { ...plan, time: 0, startX: x, startY: y, startZ: z };
    this.body.grounded = false;
    this.body.ground = null;
  }

  /** Moves the body along the scripted path. Returns false when it is over. */
  updateTraversal(dt: number): boolean {
    const move = this.traversal;
    if (!move) return false;
    const body = this.body;
    move.time += dt;
    const t = Math.min(1, move.time / move.duration);
    let forward = t;
    let y: number;
    if (move.kind === 'vault') {
      y = lerp(move.startY, move.endY, smooth(t)) + Math.sin(t * Math.PI) * move.arc;
    } else {
      // Pull up first, then swing the hips over the edge.
      y = lerp(move.startY, move.endY, smooth(Math.min(1, t / 0.78)));
      forward = smooth(Math.max(0, (t - 0.3) / 0.7));
    }
    const x = lerp(move.startX, move.endX, forward);
    const z = lerp(move.startZ, move.endZ, forward);
    body.vx = (x - body.x) / dt;
    body.vy = (y - body.y) / dt;
    body.vz = (z - body.z) / dt;
    body.x = x;
    body.y = y;
    body.z = z;
    if (t < 1) return true;

    body.vx = move.direction.x * move.exitSpeed;
    body.vz = move.direction.z * move.exitSpeed;
    body.vy = 0;
    this.traversal = null;
    return false;
  }

  get traversalProgress(): number {
    return this.traversal ? Math.min(1, this.traversal.time / this.traversal.duration) : 0;
  }

  private castForObstacle(direction: Heading, reach: number): RayHit | null {
    const body = this.body;
    let best: RayHit | null = null;
    // Low and mid height, centre and both shoulders: catches rails and corners.
    for (const height of [0.25, 0.7]) {
      for (const offset of [0, 0.25, -0.25]) {
        const hit = this.world.raycast(
          body.x - direction.z * offset, body.y + height, body.z + direction.x * offset,
          direction.x, direction.z, reach);
        if (hit && (!best || hit.distance < best.distance)) best = hit;
      }
    }
    return best;
  }

  // ----------------------------------------------------------------- zipline

  /** Closest reachable zipline point, as a distance along the line. */
  findZipline(): { line: Zipline; distance: number; length: number } | null {
    if (this.rideCooldown > 0) return null;
    const { x, y, z } = this.body;
    const handsY = y + TUNING.ziplineHang;
    for (const line of this.ziplines) {
      const dx = line.to.x - line.from.x;
      const dy = line.to.y - line.from.y;
      const dz = line.to.z - line.from.z;
      const length = Math.hypot(dx, dy, dz);
      const along = ((x - line.from.x) * dx + (handsY - line.from.y) * dy + (z - line.from.z) * dz) / length;
      const distance = Math.min(length * 0.75, Math.max(0, along));
      const t = distance / length;
      const gap = Math.hypot(
        x - line.from.x - dx * t, (handsY - line.from.y - dy * t) * 0.8, z - line.from.z - dz * t);
      if (gap < TUNING.ziplineReach) return { line, distance, length };
    }
    return null;
  }

  startZipline(found: { line: Zipline; distance: number; length: number }): void {
    const { line, length } = found;
    const dirX = (line.to.x - line.from.x) / length;
    const dirY = (line.to.y - line.from.y) / length;
    const dirZ = (line.to.z - line.from.z) / length;
    const body = this.body;
    const entry = body.vx * dirX + body.vy * dirY + body.vz * dirZ;
    this.ride = {
      line, length, dirX, dirY, dirZ,
      distance: found.distance,
      speed: Math.min(12, Math.max(TUNING.ziplineStartSpeed, entry)),
    };
    body.grounded = false;
    body.ground = null;
  }

  /** Slides along the cable. Returns false at the end of the line. */
  updateZipline(dt: number): boolean {
    const ride = this.ride;
    if (!ride) return false;
    const body = this.body;
    ride.speed = Math.min(TUNING.ziplineMaxSpeed, ride.speed + TUNING.ziplineAcceleration * dt);
    ride.distance += ride.speed * dt;
    const { from } = ride.line;
    const targetX = from.x + ride.dirX * ride.distance;
    const targetY = from.y + ride.dirY * ride.distance - TUNING.ziplineHang;
    const targetZ = from.z + ride.dirZ * ride.distance;
    // Ease the body under the cable instead of snapping to it.
    const pull = 1 - Math.exp(-14 * dt);
    body.x += ride.dirX * ride.speed * dt;
    body.y += ride.dirY * ride.speed * dt;
    body.z += ride.dirZ * ride.speed * dt;
    body.x += (targetX - body.x) * pull;
    body.y += (targetY - body.y) * pull;
    body.z += (targetZ - body.z) * pull;
    body.vx = ride.dirX * ride.speed;
    body.vy = ride.dirY * ride.speed;
    body.vz = ride.dirZ * ride.speed;
    if (ride.distance < ride.length - 0.8) return true;
    this.releaseZipline(false);
    return false;
  }

  releaseZipline(jump: boolean): void {
    const ride = this.ride;
    if (!ride) return;
    const flat = Math.hypot(ride.dirX, ride.dirZ);
    const speed = Math.max(TUNING.sprintSpeed * 0.9, ride.speed * TUNING.ziplineExitKeep);
    this.body.vx = ride.dirX / flat * speed;
    this.body.vz = ride.dirZ / flat * speed;
    this.body.vy = jump ? TUNING.jumpVelocity * 0.55 : 0;
    this.ride = null;
    this.rideCooldown = 1.2;
  }
}

/** One key per wall face: a building's four sides count as different walls. */
function wallKey(hit: RayHit): string {
  return `${hit.box.id}:${Math.round(hit.normalX * 4)}:${Math.round(hit.normalZ * 4)}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function approach(value: number, target: number, maxDelta: number): number {
  return value < target ? Math.min(target, value + maxDelta) : Math.max(target, value - maxDelta);
}
