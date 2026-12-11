import {
  CanvasTexture, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'

export const color = {
  red: 0xf7192b, shadowRed: 0xa91022, white: 0xf4f8fc, ivory: 0xe7edf3, zinc: 0xa3b6c8,
  steel: 0x7d94a8, grey: 0x607183, iron: 0x35485d, seam: 0x192a3a, black: 0x0d1521,
}
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void
const random = randomSequence(1793)

export function paintMap(w: number, h: number, paint: Draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  paint(c, w, h)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

function grain(c: CanvasRenderingContext2D, amount: number) {
  const data = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  for (let i = 0; i < data.data.length; i += 4) {
    const d = (random() - 0.5) * amount
    for (let ch = 0; ch < 3; ch++) data.data[i + ch] += d
  }
  c.putImageData(data, 0, 0)
}

function bolt(c: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  c.fillStyle = '#28333f80'
  c.beginPath()
  c.arc(x, y, 4 * scale, 0, 2 * Math.PI)
  c.fill()
  c.fillStyle = '#c9d4db'
  c.beginPath()
  c.arc(x, y + scale, 2.5 * scale, 0, 2 * Math.PI)
  c.fill()
  c.fillStyle = '#485765'
  c.fillRect(x - scale, y, 2 * scale, 1.5 * scale)
}

function chevron(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stroke: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + w / 2, y + h)
  c.lineTo(x + w / 2, y + h + stroke)
  c.lineTo(x, y + stroke)
  c.lineTo(x - w / 2, y + h + stroke)
  c.lineTo(x - w / 2, y + h)
  c.closePath()
  c.fill()
}

function rooftop() {
  const map = paintMap(1024, 1024, (c, w) => {
    c.fillStyle = '#eef1f3'
    c.fillRect(0, 0, w, w)
    for (let i = 0; i < 1400; i++) {
      const x = random() * w, y = random() * w, r = random() * 84 + 24
      const fill = c.createRadialGradient(x, y, 0, x, y, r)
      fill.addColorStop(0, random() < 0.45 ? '#7383960d' : '#ffffff67')
      fill.addColorStop(1, '#ffffff00')
      c.fillStyle = fill
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (const x of [0, 512]) for (const y of [0, 512]) {
      c.fillStyle = 'rgba(77,102,135,' + random() * 0.052 + ')'
      c.fillRect(x, y, 512, 512)
      c.strokeStyle = '#95a5b422'
      c.lineWidth = 12
      c.strokeRect(x, y, 512, 512)
      c.strokeStyle = '#546579ad'
      c.lineWidth = 1.7
      c.strokeRect(x, y, 512, 512)
      c.strokeStyle = '#fff'
      c.lineWidth = 1.15
      c.strokeRect(x + 2, y + 2, 509, 509)
      for (const i of [14, 498]) for (const j of [14, 498]) bolt(c, x + i, y + j, 0.76)
    }
    c.fillStyle = '#243b491a'
    for (let i = 0; i < 9500; i++) c.fillRect(w * random(), w * random(), random() * 1.9, random() * 2)
    grain(c, 15)
  })
  map.wrapS = map.wrapT = RepeatWrapping
  const material = new MeshStandardMaterial({ map, roughness: 0.81 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vMapUv = (modelMatrix * instanceMatrix * vec4(position, 1.)).xz / 5.4;`)
  }
  return material
}

function jumpPanel() {
  const map = paintMap(1024, 1024, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, 0, h)
    base.addColorStop(0, '#ff1425')
    base.addColorStop(1, '#ea0c1d')
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(91,4,14,.32)'
    for (const x of [12, 1008]) c.fillRect(x, 0, 4, h)
    c.fillRect(0, 1006, w, 3)
    c.fillRect(0, 17, w, 3)
    c.fillStyle = '#fffaf5'
    chevron(c, 512, 187, 466, 155, 99)
    chevron(c, 512, 393, 466, 155, 99)
    c.fillStyle = '#ffe8ddbb'
    for (const x of [46, 972]) {
      c.fillRect(x, 62, 6, 780)
      for (let i = 0; i < 5; i++) c.fillRect(x, 870 + 19 * i, 6, 10)
    }
    for (const x of [29, 995]) {
      for (let i = 0; i < 10; i++) bolt(c, x, 38 + i * 105, 1.13)
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = random() < 0.5 ? '#61030816' : '#ffb2b217'
      c.fillRect(w * random(), h * random(), random() * 2.1, random() * 4.8)
    }
    grain(c, 12)
  })
  return new MeshStandardMaterial({ map, roughness: 0.6 })
}

function fan() {
  const map = paintMap(512, 512, c => {
    c.fillStyle = '#b9c9cf'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    const circle = (r: number) => { c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI) }
    c.fillStyle = '#0e2031'
    circle(250)
    c.fill()
    c.strokeStyle = '#8396a8'
    c.lineWidth = 8
    c.stroke()
    for (let i = 0; i < 9; i++) {
      c.rotate(2 * Math.PI / 9)
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-20, 42, -55, 121, -5, 216)
      c.bezierCurveTo(27, 249, 123, 191, 95, 162)
      c.quadraticCurveTo(34, 123, 0, 0)
      c.fillStyle = '#455669'
      c.fill()
    }
    c.strokeStyle = '#9babb7'
    for (let r = 30; r < 250; r += 12) {
      c.lineWidth = 2.5
      circle(r)
      c.stroke()
    }
    c.fillStyle = '#546477'
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      c.fillRect(-3, 0, 6, 245)
    }
    circle(37)
    c.fill()
    c.stroke()
  })
  return new MeshStandardMaterial({ map, roughness: 0.7 })
}

function underShadow() {
  const map = paintMap(128, 128, (c, w) => {
    const pixels = c.createImageData(w, w)
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const u = Math.max(0, (Math.abs(i - 64) - 33) / 31)
      const v = Math.max(0, (Math.abs(j - 64) - 33) / 31)
      const off = (j * w + i) * 4
      pixels.data.set([15, 41, 79, Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 2.6) * 204], off)
    }
    c.putImageData(pixels, 0, 0)
  })
  return new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
}

function print(width: number, height: number, draw: Draw, transparent = true) {
  const map = paintMap(width, height, draw)
  return new MeshStandardMaterial({
    map, roughness: 0.78, transparent, depthWrite: !transparent, side: DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
}

export class Materials {
  readonly roof = rooftop()
  readonly ramp = jumpPanel()
  readonly fan = fan()
  readonly shadow = underShadow()
  readonly arrow = print(512, 512, c => {
    c.fillStyle = '#fff'
    chevron(c, 256, 36, 466, 145, 88)
    chevron(c, 256, 243, 466, 145, 88)
  })
  readonly direction = print(512, 512, c => {
    c.fillStyle = '#fff'
    c.fill(new Path2D('M220 490V193L72 342V230L256 40L440 230V342L292 193V490Z'))
  })
  readonly grille = print(512, 512, c => {
    for (let i = 0; i < 512; i += 16) {
      c.fillStyle = '#1b2c3d'
      c.fillRect(0, i, 512, 16)
      c.fillStyle = '#718397'
      c.fillRect(0, i + 8, 512, 8)
      c.fillStyle = '#94a4b2'
      c.fillRect(0, i + 13, 512, 2)
    }
    c.fillStyle = '#b2bdc7'
    for (let x = 0; x < 513; x += 128) c.fillRect(x - 3, 0, 6, 512)
  }, false)
  readonly grate = print(512, 512, c => {
    c.fillStyle = '#172535'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i <= 512; i += 16) {
      c.fillStyle = '#708395'
      c.fillRect(i - 2, 0, 4, 512)
      c.fillRect(0, i - 2, 512, 4)
      c.fillStyle = '#c2cdda'
      c.fillRect(i - 1, 0, 1.5, 512)
      c.fillRect(0, i - 1, 512, 1.5)
    }
  }, false)
  readonly stripes = print(512, 64, c => {
    c.fillStyle = '#fff'
    c.transform(1, 0, -0.5, 1, 0, 0)
    for (let i = 0; i < 580; i += 64) c.fillRect(i, 0, 32, 64)
  })
  readonly logo = print(256, 256, c => {
    c.fillStyle = '#fff'
    c.scale(4, 4)
    c.fill(new Path2D('M2 32 40 4h17L39 24h21L22 60H5l24-28z'))
  })
  readonly finish = print(1024, 128, c => {
    c.fillStyle = '#ef1529'
    c.fillRect(0, 0, 1024, 128)
    c.fillStyle = '#fff'
    c.font = 'italic 800 112px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.fillText('F I N I S H', 512, 101)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
      if ((i + j) % 2 === 0) continue
      c.fillRect(i * 32, j * 32, 32, 32)
      c.fillRect(992 - i * 32, j * 32, 32, 32)
    }
  }, false)
  private labels = new Map<string, MeshStandardMaterial>()

  number(n: string) {
    if (!this.labels.has(n)) {
      this.labels.set(n, print(256, 256, c => {
        c.fillStyle = '#fff'
        c.font = 'italic 800 246px "Barlow Condensed", sans-serif'
        c.textAlign = 'center'
        c.fillText(n, 119, 213)
      }))
    }
    return this.labels.get(n)!
  }
}
