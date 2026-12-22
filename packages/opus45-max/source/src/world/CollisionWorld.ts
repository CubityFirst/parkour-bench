import * as THREE from 'three'

export interface CollisionBox {
  min: THREE.Vector3
  max: THREE.Vector3
  isWallRunnable?: boolean
  isVaultable?: boolean
  isSlideUnder?: boolean
  wallNormal?: THREE.Vector3
}

export interface CollisionResult {
  grounded: boolean
  groundY: number
  wallContact: THREE.Vector3 | null
  wallNormal: THREE.Vector3 | null
  wallRunnable: boolean
  ceilingContact: boolean
  vaultTarget: CollisionBox | null
  ledgeY: number | null
}

export class CollisionWorld {
  private boxes: CollisionBox[] = []
  private wallRunSurfaces: CollisionBox[] = []
  private vaultables: CollisionBox[] = []

  addBox(min: THREE.Vector3, max: THREE.Vector3, options: Partial<CollisionBox> = {}): CollisionBox {
    const box: CollisionBox = { min: min.clone(), max: max.clone(), ...options }
    this.boxes.push(box)
    if (options.isWallRunnable) {
      this.wallRunSurfaces.push(box)
    }
    if (options.isVaultable) {
      this.vaultables.push(box)
    }
    return box
  }

  clear(): void {
    this.boxes = []
    this.wallRunSurfaces = []
    this.vaultables = []
  }

  checkCollision(
    position: THREE.Vector3,
    radius: number,
    height: number,
    velocity: THREE.Vector3
  ): CollisionResult {
    const result: CollisionResult = {
      grounded: false,
      groundY: -Infinity,
      wallContact: null,
      wallNormal: null,
      wallRunnable: false,
      ceilingContact: false,
      vaultTarget: null,
      ledgeY: null
    }

    const footY = position.y - height / 2
    const headY = position.y + height / 2
    const groundCheckY = footY - 0.1

    for (const box of this.boxes) {
      if (position.x + radius < box.min.x || position.x - radius > box.max.x) continue
      if (position.z + radius < box.min.z || position.z - radius > box.max.z) continue

      if (footY >= box.max.y - 0.3 && groundCheckY <= box.max.y) {
        if (position.x + radius > box.min.x && position.x - radius < box.max.x &&
            position.z + radius > box.min.z && position.z - radius < box.max.z) {
          if (box.max.y > result.groundY) {
            result.groundY = box.max.y
            result.grounded = true
          }
        }
      }

      if (headY > box.min.y && footY < box.max.y) {
        const overlapX = Math.min(position.x + radius - box.min.x, box.max.x - (position.x - radius))
        const overlapZ = Math.min(position.z + radius - box.min.z, box.max.z - (position.z - radius))

        if (overlapX > 0 && overlapZ > 0) {
          if (headY > box.min.y && headY < box.min.y + 0.3 && velocity.y > 0) {
            result.ceilingContact = true
          }

          if (overlapX < overlapZ) {
            const nx = position.x < (box.min.x + box.max.x) / 2 ? -1 : 1
            result.wallContact = new THREE.Vector3(
              nx > 0 ? box.min.x : box.max.x,
              position.y,
              position.z
            )
            result.wallNormal = new THREE.Vector3(nx, 0, 0)
          } else {
            const nz = position.z < (box.min.z + box.max.z) / 2 ? -1 : 1
            result.wallContact = new THREE.Vector3(
              position.x,
              position.y,
              nz > 0 ? box.min.z : box.max.z
            )
            result.wallNormal = new THREE.Vector3(0, 0, nz)
          }
        }
      }
    }

    return result
  }

  checkWallRun(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    radius: number
  ): { surface: CollisionBox; normal: THREE.Vector3; side: 'left' | 'right' } | null {
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z)
    if (speed < 4) return null

    const moveDir = new THREE.Vector3(velocity.x, 0, velocity.z).normalize()
    const checkDist = radius + 0.5

    for (const surface of this.wallRunSurfaces) {
      if (position.y - height / 2 > surface.max.y) continue
      if (position.y + height / 2 < surface.min.y) continue

      let normal: THREE.Vector3 | null = null
      let touching = false

      if (Math.abs(position.x - surface.min.x) < checkDist &&
          position.z > surface.min.z && position.z < surface.max.z) {
        normal = new THREE.Vector3(-1, 0, 0)
        touching = true
      } else if (Math.abs(position.x - surface.max.x) < checkDist &&
                 position.z > surface.min.z && position.z < surface.max.z) {
        normal = new THREE.Vector3(1, 0, 0)
        touching = true
      } else if (Math.abs(position.z - surface.min.z) < checkDist &&
                 position.x > surface.min.x && position.x < surface.max.x) {
        normal = new THREE.Vector3(0, 0, -1)
        touching = true
      } else if (Math.abs(position.z - surface.max.z) < checkDist &&
                 position.x > surface.min.x && position.x < surface.max.x) {
        normal = new THREE.Vector3(0, 0, 1)
        touching = true
      }

      if (touching && normal) {
        const dot = moveDir.dot(normal)
        if (dot > -0.7 && dot < 0.3) {
          const cross = new THREE.Vector3().crossVectors(moveDir, normal)
          const side: 'left' | 'right' = cross.y > 0 ? 'right' : 'left'
          return { surface, normal, side }
        }
      }
    }

    return null
  }

  checkVault(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    height: number,
    radius: number
  ): CollisionBox | null {
    const checkPos = position.clone().add(forward.clone().multiplyScalar(radius + 0.5))
    const footY = position.y - height / 2

    for (const box of this.vaultables) {
      if (checkPos.x > box.min.x && checkPos.x < box.max.x &&
          checkPos.z > box.min.z && checkPos.z < box.max.z) {
        const obstacleHeight = box.max.y - footY
        if (obstacleHeight > 0.3 && obstacleHeight < 1.2) {
          return box
        }
      }
    }
    return null
  }

  checkLedge(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    radius: number
  ): number | null {
    if (velocity.y > 0) return null

    const headY = position.y + height / 2
    const checkDist = radius + 0.4

    for (const box of this.boxes) {
      if (position.x + checkDist < box.min.x || position.x - checkDist > box.max.x) continue
      if (position.z + checkDist < box.min.z || position.z - checkDist > box.max.z) continue

      const ledgeY = box.max.y
      if (headY > ledgeY - 0.5 && headY < ledgeY + 0.3) {
        const onTop = position.x > box.min.x && position.x < box.max.x &&
                      position.z > box.min.z && position.z < box.max.z
        if (!onTop) {
          return ledgeY
        }
      }
    }
    return null
  }

  resolveCollision(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    radius: number,
    height: number
  ): THREE.Vector3 {
    const resolved = position.clone()
    const footY = resolved.y - height / 2
    const headY = resolved.y + height / 2

    for (const box of this.boxes) {
      if (resolved.x + radius < box.min.x || resolved.x - radius > box.max.x) continue
      if (resolved.z + radius < box.min.z || resolved.z - radius > box.max.z) continue
      if (headY < box.min.y || footY > box.max.y) continue

      const inX = resolved.x + radius > box.min.x && resolved.x - radius < box.max.x
      const inZ = resolved.z + radius > box.min.z && resolved.z - radius < box.max.z

      if (inX && inZ) {
        // Player is landing on top of the box - snap to surface
        if (footY <= box.max.y && footY > box.max.y - 0.5 && velocity.y <= 0) {
          resolved.y = box.max.y + height / 2
          continue
        }

        // Player is standing on top of the box - no horizontal push needed
        if (footY >= box.max.y - 0.05) {
          continue
        }

        // Player is inside the box horizontally - push them out
        const pushX1 = box.min.x - radius - resolved.x
        const pushX2 = box.max.x + radius - resolved.x
        const pushZ1 = box.min.z - radius - resolved.z
        const pushZ2 = box.max.z + radius - resolved.z

        const pushX = Math.abs(pushX1) < Math.abs(pushX2) ? pushX1 : pushX2
        const pushZ = Math.abs(pushZ1) < Math.abs(pushZ2) ? pushZ1 : pushZ2

        if (Math.abs(pushX) < Math.abs(pushZ)) {
          resolved.x += pushX
        } else {
          resolved.z += pushZ
        }
      }
    }

    return resolved
  }
}
