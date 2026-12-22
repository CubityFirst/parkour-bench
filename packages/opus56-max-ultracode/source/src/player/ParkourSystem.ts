import { Swing } from './Swing';
import { TUNING } from './tuning';
import type { PlayerState, ScriptedMove } from './PlayerState';
import type { CollisionWorld, Solid, WallFace } from '../world/CollisionWorld';
import type { Zipline } from '../world/Zipline';

const { body: BODY, run: RUN, jump: JUMP, vault: VAULT, mantle: MANTLE, wallRun: WALL, zipline: ZIP } = TUNING;

/** A wall this close to the runner's side, in metres, may be all that is in the way of a move. */
const BESIDE = 0.15;
/** Up to 60 degrees into that wall still means "along it". This is the cosine. */
const ALONG = 0.5;
/** Beyond that it does so only for someone on the way there already, faster than this. In m/s. */
const ON_THE_WAY = 2.5;

/** A velocity on the ground plane, in m/s. */
export interface Motion {
  x: number;
  z: number;
}

export interface ZiplineGrab {
  index: number;
  /** Where along the cable the hands take hold, and how fast it carries them off from there. */
  distance: number;
  speed: number;
}

/**
 * Looks at the space around the runner and works out which parkour moves are
 * possible. It never changes the runner: it returns a plan and the controller
 * decides whether to act on it. Every scripted path is checked for clearance
 * here first, so a vault or mantle can never end inside or pass through a wall.
 */
export class ParkourSystem {
  private readonly faces: WallFace[] = [];
  private readonly beside: WallFace[] = [];
  private readonly nearby: Solid[] = [];
  private readonly swing = new Swing();

  constructor(
    private readonly world: CollisionWorld,
    private readonly ziplines: readonly Zipline[],
  ) {}

  /** A wall beside the runner that could be run along, given how they are moving. */
  findWallRun(body: PlayerState, lastWallKey: number): WallFace | null {
    const speed = body.speed;
    if (speed < WALL.minSpeed || body.vy < -WALL.maxEntryFall) return null;
    const faces = this.world.walls(
      body.x, body.z, BODY.radius + WALL.reach, body.y + 0.4, body.y + 1.5, this.faces,
    );
    for (const face of faces) {
      if (!face.solid.wallRun || face.key === lastWallKey) continue;
      const into = -(body.vx * face.nx + body.vz * face.nz);
      if (into < -WALL.maxDrift || into > speed * WALL.maxApproach) continue;
      return face;
    }
    return null;
  }

  /** The wall currently being run on, or its flush continuation on the next solid. */
  continueWallRun(body: PlayerState): WallFace | null {
    const faces = this.world.walls(
      body.x, body.z, BODY.radius + WALL.reach + 0.1, body.y + 0.25, body.y + 1.2, this.faces,
    );
    for (const face of faces) {
      if (face.solid.wallRun && face.nx * body.wallNx + face.nz * body.wallNz > 0.985) return face;
    }
    return null;
  }

  /** Plans a vault over whatever is ahead in direction (dx, dz). `approach` is how the runner got here. */
  planVault(body: PlayerState, dx: number, dz: number, approach: Motion): ScriptedMove | null {
    return this.pastWalls(body, dx, dz, approach, (x, z) => this.vaultTowards(body, x, z));
  }

  /**
   * Plans a climb onto a ledge in front of the runner. `approach` is how they
   * were moving before touching the wall, so a quick clip over an edge keeps
   * most of its pace.
   */
  planMantle(body: PlayerState, dx: number, dz: number, approach: Motion): ScriptedMove | null {
    const speed = Math.hypot(approach.x, approach.z);
    return this.pastWalls(body, dx, dz, approach, (x, z) => this.climbTowards(body, x, z, speed));
  }

  /**
   * Looks for a move in a direction and, if there is none, along each wall beside the runner that it points into:
   * whoever leans on a wall still means to get over what is at the end of it.
   */
  private pastWalls(
    body: PlayerState, dx: number, dz: number, approach: Motion, plan: (dx: number, dz: number) => ScriptedMove | null,
  ): ScriptedMove | null {
    const straight = plan(dx, dz);
    if (straight) return straight;
    for (const { nx, nz } of this.world.walls(body.x, body.z, BODY.radius + BESIDE, body.y + 0.5, body.y + 0.9, this.beside)) {
      const into = dx * nx + dz * nz;
      const length = Math.sqrt(Math.max(0, 1 - into * into));
      if (into >= 0 || length < 0.05) continue;
      const alongX = (dx - nx * into) / length;
      const alongZ = (dz - nz * into) / length;
      if (length < ALONG && approach.x * alongX + approach.z * alongZ < ON_THE_WAY) continue;
      const move = plan(alongX, alongZ);
      if (move) return move;
    }
    return null;
  }

  /**
   * The runner's footprint is marched forward to find the near and far side of
   * the obstacle. Shallow ones are cleared; deep ones are climbed onto at speed.
   */
  private vaultTowards(body: PlayerState, dx: number, dz: number): ScriptedMove | null {
    const speed = Math.max(0, body.vx * dx + body.vz * dz);
    const reach = VAULT.reachBase + speed * VAULT.reachPerSpeed;
    const step = 0.08;
    const radius = BODY.radius;

    let entry = -1;
    let top = -Infinity;
    for (let d = 0; d <= reach; d += step) {
      const x = body.x + dx * d;
      const z = body.z + dz * d;
      const blocking = this.blockingTop(x, z, body.y, radius);
      if (blocking === null) continue;
      if (!blocking.vaultable) return null;
      entry = d;
      top = blocking.top;
      break;
    }
    if (entry < 0) return null;

    // Walk across the obstacle until the footprint is clear of it again.
    let exit = -1;
    for (let d = entry + step; d <= entry + VAULT.maxDepth + radius * 2; d += step) {
      const x = body.x + dx * d;
      const z = body.z + dz * d;
      const blocking = this.blockingTop(x, z, body.y, radius);
      if (blocking === null) {
        exit = d;
        break;
      }
      if (!blocking.vaultable) return null;
      top = Math.max(top, blocking.top);
    }

    const height = top - body.y;
    if (height < VAULT.minHeight || height > VAULT.maxHeight) return null;
    if (!body.ground) {
      // In the air the runner keeps falling on the way there, and the top may be out of reach on arrival.
      const time = entry / Math.max(speed, 1);
      const arrivalY = body.y + body.vy * time - (JUMP.gravityFall * time * time) / 2;
      if (top - arrivalY > VAULT.maxHeight) return null;
    }

    const exitSpeed = Math.min(VAULT.maxExitSpeed, Math.max(VAULT.minExitSpeed, speed + VAULT.boost));
    const onto = exit < 0;
    const travel = onto ? entry + radius + 0.45 : exit + 0.12;
    const peakY = top + 0.04;
    // Pressed early, the feet come up on the way there. Pressed late, the runner has to hold back until they are.
    const riseTime = Math.max(entry / Math.max(speed, 4), VAULT.riseBase + VAULT.risePerMetre * height);
    const peakSpeed = Math.min(exitSpeed, Math.max(exitSpeed * 0.35, (2 * entry) / riseTime - speed));
    const crossTime = (travel - entry) / ((peakSpeed + exitSpeed) / 2);
    const duration = riseTime + crossTime;
    const move: ScriptedMove = {
      time: 0,
      duration,
      startX: body.x, startY: body.y, startZ: body.z,
      endX: body.x + dx * travel,
      endY: onto ? top : peakY - 0.06,
      endZ: body.z + dz * travel,
      peakY,
      peakStart: riseTime / duration,
      peakEnd: 1,
      peakTravel: entry,
      entrySpeed: speed,
      peakSpeed,
      riseSpeed: Math.max(body.vy, height / riseTime),
      gripX: body.x + dx * (entry + radius + 0.02),
      gripY: top,
      gripZ: body.z + dz * (entry + radius + 0.02),
      exitVx: dx * exitSpeed,
      exitVy: onto ? 0 : -1.6,
      exitVz: dz * exitSpeed,
    };
    return this.isPathClear(move, BODY.lowHeight) && this.endsOnRoof(move) ? move : null;
  }

  private climbTowards(body: PlayerState, dx: number, dz: number, approachSpeed: number): ScriptedMove | null {
    const probe = BODY.radius + MANTLE.grabDistance;
    const hit = this.world.ground(
      body.x + dx * probe, body.z + dz * probe, 0.1, body.y + MANTLE.minHeight, body.y + MANTLE.reach,
    );
    if (!hit || !hit.solid.mantle) return null;

    // The ledge must actually be in the way, not something floating behind a gap.
    const top = hit.height;
    const climb = top - body.y;
    const grip = Math.min(probe, Math.sqrt(hit.solid.footprintDistanceSq(body.x, body.z)) + 0.06);
    // Rising fast enough to clear it without help: let the jump play out.
    if (body.vy > 0 && body.y + (body.vy * body.vy) / (2 * JUMP.gravityRise) > top + 0.05) return null;

    // Land with the feet fully over the edge if there is room, otherwise just on it.
    for (const inset of [probe + 0.18, probe]) {
      const endX = body.x + dx * inset;
      const endZ = body.z + dz * inset;
      const ground = this.world.ground(endX, endZ, BODY.radius * 0.8, top - 0.05, top + BODY.stepHeight);
      if (!ground) continue;
      const endY = ground.height;
      if (!this.world.isFree(endX, endY + 0.002, endZ, BODY.radius * 0.9, BODY.lowHeight)) continue;

      const effort = Math.min(1, Math.max(0, (climb - 0.5) / (MANTLE.reach - 0.5)));
      const exitSpeed = Math.max(MANTLE.exitSpeed, approachSpeed * (0.92 - 0.3 * effort));
      const duration = MANTLE.quickTime + (MANTLE.slowTime - MANTLE.quickTime) * effort;
      // Straight up along the wall first, then over the edge, already moving at the speed the climb ends with.
      const peakTravel = 0.05;
      const pushTime = Math.min(duration * 0.6, (inset - peakTravel) / (exitSpeed * 0.75));
      const move: ScriptedMove = {
        time: 0,
        duration,
        startX: body.x, startY: body.y, startZ: body.z,
        endX, endY, endZ,
        peakY: endY + 0.02,
        peakStart: 1 - pushTime / duration,
        peakEnd: 0.95,
        peakTravel,
        entrySpeed: 0,
        peakSpeed: exitSpeed * 0.4,
        riseSpeed: Math.max(body.vy, climb / (duration - pushTime)),
        gripX: body.x + dx * grip,
        gripY: top,
        gripZ: body.z + dz * grip,
        exitVx: dx * exitSpeed,
        exitVy: 0,
        exitVz: dz * exitSpeed,
      };
      if (this.isPathClear(move, BODY.lowHeight) && this.endsOnRoof(move)) return move;
    }
    return null;
  }

  /** The cable within `radius` of the runner's raised hands, if nothing is in the way of swinging in below it. */
  findZipline(body: PlayerState, radius: number): ZiplineGrab | null {
    let best: ZiplineGrab | null = null;
    let bestGap = radius;
    const handY = body.y + ZIP.hang;
    for (const [index, line] of this.ziplines.entries()) {
      const distance = line.closest(body.x, handY, body.z);
      // The last stretch is where riders get off; do not catch them again there.
      if (distance > line.length - 8) continue;
      const gap = line.gapAt(distance, body.x, handY, body.z);
      if (gap >= bestGap) continue;
      const speed = Math.max(ZIP.minSpeed, body.vx * line.dx + body.vz * line.dz);
      if (!this.canSwingIn(body, line, distance, speed)) continue;
      bestGap = gap;
      best = { index, distance, speed };
    }
    return best;
  }

  private canSwingIn(body: PlayerState, line: Zipline, distance: number, speed: number): boolean {
    const { swing } = this;
    const feet = { x: 0, y: 0, z: 0 };
    const sample = 0.03;
    swing.start(body, line, distance, speed);
    for (let time = sample; time < 0.5; time += sample) {
      swing.update(sample);
      swing.feetAt(line, distance + speed * time, feet);
      if (!this.world.isFree(feet.x, feet.y + ZIP.brush, feet.z, BODY.radius * 0.9, BODY.standHeight - ZIP.brush)) return false;
    }
    return true;
  }

  /**
   * Whether a move leaves the runner on a roof and not in the street: carrying on the way it ends, they come down
   * on something within reach, and have room to stop there. The top of a wall is no such place, however far they
   * could run along it.
   */
  private endsOnRoof(move: ScriptedMove): boolean {
    let { endX: x, endY: y, endZ: z, exitVy: vy } = move;
    const step = 0.025;
    const speed = Math.hypot(move.exitVx, move.exitVz);
    const stride = speed * step;
    const room = Math.max(VAULT.runOut, (speed * speed) / (2 * RUN.brakeDecel) + 0.3);
    const lowest = y - VAULT.maxDrop;
    const radius = BODY.radius * 0.9;
    // In case of doubt they make it on to a parapet, and then over it, rather than being stopped by it.
    const stepUp = BODY.airStepHeight + 0.1;
    let footing = -stride;
    let narrow = false;
    while (y > lowest) {
      const highest = y + stepUp;
      vy -= JUMP.gravityFall * step;
      const ground = this.world.ground(x, z, radius, y + vy * step, highest);
      if (ground) {
        y = ground.height;
        vy = 0;
        narrow = Math.min(ground.solid.hx, ground.solid.hz) < BODY.radius;
        footing = narrow ? -stride : footing + stride;
        if (footing > room) return true;
      } else {
        y += vy * step;
        footing = -stride;
      }
      const nextX = x + move.exitVx * step;
      const nextZ = z + move.exitVz * step;
      if (this.world.isFree(nextX, y + stepUp, nextZ, radius, BODY.lowHeight)) {
        x = nextX;
        z = nextZ;
      } else if (ground) {
        return !narrow;
      }
    }
    return false;
  }

  /** Highest solid blocking a runner whose feet are at `feetY`, or null if the way is clear. */
  private blockingTop(x: number, z: number, feetY: number, radius: number): { top: number; vaultable: boolean } | null {
    let top = -Infinity;
    let vaultable = true;
    const r2 = (radius * 0.96) ** 2;
    for (const solid of this.world.near(x, z, radius, this.nearby)) {
      const surface = solid.topAt(x, z);
      if (surface <= feetY + VAULT.minHeight * 0.9 || solid.bottom >= feetY + BODY.standHeight) continue;
      if (solid.footprintDistanceSq(x, z) >= r2) continue;
      top = Math.max(top, surface);
      vaultable &&= solid.vault && surface - feetY <= VAULT.maxHeight;
    }
    return top === -Infinity ? null : { top, vaultable };
  }

  private isPathClear(move: ScriptedMove, height: number): boolean {
    const point = { x: 0, y: 0, z: 0 };
    const samples = 14;
    for (let i = 1; i <= samples; i++) {
      sampleScript(move, i / samples, point);
      if (!this.world.isFree(point.x, point.y + 0.01, point.z, BODY.radius * 0.72, height)) return false;
    }
    return true;
  }
}

/** Feet position at fraction `t` of a scripted move. */
export function sampleScript(move: ScriptedMove, t: number, out: { x: number; y: number; z: number }): void {
  const acrossX = move.endX - move.startX;
  const acrossZ = move.endZ - move.startZ;
  const travel = Math.hypot(acrossX, acrossZ);
  const riseTime = move.peakStart * move.duration;
  const time = t * move.duration;

  let along: number;
  if (time < riseTime) {
    along = glide(0, move.peakTravel, move.entrySpeed, move.peakSpeed, time, riseTime);
    out.y = glide(move.startY, move.peakY, move.riseSpeed, 0, time, riseTime);
  } else {
    const exitSpeed = Math.hypot(move.exitVx, move.exitVz);
    along = glide(move.peakTravel, travel, move.peakSpeed, exitSpeed, time - riseTime, move.duration - riseTime);
    const settle = t < 1 ? Math.max(0, (t - move.peakEnd) / (1 - move.peakEnd)) : 1;
    out.y = move.peakY + (move.endY - move.peakY) * settle * settle;
  }
  out.x = move.startX + (acrossX * along) / travel;
  out.z = move.startZ + (acrossZ * along) / travel;
}

/** Eases from one value up to another over `span` seconds, matching the given speeds at both ends without overshooting. */
function glide(from: number, to: number, speedIn: number, speedOut: number, time: number, span: number): number {
  const distance = to - from;
  const s = Math.min(1, time / span);
  const limit = 3 * distance;
  const slopeIn = Math.min(limit, speedIn * span);
  const slopeOut = Math.min(limit, speedOut * span);
  return from + s * (slopeIn * (1 - s) * (1 - s) + s * (distance * (3 - 2 * s) - slopeOut * (1 - s)));
}
