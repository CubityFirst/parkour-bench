/**
 * ParkourSystem - world queries and path planning for the contextual moves.
 *
 * Nothing in here mutates the player; PlayerController asks questions ("is there a runnable
 * wall beside me?", "can I vault what is in front of me?") and receives either null or a
 * fully validated plan:
 *
 *  - WallContact:   a wall-run surface within reach on one of the four axis-aligned sides.
 *  - Traversal:     a short kinematic path (vault over a low obstacle, mantle onto a ledge)
 *                   whose every sample has been checked against the collision world, so the
 *                   scripted motion can never clip the player through geometry.
 *
 * Because the level is made of axis-aligned boxes, wall normals are always +-X / +-Z.
 */
import * as THREE from 'three';
import { PLAYER } from '../config';
import type { AABB } from '../types';
import { CollisionWorld, type SolidBox } from '../world/CollisionWorld';
import type { PlayerPhysics } from './PlayerPhysics';

export interface WallContact {
  box: SolidBox;
  /** Unit normal pointing from the wall towards the player (axis aligned). */
  nx: number;
  nz: number;
  /** Gap between the hull side and the wall face (m). */
  distance: number;
}

export type TraversalKind = 'vault' | 'mantle';

/** A validated scripted motion of the hull. Evaluate with ParkourSystem.sampleTraversal(). */
export interface Traversal {
  kind: TraversalKind;
  duration: number;
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
  /** Height of the highest point of the path (just above the obstacle). */
  apexY: number;
  /** Normalised time at which the rise is complete / the descent begins. */
  rise: number;
  fall: number;
  /** Normalised time at which horizontal travel begins. */
  moveStart: number;
  /** Blend between linear (0) and smoothstepped (1) horizontal travel. */
  ease: number;
  /** Horizontal velocity handed back to the physics when the move finishes. */
  exitVx: number;
  exitVz: number;
}

interface Blocker {
  box: SolidBox;
  /** Distance along the ray from the hull centre to the entry face. */
  enter: number;
  /** Distance along the ray to the far side of the box. */
  exit: number;
}

const ray = { enter: 0, exit: 0 };

/** 2D slab test of the ray (ox,oz)+t*(dx,dz) against the XZ footprint of a box. */
function rayVsBoxXZ(ox: number, oz: number, dx: number, dz: number, b: AABB): boolean {
  let tMin = -Infinity;
  let tMax = Infinity;
  if (Math.abs(dx) < 1e-6) {
    if (ox <= b.minX || ox >= b.maxX) return false;
  } else {
    let t1 = (b.minX - ox) / dx;
    let t2 = (b.maxX - ox) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }
  if (Math.abs(dz) < 1e-6) {
    if (oz <= b.minZ || oz >= b.maxZ) return false;
  } else {
    let t1 = (b.minZ - oz) / dz;
    let t2 = (b.maxZ - oz) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }
  if (tMin > tMax || tMax < 0) return false;
  ray.enter = tMin;
  ray.exit = tMax;
  return true;
}

/**
 * How far the hull is shrunk when validating a scripted traversal. Small enough that a path can
 * never graze geometry visibly (touching a face counts as clear), large enough to absorb float noise.
 */
const PATH_SHRINK = 0.01;
/** Spacing (m) of the validation samples along a scripted traversal. */
const PATH_STEP = 0.015;

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export class ParkourSystem {
  private readonly region: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  private readonly hits: SolidBox[] = [];
  private readonly footprint: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(private readonly world: CollisionWorld) {}

  /* ------------------------------------------------------------------------ */
  /* Wall running                                                              */
  /* ------------------------------------------------------------------------ */

  /**
   * Finds runnable wall faces within reach of the hull on each of the four sides. A wall only
   * counts if it spans the player's torso (so you cannot run on a curb or above a roof edge).
   */
  findWallContacts(phys: PlayerPhysics, out: WallContact[]): WallContact[] {
    out.length = 0;
    const hw = PLAYER.halfWidth;
    const reach = PLAYER.wallRunReach;
    const x = phys.pos.x;
    const z = phys.pos.z;
    const feet = phys.pos.y;
    const r = this.region;
    r.minY = feet + 0.4;
    r.maxY = feet + 1.3;

    for (let dir = 0; dir < 4; dir++) {
      // dir 0:+X wall, 1:-X wall, 2:+Z wall, 3:-Z wall (relative to the player)
      if (dir < 2) {
        r.minZ = z - hw + 0.05;
        r.maxZ = z + hw - 0.05;
        r.minX = dir === 0 ? x + hw - 0.05 : x - hw - reach;
        r.maxX = dir === 0 ? x + hw + reach : x - hw + 0.05;
      } else {
        r.minX = x - hw + 0.05;
        r.maxX = x + hw - 0.05;
        r.minZ = dir === 2 ? z + hw - 0.05 : z - hw - reach;
        r.maxZ = dir === 2 ? z + hw + reach : z - hw + 0.05;
      }
      const hits = this.world.query(r, this.hits);
      let best: SolidBox | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < hits.length; i++) {
        const b = hits[i];
        if (!b.wallRun) continue;
        if (b.minY > feet + 0.45 || b.maxY < feet + 1.2) continue; // must span the torso
        let dist: number;
        switch (dir) {
          case 0:
            dist = b.minX - (x + hw);
            break;
          case 1:
            dist = x - hw - b.maxX;
            break;
          case 2:
            dist = b.minZ - (z + hw);
            break;
          default:
            dist = z - hw - b.maxZ;
            break;
        }
        if (dist < -0.12 || dist > reach) continue;
        if (dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
      if (best) {
        out.push({
          box: best,
          nx: dir === 0 ? -1 : dir === 1 ? 1 : 0,
          nz: dir === 2 ? -1 : dir === 3 ? 1 : 0,
          distance: Math.max(0, bestDist),
        });
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------------ */
  /* Vault / mantle detection                                                  */
  /* ------------------------------------------------------------------------ */

  /** Nearest solid in front of the hull (knee..head height), using three rays across its width. */
  private firstBlocker(phys: PlayerPhysics, fx: number, fz: number, maxDist: number): Blocker | null {
    const hw = PLAYER.halfWidth;
    const cx = phys.pos.x;
    const cz = phys.pos.z;
    const yLo = phys.pos.y + PLAYER.stepHeight + 0.02;
    const yHi = phys.pos.y + PLAYER.standHeight;

    const r = this.region;
    const ex = cx + fx * maxDist;
    const ez = cz + fz * maxDist;
    r.minX = Math.min(cx, ex) - hw - 0.05;
    r.maxX = Math.max(cx, ex) + hw + 0.05;
    r.minZ = Math.min(cz, ez) - hw - 0.05;
    r.maxZ = Math.max(cz, ez) + hw + 0.05;
    r.minY = yLo;
    r.maxY = yHi;
    const hits = this.world.query(r, this.hits);

    let best: Blocker | null = null;
    const rx = -fz; // lateral axis (perpendicular to forward in XZ)
    const rz = fx;
    for (const off of [0, -0.22, 0.22]) {
      const ox = cx + rx * off;
      const oz = cz + rz * off;
      for (let i = 0; i < hits.length; i++) {
        const b = hits[i];
        if (!rayVsBoxXZ(ox, oz, fx, fz, b)) continue;
        if (ray.enter < -hw || ray.enter > maxDist) continue;
        if (!best || ray.enter < best.enter) best = { box: b, enter: ray.enter, exit: ray.exit };
      }
    }
    return best;
  }

  /**
   * Plans a vault over the low obstacle in front of the player. Returns null when there is no
   * obstacle in the vault height window, it is too thick / tall, or there is no room to pass
   * over it (in which case the caller may fall back to a mantle onto the top).
   */
  findVault(phys: PlayerPhysics, fx: number, fz: number, speed: number): Traversal | null {
    const hw = PLAYER.halfWidth;
    const reach = PLAYER.vaultReach + speed * PLAYER.vaultReachPerSpeed;
    const blocker = this.firstBlocker(phys, fx, fz, reach + hw);
    if (!blocker) return null;

    const feet = phys.pos.y;
    const top = blocker.box.maxY;
    const rel = top - feet;
    if (rel < PLAYER.vaultMinTop || rel > PLAYER.vaultMaxTop) return null;

    // Too thick to hop over: the caller falls back to a mantle onto the top instead.
    if (blocker.exit - blocker.enter > PLAYER.vaultMaxDepth) return null;

    const cx = phys.pos.x;
    const cz = phys.pos.z;
    const face = blocker.enter;

    // The scripted path ends just past the obstacle's far face, still at apex height; gravity
    // then takes over, so the descent and landing are ordinary physics (and always consistent).
    const endD = blocker.exit + hw + 0.1;
    const apexY = top + 0.14;
    if (!phys.fitsAt(cx + fx * endD, apexY, cz + fz * endD, PLAYER.standHeight, PATH_SHRINK)) return null;

    // The hull front must not reach the obstacle face before the rise is complete: if the player
    // is close to the face, hover/rise in place first and only then start travelling forward.
    const rise = 0.4;
    const sf = clamp01(Math.max(0, face - hw - 0.05) / endD);
    const moveStart = clamp01((rise - sf) / (1 - sf));
    const t: Traversal = {
      kind: 'vault',
      duration: PLAYER.vaultDuration,
      sx: cx,
      sy: feet,
      sz: cz,
      ex: cx + fx * endD,
      ey: apexY,
      ez: cz + fz * endD,
      apexY,
      rise,
      fall: 2, // (>= 1: no separate descent - physics takes over at the end)
      moveStart,
      ease: 0, // constant-speed carry keeps the clearance maths exact
      exitVx: 0,
      exitVz: 0,
    };
    const exitSpeed = Math.max(PLAYER.vaultExitSpeed, speed * 0.92);
    t.exitVx = fx * exitSpeed;
    t.exitVz = fz * exitSpeed;
    return this.validate(phys, t) ? t : null;
  }

  /** Plans a mantle (ledge climb) onto the top of the obstacle in front of the player. */
  findMantle(phys: PlayerPhysics, fx: number, fz: number, speed: number): Traversal | null {
    const hw = PLAYER.halfWidth;
    const blocker = this.firstBlocker(phys, fx, fz, PLAYER.mantleReach + hw * 1.5);
    if (!blocker) return null;
    const feet = phys.pos.y;
    const top = blocker.box.maxY;
    const rel = top - feet;
    if (rel < PLAYER.mantleMinTop || rel > PLAYER.mantleMaxTop) return null;
    if (blocker.enter - hw > PLAYER.mantleReach) return null;

    const cx = phys.pos.x;
    const cz = phys.pos.z;
    for (const inset of [0.18, 0.38, 0.6]) {
      const d = blocker.enter + inset + 0.12;
      const px = cx + fx * d;
      const pz = cz + fz * d;
      this.setFootprint(px, pz);
      const gh = this.world.groundHeight(this.footprint, top + 0.02, 0.3);
      if (gh === null || Math.abs(gh - top) > 0.06) continue;
      if (!phys.fitsAt(px, gh, pz, PLAYER.standHeight, PATH_SHRINK)) continue;
      const t: Traversal = {
        kind: 'mantle',
        duration: PLAYER.mantleDuration,
        sx: cx,
        sy: feet,
        sz: cz,
        ex: px,
        ey: gh,
        ez: pz,
        apexY: top + 0.1,
        rise: 0.5, // pull up the face first ...
        fall: 2, // (>= 1: never descends separately, the tail eases down onto the ledge)
        moveStart: 0.42, // ... then shuffle forward onto the top
        ease: 0.5,
        exitVx: fx * Math.max(PLAYER.mantleExitSpeed, speed * 0.45),
        exitVz: fz * Math.max(PLAYER.mantleExitSpeed, speed * 0.45),
      };
      if (this.validate(phys, t)) return t;
    }
    return null;
  }

  /* ------------------------------------------------------------------------ */
  /* Traversal sampling                                                        */
  /* ------------------------------------------------------------------------ */

  /** Writes the hull position at normalised time `u` (0..1) of the traversal into `out`. */
  sampleTraversal(t: Traversal, u: number, out: THREE.Vector3): THREE.Vector3 {
    const uu = clamp01(u);
    const span = 1 - t.moveStart;
    const s = span <= 1e-6 ? 1 : clamp01((uu - t.moveStart) / span);
    const sh = s + (smooth(s) - s) * t.ease;
    out.x = t.sx + (t.ex - t.sx) * sh;
    out.z = t.sz + (t.ez - t.sz) * sh;

    let y: number;
    if (uu < t.rise) {
      const k = uu / t.rise;
      y = t.sy + (t.apexY - t.sy) * (1 - (1 - k) * (1 - k)); // ease-out: fast up, soft arrival
    } else if (t.fall >= 1) {
      // mantle: settle from the apex onto the ledge over the remaining time
      const k = clamp01((uu - t.rise) / (1 - t.rise));
      y = t.apexY + (t.ey - t.apexY) * smooth(k);
    } else if (uu < t.fall) {
      y = t.apexY;
    } else {
      const k = (uu - t.fall) / (1 - t.fall);
      y = t.apexY + (t.ey - t.apexY) * k * k; // ease-in: accelerate downwards like gravity
    }
    out.y = y;
    return out;
  }

  /** Samples the path and makes sure the (standing) hull is free everywhere along it. */
  private validate(phys: PlayerPhysics, t: Traversal): boolean {
    const p = new THREE.Vector3();
    // Sample roughly every PATH_STEP metres of travel (the hull is 0.6 m wide, so this cannot slip
    // past a corner); an invalid path is rejected at its first bad sample, so this stays cheap.
    const length = Math.abs(t.apexY - t.sy) + Math.abs(t.ey - t.apexY) + Math.hypot(t.ex - t.sx, t.ez - t.sz);
    const samples = Math.min(160, Math.max(28, Math.ceil(length / PATH_STEP)));
    for (let i = 0; i <= samples; i++) {
      this.sampleTraversal(t, i / samples, p);
      if (!phys.fitsAt(p.x, p.y, p.z, PLAYER.standHeight, PATH_SHRINK)) return false;
    }
    return true;
  }

  private setFootprint(x: number, z: number): void {
    const f = this.footprint;
    const hw = PLAYER.halfWidth - 0.02;
    f.minX = x - hw;
    f.maxX = x + hw;
    f.minZ = z - hw;
    f.maxZ = z + hw;
    f.minY = 0;
    f.maxY = 0;
  }
}
