import { CollisionWorld, type Direction, type Point, type Solid, type Surface } from './CollisionWorld'

export const SECTIONS = [
  'Takeoff', 'Skyline', 'Slipstream', 'Wall line', 'Crossover', 'Final sprint',
] as const

/** Distance increases north (-Z), then east (+X), then north again. Lane increases to the right. */
export interface Place {
  dir: Direction
  s: number
  lane: number
  y: number
}

export const position = (p: Place, right = 0, up = 0, ahead = 0): Point =>
  p.dir === 'north'
    ? { x: p.lane + right, y: p.y + up, z: -p.s - ahead }
    : { x: p.s + ahead, y: p.y + up, z: p.lane + right }

export const distance = (dir: Direction, p: Point) => dir === 'north' ? -p.z : p.x
export const lateral = (dir: Direction, p: Point) => dir === 'north' ? p.x : p.z
export const heading = (dir: Direction) => dir === 'north' ? 0 : Math.PI / 2

export type FeatureKind = 'deck' | 'bridge' | 'hurdle' | 'ramp' | 'tunnel' | 'wall' | 'rail' |
  'aircon' | 'plant' | 'pipe' | 'mast' | 'duct' | 'finishPost' | 'turnSign'
export interface Feature extends Place {
  kind: FeatureKind
  w: number
  h: number
  d: number
  solid: Solid
  section: number
}
export type Action = 'sprint' | 'jump' | 'leap' | 'slide' | 'vault' | 'mantle' |
  'wallLeft' | 'wallRight' | 'right' | 'left' | 'finish' | 'bridge'

export interface Cue extends Place {
  action: Action
  range: number
  width: number
}

export interface Checkpoint extends Place {
  section: number
  width: number
}
interface Flag extends Place {
  height: number
  scale: number
  rotation: number
}

const firstLanding = -0.7
const north = (s: number, y = 0, lane = 0): Place => ({ dir: 'north', s, y, lane })
const east = (s: number, y = -1.6, lane = -298): Place => ({ dir: 'east', s, y, lane })

const surface: Record<FeatureKind, Surface> = {
  deck: 'roof', bridge: 'bridge', ramp: 'ramp', hurdle: 'hurdle', tunnel: 'vent', wall: 'wall',
  rail: 'rail', aircon: 'prop', plant: 'prop', pipe: 'prop', mast: 'prop', duct: 'prop',
  finishPost: 'prop', turnSign: 'prop',
}

export class Level {
  readonly world = new CollisionWorld()
  readonly features: Feature[] = []
  readonly checkpoints: Checkpoint[] = []
  readonly cues: Cue[] = []
  readonly flags: Flag[] = []
  readonly finish = north(664, -3.1, 134)

  constructor() {
    this.takeoff()
    this.skyline()
    this.slipstream()
    this.wallLine()
    this.crossover()
    this.finalSprint()
  }

  private add(kind: FeatureKind, p: Place, w: number, h: number, d: number) {
    const { x, y, z } = position(p)
    const solid = this.world.box(surface[kind], x, y, z, p.dir === 'north' ? w : d, h, p.dir === 'north' ? d : w)
    if (kind === 'ramp') solid.slope = p.dir
    this.features.push({ ...p, kind, w, h, d, solid, section: this.checkpoints.at(-1)?.section ?? 0 })
  }

  private roof(start: Place, end: number, width: number) {
    this.add('deck', { ...start, s: (end + start.s) / 2, y: -106 }, width, 106 + start.y, end - start.s)
  }

  private bridge(start: Place, end: number, width: number) {
    const length = end - start.s
    this.add('bridge', { ...start, s: start.s + length / 2, y: start.y - 0.38 }, width, 0.38, length)
    for (const side of [-1, 1]) {
      this.add('rail', { ...start, lane: start.lane + side * (width / 2 - 0.07), s: start.s + length / 2 }, 0.12, 1.04, length)
    }
    this.cue(start, 'bridge', 9)
  }

  private cue(p: Place, action: Action, range: number, width = 8) {
    this.cues.push({ ...p, action, range, width })
    if (action === 'right' || action === 'left') {
      const s = p.s + (action === 'right' ? 7.62 : 1.91)
      this.add('turnSign', { ...p, s, y: p.y + 0.145 }, 5.2, 2.55, 0.16)
    }
  }

  private checkpoint(p: Place, section: number, width = 15) {
    if (section !== 0 && this.checkpoints.at(-1)?.section !== section) {
      for (const side of [-1, 1]) this.flag({ ...p, lane: p.lane + side * (width / 2 - 1.25) }, 3.1)
    }
    this.checkpoints.push({ ...p, section, width })
  }

  private flag(p: Place, height: number, scale = 1, rotation = 0.24) {
    const { x, y, z } = position(p)
    this.world.box('prop', x, y, z, 0.066 * scale, height, 0.066 * scale)
    this.flags.push({ ...p, height, scale, rotation })
  }

  private takeoffPad(p: Place, first = false) {
    const length = first ? 4.45 : 3.8
    this.add('ramp', { ...p, s: p.s - length / 2 }, first ? 4.05 : 3.65, 0.35, length)
    this.cue(p, first ? 'jump' : 'leap', 17)
  }

  private vault(p: Place, width = 5.8) {
    this.add('hurdle', p, width, 1.13, 0.74)
    this.cue(p, 'vault', 12, width)
  }

  private lowDuct(p: Place, width: number) {
    // Tall plant rooms make the underpass the natural route across the whole roof.
    const opening = 6.4
    this.add('tunnel', { ...p, y: p.y + 1.18 }, opening, 2.18, 3.4)
    for (const side of [-1, 1]) {
      const room = (width - opening) / 2
      this.add('plant', { ...p, lane: p.lane + side * (opening + room) / 2 }, room, 3.68, 5.2)
    }
    this.cue(p, 'slide', 15, opening)
  }

  private wallGap(p: Place, gap: number, side: number) {
    this.add('wall', { ...p, s: p.s + gap / 2 - 0.6, y: p.y - 8, lane: p.lane + side * 1.78 }, 1.5, 13.2, gap + 8.6)
    // Keep the entire takeoff strip clear of the leading corner and within wall-run reach.
    const pad = { ...p, lane: p.lane - side * 0.2 }
    this.cue(pad, side === -1 ? 'wallLeft' : 'wallRight', 18, 1.7)
  }

  private takeoff() {
    this.roof(north(-10), 34, 20)
    this.checkpoint(north(0), 0)
    this.cue(north(4), 'sprint', 12)
    this.vault(north(15.5))
    this.add('plant', north(4.5, 0, -7.3), 4.8, 3.75, 12.5)
    this.add('aircon', north(16, 0, -6.4), 3.5, 1.58, 4)
    this.add('aircon', north(15.4, 0, 6), 3, 1.49, 3.6)
    this.add('duct', north(7, 0, 6.3), 1.23, 0.83, 11)
    this.add('rail', north(8.5, 0, 9.84), 0.14, 1.05, 29)
    this.add('rail', north(26, 0, -9.86), 0.14, 1.05, 15.6)
    this.add('plant', north(22.5, 0, -8.24), 3.25, 2.8, 4.5)
    this.add('aircon', north(26.3, 0, 7.7), 3.2, 1.76, 4.2)
    this.add('pipe', north(32.76, 0, 6.5), 6.8, 0.6, 0.47)
    this.add('rail', north(33.83, 0, -6.8), 6.1, 1.04, 0.12)
    this.add('rail', north(33.83, 0, 6.8), 6.1, 1.04, 0.12)
    this.flag(north(33.76, 0, -4.08), 2.45, 0.98, 0.5)
    this.takeoffPad(north(34), true)

    this.roof(north(40.44, firstLanding), 76, 19)
    this.flag(north(40.8, firstLanding, 4.2), 3.12, 1.2)
    this.add('aircon', north(45.8, firstLanding, 6.6), 3.6, 1.64, 4.3)
    this.add('rail', north(47.2, firstLanding, -9.3), 0.14, 1.04, 15)
    this.add('mast', north(31.13, 0, 4.65), 1.58, 8.1, 1.58)
    this.lowDuct(north(58, firstLanding), 19)
    this.add('duct', north(68.7, firstLanding, -6.6), 2, 1.35, 12)
    this.add('plant', north(71.3, firstLanding, 6.7), 5, 3.8, 7.2)
    this.bridge(north(76, firstLanding), 89, 4.5)
  }

  private skyline() {
    this.roof(north(89, firstLanding), 112, 16)
    this.checkpoint(north(94, firstLanding), 1, 16)
    this.add('rail', north(100, firstLanding, 7.8), 0.14, 1.1, 20)
    this.add('plant', north(102.5, firstLanding, -6), 3.8, 4.12, 9.4)
    this.takeoffPad(north(112, firstLanding))
    this.roof(north(119.4, -1.76, 1.8), 145, 15)
    this.add('aircon', north(130, -1.76, 7), 3.4, 1.7, 4)
    this.add('duct', north(132.5, -1.76, -3.9), 2.3, 1.35, 13)
    this.takeoffPad(north(145, -1.76, 2))
    this.roof(north(152.7, -1.43, 3.5), 175, 16)
    this.checkpoint(north(158, -1.43, 3.5), 1, 16)
    this.add('mast', north(161, -1.43, 8.6), 2.4, 12, 2.4)
    this.add('rail', north(164, -1.43, -4.3), 0.14, 1.04, 21)
    this.takeoffPad(north(175, -1.43, 4.4))
    this.roof(north(182.25, -1.0, 5), 208, 17)
    this.add('plant', north(193.5, -1.0, 11.1), 4.6, 3.42, 12)
    this.add('pipe', north(194, -1.0, -2.6), 0.42, 0.6, 21)
    this.takeoffPad(north(208, -1.0, 4))
  }

  private slipstream() {
    this.roof(north(215.8, -1.6, 3), 306, 19)
    this.checkpoint(north(221, -1.6, 3), 2, 19)
    for (const s of [237, 258, 278]) this.lowDuct(north(s, -1.6, 3), 19)
    this.add('duct', north(247.5, -1.6, 10.1), 1.6, 1.1, 14)
    this.add('aircon', north(268.1, -1.6, -2.5), 3.5, 1.58, 4.1)
    this.add('plant', north(295, -1.6, -3.7), 5.4, 4.3, 21)
    this.add('rail', north(305.8, -1.6, 5.4), 13.8, 1.12, 0.14)
    this.cue(north(298, -1.6, 3), 'right', 15, 16)
    this.bridge(east(12.5), 22, 4.6)
  }

  private wallLine() {
    this.roof(east(22), 48, 16)
    this.checkpoint(east(28), 3, 16)
    this.add('plant', east(32.6, -1.6, -303.6), 4.5, 3.78, 13)
    for (const s of [34.5, 39.5, 44.5]) this.add('aircon', east(s, -1.6, -294), 3.2, 1.6, 4.1)
    this.wallGap(east(48), 19, -1)
    this.roof(east(67, -2), 95, 15)
    this.add('rail', east(80, -2, -290.75), 0.12, 1.07, 25.5)
    this.add('aircon', east(79, -2, -303.3), 3.5, 1.56, 4)
    this.vault(east(80, -2))
    this.takeoffPad(east(95, -2))
    this.roof(east(102.5, -1.7), 142, 19)
    this.add('plant', east(139, -1.7, -297.8), 18.6, 4.4, 5.8)
    this.add('aircon', east(118, -1.7, -304.4), 3.7, 1.65, 4.7)
    this.add('mast', east(122, -1.7, -291.7), 2.1, 11, 2.1)
    this.cue(east(134, -1.7), 'left', 18, 17)
    this.bridge(north(307.5, -1.7, 134), 319.5, 4.5)
  }

  private crossover() {
    this.roof(north(319.5, -1.7, 134), 358, 17)
    this.checkpoint(north(326, -1.7, 134), 4, 17)
    this.vault(north(342, -1.7, 134), 7.2)
    this.add('aircon', north(342, -1.7, 128.2), 3.4, 1.7, 4.7)
    this.add('aircon', north(342, -1.7, 139.8), 3.4, 1.7, 4.7)
    this.add('rail', north(331, -1.7, 142.3), 0.14, 1.1, 22)
    this.takeoffPad(north(358, -1.7, 134))
    this.roof(north(365.2, -1.52, 134), 400, 16)
    this.lowDuct(north(382, -1.52, 134), 16)
    this.roof(north(400, 0.56, 134), 429, 16)
    this.cue(north(400, -1.52, 134), 'mantle', 13, 16)
    this.checkpoint(north(408, 0.56, 134), 4, 16)
    this.add('plant', north(414, 0.56, 139.2), 5.3, 4.15, 13.6)
    for (const s of [412.4, 417.6, 422.8]) this.add('aircon', north(s, 0.56, 129.5), 3.8, 1.5, 4.3)
    this.wallGap(north(429, 0.56, 134), 19.3, 1)
    this.roof(north(448.3, 0.04, 134), 483, 18)
    this.vault(north(465, 0.04, 134))
    this.add('duct', north(465, 0.04, 128.4), 3.2, 1.29, 15)
    this.add('rail', north(464, 0.04, 142.8), 0.14, 1.08, 28)
    this.takeoffPad(north(483, 0.04, 134))
  }

  private finalSprint() {
    this.roof(north(490.8, -0.75, 134), 523, 16)
    this.checkpoint(north(498, -0.75, 134), 5, 16)
    this.add('mast', north(507, -0.75, 139.4), 2.4, 13.6, 2.4)
    this.add('aircon', north(509, -0.75, 128.3), 3.4, 1.55, 4.6)
    this.takeoffPad(north(523, -0.75, 133))
    this.roof(north(530.5, -1.4, 131), 555, 15)
    this.add('pipe', north(542, -1.4, 124.55), 0.48, 0.6, 22)
    this.add('plant', north(542, -1.4, 136.5), 3.6, 3.9, 8)
    this.takeoffPad(north(555, -1.4, 130.4))
    this.roof(north(562.5, -1.04, 130), 590, 16)
    this.add('rail', north(577, -1.04, 137.75), 0.14, 1.06, 25)
    this.add('plant', north(580, -1.04, 124.5), 4.7, 4.1, 12)
    this.takeoffPad(north(590, -1.04, 131))
    this.roof(north(597.4, -2.35, 132), 625, 14)
    this.add('aircon', north(609, -2.35, 127.5), 3.5, 1.74, 5)
    this.takeoffPad(north(625, -2.35, 132.65))
    this.roof(north(633, -3.1, 134), 686, 24)
    this.cue(this.finish, 'finish', 29, 24)
    for (const side of [-1, 1]) {
      this.add('finishPost', { ...this.finish, lane: this.finish.lane + side * 6 }, 0.8, 6.7, 1.05)
      this.add('rail', { ...this.finish, lane: this.finish.lane + side * 9.1 }, 5.5, 1.14, 0.15)
      this.add('plant', north(647, -3.1, 134 + side * 9), 5.5, 4.6, 18)
      for (let j = 0; j < 4; j++) this.flag(north(659.5 - j * 5, -3.1, 134 + side * 4.8), 4.2, 1.36, 0.76)
    }
    this.add('plant', north(682, -3.1, 134), 22, 6.8, 7)
  }
}
