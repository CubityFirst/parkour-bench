/**
 * Materials
 * ---------
 * Every surface in the game is procedural: the textures are painted into
 * small canvases at startup, so the project ships with zero binary assets.
 *
 * Materials and geometries are shared aggressively — the level builder reuses
 * a single unit box geometry and merges meshes per material, which keeps the
 * draw-call count in the low tens.
 */

import * as THREE from 'three'

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

/** Fine speckled concrete with a faint panel grid. */
function concreteTexture(base: string, speckle: number, grid: boolean): THREE.Texture {
  const [c, ctx] = canvas(256)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)

  // Deterministic value noise (no Math.random so builds look identical).
  let seed = 1337
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const img = ctx.getImageData(0, 0, 256, 256)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * speckle
    d[i] = Math.min(255, Math.max(0, d[i] + n))
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n))
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n))
  }
  ctx.putImageData(img, 0, 0)

  if (grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.085)'
    ctx.lineWidth = 1.5
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Dark office-window grid used on the background towers. */
function windowTexture(): THREE.Texture {
  const [c, ctx] = canvas(128)
  ctx.fillStyle = '#dfe8f0'
  ctx.fillRect(0, 0, 128, 128)
  let seed = 90210
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296 }
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      const v = rnd()
      const shade = v < 0.16 ? '#4d6478' : v < 0.5 ? '#8fa9bd' : '#a9c2d4'
      ctx.fillStyle = shade
      ctx.fillRect(x + 2, y + 3, 12, 10)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** The dark perforated walkway grate seen on rooftops. */
function grateTexture(): THREE.Texture {
  const [c, ctx] = canvas(128)
  ctx.fillStyle = '#6b7682'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#4a545e'
  for (let y = 3; y < 128; y += 16) {
    for (let x = 3; x < 128; x += 16) ctx.fillRect(x, y, 10, 10)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export type MatKey =
  | 'roof' | 'roofEdge' | 'wall' | 'wallGrey' | 'red' | 'redDark'
  | 'glass' | 'metal' | 'grate' | 'dark' | 'accentWhite' | 'tower' | 'towerGlass'

export class Materials {
  readonly unitBox = new THREE.BoxGeometry(1, 1, 1)
  readonly map: Record<MatKey, THREE.Material>
  private textures: THREE.Texture[] = []

  constructor() {
    const roofTex = concreteTexture('#f2f4f6', 16, true)
    roofTex.repeat.set(0.22, 0.22)
    const wallTex = concreteTexture('#fbfcfd', 10, false)
    wallTex.repeat.set(0.2, 0.2)
    const greyTex = concreteTexture('#c9cfd6', 14, false)
    greyTex.repeat.set(0.3, 0.3)
    const grate = grateTexture()
    grate.repeat.set(1, 1)
    const win = windowTexture()
    this.textures.push(roofTex, wallTex, greyTex, grate, win)

    this.map = {
      roof: new THREE.MeshStandardMaterial({ color: 0xffffff, map: roofTex, roughness: 0.93, metalness: 0.0 }),
      roofEdge: new THREE.MeshStandardMaterial({ color: 0xe9edf1, roughness: 0.8, metalness: 0.0 }),
      wall: new THREE.MeshStandardMaterial({ color: 0xffffff, map: wallTex, roughness: 0.86, metalness: 0.0 }),
      wallGrey: new THREE.MeshStandardMaterial({ color: 0xd6dbe1, map: greyTex, roughness: 0.9, metalness: 0.0 }),
      red: new THREE.MeshStandardMaterial({ color: 0xe8232a, roughness: 0.42, metalness: 0.08 }),
      redDark: new THREE.MeshStandardMaterial({ color: 0xb0161c, roughness: 0.5, metalness: 0.1 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x8fb6d8, roughness: 0.08, metalness: 0.62,
        transparent: true, opacity: 0.78,
      }),
      metal: new THREE.MeshStandardMaterial({ color: 0xb8bfc7, roughness: 0.35, metalness: 0.75 }),
      grate: new THREE.MeshStandardMaterial({ color: 0xffffff, map: grate, roughness: 0.78, metalness: 0.22 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x3a4149, roughness: 0.72, metalness: 0.2 }),
      accentWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.0 }),
      tower: new THREE.MeshStandardMaterial({ color: 0xffffff, map: win, roughness: 0.65, metalness: 0.1 }),
      towerGlass: new THREE.MeshStandardMaterial({ color: 0x9cc0dd, roughness: 0.12, metalness: 0.7 }),
    }
  }

  dispose(): void {
    this.unitBox.dispose()
    for (const m of Object.values(this.map)) m.dispose()
    for (const t of this.textures) t.dispose()
  }
}

/**
 * A blue-sky environment map built from a vertical gradient. Gives the glass
 * and metal materials something sensible to reflect without an HDR file.
 */
export function makeSkyEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const [c, ctx] = canvas(256)
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0.0, '#2e6fb5')
  g.addColorStop(0.42, '#9fc8e8')
  g.addColorStop(0.52, '#eef6fc')
  g.addColorStop(0.62, '#dfe7ee')
  g.addColorStop(1.0, '#a8b2bb')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  // A soft sun blob so highlights have a direction.
  const sun = ctx.createRadialGradient(188, 48, 2, 188, 48, 54)
  sun.addColorStop(0, 'rgba(255,255,248,1)')
  sun.addColorStop(1, 'rgba(255,255,248,0)')
  ctx.fillStyle = sun
  ctx.fillRect(130, 0, 120, 110)

  const tex = new THREE.CanvasTexture(c)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace

  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromEquirectangular(tex).texture
  pmrem.dispose()
  tex.dispose()
  return env
}

/** Large gradient sky dome, rendered from the inside. */
export function makeSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(2600, 32, 20)
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x2f73bb) },
      mid: { value: new THREE.Color(0xa6cdea) },
      bot: { value: new THREE.Color(0xeaf2f8) },
    },
    vertexShader: /* glsl */`
      varying float vH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vH = normalize(wp.xyz).y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
      varying float vH;
      void main() {
        float h = clamp(vH, -1.0, 1.0);
        vec3 c = h > 0.12
          ? mix(mid, top, clamp((h - 0.12) / 0.72, 0.0, 1.0))
          : mix(bot, mid, clamp((h + 0.22) / 0.34, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = -1000
  return mesh
}
