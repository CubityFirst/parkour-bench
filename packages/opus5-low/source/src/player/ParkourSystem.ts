import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'
import { PLAYER_RADIUS, STAND_HEIGHT } from './PlayerPhysics'

export interface WallHit {
  /** -1 = wall on the player's left, +1 = wall on the right. */
  side: -1 | 1
  /** Outward normal of the wall face, pointing away from the surface. */
  normal: THREE.Vector3
  /** Unit direction along the wall, chosen to match the player's heading. */
  along: THREE.Vector3
  distance: number
}

export interface VaultTarget {
  /** Top surface height of the obstacle. */
  topY: number
  /** World position the player lands on after the vault. */
  landing: THREE.Vector3
}

export interface LedgeTarget {
  topY: number
  landing: THREE.Vector3
}

const WALL_PROBE = PLAYER_RADIUS + 0.9
const _n = new THREE.Vector3()
const _along = new THREE.Vector3()

/**
 * Geometric probes for the parkour moves. Everything here is a pure
 * query against the collision world — state lives in PlayerController.
 */
export class ParkourSystem {
  constructor(private world: CollisionWorld) {}

  /**
   * Look for a runnable wall beside the player. `heading` is the
   * horizontal direction the player is actually travelling, which decides
   * which way along the wall the run goes.
   */
  findWall(
    position: THREE.Vector3,
    heading: THREE.Vector3,
    right: THREE.Vector3,
    excludeNormal: THREE.Vector3 | null,
  ): WallHit | null {
    const y = position.y + STAND_HEIGHT * 0.5
    const yMin = y - 0.3
    const yMax = y + 0.3

    for (const side of [-1, 1] as const) {
      const dx = right.x * side
      const dz = right.z * side
      const hit = this.world.rayHorizontal(
        position.x, position.z, dx, dz, WALL_PROBE, yMin, yMax,
      )
      if (!hit || !hit.box.wallrun) continue

      // rayHorizontal reports the outward face normal, which already points
      // back toward the ray origin — i.e. toward the player.
      _n.set(hit.normalX, 0, hit.normalZ)
      if (_n.lengthSq() < 0.5) continue
      _n.normalize()

      // Don't immediately re-attach to the wall we just jumped off.
      if (excludeNormal && _n.dot(excludeNormal) > 0.85) continue

      // The wall must be tall enough to actually run on.
      if (hit.box.max.y < position.y + 1.4) continue

      // Direction along the wall that best matches where we're going.
      _along.set(-_n.z, 0, _n.x)
      if (_along.dot(heading) < 0) _along.multiplyScalar(-1)
      // Require the player to be moving roughly along the wall, not into it.
      if (_along.dot(heading) < 0.35) continue

      return {
        side,
        normal: _n.clone(),
        along: _along.clone(),
        distance: hit.dist,
      }
    }
    return null
  }

  /** True while the given wall is still beside the player (used to end a run). */
  wallStillThere(position: THREE.Vector3, normal: THREE.Vector3): boolean {
    const y = position.y + STAND_HEIGHT * 0.5
    const hit = this.world.rayHorizontal(
      position.x, position.z, -normal.x, -normal.z,
      WALL_PROBE + 0.2, y - 0.3, y + 0.3,
    )
    return !!hit && !!hit.box.wallrun
  }

  /**
   * Find a waist-high obstacle directly ahead with clear space on top and
   * on the far side. Returns null for anything tall enough to be a wall.
   */
  findVault(position: THREE.Vector3, forward: THREE.Vector3): VaultTarget | null {
    const minTop = position.y + 0.35
    const maxTop = position.y + 1.35
    const hit = this.world.rayHorizontal(
      position.x, position.z, forward.x, forward.z,
      PLAYER_RADIUS + 1.0, position.y + 0.45, position.y + 0.75,
    )
    if (!hit || !hit.box.vault) return null

    const topY = hit.box.max.y
    if (topY < minTop || topY > maxTop) return null

    // Landing spot: just past the far face, along the travel direction.
    const depth = Math.abs(forward.x) > Math.abs(forward.z)
      ? hit.box.max.x - hit.box.min.x
      : hit.box.max.z - hit.box.min.z
    const travel = hit.dist + depth + PLAYER_RADIUS + 0.35
    const lx = position.x + forward.x * travel
    const lz = position.z + forward.z * travel

    // Require headroom over the obstacle and a floor on the far side.
    if (this.world.overlapsAny(
      lx - PLAYER_RADIUS, topY + 0.05, lz - PLAYER_RADIUS,
      lx + PLAYER_RADIUS, topY + STAND_HEIGHT, lz + PLAYER_RADIUS,
    )) return null

    const landY = this.world.floorBelow(
      lx - PLAYER_RADIUS, lz - PLAYER_RADIUS,
      lx + PLAYER_RADIUS, lz + PLAYER_RADIUS,
      topY + 0.1, 3.0,
    )
    if (landY === null) return null

    return { topY, landing: new THREE.Vector3(lx, landY, lz) }
  }

  /**
   * Ledge grab: when airborne near a rooftop edge that's slightly above
   * the feet, find a spot to mantle onto.
   */
  findLedge(position: THREE.Vector3, forward: THREE.Vector3): LedgeTarget | null {
    const hit = this.world.rayHorizontal(
      position.x, position.z, forward.x, forward.z,
      PLAYER_RADIUS + 0.55, position.y + 0.6, position.y + 1.6,
    )
    if (!hit) return null

    const topY = hit.box.max.y
    // Reachable band: chest to just over head height.
    if (topY < position.y + 0.5 || topY > position.y + 2.1) return null

    const travel = hit.dist + PLAYER_RADIUS + 0.45
    const lx = position.x + forward.x * travel
    const lz = position.z + forward.z * travel

    // There must be room to stand up there.
    if (this.world.overlapsAny(
      lx - PLAYER_RADIUS, topY + 0.05, lz - PLAYER_RADIUS,
      lx + PLAYER_RADIUS, topY + STAND_HEIGHT, lz + PLAYER_RADIUS,
    )) return null

    // And the surface directly under the landing spot must be that ledge.
    const landY = this.world.floorBelow(
      lx - PLAYER_RADIUS, lz - PLAYER_RADIUS,
      lx + PLAYER_RADIUS, lz + PLAYER_RADIUS,
      topY + 0.1, 0.5,
    )
    if (landY === null) return null

    return { topY: landY, landing: new THREE.Vector3(lx, landY, lz) }
  }
}
