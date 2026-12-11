import type { Scene } from 'three'
import { Course, type Fixture, sectors, finish } from './Course'
import { DARK, RED, BLACK, LIGHT, METAL, paint, RED_DARK, SLATE, WHITE, Scenery } from './Scenery'
import { Flags } from './Flags'
import { wing } from './City'

const Q = Math.PI / 2

function arrow() {
  return paint(512, 512, g => {
    g.fillStyle = '#fff'
    for (const y of [40, 256]) {
      g.beginPath()
      g.moveTo(31, y + 122)
      g.lineTo(256, y)
      g.lineTo(481, y + 122)
      g.lineTo(481, y + 212)
      g.lineTo(256, y + 95)
      g.lineTo(31, y + 212)
      g.fill()
    }
  })
}

function plate(label: string, red = true) {
  return paint(768, 192, g => {
    g.fillStyle = red ? '#f51627' : '#192941'
    g.fillRect(0, 0, 768, 192)
    g.font = 'italic 900 117px Arial'
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.fillText(label, 384, 136, 695)
  })
}

function grate() {
  return paint(512, 512, g => {
    g.fillStyle = '#344656'
    g.fillRect(0, 0, 512, 512)
    g.translate(256, 256)
    g.fillStyle = '#121f2a'
    g.beginPath()
    g.arc(0, 0, 244, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#26394a'
    for (let i = 0; i < 7; i++) {
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(125, 85, 228, 0)
      g.quadraticCurveTo(245, -104, 135, -130)
      g.fill()
      g.rotate(2 * Math.PI / 7)
    }
    g.strokeStyle = '#7e93a8'
    g.lineWidth = 4
    for (let r = 36; r <= 246; r += 16) {
      g.beginPath()
      g.arc(0, 0, r, 0, 2 * Math.PI)
      g.stroke()
    }
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6)
      g.fillRect(-4, 0, 8, 246)
    }
    g.fillStyle = '#61788c'
    g.beginPath()
    g.arc(0, 0, 40, 0, 2 * Math.PI)
    g.fill()
  })
}

export class RouteArt {
  private flags: Flags

  constructor(private art: Scenery, level: Course, scene: Scene) {
    this.flags = new Flags(art)
    for (const { x, y, w, from, to } of level.roofs) {
      const d = to - from, z = (from + to) / 2
      art.box(x, y - .31, z, w, .59, d, WHITE)
      art.box(x, y - .54, z, w + .05, .13, d + .05, SLATE)
      art.deck(x, y, z, w, d)
      // Expansion joints and edge flashing on service roofs.
      for (const s of [-1, 1]) {
        art.box(x + (w / 2 - .2) * s, y + .048, z, .38, .105, d, LIGHT)
        art.box(x + (w / 2 - .46) * s, y + .01, z, .085, .026, d, SLATE)
        art.box(x + (w / 2 - .85) * s, y + .012, z, .072, .022, d - .4, WHITE)
        art.box(x, y - .19, z + (d / 2 - .03) * s, w + .1, .29, .115, LIGHT)
        for (let m = from + 1.1; m < to - .5; m += 2.5) {
          art.box(x + (w / 2 - .68) * s, y + .012, m, .2, .015, .48, METAL)
        }
      }
    }

    for (const { x, y, z, w, d, side } of level.bridges) {
      art.box(x, y - .26, z, w, .34, d, DARK)
      art.box(x, y - .07, z, w, .14, d, LIGHT)
      for (const s of [-1, 1]) {
        if (side) {
          art.box(x, y, z + s * (d / 2 - .32), w, .05, .47, RED)
          art.beam([x - w / 2, y - 3, z + 2 * s], [x, y - .35, z + 2 * s], .18, METAL)
          art.beam([x + w / 2, y - 3, z + 2 * s], [x, y - .35, z + 2 * s], .18, METAL)
        } else art.box(x + s * (w / 2 - .32), y, z, .47, .05, d, RED)
      }
      for (let m = -(side ? w : d) / 2 + .15; m < (side ? w : d) / 2; m += 1.25) {
        art.box(x + (side ? m : 0), y, z + (side ? 0 : m), side ? .038 : w - 1, .022, side ? d - 1 : .038, SLATE)
      }
      if (side) {
        const tx = x - side * (w / 2 + 8.5), end = x + side * (w / 2 + 8.5)
        this.turnSign(tx, y, z + 7.63, side, 0)
        this.turnSign(end + side * 8.13, y, z, -side, -side * Q)
        this.arrows(tx, y + .032, z - 1.1, 3.1, -Q * side)
        this.arrows(end - side, y + .032, z, 3.1, 0)
        this.arrows(x, y + .035, z, 2.1, -side * Q)
        this.flags.add(tx + side * 6.6, y, z + 3.12)
      } else {
        this.arrows(x, y + .034, z, 1.95, 0)
      }
    }
    level.fixtures.forEach(f => this.fixture(f))

    for (const { x, y, z, gap, side } of level.jumps) {
      const cx = x - side * .72
      const width = side ? 2.46 : 4.65
      // Painted steel launch plate and a matching lip on the landing roof.
      art.box(cx, y + .034, z - 1.8, width, .085, 3.82, RED)
      art.box(cx, y - .21, z + .063, width, .49, .12, RED)
      art.box(cx, y - .49, z + .055, width, .07, .14, RED_DARK)
      this.arrows(cx, y + .088, z - 1.78, side ? 1.35 : 2.05, 0, WHITE)
      const landing = level.roofs.find(r => Math.abs(r.from - z - gap) < .01)!
      art.box(x, landing.y - .28, landing.from - .04, 5.85, .62, .19, RED)
      art.box(x, landing.y, landing.from + .53, 5.85, .048, 1.14, RED)
      for (const s of [-1, 1]) {
        art.box(cx + s * (width / 2 - .17), y + .081, z - 1.81, .043, .01, 3.39, WHITE)
        art.box(cx + s * (width / 2 + .03), y + .033, z - 1.82, .062, .071, 3.89, RED_DARK)
        for (let i = 0; i < 5; i++) {
          art.box(cx + s * (width / 2 - .083), y + .081, z - .18 - .82 * i, .04, .015, .04, METAL)
          if (!side) art.box(x + s * (width / 2 + .41 + i * .25), y + .013, z - .43, .13, .023, .69, SLATE, 0, -.45)
        }
        if (s !== side) {
          if (z === 16 && s === -1) this.flags.add(x + s * 3.4, y, z - .55, 3.6, 1.12)
          this.flags.add(x + s * 3.18, landing.y, landing.from + .49, 2.82, .83)
        }
      }
    }

    for (const { index, x: sx, z: sz, side } of level.markers) {
      const sector = sectors[index]
      const { x, y, z } = sector
      const n = String(index + 1).padStart(2, '0')

      if (index > 0) {
        art.box(x, y + .012, z, 10.5, .022, .16, RED)
        art.box(x, y + .012, z - .24, 10.5, .022, .046, RED)
        this.flags.add(x + side * 4.96, y, z, 3.42)
      }
      art.graphic('sector' + n, () => paint(256, 512, g => {
        g.fillStyle = '#16293d'
        g.fillRect(0, 0, 256, 512)
        g.fillStyle = '#f7172c'
        g.fillRect(0, 0, 256, 92)
        g.save()
        g.translate(76, 18)
        g.scale(104, 104)
        wing(g)
        g.restore()
        g.fillStyle = '#fff'
        g.textAlign = 'center'
        g.font = 'bold 43px Arial'
        g.fillText('SECTOR', 128, 212)
        g.font = 'italic 900 164px Arial'
        g.fillText(n, 122, 370)
        g.fillStyle = '#f7172c'
        for (let i = 0; i <= index; i++) g.fillRect(31 + 33 * i, 436, 25, 11)
      }), sx, y + 1.14, sz - .09, 1.09, 2.18)
      art.box(sx, y + 1.14, sz, 1.1, 2.19, .16, DARK)
      art.box(sx, y + .06, sz, 1.24, .12, .41, SLATE)
    }
    this.flags.build(scene)
  }

  update(time: number) { this.flags.update(time) }

  private arrows(x: number, y: number, z: number, size: number, angle: number, color = RED) {
    this.art.graphic('arrow', arrow, x, y, z, size, size * .88, angle, true, color)
  }

  private turnSign(x: number, y: number, z: number, side: number, yaw: number) {
    const { art } = this
    art.box(x, y + 1.47, z, 6.7, 2.58, .23, RED, 0, yaw)
    for (let i = -1; i <= 1; i++) {
      for (const s of [-1, 1]) {
        art.box(x + Math.cos(yaw) * i * 1.71 + Math.sin(yaw) * .14, y + 1.47 + s * .4,
          z + Math.sin(yaw) * i * 1.71 - Math.cos(yaw) * .14, 1.22, .36, .09, WHITE, 0, yaw, -s * side * .86)
      }
    }
  }

  private fixture(f: Fixture) {
    const { art: a } = this
    const { x, y, z, w, h, d, side: s, type } = f
    const front = z - d / 2
    if (type !== 'rail' && type !== 'wall' && type !== 'duct' && type !== 'goal') a.shade(x, y, z, w, d)
    switch (type) {
      case 'rail': {
        const count = Math.ceil((s ? d : w) / 2.15)
        for (let i = 0; i <= count; i++) {
          const u = i / count - .5, px = s ? x : x + w * u, pz = s ? z + d * u : z
          a.box(px, y + h / 2, pz, .067, h, .067, SLATE)
          a.box(px, y + .09, pz, .16, .18, .16, METAL)
        }
        a.box(x, y + h, z, s ? .088 : w, .088, s ? d : .088, WHITE)
        a.box(x, y + h * .56, z, s ? .038 : w, .038, s ? d : .038, METAL)
        a.box(x, y + .12, z, s ? .12 : w, .24, s ? d : .12, LIGHT)
        break
      }
      case 'hurdle':
        a.box(x, y + h * .5, z, w, h, d, RED)
        a.box(x, y + .1, z, w + .04, .18, d + .06, RED_DARK)
        a.box(x, y + h, z, w + .08, .052, d + .07, RED)
        for (let i = -2; i <= 2; i++) {
          if (i) a.box(x + i * 2, y + h / 2, z, .055, h + .069, d + .08, WHITE)
          else a.graphic('arrow', arrow, x, y + .66, front - .021, 1.5, .81)
        }
        break
      case 'duct':
        a.box(x, y + h / 2, z, w, h, d, LIGHT)
        a.box(x, y + h / 2, z, 6.62, h + .06, d + .11, RED)
        a.box(x, y + .06, z, w + .08, .12, d + .16, RED_DARK)
        for (let i = -3; i <= 3; i++) {
          if (i) a.box(x + i * 2.45, y + h / 2, z, .087, h + .1, d + .16, i % 3 ? RED_DARK : METAL)
        }
        for (let i = -1; i <= 1; i++) {
          for (const dir of [-1, 1]) a.box(x + i * 1.6 + dir * .30, y + 1, front - .084, .94, .2, .054, WHITE, 0, 0, dir * .73)
        }
        a.shade(x, y - 1.16, z, w - 1, d + 1.6)
        for (const dir of [-1, 1]) a.box(x + dir * 2.62, y - 1.14, z, .16, .022, d + 2, RED)
        break
      case 'ac': {
        a.box(x, y + h * .5, z, w, h, d, LIGHT)
        a.box(x, y + .105, z, w + .04, .21, d + .04, SLATE)
        a.box(x, y + h - .078, z, w + .08, .16, d + .09, WHITE)
        a.box(x, y + h * .53, front - .017, w - .31, h - .59, .043, DARK)
        const n = Math.floor(h * 5)
        for (let i = 1; i <= n; i++) {
          a.box(x, y + .385 + (h - .59) * i / n, front - .05, w - .31, .05, .076, METAL)
        }
        if (h > 1.4) {
          for (const sign of [-1, 1]) {
            a.graphic('vent', grate, x + (w / 2 + .012) * sign, y + h / 2, z, 1.29, 1.29, sign * Q)
            a.graphic('vent', grate, x, y + h + .009, z + sign * d * .244, 1.59, 1.59, 0, true)
          }
          a.box(x + w * .31, y + .81, front - .08, .09, h - .61, .15, WHITE)
          a.box(x + w * .42, y + h - .31, front - .11, .34, .13, .09, 0xe49424)
        }
        break
      }
      case 'hut': {
        a.box(x, y + h / 2, z, w, h, d, WHITE)
        a.box(x, y + .16, z, w + .07, .32, d + .08, METAL)
        a.box(x, y + h - .27, z, w + .12, .21, d + .14, SLATE)
        a.box(x, y + h - .055, z, w + .22, .14, d + .24, WHITE)
        a.box(x - s * .37, y + 1.43, front - .05, 1.65, 2.86, .15, SLATE)
        a.box(x - s * .37, y + 1.37, front - .14, 1.47, 2.69, .088, RED)
        a.box(x - s * .37 + .48, y + 1.2, front - .24, .28, .058, .065, WHITE)
        a.box(x - s * .37, y + 3.07, front - .15, 1.29, .11, .27, DARK)
        a.box(x - s * .37, y + 3.045, front - .3, 1.18, .053, .07, WHITE)
        for (let i = 0; i < 5; i++) {
          a.box(x - s * .37, y + .48 + i * .089, front - .203, .99, .048, .056, RED_DARK)
        }
        for (let i = 0; i < 3; i++) {
          a.rod(x + s * (w * .5 - .28 - i * .21), y + h / 2, front - .14, .122, h, i ? LIGHT : METAL)
        }
        for (const k of [-1, 1]) {
          const xx = x + k * (w * .5 + .025)
          a.box(xx, y + 2.5, z, .07, 1.07, d * .75, DARK)
          for (let i = 0; i < 7; i++) a.box(xx + k * .05, y + 2.06 + i * .15, z, .095, .069, d * .76, METAL)
        }
        a.box(x, y + h + .39, z, w * .59, .77, d * .67, LIGHT)
        a.box(x, y + h + .53, z - d * .34, w * .54, .31, .11, SLATE)
        break
      }
      case 'pipes':
        for (const k of [-1, 1]) {
          a.rod(x + k * w * .24, y + .32, z, .28, d, k === s ? METAL : RED, 'z')
          for (let i = 0; i < 5; i++) a.rod(x + k * w * .24, y + .32, front + .35 + (d - .7) * i / 4, .34, .1, SLATE, 'z')
        }
        for (let i = 0; i < 3; i++) a.box(x, y + .08, z + d * (i - 1) * .42, w, .17, .27, SLATE)
        break
      case 'wall':
        a.box(x, y + h / 2, z, w, h, d, WHITE)
        a.box(x, y + 8.9, z, w + .12, 3.22, d, RED)
        for (let off = 0; off < d; off += 3.5) {
          a.box(x, y + h / 2, front + off, w + .03, h, .073, METAL)
          for (const k of [-1, 1]) {
            a.box(x - s * .585, y + 8.94 + k * .46, front + off + 1.35, .06, .27, 1.46, WHITE, -k * .81)
          }
        }
        a.box(x, y + 8, z, w + .15, .1, d, RED_DARK)
        a.box(x, y + h, z, w + .22, .21, d + .15, METAL)
        a.box(x, y + 10.44, z, w + .16, .08, d, WHITE)
        break
      case 'mast': {
        a.box(x, y + .1, z, w, .2, d, RED_DARK)
        for (const k of [-1, 1]) {
          for (const l of [-1, 1]) a.rod(x + k * .47, y + h / 2, z + l * .47, .105, h, RED)
          for (let i = 0; i < 7; i++) {
            const cy = y + h * i / 7, ny = cy + h / 7, m = i % 2 ? .47 : -.47
            a.beam([x + m, cy, z + k * .47], [x - m, ny, z + k * .47], .07, RED)
            a.beam([x + k * .47, cy, z + m], [x + k * .47, ny, z - m], .07, RED)
            a.box(x, cy, z + k * .47, 1.09, .08, .09, RED_DARK)
            a.box(x + k * .47, cy, z, .09, .08, 1.09, RED_DARK)
          }
        }
        a.box(x, y + 1.4, z - .6, 1.14, 1.38, .25, RED)
        for (let i = 0; i < 8; i++) a.box(x, y + 1.11 + i * .092, z - .74, .69, .034, .064, RED_DARK)
        a.rod(x, y + h + 1.9, z, .104, 4.5, SLATE)
        a.box(x, y + h, z, 1.69, .18, 1.62, RED)
        a.rod(x, y + h + 4.2, z, .19, .28, RED)
        break
      }
      case 'goal':
        for (const k of [-1, 1]) {
          a.box(x + k * 4.5, y + 2.5, z, .5, 5, 1, RED)
          this.flags.add(x + k * 5.6, y, z - 1, 5, 1.3)
          this.flags.add(x + k * 5.6, y, z - 5, 4.5, 1.2)
          this.flags.add(x + k * 5.6, y, z - 9, 4, 1.1)
        }
        a.box(x, y + 4.5, z, w, 1, 1, RED)
        a.graphic('finish', () => plate('FINISH'), x, y + 4.5, z - .52, 3.96, .99)
        a.box(x, y + .02, finish.z - 4, 8.56, .042, 12, RED)
        for (let i = 0; i < 24; i++) {
          for (let m = 0; m < 3; m++) {
            a.box(x + (i - 11.5) * .35, y + .047, z + .35 * (m - 1), .35, .03, .35, (i + m) % 2 ? BLACK : WHITE)
          }
        }
        this.arrows(x, y + .05, z - 6, 2.5, 0, WHITE)
    }
  }
}

