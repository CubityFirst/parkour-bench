import { CollisionWorld, type Point } from './CollisionWorld'

export interface Roof {
  x: number
  y: number
  from: number
  to: number
  w: number
}

export type FixtureType = 'hurdle' | 'duct' | 'wall' | 'ac' | 'hut' | 'rail' | 'mast' | 'pipes' | 'goal'
export interface Fixture extends Point {
  type: FixtureType
  w: number
  h: number
  d: number
  side: number
}
export interface Crossing extends Point { w: number; d: number; side: number }
export interface Marker extends Point { index: number; side: number }
export interface Jump extends Point { gap: number; side: number }
export interface Sector extends Point { name: string }
export const sectors: Sector[] = [
  { name: 'First light', x: 0, y: 0, z: 0 },
  { name: 'Sky gardens', x: 0, y: -0.55, z: 77 },
  { name: 'Air exchange', x: 35, y: 0.35, z: 186 },
  { name: 'The cut', x: 35, y: 0.15, z: 287 },
  { name: 'Switchyard', x: 7, y: -0.8, z: 379 },
  { name: 'Home straight', x: 7, y: -2, z: 539 },
]
export const finish = { x: 0, z: 679, y: -3.55 }

export class Course {
  readonly collision = new CollisionWorld()
  readonly roofs: Roof[] = []
  readonly fixtures: Fixture[] = []
  readonly bridges: Crossing[] = []
  readonly jumps: Jump[] = []
  readonly markers: Marker[] = []

  constructor() {
    // First light. All dimensions are in metres, heights relative to the start.
    this.roof(0, -12, 16, 22, 0)
    this.jump(0, 16, 0, 3.8)
    this.roof(0, 19.8, 63, 19, -0.55)
    this.hurdle(0, 32, -0.55)
    this.duct(0, 47, -0.55, 18.9)
    this.bridge(0, 63, 74, -0.55)

    this.roof(0, 74, 97, 17, -0.55)
    this.jump(0, 97, -0.55, 6.4)
    this.roof(1, 103.4, 126, 16, 0.2)
    this.jump(1.4, 126, 0.2, 7)
    this.roof(3, 133, 155, 15, -0.35)
    this.jump(3.5, 155, -0.35, 6)
    this.roof(6, 161, 190, 17, 0.35)
    this.turn(6, 35, 182, 0.35)

    this.roof(35, 174, 236, 17, 0.35)
    this.duct(35, 202, 0.35, 16.9)
    this.duct(35, 221, 0.35, 16.9)
    this.jump(35, 236, 0.35, 6.3)
    this.roof(35, 242.3, 271.5, 17, 0.15)
    this.duct(35, 256, 0.15, 16.9)
    this.bridge(35, 271.5, 283.5, 0.15)

    this.roof(35, 283.5, 310, 16, 0.15)
    this.jump(35, 310, 0.15, 16.8, -1)
    this.roof(35, 326.8, 352, 17, -0.6)
    this.jump(35, 352, -0.6, 6.2)
    this.roof(35, 358.2, 382.5, 17, -0.8)
    this.turn(35, 7, 374.5, -0.8)

    this.roof(7, 366.5, 403, 17, -0.8)
    this.hurdle(7, 391, -0.8)
    this.jump(7, 403, -0.8, 6.6)
    this.roof(7, 409.6, 441.4, 17, -0.3)
    this.duct(7, 422, -0.3, 16.9)
    this.jump(7, 441.4, -0.3, 17.8, 1)
    this.roof(7, 459.2, 490, 17, -1.4)
    this.hurdle(7, 473, -1.4)
    this.jump(7, 490, -1.4, 7.2)
    this.roof(7, 497.2, 524, 17, -2)
    this.duct(7, 509, -2, 16.9)
    this.bridge(7, 524, 536, -2)

    this.roof(7, 536, 563, 16, -2)
    this.jump(7, 563, -2, 6.8)
    this.roof(5, 569.8, 591.8, 15, -1.1)
    this.jump(5, 591.8, -1.1, 7.4)
    this.roof(2.5, 599.2, 622.5, 14, -2.3)
    this.jump(2.5, 622.5, -2.3, 6.5)
    this.roof(0, 629, 652.5, 16, -2.1)
    this.jump(0, 652.5, -2.1, 7.5)
    this.roof(0, 660, 695, 23, -3.55)
    this.fixture('goal', finish.x, finish.y, finish.z, 9.5, 5, 1, 0)
    for (const side of [-1, 1]) this.collision.add(4.5 * side, finish.y, finish.z, 0.5, 5, 1)
    this.collision.add(0, finish.y + 4, finish.z, 9.5, 1, 1)
    sectors.forEach((sector, index) => {
      const side = index === 2 ? -1 : 1
      const x = sector.x + side * (index ? 4.4 : 4)
      const z = sector.z + (index ? .16 : 9)
      this.collision.add(x, sector.y, z, 1.1, 2.23, .16)
      this.markers.push({ x, z, y: sector.y, index, side })
    })
    this.decorate()
  }

  private roof(x: number, from: number, to: number, w: number, y: number) {
    this.roofs.push({ x, y, from, to, w })
    this.collision.add(x, -78, (from + to) / 2, w, 78 + y, to - from, 'roof')
  }

  private jump(x: number, z: number, y: number, gap: number, side = 0) {
    this.jumps.push({ x, y, z, gap, side })
    if (side) {
      const wallX = x + side * 1.16
      this.fixture('wall', wallX, y - 8, z + gap * 0.5 - 2, 1, 13, gap + 8, side)
    }
  }

  private bridge(x: number, from: number, to: number, y: number) {
    this.crossing(x, (from + to) * 0.5, y, 4.6, to - from, 0)
  }

  private turn(from: number, to: number, z: number, y: number) {
    this.crossing((from + to) / 2, z, y, Math.abs(from - to) - 17, 5.9, Math.sign(to - from))
    this.collision.add(from, y + .18, z + 7.63, 6.7, 2.58, .23)
    this.collision.add(to + Math.sign(to - from) * 8.13, y + .18, z, .23, 2.58, 6.7)
    this.fixture('rail', from, y, z + 7.83, 16.9, 1.1, 0.14, 0)
    this.fixture('rail', to + Math.sign(to - from) * 8.3, y, z, 0.14, 1.1, 15.8, Math.sign(to - from))
  }

  private crossing(x: number, z: number, y: number, w: number, d: number, side: number) {
    this.bridges.push({ x, y, z, w, d, side })
    this.collision.add(x, y - 0.44, z, w, 0.44, d, 'roof')
    for (const s of [-1, 1]) {
      if (side) this.fixture('rail', x, y, z + (d / 2 - 0.06) * s, w, 1.05, 0.12, 0)
      else this.fixture('rail', x + (w / 2 - 0.06) * s, y, z, 0.12, 1.05, d, s)
    }
  }

  private hurdle(x: number, z: number, y: number) {
    this.fixture('hurdle', x, y, z, 9.6, 1.18, 0.8, 0)
  }

  private duct(x: number, z: number, y: number, w: number) {
    this.fixture('duct', x, y + 1.16, z, w, 1.9, 3.15, 0)
    for (const side of [-1, 1]) {
      this.fixture('ac', x + (w / 4 + 1.62) * side, y, z, w / 2 - 3.24, 1.16, 3.15, side)
    }
  }

  private fixture(type: FixtureType, x: number, y: number, z: number, w: number, h: number, d: number, side: number) {
    this.fixtures.push({ type, x, y, z, w, h, d, side })
    if (type !== 'goal') {
      this.collision.add(x, y, z, w, h, d, type === 'wall' ? 'wall' : type === 'duct' ? 'beam'
        : type === 'hurdle' || type === 'ac' ? 'vault' : 'solid')
    }
  }

  private decorate() {
    // Clear lines of travel across the connectors and through each landing zone.
    this.roofs.forEach(({ x, y, w, from, to }, i) => {
      const side = i % 2 === 0 ? 1 : -1
      const turn = this.bridges.find(b => b.side && b.z > from && b.z < to)
      const a = turn && turn.z - from < 10 ? from + 17 : from
      const b = turn && to - turn.z < 10 ? to - 16 : to
      if (b - a < 7) return
      for (const s of [-1, 1]) {
        this.fixture('rail', x + (w / 2 - 0.14) * s, y, (a + b) / 2 - 0.35, 0.12, 1.04, b - a - 2.8, s)
      }
      if (i === 0) {
        this.fixture('hut', -7.65, y, 5.4, 4.9, 4.15, 9.2, -1)
        this.fixture('pipes', -4.7, y, 4.5, 0.98, 0.53, 11.5, -1)
        this.fixture('ac', 6.5, y, 5.8, 3.8, 1.8, 4.8, 1)
        this.fixture('ac', 6.5, y, -0.1, 3.8, 1.8, 4.8, 1)
        this.fixture('mast', 8.9, y, 12.6, 1.35, 12.2, 1.35, 1)
        this.fixture('rail', -7.2, y, 15.7, 7.6, 1.04, 0.12, 0)
        this.fixture('rail', 7.2, y, 15.7, 7.6, 1.04, 0.12, 0)
        this.fixture('hut', 1.8, y, -9.8, 15, 5, 4, 1)
        return
      }
      if (b - a >= 19) {
        this.fixture('hut', x + (w / 2 - 2.37) * side, y, a + 7.25, 3.8, 3.85, 6.1, side)
        this.fixture('pipes', x + (w / 2 - 4.57) * side, y, a + 7.25, 0.7, 0.55, 6.6, side)
      }
      if (b - a >= 11) {
        this.fixture('ac', x - (w / 2 - 2.32) * side, y, a + 5, 3.5, 1.63, 4.3, -side)
      }
      if (b - a > 22 && i % 3 === 1) {
        this.fixture('mast', x - (w / 2 - 1.5) * side, y, b - 4.2, 1.3, 10.5, 1.3, -side)
      }
    })
  }
}

