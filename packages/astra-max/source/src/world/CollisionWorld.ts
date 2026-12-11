/** Physics uses metres. Positive z is distance along the main axis of the route. */
export interface Point {
  x: number
  y: number
  z: number
}

export type Surface = 'roof' | 'beam' | 'vault' | 'wall' | 'solid'

export interface Block {
  x0: number
  x1: number
  y0: number
  y1: number
  z0: number
  z1: number
  kind: Surface
}

export const RADIUS = 0.31
export const STANDING = 1.79
export const TUCKED = 0.89
export const EPS = 0.00001
const CELL = 12

export function overlaps(b: Block, x: number, z: number, radius = RADIUS) {
  return x > b.x0 - radius + EPS && x < b.x1 + radius - EPS &&
    z > b.z0 - radius + EPS && z < b.z1 + radius - EPS
}

export function intersects(b: Block, p: Point, height: number) {
  return overlaps(b, p.x, p.z) && p.y < b.y1 - EPS && p.y + height > b.y0 + EPS
}

export class CollisionWorld {
  // Buckets overlap by 5 m so that a vault query only needs one lookup.
  private cells = new Map<number, Block[]>()
  readonly blocks: Block[] = []

  add(x: number, bottom: number, z: number, w: number, h: number, d: number, kind: Surface = 'solid') {
    const block: Block = {
      x0: x - w / 2, x1: x + w / 2, y0: bottom, y1: bottom + h,
      z0: z - d / 2, z1: z + d / 2, kind,
    }
    this.blocks.push(block)
    for (let i = Math.floor((block.z0 - 5) / CELL); i <= Math.floor((block.z1 + 5) / CELL); i++) {
      if (!this.cells.has(i)) this.cells.set(i, [])
      this.cells.get(i)!.push(block)
    }
    return block
  }

  near(z: number) {
    return this.cells.get(Math.floor(z / CELL)) ?? []
  }

  clear(p: Point, height: number) {
    return !this.near(p.z).some(b => intersects(b, p, height))
  }
}

