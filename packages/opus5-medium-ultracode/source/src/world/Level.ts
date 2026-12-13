/**
 * Level
 * -----
 * "SKYLINE DISTRICT" — one continuous rooftop route, built from axis-aligned
 * boxes so that what you see is exactly what you collide with.
 *
 * The route runs along +X. Every jump below was sized against the movement
 * constants in PlayerPhysics.MOVE:
 *   sprint speed 11 m/s, jump 9 m/s, gravity 26 m/s²
 *   => ~0.69 s of airtime and ~7.6 m of flat reach.
 * Required gaps are kept at 6.0 m or less, with generous landing room.
 *
 * Sections:
 *   1  Warm up        — run, sprint, vault, slide
 *   2  Rooftop jumps  — three gaps between buildings
 *   3  Vent field     — slide chain under red ducts
 *   4  Wall run       — a 12 m gap only crossable along the red wall
 *   5  Combination    — vault, slide and a second wall run
 *   6  Final sprint   — descending jumps to the finish gate
 */

import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CollisionWorld, type AABB, type SurfaceKind } from './CollisionWorld'
import { Materials, type MatKey } from './Materials'

export interface Checkpoint {
  index: number
  name: string
  /** Respawn pose. */
  x: number; y: number; z: number; yaw: number
  trigger: AABB
  marker: THREE.Object3D
  reached: boolean
}

const YAW_EAST = -Math.PI / 2 // facing +X

export class Level {
  readonly group = new THREE.Group()
  readonly world = new CollisionWorld()
  readonly checkpoints: Checkpoint[] = []
  finishTrigger!: AABB
  finishMarker!: THREE.Object3D
  spawn = { x: -6, y: 40, z: 0, yaw: YAW_EAST }
  /** Below this height the player is considered to have fallen. */
  killY = 12
  /** Approximate route length, used for the progress readout. */
  routeStartX = -6
  routeEndX = 340

  private buckets = new Map<MatKey, THREE.BufferGeometry[]>()
  private uvScale: Partial<Record<MatKey, number>> = {
    roof: 0.26, wall: 0.2, wallGrey: 0.3, grate: 0.6, tower: 0.12, towerGlass: 0.1,
  }

  constructor(private mats: Materials) {
    this.build()
    this.flush()
    this.world.build()
  }

  // ======================================================================
  // Building blocks
  // ======================================================================

  /** Axis-aligned block given by its extents. */
  private block(
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    mat: MatKey, kind: SurfaceKind | null,
  ): void {
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0
    if (sx <= 0 || sy <= 0 || sz <= 0) return
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2

    const geo = new THREE.BoxGeometry(sx, sy, sz)
    const scale = this.uvScale[mat]
    if (scale !== undefined) scaleBoxUVs(geo, sx, sy, sz, scale)
    geo.translate(cx, cy, cz)
    let bucket = this.buckets.get(mat)
    if (!bucket) { bucket = []; this.buckets.set(mat, bucket) }
    bucket.push(geo)

    if (kind) this.world.add(cx, cy, cz, sx, sy, sz, kind)
  }

  /** A rooftop: solid slab with a slightly darker lip around the border. */
  private roof(x0: number, x1: number, z0: number, z1: number, top: number, depth = 3.0): void {
    this.block(x0, x1, top - depth, top, z0, z1, 'roof', 'roof')
    // Facade all the way down to the street (y = -2), so buildings read as
    // solid volumes rather than slabs hanging in the air, plus a cap that
    // closes off the hollow interior when seen from below.
    const base = -2
    const facadeTop = top - depth
    this.block(x0, x1, base, facadeTop, z0, z0 + 0.4, 'tower', null)
    this.block(x0, x1, base, facadeTop, z1 - 0.4, z1, 'tower', null)
    this.block(x0, x0 + 0.4, base, facadeTop, z0, z1, 'tower', null)
    this.block(x1 - 0.4, x1, base, facadeTop, z0, z1, 'tower', null)
    this.block(x0, x1, facadeTop - 0.3, facadeTop, z0, z1, 'wallGrey', null)
  }

  /** A low parapet wall along one edge of a roof. */
  private parapet(
    x0: number, x1: number, z0: number, z1: number, top: number, h = 1.05, mat: MatKey = 'wall',
  ): void {
    this.block(x0, x1, top, top + h, z0, z1, mat, 'wall')
  }

  /**
   * Runner-vision guidance: two thin red rails marking the edges of the line
   * to take, rather than a solid red carpet. The route stays readable without
   * the whole roof turning red.
   */
  private stripe(x0: number, x1: number, z0: number, z1: number, top: number): void {
    const span = z1 - z0
    const w = Math.min(0.42, Math.max(0.16, span * 0.26))
    const y0 = top + 0.005, y1 = top + 0.025
    if (span <= w * 2.2) {
      this.block(x0, x1, y0, y1, z0, z1, 'red', null)
      return
    }
    this.block(x0, x1, y0, y1, z0, z0 + w, 'red', null)
    this.block(x0, x1, y0, y1, z1 - w, z1, 'red', null)
    // Dashes down the middle keep the direction obvious at speed.
    for (let x = x0 + 0.6; x < x1 - 1.0; x += 3.4) {
      this.block(x, x + 1.5, y0, y1, (z0 + z1) / 2 - 0.14, (z0 + z1) / 2 + 0.14, 'red', null)
    }
  }

  /** Grey air-conditioning box with a darker grille on top. */
  private acUnit(cx: number, cz: number, top: number, w = 1.8, d = 1.4, h = 1.0): void {
    this.block(cx - w / 2, cx + w / 2, top, top + h, cz - d / 2, cz + d / 2, 'wallGrey', 'prop')
    this.block(cx - w / 2 + 0.15, cx + w / 2 - 0.15, top + h, top + h + 0.08, cz - d / 2 + 0.12, cz + d / 2 - 0.12, 'dark', null)
  }

  /** Dark walkway grate inlaid into the roof (visual only). */
  private grate(cx: number, cz: number, top: number, w = 3.0, d = 2.0): void {
    this.block(cx - w / 2, cx + w / 2, top + 0.004, top + 0.03, cz - d / 2, cz + d / 2, 'grate', null)
  }

  /**
   * A red duct on legs: the classic slide-under obstacle. The clear height
   * below is `clear` metres, which must be under the standing height (1.80)
   * and above the sliding height (0.95).
   */
  private slideDuct(cx: number, top: number, z0: number, z1: number, clear = 1.25, depth = 1.1): void {
    const yb = top + clear
    const yt = yb + 1.15
    this.block(cx - depth / 2, cx + depth / 2, yb, yt, z0, z1, 'red', 'roof')
    // Legs outside the running line.
    this.block(cx - 0.18, cx + 0.18, top, yb, z0 - 0.45, z0, 'redDark', 'wall')
    this.block(cx - 0.18, cx + 0.18, top, yb, z1, z1 + 0.45, 'redDark', 'wall')
    // Ribs for silhouette.
    for (let z = z0 + 1.0; z < z1 - 0.4; z += 2.0) {
      this.block(cx - depth / 2 - 0.07, cx + depth / 2 + 0.07, yb + 0.1, yt - 0.1, z, z + 0.16, 'redDark', null)
    }
  }

  /** Red crate / vent block sized to be vaulted over. */
  private vaultBlock(cx: number, cz: number, top: number, h = 1.05, w = 2.6, d = 1.2): void {
    this.block(cx - d / 2, cx + d / 2, top, top + h, cz - w / 2, cz + w / 2, 'red', 'vault')
    this.block(cx - d / 2 - 0.06, cx + d / 2 + 0.06, top + h, top + h + 0.07, cz - w / 2 - 0.06, cz + w / 2 + 0.06, 'redDark', null)
  }

  /** Stepped red platform — reads like a ramp, climbs with the auto step-up. */
  private redSteps(x0: number, cz: number, top: number, steps = 3, rise = 0.38, run = 1.0, width = 4.0): void {
    for (let i = 0; i < steps; i++) {
      this.block(
        x0 + i * run, x0 + steps * run + 1.2,
        top, top + rise * (i + 1),
        cz - width / 2, cz + width / 2,
        i === steps - 1 ? 'red' : 'redDark', 'roof',
      )
    }
  }

  /** Rooftop service hut with a red door. */
  private hut(cx: number, cz: number, top: number, w = 4.0, d = 3.4, h = 3.0): void {
    this.block(cx - w / 2, cx + w / 2, top, top + h, cz - d / 2, cz + d / 2, 'wall', 'wall')
    this.block(cx - w / 2 - 0.12, cx + w / 2 + 0.12, top + h, top + h + 0.18, cz - d / 2 - 0.12, cz + d / 2 + 0.12, 'wallGrey', 'wall')
    this.block(cx - 0.65, cx + 0.65, top + 0.02, top + 2.1, cz + d / 2, cz + d / 2 + 0.08, 'red', null)
  }

  /** Thin railing: two uprights and a top rail. */
  private railing(x0: number, x1: number, z: number, top: number, h = 1.0): void {
    this.block(x0, x1, top + h - 0.08, top + h, z - 0.05, z + 0.05, 'metal', 'wall')
    this.block(x0, x1, top + h * 0.55, top + h * 0.55 + 0.06, z - 0.04, z + 0.04, 'metal', null)
    for (let x = x0; x <= x1 - 0.1; x += 2.6) {
      this.block(x, x + 0.1, top, top + h, z - 0.05, z + 0.05, 'metal', null)
    }
  }

  /**
   * A narrow service bridge spanning two rooftops, railed on both sides.
   * Deliberately placed away from the red racing line: it is the cautious
   * way across, slower than the jump but impossible to miss.
   */
  private bridge(x0: number, x1: number, z0: number, z1: number, top: number): void {
    this.block(x0, x1, top - 0.32, top, z0, z1, 'grate', 'roof')
    this.block(x0, x1, top - 0.46, top - 0.32, z0 + 0.1, z1 - 0.1, 'metal', null)
    this.railing(x0, x1, z0 + 0.06, top, 0.95)
    this.railing(x0, x1, z1 - 0.06, top, 0.95)
  }

  /** Antenna mast with red bands, purely decorative. */
  private antenna(cx: number, cz: number, top: number, h = 9): void {
    this.block(cx - 0.14, cx + 0.14, top, top + h, cz - 0.14, cz + 0.14, 'metal', null)
    for (let i = 1; i <= 3; i++) {
      const y = top + h * (i / 4)
      this.block(cx - 0.22, cx + 0.22, y, y + 0.5, cz - 0.22, cz + 0.22, 'red', null)
    }
    this.block(cx - 1.0, cx + 1.0, top, top + 0.22, cz - 1.0, cz + 1.0, 'wallGrey', 'roof')
  }

  /** Red pipe run along a parapet. */
  private pipes(x0: number, x1: number, z: number, y: number): void {
    this.block(x0, x1, y, y + 0.22, z, z + 0.22, 'red', null)
    this.block(x0, x1, y + 0.34, y + 0.56, z, z + 0.22, 'red', null)
    for (let x = x0 + 1; x < x1; x += 5) {
      this.block(x, x + 0.16, y - 0.3, y + 0.6, z - 0.06, z + 0.3, 'redDark', null)
    }
  }

  /** The red wall-run surface, with white bands so the length reads clearly. */
  private wallRunWall(
    x0: number, x1: number, z0: number, z1: number, base: number, top: number,
  ): void {
    this.block(x0, x1, base, top, z0, z1, 'red', 'wallrun')
    // Inset white chevrons on the running face.
    const faceLow = z0 - 0.03, faceHigh = z1 + 0.03
    for (let x = x0 + 1.4; x < x1 - 1.0; x += 3.2) {
      for (const y of [top - 5.6, top - 3.1]) {
        this.block(x, x + 1.5, y, y + 0.34, faceLow, z0, 'accentWhite', null)
        this.block(x, x + 1.5, y, y + 0.34, z1, faceHigh, 'accentWhite', null)
      }
    }
    this.block(x0, x1, top, top + 0.3, z0 - 0.12, z1 + 0.12, 'wall', 'wall')
  }

  // ======================================================================
  // Checkpoints / finish
  // ======================================================================

  // Shared across every checkpoint marker so 11 gates cost 2 geometries.
  private poleGeo = new THREE.BoxGeometry(0.22, 3.2, 0.22)
  private ringGeo = new THREE.TorusGeometry(0.5, 0.07, 8, 20)
  private cpMatOff = new THREE.MeshStandardMaterial({ color: 0xe8232a, roughness: 0.4 })
  private cpMatOn = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xe8232a, emissiveIntensity: 0.9, roughness: 0.3,
  })

  private checkpoint(name: string, x: number, y: number, z: number, halfZ = 9): void {
    const index = this.checkpoints.length
    const marker = new THREE.Group()

    const poleGeo = this.poleGeo
    const ringGeo = this.ringGeo
    const matOff = this.cpMatOff
    const matOn = this.cpMatOn
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, matOff)
      pole.position.set(x, y + 1.6, z + side * 2.4)
      pole.castShadow = true
      marker.add(pole)
      const ring = new THREE.Mesh(ringGeo, matOff)
      ring.position.set(x, y + 3.0, z + side * 2.4)
      ring.rotation.y = Math.PI / 2
      marker.add(ring)
    }
    marker.userData.matOff = matOff
    marker.userData.matOn = matOn
    this.group.add(marker)

    this.checkpoints.push({
      index, name, x, y, z, yaw: YAW_EAST,
      // Tall and wide enough to catch a player who arrives off a wall run
      // still above take-off height, and fast.
      trigger: { minX: x - 3.2, maxX: x + 3.2, minY: y - 2.0, maxY: y + 9.0, minZ: z - halfZ, maxZ: z + halfZ },
      marker, reached: false,
    })
  }

  markCheckpointReached(cp: Checkpoint): void {
    if (cp.reached) return
    cp.reached = true
    cp.marker.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = cp.marker.userData.matOn
    })
  }

  private buildFinish(x: number, y: number, z: number): void {
    // Gate: two red pillars and a banner.
    this.block(x - 0.5, x + 0.5, y, y + 6.0, z - 6.2, z - 5.2, 'red', 'wall')
    this.block(x - 0.5, x + 0.5, y, y + 6.0, z + 5.2, z + 6.2, 'red', 'wall')
    this.block(x - 0.6, x + 0.6, y + 5.0, y + 6.2, z - 6.2, z + 6.2, 'red', null)
    this.block(x - 0.3, x + 0.3, y + 0.01, y + 0.06, z - 5.2, z + 5.2, 'red', null)
    // Chequer blocks on the deck.
    for (let i = 0; i < 10; i++) {
      if (i % 2 === 0) {
        this.block(x - 1.4, x + 1.4, y + 0.01, y + 0.045, z - 5.0 + i, z - 4.0 + i, 'red', null)
      }
    }
    this.finishTrigger = {
      minX: x - 1.6, maxX: x + 1.6, minY: y - 2.0, maxY: y + 7.0, minZ: z - 6.0, maxZ: z + 6.0,
    }
    const g = new THREE.Group()
    this.finishMarker = g
    this.group.add(g)
  }

  // ======================================================================
  // The route
  // ======================================================================

  private build(): void {
    const Y1 = 40.0   // sections 1-3 base height

    // ---------------------------------------------------------------- S1
    // Warm-up roof: wide, safe, with one vault block and one slide duct.
    this.roof(-14, 46, -15, 15, Y1)
    this.parapet(-14, -13, -15, 15, Y1, 1.15)
    this.parapet(-14, 46, -15, -14, Y1, 1.15)
    this.parapet(-14, 46, 14, 15, Y1, 1.15)
    this.checkpoint('SECTION 1 — WARM UP', -6, Y1, 0)
    this.grate(2, 0, Y1, 4.0, 3.0)
    this.hut(-6, -10, Y1)
    this.antenna(-10, 11, Y1, 11)
    this.acUnit(6, -8, Y1)
    this.acUnit(9.4, -8, Y1)
    this.acUnit(6, 9.5, Y1, 2.2, 1.6, 1.2)
    this.pipes(-13, 20, 13.2, Y1 + 0.2)

    // Vault block with a red approach stripe.
    this.stripe(8, 13, -1.6, 1.6, Y1)
    this.vaultBlock(14.6, 0, Y1, 1.05, 5.0, 1.2)
    // Slide duct.
    this.stripe(22, 27, -3.2, 3.2, Y1)
    this.slideDuct(29, Y1, -3.6, 3.6, 1.25)
    this.acUnit(29, -7.0, Y1, 2.4, 2.0, 1.6)
    this.acUnit(29, 7.0, Y1, 2.4, 2.0, 1.6)
    // Take-off lip.
    this.stripe(41, 45.8, -3.0, 3.0, Y1)
    this.block(45.6, 46, Y1 + 0.004, Y1 + 0.03, -15, 15, 'red', null)

    // A narrow bridge over the first gap, for players who would rather not
    // trust the jump yet.
    this.bridge(45.6, 52.4, -10.0, -8.2, Y1)

    // ---------------------------------------------------------------- S2
    // Three gaps: 6.0 m flat, 5.0 m with a 1 m rise, 6.0 m dropping 1.5 m.
    this.roof(52, 76, -13, 13, Y1)                     // gap 6.0
    this.checkpoint('SECTION 2 — ROOFTOP JUMPS', 57, Y1, 0)
    this.parapet(52, 76, -13, -12, Y1, 1.0)
    this.parapet(52, 76, 12, 13, Y1, 1.0)
    this.block(52, 52.4, Y1 + 0.004, Y1 + 0.03, -13, 13, 'red', null)
    this.acUnit(63, -9, Y1, 2.4, 2.0, 1.3)
    this.acUnit(66.5, -9, Y1, 2.4, 2.0, 1.3)
    this.grate(60, 4, Y1, 5, 3)
    this.vaultBlock(68.5, 2.0, Y1, 1.0, 4.4, 1.1)
    this.stripe(71, 75.8, -2.4, 2.4, Y1)
    this.block(75.6, 76, Y1 + 0.004, Y1 + 0.03, -13, 13, 'red', null)

    const Y2 = Y1 + 1.0
    this.roof(81, 101, -11, 13, Y2)                    // gap 5.0, up 1.0
    this.block(81, 81.4, Y2 + 0.004, Y2 + 0.03, -11, 13, 'red', null)
    this.parapet(81, 101, 12, 13, Y2, 1.0)
    this.parapet(81, 101, -11, -10, Y2, 1.0)
    this.hut(96, -7, Y2, 4.5, 3.6, 3.2)
    this.antenna(99, 11, Y2, 8)
    this.acUnit(88, 11.0, Y2, 2.2, 1.8, 1.1)
    this.slideDuct(92, Y2, 1.0, 9.0, 1.25)
    this.stripe(84, 91, 2.6, 7.4, Y2)
    this.stripe(96, 100.8, 3.0, 7.0, Y2)
    this.block(100.6, 101, Y2 + 0.004, Y2 + 0.03, -11, 13, 'red', null)

    const Y3 = Y1 - 1.5
    this.roof(107, 128, -4, 24, Y3)                     // gap 6.0, down 2.5
    this.checkpoint('SECTION 2 — ROOFTOP JUMPS', 112, Y3, 5, 12)
    this.parapet(107, 128, 23, 24, Y3, 1.0)
    this.parapet(107, 128, -4, -3, Y3, 1.0)
    this.block(107, 107.4, Y3 + 0.004, Y3 + 0.03, -4, 24, 'red', null)
    this.acUnit(118, 20, Y3, 2.6, 2.0, 1.4)
    this.acUnit(121.6, 20, Y3, 2.6, 2.0, 1.4)
    this.grate(115, 6, Y3, 6, 4)
    this.redSteps(119, 7, Y3, 3, 0.38, 1.0, 5.0)
    this.stripe(124, 127.8, 4.5, 8.5, Y3)
    this.block(127.6, 128, Y3 + 0.004, Y3 + 0.03, -4, 24, 'red', null)

    // ---------------------------------------------------------------- S3
    // Vent field: four slide ducts, with AC units narrowing the lane.
    const Y4 = Y3
    this.roof(134, 176, -2, 24, Y4)                    // gap 6.0
    this.roof(176, 184, 2.6, 11.0, Y4)                 // the roof tapers in
    this.checkpoint('SECTION 3 — VENT FIELD', 139, Y4, 7, 11)
    this.parapet(134, 176, 23, 24, Y4, 1.0)
    this.parapet(134, 176, -2, -1, Y4, 1.0)
    this.block(134, 134.4, Y4 + 0.004, Y4 + 0.03, -2, 24, 'red', null)
    this.stripe(136, 175.9, 5.4, 8.6, Y4)

    const ductX = [146, 156, 166, 174]
    for (const x of ductX) {
      this.slideDuct(x, Y4, 3.0, 11.0, 1.22, 1.3)
      this.acUnit(x, 0.2, Y4, 2.6, 2.2, 1.5)
      this.acUnit(x, 13.8, Y4, 2.6, 2.2, 1.5)
    }
    this.grate(151, 7, Y4, 5, 5)
    this.grate(171, 7, Y4, 5, 5)
    this.antenna(172, 20, Y4, 10)
    this.hut(142, 19, Y4, 4.2, 3.2, 2.8)

    // The roof narrows into a runway that hugs the wall-run wall, so the
    // player is already on the correct line when they leave the edge.
    this.checkpoint('SECTION 4 — WALL RUN', 179, Y4, 6.0, 5)
    this.roof(182, 194, 4.4, 6.4, Y4)
    this.railing(182, 194, 4.6, Y4, 0.95)
    this.stripe(176, 181.9, 4.8, 8.4, Y4)
    this.stripe(179, 193.8, 5.1, 6.3, Y4)
    this.block(193.6, 194, Y4 + 0.004, Y4 + 0.03, 4.4, 6.4, 'red', null)

    // ---------------------------------------------------------------- S4
    // A 12 m gap, 4.5 m down. A flat-out sprint jump reaches ~11.3 m, so the
    // only reliable way across is to run the red wall.
    this.wallRunWall(182, 212, 6.4, 7.6, Y4 - 16, Y4 + 7.5)
    const Y5 = Y4 - 4.5
    this.roof(206, 230, -6, 22, Y5)
    this.checkpoint('SECTION 5 — COMBINATION', 211, Y5, 11)
    this.parapet(206, 230, 21, 22, Y5, 1.0)
    this.parapet(206, 230, -6, -5, Y5, 1.0)
    this.acUnit(224, 18, Y5, 2.6, 2.0, 1.4)
    this.grate(216, 4, Y5, 6, 4)

    // ---------------------------------------------------------------- S5
    this.vaultBlock(218, 6, Y5, 1.1, 5.0, 1.2)
    this.stripe(218, 229.8, 2.0, 7.0, Y5)
    this.block(229.6, 230, Y5 + 0.004, Y5 + 0.03, -6, 22, 'red', null)

    this.bridge(229.6, 236.4, 14.0, 15.8, Y5)
    this.roof(236, 254, -8, 18, Y5)                    // gap 6.0
    this.block(236, 236.4, Y5 + 0.004, Y5 + 0.03, -8, 18, 'red', null)
    this.parapet(236, 254, 17, 18, Y5, 1.0)
    this.slideDuct(243, Y5, -6.0, 2.0, 1.22, 1.3)
    this.acUnit(243, 5.0, Y5, 2.4, 2.0, 1.5)
    this.acUnit(243, -9.0, Y5, 2.4, 2.0, 1.5)
    this.hut(250, 14, Y5, 4.0, 3.2, 2.8)
    this.stripe(246, 249.9, -4.6, 0.5, Y5)

    // Second wall run — this time the wall is on the player's left.
    this.block(250, 256, Y5 - 3, Y5, -5.4, -3.4, 'roof', 'roof')
    this.railing(250, 256, -3.5, Y5, 0.95)
    this.stripe(236, 249.9, -5.0, -1.4, Y5)
    this.stripe(250, 255.8, -5.3, -3.5, Y5)
    this.wallRunWall(250, 272, -6.4, -5.2, Y5 - 16, Y5 + 7.0)
    this.block(255.6, 256, Y5 + 0.004, Y5 + 0.03, -5.4, -3.4, 'red', null)

    const Y6 = Y5 - 2.5
    this.roof(267, 290, -12, 14, Y6)                   // 11 m gap, wall-run only
    this.checkpoint('SECTION 5 — COMBINATION', 272, Y6, -4, 13)
    this.parapet(267, 290, 13, 14, Y6, 1.0)
    this.parapet(267, 290, -12, -11, Y6, 1.0)
    this.acUnit(280, 10, Y6, 2.6, 2.2, 1.4)
    this.vaultBlock(278, -2, Y6, 1.0, 4.6, 1.1)
    this.grate(273, -6, Y6, 5, 4)
    this.antenna(287, 11, Y6, 9)
    this.stripe(281, 289.8, -4.5, 0.5, Y6)
    this.block(289.6, 290, Y6 + 0.004, Y6 + 0.03, -12, 14, 'red', null)

    // ---------------------------------------------------------------- S6
    const Y7 = Y6 - 1.0
    this.roof(296, 310, -10, 10, Y7)                   // gap 6.0, down 1.0
    this.block(296, 296.4, Y7 + 0.004, Y7 + 0.03, -10, 10, 'red', null)
    this.parapet(296, 310, 9, 10, Y7, 0.9)
    this.parapet(296, 310, -10, -9, Y7, 0.9)
    this.slideDuct(303, Y7, -3.4, 3.4, 1.22, 1.1)
    this.stripe(306, 309.8, -2.6, 2.6, Y7)
    this.block(309.6, 310, Y7 + 0.004, Y7 + 0.03, -10, 10, 'red', null)

    const Y8 = Y7 - 1.0
    this.roof(315, 328, -8, 12, Y8)                    // gap 5.0, down 1.0
    this.block(315, 315.4, Y8 + 0.004, Y8 + 0.03, -8, 12, 'red', null)
    this.parapet(315, 328, 11, 12, Y8, 0.9)
    this.redSteps(318, 2, Y8, 3, 0.38, 1.0, 5.0)
    this.stripe(324, 327.8, 0, 4, Y8)
    this.block(327.6, 328, Y8 + 0.004, Y8 + 0.03, -8, 12, 'red', null)

    // ---------------------------------------------------------------- S6
    // The long descent: a continuous chain of rooftops that keeps dropping,
    // so a player who holds their momentum is rewarded all the way down.
    const Y9 = Y8 - 1.5
    this.roof(334, 362, -10, 14, Y9)                   // gap 6.0, down 1.5
    this.checkpoint('SECTION 6 — FINAL SPRINT', 338, Y9, 2, 12)
    this.block(334, 334.4, Y9 + 0.004, Y9 + 0.03, -10, 14, 'red', null)
    this.parapet(334, 362, 13, 14, Y9, 1.0)
    this.parapet(334, 362, -10, -9, Y9, 1.0)
    this.stripe(337, 361.8, 0.4, 3.6, Y9)
    this.redSteps(344, 2, Y9, 3, 0.38, 1.0, 5.0)
    this.slideDuct(354, Y9, -2.0, 6.0, 1.22, 1.1)
    this.acUnit(354, 9.5, Y9, 2.4, 2.0, 1.5)
    this.acUnit(354, -5.5, Y9, 2.4, 2.0, 1.5)
    this.grate(349, 9, Y9, 5, 4)
    this.antenna(359, 11, Y9, 9)
    this.block(361.6, 362, Y9 + 0.004, Y9 + 0.03, -10, 14, 'red', null)

    const YA = Y9 - 1.0
    this.roof(368, 392, -10, 14, YA)                   // gap 6.0, down 1.0
    this.block(368, 368.4, YA + 0.004, YA + 0.03, -10, 14, 'red', null)
    this.parapet(368, 392, 13, 14, YA, 1.0)
    this.parapet(368, 392, -10, -9, YA, 1.0)
    this.stripe(370, 391.8, 0.4, 3.6, YA)
    this.vaultBlock(376, 2, YA, 1.05, 5.0, 1.2)
    this.slideDuct(385, YA, -2.0, 6.0, 1.22, 1.1)
    this.acUnit(385, 9.5, YA, 2.4, 2.0, 1.5)
    this.hut(372, 10, YA, 4.0, 3.2, 2.8)
    this.pipes(369, 390, 12.4, YA + 0.2)
    this.block(391.6, 392, YA + 0.004, YA + 0.03, -10, 14, 'red', null)

    // Third wall run — the longest of the three, on the right-hand side.
    const YB = YA - 1.5
    this.roof(398, 418, -6, 20, YB)                    // gap 6.0, down 1.5
    this.checkpoint('SECTION 6 — FINAL SPRINT', 402, YB, 3, 12)
    this.block(398, 398.4, YB + 0.004, YB + 0.03, -6, 20, 'red', null)
    this.parapet(398, 416, -6, -5, YB, 1.0)
    this.vaultBlock(406, 4, YB, 1.1, 5.0, 1.2)
    this.acUnit(410, -3, YB, 2.6, 2.2, 1.4)
    this.acUnit(413.6, -3, YB, 2.6, 2.2, 1.4)
    this.parapet(416, 418, 18, 20, YB, 1.0)
    this.stripe(404, 415.9, 3.6, 10.2, YB)
    this.block(416, 428, YB - 3, YB, 8.6, 10.6, 'roof', 'roof')
    this.railing(416, 428, 8.85, YB, 0.95)
    this.stripe(411, 427.8, 9.3, 10.5, YB)
    this.block(427.6, 428, YB + 0.004, YB + 0.03, 8.6, 10.6, 'red', null)
    this.wallRunWall(416, 450, 10.6, 11.8, YB - 16, YB + 7.0)

    const YC = YB - 4.0
    this.roof(440, 468, 0, 26, YC)                     // 12 m gap, wall-run only
    this.checkpoint('SECTION 6 — FINAL SPRINT', 445, YC, 10, 13)
    this.parapet(440, 468, 25, 26, YC, 1.0)
    this.parapet(440, 468, 0, 1, YC, 1.0)
    this.stripe(444, 467.8, 8.4, 11.6, YC)
    this.slideDuct(452, YC, 6.0, 14.0, 1.22, 1.3)
    this.acUnit(452, 3.2, YC, 2.6, 2.2, 1.5)
    this.acUnit(452, 16.8, YC, 2.6, 2.2, 1.5)
    this.vaultBlock(461, 10, YC, 1.05, 5.0, 1.2)
    this.grate(447, 18, YC, 5, 4)
    this.antenna(465, 22, YC, 10)
    this.block(467.6, 468, YC + 0.004, YC + 0.03, 0, 26, 'red', null)

    const YD = YC - 1.0
    this.roof(474, 498, -2, 22, YD)                    // gap 6.0, down 1.0
    this.block(474, 474.4, YD + 0.004, YD + 0.03, -2, 22, 'red', null)
    this.parapet(474, 498, 21, 22, YD, 1.0)
    this.parapet(474, 498, -2, -1, YD, 1.0)
    this.stripe(476, 497.8, 8.4, 11.6, YD)
    this.slideDuct(482, YD, 6.0, 14.0, 1.22, 1.1)
    this.slideDuct(491, YD, 6.0, 14.0, 1.22, 1.1)
    this.acUnit(486.5, 3.5, YD, 2.6, 2.2, 1.5)
    this.hut(480, 18, YD, 4.0, 3.2, 2.8)
    this.block(497.6, 498, YD + 0.004, YD + 0.03, -2, 22, 'red', null)

    const YE = YD - 1.5
    this.roof(504, 526, -4, 20, YE)                    // gap 6.0, down 1.5
    this.checkpoint('SECTION 6 — FINAL SPRINT', 508, YE, 10, 12)
    this.block(504, 504.4, YE + 0.004, YE + 0.03, -4, 20, 'red', null)
    this.parapet(504, 526, 19, 20, YE, 1.0)
    this.parapet(504, 526, -4, -3, YE, 1.0)
    this.stripe(506, 525.8, 8.4, 11.6, YE)
    this.redSteps(512, 10, YE, 3, 0.38, 1.0, 5.0)
    this.vaultBlock(521, 10, YE, 1.05, 5.0, 1.2)
    this.acUnit(516, 3, YE, 2.4, 2.0, 1.4)
    this.antenna(523, 17, YE, 8)
    this.block(525.6, 526, YE + 0.004, YE + 0.03, -4, 20, 'red', null)

    const YF = YE - 1.0
    this.roof(531, 554, -6, 18, YF)                    // gap 5.0, down 1.0
    this.block(531, 531.4, YF + 0.004, YF + 0.03, -6, 18, 'red', null)
    this.parapet(531, 554, 17, 18, YF, 1.0)
    this.parapet(531, 554, -6, -5, YF, 1.0)
    this.stripe(533, 553.8, 8.4, 11.6, YF)
    this.slideDuct(541, YF, 6.0, 14.0, 1.22, 1.1)
    this.acUnit(546, 4, YF, 2.4, 2.0, 1.4)
    this.grate(537, 15, YF, 5, 4)
    this.block(553.6, 554, YF + 0.004, YF + 0.03, -6, 18, 'red', null)

    const YG = YF - 1.5
    this.roof(560, 582, -8, 16, YG)                    // gap 6.0, down 1.5
    this.checkpoint('SECTION 6 — FINAL SPRINT', 564, YG, 10, 12)
    this.block(560, 560.4, YG + 0.004, YG + 0.03, -8, 16, 'red', null)
    this.parapet(560, 582, 15, 16, YG, 1.0)
    this.parapet(560, 582, -8, -7, YG, 1.0)
    this.stripe(562, 581.8, 8.4, 11.6, YG)
    this.vaultBlock(570, 10, YG, 1.05, 5.0, 1.2)
    this.acUnit(576, 4, YG, 2.4, 2.0, 1.4)
    this.hut(577, 14, YG, 4.0, 3.2, 2.8)
    this.block(581.6, 582, YG + 0.004, YG + 0.03, -8, 16, 'red', null)

    const YH = YG - 1.5
    this.roof(588, 626, -8, 20, YH)                    // gap 6.0, down 1.5 — finish
    this.block(588, 588.4, YH + 0.004, YH + 0.03, -8, 20, 'red', null)
    this.parapet(588, 626, 19, 20, YH, 1.0)
    this.parapet(588, 626, -8, -7, YH, 1.0)
    this.parapet(625, 626, -8, 20, YH, 1.0)
    this.stripe(590, 610, 8.0, 12.0, YH)
    this.buildFinish(612, YH, 10)
    this.antenna(622, 16, YH, 11)
    this.hut(621, 0, YH, 4.0, 3.2, 3.0)
    this.pipes(589, 620, 18.4, YH + 0.2)

    this.routeStartX = -6
    this.routeEndX = 612
    this.killY = YH - 26
  }

  private flush(): void {
    for (const [key, geos] of this.buckets) {
      if (geos.length === 0) continue
      const merged = mergeGeometries(geos, false)
      for (const g of geos) g.dispose()
      if (!merged) continue
      const mesh = new THREE.Mesh(merged, this.mats.map[key])
      mesh.castShadow = key !== 'roof'
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      this.group.add(mesh)
    }
    this.buckets.clear()
  }

  dispose(): void {
    const seen = new Set<THREE.BufferGeometry>()
    this.group.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose() }
    })
    // Shared library materials belong to Materials; only the marker ones are
    // owned here.
    this.cpMatOff.dispose()
    this.cpMatOn.dispose()
  }
}

/**
 * Rescale a BoxGeometry's UVs so the texture tiles at a constant density
 * regardless of the box's size. BoxGeometry emits faces in the order
 * +X, -X, +Y, -Y, +Z, -Z with four vertices each.
 */
function scaleBoxUVs(geo: THREE.BufferGeometry, sx: number, sy: number, sz: number, density: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  const pairs: [number, number][] = [
    [sz, sy], [sz, sy], // +X, -X
    [sx, sz], [sx, sz], // +Y, -Y
    [sx, sy], [sx, sy], // +Z, -Z
  ]
  for (let face = 0; face < 6; face++) {
    const [u, v] = pairs[face]
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i
      uv.setXY(idx, uv.getX(idx) * u * density, uv.getY(idx) * v * density)
    }
  }
  uv.needsUpdate = true
}
