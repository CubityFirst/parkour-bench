import * as THREE from 'three'

/**
 * Surface tags let the parkour system ask the world questions like
 * "is this a runnable wall?" or "is this a vaultable ledge?" without
 * needing a separate trigger system.
 */
export interface SurfaceFlags {
  /** Can be wall-run along (tall flat faces). */
  wallrun?: boolean
  /** Can be vaulted over with E (short obstacles). */
  vault?: boolean
  /** Cosmetic only — no collision (set via `addVisualOnly`). */
  noClip?: boolean
}

export interface CollisionBox extends SurfaceFlags {
  min: THREE.Vector3
  max: THREE.Vector3
}

const CELL = 8 // spatial-hash cell size in world units

/**
 * A static world of axis-aligned boxes with a uniform spatial hash for
 * broadphase. Everything the player can touch is a box; this keeps the
 * collision response trivially predictable, which matters far more for
 * movement feel than physical accuracy.
 */
export class CollisionWorld {
  readonly boxes: CollisionBox[] = []
  private grid = new Map<string, number[]>()
  /** Scratch list reused by queries to avoid per-frame allocation. */
  private scratch: number[] = []
  private seen = new Set<number>()

  add(center: THREE.Vector3, size: THREE.Vector3, flags: SurfaceFlags = {}): CollisionBox {
    const half = size.clone().multiplyScalar(0.5)
    const box: CollisionBox = {
      min: center.clone().sub(half),
      max: center.clone().add(half),
      ...flags,
    }
    const index = this.boxes.length
    this.boxes.push(box)
    this.index(box, index)
    return box
  }

  private key(x: number, z: number): string {
    return x + ',' + z
  }

  private index(box: CollisionBox, i: number): void {
    const x0 = Math.floor(box.min.x / CELL)
    const x1 = Math.floor(box.max.x / CELL)
    const z0 = Math.floor(box.min.z / CELL)
    const z1 = Math.floor(box.max.z / CELL)
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = this.key(x, z)
        let cell = this.grid.get(k)
        if (!cell) {
          cell = []
          this.grid.set(k, cell)
        }
        cell.push(i)
      }
    }
  }

  /**
   * Candidate boxes overlapping the given XZ region, de-duplicated.
   * The returned array is reused — copy it if you need to keep it.
   */
  query(minX: number, minZ: number, maxX: number, maxZ: number): number[] {
    const out = this.scratch
    out.length = 0
    this.seen.clear()
    const x0 = Math.floor(minX / CELL)
    const x1 = Math.floor(maxX / CELL)
    const z0 = Math.floor(minZ / CELL)
    const z1 = Math.floor(maxZ / CELL)
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const cell = this.grid.get(this.key(x, z))
        if (!cell) continue
        for (let i = 0; i < cell.length; i++) {
          const idx = cell[i]
          if (this.seen.has(idx)) continue
          this.seen.add(idx)
          out.push(idx)
        }
      }
    }
    return out
  }

  /** True if the given AABB intersects any solid box. */
  overlapsAny(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
  ): boolean {
    const candidates = this.query(minX, minZ, maxX, maxZ)
    for (let i = 0; i < candidates.length; i++) {
      const b = this.boxes[candidates[i]]
      if (
        minX < b.max.x && maxX > b.min.x &&
        minY < b.max.y && maxY > b.min.y &&
        minZ < b.max.z && maxZ > b.min.z
      ) return true
    }
    return false
  }

  /**
   * Highest solid surface strictly below `y` within the XZ footprint.
   * Used for ground snapping and for ledge/landing-space probes.
   */
  floorBelow(
    minX: number, minZ: number, maxX: number, maxZ: number,
    y: number, maxDrop: number,
  ): number | null {
    const candidates = this.query(minX, minZ, maxX, maxZ)
    let best: number | null = null
    const limit = y - maxDrop
    for (let i = 0; i < candidates.length; i++) {
      const b = this.boxes[candidates[i]]
      if (minX >= b.max.x || maxX <= b.min.x) continue
      if (minZ >= b.max.z || maxZ <= b.min.z) continue
      const top = b.max.y
      if (top <= y + 1e-4 && top >= limit && (best === null || top > best)) best = top
    }
    return best
  }

  /**
   * First solid hit along a horizontal ray, up to `maxDist`.
   * Only X/Z directions are used (dy is always 0 for our probes), which
   * keeps this a cheap slab test against the vertical span [yMin, yMax].
   */
  rayHorizontal(
    ox: number, oz: number, dx: number, dz: number,
    maxDist: number, yMin: number, yMax: number,
  ): { dist: number; box: CollisionBox; normalX: number; normalZ: number } | null {
    const ex = ox + dx * maxDist
    const ez = oz + dz * maxDist
    const candidates = this.query(
      Math.min(ox, ex) - 0.5, Math.min(oz, ez) - 0.5,
      Math.max(ox, ex) + 0.5, Math.max(oz, ez) + 0.5,
    )
    let bestDist = maxDist
    let bestBox: CollisionBox | null = null
    let nx = 0
    let nz = 0

    for (let i = 0; i < candidates.length; i++) {
      const b = this.boxes[candidates[i]]
      if (yMax <= b.min.y || yMin >= b.max.y) continue

      // Slab test on X and Z only.
      let tMin = 0
      let tMax = bestDist
      let hitAxis = -1
      let hitSign = 0

      if (Math.abs(dx) > 1e-6) {
        const inv = 1 / dx
        let t0 = (b.min.x - ox) * inv
        let t1 = (b.max.x - ox) * inv
        let sign = -1
        if (t0 > t1) { const t = t0; t0 = t1; t1 = t; sign = 1 }
        if (t0 > tMin) { tMin = t0; hitAxis = 0; hitSign = sign }
        if (t1 < tMax) tMax = t1
      } else if (ox < b.min.x || ox > b.max.x) continue

      if (Math.abs(dz) > 1e-6) {
        const inv = 1 / dz
        let t0 = (b.min.z - oz) * inv
        let t1 = (b.max.z - oz) * inv
        let sign = -1
        if (t0 > t1) { const t = t0; t0 = t1; t1 = t; sign = 1 }
        if (t0 > tMin) { tMin = t0; hitAxis = 1; hitSign = sign }
        if (t1 < tMax) tMax = t1
      } else if (oz < b.min.z || oz > b.max.z) continue

      if (tMax < tMin || tMin < 0 || tMin >= bestDist) continue

      bestDist = tMin
      bestBox = b
      nx = hitAxis === 0 ? hitSign : 0
      nz = hitAxis === 1 ? hitSign : 0
    }

    return bestBox ? { dist: bestDist, box: bestBox, normalX: nx, normalZ: nz } : null
  }
}
