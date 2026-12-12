import * as THREE from 'three'
import { MoveMode, PlayerState } from './PlayerPhysics'
import type { FirstPersonCamera } from './FirstPersonCamera'

const DEG = Math.PI / 180

/**
 * Low-poly first-person body: forearms parented to the camera as a view model,
 * and legs that live in the world so they come into frame when you look down.
 *
 * Deliberately sparse — arms stay at the very bottom corners of the screen
 * unless a move (vault, wall run, mantle) is worth selling.
 */
export class PlayerBody {
  readonly legsRoot = new THREE.Group()
  private armL: THREE.Group
  private armR: THREE.Group
  private legL: THREE.Group
  private legR: THREE.Group
  private phase = 0
  private blend = 0
  private hidden = false
  private readonly materials: THREE.Material[] = []
  private readonly geometries: THREE.BufferGeometry[] = []

  constructor(camera: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, roughness: 0.8 })
    const skin = new THREE.MeshStandardMaterial({ color: 0xd9a583, roughness: 0.72 })
    const accent = new THREE.MeshStandardMaterial({ color: 0xe2231a, roughness: 0.5 })
    const trouser = new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.85 })
    const shoe = new THREE.MeshStandardMaterial({ color: 0xe8e9eb, roughness: 0.6 })
    this.materials.push(sleeve, skin, accent, trouser, shoe)

    this.armL = this.buildArm(sleeve, skin, accent)
    this.armR = this.buildArm(sleeve, skin, accent)
    this.armL.position.set(-0.3, -0.4, -0.38)
    this.armR.position.set(0.3, -0.4, -0.38)
    camera.add(this.armL, this.armR)

    this.legL = this.buildLeg(trouser, shoe)
    this.legR = this.buildLeg(trouser, shoe)
    this.legL.position.set(-0.14, 0, 0)
    this.legR.position.set(0.14, 0, 0)
    this.legsRoot.add(this.legL, this.legR)
    scene.add(this.legsRoot)
  }

  private buildArm(
    sleeve: THREE.Material,
    skin: THREE.Material,
    accent: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group()
    const forearmGeo = new THREE.BoxGeometry(0.082, 0.09, 0.32)
    const bandGeo = new THREE.BoxGeometry(0.088, 0.096, 0.022)
    const handGeo = new THREE.BoxGeometry(0.085, 0.07, 0.15)
    this.geometries.push(forearmGeo, bandGeo, handGeo)

    const forearm = new THREE.Mesh(forearmGeo, sleeve)
    forearm.position.z = -0.06
    const band = new THREE.Mesh(bandGeo, accent)
    band.position.z = -0.218
    const hand = new THREE.Mesh(handGeo, skin)
    hand.position.z = -0.3

    g.add(forearm, band, hand)
    for (const m of g.children) (m as THREE.Mesh).castShadow = false
    return g
  }

  private buildLeg(trouser: THREE.Material, shoe: THREE.Material): THREE.Group {
    const g = new THREE.Group()
    const thighGeo = new THREE.BoxGeometry(0.16, 0.5, 0.17)
    const shinGeo = new THREE.BoxGeometry(0.13, 0.46, 0.15)
    const footGeo = new THREE.BoxGeometry(0.14, 0.09, 0.27)
    this.geometries.push(thighGeo, shinGeo, footGeo)

    const thigh = new THREE.Mesh(thighGeo, trouser)
    thigh.position.y = -0.25
    const knee = new THREE.Group()
    knee.position.y = -0.5
    const shin = new THREE.Mesh(shinGeo, trouser)
    shin.position.y = -0.23
    const foot = new THREE.Mesh(footGeo, shoe)
    foot.position.set(0, -0.46, -0.05)
    knee.add(shin, foot)
    g.add(thigh, knee)
    g.userData.knee = knee
    for (const m of [thigh, shin, foot]) m.castShadow = true
    return g
  }

  /** Hides the whole body (menus, finish screen). */
  setVisible(visible: boolean): void {
    this.armL.visible = visible
    this.armR.visible = visible
    this.legsRoot.visible = false
    this.hidden = !visible
  }

  update(state: PlayerState, cam: FirstPersonCamera, dt: number, scriptProgress: number): void {
    if (this.hidden) return
    const speed = state.horizontalSpeed
    const running = state.grounded && speed > 1.2 && state.mode === MoveMode.Normal
    if (running) this.phase += dt * (4.2 + speed * 0.7)
    const targetBlend = running ? Math.min(1, speed / 9) : 0
    this.blend += (targetBlend - this.blend) * (1 - Math.exp(-10 * dt))

    const swing = Math.sin(this.phase) * this.blend
    const lift = Math.max(0, Math.sin(this.phase * 2)) * this.blend

    // ---- arms --------------------------------------------------------
    let lx = -0.3
    let rx = 0.3
    let ly = -0.4 - 0.05 * (1 - this.blend)
    let ry = ly
    let lz = -0.38 + swing * 0.14
    let rz = -0.38 - swing * 0.14
    let lrotX = -0.5 + swing * 0.6
    let rrotX = -0.5 - swing * 0.6
    let lrotY = 0.34
    let rrotY = -0.34
    ly += lift * 0.035
    ry += lift * 0.035

    if (state.mode === MoveMode.Vault) {
      const s = Math.sin(Math.PI * scriptProgress)
      lx = -0.3 + s * 0.12
      rx = 0.3 - s * 0.12
      ly = -0.4 - s * 0.1
      ry = ly
      lz = -0.38 - s * 0.26
      rz = lz
      lrotX = -0.5 - s * 1.1
      rrotX = lrotX
      lrotY = 0.34 - s * 0.3
      rrotY = -lrotY
    } else if (state.mode === MoveMode.Mantle) {
      const s = Math.sin(Math.PI * scriptProgress)
      ly = -0.4 + s * 0.38
      ry = ly
      lz = -0.38 - s * 0.24
      rz = lz
      lrotX = -0.5 + s * 1.2
      rrotX = lrotX
    } else if (state.mode === MoveMode.WallRun) {
      // The inside arm reaches for the wall.
      const inside = state.wallSide > 0 ? this.armL : this.armR
      const outside = state.wallSide > 0 ? this.armR : this.armL
      const sign = state.wallSide > 0 ? -1 : 1
      inside.position.set(sign * 0.34, -0.2, -0.34)
      inside.rotation.set(-0.95, sign * -0.6, sign * 0.4)
      outside.position.set(-sign * 0.32, -0.44, -0.34)
      outside.rotation.set(-0.35, -sign * 0.4, 0)
      this.updateLegs(state, cam, dt, swing)
      return
    } else if (!state.grounded) {
      const fall = Math.min(1, Math.max(0, -state.vel.y / 14))
      lx = -0.33 - fall * 0.04
      rx = 0.33 + fall * 0.04
      ly = -0.42 + fall * 0.12
      ry = ly
      lz = -0.34
      rz = -0.34
      lrotX = -0.3 - fall * 0.5
      rrotX = lrotX
      lrotY = 0.4
      rrotY = -0.4
    }

    this.armL.position.set(lx, ly, lz)
    this.armR.position.set(rx, ry, rz)
    this.armL.rotation.set(lrotX, lrotY, 0.1)
    this.armR.rotation.set(rrotX, rrotY, -0.1)

    this.updateLegs(state, cam, dt, swing)
  }

  private updateLegs(
    state: PlayerState,
    cam: FirstPersonCamera,
    _dt: number,
    swing: number,
  ): void {
    // Legs only exist when they could plausibly be in frame; this keeps them
    // from ever poking into the middle of the view.
    const visible = cam.pitch < -22 * DEG
    this.legsRoot.visible = visible
    if (!visible) return

    const crouch = state.mode === MoveMode.Slide ? 0.5 : 0
    this.legsRoot.position.set(cam.camera.position.x, state.pos.y + 0.92 - crouch * 0.4, cam.camera.position.z)
    this.legsRoot.rotation.set(0, cam.yaw, 0)

    const airborne = !state.grounded
    const kneeL = this.legL.userData.knee as THREE.Group
    const kneeR = this.legR.userData.knee as THREE.Group

    if (state.mode === MoveMode.Slide) {
      this.legL.rotation.set(-1.05, 0, 0.06)
      this.legR.rotation.set(-0.55, 0, -0.06)
      kneeL.rotation.x = 0.9
      kneeR.rotation.x = 1.5
    } else if (airborne) {
      const t = Math.min(1, Math.max(0, -state.vel.y / 16))
      this.legL.rotation.set(-0.5 + t * 0.35, 0, 0.05)
      this.legR.rotation.set(0.2 - t * 0.3, 0, -0.05)
      kneeL.rotation.x = 0.55 + t * 0.3
      kneeR.rotation.x = 0.25
    } else {
      this.legL.rotation.set(swing * 0.75, 0, 0.04)
      this.legR.rotation.set(-swing * 0.75, 0, -0.04)
      kneeL.rotation.x = Math.max(0, -swing) * 1.0 + 0.08
      kneeR.rotation.x = Math.max(0, swing) * 1.0 + 0.08
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose()
    for (const m of this.materials) m.dispose()
  }
}
