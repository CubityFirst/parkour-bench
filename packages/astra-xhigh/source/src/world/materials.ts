import * as T from 'three'

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function painted(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
  repeat = false,
) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function concrete() {
  const rand = random(146)
  return painted(
    1024,
    1024,
    (c) => {
      c.fillStyle = '#e5e8ea'
      c.fillRect(0, 0, 1024, 1024)
      for (let i = 0; i < 5500; i++) {
        const x = rand() * 1024,
          y = rand() * 1024,
          r = rand() ** 4 * 49 + 1
        const g = c.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, rand() > 0.5 ? 'rgba(90,100,120,.046)' : 'rgba(255,255,255,.15)')
        g.addColorStop(1, 'rgba(200,215,230,0)')
        c.fillStyle = g
        c.fillRect(x - r, y - r, r * 2, r * 2)
      }
      const data = c.getImageData(0, 0, 1024, 1024)
      for (let i = 0; i < data.data.length; i += 4) {
        const n = (rand() - 0.5) * 12 - (rand() > 0.996 ? rand() * 50 : 0)
        for (let k = 0; k < 3; k++) data.data[i + k] += n
      }
      c.putImageData(data, 0, 0)
      for (let i = 0; i < 2; i++) {
        for (let y = 0; y < 1024; y += 512) {
          c.fillStyle = 'rgba(110,130,150,.16)'
          c.fillRect(0, y, 1024, 5)
          c.fillStyle = '#8f9baa'
          c.fillRect(0, y, 1024, 1.6)
          c.fillStyle = '#fff'
          c.fillRect(0, y + 2, 1024, 1.3)
          for (let x = 0; x < 1024; x += 512)
            for (const offset of [18, 494]) {
              c.fillStyle = '#98a7b4'
              c.beginPath()
              c.arc(x + offset, y + 20, 2.3, 0, Math.PI * 2)
              c.fill()
            }
        }
        c.translate(0, 1024)
        c.rotate(-Math.PI / 2)
      }
    },
    true,
  )
}

function facade(kind: number) {
  const rand = random(32 + kind)
  const metal = ['#eaf3f9', '#acbfd0', '#4387ac', '#b6ddef', '#d0e4f2'][kind]
  const glass = ['#3b5670', '#19334f', '#1f6590', '#428fba', '#186695'][kind]
  const band = [48, 30, 7, 4, 16][kind]
  return painted(
    768,
    1536,
    (c) => {
      const grad = c.createLinearGradient(0, 0, 120, 1536)
      grad.addColorStop(0, '#94ceeb')
      grad.addColorStop(0.35, glass)
      grad.addColorStop(0.76, '#122f50')
      grad.addColorStop(1, '#315980')
      c.fillStyle = grad
      c.fillRect(0, 0, 768, 1536)
      // Reflected tower silhouettes behind the mullions.
      for (let i = 0; i < 21; i++) {
        const x = rand() * 768,
          y = 180 + rand() * 1000,
          w = 25 + rand() * 180
        c.fillStyle = rand() > 0.45 ? '#13294540' : '#78b6d23a'
        c.fillRect(x, y, w, 1536)
        c.fillStyle = '#d6f7ff35'
        c.fillRect(x, y, w * 0.08, 1536)
        for (let j = y; j < 1536; j += 19) c.fillRect(x, j, w, 2)
      }
      for (let x = 0; x < 768; x += 48) {
        c.fillStyle = rand() > 0.6 ? '#d6f5ff23' : '#13284913'
        c.fillRect(x, 0, 48, 1536)
        for (let y = 0; y < 1536; y += 96) {
          c.fillStyle = rand() > 0.4 ? '#12244128' : '#d3f2ff24'
          c.fillRect(x, y, 48, 96)
          if (rand() > 0.78) {
            c.fillStyle = '#d9ebf045'
            c.fillRect(x, y + band, 48, rand() * (96 - band))
          }
          c.fillStyle = '#18273770'
          c.fillRect(x, y, 3, 96)
          c.fillStyle = kind === 0 ? metal : '#c6e0ec91'
          c.fillRect(x, y, kind === 0 ? 10 : 1.8, 96)
        }
      }
      for (let y = 0; y < 1536; y += 96) {
        c.fillStyle = '#0d284587'
        c.fillRect(0, y, 768, band + 6)
        c.fillStyle = metal
        c.fillRect(0, y, 768, band)
        c.fillStyle = '#fff9'
        c.fillRect(0, y, 768, 2)
        c.fillStyle = '#576b8370'
        c.fillRect(0, y + band - 3, 768, 3)
        for (let x = 0; x < 768; x += 96) c.fillRect(x, y, 1, band)
      }
      if (kind === 3)
        for (let x = 0; x < 768; x += 96) {
          c.fillStyle = '#e9f7fe'
          c.fillRect(x, 0, 6, 1536)
          c.fillStyle = '#2c6085'
          c.fillRect(x + 6, 0, 4, 1536)
        }
    },
    true,
  )
}

function skyMap() {
  const seed = random(455)
  const data = Float32Array.from({ length: 65536 }, () => seed())
  function noise(x: number, y: number) {
    const a = Math.floor(x),
      b = Math.floor(y)
    let u = x - a,
      v = y - b
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    const i = (b & 255) * 256,
      j = ((b + 1) & 255) * 256,
      l = a & 255,
      r = (a + 1) & 255
    return (
      (1 - v) * ((1 - u) * data[i + l] + u * data[i + r]) + v * ((1 - u) * data[j + l] + u * data[j + r])
    )
  }
  const w = 2048,
    h = 768
  return painted(w, h, (c) => {
    const image = c.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      const t = (y / h - 0.5) * Math.PI
      const elevation = Math.max(0.001, -t)
      const fade = Math.exp(-elevation * 3.6)
      for (let x = 0; x < w; x++) {
        const angle = (x / w) * Math.PI * 2
        const glow = Math.max(0, Math.cos(angle - 1.22) * Math.cos(t + 0.42)) ** 10
        const i = (y * w + x) * 4
        let white = 0
        if (t < 0 && t > -1.24) {
          const u = 38 + (Math.sin(angle) * 3.1) / (elevation + 0.1),
            v = 56 + (Math.cos(angle) * 3.1) / (elevation + 0.1)
          let n = 0,
            a = 0.52
          for (let k = 1; k <= 64; k *= 2) {
            n += a * noise(u * k, v * k)
            a *= 0.51
          }
          white =
            Math.max(0, Math.min(1, (n - 0.48 - elevation * 0.11) * 6.5)) *
            Math.min(1, elevation * 14) *
            Math.min(1, (1.24 - elevation) * 2) *
            0.91
        }
        const r = 12 + 197 * fade + 146 * glow,
          g = 129 + 106 * fade + 84 * glow,
          b = 222 + 31 * fade + 39 * glow
        image.data[i] = r + (260 - r) * white
        image.data[i + 1] = g + (264 - g) * white
        image.data[i + 2] = b + (265 - b) * white
        image.data[i + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
}
export function sky() {
  const shell = new T.Mesh(
    new T.SphereGeometry(490, 64, 32),
    new T.MeshBasicMaterial({
      map: skyMap(),
      side: T.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  shell.renderOrder = -50
  return shell
}
export function shadowMap() {
  return painted(128, 128, (c) => {
    const v = c.createImageData(128, 128)
    for (let x = 0; x < 128; x++)
      for (let y = 0; y < 128; y++) {
        const d = Math.max(Math.abs(x - 64), Math.abs(y - 64)) / 64
        v.data[4 * (x + y * 128) + 3] = Math.max(0, Math.min(1, (1 - d) * 3.7)) ** 2 * 142
      }
    c.putImageData(v, 0, 0)
  })
}
export function materials() {
  const flat = new T.MeshLambertMaterial({ color: 0xffffff })
  const ground = new T.MeshLambertMaterial({ map: concrete() })
  const ao = new T.MeshBasicMaterial({
    map: shadowMap(),
    transparent: true,
    depthWrite: false,
    color: 0x142f49,
  })
  const glass = Array.from({ length: 5 }, (_, i) => {
    const map = facade(i)
    return new T.MeshPhongMaterial({
      map,
      emissive: 0x4b6980,
      emissiveMap: map,
      specular: 0x6b93b0,
      shininess: 31,
    })
  })
  return { flat, ground, ao, glass }
}
