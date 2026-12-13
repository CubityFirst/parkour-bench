/**
 * PlayerBody
 * ----------
 * Low-poly forearms parented to the camera, plus feet that only become
 * visible when you look down. They are driven procedurally — swinging with
 * the stride while sprinting, reaching forward during a vault or mantle, and
 * reaching sideways toward the wall during a wall run.
 *
 * Everything is kept near the lower corners of the frame so the body never
 * blocks the line a runner needs to read.
 */

import * as THREE from 'three'

const SKIN = 0xe8b596
const SLEEVE = 0xf4f6f8

export class PlayerBody {
  readonly group = new THREE.Group()
  private left = new THREE.Group()
  private right = new THREE.Group()
  private leftFoot = new THREE.Group()
  private rightFoot = new THREE.Group()
  private phase = 0
  private reach = 0
  private wallLean = 0
  /** 0 = arms tucked out of frame, 1 = raised into view. */
  private expose = 0
  private disposables: Array<{ dispose(): void }> = []
  visible = true

  constructor() {
    this.group.add(this.left, this.right, this.leftFoot, this.rightFoot)
    this.group.renderOrder = 10

    const sleeveMat = new THREE.MeshStandardMaterial({ color: SLEEVE, roughness: 0.75 })
    const skinMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.82 })
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.7 })
    const shoeRed = new THREE.MeshStandardMaterial({ color: 0xe8232a, roughness: 0.5 })
    this.disposables.push(sleeveMat, skinMat, shoeMat, shoeRed)

    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.6 })
    this.disposables.push(cuffMat)
    for (const [grp, side] of [[this.left, -1], [this.right, 1]] as const) {
      const forearm = new THREE.BoxGeometry(0.062, 0.062, 0.25)
      const cuff = new THREE.BoxGeometry(0.068, 0.068, 0.035)
      const hand = new THREE.BoxGeometry(0.060, 0.042, 0.105)
      this.disposables.push(forearm, cuff, hand)
      const a = new THREE.Mesh(forearm, sleeveMat)
      a.position.set(0, 0, -0.125)
      const c = new THREE.Mesh(cuff, cuffMat)
      c.position.set(0, 0, -0.248)
      const h = new THREE.Mesh(hand, skinMat)
      h.position.set(0, 0, -0.312)
      grp.add(a, c, h)
      grp.position.set(side * 0.20, -0.30, -0.10)
      grp.rotation.set(0.46, side * -0.22, side * 0.12)
    }

    for (const [grp, side] of [[this.leftFoot, -1], [this.rightFoot, 1]] as const) {
      const leg = new THREE.BoxGeometry(0.11, 0.11, 0.42)
      const shoe = new THREE.BoxGeometry(0.13, 0.09, 0.26)
      const stripe = new THREE.BoxGeometry(0.135, 0.03, 0.2)
      this.disposables.push(leg, shoe, stripe)
      const l = new THREE.Mesh(leg, sleeveMat); l.position.set(0, 0, -0.2)
      const s = new THREE.Mesh(shoe, shoeMat); s.position.set(0, -0.03, -0.48)
      const r = new THREE.Mesh(stripe, shoeRed); r.position.set(0, 0.02, -0.46)
      grp.add(l, s, r)
      grp.position.set(side * 0.13, -1.26, -0.08)
      grp.rotation.set(-1.0, 0, 0)
    }
  }

  setVisible(v: boolean): void {
    this.visible = v
    this.group.visible = v
  }

  /** `kind` drives the pose; `t` is 0..1 progress for scripted moves. */
  update(
    dt: number,
    opts: {
      speed: number
      grounded: boolean
      sprinting: boolean
      wallSide: number
      scripted: 'vault' | 'mantle' | null
      scriptedT: number
      pitch: number
      motionScale: number
    },
  ): void {
    if (!this.visible) return
    const m = opts.motionScale
    this.phase += dt * (6.6 + opts.speed * 0.62)

    const targetReach = opts.scripted ? Math.sin(opts.scriptedT * Math.PI) : 0
    this.reach += (targetReach - this.reach) * Math.min(1, dt * 18)
    this.wallLean += (opts.wallSide - this.wallLean) * Math.min(1, dt * 10)

    // Arms are only raised when they would say something: sprinting, in the
    // air, on a wall, or mid-vault. Otherwise they tuck below the frame so
    // nothing sits in front of the line the player is reading.
    const wantExpose =
      opts.scripted !== null || opts.wallSide !== 0 || !opts.grounded ||
      (opts.sprinting && opts.speed > 3.5) ? 1 : 0
    this.expose += (wantExpose - this.expose) * Math.min(1, dt * 7)
    const tuck = (1 - this.expose) * 0.42

    const swing = opts.grounded && opts.speed > 1.2
      ? Math.min(1, opts.speed / 11) * (opts.sprinting ? 1 : 0.55) * m
      : 0

    for (const [grp, side] of [[this.left, -1], [this.right, 1]] as const) {
      const s = Math.sin(this.phase + (side > 0 ? Math.PI : 0))
      const armReach = this.reach * (opts.scripted === 'mantle' ? 1 : 0.8)
      grp.position.set(
        side * (0.20 - armReach * 0.05) + this.wallLean * side * 0.02,
        -0.30 - tuck + s * 0.030 * swing + armReach * 0.17,
        -0.10 - s * 0.045 * swing - armReach * 0.26,
      )
      grp.rotation.set(
        0.46 + s * 0.40 * swing - armReach * 1.15,
        side * -0.22 - this.wallLean * side * 0.25,
        side * 0.12,
      )
    }

    // Feet are only worth drawing when the player is actually looking down.
    const showFeet = opts.pitch < -0.6
    this.leftFoot.visible = this.rightFoot.visible = showFeet
    if (showFeet) {
      for (const [grp, side] of [[this.leftFoot, -1], [this.rightFoot, 1]] as const) {
        const s = Math.sin(this.phase + (side > 0 ? 0 : Math.PI))
        grp.position.set(side * 0.13, -1.26 + Math.max(0, s) * 0.13 * swing, -0.08 - s * 0.24 * swing)
        grp.rotation.set(-1.0 + s * 0.28 * swing, 0, 0)
      }
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose()
  }
}
