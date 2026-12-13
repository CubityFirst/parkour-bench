/**
 * CollisionWorld
 * ---------------
 * The whole level is built out of axis-aligned boxes. That is a deliberate
 * restriction: AABB-vs-AABB resolution is cheap, completely stable, and never
 * produces the jitter / wall-sticking that a general mesh collider would.
 *
 * Everything the movement code needs is expressed in terms of three queries:
 *   - overlap()  : which boxes intersect a given AABB
 *   - moveAxis() : slide a swept AABB along one axis and depenetrate
 *   - raycast()  : a slab-test ray for vault / ledge probes
 *
 * A uniform grid on the XZ plane keeps the broadphase O(1)-ish regardless of
 * how many props the level contains.
 */

/** How a surface behaves for the parkour systems. */
export type SurfaceKind =
  | 'roof'      // walkable rooftop / platform
  | 'wall'      // plain solid wall, not wall-runnable
  | 'wallrun'   // red wall-run surface
  | 'vault'     // low obstacle that can be vaulted / mantled over
  | 'glass'     // solid, visually glass
  | 'prop'      // solid decoration (vents, AC units, railings)

export interface Box {
  minX: number; minY: number; minZ: number
  maxX: number; maxY: number; maxZ: number
  kind: SurfaceKind
  /** Index into the level's mesh list; -1 for pure colliders. */
  id: number
}

export interface AABB {
  minX: number; minY: number; minZ: number
  maxX: number; maxY: number; maxZ: number
}

export interface RayHit {
  distance: number
  box: Box
  /** Axis the ray entered through: 0 = X, 1 = Y, 2 = Z. */
  axis: 0 | 1 | 2
  /** -1 or +1: which side of that axis. */
  sign: number
}

const CELL = 8 // metres per broadphase cell

export class CollisionWorld {
  readonly boxes: Box[] = []
  private grid = new Map<number, number[]>()
  private minCellX = 0
  private minCellZ = 0
  /** Scratch array reused by overlap() to avoid per-frame allocation. */
  private scratch: Box[] = []
  private visitStamp = new Int32Array(0)
  private stamp = 0

  add(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    kind: SurfaceKind,
    id = -1,
  ): Box {
    const box: Box = {
      minX: cx - sx / 2, minY: cy - sy / 2, minZ: cz - sz / 2,
      maxX: cx + sx / 2, maxY: cy + sy / 2, maxZ: cz + sz / 2,
      kind, id,
    }
    this.boxes.push(box)
    return box
  }

  /** Must be called once after all boxes are added. */
  build(): void {
    this.grid.clear()
    this.visitStamp = new Int32Array(this.boxes.length)
    this.stamp = 0
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]
      const x0 = Math.floor(b.minX / CELL), x1 = Math.floor(b.maxX / CELL)
      const z0 = Math.floor(b.minZ / CELL), z1 = Math.floor(b.maxZ / CELL)
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const key = this.key(x, z)
          let cell = this.grid.get(key)
          if (!cell) { cell = []; this.grid.set(key, cell) }
          cell.push(i)
        }
      }
    }
    void this.minCellX; void this.minCellZ
  }

  private key(x: number, z: number): number {
    // Interleave into a single number key; the +4096 bias keeps it positive
    // for the realistic coordinate range of this level (|x|,|z| < 32000 m).
    return (x + 4096) * 8192 + (z + 4096)
  }

  /**
   * All boxes intersecting the given AABB. The returned array is reused —
   * copy it if you need to keep it across calls.
   */
  overlap(a: AABB, out: Box[] = this.scratch): Box[] {
    out.length = 0
    this.stamp++
    const x0 = Math.floor(a.minX / CELL), x1 = Math.floor(a.maxX / CELL)
    const z0 = Math.floor(a.minZ / CELL), z1 = Math.floor(a.maxZ / CELL)
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const cell = this.grid.get(this.key(x, z))
        if (!cell) continue
        for (let n = 0; n < cell.length; n++) {
          const i = cell[n]
          if (this.visitStamp[i] === this.stamp) continue
          this.visitStamp[i] = this.stamp
          const b = this.boxes[i]
          if (
            a.maxX > b.minX && a.minX < b.maxX &&
            a.maxY > b.minY && a.minY < b.maxY &&
            a.maxZ > b.minZ && a.minZ < b.maxZ
          ) out.push(b)
        }
      }
    }
    return out
  }

  /** True if the AABB intersects anything at all. */
  isBlocked(a: AABB): boolean {
    return this.overlap(a, []).length > 0
  }

  /**
   * Move an AABB along a single axis by `delta`, stopping at the first
   * blocking surface. Mutates `a` in place.
   *
   * Returns the box that was hit, or null. The AABB is left flush against the
   * surface with a small skin so the next frame's overlap test does not
   * immediately re-collide.
   */
  moveAxis(a: AABB, axis: 0 | 1 | 2, delta: number): Box | null {
    if (delta === 0) return null
    const SKIN = 1e-3

    // Translate first, then depenetrate: for the box sizes and speeds in this
    // game, combined with the sub-stepping in PlayerPhysics, this is exact.
    if (axis === 0) { a.minX += delta; a.maxX += delta }
    else if (axis === 1) { a.minY += delta; a.maxY += delta }
    else { a.minZ += delta; a.maxZ += delta }

    const hits = this.overlap(a, [])
    if (hits.length === 0) return null

    let best: Box | null = null
    let push = 0 // signed correction, opposing `delta`
    for (const b of hits) {
      let amount: number
      if (axis === 0) amount = delta > 0 ? b.minX - a.maxX : b.maxX - a.minX
      else if (axis === 1) amount = delta > 0 ? b.minY - a.maxY : b.maxY - a.minY
      else amount = delta > 0 ? b.minZ - a.maxZ : b.maxZ - a.minZ
      // `amount` is negative when overlapping (points back the way we came).
      if (delta > 0 ? amount < push : amount > push) { push = amount; best = b }
    }
    if (!best) return null

    const corrected = push + (delta > 0 ? -SKIN : SKIN)
    if (axis === 0) { a.minX += corrected; a.maxX += corrected }
    else if (axis === 1) { a.minY += corrected; a.maxY += corrected }
    else { a.minZ += corrected; a.maxZ += corrected }
    return best
  }

  /**
   * Slab ray/box intersection against the broadphase. `dir` need not be
   * normalised but `maxDist` is measured in units of |dir|.
   */
  raycast(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    maxDist: number,
    filter?: (b: Box) => boolean,
  ): RayHit | null {
    // Build the ray's swept AABB and test the candidates inside it.
    const ex = ox + dx * maxDist, ey = oy + dy * maxDist, ez = oz + dz * maxDist
    const sweep: AABB = {
      minX: Math.min(ox, ex), minY: Math.min(oy, ey), minZ: Math.min(oz, ez),
      maxX: Math.max(ox, ex), maxY: Math.max(oy, ey), maxZ: Math.max(oz, ez),
    }
    const candidates = this.overlap(sweep, [])

    let bestT = maxDist
    let bestHit: RayHit | null = null
    for (const b of candidates) {
      if (filter && !filter(b)) continue
      let tMin = 0, tMax = bestT
      let enterAxis: 0 | 1 | 2 = 0
      let enterSign = 0
      let ok = true

      for (let axis = 0 as 0 | 1 | 2; axis < 3; axis++) {
        const o = axis === 0 ? ox : axis === 1 ? oy : oz
        const d = axis === 0 ? dx : axis === 1 ? dy : dz
        const lo = axis === 0 ? b.minX : axis === 1 ? b.minY : b.minZ
        const hi = axis === 0 ? b.maxX : axis === 1 ? b.maxY : b.maxZ
        if (Math.abs(d) < 1e-9) {
          if (o < lo || o > hi) { ok = false; break }
          continue
        }
        const inv = 1 / d
        let t1 = (lo - o) * inv
        let t2 = (hi - o) * inv
        let sign = -1
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; sign = 1 }
        if (t1 > tMin) { tMin = t1; enterAxis = axis; enterSign = sign }
        if (t2 < tMax) tMax = t2
        if (tMin > tMax) { ok = false; break }
      }
      if (!ok || tMin < 0 || tMin > bestT) continue
      bestT = tMin
      bestHit = { distance: tMin, box: b, axis: enterAxis, sign: enterSign }
    }
    return bestHit
  }
}
