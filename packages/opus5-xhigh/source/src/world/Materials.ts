import * as THREE from 'three'

/* ============================================================
   Procedural canvas textures.
   No external assets: everything the city is made of is drawn
   at load time into small canvases.
   ============================================================ */

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function finish(c: HTMLCanvasElement, repeat = 1): THREE.Texture {
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.repeat.set(repeat, repeat)
  return tex
}

/** Flat panelled concrete — the bread and butter of every rooftop. */
function concreteTexture(base: string, line: string, speckle: number): THREE.Texture {
  const [c, ctx] = canvas(256)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)

  // fine grain
  const img = ctx.getImageData(0, 0, 256, 256)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * speckle
    d[i] = Math.min(255, Math.max(0, d[i] + n))
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n))
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n))
  }
  ctx.putImageData(img, 0, 0)

  // panel seams
  ctx.strokeStyle = line
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0.5)
  ctx.lineTo(256, 0.5)
  ctx.moveTo(0.5, 0)
  ctx.lineTo(0.5, 256)
  ctx.stroke()
  ctx.strokeStyle = line
  ctx.globalAlpha = 0.45
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 128.5)
  ctx.lineTo(256, 128.5)
  ctx.moveTo(128.5, 0)
  ctx.lineTo(128.5, 256)
  ctx.stroke()
  ctx.globalAlpha = 1
  return finish(c)
}

/** Office windows: dark glazing bands separated by pale spandrel. */
function facadeTexture(
  wall: string,
  glass: string,
  glassAlt: string,
  rows = 4,
  cols = 4,
): THREE.Texture {
  const [c, ctx] = canvas(256)
  const cw = 256 / cols
  const ch = 256 / rows
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const t = Math.random()
      ctx.fillStyle = t > 0.78 ? glassAlt : glass
      ctx.globalAlpha = 0.82 + Math.random() * 0.18
      ctx.fillRect(x * cw + cw * 0.12, y * ch + ch * 0.18, cw * 0.76, ch * 0.5)
    }
  }
  ctx.globalAlpha = 1
  // horizontal floor slabs
  ctx.fillStyle = wall
  for (let y = 0; y < rows; y++) {
    ctx.fillRect(0, y * ch + ch * 0.68, 256, Math.max(2, ch * 0.14))
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.10)'
  ctx.lineWidth = 1
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath()
    ctx.moveTo(0, y * ch + 0.5)
    ctx.lineTo(256, y * ch + 0.5)
    ctx.stroke()
  }
  return finish(c)
}

/** Dark steel grating, straight out of the reference rooftops. */
function grateTexture(): THREE.Texture {
  const [c, ctx] = canvas(128)
  ctx.fillStyle = '#23272b'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#51585e'
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillRect(x * 16 + 2, y * 16 + 2, 12, 12)
    }
  }
  ctx.fillStyle = '#1a1d20'
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillRect(x * 16 + 4, y * 16 + 4, 8, 8)
    }
  }
  return finish(c)
}

/** Diagonal hazard stripes used to flag wall-run surfaces. */
function stripeTexture(a: string, b: string): THREE.Texture {
  const [c, ctx] = canvas(128)
  ctx.fillStyle = a
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = b
  ctx.lineWidth = 26
  ctx.beginPath()
  for (let i = -128; i < 256; i += 52) {
    ctx.moveTo(i, -10)
    ctx.lineTo(i + 138, 138)
  }
  ctx.stroke()
  return finish(c)
}

export class MaterialLibrary {
  private readonly textures: THREE.Texture[] = []
  private readonly materials: THREE.Material[] = []

  readonly roof: THREE.MeshStandardMaterial
  readonly roofEdge: THREE.MeshStandardMaterial
  readonly facade: THREE.MeshStandardMaterial
  readonly facadeDark: THREE.MeshStandardMaterial
  readonly glass: THREE.MeshStandardMaterial
  readonly white: THREE.MeshStandardMaterial
  readonly greyLight: THREE.MeshStandardMaterial
  readonly greyMid: THREE.MeshStandardMaterial
  readonly greyDark: THREE.MeshStandardMaterial
  readonly metal: THREE.MeshStandardMaterial
  readonly red: THREE.MeshStandardMaterial
  readonly redDark: THREE.MeshStandardMaterial
  readonly redGlow: THREE.MeshStandardMaterial
  readonly orange: THREE.MeshStandardMaterial
  readonly flagCloth: THREE.MeshStandardMaterial
  readonly grate: THREE.MeshStandardMaterial
  readonly stripe: THREE.MeshStandardMaterial

  constructor() {
    const roofTex = this.keep(concreteTexture('#eef1f3', '#c3cbd1', 16))
    const wallTex = this.keep(concreteTexture('#e4e9ec', '#c8d0d6', 11))
    const facadeTex = this.keep(facadeTexture('#eceff2', '#8fb6cf', '#b8d3e4', 5, 5))
    const facadeDarkTex = this.keep(facadeTexture('#cfd7dd', '#5d7f99', '#7fa0b7', 6, 6))
    const glassTex = this.keep(facadeTexture('#c3d9e8', '#6ca2c8', '#9ec8e2', 7, 7))
    const grateTex = this.keep(grateTexture())
    const stripeTex = this.keep(stripeTexture('#e8ebee', '#d8231a'))

    this.roof = this.keepMat(
      new THREE.MeshStandardMaterial({ map: roofTex, color: 0xffffff, roughness: 0.93, metalness: 0.02 }),
    )
    this.roofEdge = this.keepMat(
      new THREE.MeshStandardMaterial({ map: wallTex, color: 0xf7f9fa, roughness: 0.88, metalness: 0.02 }),
    )
    this.facade = this.keepMat(
      new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.6, metalness: 0.08 }),
    )
    this.facadeDark = this.keepMat(
      new THREE.MeshStandardMaterial({ map: facadeDarkTex, roughness: 0.52, metalness: 0.12 }),
    )
    this.glass = this.keepMat(
      new THREE.MeshStandardMaterial({
        map: glassTex,
        color: 0xdfeef8,
        roughness: 0.14,
        metalness: 0.72,
        envMapIntensity: 1.25,
      }),
    )
    this.white = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.82, metalness: 0.03 }),
    )
    this.greyLight = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0xcdd4d9, roughness: 0.8, metalness: 0.05 }),
    )
    this.greyMid = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0x9aa3aa, roughness: 0.72, metalness: 0.15 }),
    )
    this.greyDark = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0x4f575e, roughness: 0.7, metalness: 0.2 }),
    )
    this.metal = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0xb6bdc3, roughness: 0.34, metalness: 0.78 }),
    )
    this.red = this.keepMat(
      new THREE.MeshStandardMaterial({
        color: 0xde2a1e,
        roughness: 0.55,
        metalness: 0.0,
        // A touch of self-illumination so route markers stay vivid red in
        // shadow instead of sinking to maroon.
        emissive: 0x80120b,
        emissiveIntensity: 0.42,
      }),
    )
    this.redDark = this.keepMat(
      new THREE.MeshStandardMaterial({
        color: 0xb5190f,
        roughness: 0.62,
        emissive: 0x5a0d07,
        emissiveIntensity: 0.3,
      }),
    )
    this.redGlow = this.keepMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3326,
        roughness: 0.45,
        emissive: 0xd41409,
        emissiveIntensity: 0.75,
      }),
    )
    this.orange = this.keepMat(
      new THREE.MeshStandardMaterial({ color: 0xf2741c, roughness: 0.6, metalness: 0.05 }),
    )
    this.flagCloth = this.keepMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2741c,
        roughness: 0.75,
        side: THREE.DoubleSide,
      }),
    )
    this.grate = this.keepMat(
      new THREE.MeshStandardMaterial({ map: grateTex, roughness: 0.68, metalness: 0.4 }),
    )
    this.stripe = this.keepMat(
      new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.75, metalness: 0.04 }),
    )
  }

  /** Builds a one-off unlit material showing rendered text (tutorial signs). */
  makeTextMaterial(lines: string[], accent = '#d8231a'): THREE.MeshBasicMaterial {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#f6f8fa'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 512, 14)
    ctx.fillRect(0, 242, 512, 14)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const n = lines.length
    lines.forEach((line, i) => {
      const big = i === 0
      ctx.fillStyle = big ? '#15181b' : '#5c656c'
      ctx.font = `${big ? 700 : 500} ${big ? 56 : 30}px "Helvetica Neue", Arial, sans-serif`
      const y = 128 + (i - (n - 1) / 2) * (big ? 62 : 44)
      ctx.fillText(line, 256, y)
    })
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    this.textures.push(tex)
    return this.keepMat(
      new THREE.MeshBasicMaterial({ map: tex }),
    ) as THREE.MeshBasicMaterial
  }

  private keep(t: THREE.Texture): THREE.Texture {
    this.textures.push(t)
    return t
  }

  private keepMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m)
    return m
  }

  dispose(): void {
    for (const t of this.textures) t.dispose()
    for (const m of this.materials) m.dispose()
    this.textures.length = 0
    this.materials.length = 0
  }
}
