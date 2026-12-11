import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'

export const PLAYER_RADIUS = 0.36
export const STAND_HEIGHT = 1.8
export const SLIDE_HEIGHT = 0.95
/** Max ledge the player walks over without any explicit parkour move. */
export const STEP_HEIGHT = 0.42

export interface MoveResult {
  hitX: boolean
  hitZ: boolean
  hitCeiling: boolean
  landed: boolean
  /** Impact speed (m/s, positive) at the moment of landing. */
  landSpeed: number
}

/**
 * Swept AABB mover. The player is a box of side 2*PLAYER_RADIUS and the
 * current height, with `position` at the feet (bottom centre).
 *
 * Movement is resolved one axis at a time — Y first, then X, then Z —
 * which gives predictable, non-jittery sliding along walls. Long moves
 * are split into sub-steps no larger than half the player radius so a
 * fast sprint (~12 m/s) can never tunnel through a thin wall.
 */
export class PlayerPhysics {
  position = new THREE.Vector3()
  velocity = new THREE.Vector3()
  height = STAND_HEIGHT
  grounded = false
  /** Y of the surface the player is standing on (valid while grounded). */
  groundY = 0

  constructor(private world: CollisionWorld) {}

  private overlapsAt(x: number, y: number, z: number, height: number): boolean {
    const r = PLAYER_RADIUS
    // A small epsilon keeps the box from catching on perfectly flush seams.
    const e = 1e-3
    return this.world.overlapsAny(
      x - r + e, y + e, z - r + e,
      x + r - e, y + height - e, z + r - e,
    )
  }

  /** True if the player can stand up (or exist) at this spot. */
  fits(x: number, y: number, z: number, height: number): boolean {
    return !this.overlapsAt(x, y, z, height)
  }

  /**
   * Integrate one fixed timestep, resolving collisions.
   * `allowStep` is disabled mid-air so the player can't "stair-step" up
   * the side of a building while falling past it.
   */
  step(dt: number, allowStep: boolean): MoveResult {
    const result: MoveResult = {
      hitX: false, hitZ: false, hitCeiling: false, landed: false, landSpeed: 0,
    }

    const delta = this.velocity.clone().multiplyScalar(dt)
    const maxStep = PLAYER_RADIUS * 0.5
    const dist = Math.max(Math.abs(delta.x), Math.abs(delta.y), Math.abs(delta.z))
    const subSteps = Math.min(16, Math.max(1, Math.ceil(dist / maxStep)))
    const inc = delta.clone().divideScalar(subSteps)

    const wasGrounded = this.grounded
    this.grounded = false

    for (let s = 0; s < subSteps; s++) {
      // ---- Y ----
      if (inc.y !== 0) {
        const ny = this.position.y + inc.y
        if (this.overlapsAt(this.position.x, ny, this.position.z, this.height)) {
          if (inc.y < 0) {
            // Landing: snap to the surface top.
            const top = this.world.floorBelow(
              this.position.x - PLAYER_RADIUS, this.position.z - PLAYER_RADIUS,
              this.position.x + PLAYER_RADIUS, this.position.z + PLAYER_RADIUS,
              this.position.y + 1e-3, this.position.y - ny + 0.6,
            )
            if (top !== null) this.position.y = top
            if (!wasGrounded) {
              result.landed = true
              result.landSpeed = Math.abs(this.velocity.y)
            }
            this.grounded = true
            this.groundY = this.position.y
          } else {
            result.hitCeiling = true
          }
          this.velocity.y = 0
          inc.y = 0
        } else {
          this.position.y = ny
        }
      }

      // ---- X ----
      if (inc.x !== 0) {
        const nx = this.position.x + inc.x
        if (this.overlapsAt(nx, this.position.y, this.position.z, this.height)) {
          let stepped = false
          if (allowStep) {
            // Try to walk up a small lip without losing momentum.
            const upY = this.position.y + STEP_HEIGHT
            if (
              !this.overlapsAt(nx, upY, this.position.z, this.height) &&
              !this.overlapsAt(this.position.x, upY, this.position.z, this.height)
            ) {
              const top = this.world.floorBelow(
                nx - PLAYER_RADIUS, this.position.z - PLAYER_RADIUS,
                nx + PLAYER_RADIUS, this.position.z + PLAYER_RADIUS,
                upY, STEP_HEIGHT + 0.05,
              )
              if (top !== null && top > this.position.y) {
                this.position.y = top
                this.position.x = nx
                this.grounded = true
                this.groundY = top
                stepped = true
              }
            }
          }
          if (!stepped) {
            result.hitX = true
            this.velocity.x = 0
            inc.x = 0
          }
        } else {
          this.position.x = nx
        }
      }

      // ---- Z ----
      if (inc.z !== 0) {
        const nz = this.position.z + inc.z
        if (this.overlapsAt(this.position.x, this.position.y, nz, this.height)) {
          let stepped = false
          if (allowStep) {
            const upY = this.position.y + STEP_HEIGHT
            if (
              !this.overlapsAt(this.position.x, upY, nz, this.height) &&
              !this.overlapsAt(this.position.x, upY, this.position.z, this.height)
            ) {
              const top = this.world.floorBelow(
                this.position.x - PLAYER_RADIUS, nz - PLAYER_RADIUS,
                this.position.x + PLAYER_RADIUS, nz + PLAYER_RADIUS,
                upY, STEP_HEIGHT + 0.05,
              )
              if (top !== null && top > this.position.y) {
                this.position.y = top
                this.position.z = nz
                this.grounded = true
                this.groundY = top
                stepped = true
              }
            }
          }
          if (!stepped) {
            result.hitZ = true
            this.velocity.z = 0
            inc.z = 0
          }
        } else {
          this.position.z = nz
        }
      }
    }

    // Ground probe: stay glued to the floor when running over seams and
    // tiny downward slopes instead of flickering between air and ground.
    if (!this.grounded && this.velocity.y <= 0.01) {
      const probe = wasGrounded ? 0.3 : 0.06
      const top = this.world.floorBelow(
        this.position.x - PLAYER_RADIUS, this.position.z - PLAYER_RADIUS,
        this.position.x + PLAYER_RADIUS, this.position.z + PLAYER_RADIUS,
        this.position.y + 1e-3, probe,
      )
      if (top !== null) {
        if (!wasGrounded && this.position.y - top > 1e-3) {
          result.landed = true
          result.landSpeed = Math.abs(this.velocity.y)
        }
        this.position.y = top
        this.velocity.y = 0
        this.grounded = true
        this.groundY = top
      }
    }

    return result
  }
}
