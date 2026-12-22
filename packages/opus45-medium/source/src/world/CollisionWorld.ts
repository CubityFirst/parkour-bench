import * as THREE from 'three'

export interface CollisionBox {
  min: THREE.Vector3
  max: THREE.Vector3
  isWallRun?: boolean
  wallNormal?: THREE.Vector3
  isVaultable?: boolean
  isLedge?: boolean
  ledgeTop?: number
}

export class CollisionWorld {
  boxes: CollisionBox[] = []

  addBox(min: THREE.Vector3, max: THREE.Vector3, options?: {
    isWallRun?: boolean
    wallNormal?: THREE.Vector3
    isVaultable?: boolean
    isLedge?: boolean
    ledgeTop?: number
  }) {
    this.boxes.push({
      min: min.clone(),
      max: max.clone(),
      ...options
    })
  }

  clear() {
    this.boxes = []
  }

  checkGroundBelow(position: THREE.Vector3, feetY: number): { grounded: boolean; groundY: number } {
    let highestGround = -Infinity
    let grounded = false

    for (const box of this.boxes) {
      if (box.isWallRun) continue

      if (position.x >= box.min.x && position.x <= box.max.x &&
          position.z >= box.min.z && position.z <= box.max.z) {
        if (box.max.y <= feetY + 0.5 && box.max.y >= feetY - 0.5) {
          if (box.max.y > highestGround) {
            highestGround = box.max.y
            grounded = true
          }
        }
      }
    }

    return { grounded, groundY: grounded ? highestGround : feetY }
  }

  checkCeiling(position: THREE.Vector3, headY: number): number | null {
    for (const box of this.boxes) {
      if (box.isWallRun) continue

      if (position.x >= box.min.x && position.x <= box.max.x &&
          position.z >= box.min.z && position.z <= box.max.z) {
        if (box.min.y <= headY && box.min.y >= headY - 1) {
          return box.min.y
        }
      }
    }
    return null
  }

  resolveMovement(
    oldPos: THREE.Vector3,
    newPos: THREE.Vector3,
    velocity: THREE.Vector3,
    radius: number,
    height: number
  ): {
    position: THREE.Vector3
    velocity: THREE.Vector3
    grounded: boolean
    groundY: number
  } {
    const resolved = newPos.clone()
    const resolvedVel = velocity.clone()
    let grounded = false
    let groundY = newPos.y - height / 2

    const feetY = newPos.y - height / 2

    for (const box of this.boxes) {
      if (box.isWallRun) continue

      const inXRange = resolved.x >= box.min.x - radius && resolved.x <= box.max.x + radius
      const inZRange = resolved.z >= box.min.z - radius && resolved.z <= box.max.z + radius

      if (!inXRange || !inZRange) continue

      const oldFeetY = oldPos.y - height / 2
      if (oldFeetY >= box.max.y - 0.1 && feetY < box.max.y + 0.1) {
        if (resolved.x >= box.min.x && resolved.x <= box.max.x &&
            resolved.z >= box.min.z && resolved.z <= box.max.z) {
          resolved.y = box.max.y + height / 2
          if (resolvedVel.y < 0) resolvedVel.y = 0
          grounded = true
          if (box.max.y > groundY) groundY = box.max.y
        }
      }

      const newFeetY = resolved.y - height / 2
      const newHeadY = resolved.y + height / 2

      if (newHeadY > box.min.y && newFeetY < box.max.y) {
        const expandedMinX = box.min.x - radius
        const expandedMaxX = box.max.x + radius
        const expandedMinZ = box.min.z - radius
        const expandedMaxZ = box.max.z + radius

        if (resolved.x > expandedMinX && resolved.x < expandedMaxX &&
            resolved.z > expandedMinZ && resolved.z < expandedMaxZ) {

          const distLeft = resolved.x - expandedMinX
          const distRight = expandedMaxX - resolved.x
          const distFront = resolved.z - expandedMinZ
          const distBack = expandedMaxZ - resolved.z

          const minDist = Math.min(distLeft, distRight, distFront, distBack)

          if (minDist === distLeft) {
            resolved.x = expandedMinX
            if (resolvedVel.x > 0) resolvedVel.x = 0
          } else if (minDist === distRight) {
            resolved.x = expandedMaxX
            if (resolvedVel.x < 0) resolvedVel.x = 0
          } else if (minDist === distFront) {
            resolved.z = expandedMinZ
            if (resolvedVel.z > 0) resolvedVel.z = 0
          } else {
            resolved.z = expandedMaxZ
            if (resolvedVel.z < 0) resolvedVel.z = 0
          }
        }
      }
    }

    return { position: resolved, velocity: resolvedVel, grounded, groundY }
  }

  findWallRun(position: THREE.Vector3, velocity: THREE.Vector3, playerHeight: number): {
    wall: CollisionBox
    side: 'left' | 'right'
  } | null {
    const speed = new THREE.Vector2(velocity.x, velocity.z).length()
    if (speed < 4) return null

    const feetY = position.y - playerHeight / 2
    const headY = position.y + playerHeight / 2

    const moveDir = new THREE.Vector2(velocity.x, velocity.z).normalize()

    for (const box of this.boxes) {
      if (!box.isWallRun || !box.wallNormal) continue

      if (feetY > box.max.y || headY < box.min.y) continue

      const wallNormal2D = new THREE.Vector2(box.wallNormal.x, box.wallNormal.z)
      const dot = moveDir.dot(wallNormal2D)

      if (Math.abs(dot) > 0.7) continue

      const distX = position.x - (box.min.x + box.max.x) / 2
      const distZ = position.z - (box.min.z + box.max.z) / 2

      const wallWidth = Math.max(box.max.x - box.min.x, box.max.z - box.min.z)
      const wallDepth = Math.min(box.max.x - box.min.x, box.max.z - box.min.z)

      let distance: number
      let onWall: boolean

      if (Math.abs(box.wallNormal.x) > 0.5) {
        distance = Math.abs(distX) - wallDepth / 2
        onWall = Math.abs(distZ) < wallWidth / 2
      } else {
        distance = Math.abs(distZ) - wallDepth / 2
        onWall = Math.abs(distX) < wallWidth / 2
      }

      if (distance > 0 && distance < 1.5 && onWall) {
        const cross = moveDir.x * wallNormal2D.y - moveDir.y * wallNormal2D.x
        const side = cross > 0 ? 'right' : 'left'

        return { wall: box, side }
      }
    }

    return null
  }

  findVaultTarget(position: THREE.Vector3, forward: THREE.Vector3, playerHeight: number): CollisionBox | null {
    const feetY = position.y - playerHeight / 2

    for (const box of this.boxes) {
      if (!box.isVaultable) continue

      const vaultHeight = box.max.y - feetY
      if (vaultHeight < 0.3 || vaultHeight > 1.2) continue

      const toBox = new THREE.Vector3(
        (box.min.x + box.max.x) / 2 - position.x,
        0,
        (box.min.z + box.max.z) / 2 - position.z
      )

      const dist = toBox.length()
      if (dist > 2) continue

      toBox.normalize()
      if (forward.dot(toBox) < 0.5) continue

      return box
    }

    return null
  }

  findLedge(position: THREE.Vector3, velocity: THREE.Vector3, playerHeight: number): {
    box: CollisionBox
    ledgeY: number
  } | null {
    const headY = position.y + playerHeight / 2
    const speed = new THREE.Vector2(velocity.x, velocity.z).length()

    if (velocity.y > 0 || speed < 1) return null

    for (const box of this.boxes) {
      if (!box.isLedge || box.ledgeTop === undefined) continue

      const ledgeY = box.ledgeTop

      if (ledgeY > headY - 0.5 && ledgeY < headY + 0.3) {
        const inXRange = position.x >= box.min.x - 0.5 && position.x <= box.max.x + 0.5
        const inZRange = position.z >= box.min.z - 0.5 && position.z <= box.max.z + 0.5

        if (inXRange && inZRange) {
          return { box, ledgeY }
        }
      }
    }

    return null
  }
}
