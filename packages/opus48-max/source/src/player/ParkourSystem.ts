import * as THREE from 'three';
import { PLAYER, WALLRUN, VAULT, MANTLE } from '../config';
import { CollisionWorld } from '../world/CollisionWorld';
import { Player } from './Player';

export interface WallHit {
  side: number; // -1 wall on left, +1 wall on right
  normal: THREE.Vector3; // points away from the wall (toward open space)
  top: number;
}

export interface VaultPlan {
  end: THREE.Vector3;
  arc: number;
}

export interface MantlePlan {
  end: THREE.Vector3;
}

const _origin = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _spot = new THREE.Vector3();
const _bmin = new THREE.Vector3();
const _bmax = new THREE.Vector3();

/**
 * Detection helpers for wall-running, vaulting and ledge mantling, plus the
 * scripted-motion stepper that drives vault and mantle animations. Detection
 * is kept separate from integration: this class only reads the world and
 * reports opportunities; the controller decides when to act on them.
 */
export class ParkourSystem {
  private scriptArc = 0;
  private scriptExitSpeed = 0;
  private readonly scriptForward = new THREE.Vector3();

  constructor(private world: CollisionWorld) {}

  private isVertical(normalY: number): boolean {
    return Math.abs(normalY) < 0.3;
  }

  /** Look for a wall-runnable surface to the left and right of `moveDir`. */
  detectWall(player: Player, moveDir: THREE.Vector3): WallHit | null {
    const h = player.height;
    _origin.set(
      player.position.x,
      player.position.y + THREE.MathUtils.clamp(h * 0.55, 0.6, 1.15),
      player.position.z,
    );
    const dist = PLAYER.RADIUS + WALLRUN.DETECT_EXTRA;
    // right = moveDir rotated -90° about Y: (-z, 0, x)
    const rightX = -moveDir.z;
    const rightZ = moveDir.x;

    let best: WallHit | null = null;
    let bestDist = Infinity;

    for (const side of [1, -1] as const) {
      _dir.set(rightX * side, 0, rightZ * side);
      const len = _dir.length();
      if (len < 1e-4) continue;
      _dir.multiplyScalar(1 / len);
      const hit = this.world.raycast(_origin, _dir, dist);
      if (!hit) continue;
      if (!this.isVertical(hit.normal.y)) continue;
      if (hit.collider.max.y - player.position.y < WALLRUN.MIN_WALL_HEIGHT) continue;
      if (hit.distance < bestDist) {
        bestDist = hit.distance;
        best = { side, normal: hit.normal.clone(), top: hit.collider.max.y };
      }
    }
    return best;
  }

  /** True if the wall the player is running on is still present. */
  wallStillValid(player: Player): boolean {
    _origin.set(
      player.position.x,
      player.position.y + THREE.MathUtils.clamp(player.height * 0.55, 0.6, 1.15),
      player.position.z,
    );
    // cast toward the wall (opposite the stored normal)
    _dir.copy(player.wallNormal).multiplyScalar(-1);
    const hit = this.world.raycast(_origin, _dir, PLAYER.RADIUS + WALLRUN.DETECT_EXTRA + 0.15);
    return !!hit && this.isVertical(hit.normal.y);
  }

  /** Along-the-wall horizontal direction matching the player's travel. */
  wallForward(player: Player, out: THREE.Vector3): THREE.Vector3 {
    // tangent = normal rotated 90° about Y
    const tx = -player.wallNormal.z;
    const tz = player.wallNormal.x;
    const dot = player.velocity.x * tx + player.velocity.z * tz;
    out.set(tx, 0, tz);
    if (dot < 0) out.multiplyScalar(-1);
    return out.normalize();
  }

  /** Detect a small obstacle directly ahead that can be vaulted. */
  detectVault(player: Player, forward: THREE.Vector3): VaultPlan | null {
    _origin.set(player.position.x, player.position.y + 0.35, player.position.z);
    const hit = this.world.raycast(_origin, forward, PLAYER.RADIUS + VAULT.REACH);
    if (!hit || !this.isVertical(hit.normal.y)) return null;
    const top = hit.collider.max.y;
    const rise = top - player.position.y;
    if (rise < VAULT.MIN_HEIGHT || rise > VAULT.MAX_HEIGHT) return null;

    // obstacle depth along the dominant forward axis
    const c = hit.collider;
    const depth = Math.abs(forward.x) > Math.abs(forward.z)
      ? c.max.x - c.min.x
      : c.max.z - c.min.z;
    if (depth > VAULT.DEPTH_MAX) return null;

    const travel = hit.distance + depth + PLAYER.RADIUS + 0.3;
    _spot.set(
      player.position.x + forward.x * travel,
      0,
      player.position.z + forward.z * travel,
    );
    // land on the floor beyond, falling back to the obstacle top
    const floor = this.world.groundProbe(_spot.x, top + 0.6, _spot.z, PLAYER.RADIUS, 2.0);
    const endY = floor !== null ? floor : top;
    return {
      end: new THREE.Vector3(_spot.x, endY, _spot.z),
      arc: rise + 0.22,
    };
  }

  /** Detect a reachable ledge in front for a mantle / ledge recovery. */
  detectMantle(player: Player, forward: THREE.Vector3): MantlePlan | null {
    _origin.set(
      player.position.x,
      player.position.y + Math.min(player.height * 0.5, 1.0),
      player.position.z,
    );
    const hit = this.world.raycast(_origin, forward, PLAYER.RADIUS + MANTLE.REACH);
    if (!hit || !this.isVertical(hit.normal.y)) return null;
    const top = hit.collider.max.y;
    const rise = top - player.position.y;
    if (rise < MANTLE.MIN_UP || rise > MANTLE.MAX_UP) return null;

    const travel = hit.distance + PLAYER.RADIUS + 0.35;
    _spot.set(
      player.position.x + forward.x * travel,
      top,
      player.position.z + forward.z * travel,
    );
    // must be solid ground to climb onto, and clear space to stand in
    const floor = this.world.groundProbe(_spot.x, top + 0.2, _spot.z, PLAYER.RADIUS, 0.5);
    if (floor === null) return null;
    _bmin.set(_spot.x - PLAYER.RADIUS, floor + 0.05, _spot.z - PLAYER.RADIUS);
    _bmax.set(_spot.x + PLAYER.RADIUS, floor + MANTLE.CLEAR_HEIGHT, _spot.z + PLAYER.RADIUS);
    if (this.world.overlaps(_bmin, _bmax)) return null;

    return { end: new THREE.Vector3(_spot.x, floor, _spot.z) };
  }

  /** Begin a scripted vault. */
  startVault(player: Player, plan: VaultPlan, forward: THREE.Vector3, entrySpeed: number): void {
    player.mode = 'vault';
    player.actionTime = 0;
    player.actionDuration = VAULT.DURATION;
    player.actionStart.copy(player.position);
    player.actionEnd.copy(plan.end);
    player.velocity.set(0, 0, 0);
    this.scriptArc = plan.arc;
    this.scriptExitSpeed = Math.max(entrySpeed, PLAYER.WALK_SPEED);
    this.scriptForward.copy(forward);
  }

  /** Begin a scripted mantle. */
  startMantle(player: Player, plan: MantlePlan, forward: THREE.Vector3): void {
    player.mode = 'mantle';
    player.actionTime = 0;
    player.actionDuration = MANTLE.DURATION;
    player.actionStart.copy(player.position);
    player.actionEnd.copy(plan.end);
    player.velocity.set(0, 0, 0);
    this.scriptArc = 0;
    this.scriptExitSpeed = PLAYER.WALK_SPEED * 0.6;
    this.scriptForward.copy(forward);
  }

  /** Advance a scripted vault/mantle. Returns true when finished. */
  stepScripted(player: Player, dt: number): boolean {
    player.actionTime += dt;
    const t = THREE.MathUtils.clamp(player.actionTime / player.actionDuration, 0, 1);
    player.actionArmReach = Math.sin(Math.PI * t);

    if (player.mode === 'vault') {
      const e = THREE.MathUtils.smoothstep(t, 0, 1);
      player.position.lerpVectors(player.actionStart, player.actionEnd, e);
      player.position.y += Math.sin(Math.PI * t) * this.scriptArc;
    } else {
      // mantle: rise first, then move forward over the ledge (L-shaped path)
      const up = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(t / 0.6, 0, 1), 0, 1);
      const fwd = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((t - 0.25) / 0.75, 0, 1), 0, 1);
      player.position.x = THREE.MathUtils.lerp(player.actionStart.x, player.actionEnd.x, fwd);
      player.position.z = THREE.MathUtils.lerp(player.actionStart.z, player.actionEnd.z, fwd);
      player.position.y = THREE.MathUtils.lerp(player.actionStart.y, player.actionEnd.y, up);
    }

    if (t >= 1) {
      player.position.copy(player.actionEnd);
      const wasVault = player.mode === 'vault';
      player.mode = 'stand';
      player.actionArmReach = 0;
      player.velocity.set(
        this.scriptForward.x * this.scriptExitSpeed,
        0,
        this.scriptForward.z * this.scriptExitSpeed,
      );
      if (wasVault) player.justVaulted = true;
      return true;
    }
    return false;
  }
}
