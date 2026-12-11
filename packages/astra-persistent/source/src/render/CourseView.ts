import { Color, type ShaderMaterial } from 'three'
import { type Cue, type Feature, Level } from '../world/Level'
import { Batches, type Local } from './Batches'
import { Materials, color as C } from './Materials'
import { Flags } from './Flags'

const HALF_PI = Math.PI / 2
const sides = [-1, 1]

export class CourseView {
  private deckID = 0

  constructor(
    private batches: Batches, private materials: Materials, flags: Flags, private facade: ShaderMaterial, level: Level,
  ) {
    for (const f of level.features) this.build(f)
    for (const cue of level.cues) this.mark(cue)
    for (const f of level.flags) flags.mount(batches.local(f), 0, 0, f.height, f.scale, f.rotation)
    for (const [i, cp] of level.checkpoints.entries()) {
      if (i && cp.section === level.checkpoints[i - 1].section) continue
      const p = batches.local(cp)
      const n = materials.number('0' + (cp.section + 1))
      p.floor(-2.01, 0.016, 3.2, 1.23, 1.66, n, C.grey)
      p.floor(0, 0.015, 3.42, 1.4, 1.65, materials.arrow, C.red)
      if (i === 0) continue
      p.box(0, 0.007, 0, cp.width - 1.8, 0.014, 0.12, C.red)
    }
  }

  private shadow(p: Local, width: number, depth: number, x = 0, z = 0) {
    p.floor(x, 0.009, z, width * 1.45 + 0.5, depth * 1.45 + 0.5, this.materials.shadow)
  }

  private build(f: Feature) {
    const { w, h, d, kind } = f
    const p = this.batches.local(f)
    const m = this.materials
    switch (kind) {
      case 'deck': {
        const roof = this.batches.local({ ...f, y: f.y + h })
        const style = [0, 2, 3, 0, 1, 6][this.deckID++ % 6]
        roof.box(0, -h / 2 - 0.3, 0, w - 0.2, h - 0.6, d - 0.2,
          new Color(style, 0.35, 0), this.facade, 0, 0, 0, 400)
        roof.box(0, -0.37, 0, w, 0.68, d, C.ivory)
        roof.box(0, -0.73, 0, w + 0.025, 0.14, d + 0.025, C.grey)
        roof.floor(0, 0, 0, w, d, m.roof)
        for (const side of sides) {
          // Aluminum flashing and continuous perimeter drains.
          roof.box(side * (w / 2 - 0.13), -0.05, 0, 0.26, 0.18, d, C.zinc)
          roof.box(side * (w / 2 - 0.31), -0.03, 0, 0.085, 0.072, d, C.steel)
          roof.box(0, -0.06, side * (d / 2 - 0.11), w, 0.18, 0.22, C.ivory)
          for (let k = -d / 2 + 3; k < d / 2 - 1; k += 10.8) {
            roof.floor(side * (w / 2 - 0.76), 0.009, k, 0.53, 0.9, m.grate)
          }
        }
        if (f.s > 16) {
          roof.box(0, -0.18, -d / 2, 4.7, 0.37, 0.1, C.red)
          roof.box(0, 0.019, -d / 2 + 0.22, 4.7, 0.038, 0.43, C.red)
        }
        if (this.deckID === 1) {
          roof.floor(-3.1, 0.014, 16, 0.82, 1.54, m.grate)
          roof.floor(2.96, 0.014, 16, 0.82, 1.54, m.grate)
        }
        break
      }
      case 'ramp': {
        const length = Math.hypot(d, h), slope = Math.atan2(h, d)
        p.box(0, h * 0.5 - 0.054, 0, w, 0.11, length, C.shadowRed, undefined, slope)
        p.face(0, h * 0.5 + 0.005, 0, w, length, m.ramp, 0xffffff, 0, -HALF_PI + slope)
        p.box(0, h * 0.45, d / 2 - 0.066, w, h * 0.85, 0.13, C.shadowRed)
        for (const side of sides) {
          p.box(side * (w / 2 - 0.05), 0.084, d * 0.24, 0.08, 0.16, d * 0.51, C.shadowRed)
          p.box(side * (w / 2 + 0.075), 0.011, -0.48, 0.06, 0.022, d + 0.94, C.red)
        }
        this.shadow(p, w, d * 0.77, 0, d * 0.052)
        break
      }
      case 'bridge': {
        p.box(0, h * 0.5 - 0.055, 0, w, h - 0.11, d, C.steel)
        p.box(0, h - 0.085, 0, w, 0.165, d, C.ivory)
        for (let i = -d / 2 + 1; i < d / 2; i += 2) p.box(0, h - 0.02, i, w, 0.046, 0.026, C.steel)
        for (const side of sides) p.box(side * (w / 2 - 0.22), h - 0.05, 0, 0.41, 0.125, d, C.red)
        break
      }
      case 'hurdle': {
        this.shadow(p, w, d)
        p.box(0, 0.16, 0, w - 0.12, 0.29, d - 0.16, C.iron)
        p.box(0, h / 2 + 0.088, 0, w, h - 0.18, d, C.red)
        p.box(0, h - 0.059, 0, w + 0.055, 0.12, d + 0.046, C.red)
        p.box(0, 0.29, -d / 2, w, 0.028, 0.01, C.shadowRed)
        for (const side of sides) {
          p.box(side * (w / 2 - 0.17), h / 2, 0, 0.1, h + 0.02, d + 0.06, C.ivory)
          p.face(side * (w / 2 - 0.78), 0.67, -d / 2 - 0.004, 0.68, 0.118, m.stripes)
        }
        p.face(0, 0.643, -d / 2 - 0.006, 0.78, 0.57, m.arrow)
        break
      }
      case 'tunnel': {
        p.box(0, h / 2, 0, w, h, d, C.red)
        p.box(0, 0.11, 0, w, 0.2, d + 0.06, C.shadowRed)
        p.box(0, -0.02, 0, w, 0.05, d - 0.06, C.iron)
        p.face(0, 0.98, -d / 2 - 0.02, 1.13, 1.04, m.arrow, C.white, 0, 0, Math.PI)
        p.face(0, 0.98, d / 2 + 0.02, 1.13, 1.04, m.arrow, C.white, Math.PI, 0, Math.PI)
        for (const side of sides) {
          p.face(side * 2.2, 1.18, -d / 2 - 0.02, 1.48, 1.31, m.grille)
          p.face(side * 2.2, 0.3, -d / 2 - 0.02, 1.63, 0.18, m.stripes)
          p.box(side * 1.139, h / 2, 0, 0.06, h + 0.09, d + 0.09, C.shadowRed)
          p.box(0, 0.02, side * 0.93, w, 0.075, 0.12, C.white)
        }
        p.floor(0, -1.17, 0, w * 1.38, d * 1.73, m.shadow)
        break
      }
      case 'wall': {
        p.box(0, h / 2, 0, w, h, d, C.ivory)
        p.box(0, h + 0.04, 0, w + 0.15, 0.08, d + 0.1, C.steel)
        for (const side of sides) {
          const x = side * (w / 2 + 0.01)
          p.box(x, 9.35, 0, 0.032, 3.23, d, C.red)
          p.box(x, 7.37, 0, 0.03, 0.15, d, C.red)
          for (let j = -d / 2 + 1.8; j < d / 2; j += 3.38) {
            p.box(x, h / 2, j - 1.68, 0.039, h, 0.021, C.grey)
            p.face(x + side * 0.025, 9.3, j, 1.52, 1.62, m.arrow, C.white, HALF_PI * side, 0, -HALF_PI * side)
          }
        }
        p.box(0, 9.35, -d / 2, w, 3.24, 0.08, C.red)
        p.face(0, 9.41, -d / 2 - 0.06, 1.1, 1.1, m.logo)
        break
      }
      case 'rail': this.rail(p, w, h, d); break
      case 'plant': this.plant(p, w, h, d, f.section); break
      case 'aircon': this.ac(p, w, h, d); break
      case 'pipe': this.pipe(p, w, h, d); break
      case 'duct': {
        this.shadow(p, w, d)
        p.box(0, h * 0.53, 0, w, h * 0.94, d, C.red)
        for (let s = -d / 2 + 0.2; s < d / 2; s += 2.7) {
          p.box(0, h * 0.5, s, w + 0.046, h + 0.033, 0.07, C.shadowRed)
        }
        p.face(0, h * 0.54, -d / 2 - 0.013, w * 0.83, h * 0.69, m.grille)
        break
      }
      case 'mast': this.mast(p, w, h); break
      case 'finishPost': {
        this.shadow(p, w, d)
        p.box(0, h / 2, 0, w, h, d, C.red)
        p.box(0, 0.32, 0, w + 0.18, 0.64, d + 0.17, C.iron)
        p.face(0, 3.8, -d / 2 - 0.01, w * 0.89, w * 0.89, m.logo)
        break
      }
      case 'turnSign': {
        const side = f.dir === 'north' ? 1 : -1
        p.box(0, h / 2, 0, w, h, d, C.red)
        p.box(0, -0.07, 0, w - 0.22, 0.15, d - 0.015, C.iron)
        for (const i of [-1, 0, 1]) p.face(i * 1.55, h / 2, -d / 2 - 0.01, 1.52, 1.24, m.arrow, C.white, 0, 0, -side * HALF_PI)
        break
      }
    }
  }

  private rail(p: Local, w: number, h: number, d: number) {
    const along = d > w
    const length = Math.max(w, d)
    const steps = Math.ceil(length / 2.45)
    p.box(0, 0.052, 0, w, 0.104, d, C.grey)
    for (let i = 0; i <= steps; i++) {
      const o = -length / 2 + length * i / steps
      p.box(along ? 0 : o, h / 2, along ? o : 0, 0.061, h, 0.061, C.steel)
      p.box(along ? 0 : o, 0.103, along ? o : 0, 0.14, 0.18, 0.14, C.iron)
    }
    for (const y of [0.46, 0.72, 1]) {
      p.rod([along ? 0 : -w / 2, y * h, along ? -d / 2 : 0], [along ? 0 : w / 2, y * h, along ? d / 2 : 0],
        y === 1 ? 0.067 : 0.034, y === 1 ? C.ivory : C.grey)
    }
  }

  private pipe(p: Local, w: number, h: number, d: number) {
    const along = d > w
    const length = Math.max(w, d), thickness = Math.min(w, d), y = h - thickness / 2
    p.rod([along ? 0 : -w / 2, y, along ? -d / 2 : 0], [along ? 0 : w / 2, y, along ? d / 2 : 0], thickness, C.red)
    this.shadow(p, w, d)
    const steps = Math.ceil(length / 3.5)
    for (let i = 0; i <= steps; i++) {
      const o = -length / 2 + length * i / steps
      p.box(along ? 0 : o, y / 2, along ? o : 0, along ? thickness : 0.13, y, along ? 0.13 : thickness, C.iron)
      p.rod([along ? 0 : o - 0.039, y, along ? o - 0.039 : 0], [along ? 0 : o + 0.039, y, along ? o + 0.039 : 0],
        thickness + 0.048, i === 0 || i === steps ? C.shadowRed : C.steel)
    }
  }

  private ac(p: Local, w: number, h: number, d: number) {
    this.shadow(p, w, d)
    p.box(0, 0.15, 0, w - 0.22, 0.27, d - 0.17, C.grey)
    p.box(0, h / 2 + 0.095, 0, w, h - 0.18, d, C.ivory)
    p.box(0, h - 0.034, 0, w + 0.076, 0.084, d + 0.062, C.zinc)
    p.face(-w * 0.085, h * 0.545, -d / 2 - 0.01, w * 0.73, h * 0.65, this.materials.grille)
    p.box(w * 0.386, h * 0.633, -d / 2 - 0.02, 0.39, 0.15, 0.026, C.grey)
    p.box(w * 0.351, h * 0.633, -d / 2 - 0.04, 0.075, 0.092, 0.03, C.red)
    for (const side of sides) {
      p.face(side * (w / 2 + 0.01), h * 0.52, 0, d * 0.91, h * 0.6, this.materials.grille, C.white, side * HALF_PI)
      p.floor(0, h + 0.016, side * d * 0.24, d * 0.43, d * 0.43, this.materials.fan)
    }
  }

  private plant(p: Local, w: number, h: number, d: number, section: number) {
    this.shadow(p, w, d)
    p.box(0, h * 0.5, 0, w, h, d, C.ivory)
    p.box(0, h - 0.12, 0, w + 0.11, 0.095, d + 0.11, C.steel)
    p.box(0, h, 0, w + 0.22, 0.12, d + 0.22, C.white)
    p.box(0, 0.16, 0, w + 0.053, 0.33, d + 0.053, C.zinc)
    for (let j = -d / 2 + 0.08; j < d / 2; j += 1.516) p.box(0, h / 2, j, w + 0.014, h - 0.04, 0.016, C.zinc)
    for (let j = -w / 2 + 0.08; j < w / 2; j += 1.516) p.box(j, h / 2, 0, 0.019, h - 0.04, d + 0.014, C.zinc)
    p.face(0, h * 0.647, -d / 2 - 0.016, w * 0.8, h * 0.34, this.materials.grille)
    p.face(0, h * 0.658, d / 2 + 0.02, w * 0.84, h * 0.4, this.materials.grille, C.white, Math.PI)
    for (const side of sides) {
      const x = side * (w / 2 + 0.03)
      if (d > 6 && h > 3.1) {
        p.box(x, 1.24, 0.2, 0.111, 2.48, 1.44, C.grey)
        p.box(x + side * 0.064, 1.198, 0.2, 0.08, 2.396, 1.28, C.red)
        p.box(x + side * 0.13, 1.07, 0.2, 0.108, 0.06, 0.93, C.zinc)
        p.box(x + side * 0.16, 2.66, 0.2, 0.4, 0.075, 0.85, C.grey)
        p.face(x + side * 0.12, 1.91, 0.2, 0.47, 0.47, this.materials.logo, C.white, side * HALF_PI)
        p.face(x, h * 0.51, d * 0.286, 2.23, 2.45, this.materials.number('0' + (section + 1)), C.zinc, side * HALF_PI)
      } else {
        p.face(x, h * 0.59, 0, d * 0.83, h * 0.44, this.materials.grille, C.ivory, side * HALF_PI)
      }
    }
  }

  private mast(p: Local, w: number, h: number) {
    this.shadow(p, w, w)
    const r = w * 0.38
    p.box(0, 0.11, 0, w, 0.22, w, C.iron)
    for (const a of [-r, r]) for (const b of [-r, r]) {
      p.rod([a, 0, b], [a, h, b], 0.13, C.red)
      for (let i = 0; i < h - 1.9; i += 2) {
        p.rod([a, i, b], [-a, i + 2, b], 0.046, C.red)
        p.rod([a, i, b], [a, i + 2, -b], 0.046, C.red)
      }
    }
    p.box(0, h - 0.058, 0, w, 0.13, w, C.red)
    p.rod([0, h, 0], [0, h + 3.73, 0], 0.086, C.steel)
    for (const side of sides) p.box(side * r, h - 0.24, 0, 0.35, 2.25, 0.48, C.ivory)
    p.box(0, 1.42, -r, w * 0.81, 1.07, 0.46, C.red)
    p.face(0, 1.47, -r - 0.238, w * 0.57, 0.49, this.materials.grille)
  }

  private mark(cue: Cue) {
    const p = this.batches.local(cue)
    const m = this.materials
    switch (cue.action) {
      case 'right':
      case 'left': {
        const side = cue.action === 'right' ? 1 : -1
        p.floor(0, 0.022, -1.2, 3.1, 3.6, m.direction, C.red, -HALF_PI * side)
        p.floor(side * 6.4, 0.022, 0, 1.48, 1.7, m.arrow, C.red, -HALF_PI * side)
        break
      }
      case 'mantle':
        p.box(0, 1.01, -0.054, cue.width, 2.02, 0.095, C.ivory)
        p.box(0, 1.81, 0, 6.8, 0.57, 0.11, C.red)
        p.box(0, 2.08, 0.45, 6.8, 0.026, 0.99, C.red)
        p.face(0, 0.86, -0.12, 1.72, 1.09, m.arrow, C.red)
        break
      case 'wallLeft':
      case 'wallRight': {
        const side = cue.action === 'wallLeft' ? -1 : 1
        p.box(0, 0.013, -2.35, cue.width, 0.035, 4.69, C.red)
        p.floor(0, 0.043, -2, 1.33, 1.84, m.arrow)
        for (let i = 0; i < 3; i++) {
          const offset = -side * (0.46 - i * 0.21)
          p.floor(offset, 0.023, -12 + i * 2.57, 1.12, 1.14, m.arrow, C.red, -side * 0.11)
        }
        break
      }
      case 'slide':
        for (const side of sides) p.box(side * 2.8, 0.009, -3.1, 0.075, 0.021, 8.7, C.red)
        p.floor(0, 0.02, -4.6, 3.1, 0.46, m.stripes, C.red)
        break
      case 'finish':
        p.box(0, 5.87, 0, 12.45, 1.66, 0.66, C.red)
        p.face(0, 5.87, -0.34, 12.2, 1.58, m.finish)
        p.box(0, 0.021, 0, 12, 0.042, 1.45, C.red)
        for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) {
          if ((i + j) % 2) p.box(-5.75 + i * 0.5, 0.031, (j - 1) * 0.48, 0.5, 0.031, 0.48, C.white)
        }
        for (const j of [-7, -13, -19]) p.floor(0, 0.022, j, 2.1, 2.47, m.arrow, C.red)
        break
    }
  }
}
