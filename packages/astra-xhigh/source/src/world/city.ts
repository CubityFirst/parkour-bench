import { Builder, ink, red, steel, white } from './geometry.ts'
import { random } from './materials.ts'
import { lane } from './course.ts'

export function mast(b: Builder, x: number, y: number, s: number, h: number) {
  const pts = [
    [x - 0.6, s - 0.43],
    [x + 0.6, s - 0.43],
    [x, s + 0.6],
  ]
  const n = Math.ceil(h / 1.8)
  for (let k = 0; k < n; k++) {
    const color = k % 8 < 4 ? red : white
    const low = y + (h * k) / n,
      hi = y + (h * (k + 1)) / n
    pts.forEach(([a, c], i) => {
      const [q, r] = pts[(i + 1) % 3]
      b.pipe(a, low, c, a, hi, c, 0.062, color)
      b.pipe(a, low, c, q, low, r, 0.04, color)
      b.pipe(a, k % 2 ? low : hi, c, q, k % 2 ? hi : low, r, 0.045, color)
    })
  }
  for (const [a, c] of pts) b.box(a, y + h - 0.76, c, 0.28, 2.6, 0.38, white)
  b.pipe(x, y + h, s, x, y + h + 4.5, s, 0.047, steel)
  b.box(x, y + h + 4.5, s, 0.15, 0.2, 0.15, red)
}
function crane(b: Builder, x: number, y: number, s: number, mirror: number) {
  const color = 0xff7035,
    t = y + 28
  for (const dx of [-0.72, 0.72])
    for (const dz of [-0.72, 0.72]) b.box(x + dx, y + 14, s + dz, 0.16, 28, 0.16, color)
  for (let k = 0; k < 15; k++) {
    const m = (k % 2) * 2 - 1
    b.pipe(x - 0.72 * m, y + 1.8 * k, s - 0.72, x + 0.72 * m, y + 1.8 * (k + 1), s - 0.72, 0.09, color)
    b.pipe(x + 0.72, y + 1.8 * k, s - 0.72 * m, x + 0.72, y + 1.8 * (k + 1), s + 0.72 * m, 0.09, color)
  }
  b.box(x + mirror * 10, t, s, 40, 0.35, 1.7, color)
  b.box(x + mirror * 10, t + 1.2, s, 40, 0.17, 0.15, color)
  for (let k = -10; k < 30; k++) {
    b.pipe(
      x + k * mirror,
      t + (k % 2 === 0 ? 0 : 1.2),
      s,
      x + (k + 1) * mirror,
      t + (k % 2 === 0 ? 1.2 : 0),
      s,
      0.09,
      color,
    )
  }
  b.box(x, t + 3, s, 0.36, 6, 0.7, color)
  b.box(x - mirror * 8, t - 0.45, s, 3.3, 2.6, 2.8, steel)
  b.box(x + mirror * 1.7, t - 1, s - 1, 2, 2.4, 2, white)
  for (const d of [-9, 13, 27]) b.pipe(x, t + 6, s, x + d * mirror, t + 1, s, 0.061, ink)
  b.pipe(x + mirror * 18, t, s, x + mirror * 18, t - 10, s, 0.042, ink)
  b.box(x + mirror * 18, t - 10, s, 0.58, 0.84, 0.6, color)
}

export function city(b: Builder) {
  const rnd = random(8941)
  function building(x: number, s: number, w: number, d: number, y: number, kind: number, close: boolean) {
    b.facade(x, y, s, w, y + 112, d, kind)
    b.box(x, y + 0.04, s, w + 0.26, 0.5, d + 0.26, white)
    const tall = y > 26
    if (tall) {
      const accent = rnd() < 0.29 ? 0x4e86a5 : white
      const cap = 2 + rnd() * 4
      b.box(x, y + cap / 2, s, w * 0.78, cap, d * 0.76, steel)
      b.box(x, y + cap, s, w * 0.8, 0.3, d * 0.78, white)
      const stepped = rnd() > 0.7
      if (stepped) {
        b.facade(x, y + cap + 9, s, w * 0.64, 10, d * 0.6, kind)
        b.box(x, y + cap + 9, s, w * 0.66, 0.8, d * 0.61, accent)
      }
      if (rnd() > 0.47) {
        for (let i = 0; i < 3; i++) {
          const h = (i === 0 ? 15 : 8) + rnd() * 9
          b.box(x + i * 1.7, y + cap + h / 2, s + i, 0.28, h, 0.28, steel)
        }
      }
      for (const sign of [-1, 1]) {
        const u = x + sign * w * 0.485
        b.box(u, (y - 85) / 2, s - d / 2, 0.58, y + 86, 0.74, accent)
        b.box(u, (y - 85) / 2, s + d / 2, 0.58, y + 86, 0.74, accent)
        if (kind === 3) b.box(x + sign * w * 0.32, (y - 85) / 2, s - d / 2, 0.72, y + 88, 0.65, white)
      }
      if (kind !== 2)
        for (let m = y - 12; m > -55; m -= 25) {
          b.box(x, m, s, w + 0.72, 1.04, d + 0.72, accent)
          b.box(x, m - 0.63, s, w + 0.66, 0.2, d + 0.66, ink)
        }
    } else if (close) {
      const mx = x - w * 0.21,
        ms = s + d * 0.16
      b.box(mx, y + 2, ms, w * 0.39, 4, d * 0.3, 0xc4cfda)
      b.box(mx, y + 4, ms, w * 0.4, 0.27, d * 0.32, white)
      const trim = rnd() < 0.24 ? 0xff7536 : white
      b.box(x, y - 2, s, w + 0.3, 1.33, d + 0.3, trim)
      for (let i = 0; i < 4; i++) {
        b.box(x + w * 0.22, y + 1.05, s + i * 2.6 - d * 0.2, 4, 1.8, 2.2, steel)
        b.box(x + w * 0.22, y + 2, s + i * 2.6 - d * 0.2, 4.1, 0.2, 2.25, white)
        b.box(x + w * 0.22, y + 2.12, s + i * 2.6 - d * 0.2, 1.46, 0.08, 1.46, ink)
      }
      for (const k of [-1, 1]) b.box(x + k * (w * 0.5 - 0.14), y + 0.5, s, 0.26, 0.8, d, steel)
      if (rnd() < 0.24) mast(b, mx, y + 4, ms, 8 + rnd() * 12)
    }
  }
  for (let row = -6; row <= 24; row++) {
    const s = row * 38
    if (s % 152 === 0) b.flush(false)
    for (const side of [-1, 1])
      for (let layer = 0; layer < 7; layer++) {
        const z = s + (rnd() - 0.5) * 6
        const w = 17 + rnd() * 12,
          d = 17 + rnd() * 15
        const x = lane(z) + side * (32 + layer * 35 + (rnd() - 0.5) * 4)
        let y = -33 + rnd() * 48
        if (layer >= 1) y += rnd() * (layer > 2 ? 118 : 65)
        if (layer === 0 && row % 4 === 2 && side === 1) y = 32
        if (layer === 0 && row % 5 === 3 && side === -1) y = 25
        if (layer === 0 && row <= 1) y = -20 + rnd() * 18
        if (layer === 1 && row === 1 && side === -1) y = 40
        if (layer === 0 && row === 2 && side === -1) y = 3
        const kind = y > 25 ? 2 + Math.floor(rnd() * 3) : Math.floor(rnd() * 3)
        building(x, z, w, d, y, kind, layer <= 2)
        // Three recurring architectural landmarks break up the curtain walls.
        if (layer === 0 && row % 4 === 2 && side === 1) {
          for (let k = 0; k <= 9; k++) {
            const fin = x - w / 2 + (w * k) / 9
            b.box(fin, -6, z - d / 2 - 0.5, 0.35, 78, 1.3, white)
          }
          for (let k = 0; k < 3; k++) {
            b.box(x, y + k * 0.77, z, w + 1.1, 0.29, d + 1.4, white)
            b.box(x - w * 0.28 + k * 1.42, y + 4 - k, z, 0.12, 8 - k * 2, 0.12, steel)
          }
          const u = x - w * 0.5
          b.box(u, y - 6, z - 0.29 * d, 1.1, 14, 3.55, 0x0085aa)
          for (let k = 0; k < 4; k++)
            b.box(u - 0.61, y - 3 - k * 0.8, z - 0.29 * d, 0.12, 0.27, 2.7 - k * 0.38, white, 0, 0, -0.32)
        } else if (layer === 1 && row % 5 === 1 && side === -1) {
          const m = x + w * 0.5
          b.box(m - 0.35, y - 29, z, 1.6, 65, d * 0.2, white)
          for (const side of [-1, 1]) {
            b.box(m - 0.35, y - 29, z + side * d * 0.13, 1.5, 65, 0.51, white)
            b.box(x + side * w * 0.42, y - 29, z - d * 0.5, 1.7, 65, 0.84, white)
          }
        } else if (layer === 0 && side === -1 && row % 5 === 3) {
          const m = x + w / 2
          for (let k = 0; k < 18; k++) b.box(m, y - k * 3.21, z, 1.15, 0.52, d + 0.42, white)
          b.box(m + 0.27, y - 6.3, z - d * 0.3, 1.2, 13, 2.7, 0xff852a)
          b.box(x, y + 1, z - d * 0.5, w, 2.4, 0.65, white)
        }
        if (layer === 1 && row % 6 === 2 && side === -1) crane(b, x, y + 4, z, 1)
      }
    if (row < -2 || row > 19) building(-2, s, 24, 23, 8 + rnd() * 56, 3, false)
  }
  b.flush(false)
}
