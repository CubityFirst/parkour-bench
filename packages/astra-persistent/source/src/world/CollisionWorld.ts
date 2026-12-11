import { MathUtils } from 'three'

export type Surface = 'roof' | 'bridge' | 'ramp' | 'wall' | 'hurdle' | 'vent' | 'rail' | 'prop'
export type Direction = 'north' | 'east'

export interface Solid {
  x0: number
  y0: number
  z0: number
  x1: number
  y1: number
  z1: number
  kind: Surface
  slope?: Direction
}

export interface Point {
  x: number
  y: number
  z: number
}

export const EPS = 0.00001
const CELL = 14
const key = (x: number, z: number) => x * 65536 + z

export function topAt(box: Solid, x: number, z: number) {
  if (!box.slope) return box.y1
  const t = box.slope === 'north'
    ? (box.z1 - z) / (box.z1 - box.z0)
    : (x - box.x0) / (box.x1 - box.x0)
  return box.y0 + (box.y1 - box.y0) * MathUtils.clamp(t, 0, 1)
}

export function overlaps(box: Solid, x: number, z: number, radius: number) {
  return x + radius > box.x0 + EPS && x - radius < box.x1 - EPS &&
    z + radius > box.z0 + EPS && z - radius < box.z1 - EPS
}

/** Static XZ grid. Only colliders in the player's immediate neighborhood are tested. */
export class CollisionWorld {
  private cells = new Map<number, Solid[]>()
  readonly solids: Solid[] = []

  add(box: Solid) {
    this.solids.push(box)
    for (let x = Math.floor(box.x0 / CELL); x <= Math.floor(box.x1 / CELL); x++) {
      for (let z = Math.floor(box.z0 / CELL); z <= Math.floor(box.z1 / CELL); z++) {
        const id = key(x, z)
        if (!this.cells.has(id)) this.cells.set(id, [])
        this.cells.get(id)!.push(box)
      }
    }
    return box
  }

  box(kind: Surface, x: number, bottom: number, z: number, width: number, height: number, depth: number) {
    return this.add({
      kind, x0: x - width / 2, x1: x + width / 2, y0: bottom, y1: bottom + height,
      z0: z - depth / 2, z1: z + depth / 2,
    })
  }

  // The caller owns the scratch list. It can be reused across all physics steps.
  query(x: number, z: number, range: number, out: Solid[]) {
    out.length = 0
    for (let i = Math.floor((x - range) / CELL); i <= Math.floor((x + range) / CELL); i++) {
      for (let j = Math.floor((z - range) / CELL); j <= Math.floor((z + range) / CELL); j++) {
        const cell = this.cells.get(key(i, j))
        if (!cell) continue
        for (const box of cell) {
          if (overlaps(box, x, z, range) && !out.includes(box)) out.push(box)
        }
      }
    }
    return out
  }
}

export function clearAt(boxes: Solid[], x: number, bottom: number, z: number, radius: number, height: number) {
  for (const box of boxes) {
    if (bottom + height <= box.y0 + EPS || !overlaps(box, x, z, radius)) continue
    if (bottom < topAt(box, x, z) - EPS) return false
  }
  return true
}

export function groundBelow(boxes: Solid[], x: number, z: number, radius: number, maxY: number) {
  let floor = -Infinity
  for (const box of boxes) {
    if (!overlaps(box, x, z, radius)) continue
    const top = topAt(box, x, z)
    if (top <= maxY + EPS && top > floor) floor = top
  }
  return floor
}
