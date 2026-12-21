import { Vector3 } from 'three';
import { clamp } from '../core/math.ts';
import type {
  Collider,
  CollisionWorld,
  FootprintHit,
  GroundHit,
  RayHit,
} from '../world/CollisionWorld.ts';
import type { PlayerPhysics } from './PlayerPhysics.ts';
import { BODY, MANTLE, VAULT, WALL_RUN, ZIPLINE } from './tuning.ts';

export interface VaultPlan {
  /** Unit direction of travel across the obstacle. */
  readonly direction: Vector3;
  readonly end: Vector3;
  /** Height of the obstacle's top, where the hand lands. */
  top: number;
  /** Distance from the start to the obstacle's near face. */
  near: number;
  /** Distance from the start to the middle of the obstacle. */
  middle: number;
  length: number;
  /** True when the player finishes standing on something. */
  endsOnGround: boolean;
  /** Point on the obstacle where the hand is planted. */
  readonly hand: Vector3;
}

export interface LedgePlan {
  /** Points from the wall towards the player. */
  readonly normal: Vector3;
  readonly end: Vector3;
  /** Point on the lip directly in front of the player. */
  readonly edge: Vector3;
  top: number;
}

export interface WallPlan {
  readonly normal: Vector3;
  /** Direction of travel along the wall. */
  readonly along: Vector3;
  /** Space between the body and the wall face. */
  gap: number;
  /** +1 when the wall is on the player's right, -1 on the left. */
  side: number;
  collider: Collider | null;
}

export interface Zipline {
  readonly start: Vector3;
  readonly end: Vector3;
}

export interface ZiplinePlan {
  line: Zipline | null;
  /** Distance from the start of the cable. */
  travelled: number;
}

const newVault = (): VaultPlan => ({
  direction: new Vector3(),
  end: new Vector3(),
  top: 0,
  near: 0,
  middle: 0,
  length: 0,
  endsOnGround: false,
  hand: new Vector3(),
});

/**
 * Reads the surroundings and answers questions such as "is there something to
 * vault here?". Each search fills a reusable plan and changes nothing else, so
 * PlayerController alone decides when a move actually happens.
 */
export class ParkourSystem {
  readonly vault: VaultPlan = newVault();
  readonly ledge: LedgePlan = {
    normal: new Vector3(),
    end: new Vector3(),
    edge: new Vector3(),
    top: 0,
  };
  readonly wall: WallPlan = {
    normal: new Vector3(),
    along: new Vector3(),
    gap: 0,
    side: 1,
    collider: null,
  };
  readonly zip: ZiplinePlan = { line: null, travelled: 0 };

  private readonly world: CollisionWorld;
  private readonly ziplines: readonly Zipline[];
  private readonly nearby: Collider[] = [];
  private readonly ray: RayHit = { distance: 0, exit: 0, nx: 0, nz: 0, collider: null };
  private readonly ground: GroundHit = { height: 0, collider: null };
  private readonly footprint: FootprintHit = { distance: 0, nx: 0, nz: 0, onFace: false };
  private readonly cable = new Vector3();

  constructor(world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.world = world;
    this.ziplines = ziplines;
  }

  /**
   * Looks for a waist-high obstacle ahead. The path over it is checked before
   * anything moves: the space above the obstacle and the landing beyond must
   * both be free, which is what keeps vaults out of walls.
   */
  findVault(body: PlayerPhysics, dirX: number, dirZ: number, speed: number): boolean {
    const { x, y, z } = body.position;
    const range = BODY.radius + VAULT.baseRange + speed * VAULT.rangePerSpeed;

    // Three parallel rays, so an off-centre approach still finds the obstacle.
    let hit: Collider | null = null;
    let enter = Infinity;
    let exit = 0;
    for (const side of [0, -0.24, 0.24]) {
      const found = this.world.castLevel(
        x - dirZ * side,
        z + dirX * side,
        dirX,
        dirZ,
        range,
        y + 0.3,
        y + 0.42,
        this.ray,
      );
      if (!found || !this.ray.collider || this.ray.distance >= enter) continue;
      // Facing the obstacle, not sliding along its side.
      if (dirX * this.ray.nx + dirZ * this.ray.nz > -0.5) continue;
      hit = this.ray.collider;
      enter = this.ray.distance;
      exit = this.ray.exit;
    }
    if (!hit?.climbable) return false;

    const top = hit.topAt(x + dirX * enter, z + dirZ * enter);
    const height = top - y;
    if (height < VAULT.minHeight || height > VAULT.maxHeight) return false;

    const over = exit - enter <= VAULT.maxDepth;
    const length = over ? exit + BODY.radius + 0.12 : enter + BODY.radius + 0.3;

    // Sweep a tucked body along the top of the obstacle.
    const radius = BODY.radius * 0.85;
    const from = Math.max(0, enter - BODY.radius);
    const checks = Math.max(2, Math.ceil((length - from) / 0.3));
    for (let i = 0; i <= checks; i++) {
      const at = from + ((length - from) * i) / checks;
      const px = x + dirX * at;
      const pz = z + dirZ * at;
      if (!this.world.isClear(px, pz, radius, top + 0.02, top + 1.05)) return false;
    }

    const endX = x + dirX * length;
    const endZ = z + dirZ * length;
    const plan = this.vault;
    plan.endsOnGround = true;
    if (over) {
      // Land on whatever is just beyond, or keep flying if that is a drop.
      const landing = this.world.findGround(
        endX,
        endZ,
        BODY.footRadius,
        top + 0.05,
        y - 0.6,
        this.ground,
      );
      plan.endsOnGround = landing;
      plan.end.set(endX, landing ? this.ground.height : y, endZ);
      if (!this.world.isClear(endX, endZ, radius, plan.end.y + BODY.stepHeight, top)) return false;
    } else {
      plan.end.set(endX, top, endZ);
    }

    plan.direction.set(dirX, 0, dirZ);
    plan.top = top;
    plan.near = enter;
    plan.length = length;
    plan.middle = clamp(over ? (enter + exit) / 2 : length * 0.8, 0.2, length - 0.05);
    const handAt = Math.min(enter + 0.18, plan.middle);
    plan.hand.set(x + dirX * handAt, top, z + dirZ * handAt);
    return true;
  }

  /**
   * Looks for an edge in front of the chest that the hands could reach and the
   * body could stand on.
   */
  findLedge(body: PlayerPhysics, dirX: number, dirZ: number, minHeight: number): boolean {
    const { x, y, z } = body.position;
    const reach = BODY.radius + MANTLE.reach;
    this.world.query(x - reach, z - reach, x + reach, z + reach, this.nearby);

    let best = Infinity;
    for (const collider of this.nearby) {
      if (collider.rise !== 0 || !collider.climbable) continue;
      const top = collider.top;
      const height = top - y;
      if (height < minHeight || height > MANTLE.maxHeight || top >= best) continue;
      if (collider.bottom > y + BODY.standHeight) continue;
      const hit = collider.project(x, z, this.footprint);
      if (hit.distance > reach || hit.distance < 0) continue;
      if (-(dirX * hit.nx + dirZ * hit.nz) < 0.4) continue;

      const { nx, nz, distance } = hit;
      const inset = distance + BODY.radius;
      const endX = x - nx * inset;
      const endZ = z - nz * inset;
      // Room to arrive on top, and room for the body to rise beside the wall.
      if (!this.world.isClear(endX, endZ, 0.28, top + 0.05, top + BODY.crouchHeight)) continue;
      if (!this.world.isClear(x, z, 0.2, y + body.height, top + BODY.crouchHeight)) continue;

      best = top;
      this.ledge.top = top;
      this.ledge.normal.set(nx, 0, nz);
      this.ledge.end.set(endX, top, endZ);
      this.ledge.edge.set(x - nx * distance, top, z - nz * distance);
    }
    return best < Infinity;
  }

  /**
   * Looks for a wall to run along. `heading` is the direction of travel. With
   * `keep` set, only a wall that continues the current one is accepted, so a
   * run carries across panel joints but never turns a corner.
   */
  findWall(
    body: PlayerPhysics,
    headingX: number,
    headingZ: number,
    keep: Vector3 | null,
  ): boolean {
    const { x, y, z } = body.position;
    const reach = BODY.radius + WALL_RUN.reach;
    this.world.query(x - reach, z - reach, x + reach, z + reach, this.nearby);

    let best = reach;
    let found = false;
    for (const collider of this.nearby) {
      if (!collider.runnable || collider.rise !== 0) continue;
      // The wall must cover the body from the feet to the chest.
      if (collider.bottom > y + 0.35 || collider.top < y + 1.35) continue;
      const hit = collider.project(x, z, this.footprint);
      if (!hit.onFace || hit.distance > best || hit.distance < 0) continue;

      const { nx, nz, distance } = hit;
      if (keep) {
        if (nx * keep.x + nz * keep.z < 0.98) continue;
      } else {
        const into = -(headingX * nx + headingZ * nz);
        // Rules out moving away, and charging straight at the wall.
        if (into < -0.12 || into > 0.88) continue;
      }

      // Travel direction along the face, chosen to match the heading.
      let alongX = -nz;
      let alongZ = nx;
      if (alongX * headingX + alongZ * headingZ < 0) {
        alongX = -alongX;
        alongZ = -alongZ;
      }
      // A new run needs some wall ahead; a continuing one uses all there is.
      if (!keep && !this.wallContinues(collider, x + alongX * 1.1, z + alongZ * 1.1)) continue;

      best = distance;
      found = true;
      const plan = this.wall;
      plan.collider = collider;
      plan.normal.set(nx, 0, nz);
      plan.along.set(alongX, 0, alongZ);
      plan.gap = distance - BODY.radius;
      // The right-hand side of the travel direction is (-z, x).
      plan.side = -(nx * -alongZ + nz * alongX) >= 0 ? 1 : -1;
    }
    return found;
  }

  private wallContinues(collider: Collider, x: number, z: number): boolean {
    return collider.project(x, z, this.footprint).onFace;
  }

  /** Looks for a cable within arm's reach of the raised hands. */
  findZipline(body: PlayerPhysics, reachUp: number): boolean {
    const handY = body.position.y + ZIPLINE.hangHeight;
    for (const line of this.ziplines) {
      const cable = this.cable.subVectors(line.end, line.start);
      const length = cable.length();
      cable.divideScalar(length);
      const dx = body.position.x - line.start.x;
      const dy = handY - line.start.y;
      const dz = body.position.z - line.start.z;
      const travelled = dx * cable.x + dy * cable.y + dz * cable.z;
      // Leave the last stretch alone, so letting go never catches it again.
      if (travelled < -0.6 || travelled > length - 8) continue;
      const at = Math.max(travelled, 0);
      const offX = dx - cable.x * at;
      const offY = dy - cable.y * at;
      const offZ = dz - cable.z * at;
      if (Math.hypot(offX, offZ) > ZIPLINE.catchRadius) continue;
      if (offY > 0.75 || offY < -reachUp) continue;
      this.zip.line = line;
      this.zip.travelled = at;
      return true;
    }
    return false;
  }
}
