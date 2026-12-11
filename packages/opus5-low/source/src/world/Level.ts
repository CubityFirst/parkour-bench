import * as THREE from 'three'
import { CollisionWorld, SurfaceFlags } from './CollisionWorld'
import { Materials } from './Materials'
import { Checkpoint } from './Checkpoints'

export interface HintZone {
  min: THREE.Vector3
  max: THREE.Vector3
  text: string
  fired?: boolean
}

export interface TriggerBox {
  min: THREE.Vector3
  max: THREE.Vector3
}

/**
 * Small helper that keeps the visual mesh and the collision box in sync.
 * Level geometry is authored as min/max extents, which reads far better
 * than centre + size when you're laying out rooftops by hand.
 */
class Builder {
  readonly group = new THREE.Group()
  private center = new THREE.Vector3()
  private size = new THREE.Vector3()

  constructor(private world: CollisionWorld, private m: Materials) {}

  private place(
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    material: THREE.Material, shadows: boolean,
  ): THREE.Mesh {
    this.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    this.size.set(x1 - x0, y1 - y0, z1 - z0)
    const mesh = new THREE.Mesh(this.m.box, material)
    mesh.position.copy(this.center)
    mesh.scale.copy(this.size)
    mesh.castShadow = shadows
    mesh.receiveShadow = shadows
    this.group.add(mesh)
    return mesh
  }

  /** Visual mesh + collision. */
  block(
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    material: THREE.Material, flags: SurfaceFlags = {}, shadows = true,
  ): THREE.Mesh {
    const mesh = this.place(x0, x1, y0, y1, z0, z1, material, shadows)
    this.collider(x0, x1, y0, y1, z0, z1, flags)
    return mesh
  }

  /** Visual mesh only — decals, trim, flags, anything you can run through. */
  decor(
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    material: THREE.Material, shadows = false,
  ): THREE.Mesh {
    return this.place(x0, x1, y0, y1, z0, z1, material, shadows)
  }

  /** Collision only — invisible helper volumes. */
  collider(
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    flags: SurfaceFlags = {},
  ): void {
    this.world.add(
      new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
      new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0),
      flags,
    )
  }

  /**
   * A rooftop block: solid tower down to street level, a bright white roof
   * slab on top and a band of blue glass down each long facade.
   */
  rooftop(x0: number, x1: number, z0: number, z1: number, top: number, glassBands = true): void {
    const base = 0
    // One collider for the whole tower keeps the broadphase small.
    this.collider(x0, x1, base, top, z0, z1)
    // Facade (slightly inset so the roof slab reads as a lip).
    this.decor(x0 + 0.25, x1 - 0.25, base, top - 0.55, z0 + 0.25, z1 - 0.25, this.m.facade, true)
    // Roof slab.
    this.decor(x0, x1, top - 0.55, top, z0, z1, this.m.white, true)

    if (glassBands) {
      const h = top - base
      for (let i = 0; i < 4; i++) {
        const y = base + h * (0.22 + i * 0.17)
        if (y + 1.6 > top - 1.2) break
        this.decor(x0 + 0.1, x1 - 0.1, y, y + 1.6, z0 + 0.1, z0 + 0.35, this.m.glass)
        this.decor(x0 + 0.1, x1 - 0.1, y, y + 1.6, z1 - 0.35, z1 - 0.1, this.m.glass)
      }
    }
  }

  /** Low parapet along a roof edge. Short enough to step straight over. */
  parapet(x0: number, x1: number, z0: number, z1: number, top: number, height = 0.28): void {
    this.block(x0, x1, top, top + height, z0, z1, this.m.concrete)
  }

  /** Thin railing: posts plus a red top rail. Non-colliding, purely visual. */
  railing(x0: number, x1: number, z: number, top: number): void {
    const n = Math.max(2, Math.round((x1 - x0) / 2.4))
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n
      this.decor(x - 0.04, x + 0.04, top, top + 1.0, z - 0.04, z + 0.04, this.m.concrete)
    }
    this.decor(x0, x1, top + 0.96, top + 1.04, z - 0.05, z + 0.05, this.m.red)
    this.decor(x0, x1, top + 0.5, top + 0.55, z - 0.04, z + 0.04, this.m.concrete)
  }

  /** Grey AC unit with a dark grille lid, like the reference rooftops. */
  acUnit(cx: number, cz: number, top: number, w = 1.8, d = 1.4, h = 1.0): void {
    this.block(cx - w / 2, cx + w / 2, top, top + h, cz - d / 2, cz + d / 2, this.m.concrete, { vault: true })
    this.decor(cx - w / 2 + 0.12, cx + w / 2 - 0.12, top + h, top + h + 0.07, cz - d / 2 + 0.1, cz + d / 2 - 0.1, this.m.darkGray, true)
  }

  /** Red roof-access door in a white housing — a classic runner-vision cue. */
  redDoor(cx: number, cz: number, top: number, facing: 1 | -1 = 1): void {
    this.block(cx - 1.3, cx + 1.3, top, top + 2.6, cz - 1.0, cz + 1.0, this.m.white)
    const z = facing > 0 ? 1.02 : -1.02
    this.decor(cx - 0.55, cx + 0.55, top + 0.05, top + 2.1, cz + z - 0.03, cz + z + 0.03, this.m.red)
  }

  /** Red pipe run along the roof — decoration that points down the route. */
  redPipe(x0: number, x1: number, z: number, y: number, r = 0.14): void {
    const mesh = new THREE.Mesh(this.m.cylinder, this.m.red)
    mesh.scale.set(r * 2, x1 - x0, r * 2)
    mesh.rotation.z = Math.PI / 2
    mesh.position.set((x0 + x1) / 2, y, z)
    mesh.castShadow = true
    this.group.add(mesh)
    for (const x of [x0 + 0.6, x1 - 0.6]) {
      this.decor(x - 0.08, x + 0.08, y - r - 0.5, y - r, z - 0.08, z + 0.08, this.m.redDark, true)
    }
  }

  /** A little red pennant on a pole, scattered along rooftops in the refs. */
  flag(cx: number, cz: number, top: number, h = 2.6): void {
    this.decor(cx - 0.05, cx + 0.05, top, top + h, cz - 0.05, cz + 0.05, this.m.concrete, true)
    this.decor(cx + 0.05, cx + 1.0, top + h - 0.75, top + h - 0.1, cz - 0.02, cz + 0.02, this.m.red, true)
  }

  get materials(): Materials {
    return this.m
  }
}

export interface LevelData {
  group: THREE.Group
  spawn: THREE.Vector3
  spawnYaw: number
  checkpoints: Checkpoint[]
  hints: HintZone[]
  finish: TriggerBox
  finishMarker: THREE.Object3D
  /** Below this height the player has fallen off the course. */
  killY: number
  /** Approximate length along +X, used by the background city. */
  extentX: [number, number]
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/**
 * Builds the single hand-authored level: six sections running along +X,
 * roughly 350 m of rooftops. All gaps are sized against the movement
 * constants in PlayerController (sprint ~10.6 m/s gives a ~6.8 m flat jump).
 */
export function buildLevel(world: CollisionWorld, m: Materials): LevelData {
  const b = new Builder(world, m)
  const checkpoints: Checkpoint[] = []
  const hints: HintZone[] = []

  const cp = (
    label: string, x: number, y: number, z: number, yaw: number,
    halfX = 4, halfZ = 10, hint?: string,
  ) => {
    checkpoints.push({
      label,
      position: V(x, y, z),
      yaw,
      min: V(x - halfX, y - 3, z - halfZ),
      max: V(x + halfX, y + 6, z + halfZ),
      hint,
    })
  }

  const hint = (text: string, x0: number, x1: number, y: number, z0 = -20, z1 = 20) => {
    hints.push({ min: V(x0, y - 4, z0), max: V(x1, y + 8, z1), text })
  }

  // Facing +X: forward = (-sin(yaw), 0, -cos(yaw)) === (1,0,0) at yaw = -PI/2.
  const YAW_EAST = -Math.PI / 2

  // ======================================================================
  // SECTION 1 — Tutorial roof
  // ======================================================================
  const A_TOP = 40
  b.rooftop(-16, 44, -14, 14, A_TOP)
  b.parapet(-16, 44, -14, -13.4, A_TOP)
  b.parapet(-16, 44, 13.4, 14, A_TOP)
  b.parapet(-16, -15.4, -14, 14, A_TOP)
  b.railing(-14, 10, 13.0, A_TOP)
  b.redDoor(-11, 8, A_TOP, -1)
  b.acUnit(-4, -9, A_TOP)
  b.acUnit(-1.4, -9, A_TOP)
  b.flag(-13, -12, A_TOP)
  b.flag(40, 12, A_TOP)

  // Start pad — a red strip you're standing on.
  b.decor(-13, -7, A_TOP + 0.001, A_TOP + 0.02, -3, 3, m.red)

  // Vaultable red crate (shoulder-low) with a gap beside it so you can
  // choose to run around — vaulting is faster, never mandatory.
  b.block(14, 16.4, A_TOP, A_TOP + 1.0, -4.5, 1.5, m.red, { vault: true })
  b.decor(14, 16.4, A_TOP + 1.0, A_TOP + 1.06, -4.5, 1.5, m.redDark, true)

  // Slide tunnel: a duct on red legs you must go under.
  b.block(26, 28.6, A_TOP + 1.12, A_TOP + 2.5, -7, 7, m.concrete)
  b.decor(26, 28.6, A_TOP + 2.5, A_TOP + 2.62, -7, 7, m.red, true)
  b.block(26.1, 26.5, A_TOP, A_TOP + 1.12, -7, -6.4, m.redDark)
  b.block(26.1, 26.5, A_TOP, A_TOP + 1.12, 6.4, 7, m.redDark)
  b.block(28.1, 28.5, A_TOP, A_TOP + 1.12, -7, -6.4, m.redDark)
  b.block(28.1, 28.5, A_TOP, A_TOP + 1.12, 6.4, 7, m.redDark)
  // Red run-up marks on the deck pointing into the tunnel.
  for (let i = 0; i < 4; i++) {
    b.decor(20 + i * 1.5, 20.9 + i * 1.5, A_TOP + 0.001, A_TOP + 0.02, -0.45, 0.45, m.red)
  }

  b.redPipe(32, 44, -11, A_TOP + 0.6)
  // Launch lip at the first gap.
  b.decor(42.6, 44, A_TOP + 0.001, A_TOP + 0.03, -8, 8, m.red)

  cp('START', -10, A_TOP, 0, YAW_EAST, 6, 12)
  hint('<b>SHIFT</b> SPRINT &middot; <b>SPACE</b> JUMP &middot; <b>CTRL</b> SLIDE', -16, 10, A_TOP)
  hint('VAULT THE RED CRATE WITH <b>E</b> &mdash; OR JUST RUN AROUND IT', 10, 19, A_TOP)
  hint('SPRINT, THEN <b>CTRL</b> TO SLIDE UNDER', 19, 25.5, A_TOP)
  hint('SPRINT OFF THE RED LIP', 36, 44, A_TOP)

  // ======================================================================
  // SECTION 2 — Rooftop jumps
  // ======================================================================
  const B_TOP = 40
  b.rooftop(49, 72, -12, 12, B_TOP)
  b.parapet(49, 72, -12, -11.5, B_TOP)
  b.parapet(49, 72, 11.5, 12, B_TOP)
  b.decor(49, 50.4, B_TOP + 0.001, B_TOP + 0.03, -8, 8, m.red)
  b.acUnit(58, 8, B_TOP, 2.4, 2.0, 1.1)
  b.acUnit(62, -8.5, B_TOP, 2.0, 1.6, 0.9)
  b.flag(50, -10.5, B_TOP)
  b.redPipe(52, 70, 10.2, B_TOP + 0.55)
  // Red ramp at the lip — a visual launch cue, low enough to run over.
  b.block(69.5, 72, B_TOP, B_TOP + 0.34, -6, 6, m.red)
  b.decor(70.6, 72, B_TOP + 0.34, B_TOP + 0.36, -6, 6, m.redDark)

  const C_TOP = 39
  b.rooftop(77.5, 98, -10, 14, C_TOP)
  b.parapet(77.5, 98, 13.4, 14, C_TOP)
  b.railing(80, 96, -9.7, C_TOP)
  b.decor(77.5, 79, C_TOP + 0.001, C_TOP + 0.03, -6, 8, m.red)
  b.redDoor(93, 11, C_TOP, -1)
  b.acUnit(86, -6, C_TOP)
  // A low red block to hop or vault on the way through.
  b.block(88, 90.2, C_TOP, C_TOP + 0.85, 0.5, 4.5, m.red, { vault: true })
  b.decor(96.6, 98, C_TOP + 0.001, C_TOP + 0.03, -6, 10, m.red)
  b.flag(78.5, 13, C_TOP)

  const D_TOP = 39
  b.rooftop(103, 126, -8, 16, D_TOP)
  b.parapet(103, 126, 15.4, 16, D_TOP)
  b.parapet(103, 126, -8, -7.4, D_TOP)
  b.decor(103, 104.4, D_TOP + 0.001, D_TOP + 0.03, -5, 10, m.red)
  b.acUnit(110, 12, D_TOP, 2.6, 2.2, 1.2)
  b.redPipe(106, 124, -6, D_TOP + 0.62)
  b.flag(124, 14, D_TOP)
  b.decor(124.6, 126, D_TOP + 0.001, D_TOP + 0.03, -6, 8, m.red)

  cp('CHECKPOINT 1', 52, B_TOP, 0, YAW_EAST, 5, 12, 'KEEP SPRINTING &mdash; SPEED IS DISTANCE')
  cp('CHECKPOINT 2', 106, D_TOP, 2, YAW_EAST, 5, 12)
  hint('EACH RED LIP IS A TAKE-OFF POINT', 49, 62, B_TOP)

  // ======================================================================
  // SECTION 3 — Sliding challenge
  // ======================================================================
  const E_TOP = 38.5
  b.rooftop(131, 176, -10, 10, E_TOP)
  b.parapet(131, 176, 9.4, 10, E_TOP)
  b.decor(131, 132.4, E_TOP + 0.001, E_TOP + 0.03, -6, 8, m.red)

  // Three ventilation runs with a 1.1 m gap underneath — slide height is
  // 0.95 m, so these are passable sliding and solid standing.
  for (let i = 0; i < 3; i++) {
    const x = 139 + i * 11
    b.block(x, x + 3.0, E_TOP + 1.1, E_TOP + 2.9, -9, 9, m.concrete)
    b.decor(x - 0.06, x + 3.06, E_TOP + 2.9, E_TOP + 3.05, -9, 9, m.red, true)
    b.decor(x - 0.08, x + 3.08, E_TOP + 1.02, E_TOP + 1.1, -9, 9, m.redDark, true)
    // Support legs, pushed to the edges so the slide lane stays clear.
    b.block(x + 0.2, x + 0.7, E_TOP, E_TOP + 1.1, -9, -7.6, m.darkGray)
    b.block(x + 0.2, x + 0.7, E_TOP, E_TOP + 1.1, 7.6, 9, m.darkGray)
    b.block(x + 2.3, x + 2.8, E_TOP, E_TOP + 1.1, -9, -7.6, m.darkGray)
    b.block(x + 2.3, x + 2.8, E_TOP, E_TOP + 1.1, 7.6, 9, m.darkGray)
    // Lane marking on the deck.
    b.decor(x - 2.6, x - 1.4, E_TOP + 0.001, E_TOP + 0.02, -1.2, 1.2, m.red)
  }
  b.acUnit(135, 7.5, E_TOP)
  b.acUnit(146, -7.5, E_TOP)
  b.acUnit(168, 7, E_TOP, 2.2, 1.8, 1.0)
  b.flag(132, -8.5, E_TOP)
  b.flag(173, 8, E_TOP)

  cp('CHECKPOINT 3', 133.5, E_TOP, 0, YAW_EAST, 4, 10, 'SLIDE UNDER THE DUCTS &mdash; HOLD <b>CTRL</b>')

  // ======================================================================
  // SECTION 4 — Wall run
  // ======================================================================
  // The gap is 12 m, which no jump can clear. A tall wall runs along the
  // north side of it; the only way across is to run the wall.
  const WALL1_Z = -9.0
  b.block(171, 190.5, 33, 50, WALL1_Z - 1.6, WALL1_Z, m.facade, { wallrun: true })
  // Red band on the running face so the surface reads instantly.
  b.decor(171, 190.5, 37.4, 39.4, WALL1_Z + 0.01, WALL1_Z + 0.07, m.red)
  b.decor(171, 190.5, 39.4, 39.6, WALL1_Z + 0.01, WALL1_Z + 0.07, m.redDark)
  // Glass above and below keeps the wall from looking like a slab.
  b.decor(171, 190.5, 41, 49, WALL1_Z + 0.01, WALL1_Z + 0.06, m.glass)
  b.decor(171, 190.5, 33.2, 36.8, WALL1_Z + 0.01, WALL1_Z + 0.06, m.glassDeep)

  // Funnel: red deck stripe steering the player into the wall lane.
  b.decor(164, 176, E_TOP + 0.001, E_TOP + 0.02, -8.9, -7.4, m.red)
  b.redPipe(160, 175.5, -6.5, E_TOP + 0.6)
  hint('RUN THE RED WALL &mdash; JUMP INTO IT AND HOLD YOUR LINE', 158, 176, E_TOP)

  const G_TOP = 36.5
  b.rooftop(188, 212, -12, 10, G_TOP)
  b.parapet(188, 212, 9.4, 10, G_TOP)
  b.decor(188, 191, G_TOP + 0.001, G_TOP + 0.03, -12, 4, m.red)
  b.redDoor(196, 8, G_TOP, -1)
  b.acUnit(200, -9, G_TOP)
  b.flag(210, 8, G_TOP)

  cp('CHECKPOINT 4', 192, G_TOP, -4, YAW_EAST, 5, 12, 'NICE. WALL RUNS ALSO LET YOU JUMP OFF WITH <b>SPACE</b>')

  // ======================================================================
  // SECTION 5 — Combination: vault, jump, wall run, slide
  // ======================================================================
  // Vault crate on the way out of G.
  b.block(204, 206.3, G_TOP, G_TOP + 1.0, -4, 1, m.red, { vault: true })
  b.decor(204, 206.3, G_TOP + 1.0, G_TOP + 1.06, -4, 1, m.redDark, true)
  b.decor(210.6, 212, G_TOP + 0.001, G_TOP + 0.03, -8, 6, m.red)

  const H_TOP = 36.5
  b.rooftop(217, 236, -6, 12, H_TOP)
  b.parapet(217, 236, -6, -5.4, H_TOP)
  b.decor(217, 218.4, H_TOP + 0.001, H_TOP + 0.03, -4, 8, m.red)
  // Slide duct mid-roof.
  b.block(226, 228.6, H_TOP + 1.1, H_TOP + 2.8, -5, 11, m.concrete)
  b.decor(225.94, 228.66, H_TOP + 2.8, H_TOP + 2.95, -5, 11, m.red, true)
  b.block(226.1, 226.6, H_TOP, H_TOP + 1.1, -5, -3.8, m.darkGray)
  b.block(228.0, 228.5, H_TOP, H_TOP + 1.1, -5, -3.8, m.darkGray)
  b.acUnit(222, 10, H_TOP)
  b.flag(219, -4.5, H_TOP)

  // Second wall run, this time on the player's right-hand side.
  const WALL2_Z = 11.5
  b.block(233, 252.5, 31, 48, WALL2_Z, WALL2_Z + 1.6, m.facade, { wallrun: true })
  b.decor(233, 252.5, 35.4, 37.4, WALL2_Z - 0.07, WALL2_Z - 0.01, m.red)
  b.decor(233, 252.5, 37.4, 37.6, WALL2_Z - 0.07, WALL2_Z - 0.01, m.redDark)
  b.decor(233, 252.5, 39, 47, WALL2_Z - 0.06, WALL2_Z - 0.01, m.glass)
  b.decor(233, 252.5, 31.2, 34.8, WALL2_Z - 0.06, WALL2_Z - 0.01, m.glassDeep)
  b.decor(229, 236, H_TOP + 0.001, H_TOP + 0.02, 9.9, 11.4, m.red)

  const I_TOP = 35
  b.rooftop(248, 270, -10, 12, I_TOP)
  b.parapet(248, 270, -10, -9.4, I_TOP)
  b.decor(248, 251, I_TOP + 0.001, I_TOP + 0.03, 2, 12, m.red)
  b.acUnit(256, -7, I_TOP, 2.4, 2.0, 1.1)
  b.acUnit(259, -7, I_TOP, 2.0, 1.8, 0.9)
  // Final vault obstacle before the sprint home.
  b.block(263, 265.2, I_TOP, I_TOP + 0.95, -2, 3, m.red, { vault: true })
  b.decor(263, 265.2, I_TOP + 0.95, I_TOP + 1.01, -2, 3, m.redDark, true)
  b.redPipe(250, 268, 10.5, I_TOP + 0.6)
  b.decor(268.6, 270, I_TOP + 0.001, I_TOP + 0.03, -6, 8, m.red)
  b.flag(250, -8.5, I_TOP)

  cp('CHECKPOINT 5', 220, H_TOP, 2, YAW_EAST, 4, 10, 'SLIDE, THEN TAKE THE RIGHT-HAND WALL')
  cp('CHECKPOINT 6', 252, I_TOP, 6, YAW_EAST, 5, 12)

  // ======================================================================
  // SECTION 6 — Final sprint
  // ======================================================================
  const J_TOP = 35
  b.rooftop(274.5, 288, -8, 8, J_TOP)
  b.decor(274.5, 276, J_TOP + 0.001, J_TOP + 0.03, -6, 6, m.red)
  b.decor(286.6, 288, J_TOP + 0.001, J_TOP + 0.03, -6, 6, m.red)
  b.flag(276, 6.5, J_TOP)

  const K_TOP = 34.5
  b.rooftop(293, 306, -6, 10, K_TOP)
  b.decor(293, 294.4, K_TOP + 0.001, K_TOP + 0.03, -4, 8, m.red)
  b.block(299, 301.2, K_TOP, K_TOP + 0.9, 0, 5, m.red, { vault: true })
  b.decor(304.6, 306, K_TOP + 0.001, K_TOP + 0.03, -4, 8, m.red)
  b.flag(295, 8.5, K_TOP)

  const L_TOP = 34
  b.rooftop(311, 342, -12, 12, L_TOP)
  b.parapet(311, 342, -12, -11.4, L_TOP)
  b.parapet(311, 342, 11.4, 12, L_TOP)
  b.parapet(341.4, 342, -12, 12, L_TOP)
  b.decor(311, 312.6, L_TOP + 0.001, L_TOP + 0.03, -8, 8, m.red)
  b.railing(314, 338, 11.0, L_TOP)
  b.redDoor(338, -9, L_TOP, -1)

  // Finish gate: two red pylons and a banner you run through.
  const FX = 322
  b.decor(FX - 0.5, FX + 0.5, L_TOP, L_TOP + 6.2, -7.2, -6.2, m.red, true)
  b.decor(FX - 0.5, FX + 0.5, L_TOP, L_TOP + 6.2, 6.2, 7.2, m.red, true)
  b.decor(FX - 0.6, FX + 0.6, L_TOP + 5.2, L_TOP + 6.2, -7.2, 7.2, m.red, true)
  b.decor(FX - 0.35, FX + 0.35, L_TOP + 0.001, L_TOP + 0.04, -7, 7, m.red)
  // Chevrons on the deck leading into the gate.
  for (let i = 0; i < 5; i++) {
    b.decor(FX - 12 + i * 2.2, FX - 11.1 + i * 2.2, L_TOP + 0.001, L_TOP + 0.02, -2.2, 2.2, m.red)
  }

  const finishMarker = new THREE.Mesh(m.plane, m.markerRed)
  finishMarker.scale.set(14, 2.4, 1)
  finishMarker.rotation.y = Math.PI / 2
  finishMarker.position.set(FX, L_TOP + 4.0, 0)
  b.group.add(finishMarker)

  cp('FINAL SPRINT', 276.5, J_TOP, 0, YAW_EAST, 4, 9, 'LAST STRETCH &mdash; DO NOT STOP')
  hint('FINISH AHEAD', 311, 318, L_TOP)

  return {
    group: b.group,
    spawn: V(-10, A_TOP, 0),
    spawnYaw: YAW_EAST,
    checkpoints,
    hints,
    finish: { min: V(FX - 1.2, L_TOP - 2, -7), max: V(FX + 1.2, L_TOP + 6, 7) },
    finishMarker,
    killY: 12,
    extentX: [-30, 360],
  }
}
