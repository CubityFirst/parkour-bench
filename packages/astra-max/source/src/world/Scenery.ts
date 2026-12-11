import * as T from 'three'

export const RED = 0xff1627
export const RED_DARK = 0xa50b1d
export const WHITE = 0xf7f9fc
export const LIGHT = 0xd6e0ea
export const METAL = 0x98acbf
export const SLATE = 0x54687d
export const DARK = 0x25384a
export const BLACK = 0x152332

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function concrete() {
  const rand = randomSource(4242)
  const tex = paint(1024, 1024, g => {
    g.fillStyle = '#edf0f3'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 1300; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(108,128,149,.013)' : 'rgba(255,255,255,.065)'
      g.fillRect(rand() * 1024, rand() * 1024, rand() * 140, rand() * 99)
    }
    const data = g.getImageData(0, 0, 1024, 1024)
    for (let i = 0; i < data.data.length; i += 4) {
      const n = (rand() - 0.5) * 15 - (rand() > 0.997 ? 36 : 0)
      for (let j = 0; j < 3; j++) data.data[i + j] += n
    }
    g.putImageData(data, 0, 0)
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 4; i++) {
        const y = 256 * i
        g.fillStyle = 'rgba(109,123,141,0.37)'
        g.fillRect(0, y, 1024, 1.4)
        g.fillStyle = '#fcfdff'
        g.fillRect(0, y + 1.5, 1024, 1.5)
        for (let x = 0; x < 1024; x += 256) {
          g.fillStyle = 'rgba(94,106,116,.3)'
          g.fillRect(x + 8, y + 8, 2, 2)
          g.fillRect(x + 246, y + 8, 2, 2)
        }
      }
      g.translate(1024, 0)
      g.rotate(Math.PI / 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function contact() {
  return paint(128, 128, g => {
    const im = g.createImageData(128, 128)
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const i = (y * 128 + x) * 4
        const dx = Math.max(0, Math.abs(x - 63.5) - 36) / 28
        const dy = Math.max(0, Math.abs(y - 63.5) - 36) / 28
        im.data[i] = 9
        im.data[i + 1] = 31
        im.data[i + 2] = 55
        im.data[i + 3] = Math.max(0, 1 - Math.hypot(dx, dy)) ** 2 * 135
      }
    }
    g.putImageData(im, 0, 0)
  })
}

type Batch = {
  geometry: T.BufferGeometry
  material: T.Material
  matrices: T.Matrix4[]
  colors: T.Color[]
  shadows: boolean
}

/** All models are authored in course space. Convert the forward axis here. */
export class Scenery {
  private batches = new Map<string, Batch>()
  private boxGeometry = new T.BoxGeometry()
  private planeGeometry = new T.PlaneGeometry()
  private cylinderGeometry = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  private paintMaterial = new T.MeshLambertMaterial()
  private deckMaterial = new T.MeshLambertMaterial({ map: concrete() })
  private shadeMaterial = new T.MeshBasicMaterial({ map: contact(), transparent: true, depthWrite: false })
  private materials = new Map<string, T.MeshLambertMaterial>()
  private dummy = new T.Object3D()
  city = false

  constructor(private scene: T.Scene) {
    this.paintMaterial.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'if(diffuseColor.r > .32 && diffuseColor.g < .06) outgoingLight += diffuseColor.rgb * .38;\n#include <opaque_fragment>')
    }
    this.deckMaterial.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv = (instanceMatrix * vec4(position, 1.0)).xz / 10.0;')
    }
  }

  private place(geo: T.BufferGeometry, mat: T.Material, color: number,
    x: number, y: number, z: number, w: number, h: number, d: number,
    rx = 0, ry = 0, rz = 0, shadows = true) {
    const key = [geo.id, mat.uuid, this.city ? 'city' : 'course', Math.floor(z / (this.city ? 230 : 95))].join('/')
    let batch = this.batches.get(key)
    if (!batch) {
      batch = { geometry: geo, material: mat, matrices: [], colors: [], shadows: shadows && !this.city }
      this.batches.set(key, batch)
    }
    const o = this.dummy
    o.position.set(x, y, -z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    batch.matrices.push(o.matrix.clone())
    batch.colors.push(new T.Color(color))
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, rx = 0, ry = 0, rz = 0) {
    this.place(this.boxGeometry, this.paintMaterial, color, x, y, z, w, h, d, rx, ry, rz)
  }

  rod(x: number, y: number, z: number, diameter: number, length: number, color: number, axis: 'x'|'y'|'z' = 'y') {
    const q = Math.PI / 2
    this.place(this.cylinderGeometry, this.paintMaterial, color, x, y, z, diameter, length, diameter,
      axis === 'z' ? q : 0, 0, axis === 'x' ? q : 0)
  }

  beam(a: number[], b: number[], size: number, color: number) {
    const [dx, dy, dz] = b.map((v, i) => v - a[i])
    const length = Math.hypot(dx, dy, dz)
    this.box(a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2, size, size, length, color,
      Math.asin(dy / length), Math.atan2(-dx, dz))
  }

  deck(x: number, y: number, z: number, w: number, d: number) {
    this.place(this.planeGeometry, this.deckMaterial, 0xffffff, x, y, z, w, d, 1, -Math.PI / 2, 0, 0, false)
  }

  shade(x: number, y: number, z: number, w: number, d: number) {
    this.place(this.planeGeometry, this.shadeMaterial, 0xffffff, x, y + 0.009, z, w * 1.55 + 0.25, d * 1.55 + 0.25, 1, -Math.PI / 2, 0, 0, false)
  }

  graphic(name: string, make: () => T.Texture, x: number, y: number, z: number, w: number, h: number,
    yaw = 0, ground = false, color = 0xffffff) {
    if (!this.materials.has(name)) {
      this.materials.set(name, new T.MeshLambertMaterial({ map: make(), alphaTest: 0.44 }))
    }
    this.place(this.planeGeometry, this.materials.get(name)!, color, x, y, z, w, h, 1, ground ? -Math.PI / 2 : 0, yaw, 0, false)
  }

  finish() {
    for (const b of this.batches.values()) {
      const mesh = new T.InstancedMesh(b.geometry, b.material, b.matrices.length)
      b.matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, b.colors[i])
      })
      mesh.castShadow = b.shadows
      mesh.receiveShadow = b.material !== this.shadeMaterial
      mesh.computeBoundingSphere()
      this.scene.add(mesh)
    }
    this.batches.clear()
  }
}

