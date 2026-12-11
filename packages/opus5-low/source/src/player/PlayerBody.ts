import * as THREE from 'three'

export interface BodyState {
  speed: number
  grounded: boolean
  sprinting: boolean
  sliding: boolean
  /** 0..1 vault/mantle progress; drives the reach-over pose. */
  vault: number
  /** -1 left wall, +1 right wall, 0 none. */
  wallSide: number
  pitch: number
}

const SLEEVE = new THREE.MeshStandardMaterial({ color: '#f2f4f6', roughness: 0.78 })
const SKIN = new THREE.MeshStandardMaterial({ color: '#d8a07c', roughness: 0.7 })
const SHOE = new THREE.MeshStandardMaterial({ color: '#e8e9ec', roughness: 0.65 })
const SHOE_RED = new THREE.MeshStandardMaterial({ color: '#e81f0c', roughness: 0.5 })

/**
 * Minimal first-person body: two forearms and a pair of feet, parented to
 * the camera. Everything is driven procedurally from movement state — the
 * arms only swing into view when you're moving fast or reaching for a
 * ledge, so they never sit in the middle of the screen.
 */
export class PlayerBody {
  readonly group = new THREE.Group()
  private leftArm = new THREE.Group()
  private rightArm = new THREE.Group()
  private feet = new THREE.Group()
  private phase = 0
  private visibility = 0

  constructor(camera: THREE.PerspectiveCamera) {
    for (const [arm, side] of [[this.leftArm, -1], [this.rightArm, 1]] as const) {
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.26), SLEEVE)
      forearm.position.set(0, 0, -0.13)
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.12), SKIN)
      hand.position.set(0, 0, -0.32)
      arm.add(forearm, hand)
      arm.position.set(side * 0.3, -0.42, -0.2)
      this.group.add(arm)
    }

    for (const side of [-1, 1] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.5), SLEEVE)
      leg.position.set(side * 0.13, 0, -0.2)
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.3), SHOE)
      shoe.position.set(side * 0.13, -0.02, -0.5)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.035, 0.18), SHOE_RED)
      stripe.position.set(side * 0.13, 0.02, -0.52)
      this.feet.add(leg, shoe, stripe)
    }
    this.feet.position.set(0, -0.6, 0)
    this.feet.rotation.x = -1.15
    this.group.add(this.feet)

    // Render on a near-plane-safe scale; the camera's own near plane is
    // small enough that nothing clips.
    this.group.renderOrder = 2
    camera.add(this.group)
  }

  setVisible(v: boolean): void {
    this.group.visible = v
  }

  update(dt: number, s: BodyState): void {
    // How "present" the arms should be right now.
    let target = 0
    if (s.vault > 0) target = 1
    else if (s.wallSide !== 0) target = 0.85
    else if (!s.grounded) target = 0.35
    else if (s.sprinting && s.speed > 7) target = 0.6
    else if (s.sliding) target = 0.5
    this.visibility += (target - this.visibility) * (1 - Math.exp(-11 * dt))

    if (s.grounded && s.speed > 1) this.phase += dt * (4.4 + s.speed * 0.5)

    const swing = Math.sin(this.phase) * 0.5 * this.visibility
    const vaultReach = s.vault > 0 ? Math.sin(s.vault * Math.PI) : 0

    // Fully stowed below the viewport when idle; only movement brings
    // the arms up far enough to be seen.
    const base = -0.42 - 0.34 * (1 - this.visibility)
    for (const [arm, side] of [[this.leftArm, -1], [this.rightArm, 1]] as const) {
      const sign = side
      arm.position.y = base + vaultReach * 0.2
      arm.position.z = -0.2 - swing * sign * 0.09 - vaultReach * 0.16
      arm.rotation.x = 0.25 - this.visibility * 0.2 + swing * sign * 0.55 - vaultReach * 0.95
      arm.rotation.y = sign * (0.12 + vaultReach * 0.1)
      arm.rotation.z = sign * (0.08 + this.visibility * 0.05)
    }

    // On a wall run the inside arm reaches toward the surface.
    if (s.wallSide !== 0) {
      const inner = s.wallSide < 0 ? this.leftArm : this.rightArm
      inner.rotation.z += s.wallSide * 0.5
      inner.rotation.x -= 0.5
      inner.position.y += 0.2
    }

    // Feet only matter when you're actually looking down.
    const lookDown = THREE.MathUtils.clamp((-s.pitch - 0.45) / 0.5, 0, 1)
    this.feet.visible = lookDown > 0.01
    if (this.feet.visible) {
      this.feet.position.y = -0.62 + (s.sliding ? 0.22 : 0)
      this.feet.rotation.x = (s.sliding ? -1.45 : -1.15)
      this.feet.children.forEach((child, i) => {
        const side = i % 2 === 0 ? -1 : 1
        child.position.z = (child.position.z) // keep authored offsets
        child.rotation.x = s.grounded ? Math.sin(this.phase + (side > 0 ? Math.PI : 0)) * 0.3 * Math.min(1, s.speed / 8) : 0
      })
      this.feet.scale.setScalar(lookDown > 0 ? 1 : 0.001)
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose()
    })
    this.group.removeFromParent()
  }
}
