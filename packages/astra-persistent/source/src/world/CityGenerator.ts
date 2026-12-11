import { Color, MeshLambertMaterial, Quaternion, type ShaderMaterial, Vector3 } from 'three'
import { Batches } from '../render/Batches'
import { color as C, Materials, randomSequence } from '../render/Materials'
import type { Level } from './Level'

type Footprint = { x: number, z: number, w: number, d: number }
const Y = new Vector3(0, 1, 0)
const BASE = -110
const cityRange = 475
const detailRange = 174

/** Hand-placed silhouettes frame the route. A seeded outer grid fills in the rest of the city. */
export class CityGenerator {
  private rng = randomSequence(741)
  private sites: Footprint[] = []
  private mass = new MeshLambertMaterial({ color: 0xffffff })

  constructor(private batches: Batches, private materials: Materials, private facade: ShaderMaterial, level: Level) {
    this.mass.userData.noShadow = true
    for (const f of level.features) {
      if (f.kind !== 'deck' && f.kind !== 'bridge') continue
      const { x0, x1, z0, z1 } = f.solid
      this.sites.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0 + 34, d: z1 - z0 + 34 })
    }

    // The opening vista, from the service rooftops to the landmark towers.
    this.tower(-40, -42, 22, 21, -6.8, 0)
    this.tower(-41, -72, 23, 23, -6, 2)
    this.tower(-36, -104, 18, 23, 2.5, 3)
    this.tower(43, -54, 27, 24, -5, 2)
    this.tower(41, -91, 24, 27, 6.3, 0)
    this.tower(41, -127, 24, 24, -9.4, 6)
    this.tower(-68, -54, 23, 28, -1, 1)
    this.tower(-70, -100, 26, 24, 6, 0)
    this.tower(-100, -78, 20, 26, 30, 3)
    this.tower(-110, -120, 27, 27, 21, 5)
    this.tower(-54, -148, 24, 22, 44, 1, 1)
    this.tower(-33, -174, 18, 19, 13, 3, 2)
    this.tower(43, -187, 23, 25, 30, 5, 3)
    this.tower(-136, -178, 23, 25, 45, 3, 2)
    this.tower(80, -161, 24, 30, 54, 1, 1)
    this.tower(46, -256, 27, 22, 6, 3)
    this.tower(-40, -271, 27, 29, 5, 0)
    this.tower(8, -357, 33, 24, 11, 3)
    this.tower(190, -311, 26, 25, 20, 0)
    this.tower(286, -334, 26, 26, 58, 1, 2)
    this.tower(174, -383, 23, 25, 13, 2)
    this.tower(89, -482, 34, 24, -8, 6)
    this.tower(182, -534, 37, 31, 8, 0)
    this.tower(178, -696, 25, 30, 27, 3, 1)
    this.tower(81, -713, 30, 25, 23, 1, 1)
    this.tower(132, -810, 27, 29, 68, 5, 2)

    this.crane(-30, -111, 15.4, -0.11, 0.98)
    this.crane(44, -250, 15, -1.05, 0.9)
    this.crane(93, -483, 22, 0.36, 1.15)
    this.crane(181, -534, 28, 2.7, 1.14)

    for (let i = -10; i <= 14; i++) for (let j = -26; j <= 8; j++) {
      const x = i * 40 + this.rng() * 7 - 3.5
      const z = j * 40 + this.rng() * 7 - 3.5
      const w = 17 + 14 * this.rng()
      const d = 17 + 14 * this.rng()
      if (this.sites.some(b => Math.abs(x - b.x) < (b.w + w) / 2 + 3 && Math.abs(z - b.z) < (b.d + d) / 2 + 3)) continue
      const near = Math.min(Math.hypot(x, Math.max(z, -z - 298, 0)),
        Math.hypot(x - 134, Math.max(z + 298, -z - 686, 0)),
        Math.hypot(Math.max(-x, x - 134, 0), z + 298))
      const high = near > 99 && this.rng() < 0.32
      let top = high ? 15 + this.rng() ** 2 * 87 : -42 + this.rng() * 54
      if (near < 79) top = Math.min(top, -8 + (near - 35) * 0.41)
      const style = high ? [1, 3, 5, 1][Math.floor(this.rng() * 4)] : Math.floor(this.rng() * 7)
      const ornament = high && this.rng() > 0.4 ? (this.rng() > 0.5 ? 2 : 1) : 0
      // Distant low-rises are hidden below the near skyline. Reserve their
      // footprints and pane seeds so skipping them never shifts another tower.
      if (near > 145 && !high && top < 2) {
        this.sites.push({ x, z, w, d })
        this.rng()
      } else this.tower(x, z, w, d, top, style, ornament, near < 135)
    }
    this.block(25, BASE - 1, -300, 1370, 2, 1890, 0x839bb3)
  }

  private block(x: number, y: number, z: number, w: number, h: number, d: number, color: number, range = cityRange) {
    this.batches.box(x, y, z, w, h, d, color, this.mass, undefined, range)
  }

  private windows(x: number, z: number, w: number, d: number, top: number, style: number, bottom = BASE) {
    this.batches.box(x, (top + bottom) / 2, z, w, top - bottom, d, new Color(style, this.rng(), 0),
      this.facade, undefined, cityRange)
  }

  private tower(x: number, z: number, w: number, d: number, y: number,
                style: number, crown = 0, detailed = true) {
    this.sites.push({ x, z, w, d })
    this.windows(x, z, w, d, y, style)
    if (crown === 1) {
      // Asymmetric stepped crown with a silver vertical core.
      this.windows(x - w * 0.2, z, w * 0.52, d + 0.65, y + 6.7, 1, y - 18)
      this.windows(x + w * 0.3, z - d * 0.18, w * 0.43, d * 0.68, y + 3.6, 3, y - 19)
      this.windows(x + w * 0.08, z, w * 0.116, d + 0.97, y + 9, 4)
      this.block(x + w * 0.08, y + 13, z, 0.28, 12, 0.28, C.steel)
      for (const i of [-1, 1]) {
        this.block(x + w * 0.496 * i, y - 37, z - d * 0.48, 0.58, 77, d * 0.08, C.ivory)
        this.block(x + w * 0.496 * i, y - 37, z + d * 0.48, 0.58, 77, d * 0.08, C.ivory)
      }
      if (detailed && x === -54) {
        this.block(x - w * 0.21, y + 2.17, z + d / 2 + 0.46, 6, 6.5, 0.26, C.white)
        this.batches.local({ dir: 'north', s: -z, lane: x, y })
          .face(-w * 0.21, 2.18, -d / 2 - 0.61, 4.9, 4.9, this.materials.logo, C.red, 0, 0, 0, cityRange)
      }
    } else if (crown === 2) {
      this.windows(x, z, w * 0.78, d * 0.78, y + 7, 1, y)
      this.windows(x, z, w * 0.49, d * 0.49, y + 11, 3, y + 7)
      this.block(x, y + 17, z, 0.64, 15, 0.64, C.white)
      this.block(x, y + 23, z, 0.32, 11, 0.32, C.red)
    } else if (crown === 3) {
      // Split towers linked by elevated, glazed skybridges.
      for (const i of [-1, 1]) {
        const height = y + 11 - i * 5
        this.windows(x + i * w * 0.33, z, w * 0.34, d, height, 3, y)
        this.block(x + i * w * 0.48, height - 23, z + d / 2, 0.94, 47, 0.6, C.white)
        this.block(x + i * w * 0.33, height + 0.18, z, w * 0.34, 0.4, d, C.ivory)
      }
      this.windows(x, z + d * 0.28, 0.35 * w, d * 0.32, y + 5.3, 1, y + 2.7)
      this.windows(x - 0.56 * w, z - 1.1 * d, w * 0.77, d * 0.72, y * 1.53, 1)
    } else if (detailed) {
      this.block(x, y + 0.11, z, w + 0.42, 0.28, d + 0.42, C.ivory, detailRange)
      this.block(x - w / 6, y + 1.32, z, w * 0.42, 2.46, d * 0.4, C.ivory, detailRange)
    }
    if (!detailed) return
    if (style === 0 || style === 2) {
      for (let i = 0; i < 10; i++) {
        const height = y - 0.49 - i * 3.81
        this.block(x, height, z, w + 0.39, 0.27, d + 0.39, C.white, detailRange)
      }
    }
    if (this.rng() < 0.095 && !crown) {
      const p = this.batches.local({ dir: 'north', s: -z, y, lane: x })
      p.box(w / 2 - 1.5, -5, -d / 2 - 0.11, 2.6, 10, 0.2, C.red, this.mass, 0, 0, 0, cityRange)
      p.face(w / 2 - 1.5, -1.7, -d / 2 - 0.23, 2, 2, this.materials.logo, C.white, 0, 0, 0, cityRange)
    }
    for (let j = -1; j <= 1; j++) {
      this.block(x + w * 0.27, y + 0.97, z + j * 4.2, w * 0.21, 1.61, 3.3, C.zinc, detailRange)
      this.block(x + w * 0.27, y + 1.8, z + j * 4.2, w * 0.21 + 0.18, 0.14, 3.48, C.ivory, detailRange)
      this.block(x + w * 0.27, y + 1.91, z + j * 4.2, 1.75, 0.12, 1.75, C.grey, detailRange)
    }
    if (this.rng() > 0.45) {
      const h = this.rng() * 9 + 4
      this.block(x - 2, y + h / 2, z - 1.7, 0.24, h, 0.24, C.steel)
      this.block(x - 2, y + h, z - 1.7, 0.16, 2.95, 0.16, C.red)
    }
  }

  private crane(x: number, z: number, y: number, angle: number, scale: number) {
    const rot = new Quaternion().setFromAxisAngle(Y, angle)
    const at = (a: number, b: number, c: number) =>
      new Vector3(a, b, c).multiplyScalar(scale).applyQuaternion(rot).add(new Vector3(x, y, z))
    type Cord = [number, number, number]
    const rod = (from: Cord, to: Cord, size: number, tint = C.red) =>
      this.batches.rod(at(...from), at(...to), size * scale, tint, this.mass, 230)
    const block = (i: number, j: number, k: number, w: number, h: number, d: number, tint: number) =>
      this.batches.add(this.batches.cube, this.mass, at(i, j, k), new Vector3(w, h, d).multiplyScalar(scale), rot, tint, 230)
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      rod([a, -40, b], [a, 0, b], 0.22)
      for (let j = -40; j < 0; j += 4) {
        rod([a, j, b], [-a, j + 4, b], 0.1)
        rod([a, j, b], [a, j + 4, -b], 0.1)
      }
    }
    for (const side of [-1, 1]) {
      rod([-10, 0, side * 0.88], [29, 0, side * 0.88], 0.21)
      for (let i = -10; i < 29; i += 3) {
        rod([i, 0, side * 0.88], [i + 1.5, 1.6, 0], 0.10)
        rod([i + 1.5, 1.6, 0], [i + 3, 0, side * 0.88], 0.10)
      }
      rod([side * 1.12, 0, 0], [0, 6.5, 0], 0.21)
      rod([0, 6.5, 0], [side > 0 ? 24 : -10, 0, side * 0.83], 0.06, C.grey)
    }
    rod([-10, 1.6, 0], [29, 1.6, 0], 0.16)
    rod([0, 6.5, 0], [13, 1.6, 0], 0.06, C.grey)
    rod([18.2, 0, 0], [18.2, -8.6, 0], 0.05, C.iron)
    block(18.2, -8.7, 0, 0.54, 1.12, 0.54, C.red)
    block(0, -0.5, 0, 5.2, 0.52, 4.6, C.red)
    block(1.7, 0.6, 1.3, 2.1, 2.18, 1.92, C.ivory)
    block(1.82, 0.67, 1.35, 2.09, 1.28, 2.03, C.iron)
    block(-8.3, -0.45, 0, 3.6, 2.3, 2.4, C.grey)
  }
}
