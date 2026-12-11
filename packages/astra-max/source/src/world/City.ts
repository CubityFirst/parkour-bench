import * as T from 'three'
import { crane } from './Crane'
import type { Course } from './Course'
import { DENSITY, HAZE } from './Atmosphere'
import { paint, randomSource, Scenery, WHITE, LIGHT, DARK, SLATE, METAL, RED } from './Scenery'
import vertexShader from './tower.vert?raw'
import fragmentShader from './tower.frag?raw'

interface Tower { x: number; y: number; z: number; w: number; d: number; type: number; base: number }

function reflections() {
  const r = randomSource(987)
  const texture = paint(1024, 512, g => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#2088da')
    sky.addColorStop(0.46, '#d3f3ff')
    sky.addColorStop(1, '#457cb7')
    g.fillStyle = sky
    g.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < 1024;) {
        const w = 12 + r() * 53, h = 135 + r() * 199 - i * 65
        g.fillStyle = i ? '#173961' : '#5687b3'
        g.fillRect(x, 512 - h, w, h)
        g.fillStyle = '#c6ecff45'
        g.fillRect(x + 2, 512 - h, w / 4, h)
        for (let y = 512 - h; y < 512; y += 7) g.fillRect(x, y, w, 2)
        x += w + r() * 6
      }
    }
  })
  texture.wrapS = T.RepeatWrapping
  texture.colorSpace = T.NoColorSpace
  return texture
}

export function wing(g: CanvasRenderingContext2D, color = '#fff') {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(1, 0)
  g.lineTo(.84, .19)
  g.lineTo(.17, .19)
  g.fill()
  g.beginPath()
  g.moveTo(.21, .245)
  g.lineTo(.79, .245)
  g.lineTo(.63, .435)
  g.lineTo(.37, .435)
  g.fill()
  g.beginPath()
  g.moveTo(.41, .49)
  g.lineTo(.59, .49)
  g.lineTo(.5, .603)
  g.fill()
}

function banner() {
  return paint(256, 768, g => {
    g.fillStyle = '#f21a29'
    g.fillRect(0, 0, 256, 768)
    g.save()
    g.translate(22, 74)
    g.scale(212, 212)
    wing(g)
    g.restore()
    g.strokeStyle = '#ff5361'
    g.lineWidth = 24
    for (let i = 0; i < 7; i++) {
      g.beginPath()
      g.moveTo(-20, 653 + i * 50)
      g.lineTo(280, 330 + i * 50)
      g.stroke()
    }
  })
}

export function buildCity(scene: T.Scene, art: Scenery, course: Course) {
  const rand = randomSource(80841)
  const pick = (min: number, max: number) => min + rand() * (max - min)
  const towers: Tower[] = []
  const add = (x: number, y: number, z: number, w: number, d: number, type: number, base = -80) => {
    towers.push({ x, y, z, w, d, type, base })
  }

  for (const [i, roof] of course.roofs.entries()) {
    add(roof.x, roof.y - 0.49, (roof.to + roof.from) * 0.5, roof.w - 0.42,
      roof.to - roof.from - 0.42, i % 3 ? 0 : 2)
  }

  art.city = true
  // A few recognisable landmarks give the bends and the home straight distinct skylines.
  function spire(x: number, y: number, z: number, w: number, d: number, type: number) {
    add(x, y, z, w, d, type)
    add(x - w * .08, y + w * .42, z, w * .72, d * .81, 1, y - 1)
    add(x - w * .16, y + w * .67, z, w * .42, d * .58, 3, y + w * .41)
    art.rod(x - w * .16, y + w * .95, z, .36, w * .63, WHITE)
    art.rod(x - w * .16, y + w * 1.27, z, .43, 1.4, RED)
    art.rod(x - w * .16, y + w * 1.39, z, .21, w * .21, WHITE)
    for (let i=0; i<4;i++) {
      art.box(x + w * (.26 - .15 * i), y+1.8, z-d*.5, .137, 5.6, .24, WHITE)
      art.box(x + w * (.26 - .15 * i), y+4.5, z-d*.5, .17, .21, .27, RED)
    }
    for (let i=0;i<3;i++) {
      art.box(x, y - .47 - i * .85, z, w+.3, .2, d+.3, LIGHT)
    }
    for (const side of [-1, 1]) {
      art.box(x + side * (w * .5 - .75), y * .5, z - d * .5, 1.45, y + 5, .9, WHITE)
    }
  }
  spire(-29, 33, 130, 24, 24, 1)
  spire(39, 27, 112, 25, 28, 3)
  spire(83, 88, 259, 31, 32, 1)
  spire(-28, 72, 417, 30, 30, 1)
  spire(58, 54, 605, 31, 28, 3)
  spire(22, 83, 798, 38, 42, 1)
  add(30, 10.5, 46, 23, 24, 0)
  add(-27, 3.5, 37, 25, 21, 1)
  art.box(-27, 3.58, 37, 25.22, .35, 21.44, WHITE)
  art.box(-28, 4.11, 37, 13, .93, 11, METAL)
  art.box(-28, 4.62, 37, 13.48, .13, 11.22, WHITE)
  for (const x of [-31,-29,-27,-25]) {
    art.box(x, 5.08, 36, 1.72, .91, 2.5, LIGHT)
    art.box(x, 5.1, 34.73, 1.57, .65, .06, SLATE)
    art.rod(x, 5.56, 36, 1.23, .08, DARK)
  }
  for (const z of [27, 32, 37, 42, 47]) art.box(-14.6, 4.06, z, .058, 1.07, .059, METAL)
  art.box(-14.6, 4.57, 37, .074, .092, 20.24, WHITE)
  art.box(-14.6, 4.11, 37, .069, .054, 20.24, METAL)
  add(2, 13, 734, 51, 29, 0)
  add(-16, 53, 779, 24, 30, 3)
  art.graphic('cityFlag', banner, 24.3, .2, 33.9, 6.5, 19)
  art.box(30, 10.6, 46, 23.5, .66, 24.6, WHITE)

  const open = (x: number, z: number, w: number, d: number) =>
    towers.every(t => Math.abs(x - t.x) > (w + t.w) / 2 + 3.6 || Math.abs(z - t.z) > (d + t.d) / 2 + 3.6) &&
    course.bridges.every(b => Math.abs(x - b.x) > (w + b.w) / 2 + 4 || Math.abs(z - b.z) > (d + b.d) / 2 + 4)

  const line = (z: number) => z > 175 && z < 382 ? 35 : 3
  // Several city blocks, with avenues below and smaller rooftops beside the course.
  for (let row = -10; row <= 33; row++) {
    for (let col = -10; col <= 10; col++) {
      const x = col * 32 + 2 + pick(-2, 2), z = row * 32 + 4 + pick(-2, 2)
      const w = pick(17, 27), d = pick(16, 27)
      const dist = Math.abs(x - line(z))
      if (!open(x, z, w, d)) continue
      const type = Math.floor(rand() * 4)
      let y = pick(-27, 14) + Math.min(dist * .165, 32)
      if (dist > 52 && rand() > .46) y += pick(12, 79)
      if ((z < -50 || z > 725) && rand() > .47) y += pick(15, 70)
      if (type === 0) y *= .63
      if (dist < 51 && z < 180) y = -Math.abs(y * .7) - 1
      add(x, y, z, w, d, type)
      if (dist > 180 || z > 879 || z < -175) continue
      art.box(x, y, z, w + .44, .71, d + .44, WHITE)
      art.box(x, y + 1.45, z, w * .61, 2.8, d * .47, LIGHT)
      art.box(x, y + 2.95, z, w * .64, .2, d * .49, WHITE)
      art.box(x, y + 1.54, z - d * .24, w * .57, 1.32, .18, SLATE)
      if (rand() > .5) {
        art.rod(x - 2, y + 7, z, .21, 14, METAL)
        art.rod(x + 1, y + 4.7, z, .16, 8.3, WHITE)
        art.box(x - 2, y + 14, z, .42, .42, .42, RED)
      }
      if (dist < 100) {
        const side = x < line(z) ? 1 : -1
        for (let i = -1; i <= 1; i++) {
          art.box(x + i * 4, y + .87, z - d * .368, 3.4, 1.18, 2.6, METAL)
          art.box(x + i * 4, y + 1.48, z - d * .368, 3.48, .19, 2.64, WHITE)
          art.box(x + i * 4, y + .8, z - d * .368 - 1.34, 2.75, .65, .1, SLATE)
        }
        if (rand() < .29) {
          art.graphic('cityFlag', banner, x + side * (w / 2 + .07), y - 8, z, 5.4, 15.7, side * Math.PI / 2)
        }
        if (rand() < .44) {
          const accent = rand() < .5 ? 0x1e93c1 : 0xf69127
          for (const offset of [0, 1]) art.box(x, y - 6 - offset * 4, z, w + .65, .78, d + .65, accent)
        }
      }
    }
  }

  // Lower service buildings fill the view down between the high-rises.
  for (let z = -10; z < 725; z += 13) {
    for (const side of [-1, 1]) {
      const x = line(z) + side * pick(14.5, 23)
      if (!open(x, z, 10, 9)) continue
      const y = pick(-29, -5)
      add(x, y, z, 10, 9, 2)
      art.box(x, y + .12, z, 10.3, .45, 9.3, LIGHT)
      art.box(x, y + 1.15, z, 7, 2, 4, METAL)
    }
  }
  art.box(0, -63, 345, 1100, .5, 1680, SLATE)
  for (let x = -77; x < 90; x += 32) {
    art.box(x, -62.6, 345, 7.35, .2, 1000, DARK)
    for (let z = -20; z < 730; z += 4.25) art.box(x, -62.45, z, .17, .04, 2, LIGHT)
  }
  for (const [x, y, z, end] of [[-29, 17, 260, 67], [-40, 12, 486, 57], [-39, 20, 705, 44]]) {
    add((x + end) / 2, y, z, end - x, 5, 1, y - 3.9)
    art.box((x + end) / 2, y, z, end - x + .3, .36, 5.4, WHITE)
    art.box((x + end) / 2, y - 4, z, end - x + .3, .66, 5.4, METAL)
    for (const px of [x + 1, end - 1]) art.box(px, y / 2 - 32, z, 2, y + 65, 4.5, LIGHT)
  }
  // Red-and-white construction cranes break up the vertical skyline.
  for (const [x,y,z] of [[-55, 30, 84], [92, 38, 313], [-64, 32, 576]]) {
    crane(art, x, y, z)
  }
  art.city = false

  const data = new Float32Array(towers.length * 4)
  const geo = new T.BoxGeometry()
  geo.setAttribute('facade', new T.InstancedBufferAttribute(data, 4))
  const mat = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: {
    haze: { value: new T.Color(HAZE) }, fogDensity: { value: DENSITY }, reflection: { value: reflections() },
  } })
  const mesh = new T.InstancedMesh(geo, mat, towers.length)
  towers.forEach(({ x, y, z, w, d, type, base }, i) => {
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(w, y - base, d).setPosition(x, (y + base) / 2, -z))
    data.set([type, pick(1.85, 2.65), pick(3.32, 4.1), pick(0, 599)], i * 4)
  })
  scene.add(mesh)
}

