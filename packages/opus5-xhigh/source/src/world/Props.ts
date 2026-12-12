import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SURF, type CollisionWorld } from './CollisionWorld'
import type { MaterialLibrary } from './Materials'

export interface BoxOptions {
  /** Add a matching collision box (default true). */
  solid?: boolean
  flags?: number
  /** World-units per texture tile; 0 leaves the box UVs alone. */
  uvScale?: number
  castShadow?: boolean
  receiveShadow?: boolean
}

interface Batch {
  material: THREE.Material
  geometries: THREE.BufferGeometry[]
  castShadow: boolean
  receiveShadow: boolean
}

const UP = new THREE.Vector3(0, 1, 0)

/**
 * Builds the level's meshes and collision boxes together.
 *
 * Everything is accumulated per material and merged into a handful of meshes
 * when a section is flushed, which keeps the draw-call count in the low tens
 * while still allowing per-section frustum culling.
 */
export class PropBuilder {
  private batches = new Map<string, Batch>()
  private readonly m = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly v = new THREE.Vector3()
  private readonly one = new THREE.Vector3(1, 1, 1)
  /** Meshes produced so far, for disposal. */
  readonly meshes: THREE.Mesh[] = []

  constructor(
    readonly scene: THREE.Scene,
    readonly world: CollisionWorld,
    readonly mats: MaterialLibrary,
  ) {}

  // ======================================================================
  //  Primitives
  // ======================================================================

  /** Axis-aligned box given by its min/max corners. */
  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    material: THREE.Material,
    opts: BoxOptions = {},
  ): void {
    const w = Math.abs(x1 - x0)
    const h = Math.abs(y1 - y0)
    const d = Math.abs(z1 - z0)
    if (w <= 0 || h <= 0 || d <= 0) return
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    const cz = (z0 + z1) / 2
    const geo = new THREE.BoxGeometry(w, h, d)
    if (opts.uvScale && opts.uvScale > 0) applyBoxUV(geo, w, h, d, opts.uvScale)
    this.m.makeTranslation(cx, cy, cz)
    this.push(geo, this.m, material, opts)
    if (opts.solid !== false) {
      this.world.addBox(
        Math.min(x0, x1),
        Math.min(y0, y1),
        Math.min(z0, z1),
        Math.max(x0, x1),
        Math.max(y0, y1),
        Math.max(z0, z1),
        opts.flags ?? SURF.NONE,
      )
    }
  }

  /** Box from centre + size, optionally spun about Y (collision uses its AABB). */
  boxAt(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    rotY = 0,
    opts: BoxOptions = {},
  ): void {
    const geo = new THREE.BoxGeometry(w, h, d)
    if (opts.uvScale && opts.uvScale > 0) applyBoxUV(geo, w, h, d, opts.uvScale)
    this.q.setFromAxisAngle(UP, rotY)
    this.v.set(cx, cy, cz)
    this.m.compose(this.v, this.q, this.one)
    this.push(geo, this.m, material, opts)
    if (opts.solid !== false) {
      const c = Math.abs(Math.cos(rotY))
      const s = Math.abs(Math.sin(rotY))
      const ew = w * c + d * s
      const ed = w * s + d * c
      this.world.addCentered(cx, cy, cz, ew, h, ed, opts.flags ?? SURF.NONE)
    }
  }

  /** Decorative mesh with an explicit transform; never collides. */
  shape(
    geo: THREE.BufferGeometry,
    position: THREE.Vector3Like,
    rotation: THREE.Euler,
    material: THREE.Material,
    opts: BoxOptions = {},
  ): void {
    this.q.setFromEuler(rotation)
    this.v.set(position.x, position.y, position.z)
    this.m.compose(this.v, this.q, this.one)
    this.push(geo, this.m, material, opts)
  }

  /** Thin unlit plate laid on a surface — arrows, grates, paint. */
  decal(
    cx: number,
    y: number,
    cz: number,
    w: number,
    d: number,
    material: THREE.Material,
    rotY = 0,
  ): void {
    const geo = new THREE.PlaneGeometry(w, d)
    this.q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rotY, 'YXZ'))
    this.v.set(cx, y, cz)
    this.m.compose(this.v, this.q, this.one)
    this.push(geo, this.m, material, { castShadow: false, receiveShadow: false })
  }

  private push(
    geo: THREE.BufferGeometry,
    matrix: THREE.Matrix4,
    material: THREE.Material,
    opts: BoxOptions,
  ): void {
    let g = geo.clone()
    g.applyMatrix4(matrix)
    g.deleteAttribute('uv1')
    if (g.getIndex() !== null) {
      // Mixing indexed and non-indexed geometry breaks mergeGeometries, and
      // ExtrudeGeometry/ShapeGeometry disagree with BoxGeometry here.
      const flat = g.toNonIndexed()
      g.dispose()
      g = flat
    }
    geo.dispose()
    const key = material.uuid
    let batch = this.batches.get(key)
    if (!batch) {
      batch = { material, geometries: [], castShadow: true, receiveShadow: true }
      this.batches.set(key, batch)
    }
    if (opts.castShadow === false) batch.castShadow = batch.castShadow && false
    batch.geometries.push(g)
  }

  /** Merges everything accumulated so far into meshes and clears the batches. */
  flush(name: string): void {
    for (const [, batch] of this.batches) {
      if (batch.geometries.length === 0) continue
      const merged =
        batch.geometries.length === 1
          ? batch.geometries[0]
          : mergeGeometries(batch.geometries, false)
      if (!merged) {
        console.warn('[Props] merge failed for', name)
        continue
      }
      if (batch.geometries.length > 1) for (const g of batch.geometries) g.dispose()
      merged.computeBoundingSphere()
      const mesh = new THREE.Mesh(merged, batch.material)
      mesh.name = `${name}:${batch.material.name || 'mat'}`
      mesh.castShadow = batch.castShadow
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      mesh.updateMatrix()
      this.scene.add(mesh)
      this.meshes.push(mesh)
    }
    this.batches.clear()
  }

  // ======================================================================
  //  Composite props
  // ======================================================================

  /**
   * A rooftop: white deck, textured facade dropping into the haze below and a
   * low parapet on the requested edges ("n" = +z, "s" = -z, "e" = +x, "w" = -x).
   */
  roof(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    topY: number,
    opts: {
      parapets?: string
      facade?: THREE.Material
      depth?: number
      deck?: THREE.Material
    } = {},
  ): void {
    const mats = this.mats
    const deckThickness = 0.9
    const depth = opts.depth ?? 70
    const facade = opts.facade ?? mats.facade

    // --- visuals ---------------------------------------------------------
    this.box(x0, topY - deckThickness, z0, x1, topY, z1, opts.deck ?? mats.roof, {
      uvScale: 2.6,
      solid: false,
    })
    this.box(x0, topY - depth, z0, x1, topY - deckThickness, z1, facade, {
      uvScale: 4.2,
      solid: false,
    })

    // --- collision -------------------------------------------------------
    // The top band is deliberately 2.6 m deep: ledge recovery probes down to
    // ~2 m below the lip, and it must find the *deck*, not the facade (which
    // is flagged unclimbable so a sheer building face can never be scaled).
    const LIP = 2.6
    this.world.addBox(x0, topY - LIP, z0, x1, topY, z1, SURF.NO_WALLRUN)
    this.world.addBox(x0, topY - depth, z0, x1, topY - LIP, z1, SURF.NO_CLIMB)

    // --- edge definition --------------------------------------------------
    // White roof against white roof is unreadable from a runner's eye height,
    // so every deck gets a grey fascia band and a painted perimeter stripe.
    // This is what makes the gaps between buildings legible at speed.
    const f = 0.08
    const fy0 = topY - 0.86
    const fy1 = topY + 0.004
    this.box(x0 - f, fy0, z0 - f, x1 + f, fy1, z0 + f, mats.greyMid, { solid: false, uvScale: 0 })
    this.box(x0 - f, fy0, z1 - f, x1 + f, fy1, z1 + f, mats.greyMid, { solid: false, uvScale: 0 })
    this.box(x0 - f, fy0, z0 - f, x0 + f, fy1, z1 + f, mats.greyMid, { solid: false, uvScale: 0 })
    this.box(x1 - f, fy0, z0 - f, x1 + f, fy1, z1 + f, mats.greyMid, { solid: false, uvScale: 0 })

    const sw = 0.6
    const inset = 0.16
    this.decal((x0 + x1) / 2, topY + 0.03, z0 + inset + sw / 2, x1 - x0, sw, mats.greyMid)
    this.decal((x0 + x1) / 2, topY + 0.03, z1 - inset - sw / 2, x1 - x0, sw, mats.greyMid)
    this.decal(x0 + inset + sw / 2, topY + 0.03, (z0 + z1) / 2, sw, z1 - z0, mats.greyMid)
    this.decal(x1 - inset - sw / 2, topY + 0.03, (z0 + z1) / 2, sw, z1 - z0, mats.greyMid)

    const p = opts.parapets ?? ''
    const h = 0.42
    const t = 0.34
    if (p.includes('n')) this.box(x0, topY, z1 - t, x1, topY + h, z1, mats.roofEdge, { uvScale: 2.2, flags: SURF.NO_WALLRUN })
    if (p.includes('s')) this.box(x0, topY, z0, x1, topY + h, z0 + t, mats.roofEdge, { uvScale: 2.2, flags: SURF.NO_WALLRUN })
    if (p.includes('e')) this.box(x1 - t, topY, z0, x1, topY + h, z1, mats.roofEdge, { uvScale: 2.2, flags: SURF.NO_WALLRUN })
    if (p.includes('w')) this.box(x0, topY, z0, x0 + t, topY + h, z1, mats.roofEdge, { uvScale: 2.2, flags: SURF.NO_WALLRUN })
  }

  /** Red ventilation duct — the classic vaultable obstacle. */
  duct(x0: number, z0: number, x1: number, z1: number, y: number, height = 0.95): void {
    const mats = this.mats
    this.box(x0, y, z0, x1, y + height, z1, mats.red, { uvScale: 0 })
    // end flanges
    const along = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const f = 0.1
    if (along) {
      this.box(x0 - f, y, z0 - f, x0 + 0.18, y + height + f, z1 + f, mats.redDark, { solid: false })
      this.box(x1 - 0.18, y, z0 - f, x1 + f, y + height + f, z1 + f, mats.redDark, { solid: false })
    } else {
      this.box(x0 - f, y, z0 - f, x1 + f, y + height + f, z0 + 0.18, mats.redDark, { solid: false })
      this.box(x0 - f, y, z1 - 0.18, x1 + f, y + height + f, z1 + f, mats.redDark, { solid: false })
    }
  }

  /** Grey air-conditioning box with a dark grille on top. */
  acUnit(cx: number, cz: number, y: number, w = 1.5, d = 1.2, h = 0.9): void {
    const mats = this.mats
    this.box(cx - w / 2, y, cz - d / 2, cx + w / 2, y + h, cz + d / 2, mats.greyLight, { uvScale: 0 })
    this.box(
      cx - w / 2 + 0.12,
      y + h,
      cz - d / 2 + 0.1,
      cx + w / 2 - 0.12,
      y + h + 0.1,
      cz + d / 2 - 0.1,
      mats.grate,
      { solid: false },
    )
  }

  /**
   * Low beam you must slide under: a solid block whose underside sits at
   * `clearance` above the deck, carried on two legs.
   */
  slideBeam(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    clearance = 1.12,
    thickness = 1.5,
  ): void {
    const mats = this.mats
    this.box(x0, y + clearance, z0, x1, y + clearance + thickness, z1, mats.red, {
      uvScale: 0,
      flags: SURF.NO_CLIMB,
    })
    // supports at both ends, inset so they never block the lane
    const legW = 0.26
    this.box(x0, y, z0 - 0.02, x0 + legW, y + clearance, z0 + legW, mats.greyDark, { solid: false })
    this.box(x1 - legW, y, z0 - 0.02, x1, y + clearance, z0 + legW, mats.greyDark, { solid: false })
    this.box(x0, y, z1 - legW, x0 + legW, y + clearance, z1 + 0.02, mats.greyDark, { solid: false })
    this.box(x1 - legW, y, z1 - legW, x1, y + clearance, z1 + 0.02, mats.greyDark, { solid: false })
  }

  /** Horizontal pipe run (decorative). */
  pipe(x0: number, z0: number, x1: number, z1: number, y: number, radius = 0.16, red = true): void {
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    if (len < 0.01) return
    const geo = new THREE.CylinderGeometry(radius, radius, len, 8, 1)
    const rot = new THREE.Euler(0, Math.atan2(dx, dz), Math.PI / 2, 'YXZ')
    this.shape(
      geo,
      { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 },
      rot,
      red ? this.mats.red : this.mats.metal,
      { solid: false },
    )
  }

  /** Waist-high railing. Solid, but flagged so it is never a wall-run surface. */
  railing(x0: number, z0: number, x1: number, z1: number, y: number, height = 1.05): void {
    const mats = this.mats
    const along = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const len = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0)
    const t = 0.07
    // top rail (solid, thin)
    if (along) {
      const cz = (z0 + z1) / 2
      this.box(x0, y + height - t, cz - 0.09, x1, y + height + t, cz + 0.09, mats.metal, {
        flags: SURF.NO_WALLRUN | SURF.NO_CLIMB,
        solid: false,
      })
      this.box(x0, y + height * 0.55, cz - 0.05, x1, y + height * 0.55 + 0.06, cz + 0.05, mats.metal, {
        solid: false,
      })
      const n = Math.max(2, Math.round(len / 2.1))
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n
        this.box(x - 0.05, y, cz - 0.05, x + 0.05, y + height, cz + 0.05, mats.metal, { solid: false })
      }
    } else {
      const cx = (x0 + x1) / 2
      this.box(cx - 0.09, y + height - t, z0, cx + 0.09, y + height + t, z1, mats.metal, {
        flags: SURF.NO_WALLRUN | SURF.NO_CLIMB,
        solid: false,
      })
      this.box(cx - 0.05, y + height * 0.55, z0, cx + 0.05, y + height * 0.55 + 0.06, z1, mats.metal, {
        solid: false,
      })
      const n = Math.max(2, Math.round(len / 2.1))
      for (let i = 0; i <= n; i++) {
        const z = z0 + ((z1 - z0) * i) / n
        this.box(cx - 0.05, y, z - 0.05, cx + 0.05, y + height, z + 0.05, mats.metal, { solid: false })
      }
    }
  }

  /** The red wedge from every rooftop in the genre. Low enough to run over. */
  redRamp(cx: number, cz: number, y: number, w = 3.2, len = 4.4, h = 1.25, rotY = 0): void {
    const shape = new THREE.Shape()
    shape.moveTo(-len / 2, 0)
    shape.lineTo(len / 2, 0)
    shape.lineTo(len / 2, h)
    shape.lineTo(-len / 2, 0)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false })
    geo.translate(0, 0, -w / 2)
    geo.rotateY(Math.PI / 2)
    this.shape(geo, { x: cx, y, z: cz }, new THREE.Euler(0, rotY, 0), this.mats.red, { solid: false })
    // A squat collision volume: you run straight over it without snagging.
    // After the extrude is spun upright the length runs along -Z at rotY = 0.
    const c = Math.abs(Math.cos(rotY))
    const s = Math.abs(Math.sin(rotY))
    this.world.addCentered(cx, y + 0.26, cz, w * c + len * s, 0.52, w * s + len * c, SURF.NO_WALLRUN)
  }

  /** Small pennant on a pole, the orange specks that dot the skyline. */
  flag(cx: number, cz: number, y: number, h = 2.6, rotY = 0): void {
    const mats = this.mats
    this.box(cx - 0.05, y, cz - 0.05, cx + 0.05, y + h, cz + 0.05, mats.greyMid, { solid: false })
    const geo = new THREE.PlaneGeometry(1.1, 0.62)
    geo.translate(0.55, 0, 0)
    this.shape(geo, { x: cx, y: y + h - 0.45, z: cz }, new THREE.Euler(0, rotY, 0), mats.flagCloth, {
      solid: false,
      castShadow: false,
    })
  }

  /** Rooftop stairwell housing with a red door — a landmark and a wall to run. */
  hut(
    cx: number,
    cz: number,
    y: number,
    w = 4,
    d = 3.2,
    h = 3,
    doorSide: 'n' | 's' | 'e' | 'w' = 's',
  ): void {
    const mats = this.mats
    this.box(cx - w / 2, y, cz - d / 2, cx + w / 2, y + h, cz + d / 2, mats.white, { uvScale: 0 })
    this.box(cx - w / 2 - 0.16, y + h, cz - d / 2 - 0.16, cx + w / 2 + 0.16, y + h + 0.18, cz + d / 2 + 0.16, mats.greyLight, {
      solid: false,
    })
    const dw = 1.05
    const dh = 2.15
    const o = 0.03
    if (doorSide === 's') this.box(cx - dw / 2, y, cz - d / 2 - o, cx + dw / 2, y + dh, cz - d / 2 + 0.02, mats.red, { solid: false })
    if (doorSide === 'n') this.box(cx - dw / 2, y, cz + d / 2 - 0.02, cx + dw / 2, y + dh, cz + d / 2 + o, mats.red, { solid: false })
    if (doorSide === 'w') this.box(cx - w / 2 - o, y, cz - dw / 2, cx - w / 2 + 0.02, y + dh, cz + dw / 2, mats.red, { solid: false })
    if (doorSide === 'e') this.box(cx + w / 2 - 0.02, y, cz - dw / 2, cx + w / 2 + o, y + dh, cz + dw / 2, mats.red, { solid: false })
  }

  /** Lattice mast with red bands, mirroring the skyline antennae. */
  antenna(cx: number, cz: number, y: number, h = 14): void {
    const mats = this.mats
    const legs = 0.9
    for (const [ox, oz] of [
      [-legs, -legs],
      [legs, -legs],
      [-legs, legs],
      [legs, legs],
    ]) {
      this.box(cx + ox - 0.1, y, cz + oz - 0.1, cx + ox + 0.1, y + h, cz + oz + 0.1, mats.red, {
        solid: false,
      })
    }
    const rings = Math.floor(h / 2.4)
    for (let i = 1; i <= rings; i++) {
      const ry = y + (h * i) / (rings + 1)
      this.box(cx - legs - 0.1, ry, cz - legs - 0.1, cx + legs + 0.1, ry + 0.14, cz + legs + 0.1, mats.redDark, {
        solid: false,
      })
    }
    this.world.addCentered(cx, y + h / 2, cz, legs * 2.2, h, legs * 2.2, SURF.NO_CLIMB)
  }

  /** Tutorial / route sign on two posts. */
  sign(cx: number, cz: number, y: number, lines: string[], rotY = 0, scale = 1): void {
    const mats = this.mats
    const w = 3.1 * scale
    const h = 1.55 * scale
    const postH = y + 1.1
    const ax = Math.cos(rotY)
    const az = -Math.sin(rotY)
    for (const side of [-1, 1]) {
      const px = cx + ax * (w / 2 - 0.27) * side
      const pz = cz + az * (w / 2 - 0.27) * side
      this.boxAt(px, (y + postH + h) / 2, pz, 0.14, postH + h - y, 0.14, mats.greyMid, rotY, {
        solid: false,
      })
    }
    const back = new THREE.BoxGeometry(w, h, 0.12)
    this.shape(back, { x: cx, y: postH + h / 2, z: cz }, new THREE.Euler(0, rotY, 0), mats.greyLight, {
      solid: false,
    })
    const face = new THREE.PlaneGeometry(w - 0.1, h - 0.1)
    const mat = this.mats.makeTextMaterial(lines)
    this.shape(
      face,
      {
        x: cx + Math.sin(rotY) * 0.07,
        y: postH + h / 2,
        z: cz + Math.cos(rotY) * 0.07,
      },
      new THREE.Euler(0, rotY, 0),
      mat,
      { solid: false, castShadow: false },
    )
  }

  /** Red chevrons painted on the deck pointing the way. */
  arrows(cx: number, cz: number, y: number, rotY: number, count = 3): void {
    const shape = new THREE.Shape()
    shape.moveTo(-0.9, -0.55)
    shape.lineTo(0, 0.45)
    shape.lineTo(0.9, -0.55)
    shape.lineTo(0.9, -0.95)
    shape.lineTo(0, 0.05)
    shape.lineTo(-0.9, -0.95)
    shape.lineTo(-0.9, -0.55)
    const geo = new THREE.ShapeGeometry(shape)
    // rotY follows the player yaw convention: forward = (-sin, 0, -cos).
    const fx = -Math.sin(rotY)
    const fz = -Math.cos(rotY)
    for (let i = 0; i < count; i++) {
      const dist = i * 1.35
      const g = geo.clone()
      this.shape(
        g,
        { x: cx + fx * dist, y: y + 0.06, z: cz + fz * dist },
        new THREE.Euler(-Math.PI / 2, 0, rotY, 'XYZ'),
        this.mats.redGlow,
        { solid: false, castShadow: false },
      )
    }
    geo.dispose()
  }

  /** Steel grating plate set into the deck. */
  grating(cx: number, cz: number, y: number, w = 3, d = 2.4): void {
    const geo = new THREE.PlaneGeometry(w, d)
    applyPlaneUV(geo, w, d, 1.1)
    this.shape(geo, { x: cx, y: y + 0.05, z: cz }, new THREE.Euler(-Math.PI / 2, 0, 0), this.mats.grate, {
      solid: false,
      castShadow: false,
    })
  }

  /**
   * A tall slab beside a gap, faced with hazard stripes: the wall-run surface.
   * `face` names which side the player runs along.
   */
  wallRunSlab(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y0: number,
    y1: number,
    face: 'n' | 's' | 'e' | 'w',
  ): void {
    const mats = this.mats
    this.box(x0, y0, z0, x1, y1, z1, mats.facadeDark, { uvScale: 3.4 })
    // Stripe band at running height, 2 cm proud of the collision face.
    const bandLow = y0 + 0.2
    const bandHigh = y0 + 4.6
    const t = 0.06
    if (face === 's') this.box(x0, bandLow, z0 - t + 0.02, x1, bandHigh, z0 + 0.02, mats.stripe, { solid: false, uvScale: 2.4 })
    if (face === 'n') this.box(x0, bandLow, z1 - 0.02, x1, bandHigh, z1 + t - 0.02, mats.stripe, { solid: false, uvScale: 2.4 })
    if (face === 'w') this.box(x0 - t + 0.02, bandLow, z0, x0 + 0.02, bandHigh, z1, mats.stripe, { solid: false, uvScale: 2.4 })
    if (face === 'e') this.box(x1 - 0.02, bandLow, z0, x1 + t - 0.02, bandHigh, z1, mats.stripe, { solid: false, uvScale: 2.4 })
  }

  /** The finish: a red portal you run through. */
  finishGate(cx: number, cz: number, y: number, width = 9, rotY = 0): void {
    const mats = this.mats
    const postW = 0.8
    const h = 5.4
    const half = width / 2
    const sx = Math.cos(rotY)
    const sz = -Math.sin(rotY)
    for (const side of [-1, 1]) {
      const px = cx + sx * half * side
      const pz = cz + sz * half * side
      this.boxAt(px, y + h / 2, pz, postW, h, postW, mats.red, rotY, { solid: false })
    }
    this.boxAt(cx, y + h - 0.55, cz, width + postW, 1.1, 0.7, mats.red, rotY, { solid: false })
    this.boxAt(cx, y + h - 0.55, cz, width - 0.3, 0.78, 0.76, mats.white, rotY, { solid: false })
    this.decal(cx, y + 0.06, cz, width, 1.3, mats.redGlow, rotY)
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose()
      this.scene.remove(mesh)
    }
    this.meshes.length = 0
  }
}

/* ---------------------------------------------------------------- */

/** Rescales a BoxGeometry's UVs so textures keep a constant world density. */
export function applyBoxUV(geo: THREE.BoxGeometry, w: number, h: number, d: number, scale: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z, 4 vertices each.
  const spans: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ]
  for (let f = 0; f < 6; f++) {
    const [su, sv] = spans[f]
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i
      uv.setXY(idx, uv.getX(idx) * (su / scale), uv.getY(idx) * (sv / scale))
    }
  }
  uv.needsUpdate = true
}

export function applyPlaneUV(geo: THREE.PlaneGeometry, w: number, d: number, scale: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (w / scale), uv.getY(i) * (d / scale))
  }
  uv.needsUpdate = true
}
