/**
 * Parkour detection and scripted moves: wall runs, vaults and mantles.
 *
 * This module answers geometric questions ("is there a runnable wall beside me?", "what
 * would a vault from here look like?") and evaluates the scripted paths of vaults and
 * mantles. It owns no player state: `PlayerController` decides when to ask and what to do
 * with the answer. Every query writes into caller-provided objects, so nothing is
 * allocated while playing.
 *
 * Vault and mantle paths are validated against the collision world before they are
 * offered, by testing the volume swept between consecutive path samples. A plan that is
 * returned can therefore be played back by setting positions directly.
 *
 * No DOM / WebGL: runs unchanged in Node.
 */
import type { Collider, CollisionWorld, SweepHit } from '../world/CollisionWorld';
import { createSweepHit } from '../world/CollisionWorld';
import { ColliderFlags } from '../world/types';
import type { PlayerConfig } from './PlayerConfig';
import { SKIN } from './PlayerPhysics';
import type { VaultKind } from './PlayerTypes';

// --- wall run ---
/** The wall has to cover the body from this height above the feet up to `wallRunMinHeight`. */
const WALL_COVER_FROM = 0.3;
const WALL_COVER_SAMPLES = 4;
/** Faces up to this far behind the nearest one still count as the same wall (inset panels, trims). */
const WALL_PLANE_TOLERANCE = 0.2;
/** How far a face may reach into the box's own side and still be seen as the wall beside it. */
const WALL_FACE_INSET = 0.02;
/** Gaps of this size between the boxes of a wall are run across as if they were not there. */
const WALL_SEAM_TOLERANCE = 0.05;
/** The wall plane is read this far ahead of the body so a protruding panel is met at the right distance. */
const WALL_LOOK_AHEAD = 0.8;
/** A wall the player moves away from faster than this is not attached to (a slightly crooked run-up still is). */
const WALL_MAX_AWAY_SPEED = 2;

// --- vault ---
const VAULT_SLAB_MARGIN = 0.02;
const VAULT_HEIGHT_TOLERANCE = 0.01;
/** Spacing of the samples that measure the obstacle along the travel direction. */
const VAULT_MARCH_STEP = 0.1;
const VAULT_MAX_SAMPLES = 48;
/** The feet pass this far above the obstacle. */
const VAULT_CLEARANCE = 0.02;
/** The rise is complete this far before the obstacle's face. */
const VAULT_FACE_MARGIN = 0.02;
/** A floor up to this far below the take-off level is landed on; anything deeper is a drop. */
const VAULT_FAR_DROP = 0.6;
/**
 * The deepest drop a vault may end in, below its take-off floor. Deeper than the decks and
 * duct tops a vault hops down from onto their own roof (0.6 to 0.65 m), and less than the
 * height of a parapet (1.05 m): so the top of a lower roof's parapet is never a floor to land
 * on, a step between two levels of a roof (2 m and more) stays the player's own jump, and
 * behind the parapet at the edge of a roof, where there is only the street, there is no vault.
 */
const VAULT_MAX_DROP = 1.0;
/** Seconds of travel used for the descent behind the obstacle. */
const VAULT_LANDING_TIME = 0.07;
const VAULT_MIN_LANDING_RUN = 0.35;
const VAULT_MAX_LANDING_RUN = 0.8;
const VAULT_SHORT_LANDING_RUN = 0.1;
/** How far past the front edge the body is placed when vaulting onto something. */
const VAULT_ONTO_MARGIN = 0.1;
const VAULT_SETTLE_RUN = 0.25;
// Phase timing: each phase lasts as long as covering this much ground at cruise speed would.
const VAULT_MIN_RISE_RUN = 0.12;
const VAULT_RISE_RUN_PER_METER = 0.3;
const VAULT_MIN_SETTLE_RUN = 0.1;
const VAULT_SETTLE_RUN_PER_METER = 0.25;
const VAULT_MIN_DURATION_SCALE = 0.65;
const VAULT_MAX_DURATION_SCALE = 1.6;
const VAULT_PHASE_SAMPLES = 5;
const VAULT_CROSS_SAMPLE_SPACING = 0.25;
/** Steps of a flight looked past, within reach, for something standing on it that does need a vault. */
const VAULT_MAX_RISERS = 8;

// --- mantle ---
/** A ledge face may be this far behind the front of the body (small copings that overhang the wall). */
const MANTLE_FACE_INSET = 0.12;
/** Half-width of the strip in front of the body in which a ledge has to be. */
const MANTLE_HALF_WIDTH = 0.15;
const MANTLE_HEIGHT_TOLERANCE = 0.01;
const MANTLE_FACE_GAP = 0.01;
/** The feet rise this far above the ledge before settling on it... */
const MANTLE_LIP_CLEARANCE = 0.05;
/** ...and start moving forward once they are this far above it. */
const MANTLE_EDGE_CLEARANCE = 0.02;
const MANTLE_MAX_CANDIDATES = 3;
const MANTLE_PULL_SAMPLES = 2;
const MANTLE_UP_SAMPLES = 5;
const MANTLE_FORWARD_SAMPLES = 6;
/**
 * The step forward is a cubic that starts at rest: it can end at up to three times its average
 * speed and still never move backwards on the way.
 */
const MANTLE_MAX_FORWARD_EASE = 3;
/** A climb hands over at a run: this far past its end the body is still moving and needs something under it. */
const MANTLE_FOOTING_AHEAD = 1.2;
/** Half-width of the column in which that footing is looked for: the middle of the body, not its rim. */
const MANTLE_FOOTING_HALF_WIDTH = 0.05;

// --- where a prompted move comes to rest ---
/** Half-width of the columns in which the floor is looked for, one under each corner of the body. */
const FOOTING_HALF_WIDTH = 0.02;
/** Running out of a move the body needs this much floor to either side as well: a rim beside a drop is no landing. */
const FOOTING_MARGIN = 0.35;
/**
 * A wall met within a body's width of where a vault sets the body down has to leave it at least
 * this share of its speed (the part along the face). Less, and the place is a slot between the
 * obstacle and the wall, not a landing: a unit standing just short of a parapet is climbed
 * onto, not vaulted into the gap behind it.
 */
const MIN_WALL_CARRY = 0.5;

/** A runnable wall beside the player. */
export interface WallContact {
  /** Outward wall normal (unit, axis aligned). */
  normalX: number;
  normalZ: number;
  /** Run direction along the wall (unit, axis aligned). */
  dirX: number;
  dirZ: number;
  /** World coordinate of the wall face on the normal's axis. */
  plane: number;
  /** Distance between the body and the wall plane; negative when a proud panel just ahead reaches into the body's path. */
  gap: number;
  /** +1 when the wall is on the runner's right, -1 on the left. */
  side: -1 | 1;
}

export function createWallContact(): WallContact {
  return { normalX: 0, normalZ: 0, dirX: 0, dirZ: 0, plane: 0, gap: 0, side: 1 };
}

/** Position and body shape at one moment of a scripted move. */
export interface ActionPose {
  x: number;
  y: number;
  z: number;
  /** Collision-box height. */
  height: number;
  /** Eye height above the feet. */
  eyeHeight: number;
}

export function createActionPose(): ActionPose {
  return { x: 0, y: 0, z: 0, height: 0, eyeHeight: 0 };
}

/**
 * A validated vault. The path has three phases, each a share of the duration:
 * rise to just above the obstacle while closing in on it, cross it with the body tucked,
 * then come down behind it (or settle on top of it for `onto`).
 */
export interface VaultPlan {
  kind: VaultKind;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  dirX: number;
  dirZ: number;
  /** Horizontal distances from the start at which the rise ends, the descent begins and the vault ends. */
  riseDistance: number;
  crossDistance: number;
  endDistance: number;
  /** Shares of the duration at which the rise ends and the descent begins. */
  riseEnd: number;
  crossEnd: number;
  /** Feet height while crossing, and at the end. */
  topY: number;
  endY: number;
  /** The far side is a drop: the last phase is a free fall the physics simply continues. */
  freeFall: boolean;
  fallTime: number;
  /** Eye height above the feet at the start, while crossing and at the end. */
  eyeStart: number;
  eyeTop: number;
  eyeEnd: number;
  /** Collision height once the vault is over. */
  endHeight: number;
  exitSpeed: number;
  exitVelocityY: number;
}

export function createVaultPlan(): VaultPlan {
  return {
    kind: 'over',
    duration: 0,
    startX: 0,
    startY: 0,
    startZ: 0,
    dirX: 0,
    dirZ: 0,
    riseDistance: 0,
    crossDistance: 0,
    endDistance: 0,
    riseEnd: 0,
    crossEnd: 0,
    topY: 0,
    endY: 0,
    freeFall: false,
    fallTime: 0,
    eyeStart: 0,
    eyeTop: 0,
    eyeEnd: 0,
    endHeight: 0,
    exitSpeed: 0,
    exitVelocityY: 0,
  };
}

/** A validated mantle: straight up the wall face, then forward onto the ledge. */
export interface MantlePlan {
  duration: number;
  /** Ledge height above the feet at the start. */
  height: number;
  startX: number;
  startY: number;
  startZ: number;
  /** Horizontal position while climbing (the start, pulled back when a coping overhangs). */
  hangX: number;
  hangZ: number;
  endX: number;
  endY: number;
  endZ: number;
  /** Highest point of the feet: just above the ledge. */
  peakY: number;
  /** Direction into the wall (unit, axis aligned). */
  axisX: number;
  axisZ: number;
  /** Shares of the duration: hang position reached, forward motion starts, climb ends. */
  pullEnd: number;
  forwardStart: number;
  upEnd: number;
  /** Speed of the step forward at its very end, as a multiple of its average speed. */
  forwardEase: number;
  /** Horizontal speed the run takes over with: the step forward ends at exactly this. */
  exitSpeed: number;
  /** Free distance between the body and the wall face at the start. */
  wallGap: number;
}

export function createMantlePlan(): MantlePlan {
  return {
    duration: 0,
    height: 0,
    startX: 0,
    startY: 0,
    startZ: 0,
    hangX: 0,
    hangZ: 0,
    endX: 0,
    endY: 0,
    endZ: 0,
    peakY: 0,
    axisX: 0,
    axisZ: 0,
    pullEnd: 0,
    forwardStart: 0,
    upEnd: 0,
    forwardEase: 0,
    exitSpeed: 0,
    wallGap: 0,
  };
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** The t for which `smoothstep(t)` equals `value` (0..1). */
function inverseSmoothstep(value: number): number {
  return 0.5 - Math.sin(Math.asin(1 - 2 * clamp(value, 0, 1)) / 3);
}

/*
 * Walls, ledges and vault faces are axis aligned, so most queries work along one of the
 * four axis directions. These helpers express positions as a signed coordinate along such
 * a direction (negated for -X / -Z), which lets one piece of code serve all four.
 */
function coordAlong(axisX: number, axisZ: number, x: number, z: number): number {
  return axisX * x + axisZ * z;
}

/** The face of a collider met first when travelling along the direction. */
function nearFace(collider: Collider, axisX: number, axisZ: number): number {
  return axisX > 0 ? collider.minX : axisX < 0 ? -collider.maxX : axisZ > 0 ? collider.minZ : -collider.maxZ;
}

function farFace(collider: Collider, axisX: number, axisZ: number): number {
  return axisX > 0 ? collider.maxX : axisX < 0 ? -collider.minX : axisZ > 0 ? collider.maxZ : -collider.minZ;
}

const AXIS_X = [1, -1, 0, 0] as const;
const AXIS_Z = [0, 0, 1, -1] as const;

export class ParkourSystem {
  private readonly candidates: Collider[] = [];
  /** Scratch of `isRiser`, which is asked while `candidates` is still being read. */
  private readonly treads: Collider[] = [];
  private readonly sweep: SweepHit = createSweepHit();
  private readonly probe: WallContact = createWallContact();
  private readonly poseA: ActionPose = createActionPose();
  private readonly poseB: ActionPose = createActionPose();
  /** Obstacle top under the body at each march sample of the vault being planned. */
  private readonly profile = new Float64Array(VAULT_MAX_SAMPLES);
  private profileLength = 0;

  // Query bounds under construction (see `setRange`).
  private minX = 0;
  private maxX = 0;
  private minZ = 0;
  private maxZ = 0;

  // Faces of the walls that have stopped the run-out being followed (see `stopsAtWall`), and
  // how far each of those walls runs along the other axis.
  private wallMinX = -Infinity;
  private wallMaxX = Infinity;
  private wallXFromZ = 0;
  private wallXToZ = 0;
  private wallMinZ = -Infinity;
  private wallMaxZ = Infinity;
  private wallZFromX = 0;
  private wallZToX = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly config: PlayerConfig,
  ) {}

  // ------------------------------------------------------------------ wall run

  /**
   * Looks for a wall the player could start running on, given the horizontal velocity.
   * The wall must be beside the direction of travel (not in front of it) and the player
   * must be moving fast enough along it.
   */
  findWallRun(x: number, y: number, z: number, velocityX: number, velocityZ: number, out: WallContact): boolean {
    const config = this.config;
    const speed = Math.sqrt(velocityX * velocityX + velocityZ * velocityZ);
    if (speed < config.wallRunMinSpeed) return false;
    const minAlongShare = Math.cos((config.wallRunMaxApproachAngle * Math.PI) / 180);

    const probe = this.probe;
    let found = false;
    let bestScore = -Infinity;
    for (let i = 0; i < 4; i++) {
      const normalX = AXIS_X[i];
      const normalZ = AXIS_Z[i];
      // The run direction is the wall's own axis, pointing the way the player already moves.
      let dirX = Math.abs(normalZ);
      let dirZ = Math.abs(normalX);
      let along = velocityX * dirX + velocityZ * dirZ;
      if (along < 0) {
        dirX = -dirX;
        dirZ = -dirZ;
        along = -along;
      }
      if (along < config.wallRunMinSpeed || along < speed * minAlongShare) continue;
      const awaySpeed = velocityX * normalX + velocityZ * normalZ;
      if (awaySpeed > WALL_MAX_AWAY_SPEED) continue;
      if (!this.probeWall(x, y, z, normalX, normalZ, dirX, dirZ, probe)) continue;

      // Prefer the wall the player is closest to, then the one they are heading into.
      const score = -probe.gap - awaySpeed * 0.02;
      if (score <= bestScore) continue;
      bestScore = score;
      found = true;
      out.normalX = probe.normalX;
      out.normalZ = probe.normalZ;
      out.dirX = probe.dirX;
      out.dirZ = probe.dirZ;
      out.plane = probe.plane;
      out.gap = probe.gap;
      out.side = probe.side;
    }
    return found;
  }

  /**
   * Checks for a runnable wall on one side: a wall face within `wallRunProbe` of the body
   * that covers it from knee to shoulder height at the body's position. Used both to find
   * a wall and, every tick of a run, to confirm it is still there.
   *
   * Walls are usually built from several boxes, so coverage is tested per height sample
   * against every box that shares the wall plane: seams and stacked parts are invisible.
   */
  probeWall(
    x: number,
    y: number,
    z: number,
    normalX: number,
    normalZ: number,
    dirX: number,
    dirZ: number,
    out: WallContact,
  ): boolean {
    const config = this.config;
    const towardX = -normalX;
    const towardZ = -normalZ;
    const lead = coordAlong(towardX, towardZ, x, z) + config.radius;
    const centre = coordAlong(dirX, dirZ, x, z);
    const front = centre + config.radius;
    const nearest = lead - WALL_FACE_INSET;
    const farthest = lead + config.wallRunProbe;

    this.setRange(towardX, towardZ, lead - WALL_PLANE_TOLERANCE, farthest + WALL_PLANE_TOLERANCE);
    this.setRange(dirX, dirZ, centre - WALL_SEAM_TOLERANCE, front + WALL_LOOK_AHEAD);
    const minY = y + WALL_COVER_FROM;
    const maxY = y + config.wallRunMinHeight;
    const candidates = this.candidates;
    const count = this.world.collect(this.minX, minY, this.minZ, this.maxX, maxY, this.maxZ, candidates);

    // The face nearest to the body sets the plane the run follows. A panel just ahead that
    // stands proud of the wall counts as well, even when it reaches into the body's path:
    // the negative gap it reports is what makes the runner step out in time.
    let plane = Infinity;
    for (let i = 0; i < count; i++) {
      const collider = candidates[i];
      const face = nearFace(collider, towardX, towardZ);
      const isAhead = nearFace(collider, dirX, dirZ) >= front - SKIN;
      const closest = isAhead ? lead - WALL_PLANE_TOLERANCE : nearest;
      if (face >= closest && face <= farthest && face < plane) plane = face;
    }
    if (plane === Infinity) return false;

    for (let sample = 0; sample < WALL_COVER_SAMPLES; sample++) {
      const height = minY + ((maxY - minY) * sample) / (WALL_COVER_SAMPLES - 1);
      let covered = false;
      for (let i = 0; i < count && !covered; i++) {
        const collider = candidates[i];
        if ((collider.flags & ColliderFlags.NoWallRun) !== 0) continue;
        if (collider.minY > height || collider.maxY < height) continue;
        const face = nearFace(collider, towardX, towardZ);
        if (face < plane || face > plane + WALL_PLANE_TOLERANCE) continue;
        if (nearFace(collider, dirX, dirZ) > centre + WALL_SEAM_TOLERANCE) continue;
        if (farFace(collider, dirX, dirZ) < centre - WALL_SEAM_TOLERANCE) continue;
        covered = true;
      }
      if (!covered) return false;
    }

    out.normalX = normalX;
    out.normalZ = normalZ;
    out.dirX = dirX;
    out.dirZ = dirZ;
    // Back from the signed coordinate to a world coordinate on the normal's axis.
    out.plane = towardX !== 0 ? towardX * plane : towardZ * plane;
    out.gap = plane - lead;
    // The wall is on the right when "toward the wall" points to the right of the run direction.
    out.side = normalX * dirZ - normalZ * dirX > 0 ? 1 : -1;
    return true;
  }

  // --------------------------------------------------------------------- vault

  /**
   * Plans a vault of the obstacle ahead along (dirX, dirZ). Returns false when there is
   * nothing to vault within reach, when it is too tall, when no collision-free path exists,
   * or when the far side is no place to come down (see `vaultHasLanding`).
   *
   * @param speed     horizontal speed (extends the reach and sets the pace of the move)
   * @param eyeHeight current eye height above the feet (the eye path continues from it)
   * @param onFoot    false in the air, where only an obstacle at arm's length can be vaulted
   */
  planVault(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    speed: number,
    eyeHeight: number,
    onFoot: boolean,
    out: VaultPlan,
  ): boolean {
    const config = this.config;
    const r = config.radius;
    // On foot the last strides up to the obstacle are part of the move. In the air there are
    // none: the same reach there would pull the body two metres across a gap it did not jump,
    // so a vault in flight reaches exactly as far as the hands do for a ledge.
    const reach = onFoot ? config.vaultReach + speed * config.vaultReachPerSpeed : config.mantleForwardReach;
    // Only what sticks out above the minimum vault height matters: lower things are simply walked over.
    let slabMin = y + config.vaultMinHeight + VAULT_SLAB_MARGIN;
    const slabMax = y + config.vaultMaxHeight;

    const hit = this.sweep;
    let obstacle: Collider;
    let contact: number;
    for (let risers = 0; ; risers++) {
      const blocked = this.world.sweepBounds(
        x - r + SKIN,
        slabMin,
        z - r + SKIN,
        x + r - SKIN,
        slabMax,
        z + r - SKIN,
        dirX * reach,
        0,
        dirZ * reach,
        hit,
      );
      if (!blocked || !hit.collider) return false;
      obstacle = hit.collider;
      contact = hit.fraction * reach;
      if (!this.isRiser(x + dirX * contact, z + dirZ * contact, obstacle.maxY, slabMin)) break;
      // The next step of a flight of stairs: the body walks up it by itself. Only something
      // standing further up the flight can still be in the way.
      slabMin = obstacle.maxY + VAULT_SLAB_MARGIN;
      if (risers === VAULT_MAX_RISERS || slabMin >= slabMax) return false;
    }
    if (obstacle.maxY > slabMax + VAULT_HEIGHT_TOLERANCE) return false;
    if ((obstacle.flags & ColliderFlags.NoLedge) !== 0) return false;

    // March across the obstacle to learn how high and how deep it is along this heading.
    const footprint = 2 * r * (Math.abs(dirX) + Math.abs(dirZ));
    const maxSpan = config.vaultMaxDepth + footprint + VAULT_MARCH_STEP * 1.5;
    const profile = this.profile;
    profile[0] = obstacle.maxY;
    this.profileLength = 1;
    let clearDistance = -1;
    for (let k = 1; k < VAULT_MAX_SAMPLES; k++) {
      const distance = contact + k * VAULT_MARCH_STEP;
      if (distance - contact > maxSpan) break;
      const top = this.slabTop(x + dirX * distance, z + dirZ * distance, slabMin, slabMax);
      if (top === -Infinity) {
        clearDistance = distance;
        break;
      }
      profile[k] = top;
      this.profileLength = k + 1;
      if (top === Infinity) break;
    }

    out.startX = x;
    out.startY = y;
    out.startZ = z;
    out.dirX = dirX;
    out.dirZ = dirZ;
    out.eyeStart = eyeHeight;

    if (clearDistance >= 0 && this.planVaultOver(out, contact, clearDistance, slabMin, speed)) return true;
    return this.planVaultOnto(out, contact, footprint, slabMin, slabMax, speed);
  }

  /** Evaluates a vault plan at `progress` (0..1). */
  sampleVault(plan: VaultPlan, progress: number, out: ActionPose): void {
    const config = this.config;
    let distance: number;
    let y: number;
    let eye: number;
    if (progress < plan.riseEnd) {
      const t = progress / plan.riseEnd;
      const eased = smoothstep(t);
      distance = plan.riseDistance * t;
      y = plan.startY + (plan.topY - plan.startY) * eased;
      eye = plan.eyeStart + (plan.eyeTop - plan.eyeStart) * eased;
    } else if (progress < plan.crossEnd) {
      const t = (progress - plan.riseEnd) / (plan.crossEnd - plan.riseEnd);
      distance = plan.riseDistance + (plan.crossDistance - plan.riseDistance) * t;
      y = plan.topY;
      eye = plan.eyeTop;
    } else {
      const t = plan.crossEnd < 1 ? Math.min(1, (progress - plan.crossEnd) / (1 - plan.crossEnd)) : 1;
      const eased = smoothstep(t);
      distance = plan.crossDistance + (plan.endDistance - plan.crossDistance) * t;
      if (plan.freeFall) {
        const fallTime = t * plan.fallTime;
        y = plan.topY - 0.5 * config.gravity * fallTime * fallTime;
      } else {
        y = plan.topY + (plan.endY - plan.topY) * eased;
      }
      eye = plan.eyeTop + (plan.eyeEnd - plan.eyeTop) * eased;
    }
    out.x = plan.startX + plan.dirX * distance;
    out.y = y;
    out.z = plan.startZ + plan.dirZ * distance;
    out.eyeHeight = eye;
    // The body tucks so that the head stays where the eye path puts it.
    out.height = clamp(eye + (config.standHeight - config.standEyeHeight), config.slideHeight, config.standHeight);
  }

  /** Over the obstacle: land behind it on the ground, or drop the short way down to a floor behind it. */
  private planVaultOver(
    out: VaultPlan,
    contact: number,
    clearDistance: number,
    slabMin: number,
    speed: number,
  ): boolean {
    const config = this.config;
    const r = config.radius;
    const profile = this.profile;
    let top = profile[0];
    for (let k = 1; k < this.profileLength; k++) top = Math.max(top, profile[k]);
    const topY = top + VAULT_CLEARANCE;
    const landingRun = clamp(speed * VAULT_LANDING_TIME, VAULT_MIN_LANDING_RUN, VAULT_MAX_LANDING_RUN);
    const hit = this.sweep;

    for (let attempt = 0; attempt < 2; attempt++) {
      const endDistance = clearDistance + (attempt === 0 ? landingRun : VAULT_SHORT_LANDING_RUN);
      const endX = out.startX + out.dirX * endDistance;
      const endZ = out.startZ + out.dirZ * endDistance;

      // Look for the floor behind the obstacle with the tucked body, from crossing height down.
      const landed = this.world.sweepBounds(
        endX - r + SKIN,
        topY,
        endZ - r + SKIN,
        endX + r - SKIN,
        topY + config.slideHeight,
        endZ + r - SKIN,
        0,
        -(topY - out.startY + VAULT_FAR_DROP),
        0,
        hit,
      );
      let endY = topY;
      if (landed && hit.collider) {
        endY = hit.collider.maxY;
        // Higher ground there means the obstacle is not really behind us yet.
        if (endY > slabMin) continue;
        if (!this.isFree(endX, endY, endZ, config.standHeight)) continue;
      }

      out.kind = 'over';
      out.riseDistance = Math.max(0, contact - VAULT_FACE_MARGIN);
      out.crossDistance = clearDistance;
      out.endDistance = endDistance;
      out.topY = topY;
      out.endY = endY;
      out.freeFall = !landed;
      if (this.finishVaultPlan(out, speed) && this.vaultHasLanding(out)) return true;
    }
    return false;
  }

  /** Onto the obstacle: for things too deep to cross, or with no room behind them. */
  private planVaultOnto(
    out: VaultPlan,
    contact: number,
    footprint: number,
    slabMin: number,
    slabMax: number,
    speed: number,
  ): boolean {
    const config = this.config;
    const profile = this.profile;

    for (let attempt = 0; attempt < 2; attempt++) {
      // First choice: the whole body past the front edge. Fallback: half of it (narrow tops).
      const landing = contact + (attempt === 0 ? footprint : footprint * 0.5) + VAULT_ONTO_MARGIN;
      const landX = out.startX + out.dirX * landing;
      const landZ = out.startZ + out.dirZ * landing;
      const landTop = this.slabTop(landX, landZ, slabMin, slabMax);
      if (landTop === -Infinity || landTop === Infinity) continue;
      if (!this.isFree(landX, landTop, landZ, config.standHeight)) continue;

      // Whatever is crossed on the way has to be cleared too.
      let pathTop = landTop;
      const crossed = Math.min(this.profileLength - 1, Math.floor((landing - contact) / VAULT_MARCH_STEP + 1e-9));
      for (let k = 0; k <= crossed; k++) pathTop = Math.max(pathTop, profile[k]);
      if (pathTop === Infinity) continue;

      out.kind = 'onto';
      out.riseDistance = Math.max(0, contact - VAULT_FACE_MARGIN);
      out.endDistance = landing;
      // On a flat top the feet settle while still moving; behind a raised lip they come down in place.
      out.crossDistance =
        pathTop === landTop ? Math.max(out.riseDistance, landing - VAULT_SETTLE_RUN) : landing;
      out.topY = pathTop + VAULT_CLEARANCE;
      out.endY = landTop;
      out.freeFall = false;
      if (this.finishVaultPlan(out, speed) && this.vaultHasLanding(out)) return true;
    }
    return false;
  }

  /**
   * True when a planned vault puts the body down somewhere: from where it comes down to where
   * it would stand still with every key let go, the whole of the body has a floor under it no
   * more than `VAULT_MAX_DROP` below the take-off. A vault is offered with a prompt and leaves
   * at a run, so it must never be the thing that carries the player off the building: over the
   * parapet at the edge of a roof there is only the street, its top is a rim narrower than the
   * body, and a box that stands beside it is a ramp over it.
   */
  private vaultHasLanding(plan: VaultPlan): boolean {
    const config = this.config;
    const r = config.radius;
    const speed = plan.exitSpeed;
    const lowest = plan.startY - VAULT_MAX_DROP;
    const hit = this.sweep;
    let distance = plan.endDistance;
    let floor = plan.endY;
    if (plan.freeFall) {
      // The move ends in the air: the fall goes on at the exit speed down to the floor under its end.
      const endX = plan.startX + plan.dirX * distance;
      const endZ = plan.startZ + plan.dirZ * distance;
      const found = this.world.sweepBounds(
        endX - r + SKIN,
        plan.topY,
        endZ - r + SKIN,
        endX + r - SKIN,
        plan.topY + config.slideHeight,
        endZ + r - SKIN,
        0,
        lowest - plan.topY,
        0,
        hit,
      );
      if (!found || !hit.collider) return false;
      floor = hit.collider.maxY;
      distance = plan.crossDistance + speed * Math.sqrt((2 * (plan.topY - floor)) / config.gravity);
    }

    return this.comesToRest(
      plan.startX + plan.dirX * distance,
      plan.startZ + plan.dirZ * distance,
      plan.dirX,
      plan.dirZ,
      floor,
      lowest,
      speed,
    );
  }

  /**
   * Fills in timing and body shape, then validates the path. When the flowing version
   * clips something (a kerb in front of the obstacle, a plinth behind it) a conservative
   * one is tried that rises and comes down on the spot.
   */
  private finishVaultPlan(plan: VaultPlan, speed: number): boolean {
    const config = this.config;
    // Keep the eye where it is in the world if the tucked body allows it; otherwise raise it as little as possible.
    plan.eyeTop = clamp(plan.eyeStart + plan.startY - plan.topY, config.slideEyeHeight, config.standEyeHeight);

    this.timeVault(plan, speed);
    if (this.validateVault(plan)) return true;

    const alreadyConservative = plan.riseDistance === 0 && (plan.freeFall || plan.crossDistance === plan.endDistance);
    if (alreadyConservative) return false;
    plan.riseDistance = 0;
    if (!plan.freeFall) plan.crossDistance = plan.endDistance;
    this.timeVault(plan, speed);
    return this.validateVault(plan);
  }

  private timeVault(plan: VaultPlan, speed: number): void {
    const config = this.config;
    const riseWeight = Math.max(
      plan.riseDistance,
      VAULT_MIN_RISE_RUN + VAULT_RISE_RUN_PER_METER * (plan.topY - plan.startY),
    );
    const crossWeight = plan.crossDistance - plan.riseDistance;
    let fallWeight = plan.endDistance - plan.crossDistance;
    if (!plan.freeFall) {
      fallWeight = Math.max(
        fallWeight,
        VAULT_MIN_SETTLE_RUN + VAULT_SETTLE_RUN_PER_METER * (plan.topY - plan.endY),
      );
    }
    const total = riseWeight + crossWeight + fallWeight;
    plan.riseEnd = riseWeight / total;
    plan.crossEnd = (riseWeight + crossWeight) / total;

    // The move is paced so the player crosses at the speed they arrived with.
    const cruise = Math.max(speed, config.vaultMinExitSpeed);
    plan.duration = clamp(
      total / cruise,
      config.vaultDuration * VAULT_MIN_DURATION_SCALE,
      config.vaultDuration * VAULT_MAX_DURATION_SCALE,
    );
    plan.exitSpeed = cruise;
    plan.fallTime = (1 - plan.crossEnd) * plan.duration;
    if (plan.freeFall) {
      plan.endY = plan.topY - 0.5 * config.gravity * plan.fallTime * plan.fallTime;
      plan.exitVelocityY = -config.gravity * plan.fallTime;
    } else {
      plan.exitVelocityY = 0;
    }

    const endX = plan.startX + plan.dirX * plan.endDistance;
    const endZ = plan.startZ + plan.dirZ * plan.endDistance;
    const canStand = this.isFree(endX, plan.endY, endZ, config.standHeight);
    plan.endHeight = canStand ? config.standHeight : config.slideHeight;
    plan.eyeEnd = canStand ? config.standEyeHeight : config.slideEyeHeight;
  }

  private validateVault(plan: VaultPlan): boolean {
    let from = this.poseA;
    let to = this.poseB;
    this.sampleVault(plan, 0, from);
    for (let phase = 0; phase < 3; phase++) {
      const phaseStart = phase === 0 ? 0 : phase === 1 ? plan.riseEnd : plan.crossEnd;
      const phaseEnd = phase === 0 ? plan.riseEnd : phase === 1 ? plan.crossEnd : 1;
      if (phaseEnd <= phaseStart) continue;
      const samples =
        phase === 1
          ? Math.max(1, Math.ceil((plan.crossDistance - plan.riseDistance) / VAULT_CROSS_SAMPLE_SPACING))
          : VAULT_PHASE_SAMPLES;
      for (let i = 1; i <= samples; i++) {
        this.sampleVault(plan, phaseStart + ((phaseEnd - phaseStart) * i) / samples, to);
        if (!this.segmentFree(from, to)) return false;
        const swap = from;
        from = to;
        to = swap;
      }
    }
    return true;
  }

  /**
   * Highest obstacle top under the body footprint at (x, z) inside the vault slab.
   * -Infinity when the slab is empty there, +Infinity when something too tall (or flagged
   * as not climbable) is in it.
   */
  private slabTop(x: number, z: number, slabMin: number, slabMax: number): number {
    const r = this.config.radius;
    const candidates = this.candidates;
    const count = this.world.collect(
      x - r + SKIN,
      slabMin,
      z - r + SKIN,
      x + r - SKIN,
      slabMax,
      z + r - SKIN,
      candidates,
    );
    let top = -Infinity;
    for (let i = 0; i < count; i++) {
      const collider = candidates[i];
      if (collider.maxY > slabMax + VAULT_HEIGHT_TOLERANCE) return Infinity;
      if ((collider.flags & ColliderFlags.NoLedge) !== 0) return Infinity;
      if (collider.maxY > top) top = collider.maxY;
    }
    return top;
  }

  // -------------------------------------------------------------------- mantle

  /**
   * Plans a mantle onto a ledge in front of the body along an axis direction: a top edge
   * `mantleMinHeight`..`mantleReach` above the feet, within `mantleForwardReach`, with
   * standing room on it and a free path up the wall.
   *
   * @param approachSpeed horizontal speed the ledge was met at: a share of it is kept
   */
  planMantle(
    x: number,
    y: number,
    z: number,
    axisX: number,
    axisZ: number,
    approachSpeed: number,
    out: MantlePlan,
  ): boolean {
    const config = this.config;
    const lateralX = Math.abs(axisZ);
    const lateralZ = Math.abs(axisX);
    const lead = coordAlong(axisX, axisZ, x, z) + config.radius;
    const centre = coordAlong(lateralX, lateralZ, x, z);
    const nearest = lead - MANTLE_FACE_INSET;
    const farthest = lead + config.mantleForwardReach;
    const lowest = y + config.mantleMinHeight;
    const highest = y + config.mantleReach + MANTLE_HEIGHT_TOLERANCE;

    this.setRange(axisX, axisZ, nearest, farthest);
    this.setRange(lateralX, lateralZ, centre - MANTLE_HALF_WIDTH, centre + MANTLE_HALF_WIDTH);
    const candidates = this.candidates;
    const count = this.world.collect(
      this.minX,
      lowest - MANTLE_HEIGHT_TOLERANCE,
      this.minZ,
      this.maxX,
      highest,
      this.maxZ,
      candidates,
    );
    if (count === 0) return false;

    // Try ledges nearest first, and the higher of two that share a face (stacked boxes:
    // only the top one has room on it). `tried*` remembers the previous attempt.
    let triedFace = -Infinity;
    let triedTop = Infinity;
    for (let attempt = 0; attempt < MANTLE_MAX_CANDIDATES; attempt++) {
      let bestFace = Infinity;
      let bestTop = -Infinity;
      for (let i = 0; i < count; i++) {
        const collider = candidates[i];
        if ((collider.flags & ColliderFlags.NoLedge) !== 0) continue;
        const top = collider.maxY;
        if (top < lowest || top > highest) continue;
        const face = nearFace(collider, axisX, axisZ);
        if (face < nearest || face > farthest) continue;
        if (face < triedFace || (face === triedFace && top >= triedTop)) continue;
        if (face < bestFace || (face === bestFace && top > bestTop)) {
          bestFace = face;
          bestTop = top;
        }
      }
      if (bestFace === Infinity) return false;
      triedFace = bestFace;
      triedTop = bestTop;
      // A step of a flight the body is on (or just above) is walked up, never climbed.
      const toFace = bestFace - lead;
      if (this.isRiser(x + axisX * toFace, z + axisZ * toFace, bestTop, y + config.stepHeight)) continue;
      if (this.buildMantle(x, y, z, axisX, axisZ, lead, bestFace, bestTop, approachSpeed, out)) return true;
    }
    return false;
  }

  /** Evaluates a mantle plan at `progress` (0..1). The body stays at standing height. */
  sampleMantle(plan: MantlePlan, progress: number, out: ActionPose): void {
    if (progress < plan.upEnd) {
      out.y = plan.startY + (plan.peakY - plan.startY) * smoothstep(progress / plan.upEnd);
    } else {
      const t = Math.min(1, (progress - plan.upEnd) / (1 - plan.upEnd));
      out.y = plan.peakY + (plan.endY - plan.peakY) * smoothstep(t);
    }

    if (progress < plan.pullEnd) {
      const eased = smoothstep(progress / plan.pullEnd);
      out.x = plan.startX + (plan.hangX - plan.startX) * eased;
      out.z = plan.startZ + (plan.hangZ - plan.startZ) * eased;
    } else if (progress < plan.forwardStart) {
      out.x = plan.hangX;
      out.z = plan.hangZ;
    } else {
      // Accelerating onto the ledge and arriving at the speed the run takes over with, so the
      // move hands over without a pause and without a jolt: a cubic from rest whose slope at
      // the end is `forwardEase`.
      const t = Math.min(1, (progress - plan.forwardStart) / (1 - plan.forwardStart));
      const eased = t * t * (3 - plan.forwardEase + (plan.forwardEase - 2) * t);
      out.x = plan.hangX + (plan.endX - plan.hangX) * eased;
      out.z = plan.hangZ + (plan.endZ - plan.hangZ) * eased;
    }
    out.height = this.config.standHeight;
    out.eyeHeight = this.config.standEyeHeight;
  }

  /**
   * True when a planned mantle leads somewhere: a stride past its end there is a floor (or a
   * wall that stops the body) no further below the ledge than a climb reaches back up.
   * The parapet at the edge of a roof, climbed from the roof side, has only the street behind
   * it. A grab the player did not ask for must not carry them over that. (A climb asked for
   * with the interact key is held to more, see `mantleHasLanding`: its prompt must not be an
   * invitation to step off the building either.)
   */
  mantleHasFooting(plan: MantlePlan): boolean {
    const x = plan.endX + plan.axisX * MANTLE_FOOTING_AHEAD;
    const z = plan.endZ + plan.axisZ * MANTLE_FOOTING_AHEAD;
    return this.world.overlapsBounds(
      x - MANTLE_FOOTING_HALF_WIDTH,
      plan.endY - this.config.mantleReach,
      z - MANTLE_FOOTING_HALF_WIDTH,
      x + MANTLE_FOOTING_HALF_WIDTH,
      plan.endY + this.config.stepHeight,
      z + MANTLE_FOOTING_HALF_WIDTH,
    );
  }

  /**
   * True when a planned climb puts the body down somewhere it can come to rest (see
   * `comesToRest`), on the ledge or on a floor no further below it than a climb reaches back
   * up. Asked of every climb offered with a prompt, for the reason a vault is asked the same.
   */
  mantleHasLanding(plan: MantlePlan): boolean {
    const lowest = plan.endY - this.config.mantleReach;
    return this.comesToRest(plan.endX, plan.endZ, plan.axisX, plan.axisZ, plan.endY, lowest, plan.exitSpeed);
  }

  private buildMantle(
    x: number,
    y: number,
    z: number,
    axisX: number,
    axisZ: number,
    lead: number,
    face: number,
    top: number,
    approachSpeed: number,
    out: MantlePlan,
  ): boolean {
    const config = this.config;
    const r = config.radius;
    const centreAlong = lead - r;
    // Climb where the body is, unless it sits under an overhanging edge: then back off just enough.
    const hangAlong = Math.min(centreAlong, face - r - MANTLE_FACE_GAP);
    const endAlong = face + r + config.mantleInset;

    const endX = x + axisX * (endAlong - centreAlong);
    const endZ = z + axisZ * (endAlong - centreAlong);
    if (!this.isFree(x, y, z, config.standHeight)) return false;
    if (!this.isFree(endX, top, endZ, config.standHeight)) return false;

    const height = top - y;
    out.duration = config.mantleDurationBase + config.mantleDurationPerMeter * height;
    out.height = height;
    out.startX = x;
    out.startY = y;
    out.startZ = z;
    out.hangX = x + axisX * (hangAlong - centreAlong);
    out.hangZ = z + axisZ * (hangAlong - centreAlong);
    out.endX = endX;
    out.endY = top;
    out.endZ = endZ;
    out.peakY = top + MANTLE_LIP_CLEARANCE;
    out.axisX = axisX;
    out.axisZ = axisZ;
    out.wallGap = Math.max(0, face - lead);
    out.exitSpeed = Math.max(config.mantleExitSpeed, config.mantleSpeedKeep * approachSpeed);

    // Share the time between climbing and stepping forward by how far each has to go.
    const forward = endAlong - hangAlong;
    out.upEnd = clamp(height / (height + 1.2 * forward), 0.4, 0.75);
    // Forward motion may begin the moment the feet are above the edge, rounding the corner.
    const earliest = out.upEnd * inverseSmoothstep((height + MANTLE_EDGE_CLEARANCE) / (out.peakY - y));
    // The step ends at the speed the run takes over with: ending faster or slower than that is
    // a jolt in the very frame the player gets the controls back. A step so short that this
    // would be more than the ease can do starts later instead, and so has less time to fill.
    const ease = (out.exitSpeed * (1 - earliest) * out.duration) / forward;
    out.forwardEase = Math.min(ease, MANTLE_MAX_FORWARD_EASE);
    out.forwardStart =
      ease > MANTLE_MAX_FORWARD_EASE
        ? 1 - (MANTLE_MAX_FORWARD_EASE * forward) / (out.exitSpeed * out.duration)
        : earliest;
    out.pullEnd = out.upEnd * 0.3;
    return this.validateMantle(out);
  }

  private validateMantle(plan: MantlePlan): boolean {
    let from = this.poseA;
    let to = this.poseB;
    this.sampleMantle(plan, 0, from);
    for (let phase = 0; phase < 3; phase++) {
      const phaseStart = phase === 0 ? 0 : phase === 1 ? plan.pullEnd : plan.forwardStart;
      const phaseEnd = phase === 0 ? plan.pullEnd : phase === 1 ? plan.forwardStart : 1;
      if (phaseEnd <= phaseStart) continue;
      const samples = phase === 0 ? MANTLE_PULL_SAMPLES : phase === 1 ? MANTLE_UP_SAMPLES : MANTLE_FORWARD_SAMPLES;
      for (let i = 1; i <= samples; i++) {
        this.sampleMantle(plan, phaseStart + ((phaseEnd - phaseStart) * i) / samples, to);
        if (!this.segmentFree(from, to)) return false;
        const swap = from;
        from = to;
        to = swap;
      }
    }
    return true;
  }

  // ------------------------------------------------------------------- helpers

  /**
   * True when a face whose top is at `top` is the riser of a step: a body touching it with
   * its feet centre at (x, z) has a tread under it there from which the top is no more than
   * `stepHeight` up, so the physics walks onto it without help. Stairs are made of these,
   * and neither a vault nor a climb has any business with them.
   *
   * @param treadMax highest tread that counts: one the body can itself get onto from where it is
   */
  private isRiser(x: number, z: number, top: number, treadMax: number): boolean {
    const r = this.config.radius;
    const lowest = top - this.config.stepHeight - SKIN;
    const treads = this.treads;
    const count = this.world.collect(x - r + SKIN, lowest, z - r + SKIN, x + r - SKIN, top, z + r - SKIN, treads);
    for (let i = 0; i < count; i++) {
      const tread = treads[i].maxY;
      if (tread < top && tread <= treadMax) return true;
    }
    return false;
  }

  /**
   * True when a body that a scripted move puts down at (x, z) with its feet on `floor`, moving
   * at `speed` along (dirX, dirZ), has somewhere to come to rest: all the way to where it would
   * stand still with every key let go, the whole of it has something under it no lower than
   * `lowest`. A move the game offers with a prompt must never be what carries the player off
   * the building, and the player's own momentum out of it is part of the move.
   */
  private comesToRest(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    floor: number,
    lowest: number,
    speed: number,
  ): boolean {
    const config = this.config;
    // Friction is relaxed for a moment after touchdown, then brakes in full.
    const graceLoss = Math.min(speed, config.groundDecel * config.landingGraceFriction * config.landingGraceTime);
    const runOut =
      (speed - graceLoss / 2) * config.landingGraceTime + (speed - graceLoss) ** 2 / (2 * config.groundDecel);
    const level = config.stepHeight;
    if (this.runOutSupported(x, z, dirX, dirZ, runOut, floor - level, floor + level)) return true;
    // The level it was put down on ends first (the far side of a box, of a wall top): from
    // there the body flies on, as far down as `lowest`, before the braking even starts.
    const flight = speed * Math.sqrt((2 * (floor - lowest)) / config.gravity);
    if (this.runOutSupported(x, z, dirX, dirZ, runOut + flight, lowest, floor + level)) return true;
    return this.stopsAtWall(x, z, dirX, dirZ, floor, runOut);
  }

  /**
   * The run-out once more, for a body that a wall brings to a stop before the floor ends: the
   * parapet along the side of a roof, met at an angle out of a vault taken across the roof.
   * A wall is anything taller than a step. From where the body meets it the body keeps only its
   * speed along the face, so that is how far it still has to be carried, beside the wall for as
   * long as the wall runs and over open floor after that; a second wall across the first (the
   * corner of the roof) ends the run. Met near its end, where the face does not cover the whole
   * width of the body and a margin either side, the wall may stop the body or let it slip
   * around (a body at a run does that at the end of a parapet beside a gate): then the way the
   * body was going has to hold as well, by the plain rule of `runOutSupported`. And a wall met
   * at once and nearly square is no landing at all (`MIN_WALL_CARRY`).
   */
  private stopsAtWall(x: number, z: number, dirX: number, dirZ: number, floor: number, runOut: number): boolean {
    const config = this.config;
    const r = config.radius;
    const level = config.stepHeight;
    const hit = this.sweep;
    let left = runOut;
    let rests = false;
    for (let walls = 0; walls < 2; walls++) {
      // What stops the body in any stance: taller than a step, lower than the top of a slide.
      const found = this.world.sweepBounds(
        x - r + SKIN,
        floor + level + SKIN,
        z - r + SKIN,
        x + r - SKIN,
        floor + config.slideHeight,
        z + r - SKIN,
        dirX * left,
        0,
        dirZ * left,
        hit,
      );
      const wall = hit.collider;
      if (!found || !wall) {
        // Open floor from here on. (With no wall at all the run-out has been refused already.)
        rests = walls > 0 && this.runOutSupported(x, z, dirX, dirZ, left, floor - level, floor + level);
        break;
      }
      const travelled = hit.fraction * left;
      const contactX = x + dirX * travelled;
      const contactZ = z + dirZ * travelled;
      const facesX = hit.nx !== 0;
      const heading = Math.sign(facesX ? dirZ : dirX);
      const carry = Math.abs(facesX ? dirZ : dirX);
      if (walls === 0 && travelled < 2 * r && carry < MIN_WALL_CARRY) break;
      const slide = (left - travelled) * carry;
      const centre = facesX ? contactZ : contactX;
      const wallFrom = facesX ? wall.minZ : wall.minX;
      const wallTo = facesX ? wall.maxZ : wall.maxX;
      const square =
        wallFrom <= Math.max(centre - r - FOOTING_MARGIN, facesX ? this.wallMinZ : this.wallMinX) &&
        wallTo >= Math.min(centre + r + FOOTING_MARGIN, facesX ? this.wallMaxZ : this.wallMaxX);

      if (facesX) {
        if (hit.nx < 0) this.wallMaxX = contactX + r;
        else this.wallMinX = contactX - r;
        this.wallXFromZ = wallFrom;
        this.wallXToZ = wallTo;
      } else {
        if (hit.nz < 0) this.wallMaxZ = contactZ + r;
        else this.wallMinZ = contactZ - r;
        this.wallZFromX = wallFrom;
        this.wallZToX = wallTo;
      }
      const low = floor - level;
      const high = floor + level;
      if (!this.runOutSupported(x, z, dirX, dirZ, travelled, low, high)) break;
      if (!square && !this.runOutSupported(contactX, contactZ, dirX, dirZ, left - travelled, low, high)) break;
      if (!(slide > 0)) {
        rests = true;
        break;
      }
      x = contactX;
      z = contactZ;
      dirX = facesX ? 0 : heading;
      dirZ = facesX ? heading : 0;
      left = slide;
    }
    this.wallMinX = -Infinity;
    this.wallMaxX = Infinity;
    this.wallMinZ = -Infinity;
    this.wallMaxZ = Infinity;
    return rests;
  }

  /**
   * True when something lies between the two heights under every corner of the body, from
   * (x, z) for `length` metres along (dirX, dirZ). One sample per body width: a gap between two
   * of them is too narrow to fall into. Past the first, the samples are wider than the body,
   * so a rim beside a drop is no footing. A wall on the way is something under the body like
   * any other and does not end the search: a body at a run slips around the end of a parapet,
   * and what lies past it has to hold too. (`stopsAtWall` is where a wall does end it.)
   */
  private runOutSupported(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    length: number,
    lowest: number,
    highest: number,
  ): boolean {
    const r = this.config.radius;
    const samples = Math.ceil(length / (2 * r)) + 1;
    for (let sample = 0; sample < samples; sample++) {
      const along = Math.min(length, sample * 2 * r);
      const reach = sample === 0 ? r : r + FOOTING_MARGIN;
      for (let corner = 0; corner < 4; corner++) {
        const openX = x + dirX * along + (corner < 2 ? -reach : reach);
        const openZ = z + dirZ * along + (corner % 2 === 0 ? -reach : reach);
        // No further to a side than the face of a wall that has stopped the body on that side,
        // for as long as that wall runs: past its end the floor has to be there again.
        const heldX = clamp(openX, this.wallMinX, this.wallMaxX);
        const heldZ = clamp(openZ, this.wallMinZ, this.wallMaxZ);
        const cornerX = heldZ >= this.wallXFromZ && heldZ <= this.wallXToZ ? heldX : openX;
        const cornerZ = heldX >= this.wallZFromX && heldX <= this.wallZToX ? heldZ : openZ;
        const supported = this.world.overlapsBounds(
          cornerX - FOOTING_HALF_WIDTH,
          lowest,
          cornerZ - FOOTING_HALF_WIDTH,
          cornerX + FOOTING_HALF_WIDTH,
          highest,
          cornerZ + FOOTING_HALF_WIDTH,
        );
        if (!supported) return false;
      }
    }
    return true;
  }

  private isFree(x: number, y: number, z: number, height: number): boolean {
    const r = this.config.radius;
    return !this.world.overlapsBounds(x - r + SKIN, y + SKIN, z - r + SKIN, x + r - SKIN, y + height - SKIN, z + r - SKIN);
  }

  /**
   * True when the body can move from one pose to the next. Tests the box that encloses
   * both poses, which is conservative: it can refuse a path that would just fit, but it
   * can never accept one that clips.
   */
  private segmentFree(from: ActionPose, to: ActionPose): boolean {
    const r = this.config.radius;
    return !this.world.overlapsBounds(
      Math.min(from.x, to.x) - r + SKIN,
      Math.min(from.y, to.y) + SKIN,
      Math.min(from.z, to.z) - r + SKIN,
      Math.max(from.x, to.x) + r - SKIN,
      Math.max(from.y + from.height, to.y + to.height) - SKIN,
      Math.max(from.z, to.z) + r - SKIN,
    );
  }

  /** Sets the X or Z range of the query bounds from a range along an axis direction. */
  private setRange(axisX: number, axisZ: number, from: number, to: number): void {
    if (axisX > 0) {
      this.minX = from;
      this.maxX = to;
    } else if (axisX < 0) {
      this.minX = -to;
      this.maxX = -from;
    } else if (axisZ > 0) {
      this.minZ = from;
      this.maxZ = to;
    } else {
      this.minZ = -to;
      this.maxZ = -from;
    }
  }
}
