import * as THREE from 'three'

/** Surface tags used by the parkour system to decide what a box affords. */
export const SURF: Record<'NONE' | 'WALLRUN' | 'NO_WALLRUN' | 'NO_CLIMB', number> = {
  NONE: 0,
  /** Marked (red) wall-run surface — purely cosmetic bookkeeping, every wall works. */
  WALLRUN: 1 << 0,
  /** Explicitly refuses wall runs (background scenery, thin railings). */
  NO_WALLRUN: 1 << 1,
  /** Refuses vault/mantle (so you cannot climb out of the slide gauntlet). */
  NO_CLIMB: 1 << 2,
}

export interface CollisionBox {
  id: number
  minX: number
  minY: number
  minZ: number
  maxX: number
  maxY: number
  maxZ: number
  flags: number
}

const CELL = 8

function cellKey(ix: number, iz: number): number {
  // Pack two signed 16-bit cell coordinates into one integer key.
  return ((ix & 0xffff) << 16) | (iz & 0xffff)
}

/**
 * Axis-aligned box soup with a 2D spatial hash over the XZ plane.
 *
 * The whole world is made of boxes, which keeps collision exact, cheap and —
 * most importantly — predictable. Queries are allocation-free on the hot path.
 */
export class CollisionWorld {
  readonly boxes: CollisionBox[] = []
  private grid = new Map<number, number[]>()
  private stamp = new Int32Array(0)
  private stampId = 0
  private built = false

  addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    flags = SURF.NONE,
  ): CollisionBox {
    const box: CollisionBox = {
      id: this.boxes.length,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      flags,
    }
    this.boxes.push(box)
    this.built = false
    return box
  }

  /** Adds a box from centre + full size (the form most props are authored in). */
  addCentered(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    flags = SURF.NONE,
  ): CollisionBox {
    return this.addBox(
      cx - sx / 2,
      cy - sy / 2,
      cz - sz / 2,
      cx + sx / 2,
      cy + sy / 2,
      cz + sz / 2,
      flags,
    )
  }

  /** Builds the broadphase. Must be called once after all boxes are added. */
  build(): void {
    this.grid.clear()
    this.stamp = new Int32Array(this.boxes.length)
    this.stampId = 0
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]
      const x0 = Math.floor(b.minX / CELL)
      const x1 = Math.floor(b.maxX / CELL)
      const z0 = Math.floor(b.minZ / CELL)
      const z1 = Math.floor(b.maxZ / CELL)
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const k = cellKey(ix, iz)
          let bucket = this.grid.get(k)
          if (!bucket) {
            bucket = []
            this.grid.set(k, bucket)
          }
          bucket.push(i)
        }
      }
    }
    this.built = true
  }

  /**
   * Collects every box overlapping the given AABB into `out` (cleared first).
   * Overlap is strict: boxes that merely touch a face are not reported, which
   * is what stops the player from snagging on the floor while moving sideways.
   */
  query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: CollisionBox[],
  ): number {
    out.length = 0
    if (!this.built) this.build()
    const x0 = Math.floor(minX / CELL)
    const x1 = Math.floor(maxX / CELL)
    const z0 = Math.floor(minZ / CELL)
    const z1 = Math.floor(maxZ / CELL)
    const stampId = ++this.stampId
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const bucket = this.grid.get(cellKey(ix, iz))
        if (!bucket) continue
        for (let n = 0; n < bucket.length; n++) {
          const bi = bucket[n]
          if (this.stamp[bi] === stampId) continue
          this.stamp[bi] = stampId
          const b = this.boxes[bi]
          if (b.maxX <= minX || b.minX >= maxX) continue
          if (b.maxY <= minY || b.minY >= maxY) continue
          if (b.maxZ <= minZ || b.minZ >= maxZ) continue
          out.push(b)
        }
      }
    }
    return out.length
  }

  /** True when anything at all overlaps the AABB. */
  overlaps(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): boolean {
    return this.query(minX, minY, minZ, maxX, maxY, maxZ, scratch) > 0
  }

  /**
   * Highest surface under (x, z) strictly between `from` and `from - maxDrop`.
   * Returns `-Infinity` when the column is empty (i.e. a gap between roofs).
   */
  groundBelow(x: number, z: number, from: number, maxDrop: number, halfWidth = 0.05): number {
    const n = this.query(
      x - halfWidth,
      from - maxDrop,
      z - halfWidth,
      x + halfWidth,
      from + 0.001,
      z + halfWidth,
      scratch,
    )
    let best = -Infinity
    for (let i = 0; i < n; i++) {
      const b = scratch[i]
      if (b.maxY <= from + 1e-4 && b.maxY > best) best = b.maxY
    }
    return best
  }

  dispose(): void {
    this.boxes.length = 0
    this.grid.clear()
    this.stamp = new Int32Array(0)
    this.built = false
  }

  /** Debug helper: wireframe of the whole box soup. */
  buildDebugMesh(): THREE.LineSegments {
    const geo = new THREE.BufferGeometry()
    const pos: number[] = []
    const E = [
      [0, 1],
      [1, 3],
      [3, 2],
      [2, 0],
      [4, 5],
      [5, 7],
      [7, 6],
      [6, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ]
    for (const b of this.boxes) {
      const v = [
        [b.minX, b.minY, b.minZ],
        [b.maxX, b.minY, b.minZ],
        [b.minX, b.minY, b.maxZ],
        [b.maxX, b.minY, b.maxZ],
        [b.minX, b.maxY, b.minZ],
        [b.maxX, b.maxY, b.minZ],
        [b.minX, b.maxY, b.maxZ],
        [b.maxX, b.maxY, b.maxZ],
      ]
      for (const [a, c] of E) pos.push(...v[a], ...v[c])
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x00ff88 }))
  }
}

const scratch: CollisionBox[] = []
