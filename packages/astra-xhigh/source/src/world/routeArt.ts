import * as T from 'three'
import { Builder, ink, red, steel, white } from './geometry.ts'
import { decks, finish, gates, lane, obstacles, rails, towers, units, type Solid } from './course.ts'
import { painted } from './materials.ts'
import { mast } from './city.ts'

function sign(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  return new T.MeshLambertMaterial({ map: painted(w, h, paint), alphaTest: 0.38 })
}
const rr = '#ff1029'
function mark(c: CanvasRenderingContext2D, x: number, y: number, size: number, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  c.beginPath()
  c.moveTo(-0.5, 0.03)
  c.lineTo(0, -0.29)
  c.lineTo(0.5, 0.03)
  c.lineTo(0.5, 0.24)
  c.lineTo(0, -0.065)
  c.lineTo(-0.5, 0.24)
  c.fill()
  c.restore()
}
function wings(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.transform(1, 0, -0.48, 1, 0, 0)
  for (let i = 0; i < 3; i++) c.fillRect(-0.51 + i * 0.16, -0.4 + i * 0.3, 1 - i * 0.15, 0.206)
  c.restore()
}

export function buildRoute(b: Builder, scene: T.Scene) {
  const arrows = sign(512, 512, (c) => {
    c.fillStyle = 'white'
    mark(c, 256, 158, 325)
    mark(c, 256, 314, 325)
  })
  const floorGuide = sign(512, 512, (c) => {
    c.fillStyle = rr
    mark(c, 256, 225, 350)
  })
  const slashes = sign(512, 64, (c) => {
    c.fillStyle = 'white'
    c.transform(1, 0, -0.6, 1, 0, 0)
    for (let x = 0; x < 600; x += 64) c.fillRect(x, 0, 28, 64)
  })
  const slide = sign(1024, 256, (c) => {
    c.fillStyle = 'white'
    for (const x of [182, 512, 842]) mark(c, x, 128, 220, Math.PI)
  })
  const wallArt = sign(1024, 256, (c) => {
    c.fillStyle = 'white'
    for (let i = 0; i < 6; i++) mark(c, i * 172 + 85, 128, 151, Math.PI / 2)
  })
  const ventGrille = sign(512, 256, (c) => {
    c.fillStyle = '#273946'
    c.fillRect(0, 0, 512, 256)
    for (let y = 0; y < 256; y += 11) {
      c.fillStyle = '#566978'
      c.fillRect(0, y, 512, 5)
      c.fillStyle = '#aec1ce'
      c.fillRect(0, y, 512, 1.5)
    }
    for (let x = 0; x < 520; x += 128) {
      c.fillStyle = '#94a0b0'
      c.fillRect(x, 0, 5, 256)
    }
  })
  const fan = sign(512, 512, (c) => {
    c.fillStyle = '#526171'
    c.beginPath()
    c.arc(256, 256, 252, 0, 7)
    c.fill()
    c.fillStyle = '#172833'
    c.beginPath()
    c.arc(256, 256, 241, 0, 7)
    c.fill()
    c.translate(256, 256)
    c.fillStyle = '#85919b'
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(193, -96)
      c.lineTo(226, -46)
      c.lineTo(187, 19)
      c.fill()
    }
    c.strokeStyle = '#172830'
    c.lineWidth = 7
    for (let r = 28; r < 245; r += 12) {
      c.beginPath()
      c.arc(0, 0, r, 0, 7)
      c.stroke()
    }
    c.fillStyle = '#b8c7d4'
    c.beginPath()
    c.arc(0, 0, 42, 0, 7)
    c.fill()
  })
  const sectorArt = gates.map((_, index) =>
    sign(256, 192, (c) => {
      c.fillStyle = '#425873'
      c.font = 'italic 900 174px "Barlow Condensed", sans-serif'
      c.fillText('0' + (index + 1), 19, 160)
      c.fillStyle = rr
      c.fillRect(193, 38, 13, 122)
    }),
  )
  const doorSign = sign(256, 256, (c) => {
    c.fillStyle = 'white'
    wings(c, 128, 122, 131)
  })
  const flagMat = sign(256, 512, (c) => {
    c.fillStyle = rr
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = 'white'
    wings(c, 129, 185, 134)
    c.fillRect(0, 465, 256, 7)
    c.fillRect(0, 485, 256, 7)
  })
  flagMat.side = T.DoubleSide
  flagMat.emissiveMap = flagMat.map
  flagMat.emissive.set(0x878d99)
  wallArt.emissiveMap = wallArt.map
  wallArt.emissive.set(0x9ca4a9)
  const elapsed = { value: 0 }
  flagMat.onBeforeCompile = (shader) => {
    shader.uniforms.elapsed = elapsed
    shader.vertexShader =
      'uniform float elapsed;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.z += uv.x * (.15 * sin(uv.x*6. - elapsed*4. + uv.y*3.) + .07*cos(uv.x*13. - elapsed*6.));
      transformed.y -= .1*uv.x*(1.0+sin(uv.x*4. + elapsed*3.));`,
      )
  }
  const flagGeometry = new T.PlaneGeometry(1, 1, 18, 7)
  const flags: T.Mesh[] = []
  function flag(x: number, y: number, s: number, scale = 1, angle = 0) {
    b.box(x, y + 0.09, s, 0.5, 0.18, 0.5, ink)
    b.pipe(x, y, s, x, y + 4.45 * scale, s, 0.043, steel)
    b.pipe(x, y + 4.4 * scale, s, x, y + 4.46 * scale, s, 0.085, red)
    const mesh = new T.Mesh(flagGeometry, flagMat)
    mesh.scale.set(1.17 * scale, 2.6 * scale, scale)
    mesh.rotation.y = angle
    mesh.position.set(
      x + Math.cos(angle) * 0.585 * scale,
      y + 3.01 * scale,
      -s - Math.sin(angle) * 0.585 * scale,
    )
    mesh.castShadow = true
    flags.push(mesh)
    scene.add(mesh)
  }

  function launch(x: number, y: number, s: number, w: number = 3.35, d: number = 3.8, tilt = 0) {
    const h = (Math.sin(tilt) * d) / 2
    b.box(x, y + h + 0.014, s - d / 2, w, 0.058, d, red, 0, 0, tilt)
    const a = s - d * 0.86,
      z = s - d * 0.14,
      l = x - w * 0.37,
      r = x + w * 0.37
    b.face(arrows, [
      l,
      y + 0.05 + 0.28 * h,
      a,
      r,
      y + 0.05 + 0.28 * h,
      a,
      r,
      y + 0.05 + 1.72 * h,
      z,
      l,
      y + 0.05 + 1.72 * h,
      z,
    ])
    for (const k of [-1, 1]) {
      const u = x + k * (w / 2 - 0.09)
      b.box(u, y + 0.046 + h, s - d / 2, 0.027, 0.01, d - 0.14, white, 0, 0, tilt)
      for (let i = 0; i < 6; i++)
        b.box(x + k * (w / 2 + 0.15), y + 0.015, s - i * 0.38 - 0.15, 0.17, 0.016, 0.18, red, 0.32 * k)
    }
  }
  function deckArt(o: (typeof decks)[number]) {
    const { x, y, s, w, d, kind, a, b: end } = o
    if (kind === 'bridge') {
      b.box(x, y - 0.255, s, w, 0.48, d, ink)
      for (let m = a; m < end; m += 1.1) b.box(x, y - 0.023, m + 0.4, w, 0.036, 0.033, ink)
      for (const k of [-1, 1]) b.box(x + k * 1.69, y + 0.005, s, 0.14, 0.012, d, red)
    } else {
      b.facade(x, y - 0.651, s, w, 92, d, (Math.round(a) + 100) % 2)
      b.box(x, y - 0.33, s, w, 0.64, d, steel)
      b.box(x, y - 0.12, s, w + 0.09, 0.2, d + 0.09, white)
      b.box(x, y - 1.05, s, w + 0.18, 0.45, d + 0.17, white)
      for (let j = a; j < end; j += 3.4)
        for (const i of [-1, 1]) {
          b.box(x + (i * w) / 2, y - 43, j, 0.21, 84, 0.23, white)
        }
      if (a > 0) {
        const target = lane(a)
        b.box(target, y - 0.27, a - 0.02, 4.8, 0.5, 0.07, red)
        b.box(target, y + 0.006, a + 0.18, 4.8, 0.019, 0.36, red)
        b.front(slashes, target, y - 0.25, a - 0.065, 3.1, 0.33)
      }
      if (o.launch !== undefined) {
        const wallAhead = end === 354 || end === 517
        const dir = end === 517 ? -1 : 1
        if (wallAhead) launch(o.launch + 0.18 * dir, y, end, 2.55)
        else launch(o.launch, y, end)
        if (!wallAhead || dir > 0) flag(o.launch + dir * 2.36, y, end - 0.85, 0.83, -0.42)
        else flag(o.launch - 3.25, y, end - 0.85, 0.83, -0.42)
      }
    }
    b.floor(b.paint.ground, x, y, s, w, d, w / 6, d / 6)
    for (let m = a + 7; m < end - 5; m += 10) {
      if (
        m > finish.s ||
        obstacles.some((v) => Math.abs(v.s - m) < 4) ||
        gates.some((g) => Math.abs(g.s - m) < 3)
      )
        continue
      b.floor(floorGuide, lane(m), y + 0.022, m, 1.8, 1.65)
    }
  }
  function rail(o: Solid) {
    const { x, s, bottom: y, d, a } = o
    const bridge = o.w < 0.2
    b.box(x, y + 0.1, s, 0.23, 0.2, d, steel)
    b.box(x, y + 0.21, s, 0.255, 0.035, d, white)
    const high = o.y - y > 0.9
    if (high) {
      const count = Math.ceil(d / 2.25)
      for (let m = 0; m <= count; m++) b.box(x, y + 0.55, a + (d * m) / count, 0.064, 1.05, 0.064, steel)
      for (const h of [0.56, 1.04]) b.pipe(x, y + h, a, x, y + h, a + d, 0.043, bridge ? red : 0xb2c2cc)
    } else b.box(x, y + 0.26, s, 0.23, 0.12, d, white)
    b.shadow(x, y, s, 0.22, d)
  }
  function aircon(o: Solid) {
    const { x, y, s, w, d, a, bottom } = o
    b.shadow(x, bottom, s, w, d)
    b.box(x, bottom + 0.15, s, w - 0.28, 0.3, d - 0.24, ink)
    b.box(x, y - 0.59, s, w, 1.12, d, 0xd4dce1)
    b.box(x, y - 0.026, s, w + 0.06, 0.055, d + 0.06, white)
    b.front(ventGrille, x, y - 0.57, a - 0.012, w - 0.19, 0.87)
    for (let k = 0; k < Math.floor(d / 2); k++) b.floor(fan, x, y + 0.01, a + 1.14 + k * 2.19, 1.9, 1.9)
    for (const k of [-1, 1]) {
      const xx = x + k * (w * 0.5 + 0.005)
      b.face(ventGrille, [
        xx,
        y - 1.02,
        s - k * (d / 2 - 0.21),
        xx,
        y - 1.02,
        s + k * (d / 2 - 0.21),
        xx,
        y - 0.18,
        s + k * (d / 2 - 0.21),
        xx,
        y - 0.18,
        s - k * (d / 2 - 0.21),
      ])
      for (const h of [0.26, 1.2]) b.box(xx, bottom + h, s, 0.055, 0.042, d, white)
    }
  }
  function hut(o: Solid) {
    const { x, y, s, w, d, a, bottom } = o,
      h = y - bottom
    b.shadow(x, bottom, s, w, d)
    b.box(x, y - h / 2, s, w, h, d, white)
    b.box(x, y - 0.27, s, w + 0.25, 0.095, d + 0.23, steel)
    b.box(x, y, s, w + 0.37, 0.095, d + 0.4, white)
    b.box(x, y - h + 0.21, s, w + 0.13, 0.42, d + 0.13, steel)
    b.box(x - 0.5, bottom + 1.32, a - 0.06, 1.76, 2.7, 0.16, ink)
    b.box(x - 0.5, bottom + 1.29, a - 0.17, 1.56, 2.58, 0.11, red)
    b.box(x - 0.5, bottom + 1.29, a - 0.24, 1.4, 0.08, 0.092, 0x981528)
    b.box(x + 0.09, bottom + 1.2, a - 0.31, 0.12, 0.38, 0.12, white)
    b.front(doorSign, x - 0.5, bottom + 1.89, a - 0.24, 0.74, 0.74)
    const sector = gates.reduce((n, g, i) => (s >= g.s ? i : n), 0)
    b.front(sectorArt[sector], x - 1.42, y - 1.06, a - 0.012, 1.41, 1)
    b.box(x - 0.5, bottom + 2.91, a - 0.18, 1.44, 0.11, 0.32, ink)
    b.box(x - 0.5, bottom + 2.86, a - 0.18, 1.32, 0.058, 0.34, white)
    for (let side = -1; side < 2; side += 2) {
      b.box(x + side * w * 0.47, bottom + h / 2, a - 0.026, 0.066, h, 0.066, steel)
      b.box(x + side * w * 0.47, bottom + 0.76, a - 0.03, 0.074, 1.5, 0.084, ink)
    }
    b.front(ventGrille, x + 1.03, bottom + 1.96, a - 0.015, 0.85, 1.17)
    for (let j = 0; j < 2; j++) {
      const u = x + Math.sign(lane(s) - x) * (w / 2 + 0.062)
      b.pipe(u, bottom + 0.12, s + j * 0.3, u, y + 0.25, s + j * 0.3, 0.099, j ? red : steel)
      b.pipe(u, y + 0.25, s + j * 0.3, x, y + 0.25, s + j * 0.3, 0.099, j ? red : steel)
    }
    for (let m = 1; m < d; m += 1.5) b.box(x, bottom + h / 2, s - d / 2 + m, w + 0.01, h, 0.022, steel)
    b.box(x, y + 0.6, s, w * 0.7, 1.2, d * 0.55, steel)
    b.front(ventGrille, x, y + 0.57, s - d * 0.275 - 0.01, w * 0.66, 0.97)
    if (a % 3 < 1.5) mast(b, x, y + 1.2, s, 7.2)
  }
  function feature(o: Solid) {
    const { x, y, s, w, d, bottom, a, l, r, b: end, kind } = o
    const h = y - bottom
    if (kind === 'vault') {
      b.shadow(x, bottom, s, w, d)
      b.box(x, y - h / 2, s, w, h, d, red)
      b.box(x, bottom + 0.082, s, w + 0.06, 0.164, d + 0.045, ink)
      b.box(x, y - 0.072, a - 0.02, w - 0.24, 0.033, 0.045, white)
      b.front(arrows, x, y - 0.52, a - 0.015, 0.88, 0.88)
      for (const k of [-1, 1]) {
        b.front(slashes, x + k * (w / 2 - 0.62), y - 0.5, a - 0.011, 0.9, 0.18)
        b.box(x + k * (w / 2 - 0.29), bottom + 0.057, s, 0.38, 0.114, d + 0.27, ink)
        for (const dy of [0.16, 0.72])
          b.box(x + k * (w / 2 - 0.065), y - dy, a - 0.016, 0.035, 0.035, 0.016, steel)
        b.box(x + k * (w / 2 - 0.16), y - 0.5, s, 0.05, 1.03, d + 0.008, 0xd90b24)
      }
    } else if (kind === 'vent') {
      b.box(x, y - h / 2, s, w, h, d, steel)
      b.box(x, y - h / 2, s, 5.55, h + 0.015, d + 0.03, red)
      b.front(slide, x, y - 0.78, a - 0.023, 4.65, 1.16)
      for (const k of [-1, 1]) {
        b.box(x + k * 2.75, y - 1.25, s, 0.1, 2.5, d + 0.04, red)
        b.front(ventGrille, x + k * (w / 4 + 1.4), y - 0.67, a - 0.01, w / 2 - 3.21, 0.93)
        b.box(x + k * 2.91, y - 0.69, s, 0.14, 1.49, d + 0.11, white)
      }
      b.shadow(x, bottom - 1.16, s, w, 4.2)
      for (let k = -1; k <= 1; k++) {
        b.box(x, bottom - 0.013, s + k * 0.86, 5.4, 0.024, 0.066, ink)
        b.box(x, bottom - 0.026, s + k * 0.86, 2.1, 0.025, 0.052, white)
      }
    } else if (kind === 'wall') {
      b.box(x, y - h / 2, s, w, h, d, white)
      b.box(x, y - 3.07, s, w + 0.04, 2.95, d + 0.14, red)
      b.box(x, y - 1.33, s, w + 0.055, 0.135, d + 0.17, red)
      for (let i = 0; i < 4; i++) {
        const m = a + 2 + i * 6.6
        const u = x < lane(s) ? r + 0.03 : l - 0.03
        const idx = x < lane(s) ? 1 : -1
        const j = idx > 0 ? y - 3.73 : y - 2.41,
          k = idx > 0 ? y - 2.41 : y - 3.73
        b.face(wallArt, [u, j, m, u, j, m + 4.8, u, k, m + 4.8, u, k, m])
      }
      for (let m = a; m <= end; m += 2.7) b.box(x, y - h / 2, m, w + 0.012, h, 0.037, steel)
      b.box(x, y, s, w + 0.26, 0.17, d + 0.2, ink)
    } else {
      b.box(x, y - h / 2, s, w, h, d, 0xadbdc8)
      b.front(ventGrille, x, y - 0.58, a - 0.015, w - 0.4, 0.87)
    }
  }
  function portal(x: number, y: number, s: number, n: number, name: string) {
    const last = n === 7
    const w = last ? 12 : 8,
      h = last ? 6 : 4.65
    const label = sign(1024, 128, (c) => {
      c.fillStyle = 'white'
      c.font = 'italic 900 90px "Barlow Condensed", sans-serif'
      c.textAlign = 'center'
      c.fillText(name.toUpperCase(), 512, 96)
      if (last) {
        for (const i of [0, 1])
          for (let a = 0; a < 5; a++)
            for (let k = 0; k < 4; k++)
              if ((a + k) % 2 === 0) c.fillRect(i * 864 + a * 32, k * 32, 32, 32)
      } else {
        c.fillText('0' + n, 87, 96)
        wings(c, 943, 63, 85)
      }
    })
    for (const k of [-1, 1]) {
      const u = x + (k * w) / 2
      b.box(u, y + h / 2, s, 0.31, h, 0.48, last ? red : ink)
      b.box(u, y + 0.64, s, 0.4, 1.28, 0.54, red)
      b.box(u, y + 1.29, s, 0.41, 0.077, 0.55, white)
      b.shadow(u, y, s, 0.42, 0.55)
    }
    b.box(x, y + h - 0.45, s, w + 0.31, 0.97, 0.48, red)
    b.front(label, x, y + h - 0.45, s - 0.248, w, 0.97)
    b.box(x, y + 0.011, s, w, 0.018, 0.22, red)
    b.box(x, y + 0.011, s + 0.26, w, 0.018, 0.052, red)
  }
  for (let i = -1; i <= 6; i++) {
    const within = (o: { s: number }) => Math.floor(o.s / 105) === i
    decks.filter(within).forEach(deckArt)
    rails.filter(within).forEach(rail)
    units.filter(within).forEach(aircon)
    towers.filter(within).forEach(hut)
    obstacles.filter(within).forEach(feature)
    gates.forEach((g, n) => {
      if (n && within(g)) portal(g.x, g.y, g.s, n + 1, g.name)
    })
    if (within(finish)) {
      portal(finish.x, finish.y, finish.s, 7, 'FINISH')
      for (const k of [-1, 1]) for (let m = 0; m < 4; m++) flag(-12 + k * 7, -1.5, 659 + 5.7 * m, 1.36)
    }
    b.flush()
  }

  // A high lookout behind the starting deck frames the live title view.
  const Y = 11,
    S = -36
  b.box(0, Y - 0.59, S - 11, 21, 1.13, 22, white)
  b.floor(b.paint.ground, 0, Y, S - 11, 21, 22, 3.5, 3.67)
  b.facade(0, Y - 0.61, S - 11, 21, 88, 22, 1)
  launch(0, Y, S, 3.8, 6.4, 0.1)
  for (const k of [-1, 1]) {
    b.box(k * 6.44, Y + 0.16, S - 0.18, 8.12, 0.32, 0.33, steel)
    b.box(k * 6.44, Y + 0.33, S - 0.18, 8.2, 0.045, 0.38, white)
    b.shadow(k * 6.44, Y, S - 0.18, 8.12, 0.4)
    for (let m = 0; m < 6; m++)
      b.box(k * (2.81 + m * 1.43), Y + 0.78, S - 0.19, 0.058, 1.24, 0.058, steel)
    for (const h of [0.82, 1.38])
      b.pipe(k * 2.78, Y + h, S - 0.19, k * 10.38, Y + h, S - 0.19, 0.039, steel)
  }
  flag(3.12, Y, S - 0.82, 1.19, -0.54)
  mast(b, -3.38, Y, S - 0.73, 11.5)
  for (let j = 0; j < 3; j++)
    b.pipe(-6.1, Y + 0.18 + j * 0.26, S - 1.41, -2.47, Y + 0.18 + j * 0.26, S - 1.41, 0.113, red)
  b.flush()
  return (time: number, position: number) => {
    elapsed.value = time
    for (const mesh of flags) mesh.visible = Math.abs(-mesh.position.z - position) < 140
  }
}
